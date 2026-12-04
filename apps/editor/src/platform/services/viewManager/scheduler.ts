export interface FrameContext {
  time: number;
  delta: number;
}

export interface IFrameTarget {
  render(frame: FrameContext): void;
}

type RequestFrame = (callback: FrameRequestCallback) => number;
type CancelFrame = (handle: number) => void;
type ReleaseHold = () => void;

export interface FrameSchedulerOptions {
  request: RequestFrame;
  cancel: CancelFrame;
}

/**
 * Manages the rendering of frame targets through a scheduling mechanism that
 * tracks dirty and held targets.
 */
export class FrameScheduler {
  /** Tracks dirty targets that need to be rendered */
  private readonly dirtyTargets = new Set<IFrameTarget>();
  /** Tracks targets that are currently held and should not be rendered */
  private readonly heldTargets = new Map<IFrameTarget, Set<string>>();
  /** Function to request the next animation frame */
  private readonly request: RequestFrame;
  /** Function to cancel a previously requested animation frame */
  private readonly cancel: CancelFrame;
  /** Handle for the currently scheduled animation frame, if any */
  private handle: number | null = null;
  /** Timestamp of the last rendered frame */
  private lastFrameTime: number | null = null;

  constructor({
    request: requestFrame,
    cancel: cancelFrame,
  }: FrameSchedulerOptions) {
    this.request = requestFrame;
    this.cancel = cancelFrame;
  }

  /**
   * Marks a target as dirty and schedules a frame for rendering.
   * @param target - The target to invalidate.
   */
  invalidate(target: IFrameTarget): void {
    this.dirtyTargets.add(target);
    this.schedule();
  }

  /**
   * Removes the target from the dirty and held sets, and cancels any scheduled frame if no work remains.
   * @param target - The target to clear.
   */
  clear(target: IFrameTarget): void {
    this.dirtyTargets.delete(target);
    this.heldTargets.delete(target);
    if (this.hasWork() || this.handle === null) {
      return;
    }
    this.cancel(this.handle);
    this.handle = null;
    this.lastFrameTime = null;
  }

  /**
   * Holds a target for a specific reason, preventing it from being rendered.
   * @param target - The target to hold.
   * @param reason - The reason for holding the target.
   * @returns A function to release the hold.
   */
  hold(target: IFrameTarget, reason: string): ReleaseHold {
    const reasons = this.heldTargets.get(target) ?? new Set();
    reasons.add(reason);
    this.heldTargets.set(target, reasons);
    this.schedule();

    return () => this.release(target, reason);
  }

  /**
   * Releases a hold on a target for a specific reason.
   * @param target - The target to release.
   * @param reason - The reason for releasing the hold.
   */
  private release(target: IFrameTarget, reason: string): void {
    const reasons = this.heldTargets.get(target);
    if (!reasons) {
      return;
    }
    reasons.delete(reason);
    if (reasons.size === 0) {
      this.heldTargets.delete(target);
    }
  }

  /**
   * Checks if there is any work to be done, either dirty targets or held targets.
   * @returns True if there is work to do, false otherwise.
   */
  private hasWork(): boolean {
    return this.dirtyTargets.size > 0 || this.heldTargets.size > 0;
  }

  /**
   * Schedules the next frame if there is work to do.
   */
  private schedule(): void {
    // If a frame is already scheduled or there is no  work, do nothing
    if (this.handle !== null || !this.hasWork()) {
      return;
    }
    // Schedule the next frame if there is work to do
    this.handle = this.request(this.onFrame);
  }

  /**
   * Callback executed on each animation frame with the current time.
   * @param time - The current time in milliseconds.
   */
  private readonly onFrame = (time: number): void => {
    // Set the handle to null as this frame is being processed
    this.handle = null;

    // Compute the time delta since the last frame
    const delta = this.computeDelta(time);

    // Create the frame context with the current time and computed delta
    const frame: FrameContext = { time, delta };

    // Render all dirty targets that are not currently held
    for (const target of this.dirtyTargets) {
      if (!this.heldTargets.has(target)) {
        target.render(frame);
      }
    }

    // Clear the dirty set as all dirty targets have been processed
    this.dirtyTargets.clear();

    // Schedule the next frame if there is still work to do
    if (this.hasWork()) {
      this.schedule();
      // If there is no more work, clear the last frame time
    } else {
      this.lastFrameTime = null;
    }
  };

  /**
   * Computes the time delta since the last frame. This updates the last frame
   * time with the current time.
   * @param time - The current time in milliseconds.
   * @returns The time delta since the last frame.
   */
  private computeDelta(time: number): number {
    const delta = this.lastFrameTime !== null ? time - this.lastFrameTime : 0;
    this.lastFrameTime = time;
    return delta;
  }
}

function createFrameScheduler(): FrameScheduler {
  // If running in a non-browser environment, provide a no-op frame scheduler.
  if (typeof window === 'undefined') {
    return new FrameScheduler({ request: () => 0, cancel: () => {} });
  }

  // Otherwise, use the browser's requestAnimationFrame and cancelAnimationFrame
  return new FrameScheduler({
    request: (callback) => window.requestAnimationFrame(callback),
    cancel: (handle) => window.cancelAnimationFrame(handle),
  });
}

/**
 * Singleton instance of the frame scheduler.
 */
const _FrameScheduler = createFrameScheduler();

export const getFrameScheduler = (): FrameScheduler => _FrameScheduler;

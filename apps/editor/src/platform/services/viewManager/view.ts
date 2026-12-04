import { Midi, MidiTrack } from '@openchart/midi';
import {
  OrthographicCamera,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';

import { Component, clearComponentOwner, setComponentOwner } from './component';
import { ViewInput } from './input';
import {
  type FrameContext,
  FrameScheduler,
  type IFrameTarget,
  getFrameScheduler,
} from './scheduler';
import { World, getWorld } from './world';

export enum ViewType {
  Lane,
  Grid,
}

export abstract class View implements Disposable, IFrameTarget {
  private static nextId = 1;

  private readonly id: number;
  protected scheduler: FrameScheduler;
  protected world: World;
  protected renderer: WebGLRenderer | null;
  protected scene: Scene;
  protected viewType: ViewType;
  protected isPerspective: boolean;
  protected perspectiveCamera: PerspectiveCamera;
  protected orthoCamera: OrthographicCamera;
  protected readonly components = new Map<string, Component>();

  protected midi: Midi | null;
  protected trackId: string | null;

  protected input: ViewInput;

  constructor(
    viewType: ViewType = ViewType.Lane,
    midi?: Midi,
    trackId?: string,
  ) {
    this.id = View.nextId++;
    this.scheduler = getFrameScheduler();
    this.world = getWorld();
    this.scene = this.world.addScene(this.id);

    this.viewType = viewType;
    this.isPerspective = viewType === ViewType.Lane;
    const viewportWidth =
      typeof window === 'undefined' ? 800 : window.innerWidth;
    const viewportHeight =
      typeof window === 'undefined' ? 600 : window.innerHeight;
    this.perspectiveCamera = new PerspectiveCamera(
      75,
      viewportWidth / viewportHeight,
      0.1,
      1000,
    );
    this.orthoCamera = new OrthographicCamera(
      -viewportWidth / 2,
      viewportWidth / 2,
      viewportHeight / 2,
      -viewportHeight / 2,
      0,
      10,
    );
    this.renderer =
      typeof document === 'undefined'
        ? null
        : new WebGLRenderer({ antialias: true });

    this.midi = midi ?? null;
    this.trackId = trackId ?? null;

    this.input = new ViewInput();
    this.input.bind('click', (e) => this.onClick(e as MouseEvent));
    this.input.bind('mousedown', (e) => this.onMouseDown(e as MouseEvent));
    this.input.bind('mousemove', (e) => this.onMouseMove(e as MouseEvent));
    this.input.bind('mouseup', (e) => this.onMouseUp(e as MouseEvent));
    this.input.bind('pointerdown', (e) =>
      this.onPointerDown(e as PointerEvent),
    );
    this.input.bind('pointermove', (e) =>
      this.onPointerMove(e as PointerEvent),
    );
    this.input.bind('pointerup', (e) => this.onPointerUp(e as PointerEvent));
    this.input.bind('pointercancel', (e) =>
      this.onPointerCancel(e as PointerEvent),
    );
    this.input.bind('dblclick', (e) => this.onDoubleClick(e as MouseEvent));
    this.input.bind('wheel', (e) => this.onWheel(e as WheelEvent));
  }

  [Symbol.dispose]() {
    for (const name of [...this.components.keys()]) {
      this.removeComponent(name);
    }
    this.detachTarget();
    this.input[Symbol.dispose]();
    const scene = this.world.getScene(this.id);
    if (scene) {
      this.world.getScenes().delete(this.id);
    }
    this.renderer?.dispose();
  }

  abstract clone(): View;

  abstract onUpdate(frame: FrameContext): void;

  render(frame: FrameContext): void {
    this.onUpdate(frame);
    this.onRender();
  }

  invalidate(): void {
    this.scheduler.invalidate(this);
  }

  onRender() {
    if (this.renderer) {
      const camera = this.isPerspective
        ? this.perspectiveCamera
        : this.orthoCamera;
      this.renderer.render(this.scene, camera);
    }
  }

  onResize(width: number, height: number) {
    if (this.isPerspective) {
      this.perspectiveCamera.aspect = width / height;
      this.perspectiveCamera.updateProjectionMatrix();
    } else {
      this.orthoCamera.left = width / -2;
      this.orthoCamera.right = width / 2;
      this.orthoCamera.top = height / 2;
      this.orthoCamera.bottom = height / -2;
      this.orthoCamera.updateProjectionMatrix();
    }
    this.renderer?.setSize(width, height);
    this.invalidate();
  }

  protected onClick(event: MouseEvent): void {
    void event;
  }
  protected onMouseDown(event: MouseEvent): void {
    void event;
  }
  protected onMouseMove(event: MouseEvent): void {
    void event;
  }
  protected onMouseUp(event: MouseEvent): void {
    void event;
  }
  protected onPointerDown(event: PointerEvent): void {
    void event;
  }
  protected onPointerMove(event: PointerEvent): void {
    void event;
  }
  protected onPointerUp(event: PointerEvent): void {
    void event;
  }
  protected onPointerCancel(event: PointerEvent): void {
    void event;
  }
  protected onDoubleClick(event: MouseEvent): void {
    void event;
  }
  protected onWheel(event: WheelEvent): void {
    void event;
  }

  protected createComponent<TArgs extends unknown[], T extends Component>(
    ComponentClass: (new (...args: TArgs) => T) & { readonly id: string },
    ...args: TArgs
  ): T {
    const name = ComponentClass.id;
    const existing = this.components.get(name);
    if (existing) {
      if (!(existing instanceof ComponentClass)) {
        throw new Error(
          `Component "${name}" is already registered with a different type.`,
        );
      }
      return existing;
    }

    const component = new ComponentClass(...args);
    setComponentOwner(component, this);
    this.components.set(name, component);
    this.scene.add(component.group);
    component.group.name = name;

    try {
      component.update();
    } catch (error) {
      this.removeComponent(name);
      throw error;
    }

    return component;
  }

  protected removeComponent(name: string): boolean {
    const component = this.components.get(name);
    if (!component) {
      return false;
    }

    this.components.delete(name);
    this.scene.remove(component.group);
    try {
      component.dispose();
    } finally {
      clearComponentOwner(component);
    }
    return true;
  }

  getType(): ViewType {
    return this.viewType;
  }

  getId(): number {
    return this.id;
  }

  getRenderer(): WebGLRenderer {
    if (!this.renderer) {
      throw new Error('Renderer is unavailable outside a browser environment.');
    }
    return this.renderer;
  }

  getCamera(): PerspectiveCamera | OrthographicCamera {
    return this.isPerspective ? this.perspectiveCamera : this.orthoCamera;
  }

  setPerspective(isPerspective: boolean) {
    this.isPerspective = isPerspective;
  }

  togglePerspective() {
    this.isPerspective = !this.isPerspective;
  }

  getTrack(): MidiTrack | undefined {
    if (!this.midi || !this.trackId) {
      return undefined;
    }
    return this.midi.getTrack(this.trackId);
  }

  getTrackId(): string | null {
    return this.trackId;
  }

  setMidi(midi: Midi | null) {
    this.midi = midi ?? null;
  }

  setTrackId(trackId: string | null) {
    this.trackId = trackId ?? null;
  }

  attachTarget(target: HTMLDivElement): void {
    this.input.setTarget(target);
  }

  detachTarget(): void {
    this.input.setTarget(null);
  }

  setTarget(newTarget: HTMLDivElement | null): void {
    this.input.setTarget(newTarget);
  }

  getInput(): ViewInput {
    return this.input;
  }
}

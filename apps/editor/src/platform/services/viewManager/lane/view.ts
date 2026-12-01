import type { Midi } from '@openchart/midi';

import { View, ViewType } from '../view';

export class LaneView extends View {
  constructor(midi?: Midi, trackId?: string) {
    super(ViewType.Lane, midi, trackId);
  }

  override onUpdate(): void {
    // Implement the update logic for the LaneView here
  }

  override clone(): View {
    const cloned = new LaneView(
      this.midi ?? undefined,
      this.trackId ?? undefined,
    );
    cloned.perspectiveCamera.copy(this.perspectiveCamera);
    cloned.setPerspective(this.isPerspective);
    return cloned;
  }
}

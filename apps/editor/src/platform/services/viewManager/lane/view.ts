import type { Midi } from '@openchart/midi';

import { View, ViewType } from '../view';

export class LaneView extends View {
  constructor(target: HTMLDivElement, midi?: Midi, trackId?: string) {
    super(target, ViewType.Lane, midi, trackId);
  }

  override onUpdate(): void {
    // Implement the update logic for the LaneView here
  }
}

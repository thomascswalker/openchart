import type { Midi } from '@openchart/midi';

import { View, ViewType } from '../view';

export class LaneView extends View {
  constructor(midi?: Midi, trackId?: string) {
    super(ViewType.Lane, midi, trackId);
  }
}

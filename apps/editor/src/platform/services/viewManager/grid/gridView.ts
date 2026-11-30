import type { Midi } from '@openchart/midi';

import { View, ViewType } from '../view';

export class GridView extends View {
  constructor(midi?: Midi, trackId?: string) {
    super(ViewType.Grid, midi, trackId);
  }
}

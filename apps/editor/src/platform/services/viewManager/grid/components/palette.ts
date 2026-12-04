import { Color } from 'three';

/** Colours of the piano roll, kept in one place so a theme can replace them. */
export const GridPalette = {
  rowColor: new Color('#4A4A4A'),
  rowAltColor: new Color('#5A5A5A'),
  rowSeparator: new Color('#7A7A7A'),
  outOfRange: new Color('#151515'),
} as const;

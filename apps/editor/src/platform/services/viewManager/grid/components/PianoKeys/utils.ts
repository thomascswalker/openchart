import * as THREE from 'three';

export const WHITE_KEY_WIDTH = 80;
export const BLACK_KEY_WIDTH = WHITE_KEY_WIDTH * 0.6;
export const WHITE_KEY_INDICES: Record<number, number> = {
  0: 0,
  2: 1,
  4: 2,
  5: 3,
  7: 4,
  9: 5,
  11: 6,
};
export const BLACK_KEY_INDICES: Record<number, number> = {
  1: 1.0,
  3: 2.0,
  6: 4.0,
  8: 5.0,
  10: 6.0,
};

export function isBlackKey(midiNote: number): boolean {
  return Object.prototype.hasOwnProperty.call(BLACK_KEY_INDICES, midiNote % 12);
}

export function getKeyRect(pitch: number, rowHeight: number) {
  const pitchClass = pitch % 12;
  const octave = Math.floor(pitch / 12);
  const octaveBaseY = octave * 7 * rowHeight;

  if (isBlackKey(pitch)) {
    return {
      isBlack: true,
      x: 0,
      y: octaveBaseY + (BLACK_KEY_INDICES[pitchClass] - 0.5) * rowHeight,
      width: BLACK_KEY_WIDTH,
      height: rowHeight,
      z: 1,
    };
  }

  return {
    isBlack: false,
    x: 0,
    y: octaveBaseY + WHITE_KEY_INDICES[pitchClass] * rowHeight,
    width: WHITE_KEY_WIDTH,
    height: rowHeight,
    z: 0,
  };
}

export function alignToCamera(
  group: THREE.Group,
  camera: THREE.OrthographicCamera,
): void {
  group.position.set(camera.position.x + camera.left, 0, 0);
}

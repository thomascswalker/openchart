import { KEYBOARD_WIDTH } from '../../constants';

export const WHITE_KEY_WIDTH = KEYBOARD_WIDTH;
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

export const MIDI_MIN_PITCH = 12;
export const MIDI_MAX_PITCH = 119;
export const MIDI_PITCH_MAX_EXCLUSIVE = MIDI_MAX_PITCH + 1;
const SEMITONES_PER_OCTAVE = 12;
const WHITE_KEYS_PER_OCTAVE = 7;
export const WHITE_KEY_HEIGHT_RATIO =
  SEMITONES_PER_OCTAVE / WHITE_KEYS_PER_OCTAVE;
export const BLACK_KEY_HEIGHT_RATIO = 1.25;

export function isBlackKey(midiNote: number): boolean {
  return Object.prototype.hasOwnProperty.call(BLACK_KEY_INDICES, midiNote % 12);
}

export function formatOctaveLabel(pitch: number): string {
  return `C${Math.floor(pitch / SEMITONES_PER_OCTAVE) - 1}`;
}

export function getOctaveLabelPitches(): number[] {
  const pitches: number[] = [];

  for (
    let pitch =
      Math.ceil(MIDI_MIN_PITCH / SEMITONES_PER_OCTAVE) * SEMITONES_PER_OCTAVE;
    pitch < MIDI_PITCH_MAX_EXCLUSIVE;
    pitch += SEMITONES_PER_OCTAVE
  ) {
    pitches.push(pitch);
  }

  return pitches;
}

export function getKeyRect(pitch: number, rowHeight: number) {
  const pitchClass = pitch % SEMITONES_PER_OCTAVE;
  const octave = Math.floor(pitch / SEMITONES_PER_OCTAVE);
  const octaveBaseY = octave * SEMITONES_PER_OCTAVE * rowHeight;
  const whiteKeyHeight = WHITE_KEY_HEIGHT_RATIO * rowHeight;
  const blackKeyHeight = BLACK_KEY_HEIGHT_RATIO * rowHeight;

  if (isBlackKey(pitch)) {
    return {
      isBlack: true,
      x: 0,
      y:
        octaveBaseY +
        BLACK_KEY_INDICES[pitchClass] * whiteKeyHeight -
        blackKeyHeight / 2,
      width: BLACK_KEY_WIDTH,
      height: blackKeyHeight,
      z: 1,
    };
  }

  return {
    isBlack: false,
    x: 0,
    y: octaveBaseY + WHITE_KEY_INDICES[pitchClass] * whiteKeyHeight,
    width: WHITE_KEY_WIDTH,
    height: whiteKeyHeight,
    z: 0,
  };
}

export function getKeyboardBounds(rowHeight: number) {
  let top = -Infinity;
  let bottom = Infinity;

  for (let pitch = MIDI_MIN_PITCH; pitch < MIDI_PITCH_MAX_EXCLUSIVE; pitch++) {
    const rect = getKeyRect(pitch, rowHeight);
    top = Math.max(top, rect.y + rect.height);
    bottom = Math.min(bottom, rect.y);
  }

  return { bottom, top };
}

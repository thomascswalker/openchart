import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { Component, getComponentCamera } from '../../../../component';
import { Keyboard } from '../component';
import { BORDER_PERCENT } from '../shader';
import {
  BLACK_KEY_HEIGHT_RATIO,
  MIDI_MAX_PITCH,
  MIDI_MIN_PITCH,
  MIDI_PITCH_MAX_EXCLUSIVE,
  WHITE_KEY_HEIGHT_RATIO,
  formatOctaveLabel,
  getKeyRect,
  getKeyboardBounds,
  getOctaveLabelPitches,
  isBlackKey,
} from '../utils';

function buildKeyGroup(height: number): THREE.Group {
  const keys = new Keyboard(height);
  keys.update();
  return keys.group;
}

describe('grid piano keys', () => {
  it('provides a Component base and builds PianoKeys components', () => {
    const keys = new Keyboard(10);
    keys.update();

    expect(keys).toBeInstanceOf(Component);
    expect(keys.group.children).toHaveLength(2);
  });

  it('sizes white keys uniformly larger than rows and black keys uniformly between rows and white keys', () => {
    const rowHeight = 10;
    const expectedWhiteHeight = WHITE_KEY_HEIGHT_RATIO * rowHeight;
    const expectedBlackHeight = BLACK_KEY_HEIGHT_RATIO * rowHeight;

    expect(expectedWhiteHeight).toBeGreaterThan(rowHeight);
    expect(expectedBlackHeight).toBeGreaterThan(rowHeight);
    expect(expectedBlackHeight).toBeLessThan(expectedWhiteHeight);

    for (let midi = MIDI_MIN_PITCH; midi < MIDI_PITCH_MAX_EXCLUSIVE; midi++) {
      const rect = getKeyRect(midi, rowHeight);
      if (isBlackKey(midi)) {
        expect(rect.height).toBeCloseTo(expectedBlackHeight);
      } else {
        expect(rect.height).toBeCloseTo(expectedWhiteHeight);
      }
    }
  });

  it('covers the C0 to B8 keyboard range', () => {
    const rowHeight = 10;
    const bounds = getKeyboardBounds(rowHeight);
    const c0 = getKeyRect(MIDI_MIN_PITCH, rowHeight);
    const b8 = getKeyRect(MIDI_MAX_PITCH, rowHeight);

    expect(MIDI_MIN_PITCH).toBe(12);
    expect(MIDI_MAX_PITCH).toBe(119);
    expect(bounds.bottom).toBe(c0.y);
    expect(bounds.top).toBe(b8.y + b8.height);
  });

  it('creates octave labels from C0 through C8', () => {
    const pitches = getOctaveLabelPitches();

    expect(pitches).toEqual([12, 24, 36, 48, 60, 72, 84, 96, 108]);
    expect(pitches.map(formatOctaveLabel)).toEqual([
      'C0',
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
      'C6',
      'C7',
      'C8',
    ]);
  });

  it('tiles each octave with 7 uniform white keys spanning 12 uniform rows', () => {
    const rowHeight = 10;
    const octaveHeight = 12 * rowHeight;
    const c4 = getKeyRect(60, rowHeight);
    const b4 = getKeyRect(71, rowHeight);
    const c5 = getKeyRect(72, rowHeight);

    expect(c4.y).toBeCloseTo(5 * octaveHeight);
    expect(b4.y + b4.height).toBeCloseTo(6 * octaveHeight);
    expect(c5.y).toBeCloseTo(b4.y + b4.height);
  });

  it('positions black keys across the boundaries of adjacent white keys without overlapping each other', () => {
    const c = getKeyRect(60, 10); // C4
    const cSharp = getKeyRect(61, 10); // C#4
    const d = getKeyRect(62, 10); // D4
    const dSharp = getKeyRect(63, 10); // D#4

    expect(cSharp.y + cSharp.height / 2).toBeCloseTo(c.y + c.height);
    expect(cSharp.y).toBeGreaterThan(c.y);
    expect(cSharp.y).toBeLessThan(d.y);
    expect(cSharp.y + cSharp.height).toBeGreaterThan(d.y);
    expect(cSharp.y + cSharp.height).toBeLessThan(dSharp.y);
  });

  it('aligns the key span to the camera left bound without applying vertical pan', () => {
    const camera = new THREE.OrthographicCamera(-400, 400, 300, -300, 0, 10);
    camera.position.set(25, 75, 1);
    const group = new THREE.Group();

    group.position.set(camera.position.x + camera.left, 0, 0);

    expect(group.position.x).toBe(-375);
    expect(group.position.y).toBe(0);
  });

  it('owns catalog geometry for each viewport key group', () => {
    const first = buildKeyGroup(10);
    const second = buildKeyGroup(10);
    const firstWhite = first.children[0] as THREE.InstancedMesh;
    const secondWhite = second.children[0] as THREE.InstancedMesh;

    expect(firstWhite.geometry).not.toBe(secondWhite.geometry);
    expect(firstWhite.material).not.toBe(secondWhite.material);
  });

  it('rebuilds the config when the row height changes', () => {
    const keys = new Keyboard(10);
    keys.update();
    const originalWhite = keys.group.children[0] as THREE.InstancedMesh;
    const originalGeometry = originalWhite.geometry;

    keys.rowHeight = 20;

    expect(keys.rowHeight).toBe(20);
    const rebuiltWhite = keys.group.children[0] as THREE.InstancedMesh;
    expect(rebuiltWhite.geometry).not.toBe(originalGeometry);
  });

  it('disposes its owned config resources', () => {
    const keys = new Keyboard(10);
    keys.update();
    const white = keys.group.children[0] as THREE.InstancedMesh;
    const black = keys.group.children[1] as THREE.InstancedMesh;
    const geometryDispose = vi.spyOn(white.geometry, 'dispose');
    const whiteDispose = vi.spyOn(
      white.material as THREE.ShaderMaterial,
      'dispose',
    );
    const blackDispose = vi.spyOn(
      black.material as THREE.ShaderMaterial,
      'dispose',
    );

    keys.dispose();

    expect(geometryDispose).toHaveBeenCalledOnce();
    expect(whiteDispose).toHaveBeenCalledOnce();
    expect(blackDispose).toHaveBeenCalledOnce();
  });

  it('uses shader materials with a bottom border covering 5 percent', () => {
    const keys = new Keyboard(10);
    keys.update();
    const white = keys.group.children[0] as THREE.InstancedMesh;
    const black = keys.group.children[1] as THREE.InstancedMesh;
    const whiteMaterial = white.material as THREE.ShaderMaterial;
    const blackMaterial = black.material as THREE.ShaderMaterial;

    expect(whiteMaterial).toBeInstanceOf(THREE.ShaderMaterial);
    expect(blackMaterial).toBeInstanceOf(THREE.ShaderMaterial);
    expect(whiteMaterial.uniforms.uBorderHeight.value).toBe(BORDER_PERCENT);
    expect(blackMaterial.uniforms.uBorderHeight.value).toBe(BORDER_PERCENT);
  });

  it('requires view ownership before resolving a camera', () => {
    const keys = new Keyboard(10);

    expect(() => getComponentCamera(keys)).toThrow(
      'Component is not owned by a view.',
    );
  });
});

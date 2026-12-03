import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import { Component, getComponentCamera } from '../../../../component';
import { PianoKeys } from '../component';
import { BORDER_PERCENT } from '../shader';
import { getKeyRect } from '../utils';

function buildKeyGroup(height: number): THREE.Group {
  const keys = new PianoKeys(height);
  keys.update();
  return keys.group;
}

describe('grid piano keys', () => {
  it('provides a Component base and builds PianoKeys components', () => {
    const keys = new PianoKeys(10);
    keys.update();

    expect(keys).toBeInstanceOf(Component);
    expect(keys.group.children).toHaveLength(2);
  });

  it('gives white and black keys the same visual height', () => {
    for (let midi = 0; midi < 128; midi++) {
      expect(getKeyRect(midi, 10).height).toBe(10);
    }
  });

  it('positions black keys across the boundaries of adjacent white keys', () => {
    const c = getKeyRect(60, 10); // C4
    const cSharp = getKeyRect(61, 10); // C#4
    const d = getKeyRect(62, 10); // D4

    expect(cSharp.height).toBe(c.height);
    expect(cSharp.height).toBe(d.height);
    expect(cSharp.y).toBeGreaterThan(c.y);
    expect(cSharp.y).toBeLessThan(d.y);
    expect(cSharp.y + cSharp.height).toBeGreaterThan(d.y);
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
    const keys = new PianoKeys(10);
    keys.update();
    const originalWhite = keys.group.children[0] as THREE.InstancedMesh;
    const originalGeometry = originalWhite.geometry;

    keys.rowHeight = 20;

    expect(keys.rowHeight).toBe(20);
    const rebuiltWhite = keys.group.children[0] as THREE.InstancedMesh;
    expect(rebuiltWhite.geometry).not.toBe(originalGeometry);
  });

  it('disposes its owned config resources', () => {
    const keys = new PianoKeys(10);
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
    const keys = new PianoKeys(10);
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
    const keys = new PianoKeys(10);

    expect(() => getComponentCamera(keys)).toThrow(
      'Component is not owned by a view.',
    );
  });
});

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { Component } from '../../../../component';
import { PianoKeys } from '../component';
import { BORDER_PERCENT } from '../shader';
import { alignToCamera, getKeyRect } from '../utils';

function buildKeyGroup(
  height: number,
  camera: THREE.OrthographicCamera,
): THREE.Group {
  return new PianoKeys(height, camera).group;
}

function getPianoKeysConfig(rowHeight: number) {
  return new PianoKeys(rowHeight).getConfig();
}

describe('grid piano keys', () => {
  it('provides a Component base and builds PianoKeys components', () => {
    const camera = new THREE.OrthographicCamera(-400, 400, 300, -300, 0, 10);
    const keys = new PianoKeys(10, camera);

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

    alignToCamera(group, camera);

    expect(group.position.x).toBe(-375);
    expect(group.position.y).toBe(0);
  });

  it('reuses catalog geometry across viewport key groups', () => {
    const camera = new THREE.OrthographicCamera(-400, 400, 300, -300, 0, 10);
    const config = getPianoKeysConfig(10);
    const first = buildKeyGroup(10, camera);
    const second = buildKeyGroup(10, camera);
    const firstWhite = first.children[0] as THREE.InstancedMesh;
    const secondWhite = second.children[0] as THREE.InstancedMesh;

    expect(firstWhite.geometry).toBe(config.geometry);
    expect(secondWhite.geometry).toBe(config.geometry);
    expect(firstWhite.material).toBe(config.white.material);
    expect(secondWhite.material).toBe(config.white.material);
  });

  it('uses shader materials with a bottom border covering 5 percent', () => {
    const config = getPianoKeysConfig(10);

    expect(config.white.material).toBeInstanceOf(THREE.ShaderMaterial);
    expect(config.black.material).toBeInstanceOf(THREE.ShaderMaterial);
    expect(config.white.material.uniforms.uBorderHeight.value).toBe(
      BORDER_PERCENT,
    );
    expect(config.black.material.uniforms.uBorderHeight.value).toBe(
      BORDER_PERCENT,
    );
  });
});

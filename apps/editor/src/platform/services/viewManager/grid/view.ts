import type { Midi } from '@openchart/midi';
import * as THREE from 'three';

import { View, ViewType } from '../view';
import { PianoKeys } from './components';

const DEFAULT_CAMERA_POSITION = new THREE.Vector3(0, 0, 1);

export class GridView extends View {
  private readonly keyRowHeight = 10;
  private pianoKeys: PianoKeys;
  private offset: THREE.Vector2 = new THREE.Vector2();

  constructor(target: HTMLDivElement, midi?: Midi, trackId?: string) {
    super(target, ViewType.Grid, midi, trackId);

    this.scene.background = new THREE.Color('#1c1c1c');
    this.camera.position.copy(DEFAULT_CAMERA_POSITION);

    this.pianoKeys = new PianoKeys(this.keyRowHeight, this.camera);
    if (!this.scene.children.includes(this.pianoKeys.group)) {
      this.scene.add(this.pianoKeys.group);
    }
  }

  override [Symbol.dispose](): void {
    this.pianoKeys?.dispose();
    super[Symbol.dispose]();
  }
  get camera(): THREE.OrthographicCamera {
    return this.orthoCamera;
  }

  override onUpdate(): void {}

  override onResize(width: number, height: number): void {
    super.onResize(width, height);
    this.pianoKeys.alignToCamera(this.camera);
  }

  override clone(): View {
    const cloned = super.clone() as GridView;
    cloned.scene.background = new THREE.Color('#1c1c1c');
    cloned.offset = new THREE.Vector2(this.offset.x, this.offset.y);
    cloned.pianoKeys = new PianoKeys(cloned.keyRowHeight, cloned.camera);
    cloned.scene.add(cloned.pianoKeys.group);
    cloned.pianoKeys.alignToCamera(cloned.camera);
    cloned.setOffset(cloned.offset);
    return cloned;
  }

  setOffset(offset: THREE.Vector2 | number): void {
    if (typeof offset === 'number') {
      this.offset.set(this.offset.x, offset);
    } else {
      this.offset.copy(offset);
    }
    this.camera.position.y = this.offset.y;
    this.camera.updateProjectionMatrix();
    this.pianoKeys.alignToCamera(this.camera);
  }

  getOffset(): THREE.Vector2 {
    return this.offset;
  }

  getVerticalPan(): number {
    return this.offset.y;
  }

  override getInput(): GridViewInput {
    return this.input;
  }
}

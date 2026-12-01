import type { Midi } from '@openchart/midi';
import { clamp } from 'es-toolkit';
import * as THREE from 'three';

import { View, ViewType } from '../view';
import { PianoKeys } from './components';

const DEFAULT_CAMERA_POSITION = new THREE.Vector3(0, 0, 1);

export class GridView extends View {
  private readonly keyRowHeight = 10;
  private pianoKeys: PianoKeys;
  private offset: THREE.Vector2 = new THREE.Vector2();
  private zoom: number = 1;

  constructor(midi?: Midi, trackId?: string) {
    super(ViewType.Grid, midi, trackId);

    this.scene.background = new THREE.Color('#1c1c1c');
    this.orthoCamera.position.copy(DEFAULT_CAMERA_POSITION);

    this.pianoKeys = new PianoKeys(this.keyRowHeight, this.orthoCamera);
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
    const cloned = new GridView(
      this.midi ?? undefined,
      this.trackId ?? undefined,
    );
    cloned.offset = new THREE.Vector2(this.offset.x, this.offset.y);
    cloned.orthoCamera.copy(this.orthoCamera);
    cloned.pianoKeys.alignToCamera(cloned.camera);
    cloned.setOffset(cloned.offset);
    return cloned;
  }

  override onWheel(event: WheelEvent): void {
    event.preventDefault();

    if (event.ctrlKey) {
      this.zoom *= 1 - event.deltaY * 0.001;
      this.zoom = clamp(this.zoom, 0.1, 10);
      this.camera.zoom = this.zoom;
      this.camera.updateProjectionMatrix();
      return;
    }
    const newY = clamp(this.offset.y + event.deltaY, 0, 500);
    this.setOffsetY(newY);
  }

  setOffset(offset: THREE.Vector2): void {
    this.offset.copy(offset);
    this.camera.position.y = this.offset.y;
    this.camera.updateProjectionMatrix();
    this.pianoKeys.alignToCamera(this.camera);
  }

  setOffsetX(x: number): void {
    const newOffset = this.offset.clone();
    newOffset.x = x;
    this.setOffset(newOffset);
  }

  setOffsetY(y: number): void {
    const newOffset = this.offset.clone();
    newOffset.y = y;
    this.setOffset(newOffset);
  }

  getOffset(): THREE.Vector2 {
    return this.offset;
  }

  getVerticalPan(): number {
    return this.offset.y;
  }
}

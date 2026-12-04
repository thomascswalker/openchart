import type { Midi } from '@openchart/midi';
import { clamp } from 'es-toolkit';
import * as THREE from 'three';

import { View, ViewType } from '../view';
import { GridCamera } from './camera';
import { Grid, Keyboard } from './components';
import { getKeyboardBounds } from './components/Keyboard/utils';

const DEFAULT_CAMERA_POSITION = new THREE.Vector3(0, 0, 1);

export class GridView extends View {
  private readonly gridCamera = new GridCamera();
  private readonly keyRowHeight = 10;
  private isPanning = false;
  // Components

  private keyboard: Keyboard;
  private grid: Grid;

  constructor(midi?: Midi, trackId?: string) {
    super(ViewType.Grid, midi, trackId);

    this.scene.background = new THREE.Color('#1c1c1c');
    this.orthoCamera.position.copy(DEFAULT_CAMERA_POSITION);

    this.keyboard = this.createComponent(Keyboard, this.keyRowHeight);
    this.grid = this.createComponent(Grid, this.keyRowHeight);
  }

  get camera(): THREE.OrthographicCamera {
    return this.orthoCamera;
  }

  override onUpdate(): void {
    this.clampVerticalPosition();
    // Update camera based on current zoom and offset
    this.camera.zoom = this.gridCamera.getZoom().y;
    this.camera.position.set(
      this.gridCamera.getPosition().x,
      this.gridCamera.getPosition().y,
      1,
    );
    this.camera.updateProjectionMatrix();
    this.keyboard.align();
    this.grid.align();
  }

  override onResize(width: number, height: number): void {
    super.onResize(width, height);
    this.gridCamera.resize(width, height);
    this.clampVerticalPosition();
    this.keyboard.align();
    this.grid.align();
  }

  override clone(): View {
    const cloned = new GridView(
      this.midi ?? undefined,
      this.trackId ?? undefined,
    );
    const size = this.gridCamera.getSize();
    cloned.gridCamera.resize(size.x, size.y);
    cloned.gridCamera.pan(this.gridCamera.getPosition());
    cloned.gridCamera.zoom(this.gridCamera.getZoom().subScalar(1));
    cloned.orthoCamera.copy(this.orthoCamera);
    return cloned;
  }

  override onWheel(event: WheelEvent): void {
    event.preventDefault();

    if (event.ctrlKey) {
      let zoomY = this.gridCamera.getZoom().y;
      zoomY *= 1 - event.deltaY * 0.001;
      zoomY = clamp(zoomY, 0.1, 10);
      this.gridCamera.zoomY(zoomY - this.gridCamera.getZoom().y);
      this.clampVerticalPosition();
      this.invalidate();
      return;
    }
    const newY = this.gridCamera.getPosition().y + event.deltaY;
    this.setOffsetY(newY);
  }

  override onPointerDown(event: PointerEvent): void {
    if (event.button !== 1) {
      return;
    }

    event.preventDefault();
    this.isPanning = true;
  }

  override onPointerMove(event: PointerEvent): void {
    if (!this.isPanning || (event.buttons & 4) === 0) {
      return;
    }

    event.preventDefault();
    const position = this.gridCamera.getPosition();
    const zoom = this.gridCamera.getZoom().y;
    position.x -= this.input.mouseDelta.x / zoom;
    position.y += this.input.mouseDelta.y / zoom;
    this.setOffset(position);
  }

  override onPointerUp(event: PointerEvent): void {
    if (event.button === 1) {
      this.isPanning = false;
    }
  }

  override onPointerCancel(): void {
    this.isPanning = false;
  }

  setOffset(offset: THREE.Vector2): void {
    const clampedOffset = offset.clone();
    clampedOffset.y = this.getClampedVerticalPosition(offset.y);
    this.gridCamera.pan(clampedOffset.sub(this.gridCamera.getPosition()));
    this.invalidate();
  }

  setOffsetX(x: number): void {
    const newOffset = this.gridCamera.getPosition();
    newOffset.x = x;
    this.setOffset(newOffset);
  }

  setOffsetY(y: number): void {
    const newOffset = this.gridCamera.getPosition();
    newOffset.y = y;
    this.setOffset(newOffset);
  }

  getOffset(): THREE.Vector2 {
    return this.gridCamera.getPosition();
  }

  private clampVerticalPosition(): void {
    const position = this.gridCamera.getPosition();
    const clampedY = this.getClampedVerticalPosition(position.y);
    this.gridCamera.pan(new THREE.Vector2(0, clampedY - position.y));
  }

  private getClampedVerticalPosition(positionY: number): number {
    const bounds = getKeyboardBounds(this.keyRowHeight);
    const viewportHeight =
      this.gridCamera.getSize().y / this.gridCamera.getZoom().y;
    const halfViewportHeight = viewportHeight / 2;
    const min = bounds.bottom + halfViewportHeight;
    const max = bounds.top - halfViewportHeight;

    if (min > max) {
      return (bounds.bottom + bounds.top) / 2;
    }

    return clamp(positionY, min, max);
  }
}

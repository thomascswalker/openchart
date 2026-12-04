import * as THREE from 'three';

export class GridCamera {
  /**
   * Position of the camera in the grid.
   * - X = time in seconds at the left-most edge of the grid
   * - Y = pitch at the bottom-most edge of the grid
   */
  private _position: THREE.Vector2 = new THREE.Vector2(0, 0);
  /**
   * Size of the grid in pixels.
   * - X = width (not including the keyboard)
   * - Y = height
   */
  private _size: THREE.Vector2 = new THREE.Vector2(1, 1);
  /**
   * Zoom level of the grid.
   * - X = horizontal zoom
   * - Y = vertical zoom
   */
  private _zoom: THREE.Vector2 = new THREE.Vector2(1, 1);

  resize(width: number, height: number): void {
    this._size.set(width, height);
  }

  getPosition(): THREE.Vector2 {
    return this._position.clone();
  }

  getSize(): THREE.Vector2 {
    return this._size.clone();
  }

  getZoom(): THREE.Vector2 {
    return this._zoom.clone();
  }

  zoom(delta: THREE.Vector2): void {
    this._zoom.add(delta);
  }

  zoomX(delta: number): void {
    this._zoom.x += delta;
  }

  zoomY(delta: number): void {
    this._zoom.y += delta;
  }

  pan(delta: THREE.Vector2): void {
    this._position.add(delta);
  }
}

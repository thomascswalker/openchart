import * as THREE from 'three';

import { Component, getComponentCamera } from '../../../component';
import { createShader } from './shader';
import { getKeyRect } from './utils';

export class PianoKeys extends Component {
  private geometry: THREE.PlaneGeometry | null = null;
  private whiteMaterial: THREE.ShaderMaterial | null = null;
  private whiteMatrices: THREE.Matrix4[] = [];
  private blackMaterial: THREE.ShaderMaterial | null = null;
  private blackMatrices: THREE.Matrix4[] = [];
  private _rowHeight: number;

  constructor(rowHeight: number) {
    super();
    this._rowHeight = rowHeight;
  }

  get rowHeight(): number {
    return this._rowHeight;
  }

  set rowHeight(rowHeight: number) {
    if (rowHeight === this._rowHeight) {
      return;
    }

    this._rowHeight = rowHeight;
    this.build();
  }

  clone(): PianoKeys {
    return new PianoKeys(this.rowHeight);
  }

  build(): THREE.Group {
    this.dispose();
    if (!this.geometry) {
      this.geometry = new THREE.PlaneGeometry(1, 1);
      this.whiteMaterial = createShader('#e8e8ec', '#b0b0b0');
      this.blackMaterial = createShader('#111111', '#555555');
      this.whiteMatrices = [];
      this.blackMatrices = [];
      const object = new THREE.Object3D();

      for (let pitch = 0; pitch < 128; pitch++) {
        const rect = getKeyRect(pitch, this.rowHeight);
        object.position.set(
          rect.x + rect.width / 2,
          rect.y + rect.height / 2,
          rect.z,
        );
        object.scale.set(rect.width, rect.height, 1);
        object.updateMatrix();

        (rect.isBlack ? this.blackMatrices : this.whiteMatrices).push(
          object.matrix.clone(),
        );
      }
    }

    this.group.clear();

    const whiteInstance = new THREE.InstancedMesh(
      this.geometry!,
      this.whiteMaterial!,
      this.whiteMatrices.length,
    );
    const blackInstance = new THREE.InstancedMesh(
      this.geometry!,
      this.blackMaterial!,
      this.blackMatrices.length,
    );

    this.whiteMatrices.forEach((matrix, index) => {
      whiteInstance.setMatrixAt(index, matrix);
    });
    this.blackMatrices.forEach((matrix, index) => {
      blackInstance.setMatrixAt(index, matrix);
    });

    whiteInstance.instanceMatrix.needsUpdate = true;
    blackInstance.instanceMatrix.needsUpdate = true;

    this.group.add(whiteInstance, blackInstance);
    return this.group;
  }

  align(): void {
    const camera = getComponentCamera(this);
    if (!(camera instanceof THREE.OrthographicCamera)) {
      throw new Error('PianoKeys requires an orthographic camera.');
    }
    // Vertical position is driven by the camera's offset.y, so keys stay at y=0.
    this.group.position.set(
      camera.position.x + camera.left / camera.zoom,
      0,
      0,
    );
  }

  override dispose(): void {
    this.geometry?.dispose();
    this.whiteMaterial?.dispose();
    this.blackMaterial?.dispose();
    this.geometry = null;
    this.whiteMaterial = null;
    this.blackMaterial = null;
    this.whiteMatrices = [];
    this.blackMatrices = [];
    super.dispose();
  }
}

import * as THREE from 'three';

import { Component } from '../../../component';
import { createShader } from './shader';
import { alignToCamera, getKeyRect } from './utils';

interface KeyConfig {
  readonly geometry: THREE.PlaneGeometry;
  readonly material: THREE.ShaderMaterial;
}

export interface PianoKeyConfig {
  geometry: THREE.PlaneGeometry;
  white: KeyConfig;
  black: KeyConfig;
  whiteMatrices: THREE.Matrix4[];
  blackMatrices: THREE.Matrix4[];
}

export class PianoKeys extends Component {
  private static configs = new Map<number, PianoKeyConfig>();

  private camera: THREE.OrthographicCamera | null;
  private readonly rowHeight: number;

  constructor(
    rowHeight: number,
    camera: THREE.OrthographicCamera | null = null,
  ) {
    super();
    this.rowHeight = rowHeight;
    this.camera = camera;
    this.build();
  }

  clone(): PianoKeys {
    return new PianoKeys(this.rowHeight, this.camera);
  }

  build(camera: THREE.OrthographicCamera | null = this.camera): THREE.Group {
    this.camera = camera;
    const config = this.buildConfig();

    this.group.clear();

    const whiteInstance = new THREE.InstancedMesh(
      config.geometry,
      config.white.material,
      config.whiteMatrices.length,
    );
    const blackInstance = new THREE.InstancedMesh(
      config.geometry,
      config.black.material,
      config.blackMatrices.length,
    );

    config.whiteMatrices.forEach((matrix, index) => {
      whiteInstance.setMatrixAt(index, matrix);
    });
    config.blackMatrices.forEach((matrix, index) => {
      blackInstance.setMatrixAt(index, matrix);
    });

    whiteInstance.instanceMatrix.needsUpdate = true;
    blackInstance.instanceMatrix.needsUpdate = true;

    this.group.add(whiteInstance, blackInstance);
    this.alignToCamera(camera);
    return this.group;
  }

  alignToCamera(camera: THREE.OrthographicCamera | null = this.camera): void {
    if (camera) {
      alignToCamera(this.group, camera);
    }
  }

  getConfig() {
    const config = this.buildConfig();
    return config;
  }

  override dispose(): void {
    super.dispose();
  }

  static disposeConfig(rowHeight?: number): void {
    if (rowHeight !== undefined) {
      PianoKeys.disposeConfigEntry(rowHeight);
      return;
    }

    for (const height of [...PianoKeys.configs.keys()]) {
      PianoKeys.disposeConfigEntry(height);
    }
  }

  private static disposeConfigEntry(rowHeight: number): void {
    const config = PianoKeys.configs.get(rowHeight);
    if (!config) {
      return;
    }
    config.geometry.dispose();
    config.white.material.dispose();
    config.black.material.dispose();
    PianoKeys.configs.delete(rowHeight);
  }

  private buildConfig(): PianoKeyConfig {
    const existing = PianoKeys.configs.get(this.rowHeight);
    if (existing) {
      return existing;
    }

    const geometry = new THREE.PlaneGeometry(1, 1);
    const white: KeyConfig = {
      geometry,
      material: createShader('#e8e8ec', '#b0b0b0'),
    };
    const black: KeyConfig = {
      geometry,
      material: createShader('#111111', '#555555'),
    };
    const whiteMatrices: THREE.Matrix4[] = [];
    const blackMatrices: THREE.Matrix4[] = [];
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

      (rect.isBlack ? blackMatrices : whiteMatrices).push(
        object.matrix.clone(),
      );
    }

    const config = {
      geometry,
      white,
      black,
      whiteMatrices,
      blackMatrices,
    };
    PianoKeys.configs.set(this.rowHeight, config);
    return config;
  }
}

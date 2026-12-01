import * as THREE from 'three';

import { Component } from '../../../component';
import { alignToCamera, getKeyRect } from './utils';

class KeyConfig {
  constructor(
    readonly geometry: THREE.PlaneGeometry,
    readonly material: THREE.MeshBasicMaterial,
    readonly color: THREE.Color,
  ) {}
}

export interface PianoKeyConfig {
  geometry: THREE.PlaneGeometry;
  white: KeyConfig;
  black: KeyConfig;
  whiteMatrices: THREE.Matrix4[];
  blackMatrices: THREE.Matrix4[];
  counts: { white: number; black: number };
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
      config.counts.white,
    );
    const blackInstance = new THREE.InstancedMesh(
      config.geometry,
      config.black.material,
      config.counts.black,
    );

    config.whiteMatrices.forEach((matrix, index) => {
      whiteInstance.setMatrixAt(index, matrix);
      whiteInstance.setColorAt(index, config.white.color);
    });
    config.blackMatrices.forEach((matrix, index) => {
      blackInstance.setMatrixAt(index, matrix);
      blackInstance.setColorAt(index, config.black.color);
    });

    whiteInstance.instanceMatrix.needsUpdate = true;
    if (whiteInstance.instanceColor) {
      whiteInstance.instanceColor.needsUpdate = true;
    }
    blackInstance.instanceMatrix.needsUpdate = true;
    if (blackInstance.instanceColor) {
      blackInstance.instanceColor.needsUpdate = true;
    }

    this.group.add(whiteInstance, blackInstance);
    this.alignToCamera(camera);
    return this.group;
  }

  alignToCamera(camera: THREE.OrthographicCamera | null = this.camera): void {
    if (camera) {
      alignToCamera(this.group, camera);
    }
  }

  getConfig(): {
    geometry: THREE.PlaneGeometry;
    whiteMaterial: THREE.MeshBasicMaterial;
    blackMaterial: THREE.MeshBasicMaterial;
    counts: { white: number; black: number };
  } {
    const config = this.buildConfig();
    return {
      geometry: config.geometry,
      whiteMaterial: config.white.material,
      blackMaterial: config.black.material,
      counts: config.counts,
    };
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
    const white = new KeyConfig(
      geometry,
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      new THREE.Color(0xe8e8ec),
    );
    const black = new KeyConfig(
      geometry,
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      new THREE.Color(0x111111),
    );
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
      counts: {
        white: whiteMatrices.length,
        black: blackMatrices.length,
      },
    };
    PianoKeys.configs.set(this.rowHeight, config);
    return config;
  }
}

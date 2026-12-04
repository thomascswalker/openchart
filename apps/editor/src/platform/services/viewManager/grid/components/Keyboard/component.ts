import * as THREE from 'three';

import { Component, getComponentCamera } from '../../../component';
import pixelShader from './frag.glsl?raw';
import {
  MIDI_MIN_PITCH,
  MIDI_PITCH_MAX_EXCLUSIVE,
  formatOctaveLabel,
  getKeyRect,
  getOctaveLabelPitches,
} from './utils';
import vertexShader from './vert.glsl?raw';

export const BORDER_PERCENT = 0.05;
const LABEL_WIDTH = 16;
const LABEL_HEIGHT = 12;
const LABEL_RIGHT_PADDING = 2;

export class Keyboard extends Component {
  static id: string = 'keyboard';
  private geometry: THREE.PlaneGeometry | null = null;
  private whiteMaterial: THREE.ShaderMaterial | null = null;
  private whiteMatrices: THREE.Matrix4[] = [];
  private blackMaterial: THREE.ShaderMaterial | null = null;
  private blackMatrices: THREE.Matrix4[] = [];
  private labels: THREE.Sprite[] = [];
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

  clone(): Keyboard {
    return new Keyboard(this.rowHeight);
  }

  build(): THREE.Group {
    this.dispose();
    if (!this.geometry) {
      this.geometry = new THREE.PlaneGeometry(1, 1);
      this.whiteMaterial = this.createShader('#e8e8ec', '#b0b0b0');
      this.blackMaterial = this.createShader('#111111', '#555555');
      this.whiteMatrices = [];
      this.blackMatrices = [];
      const object = new THREE.Object3D();

      for (
        let pitch = MIDI_MIN_PITCH;
        pitch < MIDI_PITCH_MAX_EXCLUSIVE;
        pitch++
      ) {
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
    this.labels = this.createOctaveLabels();
    if (this.labels.length > 0) {
      this.group.add(...this.labels);
    }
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
    this.group.scale.x = 1 / camera.zoom;
  }

  override dispose(): void {
    for (const label of this.labels) {
      label.material.map?.dispose();
      label.material.dispose();
    }
    this.geometry?.dispose();
    this.whiteMaterial?.dispose();
    this.blackMaterial?.dispose();
    this.geometry = null;
    this.whiteMaterial = null;
    this.blackMaterial = null;
    this.whiteMatrices = [];
    this.blackMatrices = [];
    this.labels = [];
    super.dispose();
  }

  private createOctaveLabels(): THREE.Sprite[] {
    if (typeof document === 'undefined') {
      return [];
    }

    return getOctaveLabelPitches().flatMap((pitch) => {
      const rect = getKeyRect(pitch, this.rowHeight);
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 24;
      const context = canvas.getContext('2d');
      if (!context) {
        return [];
      }

      context.font = '600 18px sans-serif';
      context.textAlign = 'right';
      context.textBaseline = 'middle';
      context.fillStyle = '#333333';
      context.fillText(formatOctaveLabel(pitch), 30, 12);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;

      const label = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: texture,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      label.center.set(1, 0.5);
      label.position.set(
        rect.width - LABEL_RIGHT_PADDING,
        rect.y + rect.height / 2,
        2,
      );
      label.scale.set(LABEL_WIDTH, LABEL_HEIGHT, 1);
      label.renderOrder = 2;
      return [label];
    });
  }

  override createShader(
    fill?: THREE.ColorRepresentation,
    border?: THREE.ColorRepresentation,
  ): THREE.ShaderMaterial {
    const shader = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader: pixelShader,
      uniforms: {
        uFillColor: { value: new THREE.Color(fill) },
        uBorderColor: { value: new THREE.Color(border) },
        uBorderHeight: { value: BORDER_PERCENT },
      },
    });
    return shader;
  }
}

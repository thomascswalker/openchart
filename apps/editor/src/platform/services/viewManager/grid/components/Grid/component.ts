import * as THREE from 'three';

import { Component, getComponentCamera } from '../../../component';
import { KEYBOARD_WIDTH } from '../../constants';
import { MIDI_MIN_PITCH, MIDI_PITCH_MAX_EXCLUSIVE } from '../Keyboard/utils';
import { GridPalette } from '../palette';
import type { GridUniforms } from '../uniforms';
import fragmentShader from './frag.glsl?raw';
import vertexShader from './vert.glsl?raw';

/**
 * Single plane rendering each pitch row through the pixel shader.
 */
export class Grid extends Component {
  static id: string = 'grid';
  private geometry: THREE.PlaneGeometry | null = null;
  private material: THREE.ShaderMaterial | null = null;
  private uniforms: GridUniforms | null = null;
  private readonly rowHeight: number;

  constructor(rowHeight: number) {
    super();
    this.rowHeight = rowHeight;
  }

  protected override build(): void {
    this.geometry = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
    this.material = this.createShader();
    this.group.add(new THREE.Mesh(this.geometry, this.material));
  }

  align(): void {
    const camera = getComponentCamera(this);
    if (!(camera instanceof THREE.OrthographicCamera)) {
      throw new Error('Grid requires an orthographic camera.');
    }
    if (!this.material || !this.uniforms) {
      return;
    }

    const width = camera.right - camera.left;
    const height = camera.top - camera.bottom;
    const worldWidth = width / camera.zoom;
    const worldHeight = height / camera.zoom;
    const keyboardWorldWidth = KEYBOARD_WIDTH / camera.zoom;

    this.group.position.set(
      camera.position.x + camera.left / camera.zoom + keyboardWorldWidth,
      camera.position.y + camera.bottom / camera.zoom,
      0,
    );
    this.group.scale.set(
      Math.max(worldWidth - keyboardWorldWidth, 0),
      worldHeight,
      1,
    );

    this.uniforms.uKeyboardWidth.value = KEYBOARD_WIDTH;
    this.uniforms.uViewport.value.set(width, height);
  }

  protected override createShader(): THREE.ShaderMaterial {
    this.uniforms = {
      uKeyboardWidth: { value: KEYBOARD_WIDTH },
      uViewport: { value: new THREE.Vector2() },
      uRowHeight: { value: this.rowHeight },
      uPitchMin: { value: MIDI_MIN_PITCH },
      uPitchMax: { value: MIDI_PITCH_MAX_EXCLUSIVE },
      uRow: { value: GridPalette.rowColor },
      uRowAlt: { value: GridPalette.rowAltColor },
      uRowSeparator: { value: GridPalette.rowSeparator },
      uOutOfRange: { value: GridPalette.outOfRange },
    };

    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
    });
  }

  override dispose(): void {
    this.geometry?.dispose();
    this.material?.dispose();
    this.geometry = null;
    this.material = null;
    this.uniforms = null;
    super.dispose();
  }
}

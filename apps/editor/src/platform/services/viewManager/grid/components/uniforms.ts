import * as THREE from 'three';

export interface GridUniforms {
  [uniform: string]: THREE.IUniform;
  uKeyboardWidth: THREE.IUniform<number>;
  uViewport: THREE.IUniform<THREE.Vector2>;
  uRowHeight: THREE.IUniform<number>;
  uPitchMin: THREE.IUniform<number>;
  uPitchMax: THREE.IUniform<number>;
  uRow: THREE.IUniform<THREE.Color>;
  uRowAlt: THREE.IUniform<THREE.Color>;
  uRowSeparator: THREE.IUniform<THREE.Color>;
  uOutOfRange: THREE.IUniform<THREE.Color>;
}

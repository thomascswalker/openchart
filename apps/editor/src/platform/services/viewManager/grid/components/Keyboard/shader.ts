import * as THREE from 'three';

import pixelShader from './frag.glsl?raw';
import vertexShader from './vert.glsl?raw';

export const BORDER_PERCENT = 0.05;

export function createShader(
  fillColor: THREE.ColorRepresentation,
  borderColor: THREE.ColorRepresentation,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader: pixelShader,
    uniforms: {
      uFillColor: { value: new THREE.Color(fillColor) },
      uBorderColor: { value: new THREE.Color(borderColor) },
      uBorderHeight: { value: BORDER_PERCENT },
    },
  });
}

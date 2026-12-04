varying vec2 vUv;

void main() {
  vUv = uv;
  mat4 model = modelMatrix;
  #ifdef USE_INSTANCING
    model = modelMatrix * instanceMatrix;
  #endif
  gl_Position = projectionMatrix * viewMatrix * model * vec4(position, 1.0);
}

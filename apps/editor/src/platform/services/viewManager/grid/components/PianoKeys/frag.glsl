varying vec2 vUv;

uniform vec3 uFillColor;
uniform vec3 uBorderColor;
uniform float uBorderHeight;

void main() {
  vec3 color = vUv.y < uBorderHeight ? uBorderColor : uFillColor;
  gl_FragColor = vec4(color, 1.0);
}

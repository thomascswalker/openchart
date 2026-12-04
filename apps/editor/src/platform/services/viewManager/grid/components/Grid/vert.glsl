varying float vPitch;

uniform float uRowHeight;

void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vPitch = worldPosition.y / uRowHeight;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
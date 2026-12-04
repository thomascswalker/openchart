varying float vPitch;

uniform float uPitchMin;
uniform float uPitchMax;
uniform vec3 uRow;
uniform vec3 uRowAlt;
uniform vec3 uRowSeparator;
uniform vec3 uOutOfRange;

void main() {
    if (vPitch < uPitchMin || vPitch >= uPitchMax) {
        gl_FragColor = vec4(uOutOfRange, 1.0);
        return;
    }

    float rowPosition = fract(vPitch);
    float distanceToSeparator = min(rowPosition, 1.0 - rowPosition);
    float pixelPitch = max(fwidth(vPitch), 0.0001);
    float separator = 1.0 - smoothstep(
        pixelPitch * 0.25,
        pixelPitch * 0.75,
        distanceToSeparator
    );

    vec3 row = mix(uRow, uRowAlt, mod(floor(vPitch), 2.0));
    gl_FragColor = vec4(mix(row, uRowSeparator, separator), 1.0);
}
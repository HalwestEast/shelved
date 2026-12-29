/**
 * The light on the book under the mouse, on the homepage and in lists. This is
 * a part of a shader: a small program that the graphics card runs for every
 * pixel. The shader around it has to have `cover`, `ratio`, `hover`, `pointer`
 * and `place`, where (0, 0) is the bottom left of the cover.
 */
export const LIGHT = /* glsl */ `
  // A soft light that follows the pointer, as if the cover was glossy.
  vec3 lit(vec3 color) {
    vec2 toPointer = (place - pointer) * vec2(ratio, 1.0);
    float near = exp(-dot(toPointer, toPointer) * 7.0);

    // Pull red and blue apart a tiny bit, more and more away from the pointer.
    vec2 shift = (place - pointer) * 0.003 * hover;
    color.r = texture2D(cover, clamp(place - shift, 0.0, 1.0)).r;
    color.b = texture2D(cover, clamp(place + shift, 0.0, 1.0)).b;

    // Faint bands of colour, like on a soap bubble. Three waves, one each for
    // red, green and blue.
    float band = dot(toPointer, vec2(0.7, 0.9));
    vec3 sheen = cos(6.28318 * (band + vec3(0.0, 0.33, 0.67)));

    // Dark parts of the cover get less colour, so black stays black.
    float bright = dot(color, vec3(0.3, 0.59, 0.11));
    color *= mix(0.9, 1.0, near);
    return color + near * 0.1 + sheen * 0.06 * (0.4 + near) * (0.2 + bright);
  }
`;

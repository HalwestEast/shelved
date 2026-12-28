import { Color, Vector2, type Texture } from "three";

// The shader of the books on the homepage. A shader is a small program
// that the graphics card runs for every pixel. This one blurs and fades the
// books at the back, and lights up the book under the pointer.

export function createBookUniforms(cover: Texture, ratio: number) {
  return {
    cover: { value: cover },
    ratio: { value: ratio }, // width / height
    background: { value: new Color() },
    blur: { value: 0 }, // how far it spreads: 1 = the height of the book
    fade: { value: 0 }, // 0 = the plain cover, 1 = only the background
    hover: { value: 0 }, // 0 = the plain cover, 1 = the full light
    pointer: { value: new Vector2(0.5, 0.5) }, // (0, 0) is the bottom left
  };
}

export const BOOK_VERTEX = /* glsl */ `
  uniform float ratio;
  uniform float blur;
  varying vec2 place; // on the cover: from (0, 0) to (1, 1)

  void main() {
    // A blurred book needs some space around it for its soft edges.
    vec2 size = 1.0 + 2.0 * blur / vec2(ratio, 1.0);
    place = (uv - 0.5) * size + 0.5;
    gl_Position = projectionMatrix * modelViewMatrix
      * vec4(position.xy * size, 0.0, 1.0);
  }
`;

export const BOOK_FRAGMENT = /* glsl */ `
  uniform sampler2D cover;
  uniform float ratio;
  uniform vec3 background;
  uniform float blur;
  uniform float fade;
  uniform float hover;
  uniform vec2 pointer;
  varying vec2 place;

  const int SAMPLES = 32;
  const float GOLDEN_ANGLE = 2.39996;

  // The average of many points in a circle around this one. Points outside the
  // cover are transparent, so the edges become soft too.
  vec4 blurred() {
    // Take each point from a smaller copy of the cover, to leave no gaps.
    vec2 pixels = vec2(textureSize(cover, 0));
    vec2 stride = max(abs(dFdx(place)), abs(dFdy(place))) * pixels;
    float level = log2(max(max(stride.x, stride.y), blur * pixels.y * 0.3));

    vec4 sum = vec4(0.0);
    for (int i = 0; i < SAMPLES; i++) {
      float distance = blur * sqrt((float(i) + 0.5) / float(SAMPLES));
      float angle = float(i) * GOLDEN_ANGLE;
      vec2 point = place
        + distance * vec2(cos(angle), sin(angle)) / vec2(ratio, 1.0);
      vec2 inside = step(vec2(0.0), point) * step(point, vec2(1.0));
      sum += vec4(textureLod(cover, point, level).rgb, 1.0)
        * inside.x * inside.y;
    }
    return sum / float(SAMPLES);
  }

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

  void main() {
    vec4 color = blur > 0.001
      ? blurred()
      : vec4(texture2D(cover, place).rgb, 1.0);
    if (color.a < 0.004) discard;
    color.rgb /= color.a;
    if (hover > 0.0) color.rgb = mix(color.rgb, lit(color.rgb), hover);
    gl_FragColor = vec4(mix(color.rgb, background, fade), color.a);
  }
`;

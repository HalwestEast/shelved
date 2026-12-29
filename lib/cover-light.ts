import gsap from "gsap";
import { LIGHT } from "@/lib/light-shader";

// The light of the homepage, for a cover that is a normal <img>. A canvas with
// the lit cover lies on top of the image while the mouse is over it.

const FADE_TIME = 0.45; // seconds
const FOLLOW_TIME = 0.5; // how far the light stays behind the mouse, in seconds

const VERTEX = `#version 300 es
in vec2 position;
out vec2 place; // on the cover: from (0, 0) to (1, 1)
void main() {
  place = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
#define texture2D texture // its name in this version of the language
precision highp float;
in vec2 place;
out vec4 result;
uniform sampler2D cover;
uniform float ratio; // width / height
uniform float hover; // 0 = the plain cover, 1 = the full light
uniform vec2 pointer;
${LIGHT}
void main() {
  vec3 plain = texture2D(cover, place).rgb;
  result = vec4(mix(plain, lit(plain), hover), 1.0);
}`;

type Point = { x: number; y: number };

export type CoverLight = {
  /** Moves the light. (0, 0) is the bottom left of the cover, (1, 1) the top right. */
  move: (to: Point) => void;
  /** Fades the light out, and then removes it. */
  hide: () => void;
  destroy: () => void;
};

/**
 * Puts a light on the image inside `box`. Returns null if that isn't possible,
 * for example because the image hasn't loaded yet.
 */
export function createCoverLight(
  box: HTMLElement,
  start: Point,
  onEnd: () => void,
): CoverLight | null {
  const image = box.querySelector("img");
  if (!image?.complete || !image.naturalWidth) return null;
  const painter = getPainter();
  if (!painter) return null;

  // First draw the plain cover, cropped like `object-fit: cover` does it.
  const canvas = document.createElement("canvas");
  const sharpness = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(image.offsetWidth * sharpness);
  canvas.height = Math.round(image.offsetHeight * sharpness);
  const context = canvas.getContext("2d");
  if (!context || !canvas.width || !canvas.height) return null;
  const scale = Math.max(
    canvas.width / image.naturalWidth,
    canvas.height / image.naturalHeight,
  );
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    (canvas.width - width) / 2,
    (canvas.height - height) / 2,
    width,
    height,
  );
  const texture = painter.createTexture(canvas);

  canvas.className = "pointer-events-none absolute inset-0 size-full";
  canvas.setAttribute("aria-hidden", "true");
  image.after(canvas);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const light = { ...start, hover: 0 };
  let ended = false;

  function draw() {
    if (!painter!.paint(context!, texture, light)) destroy();
  }

  function fade(hover: number, onComplete?: () => void) {
    gsap.to(light, {
      hover,
      duration: FADE_TIME,
      ease: "power2.out",
      overwrite: "auto",
      onUpdate: draw,
      onComplete,
    });
  }

  function destroy() {
    if (ended) return;
    ended = true;
    gsap.killTweensOf(light);
    painter!.deleteTexture(texture);
    canvas.remove();
    onEnd();
  }

  let shown = false;
  return {
    move({ x, y }) {
      if (!shown) fade(1);
      shown = true;
      gsap.to(light, {
        x,
        y,
        duration: still ? 0 : FOLLOW_TIME,
        ease: "power3.out",
        overwrite: "auto",
        onUpdate: draw,
      });
    },
    hide() {
      if (shown) fade(0, destroy);
      shown = false;
    },
    destroy,
  };
}

type Painter = ReturnType<typeof createPainter>;
let sharedPainter: Painter | null = null;

// Browsers limit how many WebGL canvases a page can have, and starting one takes
// a moment. So all covers share one that is never on the page itself.
function getPainter() {
  if (sharedPainter?.isLost()) sharedPainter = null;
  try {
    sharedPainter ??= createPainter();
  } catch (error) {
    console.warn("Covers have no light:", error);
  }
  return sharedPainter;
}

function createPainter() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2");
  if (!gl) throw new Error("WebGL 2 is not available");
  const program = createProgram(gl);
  gl.useProgram(program);

  // One triangle that is large enough to cover the whole canvas.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); // (0, 0) is the bottom left

  const ratioAt = gl.getUniformLocation(program, "ratio");
  const hoverAt = gl.getUniformLocation(program, "hover");
  const pointerAt = gl.getUniformLocation(program, "pointer");

  return {
    isLost: () => gl.isContextLost(),

    createTexture(source: HTMLCanvasElement) {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        source,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    },

    deleteTexture: (texture: WebGLTexture) => gl.deleteTexture(texture),

    /** Draws a lit cover on its own canvas. Returns false if that failed. */
    paint(
      target: CanvasRenderingContext2D,
      texture: WebGLTexture,
      light: Point & { hover: number },
    ) {
      if (gl.isContextLost()) return false;
      const { width, height } = target.canvas;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1f(ratioAt, width / height);
      gl.uniform1f(hoverAt, light.hover);
      gl.uniform2f(pointerAt, light.x, light.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      target.drawImage(canvas, 0, 0);
      return true;
    },
  };
}

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Could not create a shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "Shader did not compile");
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Program did not link");
  }
  return program;
}

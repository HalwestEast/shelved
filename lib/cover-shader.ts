// A small WebGL ripple that follows the pointer over a book cover. The canvas
// exists only while a cover is hovered, because browsers limit how many WebGL
// contexts a page can have at once.

const VERTEX = `#version 300 es
in vec2 position;
out vec2 uv;
void main() {
  uv = vec2(position.x, -position.y) * 0.5 + 0.5; // (0, 0) is the top left
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D cover;
uniform vec2 pointer;
uniform float aspect;   // width / height
uniform float time;     // seconds
uniform float strength; // 0 = plain cover, 1 = full effect

void main() {
  vec2 toPixel = (uv - pointer) * vec2(aspect, 1.0);
  float dist = length(toPixel);
  vec2 direction = toPixel / max(dist, 0.001);

  // Rings that travel outwards and fade with distance.
  float ripple = sin(dist * 30.0 - time * 5.0) * exp(-dist * 4.0);

  // Keep the borders still, so the cover keeps its shape.
  vec2 edge = smoothstep(0.0, 0.1, uv) * smoothstep(0.0, 0.1, 1.0 - uv);
  vec2 offset = direction * ripple * 0.015 * strength * edge.x * edge.y;

  // Shift red and blue by different amounts for a slight glassy fringe.
  color = vec4(
    texture(cover, uv + offset * 1.4).r,
    texture(cover, uv + offset).g,
    texture(cover, uv + offset * 0.6).b,
    1.0
  );
  color.rgb += exp(-dist * dist * 12.0) * 0.12 * strength;
}`;

export type CoverShader = {
  move: (clientX: number, clientY: number) => void;
  setActive: (active: boolean) => void;
  destroy: () => void;
};

export function createCoverShader(
  container: HTMLElement,
  src: string,
  canvasClassName: string,
  onEnd: () => void,
): CoverShader {
  const canvas = document.createElement("canvas");
  canvas.className = canvasClassName;
  const abort = new AbortController();
  const pointer = { x: 0.5, y: 0.5 };
  let gl: WebGL2RenderingContext | null = null;
  let frame = 0;
  let active = true;
  let ended = false;

  function destroy() {
    if (ended) return;
    ended = true;
    abort.abort();
    cancelAnimationFrame(frame);
    canvas.remove();
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    onEnd();
  }

  async function start() {
    const res = await fetch(src, { signal: abort.signal });
    if (!res.ok) throw new Error(`Cover request failed: ${res.status}`);
    const original = await createImageBitmap(await res.blob());

    // Draw at the size shown on screen, not the size of the original file.
    const { width, height } = container.getBoundingClientRect();
    const scale =
      Math.min(width / original.width, height / original.height) *
      Math.min(devicePixelRatio, 2);
    canvas.width = Math.max(1, Math.round(original.width * scale));
    canvas.height = Math.max(1, Math.round(original.height * scale));
    const image = await createImageBitmap(original, {
      resizeWidth: canvas.width,
      resizeHeight: canvas.height,
      resizeQuality: "high",
    });
    original.close();
    if (ended) return image.close();

    gl = canvas.getContext("webgl2");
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

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    image.close();

    const uniform = (name: string) => gl!.getUniformLocation(program, name);
    const pointerAt = uniform("pointer");
    const timeAt = uniform("time");
    const strengthAt = uniform("strength");
    gl.uniform1f(uniform("aspect"), canvas.width / canvas.height);

    const startTime = performance.now();
    let last = startTime;
    let strength = 0;

    function draw(now: number) {
      if (!gl) return;
      // Ease in on hover and out on leave, then remove the canvas.
      const step = Math.max(0, now - last) / 400;
      last = now;
      strength = Math.min(1, Math.max(0, strength + (active ? step : -step)));
      if (!active && strength === 0) return destroy();

      gl.uniform2f(pointerAt, pointer.x, pointer.y);
      gl.uniform1f(timeAt, (now - startTime) / 1000);
      gl.uniform1f(strengthAt, strength);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      frame = requestAnimationFrame(draw);
    }
    // Add the canvas first: if the pointer has already left, draw() removes it.
    container.append(canvas);
    draw(startTime);
  }

  // The normal cover stays underneath, so on any failure just remove the effect.
  start().catch((error) => {
    if (!ended) console.warn("Cover shader skipped:", error);
    destroy();
  });

  return {
    move(clientX, clientY) {
      // The cover sits at the bottom left of its box and may not fill it.
      const box = container.getBoundingClientRect();
      const scale = Math.min(
        box.width / canvas.width,
        box.height / canvas.height,
      );
      const height = canvas.height * scale;
      pointer.x = (clientX - box.left) / (canvas.width * scale);
      pointer.y = (clientY - (box.bottom - height)) / height;
    },
    setActive(value) {
      active = value;
    },
    destroy,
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

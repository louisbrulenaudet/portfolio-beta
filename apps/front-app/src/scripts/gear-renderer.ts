export async function compile(gl: WebGL2RenderingContext, url?: string) {
  if (!url) {
    return undefined;
  }
  const source = await (await fetch(url)).text();
  const parts = source.split(/\/\/ fragment\r?\n/u);
  const program = gl.createProgram();
  for (const [i, type] of [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].entries()) {
    const shader = gl.createShader(type);
    if (!shader) {
      return undefined;
    }
    gl.shaderSource(shader, parts[i]);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return undefined;
  }
  gl.useProgram(program);
  return (name: string) => gl.getUniformLocation(program, name);
}
// All floats share a program and a drawing buffer. A separate WebGL
// context per float would exhaust the context limit on some phones.
const maxResolution = Math.min(700, Math.ceil(innerWidth * 0.8));
async function studio(vinyl?: string) {
  const surface = document.createElement("canvas");
  surface.width = surface.height = maxResolution;
  const gl = surface.getContext("webgl2");
  if (!gl) {
    return undefined;
  }
  const uniform = await compile(gl, vinyl);
  if (!uniform) {
    return undefined;
  }
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.SCISSOR_TEST);
  surface.addEventListener("webglcontextlost", () => {
    shared = undefined;
  });
  return { gl, surface, angle: uniform("angle"), motion: uniform("motion") };
}
let shared: ReturnType<typeof studio> | undefined;

async function makeTexture(gl: WebGL2RenderingContext, url?: string) {
  // Unprinted models still need a complete sampler.
  let image: HTMLImageElement | ImageData;
  if (url) {
    image = new Image();
    image.src = url;
    await image.decode();
  } else {
    image = new ImageData(1, 1);
  }
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  return texture;
}

// Mesh header: vertex count (uint32 LE). Each vertex packs position (3 × int16),
// normal (3 × int8) and colour (3 × uint8), followed by uint16 triangle indices.
export async function renderer(button: HTMLButtonElement, lost: () => void) {
  const scene = await (shared ??= studio(button.parentElement?.dataset.vinyl));
  if (!scene) {
    return undefined;
  }
  const { gl, surface, angle, motion } = scene;
  const response = await fetch(button.dataset.mesh ?? "");
  if (!response.ok) {
    return undefined;
  }
  const mesh = await response.arrayBuffer();
  const texture = await makeTexture(gl, button.dataset.print);
  const geometry = gl.createVertexArray();
  gl.bindVertexArray(geometry);
  const bytes = new DataView(mesh).getUint32(0, true) * 12;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Uint8Array(mesh, 4, bytes),
    gl.STATIC_DRAW,
  );
  for (const [slot, type, offset] of [
    [0, gl.SHORT, 0],
    [1, gl.BYTE, 6],
    [2, gl.UNSIGNED_BYTE, 9],
  ] as const) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, 3, type, true, 12, offset);
  }
  const indices = new Uint16Array(mesh, bytes + 4);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const canvas = document.createElement("canvas");
  const target = canvas.getContext("2d");
  if (!target) {
    return undefined;
  }
  surface.addEventListener("webglcontextlost", () => {
    canvas.remove();
    lost();
  });
  const size = Math.min(
    maxResolution,
    Math.ceil(button.offsetWidth * (devicePixelRatio > 1.5 ? 2 : 1.5)),
  );
  canvas.width = canvas.height = size;
  // Replace every pixel, including transparent cutouts.
  target.globalCompositeOperation = "copy";
  // The poster and the model share a transform. Only a reaction needs a mesh.
  canvas.hidden = true;
  button.firstElementChild?.append(canvas);
  return (pose: number[], index: number, action: number) => {
    if (!action && canvas.hidden) {
      return;
    }
    canvas.hidden = !action;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.bindVertexArray(geometry);
    gl.viewport(0, maxResolution - size, size, size);
    gl.scissor(0, maxResolution - size, size, size);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(angle, pose);
    gl.uniform2f(motion, index, action);
    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    target.drawImage(surface, 0, 0, size, size, 0, 0, size, size);
  };
}

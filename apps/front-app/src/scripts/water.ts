import { waveSpeed, spread, frequency, damping } from "./gear-physics";
import { compile, makeTexture } from "./gear-renderer";

export function bindWater(
  stage: HTMLElement,
  paused: HTMLInputElement,
  reduced: MediaQueryList,
  tick: (dt: number, time: number, poses: Float32Array) => boolean,
) {
  const waves = new Float32Array(48);
  const poses = new Float32Array(stage.childElementCount * 8);
  let seconds = 0,
    activeUntil = 2.5,
    index = 0,
    frame = 0,
    last = 0,
    lastDraw = 0,
    visible = false,
    moving = false,
    started = false;
  let paint: Awaited<ReturnType<typeof water>>;
  const animate = () => !paused.checked && !reduced.matches;
  const schedule = () => {
    if (!frame && visible && !document.hidden) {
      last = 0;
      frame = requestAnimationFrame(draw);
    }
  };
  const disturb = (x: number, y: number, energy = 3) => {
    if (animate()) {
      waves.set([x, y, seconds, energy], index);
      index = (index + 4) % waves.length;
      activeUntil = seconds + 2.5;
      schedule();
    }
  };
  const draw = (now: number) => {
    // Never carry time across sleep. Keep the final pose even on a short frame.
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    const elapsed = (now - lastDraw) / 1000;
    const surface = !reduced.matches && paint;
    const flowing = surface && !paused.checked;
    const pending = surface && elapsed < 0.032;
    if (moving || !pending) {
      if (flowing) {
        seconds += dt;
      }
      moving = tick(dt, flowing ? seconds : -1, poses) && !reduced.matches;
      if (surface && !pending) {
        surface(seconds, last ? elapsed : 1 / 30);
        lastDraw = now;
      }
      last = now;
    }
    frame =
      moving || pending || (flowing && seconds < activeUntil)
        ? requestAnimationFrame(draw)
        : 0;
  };
  const start = async () => {
    // Keep the CSS surface if the texture or shader fails.
    paint = await water(stage, waves, poses).catch(() => undefined);
    schedule();
  };
  const update = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (visible && animate() && !started) {
      started = true;
      void start();
    }
    schedule();
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(stage);
  reduced.addEventListener("change", update);
  paused.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  let previous = -Infinity;
  const ripple = (e: PointerEvent) => {
    const hover = e.type === "pointermove";
    if (hover && (e.buttons || e.timeStamp - previous < 85)) {
      return;
    }
    previous = e.timeStamp;
    const rect = stage.getBoundingClientRect();
    disturb(e.clientX - rect.x, e.clientY - rect.y, hover ? 0.72 : 2.4);
  };
  stage.parentElement?.addEventListener("pointermove", ripple);
  stage.parentElement?.addEventListener("pointerdown", ripple);

  return {
    disturb,
    wake: () => {
      moving = true;
      schedule();
    },
    waves,
  };
}

async function water(
  stage: HTMLElement,
  waves: Float32Array,
  poses: Float32Array,
) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) {
    return undefined;
  }
  const [uniform] = await Promise.all([
    compile(gl, stage.dataset.water),
    makeTexture(gl, stage.dataset.floor),
  ]);
  if (!uniform) {
    return undefined;
  }
  const pool = uniform("pool");
  const floats = uniform("floats");
  const pulses = uniform("pulses");
  gl.uniform4f(uniform("profile"), waveSpeed, spread, frequency, damping);
  let budget = 1_200_000,
    headroom = 0;
  canvas.addEventListener("webglcontextlost", () => canvas.remove());
  stage.before(canvas);
  return (seconds: number, dt: number) => {
    // A missed water deadline costs ten good frames. Ignore isolated stalls.
    headroom += dt > 0.044 ? -10 : 1;
    if (headroom <= -50 || headroom >= 60) {
      budget = Math.min(
        1_200_000,
        Math.max(150_000, budget * (headroom > 0 ? 2 : 0.5)),
      );
      headroom = 0;
    }
    if (!canvas.isConnected) {
      return;
    }
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const scale = Math.min(
      devicePixelRatio,
      1.5,
      Math.sqrt(budget / (width * height)),
    );
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform3f(pool, width, height, seconds);
    gl.uniform4fv(pulses, waves);
    gl.uniform4fv(floats, poses);
    // Each of 72 strips joins two rows of 121 vertices.
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 242, 72);
  };
}

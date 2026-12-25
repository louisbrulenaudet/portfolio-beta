import {
  body,
  floatOnWaves,
  releaseSpin,
  simulate,
  steer,
} from "./gear-physics";
import { renderer } from "./gear-renderer";
import { bindWater } from "./water";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function object(button: HTMLButtonElement, index: number) {
  const [[mass, ...pose], ...circles] = (button.dataset.hull ?? "")
    .split(";")
    .map((row) => row.split(",").map(Number));
  const hull = circles.map(([x, y, r]): [number, number, number] => [x, y, r]);
  return {
    ...body(0, 0, 0, mass, hull, index >= 3),
    button,
    pose,
    index,
    action: 0,
    bob: 0,
    originX: 0,
    originY: 0,
    wakeX: 0,
    wakeY: 0,
    draw: undefined as Awaited<ReturnType<typeof renderer>>,
  };
}
type Object3D = ReturnType<typeof object>;

function home(a: Object3D, dx = 0, dy = 0) {
  a.originX = a.button.offsetLeft;
  a.originY = a.button.offsetTop;
  a.wakeX = a.x = a.originX + dx;
  a.wakeY = a.y = a.originY + dy;
  a.bank = a.pitch = a.lift = a.bob = 0;
  a.size = a.button.offsetWidth;
  a.vx = a.vy = a.angle = a.spin = a.action = 0;
}

function render(a: Object3D, dt: number, poses: Float32Array) {
  const { button, draw } = a;
  const y = a.y - 6 * a.lift + 2.5 * a.bob;
  const roll = a.angle + a.bank * 0.09 + a.bob * 0.012;
  if (draw) {
    a.action = Math.max(0, a.action - dt * 0.86);
  }
  const action = draw ? a.action : 0;
  draw?.(a.pose, a.index, action);
  poses.set(
    [
      a.x,
      y,
      a.size,
      a.pose[2] - roll,
      a.vx,
      a.vy,
      a.held ? 1 : -action,
      a.lift,
    ],
    a.index * 8,
  );
  button.style.transform = `translate(${a.x - a.originX}px,${y - a.originY}px) rotateX(${a.pitch * 0.26}rad) rotate(${roll}rad) scale(${1 + a.lift * 0.046})`;
  if (!a.held) {
    if (Math.hypot(a.vx, a.vy, a.spin * a.size) >= 4) {
      return true;
    }
    a.vx = a.vy = a.spin = 0;
  }
  return draw && a.action;
}

function move(a: Object3D, e: KeyboardEvent) {
  if (e.key === "Escape") {
    home(a);
  } else if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    const step = e.shiftKey ? 60 : 20;
    a.vx = a.vy = 0;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      a.x += e.key === "ArrowRight" ? step : -step;
    } else {
      a.y += e.key === "ArrowDown" ? step : -step;
    }
  }
}

function activation(a: Object3D, wake: () => void) {
  let loading = false;
  return async () => {
    if (loading || a.action) {
      return;
    }
    a.action = 1;
    if (!reduced.matches && !a.draw) {
      loading = true;
      a.draw = await renderer(a.button, () => {
        a.draw = undefined;
        a.action = 0;
      }).catch(() => undefined);
      loading = false;
    }
    // A reset during a download cancels the reaction.
    if (a.action && (reduced.matches || !a.draw)) {
      a.angle += Math.PI / 6;
      a.action = 0;
    }
    wake();
  };
}

function bind(
  a: Object3D,
  { wake, disturb }: ReturnType<typeof bindWater>,
  stage: HTMLElement,
) {
  const { button } = a;
  button.disabled = false;
  const activate = activation(a, wake);
  button.addEventListener("click", (e) => {
    if (!e.detail) {
      void activate();
    }
  });
  button.addEventListener("keydown", (e) => {
    move(a, e);
    wake();
  });

  let first: PointerEvent | undefined,
    previous: PointerEvent,
    ox = 0,
    oy = 0;
  button.addEventListener("pointerdown", (e) => {
    if (first || e.button !== 0) {
      return;
    }
    button.setPointerCapture(e.pointerId);
    previous = first = e;
    ox = a.x - e.clientX;
    oy = a.y - e.clientY;
    a.held = true;
    a.vx = a.vy = a.spin = 0;
    wake();
  });
  button.addEventListener("pointermove", (e) => {
    if (!first || e.pointerId !== first.pointerId) {
      return;
    }
    const dt = Math.max(8, e.timeStamp - previous.timeStamp);
    const weight = 1 - Math.exp(-dt / 24);
    if (!reduced.matches) {
      a.vx += (((e.clientX - previous.clientX) * 1000) / dt - a.vx) * weight;
      a.vy += (((e.clientY - previous.clientY) * 1000) / dt - a.vy) * weight;
      const limit = Math.max(1, Math.hypot(a.vx, a.vy) / 2400);
      a.vx /= limit;
      a.vy /= limit;
    }
    previous = e;
    const margin = a.size * 0.35;
    a.x = Math.max(
      margin,
      Math.min(stage.clientWidth - margin, ox + e.clientX),
    );
    a.y = Math.max(
      margin,
      Math.min(stage.clientHeight - margin, oy + e.clientY),
    );
    wake();
  });
  const release = (e: PointerEvent) => {
    if (first?.pointerId !== e.pointerId) {
      return;
    }
    a.held = false;
    const tap =
      Math.hypot(e.clientX - first.clientX, e.clientY - first.clientY) < 5;
    // A paused or cancelled drag should leave the object where it was put.
    const delay = Math.max(0, e.timeStamp - previous.timeStamp - 50);
    const releaseSpeed =
      tap || e.type !== "pointerup" || delay > 86 ? 0 : Math.exp(-delay / 24);
    a.vx *= releaseSpeed;
    a.vy *= releaseSpeed;
    if (e.type === "pointerup") {
      if (tap) {
        void activate();
      } else {
        disturb(a.x, a.y, 1.5);
      }
    }
    // The pointer is in viewport coordinates, the body is relative to the pool.
    const rect = stage.getBoundingClientRect();
    a.spin = releaseSpin(a, -ox - rect.x, -oy - rect.y);
    first = undefined;
    wake();
  };
  button.addEventListener("pointerup", release);
  button.addEventListener("lostpointercapture", release);
}

function leaveWake(
  a: Object3D,
  disturb: ReturnType<typeof bindWater>["disturb"],
) {
  const dx = a.x - a.wakeX,
    dy = a.y - a.wakeY;
  const travel = Math.hypot(dx, dy);
  if (travel > a.size * 0.14) {
    // Wavelets from the trailing rim overlap along the path.
    const trail = (a.size * 0.32) / travel;
    disturb(a.x - dx * trail, a.y - dy * trail, Math.min(1.9, travel / 24));
    a.wakeX = a.x;
    a.wakeY = a.y;
  }
}

export function initPlayground() {
  const paused = document.querySelector<HTMLInputElement>(".pause");
  if (!paused) {
    return;
  }
  const [intro, stage, instructions] = document.querySelectorAll<HTMLElement>(
    ".intro, .gear, .instructions",
  );
  const objects = Array.from(stage.querySelectorAll("button"), object);
  const pool = bindWater(stage, paused, reduced, (dt, time, poses) => {
    for (const a of objects) {
      if (time >= 0) {
        if (!a.held) {
          a.bob = Math.sin(time * 1.18 + a.index * 2.4);
        }
        floatOnWaves(a, pool.waves, time, dt);
      }
      steer(a, intro, time < 0 ? 0 : dt);
    }
    simulate(
      objects,
      stage.clientWidth,
      instructions.offsetTop - 4,
      dt,
      pool.disturb,
    );
    let moving = false;
    for (const a of objects) {
      leaveWake(a, pool.disturb);
      if (render(a, dt, poses)) {
        moving = true;
      }
    }
    return moving;
  });
  let width = 0,
    height = 0;
  const layout = (reset: boolean) => {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!reset && w === width && h === height) {
      return;
    }
    for (const a of objects) {
      // Preserve displacement from the responsive layout on resize.
      home(
        a,
        reset ? 0 : ((a.x - a.originX) * w) / width,
        reset ? 0 : ((a.y - a.originY) * h) / height,
      );
    }
    width = w;
    height = h;
    pool.waves.fill(0);
    pool.wake();
  };
  for (const a of objects) {
    bind(a, pool, stage);
  }
  instructions.hidden = false;
  const reset = () => layout(true);
  reset();
  instructions.querySelector("button")?.addEventListener("click", reset);
  reduced.addEventListener("change", reset);
  new ResizeObserver(() => layout(false)).observe(stage);
}

// Screen-plane rigid bodies. Each circle is [offset X, offset Y, radius]
// in fractions of the width of the corresponding render.
export function body(
  x: number,
  y: number,
  size: number,
  mass: number,
  hull: readonly [number, number, number][],
  upright = false,
) {
  return {
    upright,
    x,
    y,
    size,
    hull,
    mass,
    vx: 0,
    vy: 0,
    angle: 0,
    spin: 0,
    lift: 0,
    bank: 0,
    pitch: 0,
    held: false,
  };
}

type Body = ReturnType<typeof body>;

// Grip relative to the centre, in CSS pixels. Limit rim speed on small floats.
export function releaseSpin(a: Body, x: number, y: number) {
  const speed = (x * a.vy - y * a.vx) / a.size;
  return Math.max(-480, Math.min(480, speed)) / a.size;
}

// Nudge a released float toward the nearest clear edge of the introduction.
// On phones the side gaps are too narrow, so use the open water above or below.
export function steer(
  a: Body,
  text: {
    offsetLeft: number;
    offsetTop: number;
    offsetWidth: number;
    offsetHeight: number;
  },
  dt: number,
) {
  if (a.held) {
    return;
  }
  const w = text.offsetWidth / 2,
    h = text.offsetHeight / 2;
  const x = a.x - text.offsetLeft - w,
    y = a.y - text.offsetTop - h;
  const dx = w - Math.abs(x),
    dy = h - Math.abs(y);
  const sideways = dx < dy && text.offsetLeft > a.size;
  const depth = (sideways ? dx : dy) + a.size * (dt ? 0.38 : 0.5);
  if (depth > 0) {
    // With reduced motion there is no second frame to finish the move.
    const push = dt ? dt * Math.min(1400, 38 * depth) : depth;
    if (sideways) {
      a[dt ? "vx" : "x"] += x < 0 ? -push : push;
    } else {
      a[dt ? "vy" : "y"] += y < 0 ? -push : push;
    }
  }
}

// Shared by the rigid bodies and the water vertex shader. CSS pixels, seconds.
export const waveSpeed = 180,
  spread = 0.00036,
  frequency = 0.063,
  damping = 1.25;

export function floatOnWaves(
  a: Body,
  waves: Float32Array,
  now: number,
  dt: number,
) {
  let height = 0,
    x = 0,
    y = 0;
  for (let i = 0; i < waves.length; i += 4) {
    const age = now - (waves[i + 2] ?? 0),
      power = waves[i + 3];
    if (!power || age < 0 || age > 2 || a.held) {
      continue;
    }
    const dx = a.x - (waves[i] ?? 0),
      dy = a.y - (waves[i + 1] ?? 0);
    const distance = Math.hypot(dx, dy);
    // Opposite supports rise together on a crest and tilt on either slope.
    // Keep the supports within half a wavelength even on large screens.
    const radius = Math.min(16, a.size * 0.2);
    const sample = (r: number) => {
      const phase = Math.abs(r) - waveSpeed * age;
      return Math.abs(phase) > 110
        ? 0
        : power *
            Math.exp(-spread * phase * phase - damping * age) *
            Math.cos(phase * frequency);
    };
    const near = sample(distance - radius);
    const far = sample(distance + radius);
    const lever = (near - far) / (2 * Math.max(distance, 1));
    height += (near + far) / 2;
    x += dx * lever;
    y += dy * lever;
  }
  // Follow the surface with a mass-dependent lag. Cap the response where
  // multiple crests meet so a close pass cannot overturn the float.
  const gain = 1 - Math.exp((-dt * 30) / a.mass);
  const follow = (current: number, target: number) =>
    current + (Math.tanh(target) - current) * gain;
  a.lift = follow(a.lift, height);
  a.bank = follow(a.bank, x);
  a.pitch = follow(a.pitch, y);
  if (!a.held) {
    // Orbital motion is stronger on a crest than in the preceding trough.
    const drift = (dt * 38 * (0.44 + 0.65 * a.lift)) / a.mass;
    a.x += a.bank * drift;
    a.y += a.pitch * drift;
  }
}

function circles(b: Body) {
  const c = Math.cos(b.angle) * b.size,
    s = Math.sin(b.angle) * b.size;
  return b.hull.map(([u, v, r]) => ({
    x: b.x + u * c - v * s,
    y: b.y + u * s + v * c,
    r: r * b.size,
  }));
}

function inverse(b: Body) {
  return b.held ? 0 : 1 / b.mass;
}

// Infinite mass keeps the wall stationary under both impulse and correction.
const wall = body(0, 0, 1, Infinity, []);

// The lever arm turns a glancing hit into rotation.
function strike(
  a: Body,
  b: Body,
  x: number,
  y: number,
  nx: number,
  ny: number,
  depth: number,
) {
  const ma = inverse(a),
    mb = inverse(b);
  if (!depth || !(ma + mb)) {
    return 0;
  }
  const armA = (x - a.x) * ny - (y - a.y) * nx;
  const armB = (x - b.x) * ny - (y - b.y) * nx;
  const ia = (ma * 14) / a.size ** 2,
    ib = (mb * 14) / b.size ** 2;
  const speed =
    (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + a.spin * armA - b.spin * armB;
  const impulse =
    (Math.min(0, speed) * (speed < -45 ? 1.78 : 1)) /
    (ma + mb + armA ** 2 * ia + armB ** 2 * ib);
  const correction = depth / (ma + mb);
  a.x += nx * correction * ma;
  a.y += ny * correction * ma;
  a.vx -= nx * impulse * ma;
  a.vy -= ny * impulse * ma;
  a.spin -= armA * impulse * ia;
  b.x -= nx * correction * mb;
  b.y -= ny * correction * mb;
  b.vx += nx * impulse * mb;
  b.vy += ny * impulse * mb;
  b.spin += armB * impulse * ib;
  return -speed;
}

type Impact = (x: number, y: number) => void;

function contact(a: Body, b: Body, impact: Impact) {
  if (Math.hypot(a.x - b.x, a.y - b.y) > (a.size + b.size) * 0.55) {
    return;
  }
  let depth = 0,
    nx = 0,
    ny = 0,
    x = 0,
    y = 0;
  const other = circles(b);
  for (const p of circles(a)) {
    for (const q of other) {
      const dx = p.x - q.x,
        dy = p.y - q.y,
        d = Math.hypot(dx, dy);
      if (p.r + q.r - d > depth) {
        depth = p.r + q.r - d;
        nx = d ? dx / d : 1;
        ny = d ? dy / d : 0;
        x = p.x - p.r * nx;
        y = p.y - p.r * ny;
      }
    }
  }
  if (strike(a, b, x, y, nx, ny, depth) > 230) {
    impact(x, y);
  }
}

function walls(a: Body, w: number, h: number, impact: Impact) {
  // Resolve only the deepest circle on each axis, including in corners.
  for (const axis of ["x", "y"] as const) {
    const horizontal = axis === "x";
    const limit = horizontal ? w : h;
    if (Math.min(a[axis], limit - a[axis]) > a.size * 0.55) {
      continue;
    }
    let depth = 0,
      x = 0,
      y = 0,
      normal = 0;
    for (const p of circles(a)) {
      const gap = Math.min(p[axis], limit - p[axis]);
      if (p.r - gap > depth) {
        depth = p.r - gap;
        normal = p[axis] === gap ? 1 : -1;
        x = horizontal ? p.x - normal * gap : p.x;
        y = horizontal ? p.y : p.y - normal * gap;
      }
    }
    if (
      strike(
        a,
        wall,
        x,
        y,
        horizontal ? normal : 0,
        horizontal ? 0 : normal,
        depth,
      ) > 230
    ) {
      impact(x, y);
    }
  }
}

export function simulate(
  bodies: Body[],
  width: number,
  height: number,
  seconds: number,
  impact: Impact,
) {
  // Substeps limit travel between contacts even after a slow frame.
  for (let time = seconds; time > 0; time -= 0.005) {
    const dt = Math.min(0.005, time);
    for (const a of bodies) {
      if (a.held) {
        continue;
      }
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      // Preserve spin during a throw. Right a slowing logo by the shorter arc.
      if (a.upright && Math.hypot(a.vx, a.vy) < 160) {
        const turn = 2 * Math.PI;
        const error = a.angle - turn * Math.round(a.angle / turn);
        a.spin -= dt * (21 * error + 5 * a.spin);
      }
      a.angle += a.spin * dt;
      const drag = Math.exp(-1.48 * dt);
      a.vx *= drag;
      a.vy *= drag;
      a.spin *= drag * drag;
    }
    for (const a of bodies) {
      for (const b of bodies) {
        if (b === a) {
          break;
        }
        contact(a, b, impact);
      }
    }
    for (const a of bodies) {
      walls(a, width, height, impact);
    }
  }
}

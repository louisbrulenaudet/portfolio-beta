import { expect, it, vi } from "vitest";
import {
  body,
  floatOnWaves,
  releaseSpin,
  simulate,
  steer,
} from "../../src/scripts/gear-physics";

const puck = (x: number, mass = 1) => body(x, 80, 40, mass, [[0, 0, 0.5]]);

it.each<{ name: string; edge: number; hull: [number, number, number][] }>([
  {
    name: "GitHub",
    edge: 42.8,
    hull: [
      [-0.33, -0.105, 0.098],
      [-0.335, 0.105, 0.093],
    ],
  },
  {
    name: "cushion",
    edge: 36,
    hull: [
      [-0.155, -0.155, 0.205],
      [-0.155, 0.155, 0.205],
      [0, 0, 0.32],
    ],
  },
])(
  "corrects a 5 px overlap once across the $name left edge",
  ({ edge, hull }) => {
    // Only the circles touching the wall can contribute to the correction.
    const a = body(edge - 5, 80, 100, 1, hull);
    simulate([a], 320, 160, 0.005, vi.fn<(x: number, y: number) => void>());
    expect(a.x).toBeCloseTo(edge);
    expect([a.vx, a.vy, a.spin]).toEqual([0, 0, 0]);
  },
);

it("spins opposite grips in opposite directions and leaves a center throw level", () => {
  const a = puck(100);
  a.vx = 800;
  expect(releaseSpin(a, 0, 0)).toBe(0);
  expect(releaseSpin(a, 0, -12)).toBeGreaterThan(0);
  expect(releaseSpin(a, 0, 12)).toBe(-releaseSpin(a, 0, -12));
});

it("levels the float over a symmetric crest and reverses tilt at the far rim", () => {
  const wave = new Float32Array([0, 80, 0, 2]);
  const sample = (distance: number) => {
    const a = puck(180);
    floatOnWaves(a, wave, distance / 180, 0.04);
    return a;
  };
  expect(sample(169).bank).toBeGreaterThan(0);
  expect(sample(180).lift).toBeGreaterThan(0);
  expect(sample(180).bank).toBeCloseTo(0);
  expect(sample(191).bank).toBeLessThan(0);
});

it("keeps a held float under the pointer and clears the text after release", () => {
  const a = puck(150);
  const text = {
    offsetLeft: 20,
    offsetTop: 50,
    offsetWidth: 280,
    offsetHeight: 80,
  };
  a.held = true;
  steer(a, text, 0.04);
  expect(a.vy).toBe(0);
  a.held = false;
  for (let frame = 0; frame < 60; frame++) {
    steer(a, text, 0.025);
    simulate([a], 320, 200, 0.025, vi.fn<(x: number, y: number) => void>());
  }
  expect(a.y).toBeLessThan(35);
  expect(a.y).toBeGreaterThanOrEqual(20);
});

it("keeps a resting float near the heading after clearing it", () => {
  const a = puck(150);
  const text = {
    offsetLeft: 20,
    offsetTop: 88,
    offsetWidth: 280,
    offsetHeight: 80,
  };
  const impact = vi.fn<(x: number, y: number) => void>();
  for (let frame = 0; frame < 60; frame++) {
    steer(a, text, 1 / 30);
    simulate([a], 320, 220, 1 / 30, impact);
  }
  expect(a.y).toBeLessThan(74);
  expect(a.y).toBeGreaterThan(65);
});

it("clears the project link in one step without motion on a narrow phone", () => {
  const a = puck(161);
  const text = {
    offsetLeft: 20,
    offsetTop: 40,
    offsetWidth: 280,
    offsetHeight: 65,
  };
  steer(a, text, 0);
  expect(a.y).toBeGreaterThanOrEqual(125);
  expect(a.vy).toBe(0);
});

it("rights a logo after impact while letting a shoe keep its rotation", () => {
  const logo = body(80, 80, 40, 1, [[0, 0, 0.5]], true);
  const shoe = puck(180);
  logo.angle = shoe.angle = -3.4;
  const impact = vi.fn<(x: number, y: number) => void>();
  simulate([logo, shoe], 320, 160, 0.04, impact);
  expect(logo.angle).toBeLessThan(-3.4);
  expect(logo.angle).toBeGreaterThan(-3.6);
  simulate([logo, shoe], 320, 160, 2.5, impact);
  expect(Math.cos(logo.angle)).toBeCloseTo(1);
  expect(shoe.angle).toBe(-3.4);
});

it("transfers momentum from a heavy object and loses energy at impact", () => {
  const a = puck(60, 3),
    b = puck(103);
  a.vx = 1000;
  const hit = vi.fn<(x: number, y: number) => void>();
  simulate([a, b], 320, 160, 0.005, hit);
  expect(hit).toHaveBeenCalledOnce();
  expect(b.vx).toBeGreaterThan(a.vx);
  expect(a.vx * 3 + b.vx).toBeGreaterThan(2900);
  expect(a.vx * 3 + b.vx).toBeLessThan(3000);
  expect(a.vx ** 2 * 3 + b.vx ** 2).toBeLessThan(3000000);
});

it("resolves glancing impacts with spin without displacing a held target", () => {
  const wall = puck(155);
  wall.held = true;
  const moving = body(110, 80, 60, 1, [[0.2, 0.2, 0.3]]);
  moving.vx = 900;
  simulate(
    [moving, wall],
    320,
    160,
    0.01,
    vi.fn<(x: number, y: number) => void>(),
  );
  expect(moving.spin).toBeGreaterThan(0);
  expect(wall.x).toBe(155);
  expect(wall.vx).toBe(0);
});

it("keeps a fast throw inside the arena and rebounds from a corner", () => {
  const a = puck(225);
  a.vx = 2300;
  a.vy = -1800;
  simulate([a], 300, 160, 0.05, vi.fn<(x: number, y: number) => void>());
  expect(a.vx).toBeLessThan(0);
  expect(a.vy).toBeGreaterThan(0);
  expect(a.x).toBeLessThan(280);
  expect(a.y).toBeGreaterThan(20);
});

it("does not tunnel through a small object on a long frame", () => {
  const a = puck(24),
    b = puck(86);
  a.vx = 2400;
  simulate([a, b], 400, 160, 0.05, vi.fn<(x: number, y: number) => void>());
  expect(a.x + 40).toBeLessThanOrEqual(b.x);
  expect(b.vx).toBeGreaterThan(0);
});

it("rocks when the crest reaches the near rim, drifts away and settles", () => {
  const ring = puck(170);
  const wave = new Float32Array([0, 80, 0, 2]);
  floatOnWaves(ring, wave, 0, 0.04);
  expect([ring.lift, ring.bank, ring.pitch]).toEqual([0, 0, 0]);
  for (let i = 1; i <= 22; i++) {
    floatOnWaves(ring, wave, i * 0.04, 0.04);
  }
  expect(ring.lift).toBeGreaterThan(0.3);
  expect(ring.bank).toBeGreaterThan(0);
  expect(ring.x).toBeGreaterThan(170);
  expect(ring.y).toBe(80);
  for (let i = 23; i <= 75; i++) {
    floatOnWaves(ring, wave, i * 0.04, 0.04);
  }
  expect(ring.lift).toBeCloseTo(0);
  expect(ring.bank).toBeCloseTo(0);
});

it("respects mass and leaves a gripped float in the hand", () => {
  const wave = new Float32Array([80, 60, 0, 2]);
  const light = puck(80),
    heavy = puck(80, 2),
    held = puck(80);
  held.held = true;
  for (const a of [light, heavy, held]) {
    floatOnWaves(a, wave, 0.05, 0.04);
  }
  expect(light.pitch).toBeGreaterThan(heavy.pitch);
  expect(heavy.y).toBeGreaterThan(held.y);
  expect(held.y).toBe(80);
  expect(held.lift).toBe(0);
});

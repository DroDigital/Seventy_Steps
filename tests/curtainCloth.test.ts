/**
 * 2026-12-15, the drapes in the dream kit's doorways as cloth (render/curtainCloth.ts, render/doorViews.ts): hanging still of their
 * own weight, parted about a body that walks through them and never through it, kept in the opening and off the floor, swinging closed
 * again behind, and untouched by a body beside or above them.
 */
import { describe, expect, it } from 'vitest';
import { CURTAIN } from '../src/data/curtainTuning';
import { DUNGEON } from '../src/data/tuning';
import { hangCloth, stepCloth, type Cloth, type ClothBody } from '../src/render/curtainCloth';
import { inFrame } from '../src/render/doorViews';
import { gatePlan } from '../src/world/gatePlan';
import { worldLayout } from '../src/world/placements';

const half = DUNGEON.door / 2;
const top = DUNGEON.lintel - CURTAIN.hang;
const drape = (gather = 1): [Cloth, Cloth] => [hangCloth(-half, -CURTAIN.gap / 2, top, half, gather), hangCloth(half, CURTAIN.gap / 2, top, half, gather)];
const man = (x: number, z: number, vz = 0, y = 0): ClothBody => ({ x, y, z, r: 0.4, h: 1.8, vx: 0, vz });
const points = (c: Cloth): [number, number, number][] => Array.from({ length: c.pos.length / 3 }, (_, k) => [c.pos[k * 3], c.pos[k * 3 + 1], c.pos[k * 3 + 2]]);
const run = (cs: Cloth[], bodies: ClothBody[], seconds: number, t0 = 0): void => {
  for (let t = 0; t < seconds * 60; t++) for (const c of cs) stepCloth(c, bodies, 1 / 60, t0 + t / 60);
};
/** The farthest any point is from where it hung at rest. */
const strayed = (c: Cloth, rest: Float32Array): number => Math.max(...points(c).map((p, k) => Math.hypot(p[0] - rest[k * 3], p[1] - rest[k * 3 + 1], p[2] - rest[k * 3 + 2])));
/** How deep the deepest point is inside the body's cylinder (0: none inside). */
const inside = (c: Cloth, b: ClothBody): number => Math.max(0, ...points(c).filter((p) => p[1] > b.y && p[1] < b.y + b.h).map((p) => b.r - Math.hypot(p[0] - b.x, p[2] - b.z)));

/** Walks `b` through along z from -2.5 to 2.5 at `speed`, checking after each step; returns the deepest it was ever inside and the widest the drape was parted. */
function walkThrough(cs: Cloth[], x: number, speed: number): { deepest: number; parted: number; pushed: number } {
  let [deepest, parted, pushed] = [0, 0, 0];
  for (let z = -2.5, t = 0; z < 2.5; z += speed / 60, t += 1 / 60) {
    const b = man(x, z, speed);
    for (const c of cs) stepCloth(c, [b], 1 / 60, t);
    for (const c of cs) deepest = Math.max(deepest, inside(c, b));
    if (Math.abs(z) < 0.1) parted = Math.min(...cs.map((c) => Math.min(...points(c).filter((p) => p[1] > 0.3 && p[1] < 1.6).map((p) => Math.abs(p[0])))));
    for (const c of cs) pushed = Math.max(pushed, ...points(c).map((p) => p[2]));
  }
  return { deepest, parted, pushed };
}

describe('a drape in a doorway (2026-12-15)', () => {
  it('hangs still of its own weight from its rod, its hem clear of the floor', () => {
    const cs = drape();
    const rest = cs.map((c) => c.pos.slice());
    run(cs, [], 3);
    cs.forEach((c, i) => {
      expect(strayed(c, rest[i])).toBeLessThan(0.12); // (its folds ease and the draught stirs its hem)
      const ys = points(c).map((p) => p[1]);
      expect(Math.max(...ys)).toBeCloseTo(top, 5);
      expect(Math.min(...ys)).toBeGreaterThan(0.02);
    });
  });

  it('parts about a body walking through its middle, never through it, and swings closed behind', () => {
    const cs = drape();
    const rest = cs.map((c) => c.pos.slice());
    const { deepest, parted } = walkThrough(cs, 0, 4.2);
    expect(deepest).toBeLessThan(0.02);
    expect(parted).toBeGreaterThan(0.38); // (the two free edges at least the body's breadth apart at its height)
    run(cs, [], 6, 10);
    cs.forEach((c, i) => expect(strayed(c, rest[i])).toBeLessThan(0.12));
  });

  it('is swept aside by a body that goes through one leaf, never through it, and hangs again behind it', () => {
    const cs = drape();
    const { deepest, pushed } = walkThrough(cs, -0.8, 4.2);
    run(cs, [], 3, 10);
    expect(deepest).toBeLessThan(0.02);
    expect(pushed).toBeGreaterThan(0.1); // (the cloth carried a little through the doorway on the body's front...)
    expect(pushed).toBeLessThan(2.2); // (...flung through ahead of it at the most, as a drape walked into is, never borne along)
    expect(Math.max(...cs.flatMap((c) => points(c).map((p) => Math.abs(p[2]))))).toBeLessThan(0.3); // (and fallen back off it, swung back and all but still, three seconds after it has gone by)
  });

  it('keeps within its jambs and above the floor however it is pushed, a sprint included', () => {
    const cs = drape();
    for (const x of [-1.4, -0.6, 0.3, 1.2]) walkThrough(cs, x, 6.4);
    for (const c of cs) for (const [x, y] of points(c)) {
      expect(Math.abs(x)).toBeLessThanOrEqual(half);
      expect(y).toBeGreaterThanOrEqual(0.02);
    }
  });

  it('is not touched by a body beside the doorway, or on a floor above it', () => {
    const [cs, alone] = [drape(), drape()]; // (the second with no one by: the draught moves both alike)
    for (const b of [man(2.6, 0), man(0, 0, 0, 5)]) {
      let touched = false;
      for (let t = 0; t < 60; t++) {
        for (const c of cs) touched = stepCloth(c, [b], 1 / 60, t / 60) || touched;
        for (const c of alone) stepCloth(c, [], 1 / 60, t / 60);
      }
      expect(touched).toBe(false);
    }
    cs.forEach((c, i) => expect(strayed(c, alone[i].pos)).toBeLessThan(0.01));
  });

  it('is held still once nothing is by and it has stopped, and woken by a body coming', () => {
    const cs = drape();
    run(cs, [], CURTAIN.rest + 8);
    const before = cs[0].pos.slice();
    expect(stepCloth(cs[0], [], 1 / 60, 9)).toBe(false);
    expect(cs[0].pos).toEqual(before);
    expect(stepCloth(cs[0], [man(-0.8, 0)], 1 / 60, 9)).toBe(true);
  });

  it('at a frame rate past its step, says nothing of a touch on a frame it takes no step, and never that a body standing in it has gone', () => {
    const [left] = drape();
    const b = man(-0.8, 0.25); // (a hand's breadth through the doorway: the cloth's weight keeps it lying against the body)
    const said = Array.from({ length: 4 * 144 }, (_, i) => stepCloth(left, [b], 1 / 144, i / 144));
    expect(said).toContain(null);
    expect(said.slice(10)).not.toContain(false);
  });

  it('is drawn back toward its jamb when left ajar', () => {
    const [left] = drape(CURTAIN.gather);
    const edge = Math.max(...points(left).filter((p) => p[1] > top - 0.01).map((p) => p[0]));
    expect(edge).toBeCloseTo(-half + (half - CURTAIN.gap / 2) * CURTAIN.gather, 5);
  });
});

describe('the drapes in the world', () => {
  const doors = gatePlan(worldLayout()).doors.filter((d) => d.look.kind === 'curtain');

  it('hang in the dream kit\'s doorways', () => expect(doors.length).toBeGreaterThan(0));

  it('see a body by the doorway\'s own frame: across it, up from its floor and through it', () => {
    for (const d of doors.slice(0, 8)) {
      const [nx, nz] = [Math.sin(d.yaw), Math.cos(d.yaw)];
      const b = inFrame(d, { x: d.x + nx * 2 + nz * 0.5, y: d.y + 0.1, z: d.z + nz * 2 - nx * 0.5, r: 0.4, h: 1.8, vx: nx * 4, vz: nz * 4 });
      expect(b.z).toBeCloseTo(2, 5);
      expect(Math.abs(b.x)).toBeCloseTo(0.5, 5);
      expect(b.y).toBeCloseTo(0.1, 5);
      expect(b.vz).toBeCloseTo(4, 5);
      expect(b.vx).toBeCloseTo(0, 5);
    }
  });
});

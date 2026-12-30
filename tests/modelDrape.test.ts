/**
 * A long garment hung as cloth (render/models/modelDrape.ts): on a body made here (two legs and a robe of eight columns, as
 * tools/creatures/drape.py makes them), the cloth hangs where the clip has it when nothing moves, a thigh lifted into it pushes it out and
 * does not go through, the ring stretches no further than it may, and the frame rate does not change where it comes to rest; it goes with
 * its wearer, trailing a little, comes home when they stop, and stands out from them as they spin (the built robes:
 * tests/modelDrapeBuilt.test.ts).
 */

import { describe, expect, it } from 'vitest';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { boneMatrices, createChains, createPose, createScratch, type Pose } from '../src/render/models/modelPose';

const N = 8;
const ring = (r: number, y: number, k: number): [number, number, number] => [r * Math.sin((k * Math.PI) / 4), y, r * Math.cos((k * Math.PI) / 4)];

function body(): CreatureModel {
  const bones = [
    { name: 'root', parent: -1, at: [0, 0, 0] }, { name: 'hips', parent: 0, at: [0, 1, 0] },
    { name: 'thighL', parent: 1, at: [0.1, 0.95, 0] }, { name: 'shinL', parent: 2, at: [0.1, 0.5, 0] },
    { name: 'thighR', parent: 1, at: [-0.1, 0.95, 0] }, { name: 'shinR', parent: 4, at: [-0.1, 0.5, 0] },
  ] as { name: string; parent: number; at: [number, number, number] }[];
  const columns: [number, number][] = [];
  for (let k = 0; k < N; k++) {
    columns.push([bones.length, bones.length + 1]);
    bones.push({ name: `tail${k}`, parent: 1, at: ring(0.22, 0.95, k) }, { name: `tail${k}2`, parent: bones.length, at: ring(0.24, 0.5, k) });
  }
  const leg = (b: number, x: number, y0: number, y1: number, r: number): number[] => [b, x, y0, 0, x, y1, 0, r];
  return {
    id: 'robed', plan: 'jointed', height: 1.8, radius: 0.3, box: [], bones, anchors: [], chains: [], borrows: {}, stages: {}, sever: {}, lods: [], pages: [],
    skins: { base: [0] }, clips: new Map(), bytes: 0, meta: {}, slice: () => new ArrayBuffer(0),
    parts: [{ name: 'legs', bones: [2, 3, 4, 5], capsules: [leg(2, 0.1, 0.95, 0.5, 0.07), leg(3, 0.1, 0.5, 0.08, 0.05), leg(4, -0.1, 0.95, 0.5, 0.07), leg(5, -0.1, 0.5, 0.08, 0.05)] }],
    drapes: [{ columns, hems: columns.map((_, k) => ring(0.26, 0.05, k)), closed: true, legs: [2, 3, 4, 5], stiff: 40, damp: 6, weight: 1, sway: [0, 0], stretch: 0.25 }],
  };
}

const FOLLOW = [1, 1, 0.35, 0, 0, 0, 0.35, 1]; // how the build's rig carries each column with a thigh lifted forward (tools/creatures/drape.py PUSH)
const xTurn = (deg: number): number[] => [Math.sin((deg * Math.PI) / 360), 0, 0, Math.cos((deg * Math.PI) / 360)];

/** The left thigh lifted forward by `deg`, the knee bent so the shin hangs plumb (as a stride carries it); `rig`: the robe's columns pushed
 * as the build's rig pushes them (each by its share of the lift past 2 degrees, the hem giving back 0.8 of it below the fold), or else
 * left hanging where they rest. */
function lifted(m: CreatureModel, deg: number, rig = false): Pose {
  const pose = createPose(m.bones.length);
  pose.rot.set(xTurn(-deg), 2 * 4);
  pose.rot.set(xTurn(deg), 3 * 4);
  if (rig) for (let k = 0; k < N; k++) {
    const push = Math.max(0, deg - 2) * FOLLOW[k];
    pose.rot.set(xTurn(-push), m.drapes[0].columns[k][0] * 4);
    pose.rot.set(xTurn(0.8 * push), m.drapes[0].columns[k][1] * 4);
  }
  return pose;
}

/** Where each column's fold and hem hang about the body after `seconds` at `fps` (`pose` at each moment), from the cloth laid where the clip
 * has it at rest; `each`, if given, is shown them every frame; `way`: where the body goes meanwhile, and how it turns. */
type Hung = { folds: number[][]; hems: number[][] };
function run(m: CreatureModel, pose: (t: number) => Pose, seconds: number, fps: number, each?: (h: Hung, t: number) => void, way: (t: number) => { z?: number; yaw?: number } = () => ({})): Hung & { out: Float32Array } {
  const n = m.bones.length;
  const [s, chains, out] = [createScratch(n), createChains(m, 0), new Float32Array(n * 12)];
  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
  const at = (i: number): number[] => {
    const [x, y, z] = [chains.drape.p[i * 3], chains.drape.p[i * 3 + 1], chains.drape.p[i * 3 + 2] - place.z];
    return [x * Math.cos(place.yaw) - z * Math.sin(place.yaw), y, z * Math.cos(place.yaw) + x * Math.sin(place.yaw)];
  };
  const hung = (): Hung => ({ folds: Array.from({ length: N }, (_, c) => at(c * 2)), hems: Array.from({ length: N }, (_, c) => at(c * 2 + 1)) });
  boneMatrices(m, createPose(n), place, s, out, 0, chains, 1 / fps, 0);
  for (let t = 0; t < seconds; t += 1 / fps) {
    Object.assign(place, way(t));
    boneMatrices(m, pose(t), place, s, out, 0, chains, 1 / fps, t);
    each?.(hung(), t);
  }
  return { ...hung(), out };
}

const dist = (a: number[], b: number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** How near a point comes to the segment a-b. */
function toSegment(p: number[], a: number[], b: number[]): number {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
  return dist(p, [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]);
}

const mid = (a: number[], b: number[]): number[] => a.map((v, i) => (v + b[i]) / 2);
const along = (a: number[], b: number[], t: number): number[] => a.map((v, i) => v + (b[i] - v) * t);
const lift = (deg: number): { knee: number[]; foot: number[] } => {
  const h = (deg * Math.PI) / 180;
  const knee = [0.1, 0.95 - 0.45 * Math.cos(h), 0.45 * Math.sin(h)];
  return { knee, foot: [knee[0], knee[1] - 0.42, knee[2]] };
};

/** The least room left between the cloth and the left leg lifted by `deg`: all the way down each column and midway to the next, from
 * below what lies on the hips (a quarter of the way to the fold) to the fold and on to the hem, less each capsule's radius. */
function room(h: Hung, deg: number): number {
  const { knee, foot } = lift(deg);
  let least = Infinity;
  for (let c = 0; c < N; c++) {
    const next = (c + 1) % N;
    const lines = [[ring(0.22, 0.95, c), h.folds[c], h.hems[c]], [mid(ring(0.22, 0.95, c), ring(0.22, 0.95, next)), mid(h.folds[c], h.folds[next]), mid(h.hems[c], h.hems[next])]];
    for (const [top, fold, hem] of lines) for (let k = 1; k <= 10; k++) {
      const p = k <= 5 ? along(top, fold, 0.25 + (0.75 * (k - 1)) / 4) : along(fold, hem, (k - 5) / 5);
      least = Math.min(least, toSegment(p, [0.1, 0.95, 0], knee) - 0.07, toSegment(p, knee, foot) - 0.05);
    }
  }
  return least;
}

/** How far the most stretched pair of neighbours round the ring is past `rest` (the clip's own spacing), as a share of it. */
function stretched(h: Hung, folds: number[][], hems: number[][]): number {
  let most = 0;
  for (let c = 0; c < N; c++) {
    const next = (c + 1) % N;
    most = Math.max(most, dist(h.folds[c], h.folds[next]) / dist(folds[c], folds[next]) - 1, dist(h.hems[c], h.hems[next]) / dist(hems[c], hems[next]) - 1);
  }
  return most;
}

describe('a robe hung as cloth', () => {
  it('hangs where the clip has it when nothing moves (but for its weight)', () => {
    const m = body();
    const { folds, hems } = run(m, () => createPose(m.bones.length), 3, 60);
    for (let c = 0; c < N; c++) {
      expect(dist(folds[c], ring(0.24, 0.5, c)), `fold ${c}`).toBeLessThan(0.03);
      expect(dist(hems[c], ring(0.26, 0.05, c)), `hem ${c}`).toBeLessThan(0.05);
    }
  });

  it("keeps a running stride's thigh inside it on every frame, as the rig swings it and the cloth lags", () => {
    const m = body();
    let least = Infinity;
    const deg = (t: number): number => 65 * Math.min(1, t / 0.25); // up in a quarter of a second, as a run's stride
    run(m, (t) => lifted(m, deg(t), true), 1.5, 60, (h, t) => void (least = Math.min(least, room(h, deg(t)))));
    expect(least, 'the least room between the cloth and the leg on any frame').toBeGreaterThan(-0.005);
  });

  it("is pushed out by a walking knee the clip leaves it hanging over, and stretches round the ring no further than it may", () => {
    const m = body();
    const deg = (t: number): number => 40 * Math.min(1, t / 0.3);
    let [least, most] = [Infinity, 0];
    const rest = [Array.from({ length: N }, (_, c) => ring(0.24, 0.5, c)), Array.from({ length: N }, (_, c) => ring(0.26, 0.05, c))];
    const h = run(m, (t) => lifted(m, deg(t)), 2, 60, (h, t) => {
      least = Math.min(least, room(h, deg(t)));
      most = Math.max(most, stretched(h, rest[0], rest[1]));
    });
    expect(least, 'the least room between the cloth and the leg on any frame').toBeGreaterThan(-0.005);
    expect(most, 'round the ring (but for what one pass round it leaves)').toBeLessThan(m.drapes[0].stretch + 0.01);
    expect(h.folds[0][2], 'the front carried forward over the knee').toBeGreaterThan(0.26);
  });

  it('comes to rest in the same place at any frame rate, and its matrices stay numbers', () => {
    const m = body();
    const pose = (t: number): Pose => lifted(m, 55 * Math.min(1, t / 0.25), true);
    const [slow, fast] = [run(m, pose, 3, 30), run(m, pose, 3, 144)];
    for (let c = 0; c < N; c++) {
      expect(dist(slow.folds[c], fast.folds[c]), `fold ${c}`).toBeLessThan(0.01);
      expect(dist(slow.hems[c], fast.hems[c]), `hem ${c}`).toBeLessThan(0.015);
    }
    for (const v of [...slow.out, ...fast.out]) expect(Number.isFinite(v)).toBe(true);
  });

  it('goes with its wearer: at a run it trails by no more than a hand, and a second and a half after they stop it hangs as it hung', () => {
    const m = body();
    let behind = 0;
    const still = createPose(m.bones.length);
    const h = run(m, () => still, 3.5, 60, (now, t) => {
      if (t > 1 && t < 2) behind = Math.max(behind, ...now.hems.map((p, c) => dist(p, ring(0.26, 0.05, c))));
    }, (t) => ({ z: 3.4 * Math.min(t, 2) }));
    expect(behind, 'how far a hem trails at a run').toBeLessThan(0.3);
    expect(behind, 'it does trail').toBeGreaterThan(0.05);
    for (let c = 0; c < N; c++) {
      expect(dist(h.folds[c], ring(0.24, 0.5, c)), `fold ${c}`).toBeLessThan(0.04);
      expect(dist(h.hems[c], ring(0.26, 0.05, c)), `hem ${c}`).toBeLessThan(0.06);
    }
  });

  it('stands out from a wearer who spins round, and comes round with them', () => {
    const m = body();
    const still = createPose(m.bones.length);
    const h = run(m, () => still, 1.5, 60, undefined, (t) => ({ yaw: 9 * t }));
    const wide = h.hems.reduce((sum, p) => sum + Math.hypot(p[0], p[2]) / N, 0);
    expect(wide, 'how far off its middle the hem goes (0.26 at rest)').toBeGreaterThan(0.3);
    for (let c = 0; c < N; c++) {
      const [f, r] = [h.folds[c], ring(0.24, 0.5, c)];
      const off = Math.acos((f[0] * r[0] + f[2] * r[2]) / (Math.hypot(f[0], f[2]) * 0.24));
      expect((off * 180) / Math.PI, `fold ${c}, degrees behind its own side of the body`).toBeLessThan(25);
    }
  });

  it('comes back to where the clip has it after the pose jumps in a frame (a body placed, a clip cut short): it does not tangle', () => {
    const m = body();
    const pose = lifted(m, 60, true);
    const settled = run(m, () => pose, 4, 60);
    const jumped = run(m, (t) => (t < 0.5 ? createPose(m.bones.length) : pose), 4, 60);
    for (let c = 0; c < N; c++) {
      expect(dist(settled.folds[c], jumped.folds[c]), `fold ${c}`).toBeLessThan(0.01);
      expect(dist(settled.hems[c], jumped.hems[c]), `hem ${c}`).toBeLessThan(0.015);
    }
  });
});

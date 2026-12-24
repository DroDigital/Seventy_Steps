/**
 * What a killing cut takes off a model, once it is off (render/models/modelGore.ts, modelLie.ts; docs/CREATURE_MODELS.md §11): it is the
 * shape it was cut in, on a body whose bones swell as on one whose do not; it falls on the ground and not through it, however long it is;
 * and it turns over by its own weight until it lies there. Every body that a blade may part, the least and the longest piece of each,
 * read off the row the picture is drawn from.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/systems/components';
import { CREEPS, goreOf } from '../src/data/gore';
import { assetOwner } from '../src/data/modelAssets';
import { GORE_SETTING } from '../src/render/blood';
import { SKIN_BONE, SKIN_HEADER, SKIN_PARTS } from '../src/render/shaders/skin';
import { isForm } from '../src/render/models/formRibbons';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelGore } from '../src/render/models/modelGore';
import { partJoints, partNear } from '../src/render/models/modelParts';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip, skinTexels, swells } from '../src/render/models/modelPose';
import { swarmOf } from '../src/render/models/modelSwarm';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const models = new Map<string, CreatureModel>(readdirSync(DIR).filter((f) => f.endsWith('.s7m')).map((f) => {
  const b = readFileSync(join(DIR, f));
  return [f.slice(0, -4), parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)] as const;
}));
const limp = (id: string): boolean => assetOwner(id) in CREEPS; // (what is cut from these has no bone in it and is laid down as a cord: tests/modelLimp.test.ts holds it to rules of its own)
const parted = [...models].filter(([id, m]) => !isForm(m) && !swarmOf(m) && !limp(id) && ['sever', 'split', 'chip'].includes(goreOf(assetOwner(id))[0]) && Object.values(m.sever).includes('kill'));
const AT = { x: 5, z: 5 };
let thrown = 0; // which of the five throws is next
type Point = readonly [number, number, number];
type Ground = (x: number, z: number) => number;

/** How far the joint of a part is from the farthest of what a cut there takes. */
const long = (m: CreatureModel, part: number): number => {
  const { at, below } = partJoints(m)[part];
  const ends = below.flatMap((p) => m.parts[p].capsules).flatMap((c) => [[c[1], c[2], c[3]], [c[4], c[5], c[6]]]);
  return Math.max(0, ...ends.map((e) => Math.hypot(e[0] - at[0], e[1] - at[1], e[2] - at[2])));
};

/** The least and the longest piece a killing cut may take. */
const pieces = (m: CreatureModel): number[] => {
  const joints = partJoints(m);
  const kills = joints.map((_, p) => p).filter((p) => joints[p].sever === 'kill' && m.parts[p].capsules.length > 0);
  kills.sort((a, b) => long(m, a) - long(m, b));
  return kills.length > 1 ? [kills[0], kills[kills.length - 1]] : kills;
};

/** Where a row carries a point of a bone as made, in the world (as shaders/skin.ts reads it). */
const carried = (m: CreatureModel, row: Float32Array, bone: number, q: Point): Point => {
  const step = (swells(m) ? SKIN_BONE.swollen : SKIN_BONE.plain) * 4;
  const o = SKIN_HEADER * 4 + bone * step;
  const v = step > 8 ? q.map((x, i) => x * row[o + 8 + i] + row[o + 12 + i]) : [...q];
  const [qx, qy, qz, qw] = row.subarray(o, o + 4);
  const w = [qy * v[2] - qz * v[1] + qw * v[0], qz * v[0] - qx * v[2] + qw * v[1], qx * v[1] - qy * v[0] + qw * v[2]];
  return [
    v[0] + 2 * (qy * w[2] - qz * w[1]) + row[o + 4] + row[12],
    v[1] + 2 * (qz * w[0] - qx * w[2]) + row[o + 5] + row[13],
    v[2] + 2 * (qx * w[1] - qy * w[0]) + row[o + 6] + row[14],
  ];
};

/** A point of a part's own, where a blade that crosses it meets it and not what it hangs from. */
const crossed = (m: CreatureModel, mats: Float32Array, part: number): number[] => {
  const at = { x: 0, y: 0, z: 0 };
  for (const c of m.parts[part].capsules) for (const t of [0.5, 1, 0, 1.2, -0.2]) {
    pointOn(mats, 0, c[0], [c[1] + (c[4] - c[1]) * t, c[2] + (c[5] - c[2]) * t, c[3] + (c[6] - c[3]) * t], at);
    for (const [x, y, z] of [[0, 0, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) {
      const point = [at.x + x * c[7], at.y + y * c[7], at.z + z * c[7]];
      if (partNear(m, mats, 1, point[0], point[1], point[2])!.part === part) return point;
    }
  }
  throw new Error(`${m.id}: no blade meets its ${m.parts[part].name} first`);
};

/** How far under its own place a body reaches. */
const reaches = (m: CreatureModel, mats: Float32Array): number => {
  const at = { x: 0, y: 0, z: 0 };
  const low = m.parts.flatMap((p) => p.capsules).flatMap((c) => [[c[1], c[2], c[3]], [c[4], c[5], c[6]]].map((q) => {
    pointOn(mats, 0, c[0], q as unknown as Point, at);
    return at.y - c[7];
  }));
  return Math.max(0, -Math.min(...low));
};

/** A body of this model as it is struck, cut at `part` by a blade that goes along (dx, dz): its row, its piece's, and a step of the piece, so many of them a second. */
const cut = (id: string, m: CreatureModel, part: number, dx: number, dz: number, ground: Ground, rate = 60) => {
  const n = m.bones.length;
  const size = SKIN_HEADER * 4 + n * (swells(m) ? SKIN_BONE.swollen : SKIN_BONE.plain) * 4;
  const [body, piece] = [new Float32Array(size), new Float32Array(size)];
  const [mats, scratch, pose] = [new Float32Array(n * 12), createScratch(n), createPose(n)];
  sampleClip(m.clips.get('hurt_front') ?? m.clips.get('idle')!, 4, pose);
  if (swells(m)) pose.scl.set([1.15, 0.9, 1.1], partJoints(m)[part].bone * 3);
  const place = { ...AT, y: 0, yaw: 0, scale: 1 };
  boneMatrices(m, pose, place, scratch, mats, 0);
  place.y = reaches(m, mats); // (what flies hangs under its own place)
  boneMatrices(m, pose, place, scratch, mats, 0);
  skinTexels(m, scratch, place, body, SKIN_HEADER * 4);
  body.set([place.x, place.y, place.z], 12);
  const world = { events: { on: () => () => undefined }, ecs: { c: {} }, world: { ground }, player: { id: 0 } } as unknown as Game;
  const gore = createModelGore(world, undefined, () => true);
  const struck = gore.body(7, m);
  const points = crossed(m, mats, part);
  struck.blows.push({ kind: 'cut', points, dx, dy: 0, dz, ax: 0, az: 1, heavy: false, cuts: true, kill: true, weight: 0.5 });
  gore.settle(struck, { id: 7, model: m, skin: 'base', key: assetOwner(id), mats, scale: 1, rows: body, o: 0, time: 1, dissolve: 0 });
  let time = 1;
  const state = { ...AT, ghost: 0, dissolve: 0 };
  const go = (): void => gore.pieces((time += 1 / rate), 1 / rate, () => ({ rows: piece, o: 0 }), () => state);
  go();
  const taken = m.parts.map((_, p) => p).filter((p) => piece[SKIN_PARTS.at * 4 + p] === 0);
  return { body, piece, go, taken, joint: partJoints(m)[struck.cut.find((p) => p >= 0)!] };
};

/** What a piece may lie on: the ends of its capsules, in the world. A limb under a quarter as thick as the piece gives way beneath it, but for a blade or a pole. */
const bearing = (m: CreatureModel, taken: readonly number[], row: Float32Array): { at: Point; r: number; bulk: number }[] => {
  const capsules = taken.flatMap((p) => m.parts[p].capsules).map((c) => ({ c, r: c[7], length: Math.hypot(c[1] - c[4], c[2] - c[5], c[3] - c[6]) }));
  const thickest = Math.max(...capsules.map(({ r }) => r));
  const bears = capsules.filter(({ r, length }) => r >= thickest * 0.25 || length > r * 20);
  return bears.flatMap(({ c, r, length }) => [[c[1], c[2], c[3]], [c[4], c[5], c[6]]].map((q) => ({ at: carried(m, row, c[0], q as unknown as Point), r, bulk: r * r * (length + r) })));
};

/** How far the lowest of it is under the ground (above it: less than nought). */
const depth = (ends: ReturnType<typeof bearing>, ground: Ground): number => Math.max(...ends.map(({ at, r }) => ground(at[0], at[2]) + r - at[1]));

/** How high its middle would stand over the ground, tipped by so much about the level line across the blade's way and set down on it. */
const tipped = (ends: ReturnType<typeof bearing>, dx: number, dz: number, by: number, ground: Ground): number => {
  const bulk = ends.reduce((sum, e) => sum + e.bulk, 0);
  const mid = [0, 1, 2].map((k) => ends.reduce((sum, e) => sum + e.at[k] * e.bulk, 0) / bulk);
  const turned = ends.map(({ at, ...e }) => {
    const [up, on] = [at[1] - mid[1], (at[0] - mid[0]) * dx + (at[2] - mid[2]) * dz];
    const moved = on * Math.cos(by) + up * Math.sin(by) - on;
    return { ...e, at: [at[0] + dx * moved, up * Math.cos(by) - on * Math.sin(by), at[2] + dz * moved] as Point };
  });
  return depth(turned, ground) - ground(mid[0], mid[2]);
};

describe('what a killing cut takes off a model, once it is off (2026-12-22)', () => {
  beforeAll(() => {
    GORE_SETTING.on = true;
    vi.spyOn(Math, 'random').mockImplementation(() => [0.1, 0.9, 0.5, 0.7, 0.3][thrown++ % 5]); // (thrown now hard, now softly)
  });
  afterAll(() => vi.restoreAllMocks());

  it('is there for the bodies it should be', () => {
    expect(parted.map(([id]) => id)).toEqual(expect.arrayContaining(['ghoul', 'gug', 'wamp', 'dhole', 'venusian_man_lizard', 'yekubian']));
    expect(parted.filter(([, m]) => swells(m)).length).toBeGreaterThan(5);
    expect([...models.keys()].filter(limp), 'limp, and none else').toEqual(['star_spawn']);
  });

  it('is the shape it was cut in, the bones of a body that swells as those of one that does not', () => {
    const apart = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const wrong: string[] = [];
    for (const [id, m] of parted) for (const part of pieces(m)) {
      const { body, piece, go, taken, joint } = cut(id, m, part, 1, 0, () => 0);
      for (let f = 0; f < 8; f++) go();
      const [hinge, thrown] = [carried(m, body, joint.bone, joint.at), carried(m, piece, joint.bone, joint.at)];
      const off = taken.flatMap((p) => m.parts[p].bones).map((b) => {
        const q = m.bones[b].at.map((v) => v + 0.1) as unknown as Point;
        return Math.abs(apart(carried(m, body, b, q), hinge) - apart(carried(m, piece, b, q), thrown));
      });
      if (!(Math.max(...off) < 2e-3)) wrong.push(`${id}, cut at ${joint.name}: a bone of it ${Math.max(...off).toFixed(2)} m out`);
    }
    expect(wrong).toEqual([]);
  });

  it('falls on the ground and not through it, level or sloping, and turns over until it lies there', () => {
    const wrong: string[] = [];
    for (const [id, m] of parted) for (const part of pieces(m)) for (const [dx, dz, slope] of [[1, 0, 0], [0, -1, 0], [-1, 0, 0.25], [0, 1, -0.25]]) {
      const ground: Ground = (x, z) => slope * ((x - AT.x) * dx + (z - AT.z) * dz);
      const { piece, go, taken, joint } = cut(id, m, part, dx, dz, ground);
      const at = `${id}, cut at ${joint.name} along (${dx}, ${dz}) on a slope of ${slope}`;
      const sunk = Math.max(0, depth(bearing(m, taken, piece), ground)); // (a foot that stood in the ground already)
      let deepest = 0;
      let still = 0;
      let was = piece.slice();
      for (let f = 0; f < 300; f++) {
        go();
        deepest = Math.max(deepest, depth(bearing(m, taken, piece), ground));
        still = piece.every((v, i) => Math.abs(v - was[i]) < 1e-5) ? still + 1 : 0;
        was = piece.slice();
      }
      const ends = bearing(m, taken, piece);
      if (deepest > 0.03 + sunk) wrong.push(`${at}: ${deepest.toFixed(2)} m under the ground`);
      if (still < 20) wrong.push(`${at}: not at rest in five seconds`);
      if (depth(ends, ground) < -0.02) wrong.push(`${at}: it hangs ${(-depth(ends, ground)).toFixed(2)} m over the ground`);
      const [back, now, on] = [-0.06, 0, 0.06].map((by) => tipped(ends, dx, dz, by, ground));
      const thickest = Math.max(...ends.map((e) => e.r)); // (what the ground's grip holds, lies)
      if (Math.min(back, on) < now - 0.004 - 0.004 * thickest) wrong.push(`${at}: it stands on an end of it (${((now - Math.min(back, on)) * 100).toFixed(1)} cm lower, tipped)`);
    }
    expect(wrong).toEqual([]);
  });

  it('lies however it is thrown: the Thousand Young’s head stopped dead on its end, once in twenty (2026-12-23)', () => {
    const [id, m] = parted.find(([k]) => k === 'thousand_young')!;
    const part = m.parts.findIndex((p) => p.name === 'head');
    for (let first = 0; first < 5; first++) for (const [dx, dz, slope] of [[1, 0, 0], [0, -1, 0], [-1, 0, 0.25], [0, 1, -0.25]]) {
      const ground: Ground = (x, z) => slope * ((x - AT.x) * dx + (z - AT.z) * dz);
      thrown = first;
      const { piece, go, taken } = cut(id, m, part, dx, dz, ground);
      for (let f = 0; f < 300; f++) go();
      const [back, now, on] = [-0.06, 0, 0.06].map((by) => tipped(bearing(m, taken, piece), dx, dz, by, ground));
      expect(Math.min(back, on), `thrown ${first}, along (${dx}, ${dz}), on a slope of ${slope}`).toBeGreaterThan(now - 0.006);
    }
  });

  it('lies no worse on a slow machine or a fast one', () => {
    const m = models.get('yekubian')!;
    for (const name of ['forebody', 'armR']) for (const rate of [20, 144]) {
      const part = partJoints(m).findIndex((j) => j.name === name);
      const { piece, go, taken } = cut('yekubian', m, part, 1, 0, () => 0, rate);
      let deepest = 0;
      for (let f = 0; f < rate * 3; f++) {
        go();
        deepest = Math.max(deepest, depth(bearing(m, taken, piece), () => 0));
      }
      expect(deepest, `${name} at ${rate} a second`).toBeLessThan(0.03);
      const ends = bearing(m, taken, piece);
      const [back, now, on] = [-0.06, 0, 0.06].map((by) => tipped(ends, 1, 0, by, () => 0));
      expect(Math.min(back, on), `${name} at ${rate} a second lies`).toBeGreaterThan(now - 0.006);
    }
  });

  it('is not flung up by a wall it falls against, the ground beyond it a storey higher, and goes down off a ledge', () => {
    const m = models.get('venusian_man_lizard')!;
    for (const name of ['handL', 'armR', 'head']) for (const beyond of [3, -2]) for (const far of [0.3, 0.8]) {
      const part = partJoints(m).findIndex((j) => j.name === name);
      const ground: Ground = (x) => (x > AT.x + far ? beyond : 0);
      const { body, piece, go, taken, joint } = cut('venusian_man_lizard', m, part, 1, 0, ground);
      const from = carried(m, body, joint.bone, joint.at)[1];
      let highest = -Infinity;
      for (let f = 0; f < 300; f++) {
        go();
        highest = Math.max(highest, carried(m, piece, joint.bone, joint.at)[1]);
      }
      const at = `${name}, the ground ${beyond} m beyond ${far} m`;
      expect(highest - from, at).toBeLessThan(0.5);
      const low = Math.min(...bearing(m, taken, piece).map((e) => e.at[1] - e.r));
      expect(Math.min(Math.abs(low), beyond < 0 ? Math.abs(low - beyond) : Infinity), `${at}: it lies on a floor`).toBeLessThan(0.05);
    }
  });

  it('lays the raised half of the Yekubian along the ground, whole', () => {
    const m = models.get('yekubian')!;
    const part = partJoints(m).findIndex((j) => j.name === 'forebody');
    const { piece, go, taken } = cut('yekubian', m, part, 1, 0, () => 0);
    for (let f = 0; f < 200; f++) go();
    const trunk = m.parts[part].capsules.map((c) => carried(m, piece, c[0], [c[1], c[2], c[3]]));
    expect(Math.max(...trunk.map((p) => p[1]))).toBeLessThan(0.75);
    expect(Math.min(...trunk.map((p) => p[1]))).toBeGreaterThan(0.1);
    expect(taken.map((p) => m.parts[p].name)).toEqual(expect.arrayContaining(['forebody', 'disc', 'armL', 'armR', 'box']));
  });
});

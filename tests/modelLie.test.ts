/**
 * What a killing cut takes off a body that the physics does not have, once it is off (render/models/modelPieces.ts, modelLie.ts; docs/IMPACT.md
 * §7): it is the shape it was cut in, on a body whose bones swell as on one whose do not; it falls on the ground and not through it, however
 * long it is; and it turns over by its own weight until it lies there. Every body that a blade may part, its slightest limb and its longest,
 * read off the row the picture is drawn from. (Whether an arm could go through it does not matter here: tests/limbCut.test.ts.)
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { CREEPS, goreOf } from '../src/data/gore';
import { matterOf } from '../src/data/impact';
import { assetOwner } from '../src/data/modelAssets';
import { SKIN_BONE, SKIN_HEADER } from '../src/render/shaders/skin';
import { fleshOf } from '../src/render/models/flesh';
import { isForm } from '../src/render/models/formRibbons';
import { createGoreBody } from '../src/render/models/goreBody';
import { cutThrough, lengthsOf, wayOut, type Cut } from '../src/render/models/modelCut';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelPieces } from '../src/render/models/modelPieces';
import { pointOn, swells } from '../src/render/models/modelPose';
import { remnantOf, type Shape } from '../src/render/models/modelSever';
import { swarmOf } from '../src/render/models/modelSwarm';
import { cutsOf, longOf, nameOf, stood } from './cutBench';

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

/** The slightest and the longest limb that may be cut off it. */
const pieces = (m: CreatureModel): Cut[] => {
  const cuts = cutsOf(m).sort((a, b) => longOf(m, a) - longOf(m, b));
  return cuts.length > 1 ? [cuts[0], cuts[cuts.length - 1]] : cuts;
};
/** The cut through the middle of the part called so, at its first bone. */
const through = (m: CreatureModel, part: string): Cut => {
  const p = m.parts.findIndex((x) => x.name === part);
  const l = lengthsOf(m).filter((x) => x.part === p || (x.neck && x.part === p)).sort((a, b) => a.bone - b.bone)[0];
  const c = l && cutThrough(m, fleshOf(m), l, 0.5, wayOut(l));
  if (!c) throw new Error(`${m.id}: nothing can be parted at its ${part}`);
  return c;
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

/** A body of this model as it is struck, parted by `c` with a blade that goes along (dx, dz): its row, its piece's, and a step of the piece, so many of them a second. */
const cut = (id: string, m: CreatureModel, c: Cut, dx: number, dz: number, ground: Ground, rate = 60) => {
  const { mats, row: body } = stood(m, AT, 4, (pose) => pose.scl.set([1.15, 0.9, 1.1], c.length.bone * 3));
  const piece = new Float32Array(body.length);
  const gore = createGoreBody(m, 'none');
  gore.left = remnantOf(m).sever(c, { matter: matterOf(assetOwner(id)), ragged: 0.5 }, 1);
  const at = { x: 0, y: 0, z: 0 };
  pointOn(mats, 0, c.length.bone, c.at, at);
  const loose = createModelPieces(ground, undefined);
  loose.loosen({ id: 7, model: m, skin: 'base', key: assetOwner(id), mats, scale: 1, rows: body, o: 0, time: 1, dissolve: 0 }, c, gore, at, [dx, dz]);
  let time = 1;
  const state = { ...AT, ghost: 0, dissolve: 0 };
  const go = (): void => loose.draw((time += 1 / rate), 1 / rate, () => ({ rows: piece, o: 0 }), () => state);
  go(); // (in the frame it is cut it is not drawn yet)
  go();
  return { body, piece, go, shapes: gore.left.shapes.flat(), bones: m.bones.map((_, b) => b).filter((b) => !gore.left!.gone[b]), at: `${id}, cut through ${nameOf(m, c)}`, bone: c.length.bone, cut: c.at };
};

/** What a piece may lie on: the ends of its capsules, in the world. A limb under a quarter as thick as the piece gives way beneath it, but for a blade or a pole. */
const bearing = (m: CreatureModel, shapes: readonly Shape[], row: Float32Array): { at: Point; r: number; bulk: number }[] => {
  const capsules = shapes.map((c) => ({ c, r: c[7], length: Math.hypot(c[1] - c[4], c[2] - c[5], c[3] - c[6]) }));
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
    for (const [id, m] of parted) for (const c of pieces(m)) {
      const { body, piece, go, bones, bone, at } = cut(id, m, c, 1, 0, () => 0);
      for (let f = 0; f < 8; f++) go();
      const [hinge, thrown] = [carried(m, body, bone, c.at), carried(m, piece, bone, c.at)];
      const off = bones.map((b) => {
        const q = m.bones[b].at.map((v) => v + 0.1) as unknown as Point;
        return Math.abs(apart(carried(m, body, b, q), hinge) - apart(carried(m, piece, b, q), thrown));
      });
      if (!(Math.max(...off) < 2e-3)) wrong.push(`${at}: a bone of it ${Math.max(...off).toFixed(2)} m out`);
    }
    expect(wrong).toEqual([]);
  });

  it('falls on the ground and not through it, level or sloping, and turns over until it lies there', () => {
    const wrong: string[] = [];
    for (const [id, m] of parted) for (const c of pieces(m)) for (const [dx, dz, slope] of [[1, 0, 0], [0, -1, 0], [-1, 0, 0.25], [0, 1, -0.25]]) {
      const ground: Ground = (x, z) => slope * ((x - AT.x) * dx + (z - AT.z) * dz);
      const { piece, go, shapes, at: where } = cut(id, m, c, dx, dz, ground);
      const at = `${where} along (${dx}, ${dz}) on a slope of ${slope}`;
      const sunk = Math.max(0, depth(bearing(m, shapes, piece), ground)); // (a foot that stood in the ground already)
      let deepest = 0;
      let still = 0;
      let was = piece.slice();
      for (let f = 0; f < 300; f++) {
        go();
        deepest = Math.max(deepest, depth(bearing(m, shapes, piece), ground));
        still = piece.every((v, i) => Math.abs(v - was[i]) < 1e-5) ? still + 1 : 0;
        was = piece.slice();
      }
      const ends = bearing(m, shapes, piece);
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
    const c = through(m, 'head');
    for (let first = 0; first < 5; first++) for (const [dx, dz, slope] of [[1, 0, 0], [0, -1, 0], [-1, 0, 0.25], [0, 1, -0.25]]) {
      const ground: Ground = (x, z) => slope * ((x - AT.x) * dx + (z - AT.z) * dz);
      thrown = first;
      const { piece, go, shapes } = cut(id, m, c, dx, dz, ground);
      for (let f = 0; f < 300; f++) go();
      const [back, now, on] = [-0.06, 0, 0.06].map((by) => tipped(bearing(m, shapes, piece), dx, dz, by, ground));
      expect(Math.min(back, on), `thrown ${first}, along (${dx}, ${dz}), on a slope of ${slope}`).toBeGreaterThan(now - 0.006);
    }
  });

  it('lies no worse on a slow machine or a fast one', () => {
    const m = models.get('yekubian')!;
    for (const name of ['forebody', 'armR']) for (const rate of [20, 144]) {
      const { piece, go, shapes } = cut('yekubian', m, through(m, name), 1, 0, () => 0, rate);
      let deepest = 0;
      for (let f = 0; f < rate * 3; f++) {
        go();
        deepest = Math.max(deepest, depth(bearing(m, shapes, piece), () => 0));
      }
      expect(deepest, `${name} at ${rate} a second`).toBeLessThan(0.03);
      const ends = bearing(m, shapes, piece);
      const [back, now, on] = [-0.06, 0, 0.06].map((by) => tipped(ends, 1, 0, by, () => 0));
      expect(Math.min(back, on), `${name} at ${rate} a second lies`).toBeGreaterThan(now - 0.006);
    }
  });

  it('is not flung up by a wall it falls against, the ground beyond it a storey higher, and goes down off a ledge', () => {
    const m = models.get('venusian_man_lizard')!;
    for (const name of ['handL', 'armR', 'head']) for (const beyond of [3, -2]) for (const far of [0.3, 0.8]) {
      const ground: Ground = (x) => (x > AT.x + far ? beyond : 0);
      const { body, piece, go, shapes, bone, cut: where } = cut('venusian_man_lizard', m, through(m, name), 1, 0, ground);
      const from = carried(m, body, bone, where)[1];
      let highest = -Infinity;
      for (let f = 0; f < 300; f++) {
        go();
        highest = Math.max(highest, carried(m, piece, bone, where)[1]);
      }
      const at = `${name}, the ground ${beyond} m beyond ${far} m`;
      expect(highest - from, at).toBeLessThan(0.5);
      const low = Math.min(...bearing(m, shapes, piece).map((e) => e.at[1] - e.r));
      expect(Math.min(Math.abs(low), beyond < 0 ? Math.abs(low - beyond) : Infinity), `${at}: it lies on a floor`).toBeLessThan(0.05);
    }
  });

  it('lays the raised half of the Yekubian along the ground, whole', () => {
    const m = models.get('yekubian')!;
    const { piece, go, shapes, bones } = cut('yekubian', m, through(m, 'forebody'), 1, 0, () => 0);
    for (let f = 0; f < 200; f++) go();
    const its = m.parts.findIndex((p) => p.name === 'forebody');
    const trunk = shapes.filter((c) => m.parts[its].bones.includes(c[0])).map((c) => carried(m, piece, c[0], [c[1], c[2], c[3]]));
    expect(Math.max(...trunk.map((p) => p[1]))).toBeLessThan(0.75);
    expect(Math.min(...trunk.map((p) => p[1]))).toBeGreaterThan(0.1);
    expect(m.parts.filter((p) => p.bones.some((b) => bones.includes(b))).map((p) => p.name)).toEqual(expect.arrayContaining(['forebody', 'disc', 'armL', 'armR', 'box']));
  });
});

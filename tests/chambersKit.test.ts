import { describe, expect, it } from 'vitest';
import { arcade, blindArcade, niche } from '../src/render/chambers/kit/arcade';
import { battlement, battlements, buttress, flyer, pinnacle, quoins, turret } from '../src/render/chambers/kit/battle';
import { cave, chamber, dripstone, less, stump } from '../src/render/chambers/kit/cave';
import { casementOf, leafParts } from './chambersKitParts';
import { METRES, Parts, type Slot, type V2, type V3 } from '../src/render/chambers/kit/mesh';
import { opening } from '../src/render/chambers/kit/openings';
import { fallenDrums, pier, respond } from '../src/render/chambers/kit/piers';
import { moulding, type MouldingName } from '../src/render/chambers/kit/profile';
import { rail, type RailKind } from '../src/render/chambers/kit/rails';
import { chimney, cover, dormer, hipped, pitched, roofLine, spire } from '../src/render/chambers/kit/roofs';
import { brokenWall, fallenVoussoirs, heap } from '../src/render/chambers/kit/ruin';
import { weather } from '../src/render/chambers/kit/shade';
import { flight, giantStairs, ladder, ramp, spiral } from '../src/render/chambers/kit/stairs';
import { band, cyclopean, flags, monolith, onepiece, rounded, starLine, wrongPortal } from '../src/render/chambers/kit/strange';
import { runTrack, sweep } from '../src/render/chambers/kit/sweep';
import { boards, ceiling, fallenPlaster, frameWall, mineway, post, wainscot } from '../src/render/chambers/kit/timber';
import { garret, timberRoof } from '../src/render/chambers/kit/trusses';
import { barrel, circle, corbelled, dome, slabRoof, squinch, vault } from '../src/render/chambers/kit/vaults';
import { wall } from '../src/render/chambers/kit/wall';

const MOULDINGS: MouldingName[] = ['plinth', 'plinthDouble', 'batter', 'base', 'string', 'stringGothic', 'stringNorman', 'hood', 'hoodNorman', 'cornice', 'corniceRich', 'corniceGreat', 'skirting', 'skirtingPlain', 'dado', 'picture', 'impost', 'imposta', 'astragal', 'chamfer'];
const RAILS: RailKind[] = ['parapet', 'pierced', 'balustrade', 'iron', 'timber', 'turned', 'plank', 'rope', 'kerb'];
const drawn = (draw: (out: Parts, slot: Slot) => void): Parts => {
  const out = new Parts();
  draw(out, 'trim');
  return out;
};
const square: V2[] = [[-3, -3], [3, -3], [3, 3], [-3, 3]];
/** Every part of the kit once or oftener, as a room would ask for it. */
const PARTS: Record<string, () => Parts> = {
  ...Object.fromEntries(MOULDINGS.map((m) => [`moulding ${m}`, () => drawn((out, slot) => sweep(out, moulding(m), runTrack([[-2, 0], [2, 0], [2, 3]]), { slot, stones: 0.8 }))])),
  ...Object.fromEntries(RAILS.map((kind) => [`rail ${kind}`, () => rail({ kind, line: [[-3, 0, 0], [3, 0, 0], [3, 0, 3]], seed: 2 })])),
  ...Object.fromEntries((['round', 'square', 'stepped', 'octagon', 'cluster', 'fluted', 'fivefold', 'twisted', 'cyclopean', 'brick', 'stems', 'basalt', 'onepiece'] as const).map((form) => [`pier ${form}`, () => pier({ form, r: 0.6, high: 5, seed: 3 })])),
  ...Object.fromEntries((['flat', 'round', 'pointed', 'segment', 'trapezoid', 'slab'] as const).map((kind) => [`opening ${kind}`, () => opening({ head: { kind, wide: 1.6, high: 2.9 }, thick: 1, orders: 2, seed: 3 }).parts])),
  ...Object.fromEntries((['fret', 'scale', 'dots', 'star', 'arabesque', 'curves'] as const).map((kind) => [`band ${kind}`, () => band({ wide: 5, high: 0.7, kind })])),
  ...Object.fromEntries((['king', 'queen', 'hammer', 'collar', 'tie'] as const).map((kind) => [`roof on ${kind}`, () => timberRoof({ wide: 7, long: 9, y: 4, rise: 4, kind })])),
  ...leafParts,
  casement: casementOf,
  'broken pier': () => pier({ form: 'round', r: 0.6, high: 5, broken: 2.4, seed: 2 }),
  respond: () => respond({ y0: 1, y1: 6, r: 0.3, corbel: true }),
  drums: () => fallenDrums({ r: 0.5, n: 4 }),
  arcade: () => arcade({ bays: 3, bay: 4, spring: 3, top: 6.5, thick: 1, kind: 'pointed', pier: { form: 'octagon', r: 0.45 } }),
  'arcade on stepped piers': () => arcade({ bays: 2, bay: 5, spring: 3.4, top: 7, thick: 1.5, kind: 'round', orders: 3, step: 0.36, recess: 0.26, arris: 'gothic', hood: 'hoodNorman', voussoir: 0.5, pier: { form: 'stepped' } }),
  'blind arcade': () => blindArcade({ bays: 4, bay: 1, high: 2.4 }).parts,
  niche: () => niche({ head: { kind: 'round', wide: 1, high: 2 }, deep: 0.5 }).parts,
  'rib vault': () => vault({ wide: 6, long: 5, y: 4, rise: 3.4, ribs: true, pointed: true, seed: 2 }),
  'groin vault': () => vault({ wide: 5, long: 5, y: 3, rise: 2.5, ribs: false, seed: 2 }),
  barrel: () => barrel({ wide: 5, long: 8, y: 3, rise: 2.5 }),
  dome: () => dome({ outline: circle(4, 24), y: 4, rise: 4, eye: 1.2 }),
  corbelled: () => corbelled({ outline: circle(3.4, 24), y: 2, rise: 6 }),
  'slab roof': () => slabRoof({ wide: 5, long: 8, y: 4 }),
  squinch: () => squinch({ size: 1.6, y: 4 }),
  flight: () => flight({ kind: 'stone', wide: 2, rise: 2, long: 3.4, sides: ['wall', 'open'] }),
  'timber flight': () => flight({ kind: 'timber', wide: 1.2, rise: 2.6, long: 3.2, sides: ['string', 'string'] }),
  ramp: () => ramp({ wide: 3, rise: 1.5, long: 8 }),
  'ramp in the air': () => ramp({ wide: 2.4, rise: 1.5, long: 8, under: 'open', sides: ['wall', 'open'], band: 'fret' }),
  'ramp without a kerb': () => ramp({ wide: 2.4, rise: 1, long: 5, kerb: false, ribs: 0 }),
  'winding ramp': () => spiral({ kind: 'ramp', r0: 3.2, r1: 5, rise: 7, sweep: 300, core: 'open', outer: 'open', thick: 0.55, band: 'dots' }),
  spiral: () => spiral({ kind: 'stone', r0: 0.2, r1: 1.5, rise: 4, sweep: 540 }),
  giants: () => giantStairs({ wide: 8, steps: 5, rise: 0.9, tread: 1.4 }),
  ladder: () => ladder({ high: 4, look: 'wood' }),
  hewn: () => post({ high: 3, w: 0.22 }),
  'flared post': () => post({ high: 2.4, w: 0.2, flare: 0.1, pad: true }),
  ceiling: () => ceiling({ wide: 5, long: 6, y: 2.4, gone: (x, z) => Math.hypot(x, z - 1) < 0.6 }),
  'beams on corbels': () => ceiling({ wide: 6, long: 8, y: 4, joists: false, corbels: true }),
  boards: () => boards({ wide: 4, long: 5 }),
  'framed wall': () => frameWall({ wide: 5, high: 2.4 }),
  wainscot: () => wainscot({ wide: 4, high: 2.2 }),
  'fallen plaster': () => fallenPlaster({ wide: 4, high: 2.4, spots: [{ x: 0.3, y: 1.2, r: 0.5 }] }),
  mineway: () => mineway({ wide: 2, high: 2.1, length: 4 }),
  garret: () => garret({ wide: 6, long: 7, y: 0.5, rise: 3.2, lathed: true, holes: [{ x: 1.4, z: 0, r: 0.6 }] }),
  battlement: () => battlement({ long: 8 }),
  'battlement on corbels': () => battlement({ long: 8, out: 0.45 }),
  'battlements round a square': () => battlements([[-3, 3], [3, 3], [3, -3], [-3, -3]], { closed: true }),
  buttress: () => buttress({ high: 9, wide: 0.9, deep: 1.6, stages: 3, cap: 'pinnacle' }),
  'buttress with a gable': () => buttress({ high: 6, wide: 0.9, deep: 1.4, cap: 'gable' }),
  flyer: () => flyer({ reach: 5, rise: 3, high: 12 }),
  pinnacle: () => pinnacle({ wide: 0.7, high: 3.5 }),
  quoins: () => drawn((out) => quoins(out, { high: 4 })),
  turret: () => turret({ r: 2.4, high: 8, head: 'both', loops: [{ at: 20, y: 3 }] }),
  'hanging turret': () => turret({ r: 1.3, high: 3.4, hung: true, head: 'cone' }),
  slates: () => drawn((out) => cover(out, [0, 0, 0], [4, 0, 0], [4, 3, -3], [0, 3, -3])),
  clapboards: () => drawn((out) => cover(out, [0, 0, 0], [5, 0, 0], [5, 3, 0], [0, 3, 0], { kind: 'clapboard', holes: [[[1, 1], [2, 1], [2, 2.2], [1, 2.2]]] })),
  gambrel: () => pitched({ profile: roofLine.gambrel(6, 3.6), long: 8, kind: 'shingle', sag: 0.2 }),
  hipped: () => hipped({ wide: 5, long: 7, rise: 2.6 }),
  spire: () => spire({ r: 2, high: 9 }),
  dormer: () => dormer({ wide: 1.3, high: 1.2, pitch: 1.2 }),
  chimney: () => chimney({ wide: 1.2, deep: 0.8, high: 2.4 }),
  cyclopean: () => cyclopean({ x0: -7, x1: 7, y1: 7, gates: [{ wide: 1.6, high: 2.8, head: 1.2 }] }),
  'the Great Race\'s blocks': () => cyclopean({ x0: -7, x1: 7, y1: 7, course: 1.2, beds: 'arched', gates: [{ wide: 1.6, high: 2.8, head: 1.2 }] }),
  'cut blocks': () => cyclopean({ x0: -6, x1: 6, y1: 6, finish: 'sheer' }),
  'wrong portal': () => wrongPortal({ wide: 4, high: 7, leaf: true }).parts,
  flags: () => flags({ wide: 6, long: 8 }),
  hexagons: () => flags({ wide: 6, long: 8, kind: 'hexagon' }),
  onepiece: () => onepiece({ line: rounded(square, 0.8), high: 4 }),
  'five-pointed room': () => onepiece({ line: starLine(6), high: 5, cove: 0.8 }),
  monolith: () => monolith({ high: 6, wide: 1.4 }),
  'torn wall': () => brokenWall({ wide: 7, high: 4, right: 0.8 }),
  heap: () => heap({ wide: 4, deep: 2.5, high: 1 }),
  'fallen arch': () => fallenVoussoirs({ r: 1.4 }),
  cave: () => cave({ hollow: less(chamber({ line: [[-5, -4], [4, -5], [5, 4], [-4, 5]], high: 5 }), stump(1, 0, 0.8, 5)), min: [-7, -1, -7], max: [7, 7, 7], floor: -0.3 }),
  dripstone: () => dripstone({ long: 1.2, r: 0.14 }),
};

const all = new Map<string, Parts>();
const made = (name: string): Parts => {
  let p = all.get(name);
  if (!p) all.set(name, (p = PARTS[name]()));
  return p;
};
const names = Object.keys(PARTS);
/** Walks a part's triangles: corners, their normals, their places on the picture. */
function triangles(p: Parts, each: (slot: string, v: V3[], n: V3[], uv: V2[]) => void): void {
  for (const [slot, g] of p.geometries()) {
    const [pos, nor, uv, index] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('uv'), g.getIndex()!];
    for (let i = 0; i < index.count; i += 3) {
      const k = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      each(slot, k.map((q): V3 => [pos.getX(q), pos.getY(q), pos.getZ(q)]), k.map((q): V3 => [nor.getX(q), nor.getY(q), nor.getZ(q)]), k.map((q): V2 => [uv.getX(q), uv.getY(q)]));
    }
  }
}
const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe('the chambers\' kit of parts', () => {
  it.each(names)('%s: every number is one, and there is something to see', (name) => {
    const p = made(name);
    expect(p.triangles).toBeGreaterThan(0);
    for (const [slot, g] of p.geometries()) for (const k of ['position', 'normal', 'uv', 'color']) {
      const a = g.getAttribute(k).array;
      let bad = 0;
      for (const v of a) if (!Number.isFinite(v)) bad++;
      expect(bad, `${slot} ${k}`).toBe(0);
    }
  });

  it.each(names)('%s: its faces are turned the way they are lit', (name) => {
    // A face whose winding and whose normals disagree is drawn from behind: a hole where a stone should be.
    let wrong = 0;
    let area = 0;
    triangles(made(name), (_, v, n) => {
      const c = cross(minus(v[1], v[0]), minus(v[2], v[0]));
      const a = Math.hypot(...c) / 2;
      if (a < 1e-6) return;
      area += a;
      const m: V3 = [n[0][0] + n[1][0] + n[2][0], n[0][1] + n[1][1] + n[2][1], n[0][2] + n[1][2] + n[2][2]];
      if (dot(c, m) < 0) wrong += a;
    });
    expect(wrong / area).toBeLessThan(0.001);
  });

  it.each(names)('%s: its picture lies at its true size', (name) => {
    // Two metres to a unit. What is sheared (a cheek, a dome's stone) may stray; most of it must not.
    let good = 0;
    let most = 0;
    triangles(made(name), (slot, v, _, uv) => {
      if (slot === 'glass' || slot === 'rope') return;
      const c = Math.hypot(...cross(minus(v[1], v[0]), minus(v[2], v[0])));
      if (c < 1e-4) return;
      const t = Math.abs((uv[1][0] - uv[0][0]) * (uv[2][1] - uv[0][1]) - (uv[2][0] - uv[0][0]) * (uv[1][1] - uv[0][1])) * METRES * METRES;
      most += c;
      if (t / c > 0.5 && t / c < 2) good += c;
    });
    if (most > 0) expect(good / most).toBeGreaterThan(0.85);
  });

  it('comes out the same twice, and another way from another seed', () => {
    const sum = (p: Parts): number => {
      let s = 0;
      for (const [, g] of p.geometries()) for (const v of g.getAttribute('position').array) s = (s * 31 + Math.round(v * 1e4)) % 1e9;
      return s;
    };
    for (const name of names) expect(sum(PARTS[name]()), name).toBe(sum(made(name)));
    expect(sum(pier({ form: 'round', r: 0.6, high: 5, seed: 1 }))).not.toBe(sum(pier({ form: 'round', r: 0.6, high: 5, seed: 2 })));
    expect(sum(cyclopean({ x0: 0, x1: 9, y1: 6, seed: 1 }))).not.toBe(sum(cyclopean({ x0: 0, x1: 9, y1: 6, seed: 2 })));
  });

  it('is made in no time worth waiting for', () => {
    const t = performance.now();
    for (const name of names) PARTS[name]();
    expect(performance.now() - t, 'all of them together, in ms').toBeLessThan(15000);
  });

  it('weathers what it is given without breaking it', () => {
    const p = new Parts().add(pier({ form: 'round', r: 0.5, high: 4 }));
    wall(p, { x0: -3, x1: 3, y1: 4 });
    const before = p.triangles;
    weather(p, { flames: [{ at: [1, 2, 0.4] }] });
    expect(p.triangles).toBe(before);
    for (const [, g] of p.geometries()) for (const v of g.getAttribute('color').array) expect(v >= 0 && v < 2).toBe(true);
  });
});

/** Does a ray from a through to b meet any of it, from either side? */
function blocked(tris: V3[][], a: V3, b: V3): boolean {
  const d = minus(b, a);
  for (const [p, q, r] of tris) {
    const [e, f] = [minus(q, p), minus(r, p)];
    const h = cross(d, f);
    const k = dot(e, h);
    if (Math.abs(k) < 1e-12) continue;
    const s = minus(a, p);
    const u = dot(s, h) / k;
    if (u < -1e-6 || u > 1 + 1e-6) continue;
    const g = cross(s, e);
    const w = dot(d, g) / k;
    if (w < -1e-6 || u + w > 1 + 1e-6) continue;
    const t = dot(f, g) / k;
    if (t > 0 && t < 1) return true;
  }
  return false;
}
const faces = (p: Parts): V3[][] => {
  const out: V3[][] = [];
  triangles(p, (_, v) => out.push(v));
  return out;
};

describe('no light comes through where stone should be', () => {
  // An opening set in a wall with two faces: rays past its edge, straight and aslant, must meet something; those through its middle must not.
  const kinds = ['flat', 'round', 'pointed', 'segment', 'trapezoid', 'slab'] as const;
  it.each(kinds)('round an opening with a %s head', (kind) => {
    for (const orders of [1, 3]) {
      const thick = 1;
      const w = opening({ head: { kind, wide: 1.6, high: 2.9 }, thick, orders, seed: 4 });
      const p = new Parts().add(w.parts);
      wall(p, { x0: -4, x1: 4, y1: 6, holes: [w.front] });
      const back = new Parts();
      wall(back, { x0: -4, x1: 4, y1: 6, holes: [w.back.map(([x, y]): V2 => [-x, y])] });
      p.add(back, { at: [0, 0, -thick], yaw: Math.PI });
      const tris = faces(p);
      expect(blocked(tris, [0, 1.2, 3], [0, 1.2, -4]), 'one can go through it').toBe(false);
      let light = 0;
      const line = w.front;
      const mid: V2 = [0, 1.4];
      for (let i = 0; i < line.length - 1; i++) for (const t of [0.1, 0.5, 0.9]) for (const [ax, ay] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3]]) {
        const e: V2 = [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t];
        if (e[1] < 0.15) continue;
        const o = Math.hypot(e[0] - mid[0], e[1] - mid[1]);
        for (const out of [0.02, 0.06, 0.14, 0.24, 0.4]) {
          const q: V2 = [e[0] + ((e[0] - mid[0]) / o) * out, e[1] + ((e[1] - mid[1]) / o) * out];
          // straight through the narrowest place at q, aslant by (ax, ay) a metre
          const from: V3 = [q[0] + ax * 2, q[1] + ay * 2, 2];
          const to: V3 = [q[0] - ax * 3, q[1] - ay * 3, -3];
          if (!blocked(tris, from, to)) light++;
        }
      }
      expect(light, `${orders} orders`).toBe(0);
    }
  });

  it('between the blocks of a fitted wall, and along its gate', () => {
    for (const [finish, beds] of [['pillow', 'stepped'], ['sheer', 'stepped'], ['pillow', 'arched']] as const) for (const seed of [1, 2, 3]) {
      const tris = faces(cyclopean({ x0: -6, x1: 6, y1: 6, finish, beds, seed, gates: [{ wide: 1.6, high: 2.7, head: 1.2 }] }));
      let light = 0;
      for (let x = -5.95; x < 6; x += 0.0937) for (let y = 0.05; y < 6; y += 0.0871) {
        if (Math.abs(x) < 0.83 && y < 2.73) continue;
        if (!blocked(tris, [x, y, 2], [x + 0.01, y + 0.02, -2])) light++;
      }
      expect(light, `${finish} ${beds} ${seed}`).toBe(0);
    }
  });

  it('through a cave', () => {
    const tris = faces(cave({ hollow: chamber({ line: [[-5, -4], [4, -5], [5, 4], [-4, 5]], high: 5 }), min: [-7, -1.5, -7], max: [7, 7.5, 7] }));
    for (let i = 0; i < 400; i++) {
      const [a, b] = [i * 2.39996, Math.asin(-0.15 + (i / 400) * 1.14)];
      expect(blocked(tris, [0, 1.6, 0], [Math.cos(a) * Math.cos(b) * 30, 1.6 + Math.sin(b) * 30, Math.sin(a) * Math.cos(b) * 30])).toBe(true);
    }
  });

  it('through a vault, a dome, a roof', () => {
    const over: [string, Parts, number, number][] = [
      ['rib vault', vault({ wide: 6, long: 5, y: 4, rise: 3.4, ribs: true, pointed: true }), 2.9, 2.4],
      ['groin vault', vault({ wide: 6, long: 5, y: 4, rise: 3, ribs: false }), 2.9, 2.4],
      ['barrel', barrel({ wide: 6, long: 6, y: 4, rise: 3 }), 2.9, 2.9],
      ['dome', dome({ outline: circle(3, 24), y: 4, rise: 3 }), 2, 2],
      ['boarded roof', timberRoof({ wide: 6, long: 6, y: 4, rise: 3, skin: 'battens' }), 2.9, 2.9],
      ['slated roof', pitched({ profile: roofLine.gable(6, 3), long: 6 }), 2.9, 2.9],
      ['cut from one stone', onepiece({ line: rounded(square, 0.8), high: 4 }), 2.6, 2.6],
    ];
    for (const [name, p, x1, z1] of over) {
      const tris = faces(p);
      let light = 0;
      for (let x = -x1; x <= x1; x += 0.173) for (let z = -z1; z <= z1; z += 0.191) if (!blocked(tris, [x, -4, z], [x + 0.03, 30, z + 0.02])) light++;
      expect(light, name).toBe(0);
    }
  });
});

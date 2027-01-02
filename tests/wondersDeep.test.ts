/** The water that falls upward, the Shapes, and what was always there and is seen when the mind goes (src/render/wonders/; data/wondersDeep.ts). */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FX, WORLD } from '../src/data/tuning';
import { PEACE } from '../src/data/wonders';
import { INK, SHAPES, UP_WATER } from '../src/data/wondersDeep';
import { getRegion, REGIONS } from '../src/data/regions';
import { isStand } from '../src/data/stands';
import { overMist } from '../src/render/overMist';
import { anomalyNear } from '../src/render/shaders/lightKeep';
import { createInkThings, inkGeometry, quiverAt } from '../src/render/wonders/inkThings';
import { HANGS, type Inky, inkAt, inkOf, inkSeen } from '../src/render/wonders/inkLife';
import { after, type Body4, type Bubble4, cell16, cell24, cell5, cell8, duocylinder, seenFrom, sliceOf, turn, turned, type V4 } from '../src/render/wonders/polytopes';
import { angleAt, createShapes4, filmGeometry4, seamGeometry4, smallShapeOf, turnAt } from '../src/render/wonders/shapes4';
import { dripsUp, FROM, groundSprings, leanAt, SQUARE, stoneOf } from '../src/render/wonders/upSprings';
import type { Wonder, WonderFrame } from '../src/render/wonders/wonder';
import { chunkContent } from '../src/world/chunks';
import { inlandWater } from '../src/world/inlandWater';
import type { Prop } from '../src/world/props';
import { surface } from '../src/world/terrain';
import { chunkOf, regionRect, toWorld } from '../src/world/worldMap';

const sat = (c: readonly number[]): number => (Math.max(...c) - Math.min(...c)) / Math.max(...c, 1e-6);
const long = (v: V4): number => Math.hypot(...v);
const frame = (region: string | null, more: Partial<WonderFrame> = {}): WonderFrame => ({ eye: { x: 0, y: 6, z: 0 }, dt: 1 / 60, time: 100, seen: { me: { x: 0, y: 4, z: 0 }, still: 0, peace: 1 }, ahead: 0, dark: 1, rain: 0, storm: 0, gale: 0, mind: 0, region, ...more });
const seenOf = (w: Wonder, name: string): number => w.places(name).length;

describe('the colours of the three', () => {
  it('are of no anomaly\'s hue', () => {
    for (const c of [UP_WATER.tint, INK.cold, ...SHAPES.tints]) expect(sat(c) > FX.minSaturation && anomalyNear(c) > 0, c.join(' ')).toBe(false);
  });

  it('nor is any a film shows between two of its lights', () => { // (shaders/shapes4.ts `soap`)
    for (let k = 0; k < 60; k++) {
      const w = [0, 1, 2].map((i) => (0.5 + 0.5 * Math.cos(Math.PI * 2 * (k / 60 - i / 3))) ** 3);
      const c = [0, 1, 2].map((i) => SHAPES.tints.reduce((sum, t, n) => sum + t[i]! * w[n]!, 0) / (w[0]! + w[1]! + w[2]!)) as [number, number, number];
      expect(sat(c) > FX.minSaturation && anomalyNear(c) > 0, c.join(' ')).toBe(false);
    }
  });
});

describe('the water that falls upward', () => {
  const rect = regionRect(getRegion(UP_WATER.region)!);
  const [x, z] = [rect.x0 + 200, rect.z0 + 200];
  const props = [0, 1, 2].flatMap((i) => [0, 1, 2].flatMap((j) => chunkContent(chunkOf(x) + i, chunkOf(z) + j).props)).filter((p) => p.kind !== 'lamp' && p.kind !== 'house' && p.h > 1);

  it('leaves the crests of the stones, the same ones each time', () => {
    expect(props.length).toBeGreaterThan(5);
    const stones = props.slice(0, 14).map((p, i) => [p, stoneOf(p, UP_WATER.region, 77 + i), stoneOf(p, UP_WATER.region, 77 + i)] as const);
    for (const [p, a, b] of stones) {
      expect(a.springs).toEqual(b.springs);
      expect(a.threads).toEqual(b.threads);
      const foot = surface(p.x, p.z);
      for (const s of [...a.springs, ...a.threads]) {
        expect(s.y, p.kind).toBeGreaterThan(foot + 0.2);
        expect(s.y, p.kind).toBeLessThanOrEqual(a.top.y + 1e-6);
      }
      expect(a.springs.length).toBeLessThanOrEqual(UP_WATER.stone.drops);
      if (a.film) expect(a.threads.length, 'a stone that runs with water has threads on its crest').toBeGreaterThan(0);
    }
    expect(stones.some(([, a]) => a.film), 'some of them run with it').toBe(true);
    expect(stones.every(([, a]) => a.film), 'and not all').toBe(false);
  });

  it('leaves no stone that was sculpted, for the crests of the rock it is to the plan are crests that nobody sees', () => { // (2027-01-02)
    const all: Prop[] = [];
    for (let cx = chunkOf(rect.x0); cx < chunkOf(rect.x1); cx++) for (let cz = chunkOf(rect.z0); cz < chunkOf(rect.z1); cz++) all.push(...chunkContent(cx, cz).props);
    const sculpted = all.filter((p) => isStand(p.form));
    expect(sculpted.length).toBeGreaterThan(20);
    expect(sculpted.filter(dripsUp)).toEqual([]);
    expect(all.filter((p) => p.kind === 'rock' && !isStand(p.form)).every(dripsUp)).toBe(true);
  });

  it('leaves the puddles that are seen, and so the fewer the less the ground there holds', () => { // (2027-01-02: what it holds is asked of the ground that is drawn, as for a boot: tests/puddles.test.ts)
    const pools = (hold: number): number => {
      let n = 0;
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) n += groundSprings(Math.floor(x / SQUARE) + i, Math.floor(z / SQUARE) + j, () => hold).filter((s) => s.from === FROM.pool && inlandWater(s.x, s.z) === null).length;
      return n;
    };
    expect(pools(1)).toBeGreaterThan(pools(0.6));
    expect(pools(0.6)).toBeGreaterThan(0);
    expect(pools(0)).toBe(0);
  });

  it('leaves the ground of its own realm alone', () => {
    const [i, j] = [Math.floor(x / SQUARE), Math.floor(z / SQUARE)];
    const here = groundSprings(i, j, () => 1);
    expect(here.length).toBeGreaterThan(4);
    expect(groundSprings(i, j, () => 1)).toEqual(here);
    for (const s of here) if (s.from !== FROM.sea) expect(s.y).toBeGreaterThanOrEqual(surface(s.x, s.z) - 1e-6);
    const hub = regionRect(getRegion('hub')!);
    expect(groundSprings(Math.floor((hub.x0 + 250) / SQUARE), Math.floor((hub.z0 + 250) / SQUARE), () => 1).filter((s) => s.from !== FROM.sea)).toEqual([]);
  });

  it('has an up of its own from place to place, and never far off ours', () => {
    const leans = Array.from({ length: 300 }, (_, k) => leanAt(x + k * 3.1, z - k * 2.3));
    for (const [a, b] of leans) expect(Math.hypot(a, b)).toBeLessThanOrEqual(UP_WATER.leans * Math.SQRT2);
    expect(Math.max(...leans.map(([a]) => a)) - Math.min(...leans.map(([a]) => a))).toBeGreaterThan(UP_WATER.leans * 0.6);
  });
});

describe('the bodies of four dimensions', () => {
  const ends = (b: Body4): number[] => b.edges.map(([i, j]) => long(b.points[i]!.map((v, k) => v - b.points[j]![k]!) as unknown as V4));
  const meet = (b: Body4): Set<number> => {
    const n = b.points.map(() => 0);
    for (const e of b.edges) for (const k of e) n[k]!++;
    return new Set(n);
  };

  it('are the true ones: as many points, edges and faces as they have, all alike', () => {
    for (const [name, b, points, edges, faces, at] of [['24', cell24(), 24, 96, 96, 8], ['8', cell8(), 16, 32, 24, 4], ['16', cell16(), 8, 24, 32, 6], ['5', cell5(), 5, 10, 10, 4]] as const) {
      expect([b.points.length, b.edges.length, b.faces.length], name).toEqual([points, edges, faces]);
      for (const p of b.points) expect(long(p), name).toBeCloseTo(1, 9);
      const all = ends(b);
      expect(Math.max(...all) - Math.min(...all), name).toBeLessThan(1e-9);
      expect([...meet(b)], name).toEqual([at]);
    }
    const round = duocylinder(24, 0.4);
    expect([round.points.length, round.faces.length]).toEqual([3 * 576, 3 * 576]);
    for (const p of round.points) expect(long(p)).toBeCloseTo(1, 9);
    for (const p of round.points.slice(0, 576)) expect(Math.hypot(p[0], p[1]), 'the sheet its two sides meet in').toBeCloseTo(Math.SQRT1_2, 9);
  });

  it('turn as one, and what is nearer along the fourth way is larger', () => {
    const m = turnAt(1234, [300, 410], 6, 0.3);
    const b = cell24();
    const went = b.points.map((p) => turned(m, p));
    for (const p of went) expect(long(p)).toBeCloseTo(1, 9);
    const [i, j] = b.edges[17]!;
    expect(long(went[i]!.map((v, k) => v - went[j]![k]!) as unknown as V4)).toBeCloseTo(ends(b)[17]!, 9);
    const size = (w: number): number => Math.hypot(...seenFrom([0.5, 0.2, 0.1, w], 1.7));
    expect(size(0.6)).toBeGreaterThan(size(0));
    expect(size(0)).toBeGreaterThan(size(-0.6));
  });

  it('go slowly and only onward, and linger at the figures the eye can hold', () => {
    for (const { turns, lingers } of [...SHAPES.vast, ...SHAPES.bodies]) for (const round of turns) {
      const speeds = Array.from({ length: 400 }, (_, k) => (angleAt(((k + 1) / 400) * round, round, lingers) - angleAt((k / 400) * round, round, lingers)) * (400 / round));
      const mean = (Math.PI * 2) / round;
      expect(Math.min(...speeds)).toBeGreaterThan(0);
      expect(Math.min(...speeds)).toBeLessThan(mean * 0.25);
      expect((Math.max(...speeds) * 180) / Math.PI, 'degrees a second').toBeLessThan(4);
    }
  });

  it('are drawn whole: every film cut small, a ribbon to a seam', () => {
    expect(seamGeometry4(cell24()).instanceCount).toBe(96);
    expect(seamGeometry4(duocylinder(24)).instanceCount, 'a round one has no seam').toBe(0);
    for (const [b, films] of [[cell24(), 96], [cell8(), 24 * 2], [cell5(), 10]] as const) expect(filmGeometry4(b).getAttribute('aP').count).toBe(films * 49 * 3);
    for (const b of [cell24(), cell8(), duocylinder(24)]) for (const name of ['aP', 'aU', 'aV']) {
      const at = filmGeometry4(b).getAttribute(name);
      for (let k = 0; k < at.count; k += 7) expect(Math.hypot(at.getX(k), at.getY(k), at.getZ(k), at.getW(k)), name).toBeGreaterThan(0.1);
    }
  });

  it('a bubble is cut where our space cuts it: what is seen of it lies on it', () => {
    const b: Bubble4 = { at: [0.4, -0.2, 0.3, 0.5], half: [0.8, 1.5, 0.7, 1.9], lies: after(turn(0, 1, 0.5), turn(2, 3, 0.8)) };
    let seen = 0;
    for (let k = 0; k < 24; k++) {
      const m = after(turn(0, 3, k * 0.26), turn(1, 2, k * 0.41));
      const s = sliceOf(b, m);
      if (!s) continue;
      seen++;
      const r = after(m, b.lies);
      const c = turned(m, b.at);
      for (const n of [[1, 0, 0], [0, 0.6, 0.8], [-0.48, 0.6, 0.64]] as const) {
        const y = [0, 1, 2].map((i) => s.at[i]! + s.cols[0]![i]! * n[0] + s.cols[1]![i]! * n[1] + s.cols[2]![i]! * n[2] - c[i]!).concat(-c[3]);
        const on = [0, 1, 2, 3].reduce((sum, a) => sum + ([0, 1, 2, 3].reduce((t, i) => t + r[i]![a]! * y[i]!, 0) / b.half[a]!) ** 2, 0);
        expect(on).toBeCloseTo(1, 6);
      }
    }
    expect(seen).toBeGreaterThan(8);
    expect(sliceOf({ ...b, at: [0, 0, 0, 9] }, turn(0, 1, 0))).toBeNull();
  });
});

describe('the Shapes over the shore', () => {
  it('hang clear of the land, however they swell', () => {
    const region = getRegion(SHAPES.region)!;
    for (const b of SHAPES.bodies) {
      const at = toWorld(region, b.at);
      const most = b.size / Math.sqrt(1 - 1 / b.eye ** 2); // (the farthest a point of one of them is ever seen from its middle)
      let floor = WORLD.seaLevel;
      for (let a = 0; a < 12; a++) floor = Math.max(floor, surface(at.x + Math.sin(a) * most * 0.7, at.z + Math.cos(a) * most * 0.7));
      expect(region.biome.base + b.high - most - floor, b.form).toBeGreaterThan(1.9);
    }
  });

  it('are vast and far out, or small and near, and the small ones hang over a head', () => {
    const rect = regionRect(getRegion(SHAPES.region)!);
    for (const b of SHAPES.vast) expect(Math.hypot(b.at[0] - 256, b.at[1] - 256)).toBeGreaterThan(900);
    const small = [];
    const { cell } = SHAPES.small;
    for (let i = Math.floor(rect.x0 / cell); i * cell < rect.x1; i++) for (let j = Math.floor(rect.z0 / cell); j * cell < rect.z1; j++) small.push(smallShapeOf(i, j));
    const all = small.flatMap((s) => (s ? [s] : []));
    expect(all.length).toBeGreaterThan(30);
    for (const s of all) expect(s.y - s.def.size / Math.sqrt(1 - 1 / s.def.eye ** 2) - surface(s.x, s.z)).toBeGreaterThan(2.3);
    expect(smallShapeOf(Math.floor(all[0]!.x / cell), Math.floor(all[0]!.z / cell))).toEqual(all[0]);
    const highs = all.map((s) => s.y - s.floor);
    expect(Math.max(...highs) - Math.min(...highs), 'no two at one height').toBeGreaterThan(8);
    expect(smallShapeOf(0, 0), 'none in another land').toBeNull();
  });

  it('are nowhere but there', () => {
    const scene = new THREE.Scene();
    const w = createShapes4(scene, { put: () => true });
    w.update(frame('hub'), false);
    expect(seenOf(w, 'shapes') + seenOf(w, 'bubbles')).toBe(0);
    w.update(frame('beyond'), true);
    expect([seenOf(w, 'shapes'), seenOf(w, 'bubbles')]).toEqual([SHAPES.bodies.length, 1]);
    w.update(frame(null), false);
    expect(seenOf(w, 'shapes')).toBe(0);
    expect(scene.children.some((m) => m.visible)).toBe(false);
    expect(overMist.children.some((m) => m.visible)).toBe(false);
  });
});

describe('what was always there', () => {
  const hub = regionRect(getRegion('hub')!);
  const squares = (region: string, great = false): Inky[] => {
    const r = regionRect(getRegion(region)!);
    const cell = great ? INK.great.cell : INK.cell;
    const out: Inky[] = [];
    for (let i = Math.floor(r.x0 / cell); i < r.x1 / cell; i += 2) for (let j = Math.floor(r.z0 / cell); j < r.z1 / cell; j += 2) out.push(...inkOf(i, j, great));
    return out;
  };

  it('is of the waking earth: not of the dream, nor of the dark outside', () => {
    for (const r of REGIONS) expect(squares(r.id).length > 0, r.id).toBe(INK.regions.includes(r.id));
    for (const id of ['dreamlands', 'beyond', 'yuggoth', 'spheres', 'pale_lattice', 'black_wood']) expect(INK.regions).not.toContain(id);
  });

  it('is always in the same place at the same hour, and goes without a jump', () => {
    const [it0] = squares('hub');
    const a = inkAt(it0!, 500, { x: 0, y: 0, z: 0 });
    expect(inkAt({ ...it0! }, 500, { x: 0, y: 0, z: 0 })).toEqual(a);
    for (const ink of squares('hub').slice(0, 20)) {
      let was = inkAt(ink, 0, { x: 0, y: 0, z: 0 });
      for (let t = 1 / 60; t < 20; t += 1 / 60) {
        const now = inkAt(ink, t, { x: 0, y: 0, z: 0 });
        expect(Math.hypot(now.x - was.x, now.y - was.y, now.z - was.z) * 60, 'm/s').toBeLessThan(4);
        was = now;
      }
    }
  });

  it('hangs over a head, or is not seen near', () => {
    for (const region of ['hub', 'dunwich', 'mountains']) for (const ink of [...squares(region), ...squares(region, true)]) for (const t of [0, 7.3, 31, 200]) {
      const at = inkAt(ink, t, { x: 0, y: 0, z: 0 });
      const foot = at.y - ink.size * HANGS - surface(at.x, at.z);
      if (ink.low) for (const d of [0, 6, INK.low.from]) expect(inkSeen(ink, 1, d)).toBe(0);
      else expect(foot, region).toBeGreaterThan(2);
      expect(inkSeen(ink, 1, INK.near)).toBe(0);
    }
  });

  it('comes one after another as the mind goes, and a whole mind sees none', () => {
    const all = [...squares('arkham'), ...squares('arkham', true)];
    const many = (mind: number): number => all.filter((i) => inkSeen(i, mind, 40) > 0.1).length;
    expect([many(0), many(INK.mind[0])]).toEqual([0, 0]);
    expect(many(0.5)).toBeGreaterThan(0);
    expect(many(0.75)).toBeGreaterThan(many(0.5) * 1.5);
    expect(many(1)).toBeGreaterThan(many(0.75) * 1.2);
  });

  it('comes into sight slowly, and a fight clears the air of it', () => {
    const w = createInkThings();
    const me = { x: hub.x0 + 256, y: 4, z: hub.z0 + 256 };
    const at = (time: number, mind: number, peace: number): number => {
      w.update(frame('hub', { time, mind, dt: 0.1, eye: { ...me, y: 6 }, seen: { me, still: 0, peace } }), true);
      return seenOf(w, 'ink');
    };
    expect(at(0, 1, 1)).toBe(0);
    let t = 0;
    for (; t < INK.wakes + 1; t += 0.1) at(t, 1, 1);
    expect(at(t, 1, 1)).toBeGreaterThan(20);
    for (let p = 1; p > 0; p -= 0.1 / PEACE.off) at((t += 0.1), 1, Math.max(0, p));
    expect(at((t += 0.1), 1, 0)).toBe(0);
    w.update(frame('dreamlands', { time: t, mind: 1 }), false);
    expect(overMist.children.some((m) => m.visible)).toBe(false);
  });

  it('quivers all at once, in bouts', () => {
    const all = Array.from({ length: 200 }, (_, k) => quiverAt((k / 200) * INK.quiver.every));
    expect(Math.max(...all)).toBeCloseTo(1, 1);
    expect(all.filter((v) => v < 0.2).length).toBeGreaterThan(80);
    expect(inkGeometry().getIndex()!.count / 3).toBeGreaterThan(400);
    expect(new THREE.Vector3(...INK.cold).length()).toBeGreaterThan(1);
  });
});

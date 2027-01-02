import { battlement, battlements, buttress, flyer, turret } from '../../src/render/chambers/kit/battle';
import { portcullis } from '../../src/render/chambers/kit/leaves';
import { Parts, type V2, type V3 } from '../../src/render/chambers/kit/mesh';
import { opening } from '../../src/render/chambers/kit/openings';
import { moulding } from '../../src/render/chambers/kit/profile';
import { chimney, cover, dormer, hipped, pitched, roofLine, spire } from '../../src/render/chambers/kit/roofs';
import { brokenWall, fallenVoussoirs, heap, settled } from '../../src/render/chambers/kit/ruin';
import { weather } from '../../src/render/chambers/kit/shade';
import { runTrack, sweep } from '../../src/render/chambers/kit/sweep';
import { wall } from '../../src/render/chambers/kit/wall';
import { loop, sash, windowIn } from '../../src/render/chambers/kit/windows';
import { figure, SCENES, slab } from './scenes';

const MOON: V3 = [-0.55, 0.62, 0.56];

/** A castle's gate: two round towers with their battlements thrown out on corbels, the passage between them under its portcullis, a curtain wall to either side. */
SCENES.gateway = () => {
  const parts = new Parts();
  const r = 4;
  const gate = opening({ head: { kind: 'pointed', wide: 3.4, high: 5 }, thick: 3, orders: 3, arris: 'chamfer', hood: 'hood', voussoir: 0.5, course: 0.5, seed: 3 });
  const mid = new Parts();
  mid.add(gate.parts);
  const slits = [-1.5, 1.5].map((x) => ({ x, w: loop({ sill: 8.2, thick: 1, cross: true }) }));
  for (const { x, w } of slits) mid.add(w.parts, { at: [x, 0, 0] });
  wall(mid, { x0: -3.2, x1: 3.2, y0: -0.3, y1: 12, holes: [gate.front, ...slits.map(({ x, w }) => w.front.map(([p, q]): V2 => [p + x, q]))] });
  mid.add(battlement({ long: 6.4, out: 0.5, seed: 4 }), { at: [0, 12, 0] });
  parts.add(mid, { at: [0, 0, -1.2] });
  parts.add(portcullis({ wide: 3.5, high: 5.2, seed: 2 }), { at: [0, 2.3, -2.3] });
  for (const s of [-1, 1]) {
    parts.add(turret({ r, high: 13.4, sides: 28, batter: 0.7, strings: [6.8], loops: [{ at: -s * 30, y: 3, cross: true }, { at: 0, y: 9 }, { at: s * 50, y: 3.6 }, { at: s * 70, y: 9.4 }], seed: 6 + s, head: s > 0 ? 'both' : 'battlements' }), { at: [s * 6.2, 0, -1.6] });
    const side = new Parts();
    wall(side, { x0: -7, x1: 7, y0: -0.3, y1: 8 });
    side.add(battlement({ long: 14, seed: 9 + s }), { at: [0, 8, 0] });
    parts.add(side, { at: [s * 15.6, 0, -3] });
  }
  parts.add(slab('floor', [0, -0.3, 8], [50, 0.3, 40]));
  parts.add(slab('wall', [0, 0, -4.4], [3.6, 6, 0.3]));
  parts.add(figure(), { at: [0.9, 0, 2.2] });
  weather(parts, { reach: 1.4, rise: 1.4 });
  return { parts, sky: true, moon: MOON, views: { front: { eye: [-3.5, 1.7, 21], to: [1, 8, -2], fov: 64 }, near: { eye: [-1.2, 1.6, 7.4], to: [1.6, 5.5, -2], fov: 74 }, head: { eye: [1, 1.7, 8], to: [5.4, 13.4, 0], fov: 50 }, wallwalk: { eye: [-17, 9.7, -1.7], to: [-5, 11.4, -2.2], fov: 62, lamp: null } } };
};

/** The flank of an abbey church: bays with windows, buttresses, flyers over the aisle's lean-to roof, a tower's corner with its spire behind. */
SCENES.flank = () => {
  const parts = new Parts();
  const bay = 5.2;
  const n = 3;
  for (let i = 0; i < n; i++) {
    const x = (i - 1) * bay;
    const low = new Parts();
    const w = windowIn({ head: { kind: 'pointed', wide: 1.9, high: 3.4, sill: 1.5 }, thick: 1, tracery: 'pair', hood: 'hood', seed: i, glass: 'lattice' });
    low.add(w.parts);
    wall(low, { x0: -bay / 2, x1: bay / 2, y1: 6, holes: [w.front] });
    parts.add(low, { at: [x, 0, 5] });
    const high = new Parts();
    const c = windowIn({ head: { kind: 'pointed', wide: 2.2, high: 4, sill: 9.6 }, thick: 1, tracery: 'oculus', hood: 'hood', seed: i + 9, glass: 'lattice' });
    high.add(c.parts);
    wall(high, { x0: -bay / 2, x1: bay / 2, y0: 7, y1: 15, holes: [c.front] });
    parts.add(high, { at: [x, 0, 0] });
  }
  const long = n * bay;
  for (const [z, y] of [[5, 5.75], [0, 14.7]] as const) sweep(parts, moulding('corniceRich', 0.36), runTrack([[-long / 2, z], [-2.6, z], [2.6, z], [long / 2, z]], y), { slot: 'trim', stones: 0.9 });
  sweep(parts, moulding('plinthDouble'), runTrack([[-long / 2, 5], [-2.6, 5], [2.6, 5], [long / 2, 5]], 0), { slot: 'trim', stones: 0.9 });
  const lean = new Parts();
  cover(lean, [-long / 2, 6, 5.35], [long / 2, 6, 5.35], [long / 2, 9, 0], [-long / 2, 9, 0], { kind: 'stoneslate', seed: 3 });
  parts.add(lean);
  for (let i = 0; i <= n; i++) {
    const x = (i - n / 2) * bay;
    parts.add(buttress({ high: 10.4, wide: 0.95, deep: 1.9, stages: 3, cap: 'pinnacle', seed: i + 1 }), { at: [x, 0, 5] });
    parts.add(flyer({ reach: 5.3, rise: 3.2, high: 12.6, thick: 0.6, seed: i }), { at: [x, 0, 0] });
  }
  parts.add(pitched({ profile: roofLine.gable(9, 6.5), long, kind: 'slate', eaves: 0.4, seed: 5, sag: 0.16, fallen: [{ side: 1, z: 3, v: 4.4, r: 1.1 }] }), { at: [0, 15, -4.5], yaw: Math.PI / 2 });
  const tower = new Parts();
  for (let i = 0; i < 4; i++) {
    const own = new Parts();
    const w = windowIn({ head: { kind: 'pointed', wide: 1.8, high: 4, sill: 17 }, thick: 0.9, tracery: 'pair', hood: 'hood', seed: i });
    own.add(w.parts);
    wall(own, { x0: -3.2, x1: 3.2, y0: 0, y1: 23, holes: [w.front] });
    own.add(buttress({ high: 21, wide: 0.9, deep: 1, stages: 4, seed: i }), { at: [-2.75, 0, 0] });
    own.add(buttress({ high: 21, wide: 0.9, deep: 1, stages: 4, seed: i + 5 }), { at: [2.75, 0, 0] });
    tower.add(own, { at: [Math.sin((i * Math.PI) / 2) * 3.2, 0, Math.cos((i * Math.PI) / 2) * 3.2], yaw: (i * Math.PI) / 2 });
  }
  tower.add(battlements([[-3.2, 3.2], [3.2, 3.2], [3.2, -3.2], [-3.2, -3.2]], { closed: true, out: 0.3, drop: 0.6, loops: false, merlon: 0.6, high: 0.8, thick: 0.4, seed: 3 }), { at: [0, 23, 0] });
  tower.add(spire({ r: 2.9, high: 15, sides: 8, kind: 'lead', seed: 2, lean: [0.35, 0.1] }), { at: [0, 23.2, 0] });
  parts.add(tower, { at: [long / 2 + 3.2, 0, -3.4] });
  parts.add(slab('rock', [0, -0.3, 10], [50, 0.3, 50]));
  parts.add(figure(), { at: [0.5, 0, 9] });
  weather(parts, { reach: 1.4 });
  return { parts, sky: true, moon: MOON, views: { far: { eye: [-9, 1.7, 23], to: [3, 11, 0], fov: 70 }, near: { eye: [-6.6, 1.7, 9.6], to: [-1, 7, 2], fov: 76 }, up: { eye: [1.4, 1.7, 8.4], to: [3.4, 11, 0], fov: 70 } } };
};

/** An old house of Arkham from the street: gambrel roof with a dormer, a saltbox behind, clapboards, sunk ridge, a stack. */
SCENES.oldhouse = () => {
  const parts = new Parts();
  const [w, l, h] = [6.6, 9, 4.9];
  const g = roofLine.gambrel(w, 3.9);
  const front = new Parts();
  const wins = [[-1.9, 0.9], [1.9, 0.9], [-1.9, 3.2], [0, 3.2], [1.9, 3.2]].map(([x, sill], i) => ({ x, o: sash({ wide: 0.95, high: 1.45, sill, thick: 0.2, seed: i, broken: 0.2 }) }));
  for (const { x, o } of wins) front.add(o.parts, { at: [x, 0, 0] });
  const holes = wins.map(({ x, o }) => o.front.map(([p, q]): V2 => [p + x, q]));
  cover(front, [-w / 2, 0.4, 0.02], [w / 2, 0.4, 0.02], [w / 2, h, 0.02], [-w / 2, h, 0.02], { kind: 'clapboard', holes: holes.map((q) => q.map(([x, y]): V2 => [x + w / 2, y - 0.4])), seed: 2, slipped: 0.03 });
  front.add(slab('trim', [0, 0, -0.1], [w + 0.1, 0.4, 0.3]));
  const gab = new Parts();
  cover(gab, [g[0][0], h, 0.02], [g[4][0], h, 0.02], [g[3][0], h + g[3][1], 0.02], [g[1][0], h + g[1][1], 0.02], { kind: 'clapboard', seed: 4 });
  cover(gab, [g[1][0], h + g[1][1], 0.02], [g[3][0], h + g[3][1], 0.02], [0, h + 3.9, 0.02], [0, h + 3.9, 0.02], { kind: 'clapboard', seed: 5 });
  front.add(gab);
  parts.add(front, { at: [0, 0, l / 2] });
  const side = new Parts();
  const sw = [-2.8, 0, 2.8].map((x, i) => ({ x, o: sash({ wide: 0.95, high: 1.45, sill: 0.9, thick: 0.2, seed: i + 8 }) }));
  for (const { x, o } of sw) side.add(o.parts, { at: [x, 0, 0] });
  cover(side, [-l / 2, 0.4, 0.02], [l / 2, 0.4, 0.02], [l / 2, h, 0.02], [-l / 2, h, 0.02], { kind: 'clapboard', holes: sw.map(({ x, o }) => o.front.map(([p, q]): V2 => [p + x + l / 2, q - 0.4])), seed: 7 });
  side.add(slab('trim', [0, 0, -0.1], [l + 0.1, 0.4, 0.3]));
  parts.add(side, { at: [w / 2, 0, 0], yaw: Math.PI / 2 });
  for (const [x, z] of [[-w / 2, l / 2], [w / 2, l / 2], [w / 2, -l / 2]]) parts.add(slab('board', [x, 0.35, z], [0.2, h - 0.3, 0.2]));
  parts.add(pitched({ profile: g, long: l, kind: 'shingle', sag: 0.28, seed: 3, eaves: 0.25 }), { at: [0, h, 0] });
  const pitch = (3.9 * 0.64) / (w * 0.19);
  parts.add(dormer({ wide: 1.35, high: 1.3, pitch, seed: 4 }), { at: [w / 2 - 0.28, h + 0.5, 0.8], yaw: Math.PI / 2 });
  parts.add(dormer({ wide: 1.35, high: 1.3, pitch, seed: 6 }), { at: [w / 2 - 0.28, h + 0.5, -2.2], yaw: Math.PI / 2 });
  parts.add(chimney({ wide: 1.3, deep: 0.9, high: 2.6, seed: 2, lean: 0.07 }), { at: [0, h + 3, -1] });
  parts.add(hipped({ wide: 3, long: 3, rise: 1.5, kind: 'slate', seed: 4, finial: true }), { at: [-7, 2.6, 2] });
  parts.add(slab('wall', [-7, 0, 2], [3, 2.6, 3]));
  parts.add(slab('rock', [0, -0.3, 4], [40, 0.3, 40]));
  parts.add(figure(), { at: [2.6, 0, 7] });
  weather(parts, { reach: 0.9 });
  return { parts, sky: true, moon: [0.35, 0.6, 0.72], views: { street: { eye: [7.5, 1.7, 12.5], to: [0.4, 4.6, 0], fov: 62 }, near: { eye: [4.6, 1.7, 7.4], to: [1.4, 4.6, 2], fov: 76 }, roof: { eye: [8.5, 7.5, 5], to: [1.5, 7.2, -0.6], fov: 52, lamp: null } } };
};

/** What is left of a hall: a torn wall with its rubble, a window that has sunk, its arch on the ground, a heap. */
SCENES.ruin = () => {
  const parts = new Parts();
  const w = opening({ head: { kind: 'pointed', wide: 2, high: 4.4, sill: 0 }, thick: 1.1, orders: 2, hood: 'hood', seed: 2 });
  const north = new Parts();
  north.add(w.parts, { at: [-2.4, 0, 0] });
  north.add(brokenWall({ wide: 13, high: 7.2, thick: 1.1, right: 0.9, left: 4.6, bites: [{ x: 2.2, r: 2.2, y: 3.1 }], holes: [w.front.map(([x, y]): V2 => [x - 2.4, y])], seed: 5 }));
  parts.add(settled(north, { dips: [{ x: 1.6, r: 2.6, by: 0.32 }], lean: -0.25, high: 7 }));
  parts.add(heap({ wide: 5.4, deep: 3.2, high: 1.15, seed: 3 }), { at: [3.4, 0, 0] });
  const east = brokenWall({ wide: 7, high: 5.6, thick: 1, left: 5.6, right: 0.7, seed: 8 });
  parts.add(east, { at: [-6.5, 0, 3.4], yaw: Math.PI / 2 });
  parts.add(fallenVoussoirs({ r: 1.3, seed: 4 }), { at: [-0.6, 0, 3.4], yaw: 0.5 });
  parts.add(heap({ wide: 3, deep: 3, high: 0.6, against: false, seed: 9, size: 0.34 }), { at: [1.8, 0, 5.4] });
  parts.add(slab('floor', [0, -0.3, 4], [16, 0.3, 12]));
  parts.add(figure(), { at: [-1.2, 0, 1.6] });
  weather(parts, { reach: 1.2 });
  return { parts, sky: true, moon: MOON, views: { far: { eye: [5.6, 1.8, 10.5], to: [-0.8, 2.8, 0], fov: 66 }, near: { eye: [3.4, 1.6, 5.2], to: [1.5, 2.2, 0], fov: 74 }, end: { eye: [8.4, 1.6, 3.8], to: [5.6, 1.2, 0], fov: 66 } } };
};

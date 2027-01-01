import { plankDoor } from '../../src/render/chambers/kit/leaves';
import { Parts, type V2, type V3 } from '../../src/render/chambers/kit/mesh';
import { moulding } from '../../src/render/chambers/kit/profile';
import { rail } from '../../src/render/chambers/kit/rails';
import { weather } from '../../src/render/chambers/kit/shade';
import { block } from '../../src/render/chambers/kit/stone';
import { runTrack, sweep } from '../../src/render/chambers/kit/sweep';
import { boards, ceiling, fallenPlaster, frameWall, mineway, post, wainscot } from '../../src/render/chambers/kit/timber';
import { gableHead, garret, timberRoof, type TrussKind } from '../../src/render/chambers/kit/trusses';
import { wall } from '../../src/render/chambers/kit/wall';
import { sash, windowIn } from '../../src/render/chambers/kit/windows';
import { figure, SCENES, slab, type KitScene } from './scenes';
import { sideWall } from './scenesVaults';

/** The keeping room of a house of 1690: summer beam, joists, flared posts, a framed wall, one of panels, one whose plaster is down. */
SCENES.keeping = () => {
  const parts = new Parts();
  const [w, l, h] = [5.4, 5, 2.35];
  parts.add(boards({ wide: w + 0.2, long: l + 0.2, seed: 2, under: false }));
  parts.add(ceiling({ wide: w, long: l, y: h, seed: 3, worn: 0.8, gone: (x, z) => Math.hypot(x - 1.5, z + 1.2) < 0.55 }));
  const t = 0.3;
  const win = sash({ wide: 0.85, high: 1.3, sill: 0.8, thick: t, seed: 4, broken: 0.3 });
  const north = new Parts();
  north.add(win.parts, { at: [-1.2, 0, 0] });
  north.add(win.parts, { at: [1.3, 0, 0] });
  north.add(frameWall({ wide: w, high: h, holes: [win.front.map(([x, y]): V2 => [x - 1.2, y]), win.front.map(([x, y]): V2 => [x + 1.3, y])], rails: [0.72], seed: 3, post: 1.35 }));
  parts.add(north, { at: [0, 0, -l / 2] });
  const east = wainscot({ wide: l, high: h, seed: 2, panel: 0.8, cap: null });
  wall(east, { x0: -l / 2, x1: l / 2, y1: h, slot: 'plaster' });
  parts.add(east, { at: [w / 2, 0, 0], yaw: -Math.PI / 2 });
  sweep(parts, moulding('corniceRich', 0.2), runTrack([[w / 2 - 0.028, -l / 2], [w / 2 - 0.028, l / 2]], h - 0.2, false, 1), { slot: 'board' });
  parts.add(fallenPlaster({ wide: l, high: h, spots: [{ x: -0.9, y: 1.2, r: 0.55 }, { x: 1.2, y: 1.7, r: 0.35 }, { x: 0.6, y: 0.3, r: 0.3 }], seed: 5 }), { at: [-w / 2, 0, 0], yaw: Math.PI / 2 });
  for (const sx of [-1, 1]) parts.add(post({ high: h, w: 0.2, flare: 0.1, seed: 4 + sx }), { at: [(sx * w) / 2 - sx * 0.1, 0, -l / 2 + 0.1] });
  const south = new Parts();
  wall(south, { x0: -w / 2, x1: w / 2, y1: h, slot: 'plaster' });
  parts.add(south, { at: [0, 0, l / 2], yaw: Math.PI });
  parts.add(figure(), { at: [0.3, 0, -1.1] });
  weather(parts, { damp: 0.2 });
  return { parts, skin: 'house', moon: [-0.4, 0.5, -0.75], views: { in: { eye: [0.4, 1.62, 2.2], to: [-0.2, 1.3, -2.4], fov: 74 }, left: { eye: [1.6, 1.62, 1.6], to: [-2.7, 1.1, -0.9], fov: 70 }, right: { eye: [-1.6, 1.62, 1.6], to: [2.6, 1.3, -0.6], fov: 70 }, up: { eye: [-1, 1.5, 1.7], to: [0.9, 2.6, -1.2], fov: 74 } } };
};

SCENES.garret = () => {
  const parts = new Parts();
  const [w, l] = [6.4, 8];
  parts.add(garret({ wide: w, long: l, y: 0.5, rise: 3.3, lathed: true, holes: [{ x: 1.5, z: -1.4, r: 0.7 }], seed: 3 }));
  parts.add(boards({ wide: w + 0.2, long: l + 0.2, seed: 4, under: false }));
  for (const s of [-1, 1]) parts.add(slab('board', [s * (w / 2 + 0.01), 0, 0], [0.04, 0.56, l]));
  const g = gableHead(w, 0.5, 3.3);
  const win = sash({ wide: 0.75, high: 1.1, sill: 0.9, thick: 0.25, seed: 3, broken: 0.5 });
  sideWall(parts, 'n', w, l, g.y1, [...g.kinks], [win.front], win.parts);
  sideWall(parts, 's', w, l, g.y1, [...g.kinks]);
  // a chimney's mass going up through it
  block(parts, [0.2, 0, 1.4], [1.3, 2.4, 1.1], { slot: 'brick', bevel: 0.01 });
  const c: V3[] = [];
  for (let i = 0; i < 8; i++) c.push([0.2 + (i & 1 ? 1 : -1) * (i & 2 ? 0.42 : 0.65), i & 2 ? 3.8 : 2.4, 1.4 + (i & 4 ? 1 : -1) * (i & 2 ? 0.4 : 0.55)]);
  parts.add((() => { const p = new Parts(); p.sheet('brick'); for (const [a, b, d, e] of [[0, 1, 3, 2], [5, 4, 6, 7], [4, 0, 2, 6], [1, 5, 7, 3]]) { const m: V3 = [(c[a][0] + c[b][0]) / 2 - 0.2, 0.3, (c[a][2] + c[b][2]) / 2 - 1.4]; const k = Math.hypot(...m); p.sheet('brick').face([c[a], c[b], c[d], c[e]], [m[0] / k, m[1] / k, m[2] / k]); } return p; })());
  parts.add(figure(), { at: [-0.9, 0, -0.8] });
  weather(parts, { damp: 0.15, dust: 0.4 });
  return { parts, skin: 'house', moon: [0.5, 0.75, -0.35], views: { along: { eye: [-0.6, 1.62, 3.4], to: [-0.1, 1.5, -3], fov: 74 }, hole: { eye: [-1.2, 1.5, 0.2], to: [1.7, 2, -1.6], fov: 72 }, back: { eye: [-0.9, 1.6, -3], to: [0.2, 1.7, 2], fov: 74 } } };
};

SCENES.greathall = () => {
  const parts = new Parts();
  const [w, l, h] = [9.5, 16, 6];
  parts.add(timberRoof({ wide: w, long: l, y: h, rise: 5.6, kind: 'hammer', every: 4, seed: 3, holes: [{ x: 2.4, z: 2.2, r: 1 }] }));
  const g = gableHead(w, h, 5.6);
  const win = windowIn({ head: { kind: 'fourcentred', wide: 3.6, high: 4.6, sill: 3 }, thick: 1.2, tracery: 'upright', lights: 4, orders: 2, arris: 'hollow', hood: 'hood', seed: 3, glass: 'lattice', broken: 0.3 });
  sideWall(parts, 'n', w, l, g.y1, [...g.kinks], [win.front], win.parts);
  sideWall(parts, 's', w, l, g.y1, [...g.kinks]);
  for (const s of ['w', 'e'] as const) {
    const own = new Parts();
    const side = [-6, -2, 2, 6].map((x, i) => ({ x, o: windowIn({ head: { kind: 'pointed', wide: 1.2, high: 2.2, sill: 2.8 }, thick: 1.1, tracery: 'pair', seed: i, glass: 'lattice' }) }));
    for (const { x, o } of side) own.add(o.parts, { at: [x, 0, 0] });
    own.add(wainscot({ wide: l, high: 2, panel: 0.7, rows: [0.5, 0.5], raised: false, seed: 4 }));
    sideWall(parts, s, w, l, h, [], side.map(({ x, o }) => o.front.map(([a, b]): V2 => [a + x, b])), own);
  }
  parts.add(slab('floor', [0, -0.3, 0], [w, 0.3, l]));
  parts.add(rail({ kind: 'timber', line: [[-3, 0, -5], [3, 0, -5]], seed: 2 }));
  parts.add(figure(), { at: [1, 0, 0.6] });
  weather(parts);
  return { parts, moon: [0.45, 0.62, 0.5], fires: [{ x: -2, y: 0.8, z: -2, kind: 'fire' }], views: { along: { eye: [-0.8, 1.7, 7], to: [0, 4.6, -5], fov: 76 }, up: { eye: [0.6, 1.6, 4.6], to: [-0.4, 9, -3], fov: 80 } } };
};

const barn = (kind: TrussKind) => (): KitScene => {
  const parts = new Parts();
  const [w, l, h] = [7, 9, 3.2];
  parts.add(timberRoof({ wide: w, long: l, y: h, rise: 3.6, kind, every: 3, seed: 5, skin: kind === 'king' ? 'battens' : 'boards' }));
  const g = gableHead(w, h, 3.6);
  for (const s of ['n', 's'] as const) sideWall(parts, s, w, l, g.y1, [...g.kinks]);
  for (const s of ['w', 'e'] as const) sideWall(parts, s, w, l, h);
  parts.add(slab('floor', [0, -0.3, 0], [w, 0.3, l]));
  parts.add(figure(), { at: [1, 0, -1] });
  weather(parts);
  return { parts, skin: 'cellar', views: { along: { eye: [-0.6, 1.7, 4.1], to: [0.2, 3.6, -2], fov: 78 } } };
};
SCENES.kingpost = barn('king');
SCENES.queenpost = barn('queen');

SCENES.mine = () => {
  const parts = new Parts();
  parts.add(mineway({ wide: 2, high: 2.1, length: 7.5, seed: 4 }), { at: [0, 0, 1.5] });
  parts.add(slab('rock', [0, -0.3, -2], [3, 0.3, 10]));
  parts.add(slab('rock', [0, 2.3, -2], [3, 0.3, 10]));
  for (const s of [-1, 1]) parts.add(slab('rock', [s * 1.5, 0, -2], [0.3, 2.4, 10]));
  parts.add(slab('rock', [0, 0, -7], [3, 2.4, 0.3]));
  parts.add(plankDoor({ head: { kind: 'flat', wide: 1, high: 1.9 }, seed: 3, worn: 0.9 }), { at: [-0.5, 0, -6.6] });
  parts.add(figure(), { at: [0.4, 0, -3.4] });
  weather(parts, { damp: 0.5, rise: 1.2 });
  return { parts, views: { along: { eye: [0, 1.6, 2.4], to: [0, 1.3, -4], fov: 72 }, near: { eye: [-0.3, 1.5, 0.4], to: [0.9, 1.6, -1.4], fov: 74 } } };
};

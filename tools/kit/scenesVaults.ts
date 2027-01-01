import { arcade, blindArcade } from '../../src/render/chambers/kit/arcade';
import { Parts, type V2, type V3 } from '../../src/render/chambers/kit/mesh';
import { opening } from '../../src/render/chambers/kit/openings';
import { fallenDrums, pier, type PierForm } from '../../src/render/chambers/kit/piers';
import { moulding } from '../../src/render/chambers/kit/profile';
import { weather } from '../../src/render/chambers/kit/shade';
import { runTrack, sweep } from '../../src/render/chambers/kit/sweep';
import { area, barrel, barrelHead, circle, corbel, corbelled, dome, fallenVault, slabRoof, squinch, vault, vaultHead, type VaultOptions } from '../../src/render/chambers/kit/vaults';
import { wall } from '../../src/render/chambers/kit/wall';
import { windowIn } from '../../src/render/chambers/kit/windows';
import { figure, SCENES, slab } from './scenes';

/** A wall of a room drawn flat and laid along one of its sides: `side` n, s (across x) or w, e (along z). */
export const sideWall = (out: Parts, side: 'n' | 's' | 'w' | 'e', wide: number, long: number, y1: number | ((u: number) => number), kinks: readonly number[] = [], holes: readonly (readonly V2[])[] = [], more?: Parts, near?: { x: number; y: number }[]): void => {
  const own = new Parts();
  const half = (side === 'n' || side === 's' ? wide : long) / 2;
  const flip = side === 's' || side === 'w';
  void flip;
  wall(own, { x0: -half, x1: half, y1, kinks, holes, near });
  if (more) own.add(more);
  out.add(own, { n: { at: [0, 0, -long / 2] as V3, yaw: 0 }, s: { at: [0, 0, long / 2] as V3, yaw: Math.PI }, w: { at: [-wide / 2, 0, 0] as V3, yaw: Math.PI / 2 }, e: { at: [wide / 2, 0, 0] as V3, yaw: -Math.PI / 2 } }[side]);
};

SCENES.nave = () => {
  const parts = new Parts();
  const [w, bay, bays, high] = [8, 5.2, 3, 9.5];
  const long = bay * bays;
  const v: VaultOptions = { wide: w, long, y: high, rise: 5, bays: [1, bays], pointed: true, ridge: true, seed: 4, holes: [{ x: 1.4, z: -3.5, r: 1.9 }] };
  parts.add(vault(v));
  const head = vaultHead(v, 'z');
  for (const s of [-1, 1]) {
    const one = new Parts();
    const t = 1.5;
    const sill = 8.9;
    const windows = [...Array(bays).keys()].map((i) => ({ x: -long / 2 + bay * (i + 0.5), w: windowIn({ head: { kind: 'equilateral', wide: 2, high: 3.4, sill }, thick: t, tracery: 'pair', orders: 1, arris: 'chamfer', glass: i === 1 ? 'none' : 'lattice', broken: 0.4, seed: 5 + i }) }));
    one.add(arcade({ bays, bay, spring: 3.6, top: sill - 0.6, thick: t, orders: 2, arris: 'gothic', hood: 'hood', string: 'stringGothic', pier: { form: s < 0 ? 'cluster' : 'round', r: 0.75 }, seed: 3 + s }));
    const upper = { x0: -long / 2, x1: long / 2, y0: sill - 0.6 };
    wall(one, { ...upper, y1: head.y1, kinks: head.kinks, holes: windows.map(({ x, w: o }) => o.front.map(([a, b]): V2 => [a + x, b])) });
    for (const { x, w: o } of windows) one.add(o.parts, { at: [x, 0, 0] });
    // the responds of the vault: a triple shaft from the pier's capital
    for (let i = 0; i <= bays; i++) {
      one.add(pier({ form: 'cluster', shafts: 3, r: 0.3, high: high - 3.9, part: 'half', base: null, seed: 30 + i }), { at: [-long / 2 + bay * i, 3.9, 0.02] });
      corbel(one, [-long / 2 + bay * i, 3.95, 0], { wide: 0.7, out: 0.42, high: 0.8, seed: i });
    }
    parts.add(one, { at: [(s * w) / 2, 0, 0], yaw: (-s * Math.PI) / 2 });
    // the aisle beyond
    const aisle = 3.6;
    parts.add(vault({ wide: aisle, long, y: 3.9, rise: 2.5, bays: [1, bays], seed: 8 + s, rib: 'chamfer' }), { at: [s * (w / 2 + t + aisle / 2), 0, 0] });
    const a = new Parts();
    wall(a, { x0: -long / 2, x1: long / 2, y1: 7 });
    parts.add(a, { at: [s * (w / 2 + t + aisle), 0, 0], yaw: (-s * Math.PI) / 2 });
  }
  const e = vaultHead(v, 'x');
  const east = windowIn({ head: { kind: 'equilateral', wide: 4.6, high: 9, sill: 3.4 }, thick: 1.4, tracery: 'oculus', lights: 2, orders: 2, arris: 'gothic', hood: 'hood', seed: 2 });
  sideWall(parts, 'n', w, long, e.y1, e.kinks, [east.front], east.parts);
  const we = windowIn({ head: { kind: 'equilateral', wide: 3, high: 5, sill: 6 }, thick: 1.4, tracery: 'pair', seed: 2 });
  sideWall(parts, 's', w, long, e.y1, e.kinks, [we.front], we.parts);
  parts.add(slab('floor', [0, -0.3, 0], [20, 0.3, long]));
  parts.add(fallenVault({ r: 1.9, seed: 4 }), { at: [1.4, 0, -3.5] });
  parts.add(figure(), { at: [-1.2, 0, 1.2] });
  weather(parts, { flames: [{ at: [-3.4, 2.1, 2.6] }] });
  return {
    parts, moon: [0.3, 0.72, -0.62], gloom: 0.6, fires: [{ x: -3.1, y: 2.1, z: 2.6, kind: 'torch' }],
    views: { along: { eye: [0.6, 1.7, 7], to: [0, 4.6, -4], fov: 72 }, up: { eye: [0.3, 1.6, 4.6], to: [0.2, 11, -2.5], fov: 78 }, pier: { eye: [-1, 1.65, -0.4], to: [-4, 2.6, -2.6], fov: 66 }, across: { eye: [3.2, 1.65, 3.4], to: [-4, 4.2, -2.4], fov: 74 }, form: { eye: [0.6, 1.7, 7.4], to: [0, 5.4, -4], fov: 80 } },
  };
};

SCENES.undercroft = () => {
  const parts = new Parts();
  const [nx, nz, b] = [3, 4, 3.8];
  const v: VaultOptions = { wide: nx * b, long: nz * b, y: 2.1, rise: 1.9, bays: [nx, nz], rib: 'chamfer', seed: 6, boss: false };
  parts.add(vault(v));
  for (let i = 1; i < nx; i++) for (let j = 1; j < nz; j++) parts.add(pier({ form: (i + j) % 2 ? 'octagon' : 'round', r: 0.3, high: 2.1, seed: i * 9 + j }), { at: [-v.wide / 2 + i * b, 0, -v.long / 2 + j * b] });
  for (const [side, axis] of [['n', 'x'], ['s', 'x'], ['w', 'z'], ['e', 'z']] as const) {
    const h = vaultHead(v, axis);
    const own = new Parts();
    const n = axis === 'x' ? nx : nz;
    const len = axis === 'x' ? v.wide : v.long;
    for (let i = 0; i <= n; i++) if (i && i < n) corbel(own, [-len / 2 + i * b, 2.1, 0], { wide: 0.5, out: 0.34, high: 0.6, seed: i });
    const d = opening({ head: { kind: 'round', wide: 1.5, high: 2.5 }, thick: 1.2, orders: 2, seed: 4 });
    const blind = blindArcade({ bays: 3, bay: 0.9, high: 1.9, up: 0.5, seed: 3 });
    const bx = axis === 'z' ? -b * 0.5 : 0;
    if (side === 'n') own.add(d.parts);
    if (side === 'e') own.add(blind.parts, { at: [bx, 0, 0] });
    sideWall(parts, side, v.wide, v.long, h.y1, h.kinks, side === 'n' ? [d.front] : side === 'e' ? blind.holes.map((q) => q.map(([x, y]): V2 => [x + bx, y])) : [], own);
  }
  parts.add(slab('floor', [0, -0.3, 0], [v.wide, 0.3, v.long]));
  parts.add(figure(), { at: [0.5, 0, -2] });
  weather(parts, { damp: 0.55, rise: 1, flames: [{ at: [-5.5, 1.8, 0] }] });
  return { parts, fires: [{ x: -5.4, y: 1.8, z: 0, kind: 'torch' }], views: { along: { eye: [0.2, 1.65, 6.6], to: [-0.6, 1.7, -4], fov: 70 }, near: { eye: [-0.4, 1.6, 1.6], to: [-2.2, 1.9, -1.2], fov: 66 }, blind: { eye: [2.6, 1.6, 0.4], to: [5.7, 1.5, -2.2], fov: 64 } } };
};

SCENES.crypt = () => {
  const parts = new Parts();
  const [w, l] = [5, 9];
  const b = { wide: w, long: l, y: 2.2, rise: 1.9, ribs: 2, rib: 'square' as const, cornice: 'string' as const, seed: 5 };
  parts.add(barrel(b));
  const h = barrelHead(b);
  const ends = opening({ head: { kind: 'segment', wide: 1.3, high: 2.2 }, thick: 0.9, orders: 1, seed: 5, relieving: false });
  sideWall(parts, 'n', w, l, h.y1, h.kinks, [ends.front], ends.parts);
  sideWall(parts, 's', w, l, h.y1, h.kinks);
  for (const s of ['w', 'e'] as const) {
    const nich = [...Array(3).keys()].flatMap((i) => [0, 1].map((k) => opening({ head: { kind: 'segment', wide: 2.1, high: 0.72, rise: 0.16, sill: 0.35 + k * 0.95 }, thick: 1, orders: 1, step: 0.14, recess: 0.12, arris: 'chamfer', back: null, threshold: null, rebate: 0, foot: 0, quoins: false, seed: i + k * 4, voussoir: 0.2 })).map((n) => ({ n, x: -3 + i * 3 })));
    const own = new Parts();
    for (const { n, x } of nich) own.add(n.parts, { at: [x, 0, 0] });
    for (const { x } of nich) own.add(slab('wall', [x, 0, -1.02], [2.3, 2.3, 0.06]));
    sideWall(parts, s, w, l, 2.25, [], nich.map(({ n, x }) => n.front.map(([a, c]): V2 => [a + x, c])), own);
  }
  parts.add(slab('floor', [0, -0.3, 0], [w, 0.3, l]));
  parts.add(figure(), { at: [-0.9, 0, -1.4] });
  weather(parts, { damp: 0.6 });
  return { parts, skin: 'cellar', views: { along: { eye: [0.3, 1.65, 3.9], to: [0, 1.6, -3], fov: 70 }, side: { eye: [-0.9, 1.6, 1.2], to: [2.5, 1.2, -0.6], fov: 66 } } };
};

SCENES.rotunda = () => {
  const parts = new Parts();
  const r = 6;
  const ring = circle(r, 32);
  parts.add(dome({ outline: ring, y: 7.2, rise: 5.6, eye: 2, ribs: 8, rib: 'square', courses: true, seed: 3 }));
  const d = opening({ head: { kind: 'round', wide: 2, high: 3.6 }, thick: 1.4, orders: 2, arris: 'roll', shafts: true, impost: 'imposta', seed: 3 });
  const round = Math.PI * 2 * r;
  const own = new Parts();
  const win = [...Array(8).keys()].map((i) => ({ x: -round / 2 + (round * (i + 0.5)) / 8, w: windowIn({ head: { kind: 'round', wide: 0.9, high: 2, sill: 4.6 }, thick: 1.2, seed: i, splay: 0.2 }) }));
  own.add(d.parts);
  for (const { x, w } of win) own.add(w.parts, { at: [x, 0, 0] });
  wall(own, { x0: -round / 2, x1: round / 2, y1: 7.25, cell: 0.8, holes: [d.front, ...win.map(({ x, w }) => w.front.map(([a, b]): V2 => [a + x, b]))] });
  sweep(own, moulding('cornice'), runTrack([[-round / 2, 0], ...[...Array(63).keys()].map((i): V2 => [-round / 2 + (round * (i + 1)) / 64, 0]), [round / 2, 0]], 7), { stones: 1, seed: 3 });
  sweep(own, moulding('string'), runTrack([[-round / 2, 0], ...[...Array(63).keys()].map((i): V2 => [-round / 2 + (round * (i + 1)) / 64, 0]), [round / 2, 0]], 4.1), { stones: 1, seed: 4 });
  own.bend(([x, y, z]) => [Math.sin(x / r) * (r - z), y, -Math.cos(x / r) * (r - z)]);
  parts.add(own);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    parts.add(pier({ form: 'round', r: 0.34, high: 4.1, part: 'half', seed: i }), { at: [Math.sin(a) * r * 0.99, 0, -Math.cos(a) * r * 0.99], yaw: -a });
  }
  parts.add(slab('floor', [0, -0.3, 0], [13, 0.3, 13]));
  parts.add(figure(), { at: [1, 0, -1.4] });
  weather(parts);
  return { parts, moon: [0.25, 0.9, -0.2], views: { across: { eye: [0, 1.7, 5], to: [0, 3.6, -5], fov: 76 }, up: { eye: [0.4, 1.6, 3.6], to: [0, 12, -1.2], fov: 82 } } };
};

SCENES.squinches = () => {
  const parts = new Parts();
  const [w, y] = [7, 3.6];
  for (const side of ['n', 's', 'w', 'e'] as const) sideWall(parts, side, w, w, y + w * 0.5);
  const size = w * (1 - 1 / Math.SQRT2);
  for (let i = 0; i < 4; i++) parts.add(squinch({ size, y, seed: i }), { yaw: -i * Math.PI / 2, at: ([[-w / 2, 0, -w / 2], [w / 2, 0, -w / 2], [w / 2, 0, w / 2], [-w / 2, 0, w / 2]] as V3[])[i] });
  const a = (w / 2) / Math.cos(Math.PI / 8);
  const ring = circle(a, 8, Math.PI / 8);
  parts.add(dome({ outline: ring, y: y + size * 0.99, rise: 3, soft: false, ribs: -1, rib: 'chamfer', seed: 2 }));
  parts.add(slab('floor', [0, -0.3, 0], [w, 0.3, w]));
  parts.add(figure(), { at: [0.5, 0, -1.4] });
  weather(parts);
  return { parts, views: { up: { eye: [1.6, 1.6, 2.6], to: [-1.6, 5.2, -2.4], fov: 80 }, corner: { eye: [0.6, 1.6, 0.8], to: [-3, 4.6, -3], fov: 66 } } };
};

SCENES.tholos = () => {
  const parts = new Parts();
  const r = 4.4;
  const ring = circle(r, 36);
  parts.add(corbelled({ outline: ring, y: 2.6, rise: 6.4, smooth: true, seed: 2 }));
  const d = opening({ head: { kind: 'trapezoid', wide: 1.9, high: 3 }, thick: 1.6, orders: 2, step: 0.3, arris: 'square', seed: 3 });
  const own = new Parts();
  const round = Math.PI * 2 * r;
  wall(own, { x0: -round / 2, x1: round / 2, y1: 2.62, cell: 0.7, holes: [d.front.map(([x, y]): V2 => [x, y])] });
  own.bend(([x, y, z]) => [Math.sin(x / r) * (r - z), y, -Math.cos(x / r) * (r - z)]);
  parts.add(own);
  void area;
  parts.add(d.parts, { at: [0, 0, -r + 0.14] });
  parts.add(slab('floor', [0, -0.3, 0], [10, 0.3, 10]));
  parts.add(figure(), { at: [1, 0, -1.4] });
  weather(parts);
  return { parts, skin: 'strange', views: { up: { eye: [0.4, 1.6, 3.4], to: [0, 5, -2.6], fov: 80 }, door: { eye: [0.4, 1.6, 1.6], to: [0, 2.4, -4], fov: 66 } } };
};

SCENES.piers1 = () => {
  const parts = new Parts();
  const forms: PierForm[] = ['round', 'square', 'octagon', 'cluster', 'fluted', 'fivefold'];
  forms.forEach((form, i) => parts.add(pier({ form, r: 0.45, high: 5, seed: i + 1 }), { at: [(i - 2.5) * 2.3, 0, 0] }));
  const more: PierForm[] = ['twisted', 'cyclopean', 'brick', 'stems', 'basalt', 'onepiece'];
  more.forEach((form, i) => parts.add(pier({ form, r: form === 'cyclopean' ? 0.8 : 0.45, high: 5, seed: i + 1 }), { at: [(i - 2.5) * 2.3, 0, -9] }));
  parts.add(pier({ form: 'round', r: 0.45, high: 5, broken: 2.2, seed: 9 }), { at: [3.45, 0, 2.6] });
  parts.add(fallenDrums({ r: 0.45, n: 4, seed: 3 }), { at: [4.4, 0, 3] });
  parts.add(slab('floor', [0, -0.3, -2], [18, 0.3, 24]));
  parts.add(figure(), { at: [0, 0, 1.2] });
  weather(parts);
  return { parts, moon: [-0.5, 0.6, 0.6], views: { first: { eye: [0, 1.9, 7.4], to: [0, 2.5, 0], fov: 66 }, second: { eye: [0, 1.9, -2], to: [0, 2.5, -9], fov: 66 }, heads: { eye: [-2.3, 3, 2.6], to: [-2.3, 4.3, 0], fov: 78 }, feet: { eye: [-2.3, 1.2, 2.8], to: [-2.3, 0.5, 0], fov: 78 }, fallen: { eye: [4.6, 1.7, 6.4], to: [5, 0.7, 2.6] } } };
};

SCENES.hypostyle = () => {
  const parts = new Parts();
  const [w, l, h] = [18, 24, 12];
  parts.add(slabRoof({ wide: w, long: l, y: h, beams: 4, beam: [1.6, 1.8], thick: 0.8, slab: 1.8, seed: 3 }));
  for (let i = 0; i < 4; i++) for (const x of [-4.4, 0, 4.4]) parts.add(pier({ form: i < 2 ? 'stems' : 'cyclopean', r: 1.15, high: h - 1.8, seed: i * 5 + x }), { at: [x, 0, -l / 2 + (l / 5) * (i + 1)] });
  for (const side of ['n', 's', 'w', 'e'] as const) sideWall(parts, side, w, l, h + 0.1);
  parts.add(slab('floor', [0, -0.3, 0], [w, 0.3, l]));
  parts.add(figure(), { at: [2.2, 0, 3] });
  weather(parts);
  return { parts, skin: 'strange', fires: [{ x: 2, y: 0.9, z: -4.6, kind: 'fire' }], views: { along: { eye: [2, 1.7, 11], to: [0.6, 4.6, -4], fov: 74 }, up: { eye: [2.2, 1.6, 2.2], to: [0, 9.5, -3], fov: 76 } } };
};

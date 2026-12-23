/**
 * The castle of the Outsider ("The Outsider", 1921; 2026-12-12): "infinitely old and infinitely horrible, full of dark passages",
 * where "it was never light", its "rotting" corridors and the "bones" in its crypts, the "terrible trees" whose roots break through, the
 * black ruined tower he climbed in the dark to the slab that let him out under the moon; and the room of revellers where he came on
 * the thing at last through "the golden arch" — "a cold and unyielding surface of polished glass". The set pieces (`SHAPES`) and the
 * rooms' own builders (`ROOMS`). Render only.
 */

import { candleFire } from '../fireSpot';
import type { Piece } from '../propShapes';
import { fitWallPatch, wallWash } from '../wallWash';
import * as THREE from 'three';
import type { RoomOwnFn } from '../roomOwn';
import type { Rgb } from '../palette';
import { tint } from '../meshKit';
import { BONE, GILT, IRON, OAK, SOOT, bx, chain, cone, cy, disc, gather, k, lathe, loc, lying, merged, ring, rnd, sp, spike, tube, laneWalls, laneEnds, stairAt, spans, type G, type Frame, type Loc } from './lairsAKit';
import { blot, bones, candle, cobweb, picture, skull } from './lairsAParts';
import type { ShapeFn } from './types';

const GOLD: Rgb = [0.86, 0.68, 0.3];
const DAMASK: Rgb = [0.4, 0.1, 0.12];
const LINEN: Rgb = [0.86, 0.84, 0.78];
const MOULD: Rgb = [0.28, 0.32, 0.24];
const ROOT: Rgb = [0.26, 0.2, 0.15];

/** An outline of a round-headed arch, `w` wide, its springing at `y0`, for a flat shape. */
function archShape(w: number, y0: number, y1: number, n = 16): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, y0);
  s.lineTo(w / 2, y0);
  s.lineTo(w / 2, y1);
  for (let i = 1; i <= n; i++) s.lineTo(Math.cos((i / n) * Math.PI) * w / 2, y1 + Math.sin((i / n) * Math.PI) * w / 2);
  s.lineTo(-w / 2, y0);
  return s;
}
const flat = (s: THREE.Shape, c: Rgb, z: number): G => {
  const g = new THREE.ShapeGeometry(s);
  const uv = g.getAttribute('uv');
  if (!uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(g.getAttribute('position').count * 2).fill(0), 2));
  return tint(g.translate(0, 0, z), c);
};

/** The golden arch and the glass in it: a plinth, two fluted pilasters with gilt capitals, the arch's head, a crest of gilt leaves and a cartouche, and the mirror. */
const arch: ShapeFn = (p) => {
  const s = p.h / 7.0;
  const W = p.w * 2;
  const [gw, gy0, gy1] = [W * 0.62, 0.6 * s, 3.4 * s]; // the glass: its breadth, its foot, where its head springs
  const gold: G[] = [bx(W, 0.6 * s, p.d * 2, 0, 0.3 * s, 0, k(GOLD, 0.7)), bx(W + 0.2, 0.1 * s, p.d * 2 + 0.1, 0, 0.62 * s, 0, GOLD)];
  for (const e of [-1, 1]) {
    const x = e * (gw / 2 + 0.32 * s);
    gold.push(bx(0.5 * s, 3.3 * s, 0.34 * s, x, 0.65 * s + 1.65 * s, 0.05, k(GOLD, 0.9)));
    for (let f = 0; f < 4; f++) gold.push(bx(0.05 * s, 3.0 * s, 0.05, x - 0.18 * s + f * 0.12 * s, 0.75 * s + 1.5 * s, 0.24 * s, k(GOLD, 0.75))); // its fluting
    gold.push(bx(0.66 * s, 0.26 * s, 0.44 * s, x, 4.05 * s, 0.05, k(GOLD, 1.12)), sp(0.15 * s, x - 0.22 * s, 4.15 * s, 0.26 * s, GOLD, 1, 0.8, 0.6, 6), sp(0.15 * s, x + 0.22 * s, 4.15 * s, 0.26 * s, GOLD, 1, 0.8, 0.6, 6)); // its capital and volutes
  }
  // the arch's head: voussoirs of gilt about the glass, a keystone, the crest
  const R = gw / 2 + 0.3 * s;
  for (let i = 0; i < 11; i++) {
    const a = Math.PI - ((i + 0.5) / 11) * Math.PI;
    gold.push(bx(0.6 * s, R * 0.3, 0.3 * s, 0, 0, 0, k(GOLD, i === 5 ? 1.15 : 0.95)).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * (gw / 2 + 0.15 * s), gy1 + Math.sin(a) * (gw / 2 + 0.15 * s), 0.08));
  }
  gold.push(bx(W, 0.3 * s, 0.4 * s, 0, gy1 + gw / 2 + 0.6 * s, 0.02, k(GOLD, 0.85)), bx(0.5 * s, 0.7 * s, 0.36 * s, 0, gy1 + gw / 2 + 0.15 * s, 0.14, k(GOLD, 1.1)));
  for (let i = 0; i < 9; i++) { // the acanthus crest
    const x = (i - 4) * 0.36 * s;
    gold.push(sp(0.2 * s * (1 - Math.abs(i - 4) * 0.12), x, gy1 + gw / 2 + 0.85 * s + 0.25 * s * (1 - Math.abs(i - 4) / 4), 0.05, k(GOLD, 0.9 + 0.1 * (i % 2)), 0.8, 1.3, 0.5, 6));
  }
  gold.push(sp(0.42 * s, 0, gy1 + gw / 2 + 1.35 * s, 0.08, k(GOLD, 1.05), 1, 1.2, 0.35, 10)); // the cartouche
  // its backing of black wood behind the glass, and the glass: one plane, for the mirror (render/mirrorView.ts) to find
  const back = flat(archShape(gw + 0.12, gy0 - 0.05, gy1), [0.06, 0.05, 0.05], -0.06);
  const glass = flat(archShape(gw, gy0, gy1), [0.5, 0.5, 0.52], 0.02);
  // a sconce on each pilaster's face, a candle's end alight in it (the candelabra beside the arch give its light)
  const sconce: G[] = [];
  for (const e of [-1, 1]) {
    const x = e * (gw / 2 + 0.32 * s);
    sconce.push(tube([x, 2.5 * s, 0.25 * s], [x, 2.65 * s, 0.6 * s], 0.025, GOLD, 5), cy(0.09, 0.06, 0.05, x, 2.65 * s, 0.6 * s, GOLD, 8));
  }
  const wax = [-1, 1].map((e) => cy(0.035, 0.03, 0.22, e * (gw / 2 + 0.32 * s), 2.68 * s, 0.6 * s, [0.9, 0.86, 0.72], 6));
  const alight = [-1, 1].map((e): Piece => ({ mat: 'glow', ...candleFire('lamp', [[e * (gw / 2 + 0.32 * s), 2.68 * s + 0.22, 0.6 * s]], 0.55, { halo: 0.4, haloGain: 0.4 }), power: 0 }));
  return gather({ metal: [...gold, ...sconce], wood: [back], wax }, [{ mat: 'mirror', geo: glass }, ...alight]);
};

/** The banquet the revellers fled: its cloth, the candelabra still burning, goblets thrown down, a chair on its back. */
const feast: ShapeFn = (p) => {
  const [w, d] = [p.w, p.d];
  const h = 0.8;
  const wood: G[] = [bx(w * 2, 0.08, d * 2, 0, h - 0.04, 0, k(OAK, 1.1))];
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) wood.push(lathe([[0.06, 0], [0.05, 0.3], [0.07, 0.45], [0.04, h - 0.1]], x * (w - 0.15), 0, z * (d - 0.12), k(OAK, 0.9), 8));
  // the chair thrown on its back off the table's end
  const cx = w + 0.7;
  wood.push(bx(0.06, 0.5, 0.5, cx, 0.27, 0, k(OAK, 0.9)), bx(0.9, 0.05, 0.5, cx + 0.48, 0.03, 0, k(OAK, 0.9))); // its seat stood on edge, its back flat on the floor
  for (const z of [-0.22, 0.22]) wood.push(tube([cx - 0.03, 0.5, z], [cx - 0.48, 0.5, z], 0.025, k(OAK, 0.85), 5), tube([cx - 0.03, 0.04, z], [cx - 0.48, 0.04, z], 0.025, k(OAK, 0.85), 5)); // its legs in the air
  const cloth: G[] = [bx(w * 2 + 0.2, 0.02, d * 2 + 0.2, 0, h + 0.01, 0, LINEN), bx(w * 2 + 0.2, 0.45, 0.02, 0, h - 0.22, d + 0.1, k(LINEN, 0.92)), bx(w * 2 + 0.2, 0.45, 0.02, 0, h - 0.22, -d - 0.1, k(LINEN, 0.92))];
  const gilt: G[] = [];
  const lights: Piece[] = [];
  for (const x of [-w * 0.55, w * 0.55]) {
    gilt.push(lathe([[0.14, 0], [0.04, 0.05], [0.03, 0.5], [0.05, 0.55]], x, h + 0.02, 0, GOLD, 8));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const [lx, lz] = i === 0 ? [x, 0] : [x + Math.cos(a) * 0.22, Math.sin(a) * 0.22];
      if (i) gilt.push(tube([x, h + 0.55, 0], [lx, h + 0.62, lz], 0.015, GOLD, 4));
      gilt.push(cy(0.04, 0.035, 0.04, lx, h + 0.6, lz, GOLD, 6));
    }
  }
  const wax: G[] = [];
  for (const x of [-w * 0.55, w * 0.55]) for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const [lx, lz] = i === 0 ? [x, 0] : [x + Math.cos(a) * 0.22, Math.sin(a) * 0.22];
    wax.push(cy(0.022, 0.02, 0.16 + 0.05 * rnd(p.seed, i), lx, h + 0.64, lz, [0.92, 0.88, 0.76], 6));
    if (i === 0) lights.push({ mat: 'glow', ...candleFire('fire', [0, 1, 2, 3, 4].map((j) => { const b = (j / 5) * Math.PI * 2; const out = j ? 0.22 : 0; return [x + Math.cos(b) * out, h + 0.8 + 0.05 * rnd(p.seed, j), Math.sin(b) * out] as const; })) }); // a flame on each of its five
  }
  for (let i = 0; i < 7; i++) { // goblets and plates, some thrown down
    const x = -w * 0.85 + i * w * 0.28;
    const z = (i % 2 ? 1 : -1) * d * 0.55;
    const down = rnd(p.seed, i + 10) > 0.55;
    const gob = lathe([[0.04, 0], [0.01, 0.02], [0.01, 0.1], [0.05, 0.14], [0.045, 0.2]], 0, 0, 0, k(GOLD, 0.95), 8);
    gilt.push(down ? gob.rotateZ(Math.PI / 2).translate(x, h + 0.06, z) : gob.translate(x, h + 0.02, z), cy(0.14, 0.14, 0.015, x + 0.1, h + 0.02, z * 0.3, k(GOLD, 0.8), 12));
  }
  for (let i = 0; i < 3; i++) gilt.push(lathe([[0.04, 0], [0.01, 0.02], [0.01, 0.1], [0.05, 0.14], [0.045, 0.2]], 0, 0, 0, GOLD, 8).rotateZ(Math.PI / 2).rotateY(rnd(p.seed, i + 40) * 6).translate(-w * 0.6 + i * w * 0.5, 0.05, d + 0.6 + 0.3 * rnd(p.seed, i + 3)));
  const wine = [disc(0.28, -w * 0.2, h + 0.025, d * 0.3, [0.32, 0.05, 0.06], true, 12), disc(0.4, w * 0.2, 0.025, d + 0.8, [0.26, 0.04, 0.05], true, 12)];
  return gather({ wood, cloth: [...cloth, ...wine], metal: gilt, wax }, lights);
};

/** A standing candelabrum of seven lights, gilt, as tall as a man. */
const candelabrum: ShapeFn = (p) => {
  const s = p.h / 2.3;
  const gilt: G[] = [lathe([[0.3, 0], [0.26, 0.05], [0.08, 0.15], [0.05, 0.4], [0.09, 0.48], [0.04, 0.6], [0.04, 1.6], [0.08, 1.68], [0.03, 1.75]].map(([r, h]) => [r * s, h * s] as const), 0, 0, 0, GOLD, 10)];
  const wax: G[] = [];
  const pts: [number, number][] = [[0, 0]];
  for (let i = 1; i <= 3; i++) pts.push([-i * 0.18 * s, 0], [i * 0.18 * s, 0]);
  for (const [x] of pts) {
    if (x === 0) gilt.push(tube([0, 1.7 * s, 0], [0, 1.86 * s, 0], 0.022 * s, GOLD, 5));
    else gilt.push(tube([0, 1.6 * s, 0], [x, 1.68 * s + Math.abs(x) * 0.6, 0], 0.018 * s, GOLD, 4), tube([x, 1.68 * s + Math.abs(x) * 0.6, 0], [x, 1.85 * s, 0], 0.018 * s, GOLD, 4));
    gilt.push(cy(0.045 * s, 0.03 * s, 0.05 * s, x, 1.85 * s, 0, GOLD, 6));
    wax.push(cy(0.022 * s, 0.02 * s, 0.25 * s, x, 1.9 * s, 0, [0.92, 0.88, 0.76], 6));
  }
  return gather({ metal: gilt, wax }, [{ mat: 'glow', ...candleFire('fire', pts.map(([x]) => [x, 2.15 * s, 0] as const), 0.66) }]);
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = { out_arch: arch, out_feast: feast, out_candelabrum: candelabrum };

/** Roots of the terrible trees broken through a wall the frame looks at, and down from the vault: knotted, forked, hanging. */
function roots(F: Frame, z: number, a: number, b: number, top: number, seed: number, n = 6): void {
  const g: G[] = [];
  [a, b] = [a + 0.12, b - 0.12]; // (their own thickness within the run)
  for (let i = 0; i < n; i++) {
    let [x, y] = [a + (b - a) * rnd(seed, i), top - 0.2 - 1.2 * rnd(seed, i + 10)];
    let r = 0.07 + 0.06 * rnd(seed, i + 20);
    let zz = z - 0.05;
    for (let j = 0; j < 5; j++) {
      const [nx, ny, nz] = [Math.min(b, Math.max(a, x + (rnd(seed, i * 7 + j) - 0.5) * 0.8)), y - 0.5 - 0.5 * rnd(seed, i * 3 + j), Math.max(zz - 0.2 - 0.25 * rnd(seed, i + j * 9), z - 1.2)];
      if (ny < 0.4) break;
      g.push(tube([x, y, zz], [nx, ny, nz], r, k(ROOT, 0.8 + 0.4 * rnd(seed, i + j)), 5, r * 0.75));
      if (j === 1) g.push(tube([nx, ny, nz], [Math.min(b, Math.max(a, nx + 0.6 * (rnd(seed, i + 40) - 0.5))), ny - 0.6, nz + 0.1], r * 0.5, ROOT, 4, r * 0.2));
      [x, y, zz, r] = [nx, ny, nz, r * 0.75];
    }
  }
  if (g.length) F('wood', merged(g));
}

/** Mould spreading on a wall: green-black blots. */
function mould(F: Frame, z: number, a: number, b: number, top: number, seed: number, n = 5): void {
  const g: G[] = [];
  for (let i = 0; i < n; i++) {
    const r = 0.4 + 0.8 * rnd(seed, i);
    g.push(fitWallPatch(wallWash(r * 1.5, r * 1.1, a + (b - a) * rnd(seed, i + 5), 0.4 + (top - 1) * rnd(seed, i + 9), z - 0.015, k(MOULD, 0.6 + 0.5 * rnd(seed, i + 2)), seed + i, { strength: 0.85, rough: 0.7 }), a, b));
  }
  F('trim', merged(g));
}

/** The room of the revellers: festoons between its chandeliers, a cornice of gilt, the window he climbed in by with its curtain stirring, and what they dropped as they fled. */
const mirror: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  // the gilt cornice and its modillions round the room
  for (const s of ['far', 'entry', 'right', 'left'] as const) {
    const F = L.to(s);
    F('trim', bx(L.inner * 2, 0.24, 0.3, 0, H - 0.12, L.inner - 0.15, k(GOLD, 0.7)), bx(L.inner * 2, 0.1, 0.16, 0, H - 0.32, L.inner - 0.08, k(GOLD, 0.9)));
    for (let i = -18; i <= 18; i++) F('trim', bx(0.14, 0.18, 0.22, i * 1.3, H - 0.46, L.inner - 0.11, k(GOLD, 0.8)));
  }
  for (const w of spans(L)) w.F('trim', bx(w.b - w.a, 0.08, 0.06, (w.a + w.b) / 2, 1.0, w.z - 0.03, k(GOLD, 0.6))); // the dado's gilt rail, broken at the doorways
  // festoons of damask swagged from the roof between the chandeliers' places, their tassels hanging
  for (const v of [-10, 0, 10]) for (const e of [-1, 1]) {
    const sw: G[] = [];
    const [u0, u1] = [e * 4, e * 16];
    for (let i = 0; i < 12; i++) {
      const [t0, t1] = [i / 12, (i + 1) / 12];
      const y0 = H - 0.25 - Math.sin(t0 * Math.PI) * 1.3;
      const y1 = H - 0.25 - Math.sin(t1 * Math.PI) * 1.3;
      sw.push(tube([u0 + (u1 - u0) * t0, y0, v], [u0 + (u1 - u0) * t1, y1, v], 0.16, k(DAMASK, 0.9 + 0.2 * (i % 2)), 6));
    }
    const mid = (u0 + u1) / 2;
    sw.push(tube([mid, H - 1.55, v], [mid, H - 2.1, v], 0.02, GILT, 4), cone(0.09, 0.4, mid, H - 2.5, v, GILT, 6));
    L.add.mov('cloth', { pivot: [mid, H - 0.25, v], axis: [1, 0, 0], swing: 0.02, rate: 0.4, phase: v * 0.2 + e }, ...sw);
  }
  // the window on the entry's side he came in by: its sash up, the night beyond, the curtain stirring in the draught
  const ent = L.to('entry');
  for (const at of [-14, 14]) {
    if (L.open.entry && Math.abs(at) < 3) continue;
    ent('trim', bx(2.4, 0.2, 0.3, at, 4.3, L.inner - 0.15, k(GOLD, 0.8)), bx(2.4, 0.2, 0.3, at, 1.4, L.inner - 0.15, k(GOLD, 0.8)), bx(0.2, 3.1, 0.3, at - 1.1, 2.85, L.inner - 0.15, k(GOLD, 0.8)), bx(0.2, 3.1, 0.3, at + 1.1, 2.85, L.inner - 0.15, k(GOLD, 0.8)));
    ent('shine', bx(2.0, 2.7, 0.02, at, 2.85, L.inner - 0.02, [0.16, 0.2, 0.28])); // the moonlit night outside
    for (let i = 1; i < 4; i++) ent('trim', bx(2.0, 0.05, 0.05, at, 1.5 + i * 0.7, L.inner - 0.06, k(GOLD, 0.6)));
    const curtain: G[] = [];
    for (let i = 0; i < 6; i++) curtain.push(bx(0.26, 3.9, 0.08 + 0.05 * (i % 2), at - 1.6 - i * 0.24, 2.6, L.inner - 0.3 - 0.04 * (i % 2), k(DAMASK, 0.8 + 0.25 * (i % 2))));
    ent.mov('cloth', { pivot: [at - 2.2, 4.6, L.inner - 0.3], axis: [0, 0, 1], swing: 0.05, rate: 0.7, phase: at }, ...curtain);
    ent('trim', lying(0.04, 3.6, at - 0.6, 4.62, L.inner - 0.3, GILT, 'x', 6), ...[-2.2, 1].map((o) => bx(0.06, 0.06, 0.32, at + o, 4.62, L.inner - 0.15, GILT))); // on its two brackets
  }
  // fans, masks and gloves dropped as they fled, and wine spilt across the floor
  const drop: G[] = [];
  for (let i = 0; i < 18; i++) {
    const [u, v] = [(rnd(5.1, i) - 0.5) * 36, (rnd(7.3, i) - 0.5) * 36];
    if (Math.hypot(u, v) < 6) continue;
    const kind = i % 3;
    if (kind === 0) drop.push(cone(0.22, 0.02, 0, 0, 0, [0.84, 0.8, 0.7], 8).scale(1, 1, 0.5).rotateY(rnd(3.3, i) * 6).translate(u, 0.035, v)); // a fan
    else if (kind === 1) drop.push(sp(0.11, u, 0.04, v, [0.9, 0.86, 0.8], 1.3, 0.25, 1, 8)); // a mask
    else drop.push(bx(0.08, 0.04, 0.22, 0, 0.034, 0, [0.86, 0.84, 0.8]).rotateY(rnd(1.1, i) * 3).translate(u, 0, v)); // a glove
  }
  L.add('cloth', merged(drop));
  for (let i = 0; i < 5; i++) L.add('trim', blot(0.4 + 0.4 * rnd(2.2, i), (rnd(9.9, i) - 0.5) * 30, 0.03, (rnd(4.4, i) - 0.5) * 30, [0.3, 0.05, 0.06], 50 + i));
};

/** The bone-room: the dead of the castle's centuries heaped along its walls, skulls in rows on a ledge. */
const bonesRoom: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const s of ['far', 'right', 'left', 'entry'] as const) {
    const F = L.to(s);
    for (const at of [-5, 0, 5]) if (!(L.open[s] && Math.abs(at) < 3)) bones(F, at, L.inner - 0.8, 1.0, at + s.length * 5, 3);
    if (!L.open[s]) {
      F('trim', bx(L.inner * 2 - 1, 0.12, 0.4, 0, 2.6, L.inner - 0.2, k(x.c, 0.7)));
      const row: G[] = [];
      for (let i = -12; i <= 12; i++) row.push(...skull(i * 0.55, 2.78, L.inner - 0.22, Math.PI + (rnd(i, 3) - 0.5) * 0.5));
      F('wall', merged(row));
    }
    mould(F, L.inner, -6, 6, L.H, s.length * 2 + 1, 4);
  }
  cobweb(L.add, L.inner, L.inner, L.H, -1, -1, 1.5, 3);
  cobweb(L.add, -L.inner, L.inner, L.H, 1, -1, 1.2, 4);
};

/** The chapel's nave: saints carved down its walls with their faces gone to rot, a lamp hung dark over the lane. */
const nave: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const w of laneWalls(L)) {
    for (let at = w.a + 1; at < w.b - 0.6; at += 2.6) {
      if (Math.abs(at) > L.half - 2.1) continue; // (2026-12-22: the last by the doorway stood in the way through it, and lost its body to that)
      const g: G[] = [bx(0.9, 0.15, 0.35, at, 0.8, 1.82, k(x.c, 0.8)), bx(0.95, 0.12, 0.32, at, 3.4, 1.84, k(x.c, 0.8)), cy(0.2, 0.26, 1.6, at, 0.88, 1.7, k(x.c, 1.05), 8), sp(0.15, at, 2.67, 1.7, k(MOULD, 1.3), 1, 1.2, 1, 6)];
      w.F('wall', ...g);
    }
    mould(w.F, 2, w.a, w.b, L.H, w.a * 2 + 9, 3);
  }
  const lamp: G[] = [chain(0, L.H, 0, 2.3), lathe([[0.02, 0], [0.22, 0.05], [0.26, 0.2], [0.18, 0.3]], 0, L.H - 2.35, 0, k(IRON, 1.3), 10)];
  L.add.mov('trim', { pivot: [0, L.H, 0], axis: [1, 0, 0], swing: 0.03, rate: 0.5 }, ...lamp);
};

/** The black ruined tower: its stair's broken treads winding up its walls into the dark, and on down the shaft below. */
const shaft: RoomOwnFn = (x) => {
  const L = loc(x);
  const g: G[] = [];
  const stone = k(x.c, 0.7);
  // on down the shaft: a tread every 22 degrees, sinking 0.3 m each, from the curb into the black
  for (let i = 0; i < 40; i++) {
    if (rnd(2.2, i) < 0.15) continue; // broken out
    const a = i * 0.38;
    const y = -0.4 - i * 0.28;
    g.push(bx(0.9, 0.18, 0.5, 0, 0, 0, k(stone, 0.8 + 0.3 * rnd(5.5, i))).translate(-1.95, 0, 0).rotateY(a).translate(0, y, 0));
  }
  // and up the room's walls to the slab in the vault, a stair hugging them
  for (let i = 0; i < 22; i++) {
    if (rnd(8.8, i) < 0.12) continue;
    const t = i / 22;
    const per = 4 * 2 * (L.inner - 0.6);
    const along = t * per * 0.9;
    const side = Math.floor(along / (2 * (L.inner - 0.6)));
    const s = along - side * 2 * (L.inner - 0.6) - (L.inner - 0.6);
    const y = 0.3 + t * (L.H - 1.0);
    const F = L.to((['far', 'right', 'entry', 'left'] as const)[side % 4]!);
    F('wall', bx(1.0, 0.2, 1.0, s, y, L.inner - 0.5, k(stone, 0.9 + 0.2 * rnd(1.7, i))));
  }
  L.add('wall', merged(g));
  L.add('shine', bx(1.4, 0.02, 1.4, L.inner - 1.2, L.H - 0.04, L.inner - 1.2, [0.34, 0.38, 0.46])); // the crack about the slab, the moon beyond
  for (const s of ['far', 'right', 'left', 'entry'] as const) mould(L.to(s), L.inner, -6, 6, L.H, s.length * 7, 3);
};

/** The catacomb: loculi down the lane's walls, some with their dead slid out half-way, the slabs fallen. */
const catacomb: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const w of laneWalls(L)) {
    for (const y of [0.5, 1.5, 2.5]) for (let at = w.a + 0.6; at < w.b - 1.2; at += 1.8) {
      if (y > 1 && w.F.torch(at + 0.6, 1.9, 1.1)) continue; // (2026-12-22: one gaped behind a torch's iron)
      w.F('trim', bx(1.4, 0.7, 0.02, at + 0.6, y + 0.35, 1.98, [0.03, 0.03, 0.03]));
      w.F('trim', bx(1.6, 0.08, 0.1, at + 0.6, y + 0.74, 1.95, k(x.c, 0.75)));
      if (rnd(at, y) > 0.55) w.F('wall', ...skull(at + 0.6, y + 0.12, 1.92, Math.PI, BONE, 0.9));
    }
  }
  for (const { F } of laneEnds(L)) bones(F, 0, 1.4, 0.9, 4.4, 2);
};

/** The niches: the same dead, kept by their families in arched recesses, a candle stub before each. */
const nichesRoom: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const s of ['far', 'right', 'left', 'entry'] as const) {
    if (L.open[s]) continue;
    const F = L.to(s);
    for (const at of [-4.8, -1.6, 1.6, 4.8]) {
      F('trim', bx(1.2, 1.6, 0.02, at, 2.1, L.inner - 0.02, [0.03, 0.03, 0.03]), bx(1.5, 0.1, 0.36, at, 1.3, L.inner - 0.18, k(x.c, 0.8)));
      F('wall', ...skull(at, 1.45, L.inner - 0.2, Math.PI, BONE, 1.1));
      candle(F, at + 0.4, 1.35, L.inner - 0.2, 0.08);
    }
  }
};

/** A stair up through the earth: the trees' roots broken through its walls and its vault. */
const rootStair = (seed: number): RoomOwnFn => (x) => {
  const L = loc(x);
  for (const s of ['right', 'left'] as const) {
    const F = L.to(s);
    roots(F, 3, -7, 7, L.H, seed + s.length, 9);
    mould(F, 3, -7, 7, L.H, seed * 2 + s.length, 4);
  }
  void stairAt;
};

/** The gallery: frames along its walls whose canvases are gone to black, and mirrors hung with cloth, as no glass in that house was ever bared. */
const gallery: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const w of laneWalls(L)) {
    let i = 0;
    for (let at = w.a + 1.2; at < w.b - 0.6; at += 2.2, i++) {
      if (i % 2) picture(w.F, 2, at, 2.4, 1.0, 1.3, [0.05, 0.05, 0.05], k(GOLD, 0.6));
      else {
        picture(w.F, 2, at, 2.5, 0.9, 1.5, [0.3, 0.3, 0.32], k(GOLD, 0.7));
        w.F('cloth', bx(1.3, 1.9, 0.06, at, 2.35, 1.86, k(LINEN, 0.6)), bx(1.25, 0.6, 0.12, at, 1.3, 1.82, k(LINEN, 0.55)));
      }
    }
    mould(w.F, 2, w.a, w.b, L.H, w.a * 3 + 1, 3);
  }
};

/** The cloister: blind arches down the lane's walls, the roots of the trees forcing through between them. */
const cloister: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const w of laneWalls(L)) {
    for (let at = w.a + 1; at < w.b - 0.5; at += 2.4) {
      w.F('trim', bx(0.3, 3.2, 0.25, at, 1.6, 1.88, k(x.c, 0.9)));
      for (let j = 0; j < 7; j++) {
        const a = Math.PI - (j / 6) * Math.PI;
        w.F('trim', bx(0.3, 0.3, 0.22, at + 1.2 + Math.cos(a) * 1.05, 3.2 + Math.sin(a) * 1.05, 1.89, k(x.c, 0.85)));
      }
    }
    roots(w.F, 2, Math.max(w.a, 0.4 - L.half + 1.5), Math.min(w.b, L.half - 1.9), L.H, w.a * 5 + 2, 3); // (none down in the way through a doorway)
  }
};

/** The antechamber: the lit room's door, light and the noise of the revel under it and through its keyhole. */
const antechamber: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const { F } of laneEnds(L)) {
    F('trim', bx(2.0, 3.2, 0.08, 0, 1.6, 1.94, k(OAK, 0.8)), bx(2.3, 0.2, 0.12, 0, 3.3, 1.92, k(GOLD, 0.6)));
    F('shine', bx(1.9, 0.06, 0.02, 0, 0.04, 1.88, [1, 0.82, 0.5]), bx(0.05, 0.12, 0.02, 0.6, 1.2, 1.89, [1, 0.82, 0.5]));
  }
  L.add('trim', blot(1.5, 0, 0.03, L.open.far ? 3.5 : 0, [0.28, 0.22, 0.14], 7.7)); // the light's warmth on the flags before it
  cobweb(L.add, 2, 2, L.H, -1, -1, 1.2, 9);
};

/** The door: the castle's own, rotting on its iron, tapestries rotted to threads along the lane. */
const door: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const w of laneWalls(L)) {
    const mid = (w.a + w.b) / 2;
    const tap: G[] = [];
    for (let i = 0; i < 8; i++) tap.push(bx(0.3, 2.6 - 1.4 * rnd(mid, i), 0.03, mid - 1.05 + i * 0.3, 4.5 - (2.6 - 1.4 * rnd(mid, i)) / 2, 1.9, k([0.3, 0.24, 0.2], 0.7 + 0.4 * rnd(mid + 1, i))));
    w.F.mov('cloth', { pivot: [mid, 4.5, 1.9], axis: [0, 0, 1], swing: 0.02, rate: 0.5, phase: mid }, ...tap);
    w.F('trim', lying(0.04, 2.6, mid, 4.5, 1.88, IRON, 'x', 6), ...[-1.15, 1.15].map((o) => bx(0.05, 0.05, 0.16, mid + o, 4.5, 1.95, IRON)));
    mould(w.F, 2, w.a, w.b, L.H, mid * 3, 4);
  }
};

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'outsider_crypt/mirror': mirror, 'outsider_crypt/bones': bonesRoom, 'outsider_crypt/nave': nave, 'outsider_crypt/shaft': shaft,
  'outsider_crypt/catacomb': catacomb, 'outsider_crypt/niches': nichesRoom, 'outsider_crypt/rise': rootStair(3.3), 'outsider_crypt/climb': rootStair(6.6),
  'outsider_crypt/gallery': gallery, 'outsider_crypt/cloister': cloister, 'outsider_crypt/antechamber': antechamber, 'outsider_crypt/door': door,
};

export type _L = Loc;
void SOOT; void spike; void ring;

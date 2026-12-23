/**
 * Y'ha-nthlei (2026-12-13; "The Shadow over Innsmouth"): what is built into its rooms and the pieces of its temple's set. The tale's city
 * under Devil Reef, "Cyclopean and many-columned", its "great phosphorescent palaces" and "terraced gardens of strange leprous corals and
 * grotesque brachiate efflorescences": over the temple's far wall the palace rises in three colonnaded terraces, its doors and windows
 * alight with the deep's own cold light, the tall oval tiara of the Order crowning it (the "whitish gold" of the one in the Newburyport
 * museum, its fishes and frog-like beings in high relief), the coral gardens on its terraces, weed swaying along the walls. The drowned
 * rooms: leprous crusts, phosphorescent patches, weed hanging from the vaults, the spawning pools' eggs, the regalia in the reliquary,
 * reliefs of the fishes and frog-things along the causeway. Render only.
 */

import { fitWallPatch, wash } from '../wallWash';
import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';
import type { RoomCtx, RoomOwnFn } from '../roomOwn';
import type { ShapeFn } from './types';
import { BONE, ball, bx, cy, fuse, hash, lay, moved, rod, rough, turn, turned, type G, type P3 } from './wakingAKit';
import { alongWalls } from './wakingARoom';

const DEEP: Rgb = [0.2, 0.44, 0.42]; // the phosphorescence: a cold blue-green, bluer than the anomaly's green
const DEEP_DIM: Rgb = [0.1, 0.24, 0.24];
const GOLD: Rgb = [0.76, 0.68, 0.46]; // the "whitish gold" of their regalia
const BASALT: Rgb = [0.24, 0.3, 0.3];
const LEPROUS: Rgb = [0.62, 0.58, 0.54];
const WEED: Rgb = [0.16, 0.24, 0.16];

/** A brachiate efflorescence: coral branching and branching again, a cold light at each tip. Its foot at (u, y, v). */
function efflorescence(u: number, y: number, v: number, h: number, seed: number): { body: G; tips: G } {
  const [body, tips]: G[][] = [[], []];
  const grow = (a: P3, dir: P3, len: number, r: number, depth: number): void => {
    const b: P3 = [a[0] + dir[0] * len, a[1] + dir[1] * len, a[2] + dir[2] * len];
    body.push(rod(a, b, r, r * 0.72, 4, [LEPROUS[0] * (0.82 + depth * 0.05), LEPROUS[1] * (0.8 + depth * 0.04), LEPROUS[2] * 0.82]));
    if (depth >= 3) { tips.push(ball(r * 1.5, b[0], b[1], b[2], DEEP, 1, 0)); return; }
    for (let k = 0; k < (depth < 2 ? 3 : 2); k++) {
      const t = hash(k, depth, seed) * Math.PI * 2;
      const d: P3 = [dir[0] * 0.4 + Math.cos(t) * 0.7, dir[1] * 0.4 + 0.5, dir[2] * 0.4 + Math.sin(t) * 0.7];
      const l = Math.hypot(d[0], d[1], d[2]);
      grow(b, [d[0] / l, d[1] / l, d[2] / l], len * 0.66, r * 0.62, depth + 1);
    }
  };
  grow([u, y, v], [0, 1, 0], h * 0.38, h * 0.05, 0);
  return { body: fuse(body), tips: fuse(tips) };
}

/** Leprous coral in crusts and knuckled lumps: `n` of them about (u, y) within `r`, each grown out of what stands behind it, whose face at `du` from the middle is at `face(du)` (2026-12-22: they were strewn in the water before their wall, the small ones on nothing). */
function crust(u: number, y: number, r: number, n: number, seed: number, face: (du: number) => number = () => 0, out1: 1 | -1 = 1): G {
  const out: G[] = [];
  for (let k = 0; k < n; k++) {
    const size = 0.12 + hash(k, seed) * 0.22;
    const du = (hash(k, seed + 1) - 0.5) * r;
    out.push(tint(rough(new THREE.IcosahedronGeometry(size, 0), 0.05, k + seed).scale(1, 0.7, 1).translate(u + du, Math.max(size * 0.4, y + (hash(k, seed + 2) - 0.5) * r * 0.8), face(du) + out1 * size * (0.1 + hash(k, seed + 3) * 0.5)), [LEPROUS[0] * (0.75 + hash(k, 5) * 0.3), LEPROUS[1] * (0.72 + hash(k, 6) * 0.3), LEPROUS[2] * (0.7 + hash(k, 7) * 0.3)]));
  }
  return fuse(out);
}

/** A strand of weed rooted at (u, y, v), `h` tall, swaying in the deep's slow current. */
function weed(x: RoomCtx, u: number, v: number, h: number, k: number, y = 0): void {
  const g: G[] = [];
  for (let j = 0; j < 6; j++) g.push(turn(tint(new THREE.BoxGeometry(0.16 - j * 0.015, h / 6 + 0.04, 0.02).translate(u + Math.sin(j * 0.9 + k) * 0.12, y + (j + 0.5) * (h / 6), v), [WEED[0] * (0.9 + hash(j, k) * 0.3), WEED[1] * (0.9 + hash(k, j) * 0.3), WEED[2]]), [u, y, v], 0, (hash(j, k) - 0.5) * 0.8, 0));
  lay(x, 'cloth', moved(fuse(g), { pivot: [u, y, v], axis: [1, 0, 0.3], swing: 0.06, rate: 0.35, phase: k * 1.3 }));
}

/** The palace over the temple's far wall: three terraces of columns rising one behind another, their doors alight, the tiara crowning them. */
function palace(x: RoomCtx): void {
  const F = x.half - 0.5; // the far wall's face
  const [stone, glow, gold, corals, tips, lumps]: G[][] = [[], [], [], [], [], []];
  const tiers = [{ v: F - 1.6, y: 0, h: 6.8, n: 11, span: 19, r: 0.62 }, { v: F + 2.4, y: 7.2, h: 4.4, n: 9, span: 14, r: 0.5 }, { v: F + 5.6, y: 12.0, h: 3.8, n: 7, span: 9.5, r: 0.44 }];
  for (const [i, t] of tiers.entries()) {
    const top = t.y + t.h;
    // the terrace's body behind its columns, and its stepped platform in front of them
    if (i > 0) stone.push(rough(bx(t.span * 2 + 3, t.h + 0.4, 3.4, 0, t.y - 0.2, t.v + 1.9, BASALT), 0.04, i));
    if (i > 0) { // and the walk between it and the tier below, from that one's cornice on
      const [from, to] = [tiers[i - 1]!.v + 1.57, t.v - 0.7];
      stone.push(bx(t.span * 2 + 2.4, 0.5, to - from, 0, t.y - 0.3, (from + to) / 2, BASALT));
    }
    stone.push(rough(bx(t.span * 2 + 2.4, 0.4, 2.2, 0, t.y, t.v, [BASALT[0] * 0.9, BASALT[1] * 0.9, BASALT[2] * 0.9]), 0.03, i + 5));
    stone.push(rough(bx(t.span * 2 + 2.8, 0.9, 2.6, 0, top, t.v + 0.3, [BASALT[0] * 1.1, BASALT[1] * 1.1, BASALT[2] * 1.08]), 0.05, i + 9), bx(t.span * 2 + 3.2, 0.3, 3.0, 0, top + 0.9, t.v + 0.4, [BASALT[0] * 0.85, BASALT[1] * 0.85, BASALT[2] * 0.85]));
    for (let k = 0; k < t.n; k++) {
      const u = -t.span + (2 * t.span * k) / (t.n - 1);
      stone.push(turned([[0, 0], [t.r * 1.35, 0], [t.r * 1.3, 0.35], [t.r, 0.5], [t.r * 0.9, t.h - 0.9], [t.r * 1.05, t.h - 0.55], [t.r * 1.45, t.h - 0.2], [t.r * 1.45, t.h - 0.4 + 0.4], [0, t.h - 0.4 + 0.4]], 10, u, t.y + 0.4, t.v, BASALT));
      if (hash(k, i) > 0.45) lumps.push(crust(u, t.y + 0.7 + hash(k, i, 3) * t.h * 0.6, t.r * 1.7, 6, k * 7 + i, (du) => t.v - Math.sqrt(Math.max(0, (t.r * 0.9) ** 2 - du * du)), -1)); // on its column's front
      if (k < t.n - 1) { // a door or a window between each pair, its cold light
        const mid = u + t.span / (t.n - 1);
        const [dw, dh] = i === 0 ? [1.1, k === Math.floor((t.n - 1) / 2) ? 4.6 : 2.6] : [0.8, t.h * 0.55];
        glow.push(tint(new THREE.BoxGeometry(dw, dh, i === 0 ? 0.24 : 0.12).translate(mid, t.y + 0.4 + dh / 2 + (i === 0 && dh < 3 ? 1.2 : 0), i === 0 ? F - 0.1 : t.v + 0.18), // in the wall's own face, or the terrace's (2026-12-22: these stood 40 cm before the one and were buried in the other)
          hash(k, i, 9) > 0.25 ? DEEP : DEEP_DIM));
      }
    }
    if (i > 0) for (let k = 0; k < 6; k++) { // the terrace gardens: coral on the walk before each colonnade
      const u = -t.span + 1.5 + hash(k, i, 1) * (2 * t.span - 3);
      const e = efflorescence(u, t.y + 0.4, t.v - 0.7 + hash(k, i, 2) * 0.4, 1.4 + hash(k, i, 3) * 1.3, k * 11 + i);
      corals.push(e.body);
      tips.push(e.tips);
    }
  }
  // the tiara crowning the palace: tall and oval, its rim of whitish gold, fishes and frog-things in high relief, a gem of cold light
  const [tu, tv, ty] = [0, F + 7.4, 16.9];
  const band = new THREE.LatheGeometry([[1.5, 0], [1.62, 0.3], [1.55, 1.2], [1.3, 2.4], [0.95, 3.2], [0.4, 3.75], [0.36, 3.6], [0.9, 3.05], [1.22, 2.3], [1.45, 1.2], [1.48, 0.3], [1.38, 0.02]].map(([r, h]) => new THREE.Vector2(r!, h!)), 24).scale(1, 1, 0.62);
  gold.push(tint(band.translate(tu, ty, tv), GOLD));
  for (let k = 0; k < 7; k++) { // the figures in relief about its front
    const a = -0.9 + (k / 6) * 1.8;
    const [fx, fz] = [Math.sin(a) * 1.58, -Math.cos(a) * 1.0];
    const fy = ty + 0.6 + (k % 2) * 0.9;
    gold.push(tint(new THREE.SphereGeometry(0.2, 8, 6).scale(1.6, 0.8, 0.5).rotateY(-a).translate(tu + fx, fy, tv + fz), [GOLD[0] * 0.9, GOLD[1] * 0.88, GOLD[2] * 0.8]));
    gold.push(tint(new THREE.ConeGeometry(0.12, 0.28, 4).rotateZ(Math.PI / 2).rotateY(-a).translate(tu + fx + Math.cos(a) * 0.36, fy, tv + fz + Math.sin(a) * 0.36 * 0.6), [GOLD[0] * 0.85, GOLD[1] * 0.83, GOLD[2] * 0.76]));
  }
  glow.push(ball(0.34, tu, ty + 2.1, tv - 1.1, DEEP, 1.25, 1));
  stone.push(rough(bx(4.4, 0.8, 3.2, tu, ty - 0.8, tv, BASALT), 0.04, 31));
  lay(x, 'wall', fuse(stone));
  lay(x, 'glow', fuse(glow));
  lay(x, 'trim', fuse(gold));
  lay(x, 'trim', fuse(lumps));
  lay(x, 'trim', fuse(corals));
  lay(x, 'glow', fuse(tips));
}

/** The temple: the palace over its far wall, the gardens and weed along its walls, coral grown up its sides. */
function temple(x: RoomCtx): void {
  palace(x);
  const W = x.half - 0.5;
  const [corals, tips]: G[][] = [[], []];
  for (let k = 0; k < 14; k++) {
    const side = k % 2 ? 1 : -1;
    const v = -W + 3 + (k >> 1) * 6.4 + hash(k, 1) * 2;
    if (v > W - 3) continue;
    const e = efflorescence(side * (W - 1.0 - hash(k, 2) * 0.6), 0, v, 2.2 + hash(k, 3) * 2.2, k * 5);
    corals.push(e.body);
    tips.push(e.tips);
    weed(x, side * (W - 0.4), v + 2.6, 4.5 + hash(k, 4) * 4, k);
    weed(x, side * (W - 0.7), v + 3.4, 3 + hash(k, 5) * 3, k + 20);
  }
  lay(x, 'trim', fuse(corals));
  lay(x, 'glow', fuse(tips));
  alongWalls(x, 2.6, (s, _w, k) => crust(s, 0.4 + hash(k, s) * 3.5, 1.4, 5, k * 3), 'trim', { edge: 1, door: 3 });
}

/** A drowned room: leprous crusts on its walls, a cold phosphorescence in patches, weed hanging from its vault and swaying. */
const drowned = (extra?: (x: RoomCtx) => void): RoomOwnFn => (x) => {
  alongWalls(x, 1.9, (s, _w, k) => (hash(s, k, x.r.x) > 0.55 ? crust(s, 0.3 + hash(k, s) * 3.2, 1.2, 4, k + Math.round(x.r.z)) : null), 'trim', { edge: x.r.def.kind === 'corridor' ? 2.1 : 1.3, door: 3, yields: true }); // (2026-12-22: none half in a doorway or grown through a buttress's corner)
  alongWalls(x, 2.3, (s, w, k) => {
    if (hash(k, s, 4) <= 0.5) return null;
    const r = 0.3 + hash(s, k) * 0.5;
    const patch = wash(r * 1.7, r, s, 0.4 + hash(k, 2) * 2.5, 0.035, [0.4, 0.66, 0.62], k + s, { strength: 0.4 });
    return fitWallPatch(patch, w.s0, w.s1);
  }, 'trim', { edge: 0.8, door: 2.2 });
  const H = x.top - x.floor;
  const lane = x.r.def.kind === 'corridor' ? 1.7 : x.half - 1.5;
  for (let k = 0; k < (x.r.def.kind === 'hall' ? 8 : 4); k++) {
    const [u, v] = [(hash(k, x.r.x, 1) - 0.5) * 2 * lane, (hash(k, x.r.z, 2) - 0.5) * 2 * (x.half - 1.5)];
    const g: G[] = [];
    const len = 1.2 + hash(k, 3) * 1.3;
    for (let j = 0; j < 4; j++) g.push(bx(0.12, len / 4 + 0.03, 0.02, u + Math.sin(j + k) * 0.05, H - (j + 1) * (len / 4), v, WEED));
    lay(x, 'cloth', moved(fuse(g), { pivot: [u, H, v], axis: [1, 0, 0.5], swing: 0.05, rate: 0.4, phase: k * 1.7 }));
  }
  extra?.(x);
};

/** The spawning pools: clutches of eggs on the walls, each glowing faintly, and the coral about them. */
function nursery(x: RoomCtx): void {
  alongWalls(x, 1.8, (s, _w, k) => {
    const g: G[] = [];
    for (let j = 0; j < 9; j++) g.push(ball(0.09 + hash(j, k) * 0.06, s + (hash(j, k, 1) - 0.5) * 0.9, 0.5 + hash(j, k, 2) * 1.2, 0.12, [0.32, 0.5, 0.42], 1, 0));
    return fuse(g);
  }, 'shine', { edge: 0.8, door: 2.2 });
}

/** The reliquary: the regalia of the Deep Ones on shelves of stone, tiaras, armlets and pectorals of the whitish gold. */
function reliquary(x: RoomCtx): void {
  alongWalls(x, 1.6, (s, _w, k) => {
    const g: G[] = [bx(1.3, 0.12, 0.38, s, 1.3, 0.19, BASALT)];
    if (k % 3 === 0) g.push(tint(new THREE.LatheGeometry([[0.12, 0], [0.13, 0.05], [0.1, 0.2], [0.03, 0.28], [0.02, 0.27], [0.09, 0.19], [0.12, 0.05], [0.11, 0]].map(([r, h]) => new THREE.Vector2(r!, h!)), 12).scale(1, 1, 0.6).translate(s, 1.42, 0.2), GOLD));
    else if (k % 3 === 1) g.push(tint(new THREE.TorusGeometry(0.08, 0.02, 5, 12).rotateX(Math.PI / 2).translate(s - 0.2, 1.44, 0.2), GOLD), tint(new THREE.TorusGeometry(0.07, 0.02, 5, 12).rotateX(Math.PI / 2).translate(s + 0.25, 1.44, 0.22), GOLD));
    else g.push(tint(new THREE.CircleGeometry(0.18, 10).translate(s, 1.7, 0.03), GOLD), tint(new THREE.TorusGeometry(0.18, 0.02, 4, 12).translate(s, 1.7, 0.04), [GOLD[0] * 0.8, GOLD[1] * 0.8, GOLD[2] * 0.8]));
    return fuse(g);
  }, 'trim', { edge: 0.9 });
}

/** The causeway's reliefs: the fishes and the frog-like beings, squat, in panels along its walls (the friezes of the Order's hall). */
function reliefs(x: RoomCtx): void {
  alongWalls(x, 2.2, (s, _w, k) => {
    const g: G[] = [bx(1.9, 1.3, 0.06, s, 1.4, 0.04, [BASALT[0] * 1.1, BASALT[1] * 1.1, BASALT[2] * 1.05])];
    if (k % 2) { // a fish
      g.push(tint(new THREE.SphereGeometry(0.3, 10, 6).scale(1.8, 0.8, 0.3).translate(s, 2.05, 0.1), [0.3, 0.36, 0.36]), tint(new THREE.ConeGeometry(0.22, 0.36, 3).rotateZ(Math.PI / 2).translate(s + 0.66, 2.05, 0.1), [0.3, 0.36, 0.36]));
    } else { // a frog-thing squatting, its head too large, its arms long
      g.push(tint(new THREE.SphereGeometry(0.3, 10, 6).scale(1, 1.1, 0.35).translate(s, 1.85, 0.1), [0.3, 0.36, 0.36]), tint(new THREE.SphereGeometry(0.26, 10, 6).scale(1.3, 0.8, 0.35).translate(s, 2.3, 0.11), [0.32, 0.38, 0.38]));
      for (const e of [-1, 1]) g.push(rod([s + e * 0.2, 2.0, 0.1], [s + e * 0.5, 1.6, 0.1], 0.06, 0.04, 5, [0.3, 0.36, 0.36]), rod([s + e * 0.15, 1.6, 0.1], [s + e * 0.42, 1.48, 0.1], 0.08, 0.05, 5, [0.3, 0.36, 0.36]));
    }
    return fuse(g);
  }, 'trim', { edge: 1 });
}

/** The ossuary's dead: those the city took, bones heaped at the walls' feet with their bits of gold still on them. */
function ossuary(x: RoomCtx): void {
  alongWalls(x, 1.6, (s, _w, k) => {
    const g: G[] = [];
    for (let j = 0; j < 18; j++) { // a heap against the wall: each course of it narrower and shorter than the one it lies on (2026-12-22: ten strewn in the air of one)
      const [row, m] = j < 7 ? [0, j] : j < 12 ? [1, j - 7] : j < 16 ? [2, j - 12] : [3, j - 16];
      const [wide, z, a] = [0.5 - row * 0.1, 0.08 + (m + 0.5) * (0.42 - row * 0.09) / (7 - row * 1.6), (hash(j, k, 4) - 0.5) * 0.5];
      const c = s + (hash(j, k) - 0.5) * wide * 0.5;
      g.push(rod([c - wide * 0.8, 0.03 + row * 0.055, z - a * 0.12], [c + wide * 0.8, 0.03 + row * 0.055, z + a * 0.12], 0.03, 0.025, 5, BONE));
    }
    g.push(ball(0.11, s, 0.34, 0.2, BONE, 1.1));
    if (k % 3 === 0) g.push(tint(new THREE.TorusGeometry(0.06, 0.015, 4, 10).rotateX(1.35).translate(s + 0.2, 0.03, 0.62), GOLD));
    return fuse(g);
  }, 'trim', { edge: 0.6, door: 2 });
}

export const YHANTHLEI_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'yhanthlei/temple': temple,
  'yhanthlei/mouth': drowned(),
  'yhanthlei/sink': drowned(),
  'yhanthlei/drowned': drowned(),
  'yhanthlei/cells': drowned(),
  'yhanthlei/pits': drowned(),
  'yhanthlei/nursery': drowned(nursery),
  'yhanthlei/reliquary': drowned(reliquary),
  'yhanthlei/ossuary': drowned(ossuary),
  'yhanthlei/cells_deep': drowned(),
  'yhanthlei/oubliette': drowned(ossuary),
  'yhanthlei/undertow': drowned(),
  'yhanthlei/causeway': drowned(reliefs),
  'yhanthlei/sluice': drowned(),
};

// ---------------------------------------------------------------- the temple's set pieces

/** A brachiate efflorescence standing free on the temple's floor, tall as a man and more, its tips alight. */
function efflorescencePiece(p: Prop): Piece[] {
  const e = efflorescence(0, 0, 0, p.h, p.seed);
  const foot = crust(0, 0.15, p.w * 1.2, 7, p.seed);
  return [{ mat: 'bone', geo: fuse([e.body, foot]) }, { mat: 'glow', geo: e.tips }];
}

export const YHANTHLEI_SHAPES: Readonly<Record<string, ShapeFn>> = {
  wa_yh_efflor: efflorescencePiece,
};

void cy;

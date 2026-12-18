/**
 * Sentinel Hill (2026-12-13; "The Dunwich Horror"): what is built into its rooms and the pieces of its summit's set. The tale's hill: "the
 * tall stone pillars" in their rough ring on its crown about "the great table-like rock", the bonfires the Whateleys lit there on May-Eve
 * and Hallowmass and the ash and the bones of what they burned, and the Horror's way up it: "a broad swath... the bushes and saplings
 * crushed and bent", its prints "as large as a barrel-head". The rooms below the crown are the hill's own flank: the grey rock, lichen,
 * cup-marks, old fire-pits, dead oaks standing on the crags above the paths. Render only.
 */

import { fitWallPatch } from '../wallWash';
import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';
import type { RoomCtx, RoomOwnFn } from '../roomOwn';
import type { ShapeFn } from './types';
import { BONE, SOOT, ball, bar, fuse, hash, lay, rod, rough, turn, type G, type P3 } from './wakingAKit';
import { onSide, stops, wallsOf, type Seg } from './wakingARoom';

const ROCK: Rgb = [0.5, 0.5, 0.46];
const LICHEN: Rgb = [0.5, 0.52, 0.34];
const CHAR: Rgb = [0.09, 0.075, 0.065];
const ASH: Rgb = [0.34, 0.32, 0.3];
const DEADWOOD: Rgb = [0.3, 0.27, 0.24];
const CRUSHED: Rgb = [0.26, 0.24, 0.16];

type Group = Parameters<typeof lay>[1];

function alongWalls(x: RoomCtx, step: number, fn: (s: number, w: Seg, k: number) => G | null, group: Group, o: { edge?: number; door?: number } = {}): void {
  const out: G[] = [];
  let k = 0;
  for (const w of wallsOf(x)) for (const s of stops(x, w, step, o.edge, o.door)) {
    const g = fn(s, w, k++);
    if (g) out.push(onSide(g, w.side, w.inner));
  }
  if (out.length) lay(x, group, fuse(out));
}

/** Lichen in grey-green crusts on the rock walls, and the cup-marks pecked into it long before the Whateleys. */
function lichen(x: RoomCtx): void {
  alongWalls(x, 1.7, (s, w, k) => {
    const g: G[] = [];
    for (let j = 0; j < 3; j++) if (hash(k, j, s) > 0.4) g.push(tint(new THREE.CircleGeometry(0.2 + hash(j, k) * 0.45, 7).scale(1.4, 1, 1).translate(s + (hash(k, j * 2) - 0.5) * 1.2, 0.4 + hash(j * 3, k) * 3.6, 0.035), [LICHEN[0] * (0.8 + hash(j, 1) * 0.3), LICHEN[1], LICHEN[2]]));
    if (hash(s, k, 9) > 0.7) for (let j = 0; j < 5; j++) g.push(tint(new THREE.CircleGeometry(0.05 + hash(j, k, 3) * 0.04, 8).translate(s + (j - 2) * 0.17, 1.1 + hash(j, k, 4) * 0.4, 0.034), [0.16, 0.16, 0.15]));
    return g.length ? fitWallPatch(fuse(g), w.s0, w.s1) : null;
  }, 'trim', { edge: 0.6, door: 2.1 });
}

/** An old fire-pit: a ring of blackened stones about its ash, charred logs fallen in; lit, the Hallowmass fire burning in it. */
function firePit(u: number, v: number, r: number, seed: number): { stones: G; ash: G } {
  const stones: G[] = [];
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2 + hash(k, seed) * 0.3;
    stones.push(tint(rough(new THREE.IcosahedronGeometry(0.16 + hash(seed, k) * 0.1, 0), 0.04, k + seed).scale(1.3, 0.7, 1).translate(u + Math.cos(a) * r, 0.08, v + Math.sin(a) * r), hash(k, 2) > 0.5 ? CHAR : [0.3, 0.29, 0.27]));
  }
  const ash: G[] = [tint(new THREE.CircleGeometry(r * 0.92, 12).rotateX(-Math.PI / 2).translate(u, 0.035, v), ASH)];
  for (let k = 0; k < 4; k++) {
    const a = hash(k, seed + 3) * Math.PI;
    ash.push(rod([u - Math.cos(a) * r * 0.7, 0.07, v - Math.sin(a) * r * 0.7], [u + Math.cos(a) * r * 0.6, 0.12, v + Math.sin(a) * r * 0.6], 0.07, 0.05, 6, CHAR));
  }
  return { stones: fuse(stones), ash: fuse(ash) };
}

/** Bones of the cattle Old Whateley bought and the hill had: long bones, ribs, a skull with its horn cores. */
function bones(u: number, v: number, spread: number, n: number, seed: number): G {
  const out: G[] = [];
  for (let k = 0; k < n; k++) {
    const [bu, bv, a] = [u + (hash(k, seed) - 0.5) * spread, v + (hash(seed, k) - 0.5) * spread, hash(k, seed + 1) * Math.PI];
    const len = 0.2 + hash(k, seed + 2) * 0.35;
    out.push(rod([bu - Math.cos(a) * len, 0.05, bv - Math.sin(a) * len], [bu + Math.cos(a) * len, 0.06, bv + Math.sin(a) * len], 0.035, 0.03, 5, [BONE[0] * 0.9, BONE[1] * 0.88, BONE[2] * 0.82]));
  }
  out.push(ball(0.16, u, 0.12, v, BONE, 0.8), rod([u - 0.12, 0.16, v], [u - 0.34, 0.3, v + 0.1], 0.04, 0.015, 5, BONE), rod([u + 0.12, 0.16, v], [u + 0.34, 0.3, v + 0.1], 0.04, 0.015, 5, BONE));
  return fuse(out);
}

/** A dead oak, its bark gone grey, limbs forking: stood with its foot at (u, y, v). */
function deadOak(u: number, y: number, v: number, h: number, seed: number): G {
  const out: G[] = [];
  const grow = (a: P3, dir: P3, len: number, r: number, depth: number): void => {
    const b: P3 = [a[0] + dir[0] * len, a[1] + dir[1] * len, a[2] + dir[2] * len];
    out.push(rod(a, b, r, r * 0.66, 6, [DEADWOOD[0] * (0.9 + depth * 0.04), DEADWOOD[1], DEADWOOD[2]]));
    if (depth >= 3 || r < 0.03) return;
    for (let k = 0; k < 2 + (hash(depth, seed) > 0.6 ? 1 : 0); k++) {
      const [ax, az] = [Math.cos(hash(k, depth, seed) * Math.PI * 2), Math.sin(hash(k, depth, seed) * Math.PI * 2)];
      const d: P3 = [dir[0] * 0.5 + ax * 0.7, dir[1] * 0.5 + 0.35, dir[2] * 0.5 + az * 0.7];
      const l = Math.hypot(d[0], d[1], d[2]);
      grow(b, [d[0] / l, d[1] / l, d[2] / l], len * 0.62, r * 0.6, depth + 1);
    }
  };
  grow([u, y, v], [0.08, 1, 0.04], h * 0.45, h * 0.045, 0);
  return fuse(out);
}

/** The Horror's swath: saplings and brush crushed flat and splintered either side of its way, and its prints, each as large as a barrel-head. */
function swath(x: RoomCtx, v0: number, v1: number, width: number): void {
  const [flat, prints]: G[][] = [[], []];
  for (let v = v0, k = 0; v < v1; v += 0.55, k++) {
    for (const side of [-1, 1]) {
      const u = side * (width * 0.5 + hash(k, side) * width * 0.4);
      const a = Math.PI / 2 + side * (0.3 + hash(k, side + 3) * 0.5); // laid over, away from the way it went
      const len = 0.8 + hash(side, k) * 1.4;
      flat.push(rod([u, 0.06, v], [u + Math.cos(a) * len * side, 0.08 + hash(k, 9) * 0.05, v + Math.sin(a) * len], 0.04, 0.015, 5, hash(k, side, 5) > 0.5 ? CRUSHED : DEADWOOD));
      if (hash(k, side, 7) > 0.6) flat.push(rod([u, 0.02, v], [u + 0.02, 0.45, v + 0.03], 0.05, 0.03, 5, DEADWOOD)); // the snapped stump it was
    }
  }
  for (let k = 0; v0 + k * 1.9 < v1; k++) {
    const [u, v] = [(k % 2 ? 0.9 : -0.9) + (hash(k, 11) - 0.5) * 0.4, v0 + k * 1.9];
    prints.push(tint(new THREE.CircleGeometry(0.42, 12).scale(1, 1.25, 1).rotateX(-Math.PI / 2).translate(u, 0.032, v), [0.12, 0.1, 0.08]));
    prints.push(tint(new THREE.TorusGeometry(0.44, 0.05, 4, 14).scale(1, 1.25, 1).rotateX(-Math.PI / 2).translate(u, 0.04, v), [0.3, 0.27, 0.22]));
  }
  lay(x, 'beam', fuse(flat));
  lay(x, 'trim', fuse(prints));
}

/** The summit: the swath the Horror crushed up from the way in, the old fires about the rim, the bones by the table-stone. */
function summit(x: RoomCtx): void {
  swath(x, -x.half + 1, -6, 3.2);
  const [stones, ash]: G[][] = [[], []];
  const R = x.half - 3.2;
  for (let k = 0; k < 7; k++) {
    const a = Math.PI * 0.18 + (k / 6) * Math.PI * 1.64; // round the rim, none on the way in
    const [u, v] = [Math.sin(a) * R, -Math.cos(a) * R];
    const p = firePit(u, v, 0.9, k);
    stones.push(p.stones);
    ash.push(p.ash);
    // (every other one still burns: data/hallSetsEarth.ts stands wa_sen_embers in it, a dressing's light being a fire only where the kit keeps flames)
  }
  lay(x, 'trim', fuse(stones));
  lay(x, 'beam', fuse(ash));
  lay(x, 'trim', fuse([bones(9, 16, 3.2, 14, 1), bones(-7, 18, 2.6, 10, 2), bones(15, 9, 2.2, 8, 3)]));
  lichen(x);
}

/** A flank room: lichen and cup-marks on its rock, an old fire-pit, a few bones; on a corridor's crags, dead oaks against the sky. */
const flank = (o: { pit?: readonly [number, number]; bones?: readonly [number, number]; oaks?: boolean } = {}): RoomOwnFn => (x) => {
  lichen(x);
  if (o.pit) {
    const p = firePit(o.pit[0], o.pit[1], 0.8, Math.round(x.r.x));
    lay(x, 'trim', p.stones);
    lay(x, 'beam', p.ash);
  }
  if (o.bones) lay(x, 'trim', bones(o.bones[0], o.bones[1], 2, 9, Math.round(x.r.z)));
  if (o.oaks && x.r.def.kind === 'corridor') {
    const trees: G[] = [];
    for (const [u, v] of [[-5.2, -5], [5.4, 4.8], [-4.8, 5.6], [5, -5.4]] as const) if (hash(u, v, x.r.x) > 0.4) trees.push(deadOak(u, 6, v, 7 + hash(v, u) * 4, Math.round(u * 10 + x.r.x)));
    if (trees.length) lay(x, 'beam', fuse(trees));
  }
};

/** The barrow: its walls faced with rough slabs, a lintel over each bay, the bones of the old burials in them. */
function barrow(x: RoomCtx): void {
  alongWalls(x, 2.2, (s, _w, k) => fuse([
    turn(tint(rough(new THREE.BoxGeometry(1.0, 2.2, 0.3, 2, 3, 1), 0.04, k).translate(s - 0.55, 1.1, 0.15), [ROCK[0] * 0.9, ROCK[1] * 0.9, ROCK[2] * 0.88]), [s - 0.55, 0, 0.15], 0, 0, (hash(k, 1) - 0.5) * 0.06),
    turn(tint(rough(new THREE.BoxGeometry(1.0, 2.0, 0.3, 2, 3, 1), 0.04, k + 9).translate(s + 0.55, 1.0, 0.15), [ROCK[0] * 0.84, ROCK[1] * 0.84, ROCK[2] * 0.82]), [s + 0.55, 0, 0.15], 0, 0, (hash(k, 2) - 0.5) * 0.06),
    tint(rough(new THREE.BoxGeometry(2.3, 0.45, 0.45, 3, 1, 1), 0.05, k + 4).translate(s, 2.45, 0.22), [0.44, 0.44, 0.4]),
  ]), 'trim', { edge: 1.2 });
  lay(x, 'trim', fuse([bones(-5.5, 5.5, 1.6, 8, 5), bones(5.5, -4.5, 1.4, 6, 6)]));
}

export const SENTINEL_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'sentinel_hill/summit': summit,
  'sentinel_hill/path': (x) => { lichen(x); swath(x, -x.half + 0.5, x.half - 0.5, 1.6); },
  'sentinel_hill/crown': (x) => { flank({ oaks: true })(x); swath(x, -x.half + 0.5, x.half - 0.5, 1.6); },
  'sentinel_hill/terrace': flank({ pit: [4.5, 4.5] }),
  'sentinel_hill/hollow': flank({ oaks: true, bones: [0, 4] }),
  'sentinel_hill/barrow': barrow,
  'sentinel_hill/ledge': flank({ oaks: true }),
  'sentinel_hill/lookout': flank({ pit: [-4, 4.5], bones: [4, 5] }),
  'sentinel_hill/circle': flank({ bones: [4.5, -4.5] }),
  'sentinel_hill/altar': flank({ pit: [0, 5], bones: [-4, 4] }),
  'sentinel_hill/standing': flank({ oaks: true }),
  'sentinel_hill/stones': flank({ oaks: true, bones: [0, -4] }),
};

// ---------------------------------------------------------------- the summit's set pieces

const piece = (g: G, mat: Piece['mat']): Piece => ({ mat, geo: g });

/** One of "the tall stone pillars" of the hill's crown: rough-hewn, taller than three men, leaning a little, lichened, its top broken. */
function pillar(p: Prop): Piece[] {
  const h = p.h;
  const w = p.w;
  const tone: Rgb = p.set?.tint ? [p.set.tint[0] * 0.9, p.set.tint[1] * 0.9, p.set.tint[2] * 0.88] : ROCK;
  const g = new THREE.BoxGeometry(w * 1.5, h, w * 1.1, 3, 8, 2).translate(0, h / 2, 0);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) { // tapering and twisting a little up its height, its top cut aslant
    const t = pos.getY(i) / h;
    const k = 1 - t * 0.28;
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
    if (t > 0.99) pos.setY(i, pos.getY(i) - (pos.getX(i) / w + 0.5) * 0.35);
  }
  g.computeVertexNormals();
  const stone = rough(tint(g, tone), w * 0.09, p.seed);
  turn(stone, [0, 0, 0], (hash(p.seed, 1) - 0.5) * 0.05, 0, (hash(p.seed, 2) - 0.5) * 0.06);
  const crust: G[] = [];
  for (let k = 0; k < 6; k++) crust.push(tint(rough(new THREE.SphereGeometry(0.25 + hash(k, p.seed) * 0.3, 6, 4), 0.05, k).scale(1, 0.6, 0.25).translate((hash(k, 3) - 0.5) * w, 0.6 + hash(k, 4) * h * 0.7, w * 0.52), LICHEN));
  return [piece(stone, 'rock'), piece(fuse(crust), 'stone')];
}

/** The May-Eve bonfire built up beside the table-stone: a cone of split logs about a core of brush, burning high. */
function pyre(p: Prop): Piece[] {
  const [r, h] = [p.w, p.h];
  const logs: G[] = [];
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2 + hash(k, p.seed) * 0.2;
    const lean = 0.45 + hash(p.seed, k) * 0.2;
    logs.push(rod([Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(a) * r * (1 - lean), h * (0.8 + hash(k, 2) * 0.2), Math.sin(a) * r * (1 - lean)], 0.09, 0.07, 6, k % 3 ? CHAR : [0.3, 0.22, 0.15]));
  }
  for (let k = 0; k < 8; k++) {
    const a = hash(k, 7) * Math.PI * 2;
    logs.push(rod([Math.cos(a) * r * 1.2, 0.06, Math.sin(a) * r * 1.2], [Math.cos(a + 0.6) * r * 0.6, 0.12, Math.sin(a + 0.6) * r * 0.6], 0.08, 0.07, 6, CHAR));
  }
  const ash = tint(new THREE.CircleGeometry(r * 1.45, 16).rotateX(-Math.PI / 2).translate(0, 0.03, 0), ASH);
  const embers = tint(new THREE.ConeGeometry(r * 0.55, h * 0.5, 8).translate(0, h * 0.25, 0), [0.7, 0.3, 0.1]);
  return [piece(fuse(logs), 'wood'), piece(ash, 'stone'), piece(embers, 'glow'), { mat: 'glow', light: 'fire', at: [0, h * 0.6, 0], flame: 3.2, halo: 2.2 }];
}

/** A rim fire still burning low in its old ring of stones (the ring is the summit's own): a heap of coals and three brands across it. */
function embers(p: Prop): Piece[] {
  const r = p.w;
  const coals: G[] = [];
  for (let k = 0; k < 14; k++) {
    const [a, d] = [hash(k, p.seed) * Math.PI * 2, Math.sqrt(hash(p.seed, k, 2)) * r * 0.7];
    coals.push(rough(tint(new THREE.SphereGeometry(0.07 + hash(k, 3) * 0.06, 5, 3), hash(k, 4) > 0.4 ? [0.9, 0.36, 0.1] : [0.5, 0.16, 0.06]).scale(1, 0.6, 1).translate(Math.cos(a) * d, 0.05, Math.sin(a) * d), 0.02, k));
  }
  const brands: G[] = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + hash(p.seed, 9) * 2;
    brands.push(rod([Math.cos(a) * r * 0.95, 0.04, Math.sin(a) * r * 0.95], [Math.cos(a + 0.3) * r * 0.1, 0.22, Math.sin(a + 0.3) * r * 0.1], 0.06, 0.05, 6, CHAR));
  }
  return [piece(fuse(coals), 'glow'), piece(fuse(brands), 'wood'), { mat: 'glow', light: 'fire', at: [0, 0.3, 0], flame: 1.5, halo: 1.4 }];
}

export const SENTINEL_SHAPES: Readonly<Record<string, ShapeFn>> = {
  wa_sen_pillar: pillar,
  wa_sen_pyre: pyre,
  wa_sen_embers: embers,
};

void SOOT;
void bar;

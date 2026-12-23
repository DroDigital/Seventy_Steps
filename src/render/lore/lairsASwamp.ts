/**
 * The tomb in the swamp ("The Statement of Randolph Carter", 1919; 2026-12-12): "an ancient cemetery; so ancient that I trembled at
 * the manifold signs of immemorial years", in "a deep, damp hollow, overgrown with rank grass, moss, and curious creeping weeds", near
 * Big Cypress Swamp, under "the waning crescent moon"; the slab they lifted, "the stone steps" going down into the black, and the
 * wire of the portable telephone Harley Warren took down with him and on which Carter heard him to the end: "Carter! It's terrible —
 * monstrous — unbelievable!" ... "YOU FOOL, WARREN IS DEAD!" The set pieces (`SHAPES`) and the rooms' own builders (`ROOMS`).
 * Render only.
 */

import { fitWallPatch, wallWash } from '../wallWash';
import type { RoomOwnFn } from '../roomOwn';
import type { Rgb } from '../palette';
import { BONE, IRON, OAK, bx, chain, cone, cy, gather, k, lathe, loc, lying, merged, rnd, sp, tube, spans, stairAt, type G, type Frame, type Loc, type V3 } from './lairsAKit';
import { blot, bones, skull, wallBlot } from './lairsAParts';
import type { ShapeFn } from './types';

const SLIME: Rgb = [0.24, 0.3, 0.18];
const MOSS: Rgb = [0.3, 0.36, 0.2];
const CYPRESS: Rgb = [0.24, 0.2, 0.16];
const WIRE: Rgb = [0.12, 0.11, 0.1];
const WATER: Rgb = [0.06, 0.08, 0.07];
const LICHEN: Rgb = [0.5, 0.52, 0.42];
const BAKELITE: Rgb = [0.08, 0.07, 0.06];

/** The wire as it lies: from point to point along the floor or the steps, a little slack between. */
export function wire(pts: readonly V3[]): G {
  const g: G[] = [];
  for (let i = 0; i + 1 < pts.length; i++) g.push(tube(pts[i]!, pts[i + 1]!, 0.012, WIRE, 3));
  return merged(g);
}

/** The portable telephone at the head of the stair: its oak box with the crank, the receiver on its hook, the great reel the wire paid out from. */
const telephone: ShapeFn = (p) => {
  const s = p.h / 1.1;
  const wood: G[] = [bx(0.42 * s, 0.32 * s, 0.26 * s, -0.3 * s, 0.16 * s, 0, k(OAK, 1.1)), bx(0.44 * s, 0.03, 0.28 * s, -0.3 * s, 0.335 * s, 0, k(OAK, 0.9))];
  for (const e of [-1, 1]) wood.push(bx(0.06, 0.9 * s, 0.06, 0.25 * s, 0.45 * s, e * 0.3 * s, k(OAK, 0.8)), bx(0.06, 0.06, 0.7 * s, 0.25 * s, 0.03, e * 0.2 * s, k(OAK, 0.8)));
  const metal: G[] = [lying(0.03, 0.66 * s, 0.25 * s, 0.85 * s, 0, IRON, 'z', 8), lying(0.035 * s, 0.1, -0.08 * s, 0.22 * s, 0.13 * s, IRON, 'z', 6), tube([-0.08 * s, 0.22 * s, 0.18 * s], [-0.08 * s, 0.12 * s, 0.22 * s], 0.012, IRON, 4), sp(0.03 * s, -0.08 * s, 0.11 * s, 0.24 * s, BAKELITE, 1, 1, 1, 5)];
  metal.push(bx(0.06 * s, 0.1 * s, 0.03, -0.5 * s, 0.26 * s, 0.14 * s, IRON)); // the hook
  const reel: G[] = [lying(0.32 * s, 0.04, 0.25 * s, 0.85 * s, -0.22 * s, k(OAK, 0.7), 'z', 14), lying(0.32 * s, 0.04, 0.25 * s, 0.85 * s, 0.22 * s, k(OAK, 0.7), 'z', 14), lying(0.2 * s, 0.4 * s, 0.25 * s, 0.85 * s, 0, WIRE, 'z', 12)];
  const phone: G[] = [tube([-0.5 * s, 0.32 * s, 0.17 * s], [-0.5 * s, 0.32 * s, 0.17 * s + 0.01], 0.01, IRON, 3), lathe([[0.02, 0], [0.04, 0.02], [0.03, 0.14], [0.05, 0.18]], -0.5 * s, 0.14 * s, 0.17 * s, BAKELITE, 8)];
  const lines = wire([[-0.3 * s, 0.25 * s, -0.13 * s], [0, 0.04, -0.2 * s], [0.25 * s, 0.6 * s, -0.05 * s]]);
  return gather({ wood: [...wood, ...reel.slice(0, 2)], metal: [...metal, ...phone, reel[2]!, lines] });
};

/** Warren's electric lantern where he set it down: its black case, its lens still burning, a pick and a spade fallen by it. */
const lantern: ShapeFn = (p) => {
  const s = p.h / 0.5;
  const metal: G[] = [bx(0.22 * s, 0.3 * s, 0.2 * s, 0, 0.15 * s, 0, [0.12, 0.12, 0.12]), tube([-0.08 * s, 0.3 * s, 0], [0, 0.42 * s, 0], 0.012, IRON, 4), tube([0.08 * s, 0.3 * s, 0], [0, 0.42 * s, 0], 0.012, IRON, 4)];
  metal.push(bx(0.06, 0.04, 0.5, 0, 0, 0, k(IRON, 1.1)).rotateY(0.4).translate(0.5 * s, 0.03, 0.1), bx(0.25, 0.32, 0.03, 0, 0, 0, k(IRON, 1.2)).rotateX(-Math.PI / 2 + 0.05).translate(0.3 * s, 0.035, 0.7));
  const wood = [tube([-0.5 * s, 0.03, -0.3], [0.4, 0.04, -0.8], 0.025, OAK, 5), tube([0.3 * s, 0.03, 0.55], [0.3 * s + 0.6, 0.04, 1.4], 0.022, OAK, 5)];
  const lens = [lying(0.07 * s, 0.03, 0, 0.17 * s, 0.1 * s + 0.01, [1, 0.9, 0.7], 'z', 10)];
  return gather({ metal, wood, glow: lens }, [{ mat: 'glow', light: 'lamp', at: [0, 0.2 * s, 0.25 * s], flame: 0 }]);
};

/** The way down into what lay below: a breach in the vault's floor at the foot of its far wall, cyclopean blocks fallen in about it, roots, and the black. */
const breach: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const stone: G[] = [];
  const st = (c: number) => k([0.36, 0.38, 0.32], c);
  stone.push(bx(w * 2 - 0.04, 0.4, 0.8, 0, 0.2, -d + 0.4, st(0.8)), bx(0.9, h * 0.85, d * 1.6, -w + 0.45, h * 0.425, 0, st(0.9)), bx(0.9, h * 0.6, d * 1.6, w - 0.45, h * 0.3, 0, st(0.85)));
  stone.push(bx(w * 2 + 0.4, 0.7, d * 1.8, 0, 0, 0, st(0.75)).rotateZ(0.06).translate(0, h * 0.85 + 0.25, 0)); // the lintel, cracked and sunk at one end
  for (let i = 0; i < 8; i++) stone.push(bx(0.7 + 0.5 * rnd(p.seed, i), 0.4 + 0.3 * rnd(p.seed, i + 4), 0.6 + 0.4 * rnd(p.seed, i + 8), (rnd(p.seed, i + 12) - 0.5) * w * 2.4, 0.2 + 0.15 * (i % 2), d * (0.5 + 0.6 * rnd(p.seed, i + 16)), st(0.7 + 0.3 * rnd(p.seed, i + 20))).rotateY(rnd(p.seed, i + 24) - 0.5));
  // the black: a shaft going down under the lintel, steps worn into its lip
  const black = [bx(w * 2 - 1.9, h * 0.85 - 0.1, 0.05, 0, (h * 0.85) / 2, -d * 0.2, [0.01, 0.01, 0.012]), bx(w * 2 - 1.9, 0.05, d * 1.2, 0, 0.04, 0, [0.015, 0.015, 0.015])];
  for (let i = 0; i < 4; i++) black.push(bx(w * 2 - 2.0, 0.12, 0.35, 0, 0.12 - i * 0.04, d * 0.55 - i * 0.35, st(0.5 - 0.1 * i)));
  // the roots of the swamp's cypresses forced down through it
  const roots: G[] = [];
  for (let i = 0; i < 7; i++) {
    const x = (rnd(p.seed, i + 30) - 0.5) * w * 1.8;
    roots.push(tube([x, h * 0.95, d * 0.3], [x + (rnd(p.seed, i + 40) - 0.5) * 0.8, h * 0.4, d * 0.6], 0.08, CYPRESS, 5, 0.04), tube([x + (rnd(p.seed, i + 40) - 0.5) * 0.8, h * 0.4, d * 0.6], [x + (rnd(p.seed, i + 50) - 0.5), 0.05, d + 0.2], 0.04, CYPRESS, 4, 0.015));
  }
  // and the wire, out of the room and over the lip, down into it
  const wr = wire([[0, 0.02, d + 1.5], [w * 0.1, 0.1, d * 0.6], [w * 0.15, 0.12, 0], [w * 0.1, 0.02, -d * 0.15]]);
  const glow = [bx(w * 2 - 2.0, 0.04, 0.3, 0, 0.02, -d * 0.05, [0.3, 0.34, 0.22])]; // a faint phosphor down there
  return gather({ rock: stone, stone: black, wood: roots, metal: [wr], glow });
};

/** The slab they lifted with their crowbar, stood on its end against the grave's lip, lichened and old beyond reckoning. */
const slab: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const stone = [bx(w * 2, h, d * 2, 0, h / 2, 0, k([0.46, 0.46, 0.42], 0.9)).rotateX(-0.18).translate(0, 0, -0.2)];
  const lichen: G[] = [];
  for (let i = 0; i < 7; i++) lichen.push(wallBlot(0.15 + 0.2 * rnd(p.seed, i), (rnd(p.seed, i + 3) - 0.5) * w * 1.6, h * 0.15 + h * 0.75 * rnd(p.seed, i + 6), -d - 0.01 - 0.004 * i, k(LICHEN, 0.7 + 0.3 * rnd(p.seed, i + 9)), p.seed + i).rotateY(Math.PI).rotateX(-0.18).translate(0, 0, -0.2));
  const bar = [tube([w * 0.8, 0, d + 0.6], [w * 0.5, 1.0, d + 0.1], 0.025, IRON, 5)];
  return gather({ stone, leaf: lichen, metal: bar });
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = { swp_telephone: telephone, swp_lantern: lantern, swp_breach: breach, swp_slab: slab };

/** Spanish moss and roots hanging from the vault in beards, stirring a little in the swamp's breath. */
function beards(F: Frame, top: number, pts: readonly (readonly [number, number])[], seed: number): void {
  pts.forEach(([x, z], i) => {
    const g: G[] = [];
    for (let j = 0; j < 6; j++) {
      const [dx, dz] = [(rnd(seed, i * 7 + j) - 0.5) * 0.7, (rnd(seed, i * 5 + j) - 0.5) * 0.7];
      const len = 0.6 + 1.4 * rnd(seed, i * 3 + j);
      g.push(tube([x + dx, top, z + dz], [x + dx * 1.3, top - len, z + dz * 1.3], 0.02, k(MOSS, 0.6 + 0.4 * rnd(seed, j + i)), 3, 0.006));
    }
    F.mov('cloth', { pivot: [x, top, z], axis: [1, 0, 0.5], swing: 0.04, rate: 0.5 + 0.2 * rnd(seed, i), phase: i * 1.1 }, ...g);
  });
}

/** Slime and damp down a wall: the water's line, green-black blots, a weep. */
function damp(F: Frame, z: number, a: number, b: number, line: number, seed: number): void {
  const g: G[] = [];
  for (let i = 0; i < Math.max(2, Math.round((b - a) / 2.5)); i++) {
    const r = 0.4 + 0.6 * rnd(seed, i);
    g.push(fitWallPatch(wallWash(r * 1.5, r * 1.2, a + (b - a) * rnd(seed, i + 3), line - 0.4 - 0.4 * rnd(seed, i + 6), z - 0.016, k(SLIME, 0.6 + 0.4 * rnd(seed, i + 9)), seed + i, { strength: 0.85, foot: 0.4, rough: 0.7 }), a, b));
  }
  F('trim', bx(b - a, 0.06, 0.05, (a + b) / 2, line, z - 0.022, k(SLIME, 0.7))); // the scum the water left at its line
  F('trim', merged(g));
}

/** The vault: the walls of the old tombs with their slabs cracked, moss beards from the roots overhead, black water standing, and the wire run in from the steps across the floor to the breach. */
const vault: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  for (const sp0 of spans(L)) {
    damp(sp0.F, sp0.z, sp0.a, sp0.b, 1.1 + 0.3 * rnd(sp0.a, 2), sp0.a * 3 + sp0.side.length);
    for (let at = sp0.a + 1.5; at < sp0.b - 1.5; at += 3.4) { // the loculi of the old families, their slabs cracked or gone
      const gone = rnd(at, sp0.side.length) > 0.6;
      sp0.F('trim', bx(2.2, 0.9, 0.03, at, 2.6, sp0.z - 0.015, gone ? [0.02, 0.02, 0.02] : k([0.42, 0.42, 0.38], 0.8)));
      sp0.F('trim', bx(2.4, 0.1, 0.12, at, 3.1, sp0.z - 0.06, k(x.c, 0.7)), bx(2.4, 0.1, gone ? 0.28 : 0.12, at, 2.1, sp0.z - (gone ? 0.14 : 0.06), k(x.c, 0.7)));
      if (gone) sp0.F('wall', ...skull(at, 2.25, sp0.z - 0.15, Math.PI, BONE, 0.9)); // on the sill of the open one (2026-12-22: it hung a hand before it)
    }
  }
  beards(L.add, H, [[-15, -12], [-8, 4], [-17, 14], [6, -16], [14, -4], [9, 11], [17, 18], [0, -6], [-4, 17], [19, 2]], 4.4);
  // black water standing in the low places
  for (const [u, v, r] of [[-12, -6, 3.5], [10, 6, 2.6], [-4, 14, 2.2], [15, -14, 3]] as const) L.add('trim', blot(r, u, 0.025, v, WATER, u + v, true, 0.35, 1.4, 1));
  // the wire, run in from the stair's door on the near wall along the floor, past the lantern, to the breach at the left wall's foot (data/hallSetsLairs.ts)
  L.add('trim', wire([[-1.5, 0.02, -L.half], [-1.8, 0.02, -18], [-4, 0.02, -11], [-9, 0.02, -6], [-13.5, 0.02, -2.6], [-15.4, 0.03, -0.6], [-16.2, 0.03, 0]]));
};

/** The slab's room: the hollow's rank grass and creeping weeds come in at the stair's head, the wire run down from Carter's instrument. */
const slabRoom: RoomOwnFn = (x) => {
  const L = loc(x);
  const weeds: G[] = [];
  for (let i = 0; i < 70; i++) {
    const [u, v] = [(rnd(1.1, i) - 0.5) * 3.6, (rnd(2.2, i) - 0.5) * 12.2];
    weeds.push(tube([u, 0, v], [u + (rnd(3.3, i) - 0.5) * 0.3, 0.2 + 0.5 * rnd(4.4, i), v + (rnd(5.5, i) - 0.5) * 0.3], 0.012, k([0.32, 0.36, 0.2], 0.7 + 0.5 * rnd(6.6, i)), 3, 0.003));
  }
  L.add('cloth', merged(weeds));
  for (const w of spans(L)) damp(w.F, w.z, w.a, w.b, 0.6, w.a + 7);
  beards(L.add, L.H, [[0, -5], [0.6, 4]], 1.9);
};

/** The reeds: they grow in at the floor's joints, the swamp's water lying between. */
const reeds: RoomOwnFn = (x) => {
  const L = loc(x);
  const g: G[] = [];
  for (let i = 0; i < 90; i++) {
    const [u, v] = [(rnd(7.1, i) - 0.5) * 14, (rnd(8.2, i) - 0.5) * 14];
    if (Math.abs(u) > 2 && Math.abs(v) > 2 || Math.max(Math.abs(u), Math.abs(v)) > 6.1) continue; // (in the lanes, and out of the ways through)
    const [tip, high] = [u + (rnd(9.3, i) - 0.5) * 0.2, 0.8 + 1.0 * rnd(1.4, i)];
    g.push(tube([u, 0, v], [tip, high, v], 0.015, k([0.4, 0.42, 0.24], 0.6 + 0.4 * rnd(2.5, i)), 3, 0.004));
    if (i % 4 === 0) g.push(cy(0.03, 0.03, 0.22, tip, high - 0.08, v, [0.3, 0.2, 0.12], 5)); // its head at its own tip (2026-12-22: over the short ones it hung in the air)
  }
  L.add('cloth', merged(g));
  for (const [u, v] of [[0, -4], [0, 4], [4, 0], [-4, 0]] as const) L.add('trim', blot(1.3, u, 0.025, v, WATER, u * 3 + v, true, 0.35));
  for (const w of spans(L)) damp(w.F, w.z, w.a, w.b, 0.8, w.a + 3);
};

/** A low room of the tomb: damp, a weep, the dead put by. */
const tombRoom = (seed: number, bonesToo = false): RoomOwnFn => (x) => {
  const L = loc(x);
  for (const w of spans(L)) {
    damp(w.F, w.z, w.a, w.b, 1.3, w.a * 2 + seed);
    if (bonesToo && w.b - w.a > 3) bones(w.F, (w.a + w.b) / 2, w.z - 0.6, 0.7, seed + w.a, 1);
  }
  beards(L.add, L.H, [[0, 0], [1.2, -1.4]], seed);
};

/** The flooded way: the black water across the floor, the moss on its walls down to the water's line. */
const flooded: RoomOwnFn = (x) => {
  const L = loc(x);
  L.add('trim', bx(3.9, 0.02, 15.6, 0, 0.02, 0, WATER), bx(15.6, 0.02, 3.9, 0, 0.035, 0, k(WATER, 1.1)));
  for (const w of spans(L)) damp(w.F, w.z, w.a, w.b, 0.5, w.a + 11);
  beards(L.add, L.H, [[0, -5], [0, 5], [5, 0]], 6.2);
};

/** A stair of the tomb: its steps slimed, weeping walls; on the stair from the slab, the wire run down it to the vault. */
const tombStair = (seed: number, wired: boolean): RoomOwnFn => (x) => {
  const L = loc(x);
  for (const w of spans(L)) damp(w.F, w.z, w.a, w.b, 2.4, seed + w.side.length);
  if (wired) {
    const pts: V3[] = [];
    for (let i = 0; i <= 16; i++) {
      const v = -L.half + i;
      pts.push([1.6 + 0.2 * Math.sin(i), stairAt(L, v) + 0.05 + (i % 2 ? 0.25 : 0), v]);
    }
    L.add('trim', wire(pts));
  }
};

/** The bone pit: bones in drifts about its brink, and a rope tied off to a ring and let down into it. */
const bonePit: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const s of ['far', 'right', 'left', 'entry'] as const) for (const at of [-5, 5]) bones(L.to(s), at, L.inner - 0.9, 1.1, at + s.length * 3, 2);
  L.add('trim', tube([5.6, 0.05, 5.6], [4.4, 0.0, 4.4], 0.03, [0.46, 0.4, 0.28], 4));
  L.add.mov('trim', { pivot: [4.4, 0, 4.4], axis: [1, 0, 0], swing: 0.03, rate: 0.6 }, tube([4.4, 0, 4.4], [4.3, -8, 4.3], 0.03, [0.46, 0.4, 0.28], 4));
  void chain;
};

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'swamp_tomb/vault': vault, 'swamp_tomb/slab': slabRoom, 'swamp_tomb/reeds': reeds, 'swamp_tomb/sunken_door': tombRoom(2.2),
  'swamp_tomb/side_vault': tombRoom(5.4, true), 'swamp_tomb/passage': tombRoom(8.1, true), 'swamp_tomb/flooded': flooded, 'swamp_tomb/bone_pit': bonePit,
  'swamp_tomb/drowned_steps': tombStair(3.6, false), 'swamp_tomb/steps': tombStair(7.4, true),
};

export type _L = Loc;
void cone;

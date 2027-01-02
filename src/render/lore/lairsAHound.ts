/**
 * The churchyard in Holland and St John's museum ("The Hound", 1922; 2026-12-12): "the terrible Holland churchyard" where the ghoul
 * "five centuries dead" lay "in his coffin" with the amulet of green jade on his neck, "a queer conventionalised figure of a crouching
 * winged hound, or sphinx with a semi-canine face", the baying in the night and the bats; and the museum "far, far underground", where
 * "huge winged daemons carven of basalt and onyx vomited from wide grinning mouths weird green and orange light, and hidden pneumatic
 * pipes ruffled into kaleidoscopic dances of death the lines of red charnel things hand in hand woven in voluminous black hangings",
 * with its headstones stolen from the oldest churchyards and its mummies in their cases. The set pieces (`SHAPES`) and the rooms' own
 * builders (`ROOMS`). Render only.
 */

import { tongues } from '../fireSpot';
import { candleLantern, stormLantern } from '../lampForms';
import { topAt } from '../wallRuns';
import { fitWallPatch, wallWash } from '../wallWash';
import { lifeShown } from '../models/lifeLoad';
import { roomLife } from '../roomLives';
import type { RoomCtx, RoomOwnFn } from '../roomOwn';
import { shapeOf, vaultOf } from '../vaults/vaultPieces';
import type { Rgb } from '../palette';
import { BONE, IRON, OAK, SOOT, bx, chain, cone, cy, gather, k, lathe, loc, lying, merged, rnd, sp, spike, tube, laneWalls, laneEnds, type G, type Frame, type Loc, stoodOver } from './lairsAKit';
import { blot, bones, cobweb, skull, wallBlot } from './lairsAParts';
import type { ShapeFn } from './types';

const JADE: Rgb = [0.42, 0.66, 0.4]; // the amulet's green, kept off the void's green
const SLATE: Rgb = [0.3, 0.32, 0.34];
const EARTH: Rgb = [0.3, 0.24, 0.18];
const BASALT: Rgb = [0.16, 0.16, 0.17];
const MOSS: Rgb = [0.28, 0.34, 0.2];
const BAT: Rgb = [0.1, 0.09, 0.09];
const ORANGE: Rgb = [1, 0.52, 0.16];
const SPEWED = [0, -0.17, Math.sqrt(1 - 0.17 ** 2)] as const; // the way a daemon's fire leaves its mouth

/** The amulet: a crouching winged hound in jade, on a cord, small enough to be held in the hand. */
function amulet(x: number, y: number, z: number, s: number): G[] {
  return [sp(0.05 * s, x, y, z, JADE, 1.5, 0.7, 0.8, 6), sp(0.03 * s, x + 0.07 * s, y + 0.03 * s, z, k(JADE, 1.1), 1.1, 1, 0.9, 5), cone(0.03 * s, 0.08 * s, x - 0.02 * s, y + 0.03 * s, z, k(JADE, 0.9), 3)];
}

/** The ghoul's grave opened: the dug earth heaped, the old coffin with its lid thrown off, what lay in it, the amulet on its breast, two spades left standing. */
const grave: ShapeFn = (p) => {
  const [w, d] = [p.w, p.d];
  const earth: G[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    earth.push(sp(0.7 + 0.3 * rnd(p.seed, i), Math.cos(a) * w * 0.85, 0, Math.sin(a) * d * 0.85, k(EARTH, 0.8 + 0.3 * rnd(p.seed, i + 9)), 1.2, 0.45 + 0.35 * rnd(p.seed, i + 3), 1, 8));
  }
  earth.push(bx(w * 1.3, 0.04, d * 0.9, 0, 0.02, 0, k(EARTH, 0.4))); // the grave's dark mouth
  const wood: G[] = [bx(w * 1.1, 0.42, d * 0.62, 0, 0.21, 0, k(OAK, 0.55)), bx(w * 1.0, 0.04, d * 0.5, 0, 0.42, 0, [0.06, 0.05, 0.04])];
  wood.push(bx(w * 1.1, 0.06, d * 0.66, 0, 0, 0, k(OAK, 0.6)).rotateZ(0.4).translate(w * 0.2, 0.75, -d * 0.75)); // the lid thrown up on the heap
  // the dead: "crushed and splintered", a skull, the long bones, a rib-cage fallen in
  const dead: G[] = [...skull(-w * 0.42, 0.5, 0, Math.PI / 2 + 0.3), tube([-w * 0.2, 0.46, -0.08], [w * 0.4, 0.46, -0.12], 0.028, BONE, 5), tube([-w * 0.2, 0.46, 0.08], [w * 0.42, 0.47, 0.14], 0.028, BONE, 5)];
  for (let i = 0; i < 5; i++) dead.push(tube([-w * 0.25 + i * 0.07, 0.47, -0.12], [-w * 0.25 + i * 0.07 + 0.02, 0.5, 0.12], 0.012, k(BONE, 0.9), 4));
  const jade = amulet(-w * 0.18, 0.52, 0, 1.4);
  const iron: G[] = [];
  for (const [x, z, t] of [[w * 0.9, d * 0.6, 0.2], [-w * 0.7, -d * 0.8, -0.25]] as const) {
    iron.push(bx(0.24, 0.32, 0.03, 0, 0.16, 0, k(IRON, 1.2)).rotateZ(t).translate(x, 0.35, z));
    earth.push(tube([x + Math.sin(-t) * 0.2, 0.52, z], [x + Math.sin(-t) * 1.1, 1.4, z], 0.025, k(OAK, 0.9), 5));
  }
  return gather({ stone: earth, wood, bone: dead, metal: iron, glow: jade });
};

/** The great old headstone of slate, leaning, its winged hound carved in relief over the characters none could read, moss in its letters. */
const stone: ShapeFn = (p) => {
  const [w, h] = [p.w, p.h];
  const slab: G[] = [bx(w * 2, h * 0.86, p.d * 1.2, 0, h * 0.43, 0, SLATE)];
  slab.push(sp(w, 0, h * 0.86, 0, SLATE, 1, 0.32, p.d * 0.6 / w, 14));
  const z = p.d * 0.6 + 0.02;
  // the hound: crouched, its wings up and back, its muzzle long
  const carved: G[] = [sp(0.42 * w, 0, h * 0.62, z, k(SLATE, 1.3), 1.4, 0.7, 0.2, 10), sp(0.2 * w, 0.5 * w, h * 0.7, z + 0.02, k(SLATE, 1.35), 1.3, 0.9, 0.2, 8), cone(0.08 * w, 0.4 * w, 0, 0, 0, k(SLATE, 1.3), 4).rotateZ(-Math.PI / 2).translate(0.85 * w, h * 0.69, z + 0.02)];
  for (const e of [-1, 1]) carved.push(cone(0.18 * w, 0.75 * w, 0, 0, 0, k(SLATE, 1.25), 3).scale(1, 1, 0.2).rotateZ(0.6 * e - 0.3).translate(-0.15 * w + e * 0.12 * w, h * 0.8, z));
  for (const x of [-0.3, 0.3]) carved.push(bx(0.06 * w, 0.28 * w, 0.06, x * w, h * 0.5, z, k(SLATE, 1.3)));
  for (let row = 0; row < 5; row++) for (let i = 0; i < 7; i++) if (rnd(p.seed, row * 9 + i) > 0.25) carved.push(bx(0.09 * w * (0.6 + rnd(p.seed, i + row)), 0.12 * w, 0.03, (-0.7 + i * 0.23) * w, h * (0.38 - row * 0.06), z, k(SLATE, 0.6))); // the characters
  const moss: G[] = [];
  for (let i = 0; i < 9; i++) moss.push(wallBlot(0.12 + 0.22 * rnd(p.seed, i), (rnd(p.seed, i + 3) - 0.5) * w * 1.8, h * 0.06 + h * 0.75 * rnd(p.seed, i + 7) ** 2, -z - 0.005 - 0.004 * i, k(MOSS, 0.7 + 0.4 * rnd(p.seed, i + 1)), p.seed + i).rotateY(Math.PI));
  const lean = (g: G): G => g.rotateZ(-0.09).rotateX(-0.05);
  return gather({ stone: [...slab, ...carved].map(lean), leaf: moss.map(lean) });
};

/** A winged daemon of basalt crouched on its plinth, its wide grinning mouth vomiting the museum's fire: orange out of its throat, green from the corners of its grin. */
const daemon: ShapeFn = (p) => {
  const s = p.h / 3.2;
  const st: G[] = [bx(1.8 * s, 0.9 * s, 1.8 * s, 0, 0.45 * s, 0, k(BASALT, 1.2)), bx(1.8 * s + 0.1, 0.1, 1.8 * s + 0.1, 0, 0.92 * s, 0, k(BASALT, 1.4))];
  st.push(sp(0.5 * s, 0, 1.55 * s, 0, BASALT, 0.9, 1.2, 0.8, 9)); // the hunched body
  st.push(sp(0.32 * s, 0, 2.3 * s, 0.22 * s, k(BASALT, 1.1), 1, 0.9, 1, 8)); // the head
  for (const e of [-1, 1]) {
    st.push(cone(0.08 * s, 0.4 * s, 0, 0, 0, BASALT, 4).rotateZ(-e * 0.3).translate(e * 0.2 * s, 2.46 * s, 0.15 * s)); // a horn (2026-12-22: turned about the plinth's middle, it hung a metre off)
    st.push(cone(0.55 * s, 1.5 * s, 0, 0, 0, k(BASALT, 0.9), 3).scale(1, 1, 0.18).rotateZ(-e * 0.9).translate(e * 0.15 * s, 1.65 * s, -0.24 * s)); // a wing, spread from its shoulder
    st.push(tube([e * 0.3 * s, 1.1 * s, 0.3 * s], [e * 0.32 * s, 0.95 * s, 0.5 * s], 0.09 * s, BASALT, 5)); // a claw on the plinth's edge
  }
  // its grin: lips drawn back over its teeth about a throat full of heat (2026-12-23: a solid cone of orange hung out of it for the light)
  const face = (x: number, y: number): number => (0.22 + 0.32 * Math.sqrt(Math.max(0, 1 - (x / 0.32) ** 2 - ((y - 2.3) / 0.288) ** 2))) * s;
  const lip = (a: number): [number, number, number] => { const [x, y] = [0.23 * Math.cos(a), 2.2 + 0.085 * Math.sin(a) + 0.03 * Math.cos(a) ** 2]; return [x * s, y * s, face(x, y) + 0.012 * s]; };
  for (let i = 0; i < 14; i++) st.push(tube(lip((i / 14) * Math.PI * 2), lip(((i + 1) / 14) * Math.PI * 2), 0.03 * s, k(BASALT, 1.35), 5));
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { // a tooth, down from the lip or up from it
    const [x, y, z] = lip(e * Math.PI / 2 + (i - 2) * 0.42);
    st.push(cone(0.022 * s, 0.075 * s, 0, 0, 0, k(BONE, 0.5), 4).rotateX(e > 0 ? Math.PI : 0).translate(x, y, z - 0.006 * s));
  }
  const mouth = [sp(0.16 * s, 0, 2.2 * s, 0.4 * s, k(ORANGE, 0.72), 1.36, 0.5, 0.85, 10)];
  const eyes = [sp(0.04 * s, -0.12 * s, 2.42 * s, 0.48 * s, [0.6, 0.86, 0.42], 1, 1, 1, 5), sp(0.04 * s, 0.12 * s, 2.42 * s, 0.48 * s, [0.6, 0.86, 0.42], 1, 1, 1, 5)];
  return gather({ rock: st, glow: [...mouth, ...eyes] }, [
    { mat: 'glow', ...tongues('lamp', [[-0.1 * s, 2.18 * s, 0.53 * s, 0.8], [0.02 * s, 2.17 * s, 0.54 * s, 1.15], [0.12 * s, 2.19 * s, 0.52 * s, 0.7]], 1.7 * s, [0, 2.0 * s, 0.9 * s]), leans: SPEWED },
    { mat: 'glow', ...tongues('sigil', [-1, 1].map((e) => [e * 0.21 * s, 2.23 * s, 0.45 * s, 0.9] as const), 1.15 * s, [0, 2.3 * s, 0.8 * s]), leans: SPEWED, hue: 'sickly', halo: 0.6, haloGain: 0.3, power: 0.35 },
  ]);
};

/** A museum's case of oak and glass, a mummy stood in it in its rotten wrappings. */
const mummyCase: ShapeFn = (p) => {
  const [w, d, h] = [p.w, p.d, p.h];
  const wood: G[] = [bx(w * 2, 0.2, d * 2, 0, 0.1, 0, k(OAK, 0.6)), bx(w * 2, 0.16, d * 2, 0, h - 0.08, 0, k(OAK, 0.6)), bx(w * 2 - 0.1, h - 0.36, 0.04, 0, h / 2, -d + 0.03, k(OAK, 0.45))]; // (its back let in between the posts: 2026-12-22, their sides were one plane)
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) wood.push(bx(0.06, h - 0.36, 0.06, x * (w - 0.03), h / 2, z * (d - 0.03), k(OAK, 0.6)));
  const glass = [bx(w * 2 - 0.1, h - 0.4, 0.01, 0, h / 2, d - 0.03, [0.7, 0.74, 0.72]), bx(0.01, h - 0.4, d * 2 - 0.1, -w + 0.03, h / 2, 0, [0.7, 0.74, 0.72]), bx(0.01, h - 0.4, d * 2 - 0.1, w - 0.03, h / 2, 0, [0.7, 0.74, 0.72])];
  const wrap: Rgb = [0.5, 0.42, 0.3];
  const body: G[] = [sp(w * 0.55, 0, h * 0.55, 0, wrap, 0.75, 3.0 * (h / 2.3), 0.6, 10), sp(w * 0.32, 0, h * 0.86, 0.02, k(wrap, 0.9), 0.85, 1.15, 0.9, 8)];
  body.push(bx(w * 0.42, 0.2, w * 0.4, 0, 0.29, 0.02, k(wrap, 0.8))); // its feet, bound together, on the case's floor
  for (let i = 0; i < 9; i++) { // the bandages, wound on the body where it is (2026-12-22: all of one width, the lowest hung round the legs, touching nothing)
    const y = 0.4 + i * (h * 0.06);
    const r = w * 0.55 * 0.75 * Math.sqrt(Math.max(0.12, 1 - ((y + 0.03 - h * 0.55) / (w * 0.55 * 3.0 * (h / 2.3))) ** 2));
    body.push(lathe([[r, 0], [r + 0.012, 0.03], [r, 0.06]], 0, y, 0, k(wrap, 0.75 + 0.15 * (i % 2)), 10).scale(1, 1, 0.8));
  }
  body.push(bx(0.06, 0.03, 0.02, -w * 0.1, h * 0.86, d * 0.25, [0.05, 0.04, 0.03]), bx(0.06, 0.03, 0.02, w * 0.1, h * 0.86, d * 0.25, [0.05, 0.04, 0.03]));
  return gather({ wood, glass, cloth: body });
};

export const SHAPES: Readonly<Record<string, ShapeFn>> = { hnd_grave: grave, hnd_stone: stone, hnd_daemon: daemon, hnd_case: mummyCase };

const HUDDLED = 0.17; // metres between two bats of a cluster at the least: they hang against each other

/** Bats hung head down from the vault in their clusters, wings folded about them: alive (render/roomLives.ts), or these still shapes where the living are not drawn, one here and there stirring on its hold. */
function bats(ctx: RoomCtx, F: Frame, x: number, z: number, top: number, n: number, seed: number): void {
  if (lifeShown('bat')) {
    const vault = vaultOf(ctx.d, ctx.r);
    const roof = vault && shapeOf(ctx.r, vault); // (what is built up there is drawn up to a raised roof: render/vaults/hang.ts; they take hold of it themselves)
    const held: [number, number][] = [];
    for (let i = 0; held.length < n && i < n * 12; i++) {
      const [r, a] = [0.16 * Math.sqrt(n) * Math.sqrt(rnd(seed, i)), rnd(seed, i + 300) * Math.PI * 2];
      const at: [number, number] = [x + Math.sin(a) * r, z + Math.cos(a) * r];
      if (held.some((h) => Math.hypot(h[0] - at[0], h[1] - at[1]) < HUDDLED)) continue;
      held.push(at);
      roomLife(ctx, 'bat', at[0], roof ? roof.heightAt(...at) : top, at[1], rnd(seed, i + 600) * Math.PI * 2, { minds: 'nothing', pose: 'hang', size: 0.8 + rnd(seed, i + 900) * 0.4 });
    }
    return;
  }
  const still: G[] = [];
  for (let i = 0; i < n; i++) {
    const [bx0, bz0] = [x + (rnd(seed, i) - 0.5) * 1.6, z + (rnd(seed, i + 30) - 0.5) * 1.6];
    const body = [sp(0.06, bx0, top - 0.14, bz0, BAT, 0.8, 1.6, 0.8, 5), cone(0.07, 0.18, bx0, top - 0.24, bz0, k(BAT, 1.2), 4)];
    if (i % 5 === 0) F.mov('cloth', { pivot: [bx0, top, bz0], axis: [1, 0, 0.3], swing: 0.12, rate: 1.3 + 0.4 * rnd(seed, i + 3), phase: i }, ...body, tube([bx0, top, bz0], [bx0, top - 0.05, bz0], 0.008, BAT, 3));
    else still.push(...body);
  }
  if (still.length) F('cloth', merged(still));
}

/** The churchyard seen in section: the earth of a wall, its graves' coffins sticking from it end on, a hand of bones hanging, roots threaded through. */
function section(F: Frame, z: number, a: number, b: number, H: number, seed: number): void {
  const earth: G[] = [];
  const ends: G[] = [];
  const wood: G[] = [];
  for (let i = 0; i < 6; i++) {
    const r = 1.2 + 1.2 * rnd(seed, i);
    const patch = wallWash(r * 1.8, r * 0.85, a + (b - a) * rnd(seed, i + 3), 1 + (H - 2) * rnd(seed, i + 7), z - 0.016, k(EARTH, 0.7 + 0.4 * rnd(seed, i + 1)), seed + i, { strength: 0.9, rough: 0.6 }); // (2026-12-22: the earth showing through the wall, no longer discs of one brown laid over each other)
    earth.push(fitWallPatch(patch, a, b));
  }
  for (let i = 0; i < 4; i++) {
    const [x, y] = [a + 1.5 + (b - a - 3) * (i + 0.5) / 4 + (rnd(seed, i + 40) - 0.5), 2.0 + (H - 3.2) * rnd(seed, i + 50)];
    const len = 0.6 + 0.6 * rnd(seed, i + 60);
    wood.push(bx(0.6, 0.45, len, x, y, z - len / 2, k(OAK, 0.4 + 0.2 * rnd(seed, i))).rotateZ(0));
    ends.push(bx(0.5, 0.36, 0.02, x, y, z - len - 0.005, [0.04, 0.03, 0.03])); // (2026-12-14: its dark end laid on as relief, with the earth: as wood it fought the coffin's end, tests/dungeonView)
    if (i % 2 === 0) for (let j = 0; j < 3; j++) wood.push(tube([x - 0.1 + j * 0.1, y - 0.2, z - len + 0.05], [x - 0.12 + j * 0.11, y - 0.55 - 0.15 * j, z - len - 0.02], 0.015, BONE, 3));
  }
  F('trim', merged(earth));
  F('trim', merged(ends));
  F('wood', merged(wood));
}

/** The hound's grave under the churchyard: the earth of the graves above in section, coffins out of it, bats in their clusters, the old wall's brick. */
const coffin: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  for (const s of ['far', 'right', 'left'] as const) {
    const F = L.to(s);
    for (const [a, b] of [[-22, -9], [9, 22], [-6, 6]] as const) if (!(L.open[s] && a === -6)) section(F, L.inner, a, b, H, a * 3 + s.length);
  }
  for (const [u, v, n] of [[-12, 6, 18], [10, -8, 14], [2, 16, 22], [-16, -14, 10], [15, 12, 12]] as const) bats(x, L.add, u, v, H, n, u * 3 + v);
  // roots threaded through the vault from the churchyard's yews
  const roots: G[] = [];
  for (let i = 0; i < 24; i++) {
    const [u, v] = [(rnd(3.7, i) - 0.5) * 40, (rnd(6.1, i) - 0.5) * 40];
    const len = Math.min(0.8 + 2.0 * rnd(9.3, i), H - 0.3 - Math.max(0.4, topAt(x, u, v, 0.6))); // (none down into the head of a stone)
    roots.push(tube([u, H, v], [u + (rnd(1.2, i) - 0.5), H - len, v + (rnd(2.4, i) - 0.5)], 0.06 + 0.06 * rnd(5.5, i), k([0.26, 0.2, 0.15], 0.8 + 0.4 * rnd(7.2, i)), 5, 0.01));
  }
  L.add('wood', merged(roots));
  // footprints of the hound in the dust between: great, clawed, to and from the grave
  const prints: G[] = [];
  for (let i = 0; i < 14; i++) {
    const [u, v] = [-6 + i * 0.9 + (i % 2) * 0.6, -12 + i * 2.0];
    prints.push(blot(0.18, u, 0.03, v, [0.14, 0.12, 0.1], 40 + i, true, 0.3, 1, 1.3));
    for (let j = 0; j < 4; j++) prints.push(blot(0.05, u - 0.12 + j * 0.08, 0.031, v + 0.25, [0.12, 0.1, 0.09], 90 + i * 4 + j, true, 0.2));
  }
  L.add('trim', merged(prints));
};

/** A black hanging woven with red charnel figures dancing hand in hand, ruffled by the pipes behind it. */
function hanging(F: Frame, at: number, z: number, H: number, w: number, phase: number, foot = 0.15): void {
  const cloth: G[] = [];
  const n = 8;
  for (let i = 0; i < n; i++) cloth.push(bx(w / n + 0.01, H - 0.3 - foot - 0.45, 0.06 + 0.04 * (i % 2), at - w / 2 + (i + 0.5) * (w / n), (H - 0.3 + foot + 0.15) / 2, z - 0.215 - 0.04 * (i % 2), k([0.07, 0.06, 0.07], 0.9 + 0.3 * (i % 2)))); // (2026-12-22: before the deepest of the wall's own relief, not in the plane of its posts)
  const red: Rgb = [0.52, 0.1, 0.08];
  for (let i = 0; i < 6; i++) { // the dancers, a skeleton's hand in the next's
    const x = at - w / 2 + 0.45 + i * (w - 0.9) / 5;
    const y = Math.max(2.0, foot + 0.85) + 0.2 * Math.sin(i * 1.7);
    cloth.push(bx(0.07, 0.55, 0.02, x, y, z - 0.31, red), sp(0.08, x, y + 0.36, z - 0.31, red, 1, 1, 0.3, 5), bx(0.4, 0.04, 0.02, 0, 0, 0, red).rotateZ(0.5 * (i % 2 ? 1 : -1)).translate(x + 0.2, y + 0.12, z - 0.314));
    for (const e of [-1, 1]) cloth.push(bx(0.04, 0.4, 0.02, 0, 0, 0, red).rotateZ(e * 0.35).translate(x + e * 0.08, y - 0.42, z - 0.306 - e * 0.003));
  }
  F.mov('cloth', { pivot: [at, H - 0.4, z - 0.24], axis: [1, 0, 0], swing: 0.03, rate: 1.1, phase }, ...cloth);
  F('trim', lying(0.04, w + 0.3, at, H - 0.4, z - 0.24, IRON, 'x', 6));
}

/** The museum: its black hangings, the pneumatic pipes along the vault that breathe the odours of the grave, the stolen headstones set in its walls. */
const charnel: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  for (const s of ['far', 'right', 'left', 'entry'] as const) {
    const F = L.to(s);
    const spans = L.open[s] ? [[-6.6, -2.6], [2.6, 6.6]] : [[-6.6, -2.4], [-2, 2], [2.4, 6.6]];
    spans.forEach(([a, b], i) => {
      const over = stoodOver(x, s, a, b); // (2026-12-22: hung to the top of a case that stands before it: its foot went down through the glass)
      hanging(F, (a + b) / 2, L.inner, H, b - a, i + s.length, over > 0.2 ? over + 0.08 : 0.15);
    });
    F('trim', lying(0.07, L.inner * 2 - 0.6, 0, H - 0.25, L.inner - 0.35, [0.36, 0.3, 0.22], 'x', 8)); // the pipe along the wall's head
    for (let i = -3; i <= 3; i++) F('trim', lathe([[0.1, 0], [0.13, 0.06], [0.06, 0.16]], i * 2.1, H - 0.48, L.inner - 0.35, [0.4, 0.32, 0.22], 8)); // its nozzles
  }
  L.add('trim', blot(1.4, 0, H - 0.03, 0, SOOT, 3.1, false, 0.3));
};

/** The lych-gate's timber roof over the lane, a lantern on its hook, a bier left under it. */
const lychgate: RoomOwnFn = (x) => {
  const L = loc(x);
  const H = L.H;
  for (const v of [-1.8, 0, 1.8]) {
    for (const e of [-1, 1]) L.add('beam', tube([e * 2, H - 1.8, v], [0, H - 0.4, v], 0.1, k(OAK, 0.7), 4));
    L.add('beam', bx(4.0, 0.16, 0.16, 0, H - 1.8, v, k(OAK, 0.65)));
  }
  L.add('beam', bx(0.18, 0.18, 4.0, 0, H - 0.38, 0, k(OAK, 0.6)));
  const sway = { pivot: [0, H - 1.8, 0], axis: [1, 0, 0], swing: 0.05, rate: 0.7 } as const;
  L.add.mov('iron', sway, chain(0, H - 1.8, 0, 0.42, IRON, 0.02));
  L.add.hang(candleLantern(1.15), 0, H - 2.2, 0, sway);
  for (const w of laneWalls(L)) moss(w.F, 2, w.a, w.b, w.a * 3 + 2);
};

function moss(F: Frame, z: number, a: number, b: number, seed: number): void {
  const g: G[] = [];
  for (let i = 0; i < 4; i++) {
    const r = 0.4 + 0.5 * rnd(seed, i);
    g.push(fitWallPatch(wallWash(r * 1.6, r, a + (b - a) * rnd(seed, i + 3), 0.3 + 1.5 * rnd(seed, i + 6), z - 0.015, k(MOSS, 0.7 + 0.3 * rnd(seed, i + 1)), seed + i, { strength: 0.8, foot: 0.5, rough: 0.7 }), a, b));
  }
  F('trim', merged(g));
}

/** The tombs: Dutch tablets of slate set in the lane's walls, a winged skull over each, a wreath of iron rotting on one. */
function tablets(F: Frame, z: number, a: number, b: number, seed: number): void {
  for (let at = a + 0.9; at < b - 0.8; at += 2.0) {
    const h = 1.6 + 0.5 * rnd(seed, at);
    F('trim', bx(1.1, h, 0.08, at, 0.3 + h / 2, z - 0.06, k(SLATE, 0.9 + 0.3 * rnd(seed, at + 1))));
    F('trim', sp(0.55, at, 0.3 + h, z - 0.06, k(SLATE, 0.95), 1, 0.4, 0.07, 10));
    F('wall', ...skull(at, 0.3 + h - 0.1, z - 0.13, Math.PI, k(SLATE, 1.6), 0.8));
    for (const e of [-1, 1]) F('wall', cone(0.18, 0.35, 0, 0, 0, k(SLATE, 1.5), 3).scale(1, 1, 0.2).rotateZ(e * 1.2).translate(at + e * 0.25, 0.3 + h - 0.1, z - 0.13));
  }
}

const tombs: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const w of laneWalls(L)) { tablets(w.F, 2, w.a, w.b, w.a * 2 + 5); moss(w.F, 2, w.a, w.b, w.a + 9); }
};

const mausoleum: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const s of ['far', 'right', 'left', 'entry'] as const) {
    if (L.open[s]) continue;
    tablets(L.to(s), L.inner, -6, 6, s.length * 3);
  }
  bats(x, L.add, 0, 0, L.H, 10, 2.2);
  cobweb(L.add, L.inner, L.inner, L.H, -1, -1, 1.4, 6);
};

/** The catacomb: coffins slid end on into the lane's walls in tiers. */
const catacomb: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const w of laneWalls(L)) {
    for (const y of [0.4, 1.4, 2.4]) for (let at = w.a + 0.7; at < w.b - 0.6; at += 1.4) {
      w.F('trim', bx(0.8, 0.6, 0.02, at, y + 0.3, 1.985, [0.03, 0.03, 0.03]));
      if (rnd(at, y) > 0.35) w.F('wood', bx(0.6, 0.45, 0.3, at, y + 0.25, 1.85, k(OAK, 0.45 + 0.2 * rnd(y, at))));
    }
  }
};

/** The robbers' way: their lantern hung on a nail, sacks, a ladder up against the wall, a spade and a pick. */
const robbers: RoomOwnFn = (x) => {
  const L = loc(x);
  const ws = laneWalls(L);
  ws.forEach((w, i) => {
    const mid = (w.a + w.b) / 2;
    if (i === 0) {
      w.F('wood', tube([mid - 0.4, 0, 1.4], [mid - 0.4, 4.2, 1.92], 0.04, OAK, 5), tube([mid + 0.4, 0, 1.4], [mid + 0.4, 4.2, 1.92], 0.04, OAK, 5));
      for (let r = 1; r < 13; r++) w.F('wood', lying(0.025, 0.8, mid, r * 0.32, 1.4 + (r * 0.32) / 4.2 * 0.52, k(OAK, 0.9), 'x', 5));
    } else if (i === 1) {
      w.F('iron', tube([mid, 2.8, 1.8], [mid, 2.77, 2.02], 0.012, IRON, 5), tube([mid, 2.8, 1.8], [mid, 2.84, 1.79], 0.012, IRON, 5)); // its spike
      w.F.hang(stormLantern(), mid, 2.81, 1.84, { pivot: [mid, 2.81, 1.84], axis: [0, 0, 1], swing: 0.04, rate: 0.9 });
    } else {
      w.F('cloth', sp(0.35, mid, 0.3, 1.6, [0.4, 0.34, 0.24], 1, 0.9, 0.8, 7), sp(0.3, mid + 0.7, 0.25, 1.65, [0.36, 0.3, 0.22], 1, 0.85, 0.8, 7));
    }
  });
};

/** The ossuary about its pit: bones heaped along the walls, a chain let down into the dark. */
const ossuary: RoomOwnFn = (x) => {
  const L = loc(x);
  for (const s of ['far', 'right', 'left', 'entry'] as const) {
    const F = L.to(s);
    for (const at of [-5.5, 5.5]) bones(F, at, L.inner - 0.7, 0.8, at + s.length, 2);
  }
  L.add('beam', bx(9.5, 0.25, 0.25, 0, L.H - 0.15, 0, OAK));
  const ch = chain(0, L.H - 0.25, 0, 7.0);
  L.add.mov('trim', { pivot: [0, L.H - 0.25, 0], axis: [1, 0, 0.4], swing: 0.02, rate: 0.5 }, ch, ...skull(0, L.H - 7.35, 0, 0.6));
};

/** A stair down into the churchyard's earth: roots, the coffins of the graves it was cut through. */
const earthStair = (seed: number): RoomOwnFn => (x) => {
  const L = loc(x);
  for (const s of ['right', 'left'] as const) section(L.to(s), 3, -7, 7, L.H, seed + s.length);
};

export const ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'hound_churchyard/coffin': coffin, 'hound_churchyard/charnel': charnel, 'hound_churchyard/lychgate': lychgate, 'hound_churchyard/tombs': tombs,
  'hound_churchyard/mausoleum': mausoleum, 'hound_churchyard/catacomb': catacomb, 'hound_churchyard/robbers': robbers, 'hound_churchyard/ossuary': ossuary,
  'hound_churchyard/vault_steps': earthStair(2.9), 'hound_churchyard/grave': earthStair(5.1),
};

export type _L = Loc;
void cy; void spike; void laneEnds;

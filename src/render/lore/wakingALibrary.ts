/**
 * The Miskatonic University Library (2026-12-13; "The Dunwich Horror" and the tales that send their readers to it): what is built into its
 * rooms. Above, the library of Dr. Armitage's day: books to the ceiling over an iron gallery, brass lamps with green shades on their
 * chains, the founders' portraits and busts, the great clock; the reading room under its three tall windows, one of them broken where
 * Wilbur Whateley came in by night and the watchdog met him, its chain stapled to the wall and the "greenish-yellow ichor" dried on the
 * boards; the restricted room where the Necronomicon (the Latin of Olaus Wormius) is kept "under lock and key": an iron cage hung over its
 * lectern, grilles over the upper cases, chains. Below, the sub-basement: books chained to their shelves, the vaults' round doors, the
 * bindery's press and its sheets drying on lines, the book lift's wheel. Render only.
 */

import * as THREE from 'three';
import { DUNGEON } from '../../data/tuning';
import type { Rgb } from '../palette';
import type { RoomCtx, RoomOwnFn } from '../roomOwn';
import { letIn } from '../roomWindows';
import { tint } from '../meshKit';
import { local } from '../roomWalls';
import { BRASS, IRON, OAK, PAPER, ball, bar, bx, chain, cy, fuse, hash, lay, moved, rod, spine, turn, turned, Quads, type G } from './wakingAKit';
import { readingLamp, unlit } from '../lampForms';
import { alongOf, alongWalls, doorsAlong, hangs, onSide, sidePoint, wallsOf, type Seg } from './wakingARoom';

const MOON: Rgb = [0.3, 0.34, 0.42];
const BINDINGS: readonly Rgb[] = [[0.36, 0.14, 0.1], [0.22, 0.2, 0.14], [0.14, 0.18, 0.12], [0.3, 0.22, 0.12], [0.18, 0.14, 0.12], [0.4, 0.3, 0.18], [0.12, 0.12, 0.16], [0.46, 0.38, 0.26]];
const WALNUT: Rgb = [0.24, 0.16, 0.1];

/** The back of a `bookWall`, to be laid in the group 'beam': it lies on the wall, and is brought forward as relief is. (2026-12-23: the lit wall showed between the books in slivers under a pixel, and the whole of it shimmered from across the room.) */
export const bookBack = (s: number, len: number, y0: number, y1: number): G => bx(len - 0.06, y1 - y0 - 0.01, 0.01, s, y0 + 0.01, 0.03, [0.1, 0.066, 0.042]); // (before the frame of a niche in the wall behind it, 2.4 cm proud)

/** A run of shelves packed with books, `len` wide, from `y0` to `y1`, `deep` out of the wall: the boards, the uprights and the spines. */
export function bookWall(s: number, len: number, y0: number, y1: number, deep: number, seed: number): { wood: G; books: G } {
  const wood: G[] = [bx(0.06, y1 - y0, deep + 0.02, s - len / 2, y0, deep / 2, WALNUT), bx(0.06, y1 - y0, deep + 0.02, s + len / 2, y0, deep / 2, WALNUT), bx(len + 0.06, 0.06, deep + 0.04, s, y1, deep / 2, WALNUT)];
  const books: G[] = [];
  const spines = new Quads();
  const shelf = 0.42;
  for (let y = y0, row = 0; y + shelf <= y1 + 0.01; y += shelf, row++) {
    wood.push(bx(len - 0.06, 0.035, deep, s, y, deep / 2, [0.3, 0.2, 0.13])); // (between the uprights)
    for (let px = s - len / 2 + 0.04, k = 0; px < s + len / 2 - 0.06; k++) {
      const [bw, bh] = [0.035 + hash(k, row, seed) * 0.05, 0.2 + hash(row, k, seed + 1) * 0.15];
      if (hash(k * 7, row, seed) < 0.06) { px += 0.12; continue; } // a gap where a book is out
      const lean = hash(k, row * 3, seed) < 0.05 ? 0.25 : 0;
      if (px + bw + bh * Math.sin(lean) > s + len / 2 - 0.035) break; // (none through the upright)
      const [bd, bc] = [deep - 0.05 - hash(k, 2, seed) * 0.05, BINDINGS[Math.floor(hash(k, row, seed + 3) * BINDINGS.length)]!];
      if (lean) { // on its neighbour, which stands that much further along
        books.push(turn(bx(bw, bh, bd, px + bw / 2, y + 0.035, (deep - 0.05) / 2 + 0.037, bc), [px, y + 0.035, 0], 0, 0, -lean));
        px += bh * Math.sin(lean);
      } else spine(spines, bw, bh, bd, px + bw / 2, y + 0.035, (deep - 0.05) / 2 + 0.037, bc); // (only its spine and top: the rest is never seen)
      px += bw + 0.004;
    }
  }
  if (!spines.empty) books.push(spines.geo());
  return { wood: fuse(wood), books: fuse(books) };
}

/** The iron gallery along a hall's side walls at `y`: its deck, rail and the brackets that carry it, and the books to the ceiling over it. (2026-12-22: over the doorways' lintels: at 3.1 m its deck crossed one, was taken out to clear it, and left its rail hanging in the hall.) */
function gallery(x: RoomCtx, y = 3.5, sides: readonly Seg['side'][] = ['u+', 'u-']): void {
  const [iron, deck, woods, books, backs]: G[][] = [[], [], [], [], []];
  for (const w of wallsOf(x)) {
    if (!sides.includes(w.side)) continue;
    const [a, b] = [w.s0 + 0.2, w.s1 - 0.2];
    const mid = (a + b) / 2;
    const len = b - a;
    const g: G[] = [bx(len, 0.08, 1.0, mid, y - 0.08, 0.5, [0.22, 0.17, 0.12])];
    const r: G[] = [bar([a, y + 0.95, 1.0], [b, y + 0.95, 1.0], 0.05, IRON), bar([a, y + 0.5, 1.0], [b, y + 0.5, 1.0], 0.025, IRON), bar([a, y - 0.14, 0.98], [b, y - 0.14, 0.98], 0.08, IRON, 0.12)];
    for (let s = a; s <= b + 0.01; s += 0.6) r.push(bar([s, y, 1.0], [s, y + 0.95, 1.0], 0.025, IRON));
    const doors = doorsAlong(x, w.side, w.inner);
    for (let s = a + 0.4; s < b; s += 2.4) if (doors.every((d) => Math.abs(d - s) > DUNGEON.door / 2 + 0.2)) r.push(bar([s, y - 0.82, 0.02], [s, y - 0.12, 0.95], 0.06, IRON), bx(0.1, 0.28, 0.04, s, y - 0.96, 0.02, IRON)); // (2026-12-22: its brackets over the cases that stand under it, and none in a doorway)
    deck.push(onSide(fuse(g), w.side, w.inner));
    iron.push(onSide(fuse(r), w.side, w.inner));
    for (const s of hangs(x, w.side, 2.16, y, y + 1.75, 0.04, 0.2)) { // (2026-12-22: between the buttresses, where the room has them: a case stood half in one)
      const { wood, books: bk } = bookWall(s, 2.1, y + 0.03, y + 1.71, 0.3, Math.round(s * 10) + w.inner); // (its top under the roof's beams, which came through it)
      woods.push(onSide(wood, w.side, w.inner));
      books.push(onSide(bk, w.side, w.inner));
      backs.push(onSide(bookBack(s, 2.1, y + 0.03, y + 1.71), w.side, w.inner));
    }
  }
  if (deck.length) lay(x, 'beam', fuse(deck));
  if (iron.length) lay(x, 'trim', fuse(iron));
  if (woods.length) lay(x, 'wood', fuse(woods));
  if (books.length) lay(x, 'cloth', fuse(books));
  if (backs.length) lay(x, 'beam', fuse(backs));
}

/** A brass lamp with a green glass shade hung on its chain from the roof at (u, v), its foot `low` metres over the floor; or gone out. (2026-12-23: with a flame in it, render/lampForms.ts; its shade shone of itself.) */
function pendant(x: RoomCtx, u: number, v: number, low: number, k: number, lit = true): void {
  const H = x.top - x.floor;
  const head = low + 0.7;
  const m = { pivot: [u, H, v] as const, axis: [1, 0, 0.4] as const, swing: 0.015, rate: 0.5, phase: k * 1.9 };
  lay(x, 'trim', moved(chain(u, H, v, H - head, BRASS, 0.12), m));
  x.hang(lit ? readingLamp() : unlit(readingLamp()), [u, head, v], m);
}

/** A tall round-headed window in the wall's frame at `s`: its stone casing, mullions and transom, the panes moonlit, or broken out; its head under the roof's beams (2026-12-22: at 5 m it stood up through the ceiling, a beam's end in it). */
function tallWindow(s: number, broken: boolean): { frame: G; glass: G; dark: G } {
  const [w, sill, head] = [1.6, 1.1, 4.25];
  const frame: G[] = [bx(w + 0.4, 0.14, 0.32, s, sill - 0.14, 0.12, [0.6, 0.56, 0.5]), bx(0.2, head - sill, 0.16, s - w / 2 - 0.1, sill, 0.06, [0.56, 0.52, 0.46]), bx(0.2, head - sill, 0.16, s + w / 2 + 0.1, sill, 0.06, [0.56, 0.52, 0.46])];
  for (let k = 0; k <= 10; k++) { // the round head's voussoirs
    const a = (k / 10) * Math.PI;
    frame.push(turn(bx(0.22, 0.3, 0.16, s + Math.cos(a) * (w / 2 + 0.1), head - 0.12 + Math.sin(a) * (w / 2 + 0.1), 0.06, [0.58, 0.54, 0.48]), [s + Math.cos(a) * (w / 2 + 0.1), head + Math.sin(a) * (w / 2 + 0.1), 0.06], 0, 0, a - Math.PI / 2));
  }
  frame.push(bx(0.06, head - sill + w / 2, 0.08, s, sill, 0.07, [0.2, 0.18, 0.16]), bx(w, 0.06, 0.08, s, sill + (head - sill) * 0.66, 0.07, [0.2, 0.18, 0.16]));
  for (const f of [0.22, 0.44]) frame.push(bx(w, 0.025, 0.05, s, sill + (head - sill) * f, 0.07, [0.18, 0.16, 0.14]));
  const glass: G[] = [];
  const dark: G[] = [];
  const pane = (px: number, py: number, pw: number, ph: number, out: boolean): void => void (out ? dark : glass).push(tint(new THREE.BoxGeometry(pw, ph, 0.01).translate(px, py + ph / 2, 0.05), out ? [0.02, 0.02, 0.03] : MOON));
  for (const sx of [-1, 1]) for (let r = 0; r < 4; r++) {
    const [y0, y1] = r === 0 ? [sill, sill + (head - sill) * 0.22] : r === 1 ? [sill + (head - sill) * 0.22, sill + (head - sill) * 0.44] : r === 2 ? [sill + (head - sill) * 0.44, sill + (head - sill) * 0.66] : [sill + (head - sill) * 0.66, head];
    pane(s + sx * w / 4, y0, w / 2 - 0.06, y1 - y0 - 0.03, broken && (r === 0 || (r === 1 && sx < 0)));
  }
  glass.push(tint(new THREE.CircleGeometry(w / 2, 14, 0, Math.PI).translate(s, head, 0.05), MOON));
  return { frame: fuse(frame), glass: fuse(glass), dark: fuse(dark.length ? dark : [bx(0.01, 0.01, 0.01, s, 0, 0, [0, 0, 0])]) };
}

/** A half-round light over a doorway, its sill `y` over the floor: its stone, its spokes, the night in it. */
function fanlight(s: number, y: number): { frame: G; glass: G } {
  const R = 0.95;
  const frame: G[] = [bx(2 * R + 0.5, 0.14, 0.26, s, y - 0.14, 0.12, [0.6, 0.56, 0.5])];
  for (let k = 0; k <= 10; k++) {
    const a = (k / 10) * Math.PI;
    frame.push(turn(bx(0.22, 0.32, 0.16, s + Math.cos(a) * (R + 0.1), y - 0.16 + Math.sin(a) * (R + 0.1), 0.06, [0.58, 0.54, 0.48]), [s + Math.cos(a) * (R + 0.1), y + Math.sin(a) * (R + 0.1), 0.06], 0, 0, a - Math.PI / 2));
  }
  for (const a of [0.25, 0.5, 0.75]) frame.push(rod([s, y, 0.07], [s + Math.cos(a * Math.PI) * R, y + Math.sin(a * Math.PI) * R, 0.07], 0.025, 0.025, 5, [0.2, 0.18, 0.16]));
  return { frame: fuse(frame), glass: tint(new THREE.CircleGeometry(R, 14, 0, Math.PI).translate(s, y, 0.05), MOON) };
}

/** The reading room: the tall windows of its far wall, one either side of the way on and a fanlight over it, the west one broken; the gallery and its books; lamps down its middle; the dog's chain. */
function reading(x: RoomCtx): void {
  gallery(x);
  const W = x.half - 0.5;
  const [frames, glass, dark] = [[] as G[], [] as G[], [] as G[]];
  // (2026-12-22, reported: "windows are clipping into furniture and doorway": three stood at set places, the middle one in the doorway, which took out all but its head, the others behind the cases)
  const wins = hangs(x, 'v+', 2.1, 0.9, 5.4, 2.6);
  const west = Math.max(...wins); // (on the far wall s runs right to left: the greatest is the west, the left as one comes in)
  for (const s of wins) {
    const t = tallWindow(s, s === west);
    frames.push(t.frame);
    glass.push(t.glass);
    dark.push(t.dark);
    letIn(x, 'v+', W, s, 3.075, [0.8, 1.975], { round: true }); // (2026-12-31: the moon comes in at them)
  }
  for (const s of doorsAlong(x, 'v+', W)) {
    const f = fanlight(s, 3.95);
    frames.push(f.frame);
    glass.push(f.glass);
  }
  lay(x, 'trim', onSide(fuse(frames), 'v+', W));
  lay(x, 'shine', onSide(fuse(glass), 'v+', W));
  lay(x, 'trim', onSide(fuse(dark), 'v+', W));
  // a curtain to each side of them on its rod, the broken one's stirring in the night that comes through, its glass on the boards, the ichor dried where he fell
  const RED: Rgb = [0.34, 0.12, 0.1];
  for (const s of wins) for (const e of [-1, 1]) {
    const [cu, cv] = sidePoint('v+', W, s + e * 1.32, 0.23);
    const folds = Array.from({ length: 5 }, (_, k) => bx(0.12, 3.08, 0.07, cu + (k - 2) * 0.1, 0.92, cv + (k % 2 ? 0.03 : -0.02), [RED[0] * (k % 2 ? 1 : 0.8), RED[1], RED[2]]));
    lay(x, 'trim', onSide(fuse([bx(0.68, 0.045, 0.045, s + e * 1.32, 3.98, 0.23, BRASS), ...[-1, 1].map((f) => bx(0.035, 0.035, 0.25, s + e * 1.32 + f * 0.31, 3.985, 0.115, BRASS))]), 'v+', W)); // its rod, on two brackets from the wall
    lay(x, 'cloth', moved(fuse(folds), { pivot: [cu, 4.0, cv], axis: [1, 0, 0], swing: s === west ? 0.05 : 0.006, rate: s === west ? 0.7 : 0.4, phase: 1 + e + s }));
  }
  const [bu] = sidePoint('v+', W, west, 0);
  const shards: G[] = [];
  for (let k = 0; k < 16; k++) {
    const [u, v] = [bu + (hash(k, 1) - 0.5) * 2.4, W - 0.5 - hash(k, 2) * 2];
    shards.push(turn(tint(new THREE.BoxGeometry(0.08 + hash(k, 3) * 0.14, 0.01, 0.06 + hash(k, 4) * 0.1).translate(u, 0.035, v), MOON), [u, 0.035, v], 0, hash(k, 5) * 3, 0));
  }
  lay(x, 'shine', fuse(shards));
  const stain: G[] = [];
  for (let k = 0; k < 7; k++) stain.push(tint(new THREE.CircleGeometry(0.3 + hash(k, 8) * 0.5, 9).rotateX(-Math.PI / 2).translate(bu + 0.4 + (hash(k, 6) - 0.5) * 2.2, 0.032 + k * 0.002, W - 2.6 - hash(k, 7) * 1.5), [0.2, 0.22, 0.08]));
  lay(x, 'trim', fuse(stain));
  // the watchdog's chain, stapled to the wall's foot under that window, its collar lying open on the boards
  const dog: G[] = [bx(0.12, 0.12, 0.05, 0, 0.5, 0.03, IRON)];
  for (let k = 0; k < 14; k++) dog.push(tint(new THREE.TorusGeometry(0.05, 0.012, 4, 8).rotateY(k % 2 ? Math.PI / 2 : 0).rotateX(Math.PI / 2 * (k % 2)).translate(0.04 * k, Math.max(0.04, 0.5 - k * 0.07), 0.08 + k * 0.08), IRON));
  dog.push(tint(new THREE.TorusGeometry(0.16, 0.03, 5, 14).rotateX(Math.PI / 2).translate(0.56, 0.04, 1.3), [0.3, 0.2, 0.14]));
  lay(x, 'trim', onSide(fuse(dog).translate(west - 0.7, 0, 0), 'v+', W));
  for (const s of [-1, 1]) pendant(x, s * 4.6, 0, 3.7, 2 + s, false); // the aisle's own two pendants are render/libraryLamps.ts's; these over the side tables are out
}

/** The restricted room: an iron cage hung over the Necronomicon's lectern, its door swung open; grilles over the upper cases; chains. */
function restricted(x: RoomCtx): void {
  const H = x.top - x.floor;
  const [tu, tv] = [-3, 2]; // the tome's place in a hall (world/dungeonParts.ts roomSpots)
  const cage: G[] = [];
  const [r, low] = [1.25, 2.55];
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    if (k >= 1 && k <= 3) continue; // its door, open
    cage.push(bar([tu + Math.cos(a) * r, low, tv + Math.sin(a) * r], [tu + Math.cos(a) * r * 0.55, H - 0.4, tv + Math.sin(a) * r * 0.55], 0.04, IRON));
  }
  cage.push(tint(new THREE.TorusGeometry(r, 0.05, 5, 24).rotateX(Math.PI / 2).translate(tu, low, tv), IRON), tint(new THREE.TorusGeometry(r * 0.55, 0.05, 5, 18).rotateX(Math.PI / 2).translate(tu, H - 0.4, tv), IRON));
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; cage.push(cy(0.005, 0.03, 0.18, 4, tu + Math.cos(a) * r, low - 0.18, tv + Math.sin(a) * r, IRON)); } // its teeth, point down from its rim (2026-12-22, reported: turned over about the room's middle, they hung in a ring of their own across the hall)
  cage.push(bar([tu, H - 0.4, tv], [tu, H, tv], 0.08, IRON));
  const door: G[] = [];
  for (let k = 0; k < 4; k++) door.push(bar([0.25 * k, 0, 0], [0.25 * k * 0.6, H - 0.4 - low, 0], 0.035, IRON));
  door.push(bar([0, 0, 0], [0.75, 0, 0], 0.04, IRON), bx(0.12, 0.16, 0.06, 0.6, 0.3, 0, [0.5, 0.4, 0.2])); // and its lock, hanging open
  const a1 = (1 / 16) * Math.PI * 2;
  cage.push(turn(fuse(door).translate(tu + Math.cos(a1) * r, low, tv + Math.sin(a1) * r), [tu + Math.cos(a1) * r, low, tv + Math.sin(a1) * r], 0, -1.6, 0));
  lay(x, 'trim', fuse(cage));
  pendant(x, tu, tv, 3.3, 3);
  // grilles over the upper cases, padlocked, and chains looped from case to case
  alongWalls(x, 2.4, (s, _w, k) => {
    const g: G[] = [bx(2.1, 0.06, 0.06, s, 2.5, 0.22, IRON), bx(2.1, 0.06, 0.06, s, 4.6, 0.22, IRON)];
    for (let j = 0; j <= 10; j++) g.push(bx(0.025, 2.1, 0.025, s - 1.05 + j * 0.21, 2.5, 0.22, IRON));
    g.push(bx(0.12, 0.16, 0.06, s + (k % 2 ? 0.6 : -0.6), 3.4, 0.27, [0.5, 0.4, 0.18]));
    return fuse(g);
  }, 'trim', { edge: 1.1 });
  alongWalls(x, 2.4, (s, w, k) => { const { wood, books } = bookWall(s, 2.0, 2.55, 4.55, 0.18, k * 13 + Math.round(w.inner)); return fuse([wood, books]); }, 'wood', { edge: 1.3 }); // (two walls' shelves stop short of the corner they would share)
  alongWalls(x, 2.4, (s) => bookBack(s, 2.0, 2.55, 4.55), 'beam', { edge: 1.3 });
}

const HALL_SIDES = ['u+', 'u-', 'v+', 'v-'] as const;

/** The cases of the room's set that stand at the wall `side`: where along it (in its frame) the middle of each is, and how high its top. */
function casesAt(x: RoomCtx, side: Seg['side']): { s: number; top: number }[] {
  const face = x.half - 0.5;
  return x.avoid.flatMap((a) => {
    if (!a.prop?.set?.id.startsWith('bookcase')) return [];
    const [u, v] = local(x.r, a);
    const [across, along] = side[0] === 'u' ? [u, v] : [v, u];
    return face - across * (side.endsWith('+') ? 1 : -1) < 1 ? [{ s: alongOf(side, along), top: a.prop.y + a.prop.h - x.floor }] : [];
  }).sort((p, q) => p.s - q.s);
}

/** A founder in his gilt frame, `y` to `y + h` over the floor: the varnish gone dark, the face and the bands of his gown still to be made out. */
const portrait = (s: number, y: number, h: number): G => fuse([bx(h * 0.8, h, 0.06, s, y, 0.04, [0.52, 0.4, 0.2]), bx(h * 0.8 - 0.18, h - 0.18, 0.02, s, y + 0.09, 0.08, [0.12, 0.09, 0.07]), ball(h * 0.13, s, y + h * 0.61, 0.09, [0.4, 0.32, 0.26], 1.25), bx(h * 0.36, h * 0.28, 0.02, s, y + h * 0.15, 0.09, [0.1, 0.08, 0.08])]);
/** A marble bust, its foot at `y`, `d` off the wall's face. */
const bust = (s: number, y: number, d: number): G => fuse([turned([[0, 0], [0.13, 0], [0.12, 0.08], [0.06, 0.14], [0.14, 0.24], [0.16, 0.34], [0, 0.36]], 10, s, y, d, [0.7, 0.68, 0.62]), ball(0.11, s, y + 0.48, d + 0.02, [0.72, 0.7, 0.64], 1.2)]);

/** The foyer: the founders' portraits over the cases and their busts on them, or on their brackets where no case stands, the great clock with its pendulum swinging. */
function foyer(x: RoomCtx): void {
  const W = x.half - 0.5;
  const clockAt = hangs(x, 'v+', 1.3, 0, 3.7)[0]; // (2026-12-22: beside the way on; it was hung over it at a man's height, stood in the doorway and was taken out of it, all but its hands)
  const things: G[] = [];
  for (const side of HALL_SIDES) {
    const cases = casesAt(x, side);
    if (cases.length) { // (2026-12-22, reported: pictures behind the cases, their frames coming out through them)
      for (const [k, s] of hangs(x, side, 0.95, 2.78, 3.98, 1.9, 0.6).entries()) if (k % 2 === 0) things.push(onSide(portrait(s, 2.78, 1.2), side, W));
      for (const [k, c] of cases.entries()) if (k % 3 === 1) things.push(onSide(bust(c.s, c.top, 0.3), side, W));
      continue;
    }
    for (const [k, s] of hangs(x, side, 1.1, 1.3, 3.7, 1.1, 0.4).entries()) {
      if (side === 'v+' && clockAt !== undefined && Math.abs(s - clockAt) < 1.4) continue;
      things.push(onSide(k % 2 ? fuse([bx(0.5, 0.06, 0.4, s, 1.7, 0.2, [0.62, 0.58, 0.5]), bar([s, 1.3, 0.04], [s, 1.66, 0.3], 0.06, [0.6, 0.56, 0.48]), bust(s, 1.76, 0.2)]) : portrait(s, 2.2, 1.4), side, W));
    }
  }
  if (things.length) lay(x, 'trim', fuse(things));
  if (clockAt === undefined) return;
  // the great clock on the far wall: its face, and its pendulum in the case swinging
  const clock = fuse([bx(1.0, 3.5, 0.4, 0, 0, 0.2, WALNUT), bx(1.12, 0.3, 0.46, 0, 0, 0.23, WALNUT), bx(1.12, 0.1, 0.48, 0, 3.5, 0.24, WALNUT), cy(0.42, 0.42, 0.06, 20, 0, 0, 0, [0.82, 0.78, 0.66]).rotateX(Math.PI / 2).translate(0, 3.05, 0.41), bx(0.04, 0.3, 0.02, 0, 3.05, 0.46, [0.1, 0.1, 0.1]), bx(0.22, 0.03, 0.02, 0.11, 3.035, 0.46, [0.1, 0.1, 0.1]), bx(0.6, 1.5, 0.02, 0, 0.9, 0.405, [0.08, 0.06, 0.05])]);
  lay(x, 'wood', onSide(clock.translate(clockAt, 0, 0), 'v+', W));
  const [pu, pv] = sidePoint('v+', W, clockAt, 0.44);
  lay(x, 'trim', moved(fuse([bar([pu, 2.35, pv], [pu, 1.2, pv], 0.02, BRASS), cy(0.12, 0.12, 0.03, 14, 0, 0, 0, BRASS).rotateX(Math.PI / 2).translate(pu, 1.16, pv)]), { pivot: [pu, 2.35, pv], axis: [0, 0, 1], swing: 0.12, rate: Math.PI, phase: 0 }));
}

const HOLE_WOOD: Rgb = [0.3, 0.2, 0.13];

/** The circulation room: the book lift's hatch with its ropes, pigeonholes over the desk's place, the call bell. */
function circulation(x: RoomCtx): void {
  alongWalls(x, 2.6, (s, w) => {
    const g: G[] = [bx(2.0, 1.16, 0.02, s, 1.52, 0.01, [0.06, 0.05, 0.04]), bx(2.12, 0.05, 0.34, s, 1.47, 0.17, WALNUT), bx(2.12, 0.05, 0.34, s, 2.68, 0.17, WALNUT)]; // (2026-12-22: a rack of real holes: its dark back, its foot and top, the uprights and the shelves between them)
    for (let c = 0; c <= 6; c++) g.push(bx(0.035, 1.16, 0.3, s - 1 + c * 0.3333, 1.52, 0.15, c % 6 ? HOLE_WOOD : WALNUT));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const [px, py] = [s - 0.8333 + c * 0.3333, 1.52 + r * 0.29];
      if (r) g.push(bx(0.298, 0.025, 0.28, px, py - 0.0125, 0.15, HOLE_WOOD));
      if (hash(r, c, s) > 0.5) g.push(bx(0.22, 0.03 + hash(c, r) * 0.08, 0.2, px, py + (r ? 0.0125 : 0), 0.16, PAPER));
    }
    void w;
    return fuse(g);
  }, 'wood', { edge: 1.4 });
  pendant(x, 0, 0, 3.6, 1);
}

/** Books from floor to roof on a corridor's lanes, shallow, and a library ladder leant against them now and then. */
const STACK = { edge: 1.1, step: 2.1, wide: 2 };
/** Whether a stack of the run stands at `s` along it. */
const stackAt = (seg: Seg, s: number): boolean => {
  const c = seg.s0 + STACK.edge + Math.round((s - seg.s0 - STACK.edge) / STACK.step) * STACK.step;
  return c >= seg.s0 && c < seg.s1 - 1 && Math.abs(s - c) < STACK.wide / 2 - 0.05;
};

function stacks(x: RoomCtx, damp = false): void {
  const H = x.top - x.floor;
  const [w, b, ladders, backs]: G[][] = [[], [], [], []];
  for (const seg of wallsOf(x)) {
    if (seg.inner > 2.5) continue;
    for (let s = seg.s0 + STACK.edge; s < seg.s1 - 1.0; s += STACK.step) {
      const t = bookWall(s, STACK.wide, 0.1, H - 0.4, damp ? 0.2 : 0.16, Math.round(s * 7 + seg.inner * 3) + (seg.side === 'u+' ? 1 : 2));
      w.push(onSide(t.wood, seg.side, seg.inner));
      b.push(onSide(t.books, seg.side, seg.inner));
      backs.push(onSide(bookBack(s, STACK.wide, 0.1, H - 0.4), seg.side, seg.inner));
      if (hash(s, seg.inner, x.r.x) > 0.7) ladders.push(onSide(fuse([bar([s - 0.25, 0, 0.75], [s - 0.25, 3.6, 0.2], 0.05, OAK), bar([s + 0.25, 0, 0.75], [s + 0.25, 3.6, 0.2], 0.05, OAK), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => bar([s - 0.25, 0.35 + k * 0.38, 0.73 - k * 0.058], [s + 0.25, 0.35 + k * 0.38, 0.73 - k * 0.058], 0.035, OAK))]), seg.side, seg.inner));
    }
  }
  if (w.length) lay(x, 'wood', fuse(w));
  if (b.length) lay(x, 'cloth', fuse(b));
  if (backs.length) lay(x, 'beam', fuse(backs));
  if (ladders.length) lay(x, 'beam', fuse(ladders));
  pendant(x, 0, 0, 3.8, Math.round(x.r.x), !damp);
}

/** The catalogue: cabinets of little drawers with brass pulls along the lanes, and the cases over them. */
function catalogue(x: RoomCtx): void {
  const [cab, pulls, backs]: G[][] = [[], [], []];
  for (const seg of wallsOf(x)) {
    if (seg.inner > 2.5) continue;
    for (let s = seg.s0 + 0.9; s < seg.s1 - 0.8; s += 1.5) {
      const g: G[] = [bx(1.4, 1.9, 0.12, s, 0, 0.06, [0.32, 0.22, 0.14]), bx(1.46, 0.06, 0.16, s, 1.9, 0.08, WALNUT)];
      const [fronts, p] = [new Quads(), new Quads()];
      for (let r = 0; r < 12; r++) for (let c = 0; c < 4; c++) { // each drawer's face and its brass pull, as they are seen: from before them
        const [du, dy] = [s - 0.51 + c * 0.34, 0.1 + r * 0.148];
        fronts.quad([du - 0.15, dy, 0.13], [0.3, 0, 0], [0, 0.13, 0], [0.4, 0.29, 0.18]);
        p.quad([du - 0.03, dy + 0.05, 0.15], [0.06, 0, 0], [0, 0.02, 0], BRASS);
        p.quad([du - 0.03, dy + 0.07, 0.15], [0.06, 0, 0], [0, 0, -0.02], BRASS);
      }
      g.push(fronts.geo());
      cab.push(onSide(fuse(g), seg.side, seg.inner));
      pulls.push(onSide(p.geo(), seg.side, seg.inner));
      const t = bookWall(s, 1.4, 2.05, 4.9, 0.14, Math.round(s * 5) + 9);
      cab.push(onSide(fuse([t.wood, t.books]), seg.side, seg.inner));
      backs.push(onSide(bookBack(s, 1.4, 2.05, 4.9), seg.side, seg.inner));
    }
  }
  if (cab.length) lay(x, 'wood', fuse(cab));
  if (pulls.length) lay(x, 'trim', fuse(pulls));
  if (backs.length) lay(x, 'beam', fuse(backs));
  pendant(x, 0, 0, 3.8, 4);
}

/** The periodicals: the papers hung over their rods on the racks, the Arkham Advertiser and the Aylesbury Transcript gone yellow. */
function periodicals(x: RoomCtx): void {
  gallery(x);
  const racks = (['v+', 'v-'] as const).flatMap((side) => hangs(x, side, 1.0, 1.2, 2.4, 0.2, 0.5).map((s) => ({ s, side }))); // (2026-12-22: over the low cases, between the doorways and the torches; they hung behind tall ones)
  lay(x, 'cloth', fuse(racks.map(({ s, side }, k) => onSide(fuse([bar([s - 0.4, 2.2, 0.25], [s + 0.4, 2.2, 0.25], 0.03, OAK), bx(0.05, 0.6, 0.25, s - 0.45, 1.9, 0.12, WALNUT), bx(0.05, 0.6, 0.25, s + 0.45, 1.9, 0.12, WALNUT), turn(bx(0.7, 0.9, 0.01, s, 1.3, 0.25, [PAPER[0] * (0.8 + hash(k, 1) * 0.15), PAPER[1] * 0.85, PAPER[2] * 0.7]), [s, 2.2, 0.25], 0.05, 0, 0)]), side, x.half - 0.5))));
  pendant(x, 0, 0, 3.7, 5);
}

/** The sealed stacks below: books on their iron shelves, each chained by its spine, the chains hanging in loops. */
function sealedStacks(x: RoomCtx): void {
  stacks(x, true);
  const links: G[] = [];
  for (const seg of wallsOf(x)) {
    if (seg.inner > 2.5) continue;
    for (let s = seg.s0 + 0.6; s < seg.s1 - 0.5; s += 0.45) {
      if (!stackAt(seg, s) || !stackAt(seg, s + 0.3)) continue;
      const y = 0.96 + Math.floor(hash(s, seg.inner) * 5) * 0.42; // from a shelf's edge and back to it (2026-12-22: they hung before the books, on nothing)
      links.push(onSide(fuse([bar([s, y, 0.2], [s + 0.12, y - 0.2, 0.22], 0.015, IRON), bar([s + 0.12, y - 0.2, 0.22], [s + 0.3, y, 0.2], 0.015, IRON)]), seg.side, seg.inner));
    }
  }
  if (links.length) lay(x, 'trim', fuse(links));
}

/** The vaults: round doors of steel let into the walls, their wheels, bolts and hinges. */
function vaults(x: RoomCtx): void {
  const [doors, wheels]: G[][] = [[], []];
  for (const seg of wallsOf(x)) {
    if (seg.inner > 2.5) continue;
    for (let s = seg.s0 + 1.6; s < seg.s1 - 1.4; s += 3.2) {
      doors.push(onSide(fuse([cy(1.0, 1.0, 0.1, 24, 0, 0, 0, [0.36, 0.36, 0.38]).rotateX(Math.PI / 2).translate(s, 1.3, 0.05), cy(0.82, 0.82, 0.06, 24, 0, 0, 0, [0.3, 0.3, 0.32]).rotateX(Math.PI / 2).translate(s, 1.3, 0.12), bx(0.2, 0.5, 0.12, s + 0.98, 0.85, 0.08, IRON), bx(0.2, 0.5, 0.12, s + 0.98, 1.4, 0.08, IRON)]), seg.side, seg.inner));
      const wheel: G[] = [tint(new THREE.TorusGeometry(0.32, 0.03, 5, 16).translate(s, 1.3, 0.24), BRASS), cy(0.08, 0.08, 0.1, 10, 0, 0, 0, BRASS).rotateX(Math.PI / 2).translate(s, 1.3, 0.2)];
      for (let k = 0; k < 4; k++) wheel.push(rod([s, 1.3, 0.24], [s + Math.cos((k * Math.PI) / 2) * 0.32, 1.3 + Math.sin((k * Math.PI) / 2) * 0.32, 0.24], 0.02, 0.02, 5, BRASS));
      wheels.push(onSide(fuse(wheel), seg.side, seg.inner));
    }
  }
  if (doors.length) lay(x, 'trim', fuse(doors));
  if (wheels.length) lay(x, 'trim', fuse(wheels));
}

/** The bindery: its iron standing press on the far wall's bench, hides hung to cure, sheets drying on lines strung across overhead. */
function bindery(x: RoomCtx): void {
  const W = x.half - 0.5;
  const H = x.top - x.floor;
  lay(x, 'wood', onSide(fuse([bx(4, 0.1, 0.8, 0, 0.9, 0.4, OAK), bx(0.12, 0.9, 0.7, -1.9, 0, 0.4, OAK), bx(0.12, 0.9, 0.7, 1.9, 0, 0.4, OAK)]), 'v+', W));
  lay(x, 'trim', onSide(fuse([bx(0.1, 1.6, 0.1, -0.5, 1.0, 0.4, IRON), bx(0.1, 1.6, 0.1, 0.5, 1.0, 0.4, IRON), bx(1.2, 0.18, 0.3, 0, 2.5, 0.4, IRON), rod([0, 1.6, 0.4], [0, 2.9, 0.4], 0.05, 0.05, 8, IRON), bar([-0.6, 2.9, 0.4], [0.6, 2.9, 0.4], 0.04, IRON), bx(0.9, 0.12, 0.6, 0, 1.4, 0.4, [0.3, 0.3, 0.3]), bx(0.8, 0.3, 0.5, 0, 1.0, 0.4, PAPER)]), 'v+', W));
  for (let k = 0; k < 4; k++) {
    const v = -5 + k * 3;
    lay(x, 'trim', bar([-W, H - 1.2, v], [W, H - 1.25, v], 0.01, [0.5, 0.46, 0.38]));
    const sheets: G[] = [];
    for (let j = 0; j < 9; j++) { const u = -W + 1.4 + j * 1.6 + hash(j, k) * 0.4; sheets.push(bx(0.42, 0.56, 0.022, u, H - 1.8 - 0.05 * (u + W) / (2 * W) + 0.05, v, [PAPER[0], PAPER[1] * 0.96, PAPER[2] * 0.9])); }
    lay(x, 'cloth', moved(fuse(sheets), { pivot: [0, H - 1.22, v], axis: [1, 0, 0], swing: 0.03, rate: 0.5, phase: k }));
  }
  for (const s of hangs(x, 'v-', 1.2, 1.8, 3.5, 0.9)) lay(x, 'cloth', onSide(fuse([bx(0.06, 0.06, 0.3, s, 3.4, 0.15, IRON), turn(tint(new THREE.BoxGeometry(1.1, 1.5, 0.02).translate(s, 2.67, 0.32), [0.44, 0.32, 0.22]), [s, 3.4, 0.32], 0.04, 0, 0.05)]), 'v-', W)); // (2026-12-22: on the wall that has no shelves)
}

/** The book lift's shaft head: its wheel turning slowly under the roof, the ropes running down past the stair. */
function lift(x: RoomCtx): void {
  const H = x.top - x.floor;
  const [wu, wv] = [2.3, 6.6];
  lay(x, 'beam', bar([-3, H - 0.4, wv], [3, H - 0.4, wv], 0.24, OAK));
  const wheel: G[] = [tint(new THREE.TorusGeometry(0.7, 0.07, 6, 20).rotateY(Math.PI / 2), IRON)];
  for (let k = 0; k < 6; k++) wheel.push(rod([0, 0, 0], [0, Math.cos((k * Math.PI) / 3) * 0.7, Math.sin((k * Math.PI) / 3) * 0.7], 0.03, 0.03, 5, IRON));
  wheel.push(cy(0.1, 0.1, 0.3, 10, 0, 0, 0, IRON).rotateZ(Math.PI / 2).translate(0.15, 0, 0));
  lay(x, 'trim', moved(fuse(wheel).translate(wu, H - 1.2, wv), { pivot: [wu, H - 1.2, wv], axis: [1, 0, 0], spin: 0.25 }));
  for (const dv of [-0.7, 0.7]) lay(x, 'trim', bar([wu, H - 1.2, wv + dv], [wu, -3.5, wv + dv], 0.03, [0.46, 0.4, 0.3]));
}

const plain = (extra?: (x: RoomCtx) => void): RoomOwnFn => (x) => extra?.(x);

export const LIBRARY_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'library/foyer': foyer,
  'library/reading': reading,
  'library/circulation': circulation,
  'library/stacks_w': (x) => stacks(x),
  'library/stacks_e': (x) => stacks(x),
  'library/catalogue': catalogue,
  'library/periodicals': periodicals,
  'library/restricted': restricted,
  'library/sealed_stacks': sealedStacks,
  'library/vaults': vaults,
  'library/bindery': bindery,
  'library/lift': lift,
  'library/descent': plain((x) => pendant(x, 0, 0, 3.4, 6)),
};

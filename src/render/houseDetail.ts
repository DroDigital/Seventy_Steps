/**
 * What gives a house's walls their depth (2026-12-12, docs/DECISIONS.md: "recessed windows, deeper doorways, damaged masonry"): a window's
 * glass set back in a casing a hand deep under a lintel of the town's own (a stone head on brick and stone, a drip cap on clapboard, a
 * rough plank on a hovel) over a sill that stands out; a doorway cased as deep with a panelled or planked leaf, a knob and a threshold;
 * dressed quoins and a string course on brick and stone, a frieze board under a clapboard eave; chimney pots; and the wear of a town in
 * decay: clapboards gone and one hanging, facing fallen from brick, a stone wall patched. All of it stands out from the wall, which
 * stays the one box its collider is. In the house's own frame (front toward +z, feet at y = 0). Draws only from its own stream.
 */

import * as THREE from 'three';
import type { Rng } from '../core/rng';
import { box, tileUv } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';

export type HouseStyle = 'clapboard' | 'brick' | 'stone' | 'hovel';

/** How far a casing stands out from the wall: the glass is 7 cm out, so it lies this much less deep in it. */
export const REVEAL = 0.21;
const BRASS: Rgb = [0.62, 0.5, 0.26];
const VOID: Rgb = [0.05, 0.05, 0.055];
const PATCH = 0.05; // metres a patch of masonry stands proud

type At = (w: number, h: number, d: number, dx: number, dy: number, dz: number, c: Rgb) => THREE.BufferGeometry;

/** A window's casing about its glass: head, foot and jambs `REVEAL` deep, the lintel of its style over them and a sill standing out under; `at` places a box on the wall. */
export function casing(at: At, style: HouseStyle, trim: Rgb, stone: Rgb): THREE.BufferGeometry[] {
  const mid = REVEAL / 2 + 0.005;
  const parts = [
    at(0.95, 0.125, REVEAL, 0, -0.5875, mid, trim), // the foot
    ...[-1, 1].map((s) => at(0.125, 1.05, REVEAL, s * 0.4125, 0, mid, trim)), // the jambs
  ];
  if (style === 'brick' || style === 'stone') {
    parts.push(at(1.3, 0.26, REVEAL + 0.05, 0, 0.655, mid + 0.025, stone)); // a stone head, wider than the opening
    parts.push(at(1.22, 0.1, 0.36, 0, -0.69, 0.18, stone)); // and a stone sill
  } else if (style === 'clapboard') {
    parts.push(at(0.95, 0.125, REVEAL, 0, 0.5875, mid, trim), at(1.2, 0.06, REVEAL + 0.14, 0, 0.68, mid + 0.07, trim)); // the head, and a drip cap over it
    parts.push(at(1.16, 0.08, 0.34, 0, -0.68, 0.17, trim));
  } else {
    parts.push(at(1.15, 0.16, REVEAL, 0, 0.6, mid, scaleRgb(trim, 0.55))); // a hovel's rough plank
    parts.push(at(1.05, 0.07, 0.26, 0, -0.67, 0.13, scaleRgb(trim, 0.55)));
  }
  return parts;
}

/** A doorway on the front at z = `wd`: the leaf set back between jambs `REVEAL` + 5 cm deep under a head, panelled (planked on a hovel), with a knob and a stone threshold. `trim` pieces and `stone` pieces. */
export function doorCase(wd: number, style: HouseStyle, leaf: Rgb, trim: Rgb, stone: Rgb): { trim: THREE.BufferGeometry[]; stone: THREE.BufferGeometry[] } {
  const deep = REVEAL + 0.05;
  const y0 = 0.4;
  const rough = style === 'hovel';
  const frame = rough ? scaleRgb(trim, 0.5) : style === 'clapboard' ? trim : stone;
  const out = [
    box(1.1, 2.1, 0.1, 0, y0 + 1.05, wd + 0.05, leaf),
    ...[-1, 1].map((s) => box(0.15, 2.18, deep, s * 0.625, y0 + 1.09, wd + deep / 2, frame)),
    box(1.4, 0.18, deep + 0.03, 0, y0 + 2.27, wd + (deep + 0.03) / 2, frame),
  ];
  if (rough) {
    for (const x of [-0.36, 0, 0.36]) out.push(box(0.3, 2.0, 0.03, x, y0 + 1.03, wd + 0.11, scaleRgb(leaf, x ? 0.9 : 1.12))); // three planks
    out.push(box(1.0, 0.12, 0.03, 0, y0 + 1.5, wd + 0.135, scaleRgb(leaf, 0.75)), box(1.0, 0.12, 0.03, 0, y0 + 0.5, wd + 0.135, scaleRgb(leaf, 0.75))); // and their ledges
  } else {
    for (const sx of [-1, 1]) for (const [y, h] of [[1.52, 0.86], [0.58, 0.7]]) out.push(box(0.38, h, 0.03, sx * 0.25, y0 + y, wd + 0.11, scaleRgb(leaf, 0.78))); // four panels, sunk in shade
    out.push(box(0.07, 0.07, 0.07, 0.42, y0 + 1.02, wd + 0.14, BRASS));
  }
  return { trim: out, stone: [tileUv(box(1.45, 0.1, 0.44, 0, y0 + 0.01, wd + 0.2, scaleRgb(stone, 0.92)), 1, 1)] };
}

/** Dressed quoins up the corners of a brick or stone house, long and short by turns, but on the side a wing or a turret joins (`skip`). For the material 'dressing': they stand 4.5 cm proud. */
export function quoins(wx: number, wd: number, h: number, skip: number, stone: Rgb): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const rows = Math.max(2, Math.floor((h - 0.5) / 0.92));
  for (const sx of [-1, 1]) {
    if (sx === skip) continue;
    for (const sz of [-1, 1]) {
      for (let i = 0; i < rows; i++) {
        const [a, b] = (i + (sx * sz > 0 ? 0 : 1)) % 2 ? [0.62, 0.34] : [0.34, 0.62];
        out.push(tileUv(box(a, 0.42, b, sx * (wx - a / 2 + 0.045), 0.95 + i * 0.92, sz * (wd - b / 2 + 0.045), scaleRgb(stone, i % 2 ? 1 : 0.92)), 1, 1));
      }
    }
  }
  return out;
}

/** The bands about a house: a string course between its storeys on brick and stone (where the windows leave room for one), and a frieze board under a clapboard's eaves. `floors`: its window rows' shares of its height. */
export function courses(wx: number, wd: number, h: number, floors: readonly number[], style: HouseStyle, pitched: boolean, trim: Rgb, stone: Rgb): { trim: THREE.BufferGeometry[]; dressing: THREE.BufferGeometry[] } {
  const out = { trim: [] as THREE.BufferGeometry[], dressing: [] as THREE.BufferGeometry[] };
  if (style === 'brick' || style === 'stone') {
    for (let i = 0; i + 1 < floors.length; i++) {
      const [low, high] = [0.4 + h * floors[i] + 0.8, 0.4 + h * floors[i + 1] - 0.76]; // the head of the row below, the sill of the row above
      if (high - low >= 0.2) out.dressing.push(tileUv(box(wx * 2 + 0.14, 0.16, wd * 2 + 0.14, 0, (low + high) / 2, 0, stone), wx, 0.16));
    }
  } else if (style === 'clapboard' && pitched) {
    out.trim.push(box(wx * 2 + 0.1, 0.26, wd * 2 + 0.1, 0, 0.4 + h - 0.4, 0, trim));
  }
  return out;
}

/** Two pots on a chimney's cap at (x, top, z). */
export const chimneyPots = (x: number, top: number, z: number, c: Rgb): THREE.BufferGeometry[] =>
  [-1, 1].map((s) => tileUv(box(0.24, 0.38, 0.24, x + s * 0.2, top + 0.19, z, scaleRgb(c, s > 0 ? 0.95 : 0.8)), 0.24, 0.38));

/**
 * The wear on a house's walls, by how far its town has decayed (`decay`, 0..1: the share of its dark windows boarded) and its age: on
 * clapboard, boards gone (the dark behind them) and now and then one hanging by a nail; on brick, facing fallen in ragged patches and
 * the dark mortar of its mending; on stone, a block or two reset in another stone. Each lies on a pier between the windows of the front and
 * back, or on a side wall clear of its one window. `dressing` pieces are masonry drawn nearer than the wall they lie on (a patch stands a
 * few centimetres proud, and nearer than 12 cm two faces of a wall's own material fight as the view turns: tests/objectView.test.ts),
 * `trim` the trim's.
 */
export function wear(rng: Rng, wx: number, wd: number, h: number, style: HouseStyle, decay: number, wallTint: Rgb, skip: number): { dressing: THREE.BufferGeometry[]; trim: THREE.BufferGeometry[] } {
  const out = { dressing: [] as THREE.BufferGeometry[], trim: [] as THREE.BufferGeometry[] };
  const n = Math.floor(1 + (2 + 9 * decay) * rng());
  const piers: number[] = []; // the middles of the piers between the front's window columns
  for (let x = -wx + 1.3 + 1.15; x <= wx - 1.2 - 1.0; x += 2.3) piers.push(x);
  for (let i = 0; i < n; i++) {
    const side = rng() < 0.6 || wd < 2.2 ? 0 : rng() < 0.5 ? -1 : 1; // 0: the front or the back; else a side wall
    if (side !== 0 && side === skip) continue;
    const face = rng() < 0.5 ? -1 : 1;
    const y = 0.9 + rng() * Math.max(0.4, h - 1.5);
    const along = side === 0 ? (piers.length ? piers[Math.floor(rng() * piers.length)] + (rng() - 0.5) * 0.1 : null) : face * (1.2 + rng() * Math.max(0.1, wd - 2.0));
    if (along === null || (side === 0 && face > 0 && Math.abs(along) < 1.6 && y < 3.2)) continue; // (not across the door)
    const put = (w: number, t: number, proud: number, dy: number, da: number, c: Rgb, tilt = 0, deep = 0.03): THREE.BufferGeometry => {
      const g = box(w, t, deep, 0, 0, 0, c);
      if (tilt) g.rotateZ(tilt);
      if (side !== 0) g.rotateY(Math.PI / 2);
      return side === 0 ? g.translate(along + da, y + dy, face * (wd + proud)) : g.translate(side * (wx + proud), y + dy, along + da);
    };
    if (style === 'clapboard' || style === 'hovel') {
      const w = 0.5 + rng() * 0.42;
      out.trim.push(put(w, 0.13, 0.02, 0, 0, VOID)); // a board gone
      if (rng() < 0.5) out.trim.push(put(w * 0.7, 0.13, 0.02, -0.15, (rng() - 0.5) * 0.2, VOID));
      if (rng() < 0.3 + 0.4 * decay) out.trim.push(put(w, 0.12, 0.045, -0.34, 0.06, scaleRgb(wallTint, 0.8), (rng() < 0.5 ? -1 : 1) * (0.18 + rng() * 0.2))); // and one hanging
    } else {
      const dark = style === 'brick' ? scaleRgb(mixRgb(wallTint, [0.42, 0.3, 0.26], 0.5), 0.62) : scaleRgb(mixRgb(wallTint, [0.6, 0.62, 0.58], 0.5), rng() < 0.5 ? 0.7 : 1.18);
      const w = 0.45 + rng() * 0.4;
      const tall = 0.5 + rng() * 0.5;
      out.dressing.push(tileUv(put(w, tall, 0, 0, 0, dark, 0, PATCH * 2), w, 0.6));
      if (rng() < 0.6) { // ragged: a second patch under the first, its head at the first's foot (not under it: two faces of one patch would fight)
        const low = 0.3 + rng() * 0.3;
        out.dressing.push(tileUv(put(w * 0.6, low, 0, -(tall + low) / 2, (rng() - 0.5) * 0.3, dark, 0, PATCH * 2), w * 0.6, 0.4));
      }
    }
  }
  return out;
}

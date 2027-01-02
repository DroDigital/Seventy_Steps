/**
 * What gives a house's walls their depth (2026-12-12, docs/DECISIONS.md: "recessed windows, deeper doorways, damaged masonry"): a window's
 * glass set back in a casing a hand deep under a lintel of the town's own (a stone head on brick and stone, a drip cap on clapboard, a
 * rough plank on a hovel) over a sill that stands out; a doorway cased as deep, with a threshold, about its leaf (houseDoor.ts);
 * dressed quoins and a string course on brick and stone, a frieze board under a clapboard eave; chimney pots; and the wear of a town in
 * decay: clapboards gone and one hanging, facing fallen from brick, a stone wall patched. Since 2026-12-12 the windows and the doorway
 * are set into the wall, which is cut for them (render/wallOpenings.ts); its outline is still the one box its collider is. In the house's own frame (front toward +z, feet at y = 0). Draws only from its own stream.
 */

import * as THREE from 'three';
import type { Rng } from '../core/rng';
import { doorLeaf, joined, type LeafSpec } from './houseDoor';
import { box, tileUv } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';

export type HouseStyle = 'clapboard' | 'brick' | 'stone' | 'hovel';

/**
 * How deep a window is set in its wall, by what the wall is built of (2026-12-12, asked for: "authentic wall recesses"; the wall is
 * cut there, render/wallOpenings.ts): a hand and a half in brick and stone, whose walls are thick, less in a frame house's clapboard
 * and a hovel's planks. A doorway is cut `DOOR_DEEPER` deeper than the windows beside it.
 */
export const recessOf = (style: HouseStyle): number => (style === 'brick' || style === 'stone' ? 0.2 : style === 'clapboard' ? 0.11 : 0.09);
export const DOOR_DEEPER = 0.05;
/** A window's opening in the wall: its sash's outer size. A doorway's: its leaf and the lining about it, from the wall's foot. */
export const WINDOW_OPENING = { w: 0.95, h: 1.3 } as const;
export const DOOR_OPENING = { w: 1.2, h: 2.24 } as const;
/** A stretch of one of a house's walls that something has already: its middle along the wall (x on the front and back, z on a side), half its breadth, its foot and its head. */
export interface Taken {
  face: '+z' | '-z' | '+x' | '-x';
  at: number;
  half: number;
  y0: number;
  y1: number;
}
const VOID: Rgb = [0.05, 0.05, 0.055];
const PATCH = 0.05; // metres a patch of masonry stands proud

type At = (w: number, h: number, d: number, dx: number, dy: number, dz: number, c: Rgb) => THREE.BufferGeometry;

/**
 * A window set in its wall: the sash (its stiles and rails about the glass) at the back of the opening, `recessOf(style)` in from the
 * wall's face, with its bars; on the face, the lintel of its style over the opening (a stone head on brick and stone, a head board and
 * drip cap on clapboard, a rough plank on a hovel) and the casing boards of a frame house beside it; and a sill that lines the
 * opening's floor and stands out of the wall under it. `at` places a box on the wall: dz is outward from its face, so the sash's is
 * less than zero. The glass itself is the caller's (lit or dark): it stands at `glassDepth(style)`.
 */
export function casing(at: At, style: HouseStyle, trim: Rgb, stone: Rgb): THREE.BufferGeometry[] {
  const r = recessOf(style);
  const sash = -r + 0.035; // the sash's middle: 7 cm thick, its back at the opening's depth
  const rough = style === 'hovel';
  const wood = rough ? scaleRgb(trim, 0.55) : trim;
  const parts = [
    at(0.95, 0.125, 0.07, 0, -0.5875, sash, wood), // the bottom rail
    at(0.95, 0.125, 0.07, 0, 0.5875, sash, wood), // the top rail
    ...[-1, 1].map((s) => at(0.125, 1.05, 0.07, s * 0.4125, 0, sash, wood)), // the stiles
    at(0.05, 1.05, 0.05, 0, 0, -r + 0.095, wood), // the bars: one upright, one across above the middle (a sash's meeting rail), 7 cm before the glass
    at(0.7, 0.05, 0.05, 0, 0.08, -r + 0.095, wood),
  ];
  if (style === 'brick' || style === 'stone') {
    parts.push(at(1.3, 0.26, 0.11, 0, 0.78, 0.015, stone)); // a stone head over the opening, wider than it, 7 cm proud
    parts.push(at(1.22, 0.1, r + 0.13, 0, -0.69, (0.15 - r) / 2, stone)); // and a stone sill, from the sash out past the wall's face (each sill's back a finger before the sash's: 2026-12-22)
  } else if (style === 'clapboard') {
    parts.push(at(1.21, 0.14, 0.05, 0, 0.72, 0.015, trim), at(1.3, 0.05, 0.13, 0, 0.815, 0.055, trim)); // the head board, and a drip cap over it
    for (const sd of [-1, 1]) parts.push(at(0.12, 1.3, 0.05, sd * 0.535, 0, 0.015, trim)); // the casing boards beside the opening
    parts.push(at(1.21, 0.08, r + 0.11, 0, -0.68, (0.13 - r) / 2, trim));
  } else {
    parts.push(at(1.15, 0.16, 0.06, 0, 0.73, 0.02, wood)); // a hovel's rough plank over the hole
    parts.push(at(1.05, 0.07, r + 0.06, 0, -0.67, (0.08 - r) / 2, wood));
  }
  return parts;
}

/** Where a window's glass stands, out from its wall's face (less than zero: within the wall): 2 cm behind its sash's face, 7 behind its bars'. */
export const glassDepth = (style: HouseStyle): number => -recessOf(style) + 0.02;

/** A doorway's leaf: its size, how high its foot stands, and how thick it is (its face is so far before the back of its opening). A hovel's boards are nailed `HOVEL_BOARDS` before that. */
export const LEAF = { w: 1.1, h: 2.14, foot: 0.4, thick: 0.1 } as const;
const HOVEL_BOARDS = 0.025;
/** How far in from the wall's face the face of a door's leaf is. */
export const leafDepth = (style: HouseStyle): number => recessOf(style) + DOOR_DEEPER - LEAF.thick - (style === 'hovel' ? HOVEL_BOARDS : 0);

/** The pieces of a doorway, by what they are made of. */
export interface DoorCase { stone: THREE.BufferGeometry[]; door: THREE.BufferGeometry[]; metal: THREE.BufferGeometry[] }

/**
 * A doorway on the front at z = `wd`, set in the wall: the leaf (render/houseDoor.ts) at the back of an opening cut `recessOf(style)` +
 * `DOOR_DEEPER` deep; a lining on the opening's jambs and head; an architrave about it on the wall's face, with a raised band at its outer
 * edge, on plinths, under a cap (`capped`: no hood or pediment is over it; a hovel has plain planks); and a stone threshold from the leaf out over the step.
 */
export function doorCase(wd: number, style: HouseStyle, leaf: LeafSpec, trim: Rgb, stone: Rgb, capped = true): DoorCase {
  const deep = recessOf(style) + DOOR_DEEPER;
  const y0 = LEAF.foot;
  const rough = style === 'hovel';
  const frame = rough ? scaleRgb(trim, 0.5) : style === 'clapboard' ? trim : stone;
  const { wood, metal } = doorLeaf(leaf, LEAF.w, LEAF.h);
  for (const g of [...wood, ...metal]) g.translate(0, y0, wd - leafDepth(style));
  const out = [
    ...[-1, 1].map((s) => box(0.05, 2.14, deep, s * 0.575, y0 + 1.07, wd - deep / 2, frame)), // the lining of the jambs
    box(1.2, 0.1, deep, 0, y0 + 2.19, wd - deep / 2, frame), // and of the head
    ...[-1, 1].map((s) => box(0.12, 2.3, 0.05, s * 0.66, y0 + 1.15, wd + 0.015, frame)), // the architrave on the wall's face
    box(1.5, 0.16, 0.07, 0, y0 + 2.32, wd + 0.025, frame),
  ];
  if (!rough && capped) {
    for (const s of [-1, 1]) out.push(box(0.035, 1.99, 0.075, s * 0.7075, y0 + 1.245, wd + 0.0275, scaleRgb(frame, 1.06)), box(0.15, 0.25, 0.095, s * 0.67, y0 + 0.125, wd + 0.0375, scaleRgb(frame, 0.92)));
    out.push(box(1.62, 0.05, 0.13, 0, y0 + 2.425, wd + 0.055, scaleRgb(frame, 1.06)), box(1.54, 0.03, 0.1, 0, y0 + 2.385, wd + 0.04, scaleRgb(frame, 0.85)));
  }
  return { door: [...wood, ...out.map((g, i) => joined(g, i, rough, leaf.peeled, leaf.seed))], metal, stone: [tileUv(box(1.45, 0.06, deep + 0.42, 0, y0 + 0.03, wd + (0.42 - deep) / 2, scaleRgb(stone, 0.92)), 1, 1)] }; // (laid on the footing's top, not sunk 4 cm in it: tests/propSettle read its underside inside the footing as a part over the air)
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
      if (high - low >= 0.2) out.dressing.push(tileUv(box(wx * 2 + 0.13, 0.16, wd * 2 + 0.13, 0, (low + high) / 2, 0, stone), wx, 0.16)); // (6.5 cm proud: a mended patch stands 5, a quoin 4.5)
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
export function wear(rng: Rng, wx: number, wd: number, h: number, style: HouseStyle, decay: number, wallTint: Rgb, skip: number, taken: readonly Taken[] = [], clear: { x: number; y: number } = { x: 1.6, y: 3.2 }): { dressing: THREE.BufferGeometry[]; trim: THREE.BufferGeometry[] } {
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
    if (along === null || (side === 0 && face > 0 && Math.abs(along) < clear.x && y < clear.y)) continue; // (not across the door)
    const wall = side === 0 ? (face > 0 ? '+z' : '-z') : side > 0 ? '+x' : '-x';
    if (taken.some((q) => q.face === wall && Math.abs(q.at - along) < q.half + 0.5 && y + 0.5 > q.y0 && y - 0.7 < q.y1)) continue; // (2026-12-28: nor under a shutter, a casing or a bay)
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

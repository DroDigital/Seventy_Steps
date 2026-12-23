/**
 * Akeley's farmhouse and the Outer Ones' works under it ("The Whisperer in Darkness", 2026-12-12): the Morris-chair of the darkened
 * study, the dressing-gown slumped in it and on it "the face and hands of Henry Wentworth Akeley", waxen, left behind; a shelf of the
 * "shiny metal cylinders about a foot high and somewhat less in diameter, with three curious sockets set in an isosceles triangle
 * over the front convex surface of each"; the machines that gave a brain its senses, "one with vacuum tubes and a sounding-board,
 * another a small box with a lens"; and the Black Stone, "with the half-worn hieroglyphs". Each in its own frame, front toward +z,
 * fitted to its kit's box. Render only.
 */

import type { Prop } from '../../world/props';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { ball, bx, dr, fit, hsh, mul, one, Parts, rod, taper, type Geo } from './wakingBKit';

/** A cable from `a` to `b` sagging `drop` at its middle, `r` thick. */
function sagRod(a: readonly [number, number, number], b: readonly [number, number, number], drop: number, r: number, c: Rgb): Geo {
  const pt = (t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  const parts: Geo[] = [];
  for (let k = 0; k < 6; k++) parts.push(rod(pt(k / 6), pt((k + 1) / 6), r, c, 4));
  return one(parts);
}

const STEEL: Rgb = [0.62, 0.64, 0.66]; // "shiny metal"
const SOCKET: Rgb = [0.12, 0.12, 0.13];
const WAX: Rgb = [0.84, 0.74, 0.6]; // the face and hands: "a waxen, deathlike" pallor
const GOWN: Rgb = [0.24, 0.2, 0.24];
const PINE: Rgb = [0.45, 0.33, 0.22];
const TUBE: Rgb = [0.95, 0.62, 0.32]; // a vacuum tube's filament, glowing
const LENS: Rgb = [0.5, 0.62, 0.68];

/** One brain-cylinder at (x, y, z), its sockets toward +z: `r` its radius (a foot high is 0.3 m, 0.12 across). */
export function cylinder(out: Parts, x: number, y: number, z: number, k = 1, lit = false): void {
  const [r, h] = [0.12 * k, 0.3 * k];
  out.add('metal', dr(r, r, h, x, y, z, mul(STEEL, 0.9 + 0.15 * hsh(x, z)), 12), dr(r * 1.04, r * 1.04, 0.02 * k, x, y + h - 0.02 * k, z, mul(STEEL, 1.1), 12), dr(r * 1.04, r * 1.04, 0.02 * k, x, y, z, mul(STEEL, 1.1), 12)); // its body and its two bands
  const sockets: [number, number][] = [[0, 0.21], [-0.045, 0.11], [0.045, 0.11]]; // three in an isosceles triangle
  for (const [sx, sy] of sockets) out.add('metal', ball(0.022 * k, x + sx * k, y + sy * k, z + r * 0.98, SOCKET, 0.7, 0));
  if (lit) out.add('glow', ball(0.008 * k, x, y + 0.21 * k, z + r * 1.12, [0.72, 0.84, 0.95], 1, 0)); // a socket with its connexion live
}

/** The Morris-chair: its frame of oak, slats under its arms, the back reclined, the cushions; the dressing-gown slumped in it, and on its seat and arms the waxen face and the two hands. */
function morris(p: Prop): Piece[] {
  const out = new Parts();
  const oak = mul(PINE, 0.7);
  for (const e of [-1, 1]) {
    out.add('wood', bx(0.08, 0.62, 0.08, e * 0.34, 0, 0.3, oak), bx(0.08, 0.62, 0.08, e * 0.34, 0, -0.3, oak)); // its legs
    out.add('wood', bx(0.14, 0.05, 0.8, e * 0.34, 0.62, 0, mul(oak, 1.15))); // its broad flat arm
    for (let i = 0; i < 4; i++) out.add('wood', bx(0.03, 0.26, 0.05, e * 0.34, 0.33, -0.24 + i * 0.16, oak)); // the slats under it
  }
  out.add('wood', bx(0.68, 0.08, 0.66, 0, 0.3, 0, oak), bx(0.75, 0.08, 0.06, 0, 0.36, 0.33, oak)); // its seat's frame
  const back = [bx(0.62, 0.9, 0.06, 0, 0, 0, oak), bx(0.6, 0.8, 0.12, 0, 0.05, 0.08, [0.36, 0.22, 0.16])]; // the back and its cushion, reclined about the rod behind it
  out.add('wood', back[0]!.rotateX(-0.42).translate(0, 0.4, -0.3)); out.add('cloth', back[1]!.rotateX(-0.42).translate(0, 0.4, -0.3));
  out.add('wood', rod([-0.4, 0.62, -0.42], [0.4, 0.62, -0.42], 0.02, mul(oak, 0.8), 6)); // the rod the back is set by
  out.add('cloth', bx(0.6, 0.12, 0.6, 0, 0.38, 0.02, [0.36, 0.22, 0.16])); // the seat's cushion
  // the dressing-gown, slumped as a man was in it, empty
  out.add('cloth', taper(0.56, 0.32, 0.4, 0.22, 0.52, 0, 0.5, -0.12, GOWN, 0, -0.1).rotateX(-0.35), bx(0.5, 0.14, 0.5, 0, 0.5, 0.06, mul(GOWN, 0.9)), bx(0.36, 0.08, 0.32, 0, -0.04, 0, mul(GOWN, 0.85)).rotateX(0.9).translate(0, 0.32, 0.42)); // its skirt over the seat's edge
  out.add('cloth', bx(0.1, 0.06, 0.42, -0.3, 0.68, 0.06, mul(GOWN, 0.95)), bx(0.1, 0.06, 0.42, 0.3, 0.68, 0.06, mul(GOWN, 0.95))); // its sleeves along the arms
  // the face, a hollow mask fallen on the gown's lap, and the hands at the ends of the sleeves
  out.add('wax', ball(0.1, 0.02, 0.66, 0.18, WAX, 1.25, 1).scale(1, 1, 0.45).translate(0, 0, 0.1), bx(0.025, 0.05, 0.02, 0.02, 0.69, 0.235, mul(WAX, 0.85)));
  for (const e of [-1, 1]) {
    out.add('wax', bx(0.09, 0.03, 0.17, e * 0.3, 0.71, 0.32, WAX));
    for (let f = 0; f < 4; f++) out.add('wax', bx(0.016, 0.02, 0.08, e * 0.3 + (f - 1.5) * 0.02, 0.715, 0.43, mul(WAX, 0.95))); // the fingers
  }
  out.add('wax', bx(0.06, 0.012, 0.06, -0.05, 0.69, 0.22, [0.12, 0.08, 0.06]), bx(0.06, 0.012, 0.06, 0.08, 0.69, 0.22, [0.12, 0.08, 0.06])); // the eyes' holes
  return fit(out.done(), p.w / 0.48, p.h / 1.25, p.d / 0.52);
}

/** A shelf of brain-cylinders: a rack of plain pine against the wall, four boards, the cylinders in a row on each with their sockets out, a few with their leads hung from them. Back to −z. */
function shelf(p: Prop): Piece[] {
  const out = new Parts();
  const w = 1.5;
  for (const e of [-1, 1]) out.add('wood', bx(0.06, 2.4, 0.34, e * (w - 0.03), 0, 0, mul(PINE, 0.85)));
  out.add('wood', bx(w * 2 - 0.1, 2.36, 0.03, 0, 0.02, -0.14, mul(PINE, 0.55))); // (its back let in between its sides)
  for (let k = 0; k < 4; k++) {
    const y = 0.3 + k * 0.56;
    out.add('wood', bx(w * 2 - 0.1, 0.04, 0.29, 0, y, 0.015, PINE));
    for (let i = 0; i < 9; i++) {
      if (hsh(p.seed + k, i) < 0.12) continue; // a place empty
      cylinder(out, -w + 0.2 + i * 0.32, y + 0.04, -0.01, 0.85, hsh(i, p.seed + k) < 0.3);
    }
  }
  out.add('wood', bx(w * 2, 0.06, 0.36, 0, 2.38, 0, mul(PINE, 0.9)));
  return fit(out.done(), p.w / w, p.h / 2.44, p.d / 0.18);
}

/** The machines that gave a brain its senses: a table bearing a box of vacuum tubes under a sounding-board, a smaller box with a lens on an arm, and one cylinder wired to both. */
function machine(p: Prop): Piece[] {
  const out = new Parts();
  for (const e of [-1, 1]) for (const f of [-1, 1]) out.add('wood', bx(0.06, 0.78, 0.06, e * 0.82, 0, f * 0.42, mul(PINE, 0.8)));
  out.add('wood', bx(1.74, 0.05, 0.94, 0, 0.78, 0, PINE), bx(1.6, 0.05, 0.8, 0, 0.25, 0, mul(PINE, 0.8)));
  // the box of tubes, and its sounding-board: a dished disc on its back
  out.add('metal', bx(0.6, 0.36, 0.36, -0.42, 0.83, -0.08, [0.22, 0.2, 0.18]), bx(0.54, 0.02, 0.3, -0.42, 1.19, -0.08, [0.3, 0.28, 0.25]));
  for (let i = 0; i < 4; i++) {
    out.add('glassware', dr(0.035, 0.03, 0.14, -0.62 + i * 0.13, 1.21, -0.04, [0.7, 0.72, 0.68], 8), ball(0.032, -0.62 + i * 0.13, 1.35, -0.04, [0.7, 0.72, 0.68], 1, 1));
    out.add('glow', dr(0.008, 0.008, 0.1, -0.62 + i * 0.13, 1.22, -0.04, TUBE, 4));
  }
  out.add('metal', dr(0.32, 0.22, 0.06, 0, 0, 0, [0.3, 0.26, 0.2], 16).rotateX(Math.PI / 2).translate(-0.42, 1.08, -0.3), rod([-0.42, 1.08, -0.27], [-0.42, 1.0, -0.22], 0.02, [0.2, 0.2, 0.2], 5)); // the sounding-board, standing behind it
  // the box with its lens on a jointed arm, turned to look out
  out.add('metal', bx(0.28, 0.22, 0.24, 0.42, 0.83, 0.02, [0.24, 0.22, 0.2]), rod([0.42, 1.05, 0.02], [0.46, 1.32, 0.08], 0.018, [0.3, 0.3, 0.3], 5), rod([0.46, 1.32, 0.08], [0.46, 1.36, 0.2], 0.018, [0.3, 0.3, 0.3], 5));
  out.add('metal', dr(0.06, 0.06, 0.08, 0, 0, 0, [0.2, 0.2, 0.2], 12).rotateX(Math.PI / 2).translate(0.46, 1.36, 0.19));
  out.add('glassware', dr(0.045, 0.045, 0.01, 0, 0, 0, LENS, 12).rotateX(Math.PI / 2).translate(0.46, 1.36, 0.268));
  // the cylinder it serves, and the leads from its sockets to each machine
  cylinder(out, 0.05, 0.83, 0.12, 1, true);
  out.add('metal', sagRod([0.05, 1.04, 0.24], [-0.2, 0.9, 0.12], 0.06, 0.008, [0.1, 0.1, 0.1]), sagRod([0.1, 0.94, 0.24], [0.32, 0.9, 0.1], 0.04, 0.008, [0.1, 0.1, 0.1]));
  out.add('metal', sagRod([-0.7, 0.83, -0.2], [-0.82, 0.05, -0.45], 0.25, 0.012, [0.08, 0.08, 0.08])); // a cable down off the table's back, to the floor
  return fit(out.done(), p.w / 0.9, p.h / 1.5, p.d / 0.5);
}

/** The Black Stone on a stand: a slab of black stone, its face crowded with half-worn hieroglyphs, propped on an easel of rough pine. */
function stone(p: Prop): Piece[] {
  const out = new Parts();
  out.add('wood', rod([-0.3, 0, 0.18], [-0.12, 1.1, -0.04], 0.025, PINE, 5), rod([0.3, 0, 0.18], [0.12, 1.1, -0.04], 0.025, PINE, 5), rod([0, 0, -0.3], [0, 1.05, -0.06], 0.025, PINE, 5), bx(0.66, 0.05, 0.12, 0, 0.42, 0.12, PINE));
  const g: Geo = taper(0.6, 0.18, 0.54, 0.15, 0.7, 0, 0, 0, [0.06, 0.06, 0.07]).rotateX(-0.2).translate(0, 0.46, 0.1);
  out.add('stone', g);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) { // the hieroglyphs, worn: some gone
    if (hsh(r * 7 + i, p.seed) < 0.3) continue;
    out.add('stone', bx(0.05 + hsh(i, r) * 0.03, 0.06, 0.03, -0.2 + i * 0.08, 0, 0, mul([0.18, 0.18, 0.2], 0.8 + 0.4 * hsh(r, i))).rotateX(-0.2).translate(0, 0.55 + r * 0.1, 0.19 - r * 0.02));
  }
  return fit(out.done(), p.w / 0.36, p.h / 1.2, p.d / 0.32);
}

export const AK_SHAPES = { ak_chair: morris, ak_shelf: shelf, ak_machine: machine, ak_stone: stone };

/**
 * The Great Race's archives under Pnakotus ("The Shadow Out of Time", 2026-12-12): the "rectangular vaults of rustless metal" the
 * records were kept in, the cases' doors with their "curved knobs" and the hieroglyphs of their titles; one of the great trap-doors
 * "banded with metal", sealed down over the black abysses from which the wind came; a reading-desk of their height and kind, a
 * pedestal with its sloping top for a Great Race's tentacle-hands; and a block of the corridors' "curved-topped" masonry fallen.
 * Each in its own frame, front toward +z. Render only.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { tint } from '../meshKit';
import { bx, dr, fit, hsh, mul, Parts, taper, type Geo } from './wakingBKit';

export const CASE_METAL: Rgb = [0.42, 0.44, 0.4]; // the rustless metal, dull grey-green with age
export const BASALT: Rgb = [0.2, 0.2, 0.22];
const KNOB: Rgb = [0.62, 0.58, 0.44];

/** A curved-topped block (a slab with its top a half-round), `w` wide, `h` to its crown, `d` deep; its foot at the origin. */
export function arched(w: number, h: number, d: number, c: Rgb, sides = 10): Geo {
  const r = w / 2;
  const sh = new THREE.Shape();
  sh.moveTo(-r, 0);
  sh.lineTo(r, 0);
  sh.lineTo(r, h - r);
  sh.absarc(0, h - r, r, 0, Math.PI, false);
  sh.lineTo(-r, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: sides }).translate(0, 0, -d / 2);
  g.computeVertexNormals();
  return tint(g.toNonIndexed(), c);
}

/** One bank of the record cases, all metal: rows of square doors, each with its knobbed fastening and its title cut as dots, the bank's frame and plinth; its back at z = −0.31, its front +z. */
export function caseGeos(w: number, rows: number, cols: number, seed: number): Geo[] {
  const g: Geo[] = [];
  const m = mul(CASE_METAL, 0.9 + 0.2 * hsh(seed, 1));
  const cell = w / cols;
  const h = rows * cell;
  g.push(bx(w + 0.12, 0.18, 0.62, 0, 0, 0, mul(m, 0.7)), bx(w + 0.12, 0.1, 0.62, 0, 0.18 + h, 0, mul(m, 0.8))); // plinth and cornice
  g.push(bx(w, h, 0.5, 0, 0.18, -0.04, mul(m, 0.55))); // the body
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const [x, y] = [-w / 2 + (k + 0.5) * cell, 0.18 + (r + 0.5) * cell];
    g.push(bx(cell - 0.05, cell - 0.05, 0.03, x, y - cell / 2 + 0.025, 0.225, mul(m, 0.9 + 0.2 * hsh(r, k + seed))));
    for (const e of [-1, 1]) g.push(dr(0.035, 0.022, 0.05, 0, 0, 0, KNOB, 6).rotateX(Math.PI / 2).translate(x + e * cell * 0.3, y, 0.235)); // the curved knobs
    for (let d = 0; d < 3; d++) g.push(bx(0.025, 0.025, 0.012, x - 0.08 + d * 0.08, y + cell * 0.28, 0.245, mul(m, 0.45))); // its title in dots
  }
  for (let k = 0; k <= cols; k++) g.push(bx(0.035, h, 0.04, -w / 2 + k * cell, 0.18, 0.23, mul(m, 1.15))); // the uprights between
  return g;
}

/** A free-standing case of the records, six rows high. */
function recordCase(p: Prop): Piece[] {
  const out = new Parts();
  out.add('metal', ...caseGeos(1.8, 6, 5, p.seed));
  return fit(out.done(), p.w / 0.96, p.h / 2.44, p.d / 0.31);
}

/** A great trap-door laid flush in the floor over an abyss: a round of dark stone banded with metal, its seal and its bolts; it does not open. */
function trapDoor(p: Prop): Piece[] {
  const out = new Parts();
  const m = mul(CASE_METAL, 0.85);
  out.add('stone', dr(1.5, 1.45, 0.06, 0, 0, 0, mul(BASALT, 1.2), 24)); // its rim, a step proud of the floor
  out.add('metal', dr(1.3, 1.3, 0.1, 0, 0, 0, mul(m, 0.75), 24)); // the lid
  for (const a of [0, Math.PI / 2]) out.add('metal', bx(2.66, 0.05, 0.16, 0, 0.1, 0, m).rotateY(a)); // the bands across
  out.add('metal', dr(1.2, 1.2, 0.04, 0, 0.1, 0, mul(m, 1.1), 24).scale(1, 1, 1), dr(1.08, 1.08, 0.045, 0, 0.1, 0, mul(m, 0.6), 24)); // the band round
  out.add('metal', dr(0.32, 0.28, 0.08, 0, 0.14, 0, mul(m, 1.2), 12), dr(0.18, 0.16, 0.05, 0, 0.22, 0, KNOB, 10)); // the seal
  for (let k = 0; k < 12; k++) { // the bolts round its rim
    const a = (k / 12) * Math.PI * 2;
    out.add('metal', dr(0.05, 0.04, 0.05, Math.sin(a) * 1.36, 0.1, Math.cos(a) * 1.36, KNOB, 6));
  }
  return fit(out.done(), p.w / 1.5, p.h / 0.27, p.d / 1.5);
}

/** A reading-pedestal of the Great Race's: a fluted shaft of their height (they were ten feet), a sloping top with a book of their kind on it. */
function lectern(p: Prop): Piece[] {
  const out = new Parts();
  const s = mul(BASALT, 1.3 + 0.2 * hsh(p.seed, 2));
  out.add('stone', taper(0.9, 0.9, 0.6, 0.6, 0.25, 0, 0, 0, mul(s, 0.9)), taper(0.42, 0.42, 0.34, 0.34, 1.75, 0, 0.25, 0, s), taper(1.1, 0.8, 1.1, 0.8, 0.12, 0, -0.06, 0, mul(s, 1.1)).rotateX(0.35).translate(0, 2.1, 0));
  out.add('cloth', bx(0.78, 0.06, 0.56, 0, 0.05, 0, [0.42, 0.3, 0.2]).rotateX(0.35).translate(0, 2.1, 0)); // a book of the records
  return fit(out.done(), p.w / 0.55, p.h / 2.3, p.d / 0.45);
}

/** A curved-topped block fallen from a corridor's wall, on its side, cracked, its face's carving still on it. */
function block(p: Prop): Piece[] {
  const out = new Parts();
  const s = mul(BASALT, 1.2 + 0.25 * hsh(p.seed, 3));
  out.add('stone', arched(1.6, 2.2, 1.1, s).rotateZ(Math.PI / 2).translate(1.1, 0.8, 0));
  out.add('stone', bx(0.6, 0.4, 0.5, -1.5, 0, 0.4, mul(s, 0.9)).rotateY(0.4), bx(0.35, 0.25, 0.3, -1.1, 0, -0.5, mul(s, 1.05)).rotateY(-0.7)); // its broken pieces
  return fit(out.done(), p.w / 1.3, p.h / 1.6, p.d / 0.65);
}

export const AR_SHAPES = { ar_case: recordCase, ar_trap: trapDoor, ar_lectern: lectern, ar_block: block };

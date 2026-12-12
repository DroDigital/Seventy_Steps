/**
 * The things that stand in a wall's niches (2026-12-12; which stand where: data/nicheThings.ts). Each is built in the niche's own frame:
 * x along the wall from the niche's middle, y up from its sill, z out of the wall, the wall's face at z = 0 and the niche's back at
 * z = -`deep`. Every thing stands wholly within the recess (`REACH` to either side of its middle line), so none needs a collider and
 * none is walked into. They are carved or set-down things of the room's own stone, vertex-coloured, for the wall trim's material.
 * Geometry only; no light: a niche's candles are burnt out.
 */

import * as THREE from 'three';
import type { Rng } from '../core/rng';
import type { NicheThing } from '../data/nicheThings';
import { box, tint } from './meshKit';
import { scaleRgb, type Rgb } from './palette';

const REACH = 0.125; // metres a thing may reach before and behind the recess's middle line
const WAX: Rgb = [0.86, 0.8, 0.64];
const BONE: Rgb = [0.84, 0.8, 0.68];
const METAL: Rgb = [0.74, 0.78, 0.8]; // the Great Race's pale metal
const LEATHERS: readonly Rgb[] = [[0.42, 0.2, 0.14], [0.2, 0.3, 0.22], [0.36, 0.28, 0.16], [0.18, 0.2, 0.32], [0.3, 0.14, 0.18]];

type Geo = THREE.BufferGeometry;

/** A turned form: a profile of [radius, height] from its foot up, lathed `sides` round, and flattened front to back by `squash`. */
function turned(profile: readonly (readonly [number, number])[], sides: number, c: Rgb, squash = 1): Geo {
  return tint(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), sides).scale(1, 1, squash), c);
}

const ball = (r: number, x: number, y: number, z: number, c: Rgb, sx = 1, sy = 1, sz = 1): Geo =>
  tint(new THREE.IcosahedronGeometry(r, 2).scale(sx, sy, sz).translate(x, y, z), c);

const rod = (r0: number, r1: number, h: number, x: number, y: number, z: number, c: Rgb, sides = 10): Geo =>
  tint(new THREE.CylinderGeometry(r1, r0, h, sides).toNonIndexed().translate(x, y + h / 2, z), c);

/** A funerary urn: foot, belly, shoulder, neck and lip, with its lid and knob; one in three has lost its lid. */
function urn(rng: Rng, c: Rgb): Geo[] {
  const s = 0.9 + rng() * 0.25;
  const body: (readonly [number, number])[] = [[0, 0], [0.07, 0], [0.072, 0.015], [0.045, 0.04], [0.05, 0.07], [0.095, 0.14], [0.118, 0.22], [0.112, 0.29], [0.08, 0.345], [0.05, 0.375], [0.052, 0.4], [0.07, 0.415], [0.07, 0.43], [0.04, 0.43], [0, 0.43]];
  const out = [turned(body.map(([r, y]) => [r * s, y * s] as const), 16, scaleRgb(c, 0.92))];
  if (rng() > 0.33) out.push(turned([[0, 0.43], [0.074, 0.43], [0.076, 0.445], [0.04, 0.47], [0.018, 0.48], [0.026, 0.5], [0.02, 0.52], [0, 0.524]].map(([r, y]) => [r * s, y * s] as const), 16, scaleRgb(c, 0.8)));
  return out;
}

/** A head and shoulders on a socle. The face is a brow, a nose and a chin, no more: by this light it is a likeness; `struck`, a saint's whose face was struck off. */
function bust(rng: Rng, c: Rgb, struck: boolean): Geo[] {
  const turn = (rng() - 0.5) * 0.5;
  const stone = scaleRgb(c, 1.08);
  const socle = turned([[0, 0], [0.085, 0], [0.085, 0.025], [0.06, 0.04], [0.055, 0.1], [0.07, 0.115], [0.07, 0.13], [0, 0.13]], 14, scaleRgb(c, 0.86));
  const chest = ball(0.1, 0, 0.2, 0, stone, 1.75, 0.82, 0.95);
  const neck = rod(0.042, 0.036, 0.09, 0, 0.26, 0.005, stone);
  const head: Geo[] = [ball(0.07, 0, 0.415, 0.008, stone, 0.92, 1.18, 1.05)];
  if (struck) head.push(box(0.09, 0.11, 0.02, 0, 0.41, 0.068, scaleRgb(c, 0.62))); // the face, hewn flat
  else head.push(
    box(0.02, 0.045, 0.03, 0, 0.41, 0.078, stone), // the nose
    box(0.085, 0.014, 0.02, 0, 0.44, 0.068, scaleRgb(stone, 0.8)), // the brow's shadow
    box(0.04, 0.02, 0.025, 0, 0.36, 0.066, stone), // the chin
    ball(0.074, 0, 0.455, -0.012, scaleRgb(stone, 0.9), 0.98, 0.75, 1.02), // the hair
  );
  for (const g of head) g.translate(0, 0, -0.008).rotateY(turn);
  return [socle, chest, neck, ...head];
}

/** One skull: the cranium, the face under it, the sockets and the nose's hollow dark; it has lost its jaw. */
function skull(x: number, y: number, z: number, yaw: number, tilt: number, c: Rgb): Geo[] {
  const dark = scaleRgb(c, 0.16);
  const parts = [
    ball(0.062, 0, 0.066, -0.008, c, 0.92, 0.95, 1.12),
    box(0.074, 0.04, 0.05, 0, 0.022, 0.03, scaleRgb(c, 0.9)), // the cheeks and the upper jaw
    ...[-1, 1].map((s) => box(0.024, 0.022, 0.012, s * 0.022, 0.056, 0.058, dark)),
    box(0.012, 0.018, 0.012, 0, 0.03, 0.052, dark),
    ...[-3, -1, 1, 3].map((k) => box(0.009, 0.012, 0.008, k * 0.0075, 0.004, 0.05, scaleRgb(c, 1.06))), // four teeth left
  ];
  for (const g of parts) g.rotateX(tilt).rotateY(yaw).translate(x, y, z);
  return parts;
}

/** One to three skulls set on the sill, and under the middle one of three a long bone or two. */
function skulls(rng: Rng): Geo[] {
  const n = 1 + Math.floor(rng() * 3);
  const out: Geo[] = [];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.24 + (rng() - 0.5) * 0.04;
    out.push(...skull(x, 0, (rng() - 0.5) * 0.04, (rng() - 0.5) * 0.9, (rng() - 0.5) * 0.16, scaleRgb(BONE, 0.86 + rng() * 0.2)));
  }
  if (n === 3) for (const s of [-1, 1]) out.push(tint(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 8).toNonIndexed().rotateZ(Math.PI / 2).rotateY(s * 0.12).translate(s * 0.02, 0.012, 0.085 + s * 0.012), scaleRgb(BONE, 0.8)));
  return out;
}

/** A small squat idol on its block: a crouched body, a head too large for it, a beard of feelers, and two narrow wings folded at its back. */
function idol(rng: Rng, c: Rgb): Geo[] {
  const stone = scaleRgb(c, 0.58 + rng() * 0.12);
  const out: Geo[] = [
    box(0.2, 0.05, 0.2, 0, 0.025, 0, scaleRgb(c, 0.8)),
    turned([[0, 0.05], [0.085, 0.05], [0.1, 0.1], [0.094, 0.17], [0.07, 0.24], [0.045, 0.275], [0, 0.275]], 12, stone, 0.92),
    ball(0.066, 0, 0.325, 0.012, stone, 1, 0.92, 1.05),
    ...[-1, 1].map((s) => box(0.028, 0.03, 0.09, s * 0.062, 0.065, 0.062, stone)), // the knees drawn up, and the paws on them
    ...[-1, 1].map((s) => tint(box(0.014, 0.2, 0.07, 0, 0.1, 0, stone).rotateZ(-s * 0.16).translate(s * 0.075, 0.18, -0.075), scaleRgb(stone, 0.85))),
  ];
  const feelers = 4 + Math.floor(rng() * 3);
  for (let i = 0; i < feelers; i++) {
    const a = ((i + 0.5) / feelers - 0.5) * 1.5;
    const len = 0.07 + rng() * 0.05;
    out.push(tint(new THREE.ConeGeometry(0.011, len, 6).toNonIndexed().rotateX(Math.PI).translate(Math.sin(a) * 0.05, 0.3 - len / 2, 0.012 + Math.cos(a) * 0.062), scaleRgb(stone, 0.9)));
  }
  return out;
}

/** The stubs of candles in the wax that ran from them: burnt out, each with its black wick. */
function candles(rng: Rng): Geo[] {
  const n = 3 + Math.floor(rng() * 4);
  const out: Geo[] = [turned([[0, 0], [0.2, 0], [0.19, 0.008], [0.1, 0.014], [0, 0.016]], 14, scaleRgb(WAX, 0.82), 0.5)];
  for (let i = 0; i < n; i++) {
    const [x, z] = [((i + 0.5) / n - 0.5) * 0.44 + (rng() - 0.5) * 0.03, (rng() - 0.5) * 0.11];
    const [r, h] = [0.015 + rng() * 0.012, 0.03 + rng() * rng() * 0.2];
    const wax = scaleRgb(WAX, 0.85 + rng() * 0.2);
    out.push(rod(r * 1.5, r, h * 0.3, x, 0.008, z, wax, 8), rod(r, r * 0.92, h, x, 0.008 + h * 0.25, z, wax, 8), rod(0.003, 0.002, 0.014, x, 0.008 + h * 1.25, z, [0.08, 0.07, 0.06], 5));
  }
  return out;
}

/** A few books left standing, the last of them leant on the rest, one lying by. */
function books(rng: Rng): Geo[] {
  const n = 3 + Math.floor(rng() * 4);
  const out: Geo[] = [];
  let x = -0.26 + rng() * 0.06;
  for (let i = 0; i < n; i++) {
    const [w, h, d] = [0.028 + rng() * 0.03, 0.19 + rng() * 0.08, 0.15 + rng() * 0.05];
    const c = scaleRgb(LEATHERS[Math.floor(rng() * LEATHERS.length)], 0.8 + rng() * 0.4);
    const book = [box(w, h, d, 0, h / 2, 0, c), box(w * 0.78, h * 0.94, 0.006, 0, h / 2, -d / 2 - 0.001, [0.8, 0.76, 0.62]), box(w + 0.002, 0.012, d * 0.2, 0, h * 0.78, d / 2 - d * 0.1 + 0.001, scaleRgb(c, 1.5))]; // its boards, its fore-edge to the wall, a band on its spine
    const lean = i === n - 1 ? -0.2 : 0;
    for (const g of book) out.push(g.rotateZ(lean).translate(x + w / 2 + (lean ? h * 0.1 : 0), 0, (rng() - 0.5) * 0.01));
    x += w + 0.003;
  }
  if (x < 0.14) { // room left: one lies on its board
    const c = LEATHERS[Math.floor(rng() * LEATHERS.length)];
    out.push(box(0.2, 0.04, 0.16, x + 0.2, 0.02, 0, c), box(0.19, 0.03, 0.006, x + 0.2, 0.02, -0.081, [0.8, 0.76, 0.62]));
  }
  return out;
}

/** A record case of the Great Race: a six-sided case of pale rustless metal, banded, with the knob that is turned to open it ("The Shadow Out of Time"). One in four lies on its side. */
function recordCase(rng: Rng): Geo[] {
  const metal = scaleRgb(METAL, 0.8 + rng() * 0.25);
  const parts = [
    rod(0.1, 0.1, 0.36, 0, 0, 0, metal, 6),
    ...[0.03, 0.31].map((y) => rod(0.108, 0.108, 0.025, 0, y, 0, scaleRgb(metal, 0.7), 6)),
    rod(0.1, 0.06, 0.02, 0, 0.36, 0, scaleRgb(metal, 0.86), 6),
    rod(0.022, 0.03, 0.03, 0, 0.38, 0, scaleRgb(metal, 0.6), 8),
    ...[0, 1, 2].map((k) => box(0.05, 0.012, 0.004, 0, 0.14 + k * 0.035, 0.0875, [0.2, 0.26, 0.3])), // the curvilinear signs on its face, as three dark strokes
  ];
  if (rng() < 0.25) for (const g of parts) g.rotateZ(Math.PI / 2).translate(0.2, 0.094, 0).rotateY((rng() - 0.5) * 0.2);
  else for (const g of parts) g.rotateY(rng() * Math.PI);
  return parts;
}

/**
 * The pieces of a thing for a niche `deep` metres deep, in the niche's own frame; none for an empty niche. `c`: the room's stone.
 * A thing made for the deepest niche is drawn in for a shallower one, so it never stands out of the wall.
 */
export function nicheThing(thing: NicheThing, rng: Rng, c: Rgb, deep: number): THREE.BufferGeometry[] {
  const parts =
    thing === 'urn' ? urn(rng, c)
    : thing === 'bust' ? bust(rng, c, false)
    : thing === 'saint' ? bust(rng, c, true)
    : thing === 'skulls' ? skulls(rng)
    : thing === 'idol' ? idol(rng, c)
    : thing === 'candles' ? candles(rng)
    : thing === 'books' ? books(rng)
    : thing === 'case' ? recordCase(rng)
    : [];
  const fit = Math.min(1, (deep / 2 - 0.02) / REACH);
  for (const g of parts) g.scale(fit, fit, fit).translate(0, 0, -deep / 2);
  return parts;
}

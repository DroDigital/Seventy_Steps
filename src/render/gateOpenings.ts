/**
 * The opening in each gate's frame (2026-12-24; docs/PORTALS.md): the outline of what one walks through, in metres in the plane of the gate (x across, y up from
 * the threshold), which the frame is built about (render/gateFrames*.ts) and the veil fills (render/portalOutline.ts). Every one holds at least the walk itself
 * (gateFrameKit.ts `OPENING`, less a hand's breadth); past that each is its own: a pointed arch, a leaning quarter of R'lyeh, a cleft in rock. Pure.
 */

import type { GateFrame } from '../data/gateFrames';
import type { Outline } from './portalOutline';

type P = readonly [number, number];
const FLOOR = -0.06; // a little under the threshold, so no light shows beneath it

/** The points of an arch from (half, spring) over to (-half, spring): two arcs that meet at `top` over the middle; round where `top` is spring + half, pointed where it is higher. */
export function arch(half: number, spring: number, top: number, steps = 9): P[] {
  const rise = top - spring;
  const r = (half * half + rise * rise) / (2 * half); // each side's arc is struck from a point on the springing line
  const cx = half - r;
  const last = Math.acos(Math.min(1, Math.max(-1, -cx / r)));
  const right = Array.from({ length: steps + 1 }, (_, k): P => {
    const a = (k / steps) * last;
    return [cx + r * Math.cos(a), spring + r * Math.sin(a)];
  });
  if (rise < half - 1e-3) { // a flat arch: half an ellipse
    const n = steps * 2;
    return Array.from({ length: n + 1 }, (_, k): P => [half * Math.cos((k / n) * Math.PI), spring + rise * Math.sin((k / n) * Math.PI)]);
  }
  return [...right, ...right.slice(0, -1).reverse().map(([x, y]): P => [-x, y])];
}

/** An arched doorway: upright jambs from the threshold to the springing, and the arch. */
export const archway = (half: number, spring: number, top: number, steps = 9): P[] => [[-half, FLOOR], [half, FLOOR], ...arch(half, spring, top, steps)];

/** An oval standing on the threshold, its foot cut off by it. */
const oval = (cy: number, rx: number, ry: number, n = 32): P[] => {
  const from = -Math.asin(Math.min(1, (cy - FLOOR) / ry));
  return Array.from({ length: n + 1 }, (_, k): P => {
    const a = from + (k / n) * (Math.PI - 2 * from);
    return [rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
};

export const GATE_OPENING: Readonly<Record<GateFrame, Outline>> = {
  miskatonic: archway(1.62, 3.0, 4.75), // the university's pointed doorway
  antarctic: [[-1.62, FLOOR], [1.62, FLOOR], [1.78, 3.35], [0, 4.95], [-1.78, 3.35]], // five-sided, as all the Old Ones built
  pnakotic: archway(1.64, 3.05, 4.69, 12), // the round-headed doors of the Great Race
  serpent: [[-1.62, FLOOR], [1.62, FLOOR], [1.62, 3.35], [1.28, 3.35], [1.28, 3.85], [0.9, 3.85], [0.9, 4.3], [-0.9, 4.3], [-0.9, 3.85], [-1.28, 3.85], [-1.28, 3.35], [-1.62, 3.35]], // corbelled in, course over course
  dolmen: [[-1.72, FLOOR], [1.68, FLOOR], [1.68, 1.4], [1.88, 2.9], [2.02, 4.1], [-1.82, 4.29], [-1.82, 3.1], [-1.82, 1.6], [-1.76, 0.9]],
  fungoid: oval(2.05, 1.95, 2.86),
  farmstead: [[-1.62, FLOOR], [1.62, FLOOR], [1.62, 3.0], [1.36, 3.42], [1.0, 3.84], [0.72, 4.08], [-0.72, 4.08], [-1.0, 3.84], [-1.36, 3.42], [-1.62, 3.0]], // under the tie-beam's braces
  cyclopean: [[-1.78, FLOOR], [1.62, FLOOR], [1.86, 3.5], [0.55, 4.7], [-1.42, 4.05]], // no two of its sides upright, and none level
  reef: archway(1.72, 1.9, 5.2, 14), // between the jaws of a whale
  wood: archway(1.7, 2.5, 4.75, 12),
  ivory: archway(1.6, 3.2, 4.8, 12),
  onyx: archway(1.62, 2.9, 5.75, 12), // Kadath's lancet
  void: oval(2.35, 2.0, 2.65, 40),
  storm: [[-1.7, FLOOR], [1.62, FLOOR], [1.75, 1.6], [1.5, 2.5], [1.7, 3.3], [1.1, 4.3], [0.62, 4.6], [0.35, 5.6], [-0.2, 4.75], [-0.95, 4.35], [-1.62, 3.5], [-1.48, 2.3], [-1.76, 1.2]], // a cleft the lightning opened
  goat: archway(1.7, 2.7, 4.6, 12),
  crystal: [[-1.62, FLOOR], [1.62, FLOOR], [1.95, 2.0], [1.55, 3.95], [0.45, 4.85], [-0.75, 4.7], [-1.72, 3.7], [-1.95, 1.8]],
  pipes: archway(1.62, 3.1, 4.72, 12),
  spheres: oval(2.2, 1.9, 2.55, 40),
  chaos: [[-1.66, FLOOR], [1.7, FLOOR], [1.55, 1.1], [1.9, 2.2], [1.56, 3.0], [1.72, 3.9], [0.95, 4.2], [0.6, 4.95], [0.1, 4.3], [-0.7, 4.75], [-1.1, 4.05], [-1.8, 3.75], [-1.52, 2.8], [-1.84, 1.7]],
};

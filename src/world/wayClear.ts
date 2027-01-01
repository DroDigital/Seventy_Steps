/**
 * Whether a small life can run from one point of the land to another without going through a wall (2026-12-31: a rat or a cat was a flat picture a
 * hand high, and that it ran through a house's corner was hardly seen; its body is). By the footprints of the props about it. Pure: no Three.js.
 */

import { chunkContent } from './chunks';
import type { Prop } from './props';
import { chunkOf } from './worldMap';

const BODY = 0.14; // metres to either side it needs
const LOW = 0.12; // metres high a thing is that it runs over

const bars = (p: Prop): boolean => !p.laid && !p.set?.walk && p.h > LOW;

/** Whether the line from (x0, z0) to (x1, z1) crosses the footprint of `p`; a line that starts within it may leave it. */
function crosses(p: Prop, x0: number, z0: number, x1: number, z1: number): boolean {
  const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
  const [w, d] = [p.w + BODY, p.d + BODY];
  const at = (x: number, z: number): [number, number] => [(x - p.x) * c - (z - p.z) * s, (x - p.x) * s + (z - p.z) * c];
  const [a, b] = [at(x0, z0), at(x1, z1)];
  if (Math.abs(a[0]) < w && Math.abs(a[1]) < d) return Math.abs(b[0]) < w && Math.abs(b[1]) < d;
  let [from, to] = [0, 1];
  for (const [p0, p1, half] of [[a[0], b[0], w], [a[1], b[1], d]] as const) {
    const run = p1 - p0;
    if (Math.abs(run) < 1e-9) {
      if (Math.abs(p0) >= half) return false;
      continue;
    }
    const [t0, t1] = [(-half - p0) / run, (half - p0) / run];
    from = Math.max(from, Math.min(t0, t1));
    to = Math.min(to, Math.max(t0, t1));
    if (from >= to) return false;
  }
  return true;
}

export function wayClear(x0: number, z0: number, x1: number, z1: number): boolean {
  const seen = new Set<string>();
  for (const [x, z] of [[x0, z0], [x1, z1]] as const) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const [cx, cz] = [chunkOf(x) + dx, chunkOf(z) + dz];
    if (seen.has(`${cx},${cz}`)) continue;
    seen.add(`${cx},${cz}`);
    if (chunkContent(cx, cz).props.some((p) => bars(p) && crosses(p, x0, z0, x1, z1))) return false;
  }
  return true;
}

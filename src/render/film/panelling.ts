/**
 * Panelled walls (2026-12-26, asked for: "many of the textures look crude"; a wall of one flat board does): stiles and rails that stand proud, a bead round each opening, and in it a panel with a
 * raised field, as a joiner builds them. Render only.
 */

import type * as THREE from 'three';
import type { Rgb } from '../palette';
import { slab } from './setKit';

export interface Panels {
  /** Where its panels are parted, across and up: the middle lines of the stiles and rails between them, metres from its middle and from its foot. */
  across?: readonly number[];
  up?: readonly number[];
  rail?: number; // the breadth of a stile or a rail...
  proud?: number; // ...and how far it stands out
  flat?: boolean; // no raised fields: something hangs on them
  field?: Rgb; // of the panels (the frame's own, a little lighter, by default)
}

/** A panelled piece of wall `w` by `h`, its foot at 0 and its middle at x 0, facing +z from its own face at 0. */
export function panelled(w: number, h: number, c: Rgb, { across = [], up = [], rail = 0.075, proud = 0.016, flat = false, field }: Panels = {}): THREE.BufferGeometry[] {
  const inside = field ?? (c.map((x) => Math.min(1, x * 1.12)) as unknown as Rgb);
  const xs = [-w / 2 + rail / 2, ...across, w / 2 - rail / 2];
  const ys = [rail / 2, ...up, h - rail / 2];
  const out: THREE.BufferGeometry[] = [];
  for (const x of xs) out.push(slab(x - rail / 2, x + rail / 2, 0, h, -0.01, proud, c, 0.003));
  for (let i = 1; i < xs.length; i++) {
    const [l, r] = [xs[i - 1] + rail / 2, xs[i] - rail / 2];
    for (const y of ys) out.push(slab(l - 0.002, r + 0.002, y - rail / 2, y + rail / 2, -0.01, proud - 0.0006, c, 0.003));
    for (let j = 1; j < ys.length; j++) {
      const [b, t] = [ys[j - 1] + rail / 2, ys[j] - rail / 2];
      const [bead, deep] = [Math.min(0.014, (r - l) * 0.1), proud * 0.7];
      out.push(slab(l, r, b, t, -0.012, 0, inside, 0));
      out.push(slab(l, l + bead, b, t, 0, deep, c, bead * 0.45), slab(r - bead, r, b, t, 0, deep, c, bead * 0.45), slab(l, r, b, b + bead, 0, deep, c, bead * 0.45), slab(l, r, t - bead, t, 0, deep, c, bead * 0.45));
      const m = bead + Math.min(0.045, (r - l) * 0.14, (t - b) * 0.14);
      if (!flat) out.push(slab(l + m, r - m, b + m, t - m, -0.012, proud * 0.62, inside, proud * 0.6));
    }
  }
  return out;
}

/** A moulding `long` metres along x, its back at z 0 and its foot at y 0: a cove under a fillet, or upside down a skirting's top. */
export function cornice(long: number, tall: number, out: number, c: Rgb): THREE.BufferGeometry[] {
  const steps: readonly (readonly [y0: number, y1: number, z: number])[] = [[0, 0.16, 0.22], [0.16, 0.3, 0.4], [0.3, 0.74, 0.62], [0.74, 0.86, 0.86], [0.86, 1, 1]];
  return steps.map(([y0, y1, z]) => slab(-long / 2, long / 2, y0 * tall, y1 * tall, -0.01, z * out, c, Math.min(0.006, tall * 0.05)));
}

/** What is carved out of one body rather than put together (2026-12-31): render/sculpt.ts's masses, in the traps' own vertex colours, their creases dark. Render only. */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import { cut, mass, type Field } from '../shotKit';
import { sculpt, type Mass } from '../sculpt';
import { flat, laid, type Geo } from './kit';

const of = (rgb: Rgb): Mass['paint'] => ({ stuff: 1, rgb, tint: 0, gloss: 0, glow: 0 });
export const lump = (d: Field, c: Rgb, melt = 0.05): Mass => mass(d, of(c), melt);
export const hollow = (d: Field, c: Rgb, melt = 0.02): Mass => cut(d, of(c), melt);

/** The masses as one geometry of the traps' kind; nothing of it may lie further than 2.1 m from its origin. */
export function carved(masses: readonly Mass[], cell: number, shade = 0.8): Geo {
  const g = sculpt(masses, { cell, shade });
  const [paint, stuff] = [g.getAttribute('aPaint'), g.getAttribute('aStuff')];
  const col = new Float32Array(paint.count * 3);
  for (let i = 0; i < paint.count; i++) {
    const k = stuff.getW(i);
    col.set([paint.getX(i) * k, paint.getY(i) * k, paint.getZ(i) * k], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return laid(flat(g));
}

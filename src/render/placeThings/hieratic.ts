/**
 * A scribe's own hand (2027-01-02, for Khephnes's case): hieratic as it was written in Egypt between the Thirteenth Dynasty and the Fourteenth, from
 * right to left. Nothing here is made up: each sign is drawn after the facsimiles of papyri of those years in the palaeography of the Academy at
 * Mainz (AKU-PAL), by eye, as strokes of a brush that is pressed and lifted; and what stands in the line is a heading such as their accounts have:
 *
 *   sš n inw   "writing of what is brought": the scribe's gear and the roll of papyrus, the n, and inw, presents or tribute: the pot that walks, n,
 *              the pot, the quail chick, and the roll over three strokes, for there were many of them
 *   ḏbꜣw       "what is paid in return": the float of reeds, the leg, the chick, the roll over its strokes. This one is in red.
 *
 * Render only.
 */

import * as THREE from 'three';
import { merge } from '../lootKit';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import type { Lay } from './lettering';

/** A stroke of the brush: its points, and how broad it lies at each, in shares of a sign's height. */
type Touch = readonly (readonly [x: number, y: number, wide: number])[];
interface Sign { wide: number; touches: readonly Touch[] }

const SIGNS: Readonly<Record<string, Sign>> = {
  gear: { wide: 0.95, touches: [[[0.47, 0.97, 0.08], [0.24, 0.66, 0.13], [0.1, 0.26, 0.13], [0.17, 0.05, 0.11], [0.36, 0.16, 0.05]], [[0.4, 0.93, 0.06], [0.58, 0.96, 0.13], [0.6, 0.55, 0.14], [0.66, 0.12, 0.15], [0.94, 0.03, 0.06]]] },
  roll: { wide: 1.02, touches: [[[0.34, 0.98, 0.1], [0.62, 0.92, 0.16], [0.5, 0.68, 0.06]], [[0.02, 0.22, 0.06], [0.42, 0.62, 0.11], [0.84, 0.56, 0.15], [0.98, 0.28, 0.17], [0.66, 0.02, 0.1]], [[0.24, 0.14, 0.05], [0.5, 0.28, 0.1], [0.84, 0.24, 0.08]]] },
  water: { wide: 1.25, touches: [[[0.02, 0.04, 0.08], [0.14, 0.13, 0.15], [0.6, 0.17, 0.16], [1.08, 0.15, 0.17], [1.23, 0.06, 0.09], [1.12, -0.02, 0.05]]] },
  brings: { wide: 0.98, touches: [[[0.03, 0.62, 0.07], [0.4, 0.84, 0.13], [0.84, 0.98, 0.07]], [[0.7, 0.92, 0.12], [0.69, 0.5, 0.15], [0.76, 0.12, 0.15], [0.97, 0.02, 0.06]], [[0.66, 0.74, 0.06], [0.38, 0.42, 0.11], [0.37, 0.2, 0.11], [0.56, 0.26, 0.05]]] },
  pot: { wide: 0.94, touches: [[[0.3, 0.9, 0.08], [0.6, 0.97, 0.15], [0.8, 0.83, 0.15], [0.52, 0.66, 0.07]], [[0.52, 0.64, 0.08], [0.17, 0.5, 0.15], [0.1, 0.24, 0.14], [0.34, 0.06, 0.13], [0.52, 0.1, 0.06]], [[0.56, 0.62, 0.08], [0.86, 0.46, 0.13], [0.82, 0.18, 0.15], [0.56, 0.02, 0.07]]] },
  chick: { wide: 1.0, touches: [[[0.74, 0.98, 0.1], [0.36, 0.6, 0.14], [0.06, 0.2, 0.13], [0.46, 0.19, 0.13], [0.92, 0.28, 0.14], [0.94, 0.14, 0.11], [0.72, 0.0, 0.05]], [[0.92, 0.63, 0.1], [0.7, 0.5, 0.13], [0.44, 0.24, 0.05]]] },
  many: { wide: 1.1, touches: [[[0.06, 0.16, 0.12], [0.14, 0.04, 0.12]], [[0.42, 0.14, 0.12], [0.5, 0.04, 0.12]], [[0.78, 0.15, 0.13], [0.92, 0.07, 0.13], [1.06, 0.04, 0.06]]] },
  float: { wide: 1.02, touches: [[[0.04, 0.9, 0.12], [0.32, 0.8, 0.1], [0.72, 0.99, 0.05]], [[0.38, 0.84, 0.1], [0.37, 0.42, 0.13], [0.36, 0.02, 0.1]], [[0.55, 0.86, 0.1], [0.54, 0.45, 0.12], [0.55, 0.05, 0.1]], [[0.56, 0.7, 0.06], [0.82, 0.88, 0.14], [1.0, 0.66, 0.08]]] },
  leg: { wide: 0.86, touches: [[[0.24, 0.98, 0.08], [0.1, 0.84, 0.13], [0.07, 0.36, 0.14], [0.16, 0.06, 0.14], [0.42, 0.06, 0.13], [0.84, 0.27, 0.05]]] },
};

/** One stroke of the brush, flat on the page, round where it was set down. */
function touched(t: Touch, x0: number, y0: number, h: number, c: Rgb, at: Lay): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(t.map(([x, y, w]) => new THREE.Vector3(x, y, w)), false, 'centripetal');
  const n = t.length * 7;
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const q = curve.getPoint(i / n);
    const on = curve.getTangent(i / n);
    const l = Math.hypot(on.x, on.y) || 1;
    return { x: q.x, y: q.y, w: Math.max(0.02, q.z) / 2, nx: -on.y / l, ny: on.x / l };
  });
  const pos: number[] = [];
  const put = (x: number, y: number): void => {
    const v = at(x0 + x * h, y0 + y * h);
    pos.push(v.x, v.y, v.z);
  };
  for (const [i, a] of rows.entries()) {
    const b = rows[i + 1];
    if (!b) break;
    for (const [r, s] of [[a, 1], [a, -1], [b, 1], [a, -1], [b, -1], [b, 1]] as const) put(r.x + r.nx * r.w * s, r.y + r.ny * r.w * s);
  }
  for (const r of [rows[0]!, rows[n]!]) for (let k = 0; k < 10; k++) { // its two ends
    const [p, q] = [(k / 10) * Math.PI * 2, ((k + 1) / 10) * Math.PI * 2];
    put(r.x, r.y);
    put(r.x + Math.cos(p) * r.w, r.y + Math.sin(p) * r.w);
    put(r.x + Math.cos(q) * r.w, r.y + Math.sin(q) * r.w);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  geo.computeVertexNormals();
  return tint(geo, c);
}

/** What stands in a place of the line: one sign, or one over another, each with its height (of the line's) and where its foot is. */
type Place = readonly (readonly [sign: string, tall: number, foot: number])[];
const PRESENTS: readonly Place[] = [[['gear', 1, 0]], [['roll', 0.72, 0.1]], [['water', 0.95, 0.3]], [['brings', 1, 0]], [['water', 0.62, 0.72], ['pot', 0.62, 0]], [['chick', 0.95, 0]], [['roll', 0.62, 0.36], ['many', 0.72, 0]]];
const PAID: readonly Place[] = [[['float', 1, 0]], [['leg', 0.95, 0]], [['chick', 0.95, 0]], [['roll', 0.62, 0.36], ['many', 0.72, 0]]];

/** The line, its right end at `right` and its foot at `y`, `h` high: what is in black and, after it, the one word in red. Also how far to the left it comes. */
export function account(right: number, y: number, h: number, black: Rgb, red: Rgb, at: Lay): { geo: THREE.BufferGeometry; left: number } {
  const geos: THREE.BufferGeometry[] = [];
  let x = right;
  const write = (places: readonly Place[], c: Rgb): void => {
    for (const place of places) {
      const wide = Math.max(...place.map(([s, tall]) => SIGNS[s]!.wide * tall)) * h;
      x -= wide;
      for (const [s, tall, foot] of place) {
        const { touches, wide: own } = SIGNS[s]!;
        for (const t of touches) geos.push(touched(t, x + (wide - own * tall * h) / 2, y + foot * h, tall * h, c, at));
      }
      x -= 0.13 * h;
    }
  };
  write(PRESENTS, black);
  x -= 0.5 * h;
  write(PAID, red);
  return { geo: merge(geos), left: x };
}

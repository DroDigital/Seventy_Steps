/**
 * A scribe's own hand (2027-01-02, for Khephnes's case): hieratic as it was written in Egypt between the Thirteenth Dynasty and the Fourteenth, from
 * right to left. Nothing here is made up: each sign is drawn after the facsimiles of papyri of those years in the palaeography of the Academy at
 * Mainz (AKU-PAL), by eye, as strokes of a brush that is pressed and lifted. What stands in the line is the heading of an account such as theirs:
 *
 *   inw n    in black: "what is brought", presents or tribute, "of": the pot that walks, the n over a pot, the quail chick, and the roll over three
 *            strokes, for there were many of them; and the n again
 *   the name in red: "The word in red is his name. I shouldn't pronounce it." No papyrus has it. It is spelt as they spelt a foreign one, by its
 *            sounds: n, the two reeds for the y, the mouth for r (and for l, which they had no letter for), t; then ḥtp, "at rest", which is a
 *            word of theirs, its t and p written out under it; and last the falcon on its standard, which is put after the name of a god.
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
  roll: { wide: 1.02, touches: [[[0.34, 0.98, 0.1], [0.62, 0.92, 0.16], [0.5, 0.68, 0.06]], [[0.02, 0.22, 0.06], [0.42, 0.62, 0.11], [0.84, 0.56, 0.15], [0.98, 0.28, 0.17], [0.66, 0.02, 0.1]], [[0.24, 0.14, 0.05], [0.5, 0.28, 0.1], [0.84, 0.24, 0.08]]] },
  water: { wide: 1.25, touches: [[[0.02, 0.04, 0.08], [0.14, 0.13, 0.15], [0.6, 0.17, 0.16], [1.08, 0.15, 0.17], [1.23, 0.06, 0.09], [1.12, -0.02, 0.05]]] },
  brings: { wide: 0.98, touches: [[[0.03, 0.62, 0.07], [0.4, 0.84, 0.13], [0.84, 0.98, 0.07]], [[0.7, 0.92, 0.12], [0.69, 0.5, 0.15], [0.76, 0.12, 0.15], [0.97, 0.02, 0.06]], [[0.66, 0.74, 0.06], [0.38, 0.42, 0.11], [0.37, 0.2, 0.11], [0.56, 0.26, 0.05]]] },
  pot: { wide: 0.94, touches: [[[0.3, 0.9, 0.08], [0.6, 0.97, 0.15], [0.8, 0.83, 0.15], [0.52, 0.66, 0.07]], [[0.52, 0.64, 0.08], [0.17, 0.5, 0.15], [0.1, 0.24, 0.14], [0.34, 0.06, 0.13], [0.52, 0.1, 0.06]], [[0.56, 0.62, 0.08], [0.86, 0.46, 0.13], [0.82, 0.18, 0.15], [0.56, 0.02, 0.07]]] },
  chick: { wide: 1.0, touches: [[[0.74, 0.98, 0.1], [0.36, 0.6, 0.14], [0.06, 0.2, 0.13], [0.46, 0.19, 0.13], [0.92, 0.28, 0.14], [0.94, 0.14, 0.11], [0.72, 0.0, 0.05]], [[0.92, 0.63, 0.1], [0.7, 0.5, 0.13], [0.44, 0.24, 0.05]]] },
  many: { wide: 1.1, touches: [[[0.06, 0.16, 0.12], [0.14, 0.04, 0.12]], [[0.42, 0.14, 0.12], [0.5, 0.04, 0.12]], [[0.78, 0.15, 0.13], [0.92, 0.07, 0.13], [1.06, 0.04, 0.06]]] },
  reed: { wide: 0.5, touches: [[[0.42, 0.95, 0.09], [0.12, 0.89, 0.14], [0.2, 0.5, 0.15], [0.24, 0.03, 0.09]], [[0.24, 0.4, 0.06], [0.49, 0.6, 0.1]]] },
  mouth: { wide: 1.85, touches: [[[0.05, 0.5, 0.12], [0.5, 0.84, 0.22], [1.2, 0.94, 0.28], [1.76, 0.78, 0.26]], [[0.38, 0.42, 0.14], [1.0, 0.46, 0.2], [1.6, 0.5, 0.18], [1.15, 0.05, 0.09]]] },
  loaf: { wide: 1.05, touches: [[[1.02, 0.94, 0.1], [0.42, 0.72, 0.22], [0.14, 0.36, 0.24], [0.36, 0.12, 0.24], [0.96, 0.15, 0.13]]] },
  offering: { wide: 1.68, touches: [[[0.03, 0.5, 0.08], [0.5, 0.74, 0.13], [1.1, 0.74, 0.16], [1.64, 0.58, 0.12]], [[0.2, 0.46, 0.12], [0.8, 0.41, 0.17], [1.4, 0.36, 0.16], [0.95, 0.05, 0.07]], [[0.76, 0.84, 0.15], [0.8, 0.96, 0.15]], [[1.06, 0.82, 0.15], [1.1, 0.94, 0.13]]] },
  stool: { wide: 1.65, touches: [[[0.03, 0.1, 0.12], [0.8, 0.16, 0.22], [1.6, 0.14, 0.2]], [[0.42, 0.2, 0.24], [0.4, 0.88, 0.28]], [[0.98, 0.2, 0.2], [1.0, 0.84, 0.28]], [[1.47, 0.2, 0.2], [1.54, 0.88, 0.26]]] },
  falcon: { wide: 0.5, touches: [[[0.02, 0.7, 0.07], [0.16, 0.9, 0.13], [0.48, 0.97, 0.13]], [[0.3, 0.88, 0.2], [0.26, 0.5, 0.18], [0.27, 0.03, 0.1]]] },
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

/** What stands in a place of the line: one sign, or several over and beside one another, each with its height (of the line's), where its foot is, and how far from the middle of the place it stands. */
type Place = readonly (readonly [sign: string, tall: number, foot: number, aside?: number])[];
const MANY: Place = [['roll', 0.62, 0.36], ['many', 0.72, 0]];
const PRESENTS_OF: readonly Place[] = [[['brings', 1, 0]], [['water', 0.62, 0.72], ['pot', 0.62, 0]], [['chick', 0.95, 0]], MANY, [['water', 0.72, 0.4]]];
const HIS_NAME: readonly Place[] = [[['water', 0.72, 0.4]], [['reed', 1, 0]], [['reed', 1, 0]], [['mouth', 0.46, 0.54], ['loaf', 0.44, 0]], [['offering', 0.6, 0.46], ['loaf', 0.4, 0.02, 0.28], ['stool', 0.34, 0.03, -0.24]], [['falcon', 1, 0]]];

/** The line, its right end at `right` and its foot at `y`, `h` high: what is in black and, after it, the one word in red, his name. Also how far to the left it comes. */
export function account(right: number, y: number, h: number, black: Rgb, red: Rgb, at: Lay): { geo: THREE.BufferGeometry; left: number } {
  const geos: THREE.BufferGeometry[] = [];
  let x = right;
  const write = (places: readonly Place[], c: Rgb): void => {
    for (const place of places) {
      const wide = Math.max(...place.map(([s, tall]) => SIGNS[s]!.wide * tall)) * h;
      x -= wide;
      for (const [s, tall, foot, aside = 0] of place) {
        const { touches, wide: own } = SIGNS[s]!;
        for (const t of touches) geos.push(touched(t, x + (wide - own * tall * h) / 2 + aside * h, y + foot * h, tall * h, c, at));
      }
      x -= 0.1 * h;
    }
  };
  write(PRESENTS_OF, black);
  x -= 0.3 * h;
  write(HIS_NAME, red);
  return { geo: merge(geos), left: x };
}

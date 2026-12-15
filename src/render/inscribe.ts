/**
 * Inscriptions cut by hand (2026-12-14, asked for: "the glyphs should consistently be engraved directly into the material", not boxes
 * with dark rims, and not "excessively aligned"). Each realm writes in a script of its own, and every glyph of it is made fresh from that
 * script's strokes by a seed, so no two are the same and a line of them reads as writing rather than a stamp repeated:
 *
 *   aklo      the waking world's witch-marks and Aklo staves: an upright stave, leaning a little, with twigs cut off it, a bow, a hook
 *   wedge     the elder races' script (the Pnakotic, the Great Race's, the Old Ones', the Mi-Go's): wedges pressed in clusters, as cuneiform
 *   tide      R'lyeh's and the deep's: curves, hooks that curl back, coils, the drawn-out stroke of a tentacle
 *   hieratic  the Dreamlands' and the Outer Dark's: loops with tails, a bar over them, dots set beside, flowing as a priest's hand
 *
 * A hand is unsteady: each glyph is turned, sized and set off its line a little, its strokes taper and swell, and a few are worn through.
 * The strokes are laid flat on the face they are cut in, a few millimetres out of it (no box, no rim, no floor of another colour): the
 * world shader's `WAKE` lights them from within as the investigator nears and leaves them as dark grooves in the stone from afar.
 * Pure geometry: (u, y) on a face, then placed by a frame. Render only.
 */

import * as THREE from 'three';
import { createRng, type Rng } from '../core/rng';
import type { Rgb } from './palette';

import { REALM_SCRIPTS, type Script } from '../data/scripts';

export type { Script } from '../data/scripts';

/** A stroke in a glyph's own square (-0.5..0.5 each way, y up): its points, and how wide it is at its start and its end (of the glyph's size). */
export interface Stroke {
  pts: [number, number][];
  w0: number;
  w1: number;
}

/** Which script a realm writes in (data/scripts.ts; the rest, Aklo). */
export const scriptOf = (region: string | undefined): Script => (region && REALM_SCRIPTS[region]) || 'aklo';

const W = 0.085; // a stroke's breadth, of the glyph's size

const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 6, squash = 1): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * squash];
  });

/** A glyph of `script` made from `rng`. */
function shape(script: Script, rng: Rng): Stroke[] {
  const r = (a: number, b: number): number => a + (b - a) * rng();
  const out: Stroke[] = [];
  const s = (pts: [number, number][], w0 = W, w1 = w0): void => void out.push({ pts, w0, w1 });
  switch (script) {
    case 'aklo': {
      const lean = r(-0.08, 0.08);
      const [top, foot] = [r(0.38, 0.48), r(-0.48, -0.36)];
      const stave = (y: number): number => lean * y * 2;
      s([[stave(foot), foot], [stave(top), top]], W * 1.1, W * 0.9);
      const twigs = 1 + Math.floor(rng() * 3);
      for (let k = 0; k < twigs; k++) {
        const y = r(foot + 0.15, top - 0.05);
        const side = rng() < 0.5 ? -1 : 1;
        const [dy, len] = [r(-0.25, 0.3), r(0.22, 0.38)];
        if (rng() < 0.25) s([[stave(y), y], [stave(y) + side * len * 0.7, y + dy * 0.6], [stave(y) + side * len * 0.75, y + dy - 0.12]]); // a twig bent down at its end
        else s([[stave(y), y], [stave(y) + side * len, y + dy]], W, W * 0.7);
      }
      if (rng() < 0.35) { // a bow on one side, as the thorn's
        const side = rng() < 0.5 ? -1 : 1;
        const y = r(0, 0.2);
        s(arc(stave(y), y, 0.2, -Math.PI / 2, Math.PI / 2, 5).map(([x, yy]) => [stave(y) + side * (x - stave(y)), yy]));
      } else if (rng() < 0.3) s([[stave(top) - 0.16, top + 0.02], [stave(top) + 0.16, top - 0.04]]); // a bar across its head
      if (rng() < 0.2) s([[stave(foot) + 0.2, foot + 0.1], [stave(foot) + 0.24, foot + 0.14]], W * 1.5, W * 1.2); // a point beside
      break;
    }
    case 'wedge': {
      const n = 2 + Math.floor(rng() * 4);
      for (let k = 0; k < n; k++) { // each wedge broad at its head, coming to a point
        const [x, y] = [r(-0.32, 0.32), r(-0.32, 0.32)];
        const dir = [0, Math.PI / 2, -Math.PI / 4, Math.PI / 4][Math.floor(rng() * 4)]! + r(-0.12, 0.12);
        const len = r(0.22, 0.42);
        const [dx, dy] = [Math.cos(dir) * len, Math.sin(dir) * len];
        s([[x - dx / 2, y - dy / 2], [x + dx / 2, y + dy / 2]], W * 2.4, W * 0.3);
      }
      if (rng() < 0.3) s([[-0.4, r(-0.45, -0.38)], [0.4, r(-0.45, -0.38)]], W * 0.6); // a ruled stroke under a cluster
      break;
    }
    case 'tide': {
      const [cx, cy] = [r(-0.1, 0.1), r(-0.05, 0.15)];
      const kind = Math.floor(rng() * 4);
      if (kind === 0) { // a coil
        const pts: [number, number][] = [];
        for (let i = 0; i <= 12; i++) {
          const [a, rr] = [i * 0.75 + r(0, 0.4), 0.04 + (i / 12) * 0.34];
          pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
        }
        s(pts, W * 0.6, W * 1.2);
      } else if (kind === 1) { // a hook curling back at its head
        s([[cx - 0.05, -0.45], [cx - 0.02, 0], ...arc(cx + 0.15, 0.15, 0.17, Math.PI, -Math.PI * 0.2, 6)], W * 1.2, W * 0.5);
      } else if (kind === 2) { // a tentacle's drawn stroke, thinning as it goes
        const pts: [number, number][] = [];
        const ph = r(0, 6);
        for (let i = 0; i <= 10; i++) pts.push([cx + Math.sin(ph + i * 0.7) * 0.16 * (1 - i / 14), 0.45 - i * 0.09]);
        s(pts, W * 1.4, W * 0.25);
      } else { // a crescent with a stroke through its horns
        s(arc(cx, cy, 0.32, Math.PI * 0.35, Math.PI * 1.65, 8), W * 0.7, W * 0.7);
        s([[cx - 0.2, cy + r(-0.1, 0.1)], [cx + 0.38, cy + r(-0.1, 0.1)]], W);
      }
      if (rng() < 0.4) s(arc(r(-0.3, 0.3), r(-0.42, -0.3), 0.06, 0, Math.PI * 2, 5), W * 0.7); // a little ring under it
      break;
    }
    case 'hieratic': {
      const [cx, cy] = [r(-0.08, 0.08), r(-0.1, 0.12)];
      const [rx, ry] = [r(0.12, 0.2), r(0.15, 0.24)];
      s(arc(cx, cy, rx, Math.PI * 0.5, Math.PI * 2.4, 9, ry / rx), W * 0.8, W); // the loop, left a little open
      const tail = rng() < 0.5 ? -1 : 1;
      s([[cx + tail * rx * 0.3, cy - ry], [cx + tail * r(0.05, 0.2), -0.46]], W, W * 0.5); // its tail
      if (rng() < 0.6) s([[-0.34, r(0.36, 0.44)], [0.34, r(0.36, 0.44)]], W * 0.9, W * 0.6); // a bar over it
      const dots = Math.floor(rng() * 3);
      for (let k = 0; k < dots; k++) {
        const [x, y] = [cx + (k % 2 ? 1 : -1) * r(0.28, 0.38), cy + r(-0.25, 0.2)];
        s([[x, y], [x + 0.03, y + 0.03]], W * 1.6, W * 1.3);
      }
      break;
    }
  }
  return out;
}

/** A glyph of `script` by `seed`, set down by an unsteady hand: turned, sized and its points moved a little, and now and then a stroke worn through. */
export function glyph(script: Script, seed: number): Stroke[] {
  const rng = createRng((Math.abs(Math.round(seed)) * 7919 + 13) >>> 0);
  const [turn, size, skew] = [(rng() - 0.5) * 0.18, 0.88 + rng() * 0.24, (rng() - 0.5) * 0.12];
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const out: Stroke[] = [];
  for (const st of shape(script, rng)) {
    const pts = st.pts.map(([x, y]): [number, number] => {
      const [jx, jy] = [x + skew * y + (rng() - 0.5) * 0.03, y + (rng() - 0.5) * 0.03];
      return [(jx * c - jy * s) * size, (jx * s + jy * c) * size];
    });
    const weight = 0.82 + rng() * 0.36;
    const [w0, w1] = [st.w0 * weight, st.w1 * weight];
    if (pts.length === 2 && rng() < 0.12) { // worn through: a gap in the middle of the stroke
      const [[x0, y0], [x1, y1]] = pts as [[number, number], [number, number]];
      const [a, b] = [0.35 + rng() * 0.15, 0.6 + rng() * 0.12];
      out.push({ pts: [[x0, y0], [x0 + (x1 - x0) * a, y0 + (y1 - y0) * a]], w0, w1: w0 + (w1 - w0) * a });
      out.push({ pts: [[x0 + (x1 - x0) * b, y0 + (y1 - y0) * b], [x1, y1]], w0: w0 + (w1 - w0) * b, w1 });
    } else out.push({ pts, w0, w1 });
  }
  return out;
}

/** A glyph's strokes set at (u, y), `size` metres high, in metres on the face. */
export const at = (strokes: readonly Stroke[], u: number, y: number, size: number): Stroke[] =>
  strokes.map((st) => ({ pts: st.pts.map(([x, yy]): [number, number] => [u + x * size, y + yy * size]), w0: st.w0 * size, w1: st.w1 * size }));

/**
 * A run of glyphs cut from (u0, y0) to (u1, y1) on a face, `size` metres high, as a hand cuts them: no two alike, each a little off the
 * line and apart by what it needs, the line itself wandering. `seed` makes it the same each time it is built.
 */
export function run(script: Script, seed: number, u0: number, y0: number, u1: number, y1: number, size: number): Stroke[] {
  const rng = createRng((Math.abs(Math.round(seed)) * 104729 + 71) >>> 0);
  const len = Math.hypot(u1 - u0, y1 - y0);
  if (len < size * 0.6) return [];
  const [du, dy] = [(u1 - u0) / len, (y1 - y0) / len];
  const [nu, ny] = [-dy, du]; // across the line
  const out: Stroke[] = [];
  let t = size * (0.3 + rng() * 0.4);
  let drift = 0;
  for (let k = 0; t < len - size * 0.45; k++) {
    const sz = size * (0.82 + rng() * 0.3);
    drift = drift * 0.6 + (rng() - 0.5) * size * 0.16;
    out.push(...at(glyph(script, seed * 31 + k * 17 + 5), u0 + du * t + nu * drift, y0 + dy * t + ny * drift, sz));
    t += sz * (0.95 + rng() * 0.5) + (rng() < 0.15 ? size * 0.5 : 0); // and now and then a word's space
  }
  return out;
}

/** The frame of a face a run is cut in: a point of it, the way u runs along it, the way y runs up it, and the way out of it. */
export interface Face {
  o: THREE.Vector3;
  u: THREE.Vector3;
  y: THREE.Vector3;
  n: THREE.Vector3;
}

/** A face at v = `v` of a frame where u is x, y is y and v is z, looking out the way of `side` (±1). */
export const faceZ = (v: number, side: number): Face => ({ o: new THREE.Vector3(0, 0, v), u: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), n: new THREE.Vector3(0, 0, Math.sign(side) || 1) });

/**
 * The strokes cut into `face` as one geometry of flat ribbons `proud` metres out of it, in colour `c` (the glyphs' hue: the material's
 * `wake` lights it). Each stroke is a ribbon along its points, tapering from its start to its end; its two ends are carried a little past
 * their points, so a stroke's segments and its neighbours meet without a crack.
 */
export function engrave(strokes: readonly Stroke[], face: Face, c: Rgb, proud = 0.012): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const P = new THREE.Vector3();
  const put = (u: number, y: number): number => {
    P.copy(face.o).addScaledVector(face.u, u).addScaledVector(face.y, y).addScaledVector(face.n, proud);
    pos.push(P.x, P.y, P.z);
    nor.push(face.n.x, face.n.y, face.n.z);
    uv.push(u, y);
    col.push(c[0], c[1], c[2]);
    return pos.length / 3 - 1;
  };
  // the winding that faces out of the face: u × y against n
  const flip = new THREE.Vector3().crossVectors(face.u, face.y).dot(face.n) < 0;
  for (const st of strokes) {
    const n = st.pts.length;
    if (n < 2) continue;
    let total = 0;
    for (let i = 1; i < n; i++) total += Math.hypot(st.pts[i]![0] - st.pts[i - 1]![0], st.pts[i]![1] - st.pts[i - 1]![1]);
    let done = 0;
    for (let i = 1; i < n; i++) {
      let [[x0, y0], [x1, y1]] = [st.pts[i - 1]!, st.pts[i]!];
      const l = Math.hypot(x1 - x0, y1 - y0);
      if (l < 1e-5) continue;
      const [tx, ty] = [(x1 - x0) / l, (y1 - y0) / l];
      const [wa, wb] = [st.w0 + (st.w1 - st.w0) * (done / total), st.w0 + (st.w1 - st.w0) * ((done + l) / total)];
      done += l;
      [x0, y0] = [x0 - tx * wa * 0.45, y0 - ty * wa * 0.45]; // carried past its points by half its breadth
      [x1, y1] = [x1 + tx * wb * 0.45, y1 + ty * wb * 0.45];
      const [ax, ay, bx, by] = [-ty * wa * 0.5, tx * wa * 0.5, -ty * wb * 0.5, tx * wb * 0.5];
      const [a, b, cc, d] = [put(x0 - ax, y0 - ay), put(x1 - bx, y1 - by), put(x1 + bx, y1 + by), put(x0 + ax, y0 + ay)];
      if (flip) idx.push(a, cc, b, a, d, cc);
      else idx.push(a, b, cc, a, cc, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

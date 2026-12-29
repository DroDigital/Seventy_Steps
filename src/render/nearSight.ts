/**
 * 2026-12-22, the surface displaced up close (docs/SURFACE_MAPS.md): which of the near field's patches a camera sees, found before they are
 * drawn, numbers in and numbers out, no Three.js. The patches of a look are chosen for a cone far wider than the picture, so that the eye may
 * turn; every frame but those in the picture itself are given to the GPU, whose vertex stage has the whole of the form to work out for each of
 * their points (two thirds of them lay outside it: render/displaceField.ts).
 *  - What is read of a patch from the table (`readPatch`) is read once, as the picture that draws it comes; `seePatches` then goes through them.
 *  - A patch is given up where all four of its corners lie past one side of the picture by more than its points can be moved (`loose`: into
 *    the face by its form, by a wind, by a failing mind's warp), or the eye stands well behind both its triangles.
 *  - It grows a rectangle about what it lets through, for the pixels that are to be lit (shaders/displace.ts NEAR_SHADE_VERT).
 */
import { BLAST } from '../data/groundSkin';
import { SURFACE_RELIEF } from '../data/surfaceRelief';
import { WIND } from '../data/windTuning';
import { LEAN_MOST, SLIVER } from './displaceMesh';
import { CORNER_TEXELS, HEAD_TEXELS } from './displaceTess';

/** The numbers kept of a patch: its corners (12), its two triangles' normals (6), the most its face's corners lean and sway in a wind, and its owner's texel. */
export const SIGHT = 21;
const AWAY = SURFACE_RELIEF.displace.away;
const SINKS = 0.15; // metres: further than any form takes a point into its face, on a corner where three meet too
const NEAREST = 0.05; // metres before the camera under which a patch's place in the picture is not asked after

/** A patch's numbers into `out` from `o` on, by its block in the table (`u`, `f`: the table's words, as whole numbers and as floats). */
export function readPatch(u: Uint32Array, f: Float32Array, block: number, sways: boolean, out: Float32Array, o: number): void {
  const h = block * 4;
  for (let k = 0; k < 4; k++) {
    const at = h + (HEAD_TEXELS + CORNER_TEXELS * k) * 4;
    for (let c = 0; c < 3; c++) out[o + k * 3 + c] = f[at + c];
  }
  let whole = 0;
  for (let t = 0; t < 2; t++) { // its corners 0 1 2 and 0 2 3
    const b = o + 3 + t * 3, c = b + 3, n = o + 12 + t * 3;
    const ex = out[b] - out[o], ey = out[b + 1] - out[o + 1], ez = out[b + 2] - out[o + 2];
    const gx = out[c] - out[o], gy = out[c + 1] - out[o + 1], gz = out[c + 2] - out[o + 2];
    const x = ey * gz - ez * gy, y = ez * gx - ex * gz, z = ex * gy - ey * gx;
    const l = Math.sqrt(x * x + y * y + z * z);
    if (l > 1e-12) whole |= 1 << t;
    const wide = l > SLIVER * Math.sqrt(Math.max(ex * ex + ey * ey + ez * ez, gx * gx + gy * gy + gz * gz)); // (2026-12-29: a sliver's face says nothing of which way it looks, so none is given up for it)
    out[n] = wide ? x / l : 0;
    out[n + 1] = wide ? y / l : 0;
    out[n + 2] = wide ? z / l : 0;
  }
  if (whole === 1 || whole === 2) { // (of three corners: one of the two is a line, and faces as the other)
    const [from, to] = whole === 1 ? [o + 12, o + 15] : [o + 15, o + 12];
    for (let c = 0; c < 3; c++) out[to + c] = out[from + c];
  }
  let lean = 0, bough = 0;
  if (sways) { // what the wind does with its face's corners (displaceMesh.ts packBend)
    const face = u[h + 1] & 0x7fffffff, next = u[h + 1] >>> 31 ? CORNER_TEXELS : 1;
    for (let k = 0; k < 4; k++) {
      const bend = u[(face + k * next) * 4 + 3];
      lean = Math.max(lean, ((bend & 255) / 255) ** 2 * LEAN_MOST);
      bough = Math.max(bough, ((bend >>> 16) & 255) / 255);
    }
  }
  out[o + 18] = lean;
  out[o + 19] = bough;
  out[o + 20] = u[h] & 0xffff;
}

/** A camera, as its patches are looked through. */
export interface Sight {
  clip: Float64Array; // what makes a point of the world the picture's x, y and w (four numbers each)
  eye: Float64Array; // where it is
  warp: number; // metres a failing mind may have a patch over
  wind: number; // the wind's strength, for what sways
}

export const newSight = (): Sight => ({ clip: new Float64Array(12), eye: new Float64Array(3), warp: 0, wind: 0 });

/** By a camera's projection and its view (column by column, as Three.js has them), and where it is. */
export function setSight(s: Sight, projection: ArrayLike<number>, view: ArrayLike<number>, x: number, y: number, z: number): void {
  for (let r = 0; r < 3; r++) {
    const row = r === 2 ? 3 : r;
    for (let c = 0; c < 4; c++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += projection[k * 4 + row] * view[c * 4 + k];
      s.clip[r * 4 + c] = sum;
    }
  }
  s.eye[0] = x;
  s.eye[1] = y;
  s.eye[2] = z;
}

/** How far a wind, a body or a blast can have a patch's corners over (shaders/world.ts `swayed`), by its face's lean and sway. */
const blown = (lean: number, bough: number, wind: number): number =>
  Math.abs(wind) * (lean * (WIND.calm + WIND.push + WIND.ring.share + WIND.across.share) + bough * WIND.branch.reach * (WIND.branch.calm + WIND.branch.push) * 1.35)
  + Math.min(lean * (6.25 * (0.8 + 0.85 + 0.85) + BLAST.bend), 0.55 + 0.9 * 0.85 + BLAST.most);

/**
 * Of `count` patches (`cells`: two numbers each, `facts`: SIGHT each) those the camera sees, into `out`: how many. `sunk` is the table, whose
 * first row says how far each owner's faces are sunk (0: none of them is drawn). `rect` (x0, y0, x1, y1 in the picture's -1..1) grows about them.
 */
export function seePatches(s: Sight, cells: Uint32Array, facts: Float32Array, count: number, sunk: Float32Array, oneSided: boolean, out: Uint32Array, rect: Float64Array): number {
  const m = s.clip;
  const px = Math.hypot(m[0], m[1], m[2]), py = Math.hypot(m[4], m[5], m[6]), pw = Math.hypot(m[8], m[9], m[10]); // how far a metre goes in each
  const [ex, ey, ez] = s.eye;
  let n = 0;
  for (let i = 0; i < count; i++) {
    const o = i * SIGHT;
    if (sunk[facts[o + 20] * 4] <= 0) continue;
    if (oneSided) {
      const x = ex - (facts[o] + facts[o + 3] + facts[o + 6] + facts[o + 9]) / 4;
      const y = ey - (facts[o + 1] + facts[o + 4] + facts[o + 7] + facts[o + 10]) / 4;
      const z = ez - (facts[o + 2] + facts[o + 5] + facts[o + 8] + facts[o + 11]) / 4;
      const behind = -AWAY * Math.sqrt(x * x + y * y + z * z);
      if (facts[o + 12] * x + facts[o + 13] * y + facts[o + 14] * z <= behind && facts[o + 15] * x + facts[o + 16] * y + facts[o + 17] * z <= behind) continue;
    }
    const lean = facts[o + 18], bough = facts[o + 19];
    const loose = SINKS + s.warp + (lean > 0 || bough > 0 ? blown(lean, bough, s.wind) : 0);
    const lx = loose * px, ly = loose * py, lw = loose * pw;
    let left = 0, right = 0, low = 0, high = 0; // the corners past each side
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let k = o; k < o + 12; k += 3) {
      const x = facts[k], y = facts[k + 1], z = facts[k + 2];
      const cx = m[0] * x + m[1] * y + m[2] * z + m[3], cy = m[4] * x + m[5] * y + m[6] * z + m[7], cw = m[8] * x + m[9] * y + m[10] * z + m[11];
      if (cx > cw + lx + lw) right++;
      else if (-cx > cw + lx + lw) left++;
      if (cy > cw + ly + lw) high++;
      else if (-cy > cw + ly + lw) low++;
      const near = cw - lw, far = cw + lw;
      if (near < NEAREST) { // (beside the camera or behind it: it may come to lie anywhere)
        x0 = y0 = -1;
        x1 = y1 = 1;
        continue;
      }
      x0 = Math.min(x0, (cx - lx) / (cx < lx ? near : far));
      x1 = Math.max(x1, (cx + lx) / (cx > -lx ? near : far));
      y0 = Math.min(y0, (cy - ly) / (cy < ly ? near : far));
      y1 = Math.max(y1, (cy + ly) / (cy > -ly ? near : far));
    }
    if (left === 4 || right === 4 || low === 4 || high === 4) continue;
    out[n * 2] = cells[i * 2];
    out[n * 2 + 1] = cells[i * 2 + 1];
    n++;
    if (x0 < rect[0]) rect[0] = Math.max(x0, -1);
    if (y0 < rect[1]) rect[1] = Math.max(y0, -1);
    if (x1 > rect[2]) rect[2] = Math.min(x1, 1);
    if (y1 > rect[3]) rect[3] = Math.min(y1, 1);
  }
  return n;
}

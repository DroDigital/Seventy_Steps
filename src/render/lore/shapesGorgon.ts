/**
 * Riverside built in code ("Medusa's Coil", Lovecraft and Zealia Bishop; 2026-12-12, render/lore/shapesPlacesB.ts gathers it): the house "of the
 * classic, early nineteenth-century pattern, with two and a half stories and a great Ionic portico whose pillars reached up as far as the attic
 * and supported a triangular pediment", the columns of painted wood (one "having rotted and fallen to the ground"), the burnt roof's rafters over
 * the half storey and the attic studio's north light, Frank Marsh's canvas on its easel under it, Marceline's hair poured out of a window and
 * coiled on the porch, alive at its ends, and the great dead oaks of the grounds bearded with moss that stirs. Each in its own frame, feet at the
 * origin, its length along x, its front toward +z, fitted to its prop's box. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { insideOut, tint } from '../meshKit';
import { ANOMALY, mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { bend, fluted, lumpAt, movers, pick, plate, shadeBy, slab, solid, tube, turned, type V3 } from './placesBKit';
import type { ShapeFn } from './types';

const PAINT: Rgb = [0.8, 0.78, 0.73]; // the white lead of the columns, gone grey
const GREYWOOD: Rgb = [0.46, 0.42, 0.37]; // where it has flaked off
const CHAR: Rgb = [0.12, 0.1, 0.09];
const HAIR: Rgb = [0.07, 0.06, 0.09];
const MOSS: Rgb = [0.44, 0.46, 0.38];
const BARK: Rgb = [0.3, 0.27, 0.25];
const tone = (p: Prop, own: Rgb): Rgb => (p.set?.tint ? mixRgb(own, p.set.tint, 0.35) : own);
/** Soot from a burning that came down from above: darker toward the top, over the last `reach` metres under `top`. */
const sooted = (top: number, reach: number, k = 0.55) => (_x: number, y: number): number => 1 - k * Math.max(0, Math.min(1, (y - (top - reach)) / reach)) ** 1.5;

/** The parts of an Ionic capital standing on `y`, `r` the shaft's top radius: the echinus and its eggs, the cushions and their scrolls, the abacus. */
function capital(y: number, r: number, c: Rgb): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  out.push(turned([[r * 1.02, y], [r * 1.12, y + 0.06], [r * 1.24, y + 0.2], [r * 1.18, y + 0.3]], 20, c)); // the echinus
  for (let k = 0; k < 10; k++) { // eggs and darts
    const a = (k / 10) * Math.PI * 2;
    out.push(lumpAt(0.055, Math.cos(a) * r * 1.2, y + 0.16, Math.sin(a) * r * 1.2, scaleRgb(c, 0.92), [1, 1.4, 0.7], k, 0.05, 0));
  }
  const L = r * 2.6; // the cushions run front to back, their scrolls on the front and the back
  for (const s of [-1, 1]) {
    out.push(tint(new THREE.CylinderGeometry(0.2, 0.2, L, 12).rotateX(Math.PI / 2).translate(s * r * 1.08, y + 0.2, 0), c));
    out.push(tint(new THREE.CylinderGeometry(0.15, 0.15, 0.18, 10).rotateX(Math.PI / 2).translate(s * r * 1.08, y + 0.2, 0), scaleRgb(c, 0.85))); // the belt about its waist
    for (const f of [-1, 1]) { // the spiral on each face, cut in relief
      const path: V3[] = [];
      for (let i = 0; i <= 18; i++) { const t = i / 18; const a = t * Math.PI * 4.2 * -s; const rr = 0.19 * (1 - t * 0.8); path.push([s * r * 1.08 + Math.cos(a) * rr, y + 0.2 + Math.sin(a) * rr, f * (L / 2 + 0.01)]); }
      out.push(tube(path, 0.022, 4, scaleRgb(c, 0.8), { steps: 36 }));
      out.push(tint(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8).rotateX(Math.PI / 2).translate(s * r * 1.08, y + 0.2, f * (L / 2 + 0.02)), scaleRgb(c, 0.7))); // its eye
    }
  }
  out.push(slab(L + 0.1, 0.06, L + 0.1, 0, y + 0.06, 0, scaleRgb(c, 0.9))); // the channel's floor between the scrolls
  out.push(slab(L * 0.98, 0.12, L * 0.98, 0, y + 0.46, 0, c)); // the abacus
  return out;
}

/**
 * A column of the portico: painted wood on a brick plinth, fluted, swelling a little a third of the way up, under its Ionic capital; the
 * paint flaking to grey boards in long strips, splits running up it, soot from the burning at its head. 10.6 m nominal. `v` 1: one that
 * has begun to rot at its foot, darker and leaning.
 */
export const column: ShapeFn = (p) => {
  const H = 10.6;
  const c = tone(p, PAINT);
  const wood: THREE.BufferGeometry[] = [];
  const brick: THREE.BufferGeometry[] = [];
  brick.push(slab(1.56, 0.42, 1.56, 0, 0.21, 0, [0.42, 0.3, 0.26]), slab(1.62, 0.06, 1.62, 0, 0.45, 0, [0.5, 0.46, 0.42]));
  wood.push(turned([[0.72, 0.48], [0.73, 0.6], [0.64, 0.66], [0.58, 0.72], [0.62, 0.8], [0.66, 0.86], [0.56, 0.92]], 20, c)); // the Attic base: torus, scotia, torus
  const [r0, r1, y0, y1] = [0.55, 0.47, 0.92, H - 0.52];
  const shaft = fluted(r0, r1, y1 - y0, y0, 20, c, 0.07);
  // the paint gone in strips: every flute's edge greyer by a pattern that runs up it
  const sp = shaft.getAttribute('position');
  const col = shaft.getAttribute('color');
  for (let i = 0; i < sp.count; i++) {
    const [x, y, z] = [sp.getX(i), sp.getY(i), sp.getZ(i)];
    const a = Math.atan2(z, x);
    const strip = Math.sin(a * 7 + p.seed) * 0.5 + Math.sin(y * 0.9 + a * 3 + p.seed * 2) * 0.5;
    const k = strip > 0.35 ? 1 : 0;
    const [cr, cg, cb] = [GREYWOOD[0] * k + c[0] * (1 - k), GREYWOOD[1] * k + c[1] * (1 - k), GREYWOOD[2] * k + c[2] * (1 - k)];
    col.setXYZ(i, cr, cg, cb);
  }
  wood.push(shaft);
  for (let k = 0; k < 3; k++) { // splits up the shaft, dark
    const a = pick(p.seed, k) * Math.PI * 2;
    const [ya, yb] = [1.4 + pick(p.seed, k + 4) * 3, 4.5 + pick(p.seed, k + 7) * 4];
    wood.push(slab(0.05, yb - ya, 0.04, Math.cos(a) * (r0 - 0.02), (ya + yb) / 2, Math.sin(a) * (r0 - 0.02), CHAR, -a));
  }
  wood.push(turned([[r1 * 1.08, y1 - 0.04], [r1 * 1.08, y1 + 0.02], [r1, y1 + 0.04]], 20, c)); // the astragal
  wood.push(...capital(y1 + 0.04, r1, c));
  const all = wood.map((g) => shadeBy(g.index ? g.toNonIndexed() : g, sooted(H, 4.2, p.set?.v === 1 ? 0.7 : 0.55)));
  const kx = p.w / 0.85, ky = p.h / H, kz = p.d / 0.85;
  const lean = p.set?.v === 1 ? 0.035 : 0;
  const fitted = (g: THREE.BufferGeometry): THREE.BufferGeometry => bend(g.scale(kx, ky, kz), (_x, y) => [y * lean, 0, 0]);
  return [
    { mat: 'wood', geo: fitted(solid(all, { metres: 1.2 })) },
    { mat: 'brick', geo: fitted(solid(brick, { metres: 1.2 })) },
  ];
};

/**
 * The portico's entablature and pediment, laid on the columns' heads (its foot is their abacus): an architrave of three fasciae, the
 * frieze, a cornice on its dentils, the tympanum with its fanlight, the raking cornices; sagging where the fifth column was (`v`: the
 * share of its length, from its left end as it is looked at, where the sag is deepest), and burnt through at one end, the rafters behind
 * it charred. 26.8 m by 3.2 m, 5.6 m high.
 */
export const pediment: ShapeFn = (p) => {
  const [W, D, H] = [13.4, 1.6, 5.6];
  const c = tone(p, PAINT);
  const parts: THREE.BufferGeometry[] = [];
  const burnt: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 3; k++) parts.push(slab(2 * W - 0.2, 0.3, 2 * D - 0.3 + k * 0.08, 0, 0.15 + k * 0.3, -0.04 + k * 0.04, scaleRgb(c, 0.94 + k * 0.03))); // three fasciae, each a little proud of the last
  parts.push(slab(2 * W, 0.12, 2 * D + 0.06, 0, 0.96, 0.03, c)); // the taenia
  parts.push(slab(2 * W - 0.1, 0.86, 2 * D - 0.2, 0, 1.45, -0.05, scaleRgb(c, 0.9))); // the frieze
  for (let x = -W + 0.2; x <= W - 0.2; x += 0.32) parts.push(slab(0.16, 0.2, 0.16, x, 1.98, D - 0.08, scaleRgb(c, 0.98))); // dentils
  parts.push(slab(2 * W + 0.7, 0.2, 2 * D + 0.6, 0, 2.18, 0.15, c), slab(2 * W + 1.1, 0.18, 2 * D + 0.9, 0, 2.37, 0.22, scaleRgb(c, 1.04))); // the cornice
  // the tympanum, set back, a ragged burnt notch out of its right end, and the raking cornices
  const [pitch, top] = [Math.atan(3 / W), 2.46];
  const apex = top + W * Math.tan(pitch);
  const notch: [number, number][] = [[-W + 0.4, top], [W - 0.4, top], [W - 2.4, top + 0.55], [W - 3.1, top + 0.2], [W - 3.9, top + 0.9], [W - 4.6, top + 0.5], [W - 5.6, top + 1.0], [0, apex - 0.4]];
  parts.push(plate(notch, 0.4, -D + 0.6, scaleRgb(c, 0.92)));
  for (const s of [-1, 1]) {
    const len = W / Math.cos(pitch) + 0.6;
    const g = new THREE.BoxGeometry(len, 0.42, 2 * D + 0.8);
    g.rotateZ(-s * pitch).translate(s * (W / 2), top + (W / 2) * Math.tan(pitch) + 0.26, 0.2);
    if (s > 0) { // the right raking cornice broke where the fire ate the tympanum: its upper part hangs, its lower stands
      const a = new THREE.BoxGeometry(len * 0.45, 0.42, 2 * D + 0.8).rotateZ(-pitch + 0.12).translate(W * 0.24, top + W * 0.24 * Math.tan(pitch) + 0.36, 0.2);
      const b = new THREE.BoxGeometry(len * 0.32, 0.42, 2 * D + 0.8).rotateZ(-pitch).translate(W * 0.8, top + W * 0.2 * Math.tan(pitch) + 0.26, 0.2);
      parts.push(tint(a, c), tint(b, c));
    } else parts.push(tint(g, c));
  }
  // the fanlight: a half round of muntins and dark glass in the tympanum's middle
  const fr = 1.5;
  parts.push(tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.cos(a) * fr, top + 0.5 + Math.sin(a) * fr, -D + 1.04] as V3; }), 0.1, 5, scaleRgb(c, 1.05)));
  for (let k = 1; k < 6; k++) { const a = (k / 6) * Math.PI; parts.push(slab(0.06, fr, 0.06, Math.cos(a) * fr * 0.5, top + 0.5 + Math.sin(a) * fr * 0.5, -D + 1.04, scaleRgb(c, 0.95), 0, 0, a - Math.PI / 2)); }
  parts.push(slab(2 * fr + 0.2, 0.12, 0.2, 0, top + 0.46, -D + 1.04, c));
  glass.push(plate(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.cos(a) * (fr - 0.06), top + 0.52 + Math.sin(a) * (fr - 0.06)] as [number, number]; }), 0.03, -D + 0.98, [0.06, 0.06, 0.08]));
  // behind the burnt notch: the roof's rafters, charred, and the purlin they rest on
  for (let k = 0; k < 5; k++) {
    const x = W - 1.2 - k * 1.1;
    const h = top + (W - x) * Math.tan(pitch);
    burnt.push(slab(0.18, 0.26, 2 * D + 0.4 - k * 0.3, x, h - 0.3, -0.1, scaleRgb(CHAR, 1 + pick(p.seed, k) * 0.5), 0, 0.15 * (k % 2 ? 1 : -1)));
  }
  burnt.push(slab(5.4, 0.22, 0.22, W - 3.6, top + 0.22, -D + 0.45, CHAR));
  // the sag where the fifth column fell, and the soot of its burnt end
  const sagAt = -W + 2 * W * (p.set?.v ?? 0.25);
  const sag = (g: THREE.BufferGeometry): THREE.BufferGeometry => bend(g.index ? g.toNonIndexed() : g, (x, y) => [0, -0.42 * Math.exp(-(((x - sagAt) / 4.5) ** 2)) * (1 - y / (H * 3)), 0]);
  const soot = (g: THREE.BufferGeometry): THREE.BufferGeometry => shadeBy(g, (x) => 1 - 0.75 * Math.max(0, Math.min(1, (x - (W - 7)) / 6)));
  const fit = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.scale(p.w / W, p.h / H, p.d / D);
  return [
    { mat: 'wood', geo: fit(soot(sag(solid(parts, { metres: 1.6 })))) },
    { mat: 'wood', geo: fit(sag(solid(burnt, { metres: 1.2 }))) },
    { mat: 'glass', geo: fit(sag(solid(glass))) },
  ];
};

/**
 * The fifth column, rotted at its foot and fallen across the porch's edge onto the lawn: a hollow of staves (a wooden column is a barrel
 * stood on end), split open along its underside, its rot dark within, the capital broken off and lying apart, a scroll snapped from it.
 * Along x, 10 m.
 */
export const columnFallen: ShapeFn = (p) => {
  const c = tone(p, PAINT);
  const [W, D, H] = [5.2, 1.1, 1.4];
  const parts: THREE.BufferGeometry[] = [];
  const rot: THREE.BufferGeometry[] = [];
  const staves = 20;
  for (let k = 0; k < staves; k++) {
    const a = (k / staves) * Math.PI * 2;
    if (Math.sin(a) < -0.86 && k % 3) continue; // split open along the underside
    const len = 8.4 - (k % 4 === 1 ? 1.6 * pick(p.seed, k) : 0);
    const g = new THREE.BoxGeometry(len, 0.07, 0.17).translate(-0.8 + (8.4 - len) / 2, 0.5, 0).rotateX(a).translate(0, 0.56, 0);
    parts.push(tint(g, k % 3 ? c : GREYWOOD));
  }
  rot.push(insideOut(tint(new THREE.CylinderGeometry(0.43, 0.43, 8.2, 12, 1, true).rotateZ(Math.PI / 2).translate(-0.8, 0.56, 0), [0.09, 0.07, 0.06]))); // the dark of it within
  rot.push(lumpAt(0.5, -4.6, 0.3, 0.2, [0.16, 0.13, 0.1], [1.8, 0.6, 1.2], 3, 0.3)); // its rotten foot crumbled out of it
  parts.push(turned([[0.66, 0], [0.67, 0.12], [0.58, 0.2], [0.53, 0.26], [0.57, 0.34], [0.6, 0.4], [0.5, 0.46]], 18, c).rotateZ(Math.PI / 2).translate(-5, 0.56, 0)); // its base, still on its foot
  const cap = capital(0, 0.47, c).map((g) => g.rotateZ(-1.9).rotateY(0.5).translate(4.2, 0.62, 0.35));
  parts.push(...cap.filter((_, i) => i !== 14)); // one scroll gone from it...
  parts.push(tint(new THREE.CylinderGeometry(0.2, 0.2, 0.7, 10).rotateZ(0.4).rotateY(1.2).translate(3, 0.2, 0.9), c)); // ...lying by it
  for (let k = 0; k < 6; k++) parts.push(slab(0.3 + pick(p.seed, k) * 0.4, 0.05, 0.12, -3 + k * 1.3, 0.03, 0.8 - pick(p.seed, k + 9) * 1.6, GREYWOOD, pick(p.seed, k + 3) * 3)); // flakes of it on the ground
  const fit = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.scale(p.w / W, p.h / H, p.d / D);
  return [
    { mat: 'wood', geo: fit(solid(parts, { metres: 1.2 })) },
    { mat: 'wood', geo: fit(solid(rot)) },
  ];
};

/**
 * The roof of the house burnt to its frame over the half storey: a ridge broken and sagging in the middle, the rafters in pairs with
 * gaps where they burnt through, some snapped and hanging, collar ties, the plate along each wall, a few boards of the decking left, and
 * in the rear slope the frame of the studio's north light with two panes still in it. Along x 31 m, 9.6 m deep, 5.2 m high, laid on the
 * walls' heads.
 */
export const rafters: ShapeFn = (p) => {
  const [W, D, H] = [15.8, 4.8, 5.2];
  const c = tone(p, CHAR);
  const wood: THREE.BufferGeometry[] = [];
  const panes: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const pitch = Math.atan2(H - 0.3, D);
  const len = Math.hypot(D, H - 0.3);
  for (const s of [-1, 1]) wood.push(slab(2 * W, 0.24, 0.3, 0, 0.12, s * (D - 0.15), c)); // the plates on the walls
  // the ridge: two lengths, the one sagging where it broke
  wood.push(slab(W - 0.6, 0.32, 0.22, -W / 2 - 0.3, H - 0.16, 0, c));
  wood.push(slab(W * 0.8, 0.32, 0.22, W * 0.4 + 0.6, H - 0.7, 0, c, 0, 0, 0.09));
  let k = 0;
  for (let x = -W + 0.5; x <= W - 0.4; x += 1.25, k++) {
    const r = pick(p.seed, k);
    const ridge = x > 0 ? H - 0.7 - 0.09 * (x - W * 0.4 - 0.6) : H - 0.16; // (where the ridge now is over this pair)
    for (const s of [-1, 1]) {
      if (r < 0.2 && s > 0) continue; // burnt through
      if (x > 2 && x < 9 && s < 0 && k % 2) continue; // the north light's opening
      const broken = r > 0.78 ? 0.45 + 0.3 * pick(p.seed, k + 40) : 1; // snapped part way up, its stub standing
      const rise = (ridge - 0.24) / D;
      const L = Math.hypot(D, ridge - 0.24) * broken;
      const g = new THREE.BoxGeometry(0.16, 0.24, L).translate(0, 0, L / 2).rotateX(-Math.atan(rise)).translate(x, 0.24, -D);
      if (s > 0) g.rotateY(Math.PI).translate(2 * x, 0, 0);
      wood.push(tint(g, scaleRgb(c, 0.8 + 0.5 * pick(p.seed, k + 90))));
      if (broken < 1 && pick(p.seed, k + 7) > 0.5) glow.push(lumpAt(0.07, x, 0.24 + L * Math.sin(Math.atan(rise)), s * (D - L * Math.cos(Math.atan(rise))), [1, 0.42, 0.16], [1, 1, 1], k, 0.3, 0)); // an ember at the snapped end
    }
    if (k % 3 === 1 && r > 0.3) wood.push(slab(0.14, 0.2, D * 0.9, x, ridge * 0.55, 0, scaleRgb(c, 1.2))); // a collar tie
    if (k % 5 === 2) { // a rafter fallen from the ridge, hanging by its foot
      const g = new THREE.BoxGeometry(0.16, 0.22, len * 0.9).translate(0, 0, len * 0.45).rotateX(0.6).translate(x + 0.5, 0.24, -D + 0.2);
      wood.push(tint(g, scaleRgb(c, 0.9)));
    }
  }
  // decking left on the rear slope's foot
  for (let i = 0; i < 9; i++) {
    const x = -W + 1 + i * 1.6 + pick(p.seed, i + 60) * 0.6;
    if (pick(p.seed, i + 70) < 0.35) continue;
    const up = 0.5 + pick(p.seed, i + 80) * 1.6;
    const g = new THREE.BoxGeometry(1.4, 0.06, up).translate(0, 0.17, up / 2).rotateX(-pitch).translate(x, 0.24, -D + 0.2);
    wood.push(tint(g, scaleRgb([0.24, 0.2, 0.18], 0.8 + pick(p.seed, i) * 0.4)));
  }
  // the studio's north light in the rear slope: its frame, its muntins, two panes left
  const [lx, lw, l0, l1] = [5.5, 3.2, 0.9, 3.2]; // its middle along x, half width; from and to along the slope
  const onSlope = (u: number, w: number): THREE.Vector3 => new THREE.Vector3(lx + w, 0.4 + u * Math.sin(pitch), -D + u * Math.cos(pitch));
  const beam = (a: THREE.Vector3, b: THREE.Vector3, r: number, col: Rgb): THREE.BufferGeometry => tube([[a.x, a.y, a.z], [b.x, b.y, b.z]], r, 4, col, { steps: 1, tension: 0 });
  for (const u of [l0, l1]) wood.push(beam(onSlope(u, -lw), onSlope(u, lw), 0.13, scaleRgb(c, 1.4)));
  for (const w of [-lw, -lw / 3, lw / 3, lw]) wood.push(beam(onSlope(l0, w), onSlope(l1, w), w === -lw || w === lw ? 0.13 : 0.05, scaleRgb(c, 1.4)));
  for (const [w0, w1] of [[-lw / 3, lw / 3], [lw / 3, lw]] as const) {
    const [a, b, cc, d] = [onSlope(l0 + 0.1, w0 + 0.08), onSlope(l0 + 0.1, w1 - 0.08), onSlope(l1 - 0.1, w1 - 0.08), onSlope(l1 - 0.1, w0 + 0.08)];
    const g = new THREE.BufferGeometry().setFromPoints([a, cc, b, a, d, cc, a, b, cc, a, cc, d]); // both sides
    g.computeVertexNormals();
    panes.push(tint(g, [0.2, 0.24, 0.28]));
  }
  const fit = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.scale(p.w / W, p.h / H, p.d / D);
  const out: Piece[] = [{ mat: 'wood', geo: fit(solid(wood, { metres: 1.4 })) }, { mat: 'glass', geo: fit(solid(panes)) }];
  if (glow.length) out.push({ mat: 'glow', geo: fit(solid(glow)) });
  return out;
};

/**
 * Marsh's canvas on its easel, as it stood in the studio under the north light: Marceline painted as he saw her at last, seated before a
 * Cyclopean ruin of black stone under a green sky, her hair poured out over everything about her in black coils, the face pale and the eyes
 * open; its gilt frame, the easel's three legs, the paint-table and a stool. A faint wrong light lies on the paint (`glow`). 2.6 m high.
 */
export const painting: ShapeFn = (p) => {
  const [W, D, H] = [1.3, 0.8, 2.6];
  const wood: THREE.BufferGeometry[] = [];
  const gilt: THREE.BufferGeometry[] = [];
  // the easel: two front legs leaning in, a back leg, the ledge, the mast
  for (const s of [-1, 1]) wood.push(tube([[s * 0.62, 0, 0.12], [s * 0.2, H, -0.02]], 0.035, 4, [0.3, 0.22, 0.16], { steps: 1 }));
  wood.push(tube([[0, 0, -0.7], [0, H * 0.86, -0.06]], 0.035, 4, [0.3, 0.22, 0.16], { steps: 1 }));
  wood.push(slab(1.3, 0.06, 0.16, 0, 0.72, 0.06, [0.32, 0.24, 0.17]));
  // the canvas, 1.6 by 1.15, on the ledge, a little back from upright
  const [cw, ch, cy] = [1.15, 1.6, 0.75];
  const tilt = 0.08;
  const nx = 46, ny = 64;
  const g = new THREE.PlaneGeometry(cw, ch, nx, ny).toNonIndexed();
  const pos = g.getAttribute('position');
  const colour = new Float32Array(pos.count * 3);
  const glowCol = mixRgb(ANOMALY[p.set?.glow ?? 'magenta'], [0.3, 0.5, 0.3], 0.5);
  for (let i = 0; i < pos.count; i++) {
    const [u, v] = [pos.getX(i) / cw + 0.5, pos.getY(i) / ch + 0.5]; // 0..1 across and up
    // the sky, a sick green light low behind the ruin going black overhead; the ruin's blocks against it, black, one tier on another
    let col: Rgb = mixRgb([0.36, 0.52, 0.3], [0.05, 0.08, 0.06], Math.min(1, v * 1.15));
    const tier = Math.floor(v * 7);
    const block = Math.floor(u * (5 + tier) + tier * 0.5);
    const ruin = v < 0.86 - 0.16 * Math.abs(Math.sin(block * 1.7)) && (u < 0.24 || u > 0.76 || v < 0.3);
    if (ruin) col = scaleRgb([0.06, 0.07, 0.07], 0.7 + 0.6 * ((block + tier) % 2));
    if (ruin && (Math.floor(v * 56) % 8 === 0 || Math.floor(u * (5 + tier) * 4) % 4 === 0)) col = [0.02, 0.025, 0.025]; // the joints of the blocks
    // the hair: black coils spreading from her head over the whole of it, a green sheen along each coil
    const [hx, hy] = [u - 0.5, v - 0.66];
    const rr = Math.hypot(hx * 1.25, hy);
    const swirl = Math.sin(Math.atan2(hy, hx) * 5 + rr * 30 + Math.sin(rr * 9) * 2);
    if (rr < 0.66 && swirl > 0.1 - rr * 0.5) col = mixRgb([0.015, 0.012, 0.02], [0.2, 0.32, 0.22], swirl > 0.9 ? 0.6 : 0);
    if (rr < 0.66 && swirl > 0.97) col = mixRgb([0.02, 0.02, 0.03], glowCol, 0.5);
    // her figure, seated on a block, in white: shoulders, the arms down to the lap, the knees forward, the gown to the ground
    const dx = Math.abs(u - 0.5);
    const shoulders = v < 0.6 && v > 0.47 && dx < 0.1 - (v - 0.47) * 0.3;
    const waist = v <= 0.47 && v > 0.33 && dx < 0.065 + (0.47 - v) * 0.4;
    const lap = v <= 0.33 && v > 0.08 && dx < 0.12 + (0.33 - v) * 0.12;
    const arm = v < 0.56 && v > 0.32 && dx > 0.08 && dx < 0.115 - (v - 0.32) * 0.05;
    if (shoulders || waist || lap) col = mixRgb([0.82, 0.78, 0.7], [0.5, 0.48, 0.42], Math.abs(Math.sin(u * 60)) * 0.35 + (v < 0.2 ? 0.3 : 0)); // the folds of the gown
    if (arm) col = [0.86, 0.76, 0.66];
    if (v < 0.08 && v > 0.03 && dx < 0.2) col = [0.08, 0.08, 0.09]; // the block she sits on
    const neck = dx < 0.022 && v > 0.58 && v < 0.62;
    const face = ((u - 0.5) / 0.06) ** 2 + ((v - 0.66) / 0.078) ** 2 < 1;
    if (neck || face) col = [0.92, 0.82, 0.72];
    for (const ex of [-0.022, 0.022]) if (((u - 0.5 - ex) / 0.013) ** 2 + ((v - 0.672) / 0.008) ** 2 < 1) col = mixRgb([0.05, 0.04, 0.03], glowCol, 0.8);
    if (dx < 0.018 && Math.abs(v - 0.63) < 0.004) col = [0.4, 0.12, 0.12]; // the mouth
    colour.set(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  g.rotateX(-tilt).translate(0, cy + ch / 2, 0.1);
  g.computeVertexNormals();
  // the frame, gilt gone brown
  const fw = 0.08;
  for (const [x, y, w, h] of [[0, cy - fw / 2, cw + 2 * fw, fw], [0, cy + ch + fw / 2, cw + 2 * fw, fw], [-cw / 2 - fw / 2, cy + ch / 2, fw, ch], [cw / 2 + fw / 2, cy + ch / 2, fw, ch]] as const) {
    gilt.push(slab(w, h, 0.07, x, y, 0.1, [0.5, 0.38, 0.18]).rotateX(-tilt));
  }
  gilt.push(...[[-0.1, 0], [0.1, 0]].map(([x]) => slab(0.02, 0.02, 0.02, x!, 0, 0, [0.5, 0.38, 0.18]))); // (tacks)
  // a stool, and the paint-table with its pots and the palette
  wood.push(slab(0.5, 0.05, 0.4, 0.9, 0.62, 0.5, [0.3, 0.22, 0.16]));
  for (const [x, z] of [[0.7, 0.34], [1.1, 0.34], [0.7, 0.66], [1.1, 0.66]] as const) wood.push(slab(0.04, 0.6, 0.04, x, 0.3, z, [0.28, 0.2, 0.15]));
  for (let k = 0; k < 4; k++) wood.push(turned([[0.04, 0.645], [0.045, 0.74]], 6, ([[0.5, 0.1, 0.12], [0.1, 0.2, 0.12], [0.6, 0.55, 0.4], [0.06, 0.06, 0.08]] as const)[k]!).translate(0.74 + k * 0.1, 0, 0.42));
  wood.push(lumpAt(0.16, 1.0, 0.66, 0.62, [0.5, 0.42, 0.3], [1.3, 0.12, 0.9], 2, 0.1, 1));
  const fit = (q: THREE.BufferGeometry): THREE.BufferGeometry => q.scale(p.w / W, p.h / H, p.d / D);
  const canvas = new THREE.BufferGeometry();
  canvas.setAttribute('position', g.getAttribute('position'));
  canvas.setAttribute('normal', g.getAttribute('normal'));
  canvas.setAttribute('color', g.getAttribute('color'));
  canvas.setAttribute('uv', g.getAttribute('uv'));
  return [
    { mat: 'wood', geo: fit(solid(wood, { metres: 0.6 })) },
    { mat: 'metal', geo: fit(solid(gilt, { metres: 0.6 })) },
    { mat: 'glow', geo: fit(canvas) },
  ];
};

/**
 * Marceline's hair: a rope of it as thick as a man poured out of the dark of an upper window, down the front of the house and over the
 * porch's floor in coils on coils, with strands braided about it; its ends are not done, and lift from the heap and turn, slowly, toward
 * whoever is on the lawn. Its back on the wall (−z), its heap toward the lawn (+z). 8.4 m high.
 */
export const hair: ShapeFn = (p) => {
  const [W, D, H] = [1.8, 2.3, 8.4];
  const c = tone(p, HAIR);
  const still: THREE.BufferGeometry[] = [];
  // the fall: from the sill down the wall, swinging a little to the side, then out over the floor into the heap
  const fall: V3[] = [[0.2, H - 0.3, -D + 0.25], [0.5, H - 1.6, -D + 0.32], [-0.1, H - 3.6, -D + 0.42], [0.4, H - 5.6, -D + 0.5], [0, 1.6, -D + 0.6], [0, 0.6, -0.6], [0.6, 0.5, 0.4]];
  still.push(tube(fall, (t) => 0.3 + 0.12 * Math.sin(t * 9) + t * 0.08, 9, c, { steps: 60 }));
  const curve = new THREE.CatmullRomCurve3(fall.map((q) => new THREE.Vector3(...q)));
  for (let s = 0; s < 6; s++) { // strands braided about it
    const path: V3[] = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const q = curve.getPoint(t);
      const a = t * 22 + s * (Math.PI / 3);
      path.push([q.x + Math.cos(a) * 0.32, q.y + Math.sin(a) * 0.18, q.z + Math.sin(a) * 0.28]);
    }
    still.push(tube(path, 0.075, 5, scaleRgb(c, 0.8 + 0.12 * (s % 3)), { steps: 90 }));
  }
  // the heap: coils on coils, laid like a hawser on a deck, each turn a little smaller and higher
  const heap: V3[] = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const a = t * Math.PI * 2 * 3.4 + 0.6;
    const r = 1.55 - t * 1.05;
    heap.push([0.6 + Math.cos(a) * r, 0.5 + t * 1.25 + 0.06 * Math.sin(a * 3), 0.4 + Math.sin(a) * r * 0.85]);
  }
  still.push(tube(heap, (t) => 0.27 - t * 0.06, 8, scaleRgb(c, 1.1), { steps: 240 }));
  still.push(tube([[0.6 + 1.55 * Math.cos(0.6), 0.45, 0.4 + 1.3 * Math.sin(0.6)], [1.6, 0.3, 1.6], [0.2, 0.22, 2.1], [-1.2, 0.24, 1.4]], (t) => 0.24 * (1 - t * 0.7), 7, c, { steps: 30 })); // a loop of it slid off the heap
  // its ends, lifting and turning: each sways from where it leaves the heap
  const ends: { geo: THREE.BufferGeometry; move: { pivot: V3; axis: V3; swing: number; rate: number; phase: number } }[] = [];
  for (let k = 0; k < 4; k++) {
    const a = k * 1.7 + 0.4;
    const base: V3 = [0.6 + Math.cos(a) * 0.6, 1.4 + (k % 2) * 0.2, 0.4 + Math.sin(a) * 0.5];
    const reach = 1.4 + pick(p.seed, k) * 1.2;
    const path: V3[] = [base, [base[0] + Math.cos(a) * 0.4, base[1] + reach * 0.5, base[2] + 0.5], [base[0] + Math.cos(a) * 0.2, base[1] + reach * 0.9, base[2] + 1.1], [base[0] - Math.cos(a) * 0.25, base[1] + reach, base[2] + 1.5]];
    ends.push({ geo: tube(path, (t) => 0.14 * (1 - t * 0.85), 6, scaleRgb(c, 1.05), { steps: 20 }), move: { pivot: base, axis: [Math.cos(a + 1.5), 0, Math.sin(a + 1.5)], swing: 0.22, rate: 0.45 + k * 0.07, phase: k * 1.9 } });
  }
  const fit = (q: THREE.BufferGeometry): THREE.BufferGeometry => q.scale(p.w / W, p.h / H, p.d / D);
  const k = [p.w / W, p.h / H, p.d / D] as const;
  const moved = movers(ends.map(({ geo, move }) => ({ geo: fit(geo), move: { ...move, pivot: [move.pivot[0] * k[0], move.pivot[1] * k[1], move.pivot[2] * k[2]] as V3 } })), 0.8);
  return [
    { mat: 'metal', geo: fit(solid(still, { metres: 0.8 })) },
    { mat: 'metal', geo: moved },
  ];
};

/**
 * A great oak of the grounds, dead since the burning: a short trunk on its buttresses, limbs thrown out nearly level a dozen metres each
 * way and turned up at their ends, the twigs gone, and grey moss hanging from every limb in beards that stir in the air off the river (each
 * swings from where it hangs). 14 m across, its trunk the collider.
 */
export const oak: ShapeFn = (p) => {
  const c = tone(p, BARK);
  const rng = (i: number): number => pick(p.seed, i);
  const wood: THREE.BufferGeometry[] = [];
  const beards: { geo: THREE.BufferGeometry; move: { pivot: V3; axis: V3; swing: number; rate: number; phase: number } }[] = [];
  const T = 3.2 + rng(1) * 0.8;
  wood.push(tube([[0, -0.4, 0], [0.1, 1.4, 0.05], [-0.05, T, 0.1], [0.05, T + 0.8, 0]], (t) => 1.15 - t * 0.35, 12, c, { steps: 10, along: true }));
  for (let k = 0; k < 7; k++) { // buttresses into the ground
    const a = (k / 7) * Math.PI * 2 + rng(k + 3);
    wood.push(tube([[Math.cos(a) * 0.6, 1.3, Math.sin(a) * 0.6], [Math.cos(a) * 1.4, 0.3, Math.sin(a) * 1.4], [Math.cos(a) * 1.9, -0.3, Math.sin(a) * 1.9]], (t) => 0.5 * (1 - t * 0.8), 6, c, { steps: 6, along: true }));
  }
  const limbs = 6;
  for (let k = 0; k < limbs; k++) {
    const a = (k / limbs) * Math.PI * 2 + rng(k + 20) * 0.6;
    const reach = (p.w * 0.75) * (0.75 + rng(k + 30) * 0.35);
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const y0 = T - 0.6 + rng(k + 40) * 1.4;
    const droop = 0.6 + rng(k + 50) * 1.2;
    const path: V3[] = [[dx * 0.3, y0, dz * 0.3], [dx * reach * 0.3, y0 + 1.1, dz * reach * 0.3], [dx * reach * 0.6, y0 + 1.3 - droop, dz * reach * 0.6], [dx * reach * 0.85, y0 + 1.1 - droop * 0.8, dz * reach * 0.85], [dx * reach, y0 + 2.4 - droop * 0.4, dz * reach]];
    wood.push(tube(path, (t) => 0.62 * (1 - t * 0.82), 8, scaleRgb(c, 0.95 + rng(k) * 0.1), { steps: 16, along: true }));
    const curve = new THREE.CatmullRomCurve3(path.map((q) => new THREE.Vector3(...q)));
    for (let j = 0; j < 4; j++) { // branches off it, turned up and out
      const t = 0.3 + j * 0.17;
      const q = curve.getPoint(t);
      const b = a + (j % 2 ? 0.7 : -0.7) + rng(k * 10 + j) * 0.4;
      const len = 2 + rng(k * 10 + j + 5) * 2.4;
      wood.push(tube([[q.x, q.y, q.z], [q.x + Math.cos(b) * len * 0.5, q.y + len * 0.45, q.z + Math.sin(b) * len * 0.5], [q.x + Math.cos(b) * len, q.y + len * 0.6, q.z + Math.sin(b) * len]], (u) => 0.2 * (1 - u * 0.85), 5, c, { steps: 6, along: true }));
    }
    for (let j = 0; j < 9; j++) { // its moss, hung from points along it
      const t = 0.22 + (j / 9) * 0.75;
      const q = curve.getPoint(t);
      const long = 1 + rng(k * 31 + j) * 2.4;
      const strands: THREE.BufferGeometry[] = [];
      for (let s = 0; s < 3; s++) {
        const o = (s - 1) * 0.12;
        strands.push(tube([[q.x + o, q.y - 0.1, q.z - o], [q.x + o * 2 + 0.1, q.y - long * 0.5, q.z + o], [q.x + o * 1.5, q.y - long * (0.8 + s * 0.1), q.z - o * 2]], (u) => 0.08 * (1 - u * 0.75), 4, scaleRgb(MOSS, 0.85 + 0.25 * rng(k * 7 + j + s)), { steps: 5, flat: 0.45 }));
      }
      beards.push({ geo: solid(strands), move: { pivot: [q.x, q.y, q.z], axis: [Math.cos(a), 0, Math.sin(a)], swing: 0.07 + rng(k + j) * 0.05, rate: 0.5 + rng(k * 3 + j) * 0.35, phase: rng(k * 17 + j) * 6.28 } });
    }
  }
  return [
    { mat: 'bark', geo: solid(wood, { own: true }) },
    { mat: 'cloth', geo: movers(beards, 1) },
  ];
};

export const GORGON_SHAPES: Readonly<Record<string, ShapeFn>> = {
  rv_column: column, rv_pediment: pediment, rv_column_fallen: columnFallen, rv_rafters: rafters, rv_painting: painting, rv_hair: hair, rv_oak: oak,
};

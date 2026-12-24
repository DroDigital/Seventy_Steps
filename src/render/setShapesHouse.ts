/**
 * The walls of a horror's house (round 63; data/arenaHouses.ts, world/arenaHouse.ts; render/setShapes.ts holds them with the rest of
 * the built pieces): a length of wall `2 w` long, `2 d` thick and `h` high, in nine stuffs: ashlar with a parapet, the dam's battered
 * embankment, a rock cliff, the grove's trunks and horns, a colonnade on its plinth, a hedge, R'lyeh's leaning slabs, crystal, a
 * ziggurat's terraces. Each fits within the box that is its collider, so a body is stopped where the picture says. In the piece's
 * own frame, feet at the origin, its length along x. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Prop } from '../world/props';
import { box, tileUv, tint } from './meshKit';
import { regionAt } from '../world/worldMap';
import { engrave, faceZ, run, scriptOf, type Script, type Stroke } from './inscribe';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Piece } from './propShapes';

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
const stone = (p: Prop, k = 1): Rgb => scaleRgb(p.set?.tint ? mixRgb(scaleRgb(BASE.seaGrey, 1.7), p.set.tint, 0.65) : scaleRgb(BASE.seaGrey, 1.7), k);
const glowOf = (p: Prop): Rgb => ANOMALY[p.set?.glow ?? 'purple'];
/** What the realm about a piece writes in (render/inscribe.ts). */
const scriptAt = (p: Prop): Script => scriptOf(regionAt(p.x, p.z)?.id);
/**
 * A line of the realm's script cut along a wall's face at `y`, `size` high, from end to end but a glyph's breadth (2026-12-14, asked:
 * the carvings of the courts kept, not taken away, cut by hand into the stone and waking as the investigator nears: the `rune` material).
 */
const band = (p: Prop, L: number, y: number, z: number, side: number, size: number, k: number): THREE.BufferGeometry =>
  engrave(run(scriptAt(p), p.seed * 7 + k, -L / 2 + size, y + (rnd(p.seed, k) - 0.5) * size * 0.2, L / 2 - size, y + (rnd(p.seed, k + 1) - 0.5) * size * 0.2, size), faceZ(z, side), glowOf(p));
/** A crack cut up a face from (u, y0) to y1, jagged and thinning as it climbs, with a branch or two. */
function crack(seed: number, u: number, y0: number, y1: number, w: number): Stroke[] {
  const pts: [number, number][] = [];
  const n = Math.max(3, Math.round((y1 - y0) / 0.35));
  for (let i = 0; i <= n; i++) pts.push([u + (rnd(seed, i) - 0.5) * 0.4 * (i ? 1 : 0), y0 + ((y1 - y0) * i) / n]);
  const out: Stroke[] = [{ pts, w0: w, w1: w * 0.3 }];
  for (let b = 0; b < 2; b++) {
    const i = 1 + Math.floor(rnd(seed, 20 + b) * (n - 1));
    const [x, y] = pts[i]!;
    const side = rnd(seed, 30 + b) < 0.5 ? -1 : 1;
    out.push({ pts: [[x, y], [x + side * (0.2 + 0.3 * rnd(seed, 40 + b)), y + 0.25 + 0.3 * rnd(seed, 50 + b)]], w0: w * 0.6, w1: w * 0.2 });
  }
  return out;
}
const rnd = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
/** A tiled block: `w` along the wall, `h` high, `d` thick, its middle at (x, y, z). */
const block = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): THREE.BufferGeometry => tileUv(box(w, h, d, x, y, z, c, Math.max(1.8, Math.max(w, h, d) / 6)), Math.max(w, d), h); // (its faces in cells 1.8 m wide at the least, and six across at the most: a wall of twenty metres is not cut into a thousand)

/** Ashlar: a plinth, a body in courses, a string course and a parapet of merlons. */
export function ashlar(p: Prop): Piece[] {
  const [L, T, H, c] = [p.w * 2, p.d * 2, p.h, stone(p)];
  const parts = [block(L, H * 0.14, T * 1.1, 0, H * 0.07, 0, stone(p, 0.78)), block(L, H * 0.76, T, 0, H * 0.14 + H * 0.38, 0, c), block(L, 0.2, T * 1.07, 0, H * 0.5, 0, stone(p, 1.12)), block(L, 0.3, T * 1.08, 0, H * 0.9, 0, stone(p, 1.1))];
  for (let x = -L / 2 + 0.7; x < L / 2 - 0.3; x += 1.55) parts.push(block(0.85, H * 0.12, T * 0.8, x, H * 0.9 + 0.15 + H * 0.06, 0, stone(p, 0.95))); // the merlons
  const out: Piece[] = [{ mat: 'stone', geo: merged(parts) }];
  if (p.set?.glow) out.push({ mat: 'rune', geo: mergeGeometries([-1, 1].map((side) => band(p, L, H * 0.68, side * (T / 2), side, Math.min(0.42, H * 0.06), side))) }); // a line of its script on both faces, over the string course
  return out;
}

/** The dam: a battered embankment in three steps, ribbed with buttresses, a cap on the top. */
export function dam(p: Prop): Piece[] {
  const [L, T, H, c] = [p.w * 2, p.d * 2, p.h, stone(p, 0.95)];
  const parts = [block(L, H * 0.4, T * 1.24, 0, H * 0.2, 0, stone(p, 0.8)), block(L, H * 0.35, T * 1.12, 0, H * 0.4 + H * 0.175, 0, c), block(L, H * 0.25, T * 0.96, 0, H * 0.75 + H * 0.125, 0, stone(p, 1.05)), block(L, 0.22, T * 1.04, 0, H + 0.05, 0, stone(p, 1.15))];
  for (let x = -L / 2 + 1; x < L / 2; x += 2.3) parts.push(block(0.5, H * 0.92, T * 0.35, x, H * 0.46, T * 0.475, stone(p, 0.85))); // the ribs on the face that is seen from within
  const cracks: Stroke[][] = [[], []]; // cracks of light in its outer face, each within the step it is cut in
  for (let i = 0; i < 3; i++) {
    const u = (rnd(p.seed, i + 4) - 0.5) * L * 0.8;
    if (i < 2) cracks[0]!.push(...crack(p.seed + i, u, H * 0.04, H * (0.22 + 0.15 * rnd(p.seed, i)), 0.09));
    else cracks[1]!.push(...crack(p.seed + i, u, H * 0.43, H * (0.58 + 0.13 * rnd(p.seed, i)), 0.08));
  }
  const glow = mergeGeometries([engrave(cracks[0]!, faceZ(-T * 0.62, -1), glowOf(p)), engrave(cracks[1]!, faceZ(-T * 0.56, -1), glowOf(p))]);
  return [{ mat: 'stone', geo: merged(parts) }, { mat: 'rune', geo: glow }];
}

/** A cliff: tilted blocks of rock side by side at different heights, scree at the foot. */
export function cliff(p: Prop): Piece[] {
  const [L, T, H] = [p.w * 2, p.d * 2, p.h];
  const n = Math.max(3, Math.round(L / 1.6));
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const [h, w] = [H * (0.72 + 0.28 * rnd(p.seed, i)), L / n * 1.18];
    parts.push(block(w, h, T * (0.8 + 0.08 * rnd(p.seed, i + 9) + 0.12 * (i % 2)), -L / 2 + (i + 0.5) * (L / n), h / 2, 0, stone(p, 0.8 + 0.3 * rnd(p.seed, i + 3))).rotateZ((rnd(p.seed, i + 6) - 0.5) * 0.07));
  }
  parts.push(block(L, H * 0.16, T * 1.2, 0, H * 0.08, 0, stone(p, 0.7)));
  return [{ mat: 'stone', geo: merged(parts) }];
}

/** The grove: trunks side by side, forked into horns, a dark crown of leaf above them. */
export function grove(p: Prop): Piece[] {
  const [L, T, H] = [p.w * 2, p.d * 2, p.h];
  const bark: Rgb = scaleRgb(mixRgb(BASE.charcoal, BASE.rust, 0.25), 1.4);
  const trunks: THREE.BufferGeometry[] = [];
  const leaf: THREE.BufferGeometry[] = [];
  const n = Math.max(3, Math.round(L / 1.2));
  for (let i = 0; i < n; i++) {
    const [x, h, r] = [-L / 2 + (i + 0.5) * (L / n), H * (0.7 + 0.3 * rnd(p.seed, i)), T * (0.2 + 0.08 * rnd(p.seed, i + 5))];
    trunks.push(tint(tileUv(new THREE.CylinderGeometry(r * 0.7, r * 1.2, h, 12).translate(x, h / 2, (rnd(p.seed, i + 2) - 0.5) * T * 0.3), Math.PI * r * 1.9, h), scaleRgb(bark, 0.8 + 0.4 * rnd(p.seed, i + 1))));
    for (const s of [-1, 1]) trunks.push(box(r * 0.7, h * 0.34, r * 0.7, x + s * r * 1.4, h * 0.9, 0, bark).rotateZ(-s * 0.5)); // the fork's two horns
    leaf.push(tint(new THREE.IcosahedronGeometry(T * 0.55, 0).scale(1.2, 0.8, 1).translate(x, h * 0.95, 0), scaleRgb([0.2, 0.28, 0.2], 0.5)));
  }
  return [{ mat: 'bark', geo: merged(trunks) }, { mat: 'leaf', geo: merged(leaf) }];
}

/** A colonnade: a plinth wall, columns in front of it and an entablature over them, some of them broken short. */
export function colonnade(p: Prop): Piece[] {
  const [L, T, H, c] = [p.w * 2, p.d * 2, p.h, stone(p, 1.1)];
  const parts = [block(L, H * 0.3, T, 0, H * 0.15, 0, stone(p, 0.85)), block(L, H * 0.12, T * 1.1, 0, H * 0.94, 0, c), block(L, 0.18, T * 1.2, 0, H * 0.99, 0, stone(p, 1.2))];
  for (let x = -L / 2 + 0.8; x < L / 2; x += 1.9) {
    const h = rnd(p.seed, Math.round(x * 3)) < 0.18 ? H * 0.4 : H * 0.66; // a few fallen to a stump
    parts.push(tint(tileUv(new THREE.CylinderGeometry(T * 0.26, T * 0.3, h, 16).translate(x, H * 0.3 + h / 2, T * 0.2), 1, h), c));
  }
  return [{ mat: 'stone', geo: merged(parts) }];
}

/** A hedge: blocks of leaf at uneven heights, a dark body beneath. */
export function hedge(p: Prop): Piece[] {
  const [L, T, H] = [p.w * 2, p.d * 2, p.h];
  const green: Rgb = [0.12, 0.2, 0.12];
  const parts: THREE.BufferGeometry[] = [box(L, H * 0.7, T * 0.9, 0, H * 0.35, 0, scaleRgb(green, 0.7))];
  const n = Math.max(3, Math.round(L / 1.1));
  for (let i = 0; i < n; i++) parts.push(box(L / n * 1.1, H * (0.3 + 0.12 * rnd(p.seed, i)), T * (0.95 + 0.1 * rnd(p.seed, i + 4)), -L / 2 + (i + 0.5) * (L / n), H * 0.8, 0, scaleRgb(green, 0.9 + 0.5 * rnd(p.seed, i + 8))));
  return [{ mat: 'leaf', geo: merged(parts) }, { mat: 'stone', geo: block(L, 0.4, T * 1.1, 0, 0.2, 0, stone(p, 0.7)) }];
}

/** R'lyeh's masonry: slabs leaning against one another, a slime of the sea on their feet. */
export function slabs(p: Prop): Piece[] {
  const [L, T, H] = [p.w * 2, p.d * 2, p.h];
  const c = mixRgb(scaleRgb(BASE.seaGrey, 1.2), [0.3, 0.5, 0.4], 0.5);
  const n = Math.max(2, Math.round(L / 2.4));
  const parts: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + (i + 0.5) * (L / n);
    const lean = (rnd(p.seed, i) - 0.5) * 0.16;
    parts.push(block(L / n * 1.14, H * (0.82 + 0.18 * rnd(p.seed, i + 3)), T * 0.95, x, H * 0.45, 0, scaleRgb(c, 0.85 + 0.3 * rnd(p.seed, i + 7))).rotateZ(lean));
    parts.push(box(L / n * 1.16, H * 0.14, T * 1.02, x, H * 0.07, 0, mixRgb(c, [0.1, 0.25, 0.2], 0.6)));
    const [y, w] = [H * (0.42 + 0.2 * rnd(p.seed, i + 11)), (L / n) * 0.42];
    glow.push(engrave(run(scriptAt(p), p.seed * 5 + i, x - w, y + 0.1, x + w, y - 0.1, Math.min(0.5, H * 0.07)), faceZ((T * 0.95) / 2, 1), glowOf(p)).rotateZ(lean)); // a line of the sunken city's script on each, that burns
  }
  return [{ mat: 'stone', geo: merged(parts) }, { mat: 'rune', geo: mergeGeometries(glow) }];
}

/** Crystal: tall four-sided prisms, tinted by the surrounding stone. */
export function crystal(p: Prop): Piece[] {
  const [L, T, H] = [p.w * 2, p.d * 2, p.h];
  const c = scaleRgb(mixRgb(BASE.seaGrey, glowOf(p), 0.12), 1.5);
  const n = Math.max(3, Math.round(L / 1.4));
  const prisms: THREE.BufferGeometry[] = [block(L, H * 0.22, T, 0, H * 0.11, 0, scaleRgb(c, 0.7))];
  const veins: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const [x, h, r] = [-L / 2 + (i + 0.5) * (L / n), H * (0.6 + 0.4 * rnd(p.seed, i)), T * 0.5];
    const turn = (rnd(p.seed, i + 2) - 0.5) * 0.12;
    prisms.push(tint(tileUv(new THREE.CylinderGeometry(r * 0.35, r, h, 4).rotateY(Math.PI / 4).translate(x, h / 2, 0), 1, h), scaleRgb(c, 0.8 + 0.5 * rnd(p.seed, i + 5))).rotateZ(turn));
    for (const side of [-1, 1]) { // a vein of light up each broad face, lying on its slope
      const [foot, head] = [r * Math.SQRT1_2, r * 0.35 * Math.SQRT1_2];
      const up = new THREE.Vector3(0, h, side * (head - foot)).normalize();
      const face = { o: new THREE.Vector3(x, 0, side * foot), u: new THREE.Vector3(1, 0, 0), y: up, n: new THREE.Vector3().crossVectors(new THREE.Vector3(side, 0, 0), up).normalize() };
      if (face.n.z * side < 0) face.n.negate();
      const slant = Math.hypot(h, head - foot);
      veins.push(engrave(crack(p.seed * 3 + i * 2 + side, (rnd(p.seed, i + 9) - 0.5) * r * 0.4, slant * 0.08, slant * 0.82, 0.07), face, glowOf(p), 0.008).rotateZ(turn));
    }
  }
  return [{ mat: 'stone', geo: merged(prisms) }, { mat: 'rune', geo: mergeGeometries(veins) }];
}

/** A ziggurat's terraces: stepped blocks narrowing as they climb. */
export function terrace(p: Prop): Piece[] {
  const [L, T, H, c] = [p.w * 2, p.d * 2, p.h, stone(p, 0.9)];
  const parts: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const [k, h] = [1 - i * 0.12, H / 4];
    parts.push(block(L, h, T * k, 0, h * (i + 0.5), 0, scaleRgb(c, 0.8 + 0.08 * i)));
    const size = Math.min(0.34, h * 0.32);
    glow.push(band(p, L, h * (i + 1) - size * 0.9, (T * k) / 2, 1, size, 10 + i)); // a line of its script under the lip of each step
  }
  return [{ mat: 'stone', geo: merged(parts) }, { mat: 'rune', geo: mergeGeometries(glow) }];
}

/** A river's kerb (round 68): fitted blocks from the bed up with an overhanging coping stone. */
export function kerb(p: Prop): Piece[] {
  const [L, T, H, D] = [p.w * 2, p.d * 2, p.h, p.set?.drop ?? 0];
  const parts = [block(L, D + H * 0.78, T, 0, (H * 0.78 - D) / 2, 0, stone(p, 0.9)), block(L, H * 0.22, T * 1.22, 0, H * 0.89, 0, stone(p, 1.15))];
  for (let x = -L / 2 + 1.5; x < L / 2; x += 3) parts.push(block(0.12, H * 0.78 + D * 0.15, T * 1.02, x, H * 0.39 - D * 0.07, 0, stone(p, 0.7))); // the joints between the blocks, cut deep
  const size = Math.min(0.26, H * 0.16);
  return [{ mat: 'stone', geo: merged(parts) }, { mat: 'rune', geo: mergeGeometries([-1, 1].map((side) => band(p, L, H * 0.78 - size * 0.8, side * (T / 2), side, size, side + 20))) }]; // a line of its script under the coping, on both faces
}

/** The dam with a spillway cut in it (round 68): the embankment, a dark trough across its crest and, down the outer face (−z), a dark chute that follows its steps. Dust pours down it (render/spillFx.ts). */
export function spill(p: Prop): Piece[] {
  const [L, T, H] = [p.w * 2, p.d * 2, p.h];
  const [slot, wet] = [Math.max(2, L - 1.6), scaleRgb(BASE.charcoal, 0.8)];
  const chute: THREE.BufferGeometry[] = [box(slot, 0.16, T * 1.06, 0, H + 0.13, 0, wet)]; // the trough over the crest
  for (const [y0, y1, out] of [[0, 0.4, 0.62], [0.4, 0.75, 0.56], [0.75, 1, 0.48]] as const) chute.push(box(slot, H * (y1 - y0) + 0.04, 0.14, 0, H * ((y0 + y1) / 2), -Math.min(T * out + 0.02, T * 0.65 - 0.075), wet)); // down the steps, each a little proud of its face, but never past the wall's collider (props.ts WALL_FOOT: 0.65 T each side)
  for (const s of [-1, 1]) chute.push(block(0.5, H + 0.3, T * 1.36, s * (slot / 2 + 0.25), H / 2 + 0.1, 0, stone(p, 1.2))); // the stone cheeks on either hand
  return [...dam(p), { mat: 'stone', geo: merged(chute) }];
}

/**
 * Simon Orne's burying ground and the Salts ("The Case of Charles Dexter Ward"; 2026-12-12; world/places/orne.ts and hutchinson.ts stand
 * them). The slate stones of a Salem burying ground as they were cut in Orne's own century: a thin slab of dark slate with a round
 * tympanum between two shoulders, the winged death's head in it, a border down either side and the lines of the inscription, leaning a
 * little and spotted with lichen. And the shelves the Salts stood on: at Curwen's, "over one group of shelves ... the word 'Custodes' ...
 * and over another ... 'Materia'"; the tall leaden jars of the one (a Greek lekythos) and the squat ones of the other (a Phaleron jug),
 * some stoppered, some open, one down on its side. Render only.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { tileUv, tint } from '../meshKit';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { ball, bx, drum, gather, lettering, live, merged, rnd, rod, set, turned } from './placesAKit';

const SLATE: Rgb = [0.26, 0.28, 0.31];
const LICHEN: Rgb = [0.52, 0.55, 0.42];
const LEAD: Rgb = [0.42, 0.43, 0.47];
const OAK: Rgb = [0.34, 0.27, 0.21];

/** A slab of the outline (x, y points, its foot on y = 0) `t` thick, its back at z = -t/2. */
function slabOf(outline: readonly (readonly [number, number])[], t: number, c: Rgb): THREE.BufferGeometry {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 10 });
  return tint(g.translate(0, 0, -t / 2), c);
}

/** The outline of a Salem stone: shoulders either side of a round tympanum, `w` half wide, `h` tall. */
function stoneOutline(w: number, h: number, v: number): [number, number][] {
  // counter-clockwise from the foot's left corner: up the right side, over the right shoulder, the tympanum, the left shoulder, down
  const out: [number, number][] = [[-w, 0], [w, 0], [w, h * (0.74 + 0.04 * v)]];
  const shoulder = h * (0.74 + 0.04 * v);
  const ear = w * 0.2; // the shoulders' rounded tops
  const tym = w - ear * 2; // the tympanum's radius: it begins where a shoulder ends
  const base = Math.min(shoulder + 0.03, h - tym);
  const steps = 8;
  for (let i = 1; i <= steps; i++) { const a = (Math.PI * i) / steps; out.push([w - ear + Math.cos(a) * ear, shoulder + Math.sin(a) * ear * 0.9]); }
  for (let i = 0; i <= steps * 2; i++) { const a = (Math.PI * i) / (steps * 2); out.push([Math.cos(a) * tym, base + Math.sin(a) * (h - base)]); }
  for (let i = 0; i <= steps; i++) { const a = (Math.PI * i) / steps; out.push([-w + ear + Math.cos(a) * ear, shoulder + Math.sin(a) * ear * 0.9]); }
  return out.filter((q, i) => i === 0 || Math.hypot(q[0] - out[i - 1]![0], q[1] - out[i - 1]![1]) > 1e-4);
}

/** The winged death's head cut in a stone's tympanum, standing `t` proud of the face at z: a skull with its sockets, a wing of feathers either side. */
function deathsHead(x: number, y: number, z: number, s: number, c: Rgb, dark: Rgb): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  out.push(ball(s * 0.2, x, y + s * 0.04, z, c, 1, 1.1, 0.22, 10)); // the cranium
  out.push(bx(s * 0.22, s * 0.1, s * 0.05, x, y - s * 0.2, z, c)); // the jaw, its teeth a row of cuts
  for (const e of [-1, 1]) out.push(ball(s * 0.055, x + e * s * 0.075, y + s * 0.02, z + s * 0.035, dark, 1, 1, 0.3, 6)); // the sockets
  out.push(bx(s * 0.03, s * 0.05, s * 0.02, x, y - s * 0.07, z + s * 0.035, dark)); // the nose
  for (let k = -2; k <= 2; k++) out.push(bx(s * 0.012, s * 0.07, s * 0.02, x + k * s * 0.04, y - s * 0.2, z + s * 0.03, dark)); // the teeth's lines
  for (const e of [-1, 1]) for (let f = 0; f < 6; f++) { // the wings: feathers fanned up and out from behind the skull
    const a = 0.12 + f * 0.2;
    const len = s * (0.46 - f * 0.035);
    const g = bx(len, s * 0.06, s * 0.03, len / 2, 0, 0, mixRgb(c, dark, f % 2 ? 0.25 : 0));
    out.push(set(g, x + e * s * 0.12, y + s * 0.02, z - s * 0.005, 0, e > 0 ? 0 : Math.PI, a));
  }
  return out;
}

/** A slate stone of a Salem burying ground: `p.w` half wide, `p.h` tall; v changes its shoulders and its lean. */
export function ornSlate(p: Prop): Piece[] {
  const [w, h] = [p.w, p.h];
  const R = (i: number): number => rnd(p.seed * 1.7 + 3 + (p.set?.v ?? 0) * 13, i);
  const t = Math.min(0.09, p.d * 1.1);
  const tone = p.set?.tint ? mixRgb(SLATE, p.set.tint, 0.35) : scaleRgb(SLATE, 0.92 + 0.16 * R(1));
  const [carve, dark] = [scaleRgb(tone, 1.32), scaleRgb(tone, 0.55)];
  const geos: THREE.BufferGeometry[] = [];
  const sink = 0.12;
  const slab = slabOf(stoneOutline(w, h + sink, Math.round(R(2) * 2)), t, tone).translate(0, -sink, 0);
  geos.push(slab);
  const z = t / 2 + 0.006;
  // the border down either side and under the tympanum, raised
  for (const e of [-1, 1]) geos.push(bx(0.025, h * 0.66, 0.012, e * (w - 0.07), h * 0.38, z, carve));
  geos.push(bx(w * 1.7, 0.022, 0.012, 0, h * 0.72, z, carve));
  // the death's head in the tympanum (a cherub's soul-effigy on one in four, a plain urn on another)
  const kind = Math.floor(R(3) * 4);
  if (kind < 3) geos.push(...deathsHead(0, h * 0.84, z, w * 1.05, carve, dark));
  else geos.push(turned([[0.001, 0], [0.06, 0.01], [0.09, 0.08], [0.07, 0.16], [0.03, 0.19], [0.05, 0.22], [0.001, 0.23]], 8, carve).scale(w * 1.3, w * 1.3, 0.25).translate(0, h * 0.74, z));
  // the inscription: "Here lyes ye Body of ..." in lines cut dark, shorter toward its foot
  for (let i = 0; i < 6; i++) {
    const len = w * (1.5 - (i > 2 ? 0.25 * (i - 2) : 0)) * (0.8 + 0.2 * R(10 + i));
    geos.push(bx(len, h * 0.022, 0.008, 0, h * (0.64 - i * 0.075), z - 0.002, dark));
  }
  // lichen: a few pale blots on its face and its top
  for (let i = 0; i < 5; i++) geos.push(ball(0.04 + 0.05 * R(20 + i), (R(30 + i) - 0.5) * w * 1.6, h * (0.15 + 0.7 * R(40 + i)), z - 0.004, mixRgb(LICHEN, tone, 0.3 * R(50 + i)), 1, 0.8, 0.12, 6));
  const lean = (R(4) - 0.5) * 0.16;
  const twist = (R(5) - 0.5) * 0.12;
  for (const g of geos) g.rotateX(lean).rotateZ(twist * 0.5);
  return gather({ stone: geos });
}

/** A Greek lekythos (the Custodes): a narrow foot, a tall body, a shoulder, the neck and its cup of a mouth; `s` its height. */
const lekythos = (s: number, c: Rgb): THREE.BufferGeometry =>
  turned([[0.001, 0], [0.13, 0], [0.12, 0.04], [0.15, 0.1], [0.17, 0.55], [0.16, 0.66], [0.07, 0.72], [0.045, 0.74], [0.04, 0.86], [0.08, 0.92], [0.075, 0.96], [0.001, 0.96]].map(([r, y]) => [r * s, y * s] as const), 10, c);
/** A Phaleron jug (the Materia): a squat round body, a short neck, a broad lip. */
const phaleron = (s: number, c: Rgb): THREE.BufferGeometry =>
  turned([[0.001, 0], [0.18, 0], [0.26, 0.12], [0.3, 0.3], [0.26, 0.48], [0.13, 0.58], [0.1, 0.66], [0.15, 0.72], [0.12, 0.75], [0.001, 0.75]].map(([r, y]) => [r * s, y * s] as const), 10, c);

/** The shelves of the Salts: an oak rack of three shelves, the leaden jars ranked on them, a board over all with its word; v 0 the Custodes, 1 the Materia. */
export function ornRack(p: Prop): Piece[] {
  const [w, d, h] = [p.w, p.d, p.h];
  const materia = (p.set?.v ?? 0) >= 1;
  const R = (i: number): number => rnd(p.seed * 2.3 + (materia ? 11 : 5), i);
  const oak = p.set?.tint ? mixRgb(OAK, p.set.tint, 0.3) : OAK;
  const [wood, lead, letters, stain]: THREE.BufferGeometry[][] = [[], [], [], []];
  const post = 0.09;
  const top = h - 0.42; // the board stands over the top shelf
  for (const x of [-w + post / 2, w - post / 2]) for (const z of [-d + post / 2, d - post / 2]) wood.push(bx(post, top + 0.04, post, x, (top + 0.04) / 2, z, scaleRgb(oak, 0.85)));
  const shelves = [0.18, (top - 0.05) * 0.38, (top - 0.05) * 0.72, top - 0.03];
  for (const y of shelves) wood.push(bx(w * 2 - 0.03, 0.05, d * 2 - 0.03, 0, y, 0, scaleRgb(oak, 0.95 + 0.1 * R(Math.round(y * 10)))));
  wood.push(bx(w * 2 - post * 2, top - 0.2, 0.03, 0, (top - 0.2) / 2 + 0.2, -d + 0.045, scaleRgb(oak, 0.7))); // its back boards, let in behind the shelves
  for (const e of [-1, 1]) wood.push(set(bx(0.04, Math.hypot(w * 2, top) * 0.96, 0.03, 0, 0, 0, scaleRgb(oak, 0.75)), 0, top / 2, -d + 0.06, 0, 0, e * Math.atan2(w * 2, top))); // a cross-brace
  // the board with its word, on two short posts over the top shelf
  const word = materia ? 'MATERIA' : 'CUSTODES';
  const [bw, bh] = [Math.min(w * 1.7, word.length * 0.2 + 0.3), 0.3];
  for (const x of [-bw * 0.4, bw * 0.4]) wood.push(bx(0.05, 0.2, 0.05, x, top + 0.1, -d * 0.4, scaleRgb(oak, 0.8)));
  wood.push(bx(bw, bh, 0.045, 0, top + 0.16 + bh / 2, -d * 0.4, scaleRgb(oak, 0.62)));
  letters.push(...lettering(word, 0, top + 0.16 + bh / 2, -d * 0.4 + 0.0225, bh * 0.56, [0.78, 0.74, 0.62], 0.01));
  // the jars on the three upper shelves: lead gone white at the lip and dark below
  const tall = materia ? 0.34 : 0.48;
  for (const [j, y] of shelves.slice(0, 3).entries()) {
    const room = (j === 2 ? top - 0.03 : shelves[j + 1]!) - y - 0.06;
    const s = Math.min(tall, room / (materia ? 0.76 : 0.97));
    const step = materia ? s * 0.66 : s * 0.42;
    const n = Math.floor((w * 2 - 0.2) / step);
    for (let i = 0; i < n; i++) {
      if (R(j * 31 + i) < 0.12) continue; // a gap where one was taken
      const x = -w + 0.1 + step * (i + 0.5) + (R(j * 17 + i) - 0.5) * step * 0.2;
      const z = (R(j * 23 + i) - 0.5) * d * 0.5;
      const c = scaleRgb(LEAD, 0.85 + 0.25 * R(j * 7 + i));
      const down = j === 0 && i === n - 2; // one fallen on its side, its mouth to the room
      const jar = (materia ? phaleron(s, c) : lekythos(s, c));
      if (down) lead.push(set(jar, x, y + 0.025 + s * (materia ? 0.3 : 0.17), z + 0.02, Math.PI / 2, 0.3, 0));
      else lead.push(jar.translate(x, y + 0.025, z));
      if (!down && R(j * 41 + i) < 0.6) lead.push(ball(s * (materia ? 0.11 : 0.06), x, y + 0.025 + s * (materia ? 0.76 : 0.97), z, scaleRgb(c, 0.8), 1, 0.6, 1, 6)); // its stopper of lead
      if (!materia && !down) lead.push(set(bx(0.02, s * 0.2, 0.02, 0, 0, 0, scaleRgb(c, 0.9)), x + s * 0.1, y + 0.025 + s * 0.78, z, 0, 0, -0.5)); // the lekythos's handle
      if (materia && !down) lead.push(rod([x + s * 0.12, y + 0.025 + s * 0.68, z], [x + s * 0.3, y + 0.025 + s * 0.4, z], 0.018, scaleRgb(c, 0.9), 4)); // the jug's handle
    }
  }
  // the dust of the Salts spilt on the lowest shelf, pale
  for (let i = 0; i < 3; i++) stain.push(tint(new THREE.CircleGeometry(0.08 + 0.08 * R(90 + i), 8).rotateX(-Math.PI / 2).translate((R(95 + i) - 0.5) * w * 1.4, shelves[0]! + 0.028, (R(99 + i) - 0.5) * d), [0.7, 0.68, 0.6]));
  return gather({ wood, metal: lead, trim: [...letters, ...stain] });
}

const BARK: Rgb = [0.27, 0.25, 0.24];
const HEMP: Rgb = [0.5, 0.44, 0.34];

/**
 * The hanging tree of Salem, from whose time Orne and Curwen fled ("the witchcraft panic" of 1692): a great dead elm, its trunk split and
 * gnarled, one limb thrown out level along +x, and from it three ropes with their nooses, turning a little in no wind; a ladder left
 * against the trunk. Its collider is the trunk alone (`foot`).
 */
export function ornGallows(p: Prop): Piece[] {
  const [reach, h] = [p.w, p.h];
  const R = (i: number): number => rnd(p.seed * 0.91 + 2, i);
  const tone = p.set?.tint ? mixRgb(BARK, p.set.tint, 0.3) : BARK;
  const tree: THREE.BufferGeometry[] = []; // (its bark's ridges run along each limb: each part keeps its own UVs)
  const r0 = Math.max(0.45, h * 0.05);
  const fork = h * 0.42;
  const lean: [number, number, number] = [-0.4, fork, 0.2];
  tree.push(rod([0, -0.3, 0], [-0.1, fork * 0.5, 0.05], r0 * 1.25, tone, 9, r0), rod([-0.1, fork * 0.5, 0.05], lean, r0, tone, 9, r0 * 0.78));
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + R(i); tree.push(rod([Math.cos(a) * r0 * 0.6, 0.6, Math.sin(a) * r0 * 0.6], [Math.cos(a) * r0 * 2.6, -0.15, Math.sin(a) * r0 * 2.6], r0 * 0.4, scaleRgb(tone, 0.9), 5, r0 * 0.12)); } // its roots, gripping
  tree.push(tileUv(ball(r0 * 0.9, -0.15, fork * 0.62, 0.1, scaleRgb(tone, 1.1), 1.1, 1.3, 0.9, 8), Math.PI * r0 * 1.8, Math.PI * r0 * 1.17)); // a burl
  // the hanging limb, out level along +x and drooping a little at its end
  const limb: [number, number, number][] = [lean, [reach * 0.35, fork + 0.5, 0.1], [reach * 0.7, fork + 0.6, -0.05], [reach, fork + 0.2, 0]];
  for (let i = 0; i < 3; i++) tree.push(rod(limb[i]!, limb[i + 1]!, r0 * (0.62 - i * 0.16), scaleRgb(tone, 1.04), 7, r0 * (0.48 - i * 0.14)));
  // the crown: limbs thrown up and out, each forking twice, bare
  const grow = (from: readonly number[], yaw: number, pitch: number, len: number, r: number, depth: number, k: number): void => {
    const to = [from[0]! + Math.sin(yaw) * Math.sin(pitch) * len, from[1]! + Math.cos(pitch) * len, from[2]! + Math.cos(yaw) * Math.sin(pitch) * len];
    tree.push(rod(from, to, r, tone, depth > 1 ? 6 : 4, r * 0.62));
    if (depth > 0) for (const e of [-1, 1]) grow(to, yaw + e * (0.5 + 0.4 * R(k * 7 + e + 3)), Math.min(1.3, pitch + 0.25 + 0.2 * R(k * 5 + e + 4)), len * 0.66, r * 0.6, depth - 1, k * 3 + e + 2);
  };
  for (let k = 0; k < 4; k++) grow(lean, Math.PI * 0.6 + k * 1.15 + R(k) * 0.4, 0.35 + 0.25 * R(k + 9), h * 0.26, r0 * 0.5, 2, k + 1);
  // the ladder left against the trunk, its foot out on the ground
  const wood: THREE.BufferGeometry[] = [];
  const [lx, lz] = [1.0, 0.75]; // (within a stride of the trunk's collider)
  for (const e of [-0.22, 0.22]) wood.push(rod([lx + e, 0, lz], [0.35 + e, 4.6, 0.45], 0.04, scaleRgb(HEMP, 0.7), 4));
  for (let i = 1; i < 12; i++) { const t = i / 12; wood.push(rod([lx - 0.22 + (0.35 - lx) * t, 4.6 * t, lz + (0.45 - lz) * t], [lx + 0.22 + (0.35 - lx) * t, 4.6 * t, lz + (0.45 - lz) * t], 0.025, scaleRgb(HEMP, 0.65), 4)); }
  // the three ropes and their nooses, each swinging about where it is tied
  const out: Piece[] = [];
  for (let i = 0; i < 3; i++) {
    const x = reach * (0.38 + i * 0.22);
    const top = fork + 0.5 - (i === 2 ? 0.2 : 0) - r0 * 0.3;
    const len = 2.2 + 0.5 * R(30 + i);
    const loop = tint(new THREE.TorusGeometry(0.2, 0.03, 5, 12), HEMP).translate(x, top - len - 0.2, 0);
    const parts = [rod([x, top - len, 0], [x, top + r0 * 0.25, 0], 0.025, HEMP, 4), loop, drum(0.05, 0.05, 0.22, 6, top - len - 0.02, scaleRgb(HEMP, 0.85)).translate(x, 0, 0), tint(new THREE.TorusGeometry(r0 * 0.36, 0.035, 4, 10).rotateY(Math.PI / 2).translate(x, top + r0 * 0.25, 0), HEMP)];
    out.push({ mat: 'wood', geo: live(parts, { pivot: [x, top, 0], axis: [R(40 + i) - 0.5, 0, 1], swing: 0.07, rate: 0.5 + 0.12 * i, phase: i * 2.2 }) });
  }
  return [{ mat: 'bark', geo: merged(tree) }, ...gather({ wood }), ...out];
}

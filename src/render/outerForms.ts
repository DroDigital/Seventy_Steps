/**
 * What is built, or has come to be, in the places past the Gate (2027-01-02; data/works.ts, data/propLooks.ts; docs/FLORA_OUTER.md). Beyond it: the six-sided pedestals of the Ancient Shapes, with one of them
 * sitting on some, cloaked and cowled; standing stones pierced near the top; and arches that lead nowhere, of wedges, some of them gone. In the Gate of Spheres: globes of black glass sunk in the ground to
 * their middles, heaps of them like spawn, and tallies, each globe standing on one a little smaller. Every form keeps to its prop's own size, which its collider has.
 */

import * as THREE from 'three';
import type { Rng } from '../core/rng';
import { ARCH_HALF, type WorkForm } from '../data/works';
import type { Prop } from '../world/props';
import { box, tileUv, tint } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { join, scatter, shadeBelow } from './propKit';
import type { Piece } from './propShapes';

const PALE: Rgb = [0.72, 0.72, 0.74];

/** Its faces flat, each with its own light. */
const facet = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
  const out = g.index ? g.toNonIndexed() : g;
  out.computeVertexNormals();
  return out;
};

/** A six-sided course from `y` up. */
const hexagon = (r0: number, r1: number, y: number, h: number, c: Rgb, rows = 1): THREE.BufferGeometry =>
  facet(tint(tileUv(new THREE.CylinderGeometry(r1, r0, h, 6, rows).translate(0, y + h / 2, 0), r0 * 6, h), c));

/** One of the Shapes, seated, `h` from what it sits on to the peak of its cowl: a cloak in deep folds over knees and shoulders, and where the face would be, nothing. */
function shape(r: number, h: number, rng: Rng, c: Rgb): THREE.BufferGeometry {
  const rows = [[0, 1, 1.12, 0.16], [0.16, 0.99, 1.12, 0.2], [0.32, 0.86, 1.02, 0.17], [0.4, 0.68, 0.68, 0.02], [0.52, 0.68, 0.55, -0.05], [0.64, 0.7, 0.52, -0.06], [0.71, 0.56, 0.47, 0], [0.77, 0.42, 0.45, 0.07], [0.85, 0.39, 0.45, 0.1], [0.93, 0.27, 0.35, 0.09], [1, 0.05, 0.08, 0.02]] as const;
  const seg = 22;
  const g = new THREE.CylinderGeometry(1, 1, 1, seg, rows.length - 1, true);
  const [pos, uv] = [g.getAttribute('position'), g.getAttribute('uv')];
  const col = new Float32Array(pos.count * 3);
  const own = rng() * 6;
  for (let i = 0; i < pos.count; i++) {
    const k = Math.round((0.5 + pos.getY(i)) * (rows.length - 1));
    const a = uv.getX(i) * Math.PI * 2; // (its seam behind: 0 is +z in three's cylinder, turned about below)
    const [t, rx, rz, oz] = rows[k]!;
    const front = Math.cos(a - Math.PI); // 1 before, -1 behind
    const aside = Math.abs(Math.atan2(Math.sin(a - Math.PI), front));
    const fold = Math.cos(a * 11 + own + t * 2.2) * 0.6 + Math.cos(a * 7 - own) * 0.4;
    const deep = t < 0.7 ? 0.075 * (1 - t) : 0;
    const open = t > 0.73 && t < 0.95 && aside < 0.62 ? 1 - (aside / 0.62) ** 3 : 0;
    const q = (1 + fold * deep) * (1 - 0.62 * open);
    pos.setXYZ(i, Math.sin(a - Math.PI) * rx * q * r, t * h, (front * rz * q + oz) * r);
    const lit = (0.86 + 0.34 * t) * (1 + fold * (t < 0.7 ? 0.24 : 0.05)) * (1 - 0.94 * open) * (t < 0.05 ? 0.7 : 1);
    col.set(scaleRgb(c, lit), i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return tileUv(g, r * 5, h);
}

/** A pedestal of the Ancient Shapes: on two steps, girt twice, under a cornice; broken through, one in three of those that bear nobody. */
function pedestal(p: Prop, rng: Rng, c: Rgb, seated: boolean): Piece[] {
  const [r, h] = [p.w, p.h];
  const broken = !seated && rng() < 0.36;
  const tone = scaleRgb(mixRgb(c, PALE, 0.34), 1.1 + 0.14 * rng());
  const top = broken ? h * (0.5 + 0.3 * rng()) : h;
  const parts = [hexagon(r * 1.5, r * 1.44, 0, 0.3, scaleRgb(tone, 0.8)), hexagon(r * 1.24, r * 1.2, 0.3, 0.28, scaleRgb(tone, 0.9))];
  const shaft = hexagon(r * 0.98, r * 0.86, 0.58, top - 0.58 - (broken ? 0 : 0.56), tone, 4);
  if (broken) {
    const pos = shaft.getAttribute('position');
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > top - 0.02) pos.setY(i, top - scatter(pos.getX(i), 0, pos.getZ(i), p.seed % 97) * Math.min(1.3, h * 0.24));
    shaft.computeVertexNormals();
  }
  parts.push(shaft);
  for (const at of [0.3, 0.72]) if (h * at < top - 0.8) parts.push(hexagon(r * 1.02, r * 1.02, h * at, 0.14, scaleRgb(tone, 1.16)), hexagon(r * 0.985, r * 0.985, h * at + 0.14, 0.1, scaleRgb(tone, 0.42)));
  if (broken) { // its cornice lies by it
    const a = rng() * Math.PI * 2;
    parts.push(hexagon(r * 1.06, r * 1.06, 0, 0.34, scaleRgb(tone, 1.04)).rotateX(0.5).rotateY(a).translate(Math.sin(a) * r * 2.1, r * 0.32, Math.cos(a) * r * 2.1));
  } else {
    parts.push(hexagon(r * 0.88, r * 1.14, top - 0.56, 0.3, scaleRgb(tone, 0.72)), hexagon(r * 1.16, r * 1.13, top - 0.26, 0.26, scaleRgb(tone, 1.3)));
    if (seated) {
      const tall = r * 2.5;
      parts.push(shape(r * 0.86, tall, rng, scaleRgb(mixRgb(c, PALE, 0.72), 1.3)).translate(0, top, 0));
      if (rng() < 0.55) parts.push(tint(new THREE.CylinderGeometry(0.045, 0.055, tall * 1.02, 6).translate(r * 0.72, top + tall * 0.5, r * 0.74), scaleRgb(tone, 1.2)), tint(new THREE.SphereGeometry(0.17, 10, 7).translate(r * 0.72, top + tall * 1.06, r * 0.74), scaleRgb(PALE, 1)));
    }
  }
  return [{ mat: 'stone', geo: join(parts) }];
}

/** A standing stone cut aslant at the top, its edges worn; most of them pierced, so that the sky is seen in it. */
function stele(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const [w, h] = [p.w, p.h];
  const s = rng() < 0.5 ? -1 : 1;
  const [a, b] = [0.78 + 0.1 * rng(), 0.7 + 0.12 * rng()];
  const line = [[-w, 0], [w, 0], [w * 0.98, h * 0.34], [w * b, h * (s > 0 ? 1 : 0.84)], [w * (b - 0.16) * s * 0 + w * 0.1 * s, h * 0.965], [-w * a, h * (s > 0 ? 0.84 : 1)], [-w * 0.97, h * 0.36]] as const;
  const form = new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x, y)));
  if (rng() < 0.62) form.holes.push(new THREE.Path().absellipse(w * 0.02 * s, h * 0.74, w * 0.42, w * 0.42, 0, Math.PI * 2, true));
  const bevel = Math.min(0.07, p.d * 0.3);
  const g = new THREE.ExtrudeGeometry(form, { depth: (p.d - bevel) * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 9 }).translate(0, 0, -(p.d - bevel));
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) { // (tapered in its depth, and nothing of it quite a plane)
    const y = pos.getY(i);
    pos.setX(i, pos.getX(i) + (scatter(pos.getX(i), y, 0, 3) - 0.5) * 0.05 * w);
    pos.setZ(i, pos.getZ(i) * (1 - 0.3 * (y / h)));
  }
  g.computeVertexNormals();
  const tone = scaleRgb(mixRgb(c, PALE, 0.28), 1.02 + 0.16 * rng());
  const geo = shadeBelow(tint(tileUv(g, 1, 1), tone), 0.5);
  return [{ mat: 'stone', geo: geo.rotateZ((rng() - 0.5) * 0.11) }];
}

/** A wedge of an arch in the plane of x and y: from `a0` to `a1` (radians from +x), `r0` to `r1` out, `d` to each side of it. */
function wedge(a0: number, a1: number, r0: number, r1: number, d: number, c: Rgb): THREE.BufferGeometry {
  const g = box(1, 1, 1, 0, 0, 0, c);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const a = x > 0 ? a0 : a1;
    const r = y > 0 ? r1 : r0;
    pos.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, z * 2 * d);
  }
  return facet(tileUv(g, r1 * (a1 - a0), r1 - r0));
}

/** The whole of a great arch, from its left pier at the prop's own foot: piers in courses, and thirteen wedges over them, of which some may have gone. */
function arch(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const half = ARCH_HALF * p.h;
  const springs = p.h - half - p.w;
  const tone = scaleRgb(mixRgb(c, PALE, 0.36), 1.12);
  const parts: THREE.BufferGeometry[] = [];
  for (const x of [0, half * 2]) {
    parts.push(box(p.w * 2.7, 0.5, p.d * 2.9, x, 0.25, 0, scaleRgb(tone, 0.74)));
    const courses = Math.max(4, Math.round(springs / 0.95));
    const each = (springs - 0.5) / courses;
    for (let k = 0; k < courses; k++) {
      const q = 0.98 + 0.05 * rng();
      parts.push(tileUv(box(p.w * 2 * q, each - 0.05, p.d * 2 * q, x, 0.5 + each * (k + 0.5), 0, scaleRgb(tone, 0.86 + 0.2 * rng())), p.w * 2, each), box(p.w * 1.88, 0.05, p.d * 1.88, x, 0.5 + each * (k + 1) - 0.025, 0, scaleRgb(tone, 0.34)));
    }
    parts.push(box(p.w * 2.4, 0.36, p.d * 2.5, x, springs + 0.1, 0, scaleRgb(tone, 1.2))); // what the wedges spring from
  }
  const many = 13;
  const lost = rng() < 0.42 ? [7 + Math.floor(rng() * 3), 2 + Math.floor(rng() * 2)] : [99, 0];
  for (let k = 0; k < many; k++) {
    if (k >= lost[0]! && k < lost[0]! + lost[1]!) continue;
    const key = k === 6;
    const q = key ? 1.1 : 0.97 + 0.05 * rng();
    parts.push(wedge(((k + 0.035) / many) * Math.PI, ((k + 0.965) / many) * Math.PI, half - p.w * q, half + p.w * (key ? 1.34 : q), p.d * (key ? 1.24 : q), scaleRgb(tone, key ? 1.3 : 0.9 + 0.24 * rng())).translate(half, springs + 0.28, 0));
  }
  return [{ mat: 'stone', geo: join(parts) }];
}

/** Wedges that have come down, one half in the ground, one on another. */
function fallen(p: Prop, rng: Rng, c: Rgb): Piece[] {
  const tone = scaleRgb(mixRgb(c, PALE, 0.36), 1.1);
  const parts = [0, 1, 2].map((k) => {
    const s = p.w * (k ? 0.52 + 0.2 * rng() : 0.8);
    const a = (k / 3) * Math.PI * 2 + rng();
    return wedge(-0.18, 0.18, s * 2.2, s * 3.4, s * 0.6, scaleRgb(tone, 0.84 + 0.3 * rng())).translate(-s * 2.8, 0, 0).rotateZ((rng() - 0.5) * 0.9).rotateY(a).translate(k ? Math.sin(a) * p.w * 0.72 : 0, s * 0.34, k ? Math.cos(a) * p.w * 0.72 : 0);
  });
  const geo = join(parts);
  geo.computeBoundingBox();
  return [{ mat: 'stone', geo: geo.scale(1, Math.min(1, p.h / geo.boundingBox!.max.y), 1) }];
}

/** The black glass. What its tint holds, by the share of its red: of the green, the globe's place in the count (0..1), and of the blue, what the film on it goes by (shaders/surfaces.ts SURF_FILM). */
const black = (rng: Rng, place: number): Rgb => [0.07, 0.07 * (0.8 + 0.6 * Math.min(1, Math.max(0, place))), 0.07 * (0.7 + 0.7 * rng())];
/** Its place by its size, where they lie in a spiral: from a fist's to a house's. */
const bySize = (r: number): number => Math.log(r / 0.24) / 2.9;

const ball = (r: number, x: number, y: number, z: number, c: Rgb): THREE.BufferGeometry => {
  const seg = Math.round(Math.min(40, 13 + r * 9));
  return tint(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.62)).translate(x, y, z), c);
};

/** One globe, sunk as far as its height says. */
const glass = (p: Prop, rng: Rng): Piece[] => [{ mat: 'film', geo: ball(p.w, 0, p.h - p.w, 0, black(rng, bySize(p.w))) }];

/** A heap of them, the small about the great, as spawn lies in the lee of a stone. */
function spawn(p: Prop, rng: Rng): Piece[] {
  const great = Math.min(p.w * 0.74, p.h * 0.62);
  const parts = [ball(great, 0, p.h - great, 0, black(rng, 1))];
  const many = 5 + Math.floor(rng() * 5);
  let a = rng() * Math.PI * 2;
  for (let k = 0; k < many; k++) {
    const r = great * (0.62 - 0.42 * (k / many)) * (0.9 + 0.2 * rng());
    const up = r * (0.35 + 0.4 * rng());
    const out = Math.sqrt(Math.max(0.04, (great + r) ** 2 - (p.h - great - up) ** 2)) * 0.96;
    parts.push(ball(r, Math.sin(a) * out, up, Math.cos(a) * out, black(rng, k / many)));
    a += 2 * Math.asin(Math.min(0.9, (r * 1.9) / (2 * out)));
  }
  return [{ mat: 'film', geo: join(parts) }];
}

/** Globes one on another, each larger than the one it stands on. */
function tally(p: Prop, rng: Rng): Piece[] {
  const many = Math.max(3, Math.round(p.h / 1.15));
  const grows = 1.17 + 0.08 * rng();
  let whole = 0;
  for (let k = 0; k < many; k++) whole += grows ** k;
  const r0 = p.h / (whole * 2 * 0.95);
  const parts: THREE.BufferGeometry[] = [];
  let [y, x, z] = [-r0 * 0.25, 0, 0];
  const a = rng() * Math.PI * 2;
  for (let k = 0; k < many; k++) {
    const r = Math.min(r0 * grows ** k, p.w * 2.1);
    y += r * 0.95;
    parts.push(ball(r, x, y, z, black(rng, k / (many - 1))));
    y += r * 0.95;
    const off = r * 0.16;
    [x, z] = [x + Math.sin(a + k * 1.9) * off, z + Math.cos(a + k * 1.9) * off];
  }
  return [{ mat: 'film', geo: join(parts) }];
}

/** A prop in one of these forms. */
export function outerPieces(form: WorkForm, p: Prop, rng: Rng, c: Rgb): Piece[] {
  switch (form) {
    case 'pedestal': return pedestal(p, rng, c, false);
    case 'seated': return pedestal(p, rng, c, true);
    case 'stele': return stele(p, rng, c);
    case 'arch': return arch(p, rng, c);
    case 'archfoot': return [{ mat: 'stone', geo: box(p.w * 2.5, 0.3, p.d * 2.7, 0, 0.15, 0, scaleRgb(c, 0.7)) }]; // (the other pier draws it)
    case 'fallen': return fallen(p, rng, c);
    case 'glass': return glass(p, rng);
    case 'spawn': return spawn(p, rng);
    case 'tally': return tally(p, rng);
  }
}

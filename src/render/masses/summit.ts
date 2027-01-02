/**
 * What the Cloud Summit's masses are built of (2027-01-02; world/massForms.ts; docs/FLORA_OUTER.md): the peak of the tale, where "the moon is dark, and the gods dance in the night", and a man cried that he was
 * falling into the sky. A needle of naked rock in its beds, all of them tilted alike, snow on every ledge; its top come loose and going up, each piece smaller and further from the last; a cairn that does the same in
 * little; ice that grew upward; the ribs and the keel of a ship of cloud. Each in its own frame, its foot at the origin. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { fuse, rnd, stoneLump, type V3 } from '../lore/kitPlacesC';
import type { ShapeFn } from '../lore/types';
import { moving } from '../motion';
import { mixRgb, scaleRgb, type Rgb } from '../palette';

const ROCK: Rgb = [0.34, 0.315, 0.3];
const PALE_BED: Rgb = [0.47, 0.43, 0.38];
const SNOW: Rgb = [0.9, 0.9, 0.88];
const [ICE_FOOT, ICE]: readonly [Rgb, Rgb] = [[0.5, 0.56, 0.6], [0.92, 0.95, 1]];
const [KEEL, RIB]: readonly [Rgb, Rgb] = [[0.38, 0.33, 0.27], [0.66, 0.6, 0.5]];

/** All the beds of the mountain dip one way, by so much. */
const DIP = { x: 0.2, z: 0.13 } as const;

/** Flat faces with a colour for each, from its middle and the way it looks. */
export function faced(points: readonly V3[], faces: readonly (readonly [number, number, number])[], colour: (mid: V3, up: number, k: number) => Rgb): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const [e, f, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  faces.forEach((face, k) => {
    const [a, b, c] = [points[face[0]]!, points[face[1]]!, points[face[2]]!];
    e.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    f.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    n.crossVectors(e, f);
    if (n.lengthSq() < 1e-9) return;
    n.normalize();
    const tone = colour([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], n.y, k);
    const across = new THREE.Vector3(n.z, 0, -n.x);
    if (across.lengthSq() < 0.05) across.set(1, 0, 0);
    across.normalize();
    const down = new THREE.Vector3().crossVectors(n, across);
    for (const p of [a, b, c]) {
      pos.push(...p);
      uv.push((p[0] * across.x + p[2] * across.z) / 2, (p[0] * down.x + p[1] * down.y + p[2] * down.z) / 2);
      col.push(...tone);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * A needle, as frost leaves one: pillars of rock two or three sides broad that stand against each other, sheer in their beds, and each broken off at heights of its own, so that no side of it is as another and none has a skirt. `v` 0 whole,
 * 1 its top gone and the break ragged, 2 a low shoulder of it.
 */
function crag(p: Prop): THREE.BufferGeometry {
  const r = (k: number): number => rnd(p.seed, k);
  const sides = 9;
  const [v, h] = [p.set?.v ?? 0, p.h];
  const beds = Math.max(3, Math.round(h / (0.85 + 0.45 * r(1))));
  const way = r(2) * 6.28;
  const lean: V3 = [Math.sin(way) * 0.3 * p.w, 0, Math.cos(way) * 0.3 * p.w];
  const tip = v === 1 ? 0.5 : v === 2 ? 0.34 : 0.13;
  // Where each side's pillar is broken off, once and again, and what is left of its breadth after either.
  const pillars = Array.from({ length: sides }, (_, k) => {
    const own = Math.floor((k + r(3) * 2) / 2) % 5;
    return { out: 0.76 + 0.36 * r(10 + own) + 0.08 * r(20 + k), low: 0.16 + 0.42 * r(30 + own), high: 0.56 + 0.4 * r(40 + own), first: 0.6 + 0.24 * r(50 + own), last: 0.3 + 0.24 * r(60 + own) };
  });
  const points: V3[] = [];
  const rings: number[] = [];
  const ring = (t: number, above: number, salt: number, rag = 0): void => {
    rings.push(points.length);
    for (let k = 0; k < sides; k++) {
      const q = pillars[k]!;
      const a = ((k + 0.5 * (r(70 + k) - 0.5)) / sides) * Math.PI * 2;
      const at = t + above * 0.01;
      const whole = v === 2 ? 1 - 0.5 * at : 1 - 0.3 * at;
      const left = (at < q.low ? 1 : at < q.high ? q.first : q.last) * whole;
      const end = at > 0.9 && v !== 1 ? tip + (left - tip) * Math.max(0, (1 - at) / 0.1) : Math.max(left, v === 1 ? tip : 0);
      const out = p.w * q.out * end * (0.95 + 0.1 * r(salt * 31 + k));
      const [x, z] = [Math.sin(a) * out + lean[0] * t * t, Math.cos(a) * out + lean[2] * t * t];
      points.push([x, t * h - 0.5 * (1 - t) + (x * DIP.x + z * DIP.z) * (1 - 0.4 * t) + rag * r(salt * 17 + k) * h, z]);
    }
  };
  let t = 0;
  for (let b = 0; b < beds; b++) {
    const top = b === beds - 1 ? 1 : Math.min(0.97, (b + 0.7 + 0.6 * r(90 + b)) / beds);
    ring(t, 1, 2 * b + 3);
    ring(top, -1, 2 * b + 4, v === 1 && b === beds - 1 ? 0.14 : 0);
    t = top;
  }
  const faces: [number, number, number][] = [];
  for (let q = 0; q + 1 < rings.length; q++) for (let k = 0; k < sides; k++) {
    const [a, b] = [rings[q]! + k, rings[q]! + ((k + 1) % sides)];
    const [c, d] = [rings[q + 1]! + k, rings[q + 1]! + ((k + 1) % sides)];
    if ((q + k) % 2) faces.push([a, b, d], [a, d, c]);
    else faces.push([a, b, c], [b, d, c]);
  }
  const crown = rings[rings.length - 1]!;
  const mid = points.length;
  const top = points.slice(crown).reduce((s, q) => [s[0] + q[0] / sides, s[1] + q[1] / sides, s[2] + q[2] / sides] as V3, [0, 0, 0] as V3);
  points.push([top[0], top[1] - (v === 1 ? 0.05 * h : 0), top[2]]);
  for (let k = 0; k < sides; k++) faces.push([crown + k, crown + ((k + 1) % sides), mid]);
  return faced(points, faces, ([x, y, z], up, k) => {
    const bed = Math.floor(((y - x * DIP.x - z * DIP.z) / h) * beds + 0.3);
    const own = scaleRgb(mixRgb(ROCK, PALE_BED, 0.75 * rnd(p.seed + 5, bed + 9) ** 1.6), (0.84 + 0.3 * rnd(p.seed, 200 + k)) * (0.7 + 0.3 * Math.min(1, Math.max(0, y / 2.2))));
    return up > 0.5 ? mixRgb(own, SNOW, Math.min(1, (up - 0.5) * 3.2)) : own;
  });
}

/** What was the top of one: blocks that go up over it, each smaller and further from the last, and the gravel between them. */
const adrift = (p: Prop): THREE.BufferGeometry => {
  const r = (k: number): number => rnd(p.seed, k);
  const parts: THREE.BufferGeometry[] = [];
  const n = 9 + Math.floor(r(1) * 4);
  const turn = r(2) * 6.28;
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1);
    const size = p.w * (1.02 * (1 - t) ** 1.25 + 0.1) * (0.8 + 0.4 * r(20 + k));
    const y = p.h * (0.05 + 0.95 * t ** 1.35);
    const away = p.w * (0.12 + 0.75 * t) * (k ? 1 : 0.3);
    const a = turn + k * 2.3;
    const at: V3 = [Math.sin(a) * away, y, Math.cos(a) * away];
    const tone = scaleRgb(mixRgb(ROCK, PALE_BED, r(40 + k) * 0.6), 0.9 + 0.25 * r(60 + k));
    const lump = stoneLump(size, 0, 0, 0, tone, p.seed + k * 7, 0.3, [1, 0.62 + 0.5 * r(80 + k), 0.8 + 0.3 * r(100 + k)], size > 0.5 ? 1 : 0).rotateZ((r(120 + k) - 0.5) * 1.2 * t + 0.1).rotateX((r(140 + k) - 0.5) * 1.2 * t);
    const flat = lump.index ? lump.toNonIndexed() : lump;
    flat.computeVertexNormals();
    whitened(flat);
    parts.push(moving(flat.translate(...at), { pivot: at, axis: [0.3, 1, 0.2], spin: 0, swing: 0.05 + 0.3 * t, rate: 0.16 + 0.1 * r(160 + k), phase: r(180 + k) * 6, bob: 0.1 + 0.5 * t, bobRate: 0.3 + 0.16 * r(200 + k) }));
  }
  for (let k = 0; k < 22; k++) {
    const t = r(300 + k) ** 0.8;
    const [a, away] = [r(330 + k) * 6.28, p.w * (0.3 + 0.9 * r(360 + k)) * (0.5 + 0.7 * t)];
    const at: V3 = [Math.sin(a) * away, p.h * (0.02 + 1.05 * t), Math.cos(a) * away];
    const size = p.w * (0.05 + 0.08 * r(390 + k));
    const bit = stoneLump(size, 0, 0, 0, scaleRgb(PALE_BED, 0.8 + 0.5 * r(420 + k)), p.seed + k, 0.3, [1, 0.7, 1.2], 0);
    parts.push(moving((bit.index ? bit.toNonIndexed() : bit).translate(...at), { pivot: at, spin: 0, swing: 0.5, rate: 0.3, phase: r(450 + k) * 6, bob: 0.25 + 0.4 * t, bobRate: 0.35 + 0.2 * r(480 + k) }));
  }
  return fuse(parts);
};
/** Snow on what of a stone looks up. */
function whitened(g: THREE.BufferGeometry): void {
  const [n, c] = [g.getAttribute('normal'), g.getAttribute('color')];
  for (let i = 0; i < n.count; i++) {
    const k = Math.min(1, Math.max(0, (n.getY(i) - 0.45) * 2.6));
    if (k > 0) c.setXYZ(i, c.getX(i) + (SNOW[0] - c.getX(i)) * k, c.getY(i) + (SNOW[1] - c.getY(i)) * k, c.getZ(i) + (SNOW[2] - c.getZ(i)) * k);
  }
}

/** Flat stones one on another, and the last of them over it, going the same way as the mountain's. */
const cairn: ShapeFn = (p) => {
  const r = (k: number): number => rnd(p.seed, k);
  const [still, going]: [THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], []];
  const n = 8;
  let y = 0;
  for (let k = 0; k < n; k++) {
    const t = k / n;
    const size = p.w * (1 - 0.68 * t) * (0.9 + 0.2 * r(k));
    const thick = (p.h / n) * 0.62;
    const loose = k > 4;
    if (loose) y += p.h * (0.05 + 0.055 * (k - 4));
    const g = stoneLump(size, 0, 0, 0, scaleRgb(mixRgb(ROCK, PALE_BED, r(30 + k)), 0.9 + 0.3 * r(50 + k)), p.seed + k * 3, 0.16, [1, (thick / size) * 1.15, 0.84 + 0.2 * r(70 + k)], 1).rotateY(r(90 + k) * 6);
    const flat = g.index ? g.toNonIndexed() : g;
    flat.computeVertexNormals();
    whitened(flat);
    const at: V3 = [(r(110 + k) - 0.5) * size * 0.3, y + thick * 0.9, (r(130 + k) - 0.5) * size * 0.3];
    flat.translate(...at);
    if (loose) going.push(moving(flat, { pivot: at, spin: 0, swing: 0.25, rate: 0.25, phase: k, bob: 0.03 + 0.03 * (k - 4), bobRate: 0.5 }));
    else still.push(flat);
    y += thick * 1.62;
  }
  return [{ mat: 'rock', geo: fuse(still) }, { mat: 'rock', geo: fuse(going) }];
};

/** A hewn block from `low` to `high`, in courses that do not quite meet, its tread worn hollow, snow on it. */
function hewn(w: number, d: number, low: number, high: number, seed: number): THREE.BufferGeometry {
  const r = (k: number): number => rnd(seed, k);
  const points: V3[] = [];
  const faces: [number, number, number][] = [];
  const courses = Math.max(1, Math.round((high - low) / 0.95));
  const around = [[-1, -1], [-0.3, -1], [0.35, -1], [1, -1], [1, 1], [0.35, 1], [-0.3, 1], [-1, 1]] as const;
  for (let c = 0; c < courses; c++) for (const end of [0, 1]) {
    const y = low + ((high - low) * (c + end)) / courses;
    const out = (c + end === courses ? 0.96 : 1) + 0.03 * (r(c) - 0.5);
    around.forEach(([x, z], k) => points.push([x * w * out + 0.07 * (r(c * 9 + k + 20) - 0.5) * w, y - (c + end === courses && Math.abs(x) < 0.5 ? 0.09 : 0) + 0.05 * r(c * 7 + k + 60), z * d * out + 0.08 * (r(c * 5 + k + 90) - 0.5) * d]));
  }
  const rows = courses * 2;
  for (let q = 0; q + 1 < rows; q++) for (let k = 0; k < 8; k++) {
    const [a, b] = [q * 8 + k, q * 8 + ((k + 1) % 8)];
    faces.push([a, a + 8, b + 8], [a, b + 8, b]);
  }
  for (const [at, turned] of [[(rows - 1) * 8, false], [0, true]] as const) for (const [a, b, c, e] of [[0, 1, 6, 7], [1, 2, 5, 6], [2, 3, 4, 5]] as const) {
    if (turned) faces.push([at + a, at + b, at + c], [at + a, at + c, at + e]);
    else faces.push([at + a, at + c, at + b], [at + a, at + e, at + c]);
  }
  return faced(points, faces, ([, y], up, k) => {
    const own = scaleRgb(mixRgb(ROCK, PALE_BED, 0.4 + 0.5 * rnd(seed + 2, Math.floor((y - low) * 1.05))), (0.84 + 0.24 * r(200 + k)) * (0.74 + 0.26 * Math.min(1, Math.max(0, y / 2))));
    return up > 0.6 ? mixRgb(own, SNOW, 0.72) : own;
  });
}
const step: ShapeFn = (p) => [{ mat: 'rock', geo: hewn(p.w, p.d, -0.5, p.h, p.seed) }];
/** Those that go on from the last that stands, away (-z) and up, each a little more out of its place than the one before. */
const loose: ShapeFn = (p) => {
  const r = (k: number): number => rnd(p.seed, k);
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) {
    const t = k / 5;
    const at: V3 = [(r(k) - 0.5) * 1.6 * t * p.w, p.h * (0.02 + 0.13 * k + 0.35 * t * t), -p.d * (0.02 + 0.29 * k + 0.1 * t * t)];
    const block = hewn(p.w * (1 - 0.3 * t), p.d * 0.16 * (1 - 0.2 * t), -p.h * (0.07 - 0.015 * t), p.h * 0.05, p.seed + k).rotateZ((r(20 + k) - 0.5) * 0.7 * t).rotateX((r(40 + k) - 0.5) * 0.5 * t).translate(...at);
    block.computeVertexNormals();
    parts.push(moving(block, { pivot: at, axis: [0.2, 1, 0.1], spin: 0, swing: 0.02 + 0.16 * t, rate: 0.17, phase: r(60 + k) * 6, bob: 0.05 + 0.3 * t, bobRate: 0.28 + 0.1 * r(80 + k) }));
  }
  return [{ mat: 'rock', geo: fuse(parts) }];
};

/** Ice that stands up as it should hang: a fan of spikes out of one foot, each in two lengths, the upper clear. */
const ice: ShapeFn = (p) => {
  const r = (k: number): number => rnd(p.seed, k);
  const points: V3[] = [];
  const faces: [number, number, number][] = [];
  const n = 15 + Math.floor(r(1) * 6);
  for (let k = 0; k < n; k++) {
    const [a, d] = [k * 2.4 + r(2), Math.sqrt(k / n)];
    const foot: V3 = [Math.sin(a) * d * p.w * 0.8, -0.3, Math.cos(a) * d * p.w * 0.8];
    const high = p.h * (k ? (1 - 0.62 * d) * (0.56 + 0.5 * r(10 + k)) : 1);
    const wide = (0.13 + 0.066 * high) * (0.8 + 0.4 * r(30 + k));
    const out = 0.1 + 0.4 * d;
    const at = points.length;
    for (const [t, w] of [[0, 1], [0.34, 0.74], [0.7, 0.36]] as const) for (let q = 0; q < 5; q++) {
      const b = (q / 5) * 6.283 + k;
      points.push([foot[0] + Math.sin(a) * out * high * t * 0.5 + Math.sin(b) * wide * w, foot[1] + high * t, foot[2] + Math.cos(a) * out * high * t * 0.5 + Math.cos(b) * wide * w]);
    }
    const tip = points.push([foot[0] + Math.sin(a) * out * high * 0.5, foot[1] + high * 1.02, foot[2] + Math.cos(a) * out * high * 0.5]) - 1;
    for (let q = 0; q < 5; q++) {
      const e = (q + 1) % 5;
      for (const row of [0, 5]) faces.push([at + row + q, at + row + e, at + row + 5 + e], [at + row + q, at + row + 5 + e, at + row + 5 + q]);
      faces.push([at + 10 + q, at + 10 + e, tip]);
    }
  }
  return [{ mat: 'rock', geo: faced(points, faces, ([, y], _, k) => scaleRgb(mixRgb(ICE_FOOT, ICE, Math.min(1, 0.1 + (1.25 * y) / p.h)), 0.84 + 0.26 * rnd(p.seed + 3, k))) }];
};

/** A line through points, rounded between them. */
function rounded(path: readonly V3[], n: number): V3[] {
  return Array.from({ length: n + 1 }, (_, k): V3 => {
    const f = (k / n) * (path.length - 1);
    const i = Math.min(path.length - 2, Math.floor(f));
    const u = f - i;
    const q = (j: number): V3 => path[Math.min(path.length - 1, Math.max(0, j))]!;
    const at = (c: 0 | 1 | 2): number => 0.5 * (2 * q(i)[c] + (q(i + 1)[c] - q(i - 1)[c]) * u + (2 * q(i - 1)[c] - 5 * q(i)[c] + 4 * q(i + 1)[c] - q(i + 2)[c]) * u * u + (3 * q(i)[c] - q(i - 1)[c] - 3 * q(i + 1)[c] + q(i + 2)[c]) * u * u * u);
    return [at(0), at(1), at(2)];
  });
}
/** A timber along a line that lies in a plane, `across` being the way out of it: six-sided, `half` metres along it and `deep` times that in the plane. */
function timber(line: readonly V3[], across: V3, half: (t: number) => number, deep: number, tone: (t: number) => Rgb, seed: number): THREE.BufferGeometry {
  const points: V3[] = [];
  const faces: [number, number, number][] = [];
  const a = new THREE.Vector3(...across);
  const sides = 6;
  line.forEach((at, k) => {
    const [b, c] = [line[Math.max(0, k - 1)]!, line[Math.min(line.length - 1, k + 1)]!];
    const along = new THREE.Vector3(c[0] - b[0], c[1] - b[1], c[2] - b[2]).normalize();
    const out = new THREE.Vector3().crossVectors(a, along).normalize();
    const w = half(k / (line.length - 1));
    for (let q = 0; q < sides; q++) {
      const [u, v] = [Math.cos((q / sides) * 6.2832) * w, Math.sin((q / sides) * 6.2832) * w * deep];
      points.push([at[0] + a.x * u + out.x * v, at[1] + a.y * u + out.y * v, at[2] + a.z * u + out.z * v]);
    }
    if (k === 0) return;
    for (let q = 0; q < sides; q++) {
      const [e, f] = [(k - 1) * sides + q, (k - 1) * sides + ((q + 1) % sides)];
      faces.push([e, f + sides, f], [e, e + sides, f + sides]);
    }
  });
  const last = (line.length - 1) * sides;
  for (let q = 1; q < sides - 1; q++) faces.push([last, last + q, last + q + 1]);
  return faced(points, faces, (_, up, k) => scaleRgb(tone(k / faces.length), (up > 0.6 ? 1.12 : 1) * (0.88 + 0.2 * rnd(seed, k % 24))));
}
/** A rib: out of the snow, outward, and over inward (toward its own right) to its end; `v` 1 broken off half way. */
const rib: ShapeFn = (p) => {
  const [h, w] = [p.h, p.w];
  const whole: V3[] = [[0.16 * h, -0.5, 0], [0.03 * h, 0.16 * h, 0], [0.02 * h, 0.42 * h, 0.01 * h], [-0.05 * h, 0.68 * h, 0.03 * h], [-0.22 * h, 0.9 * h, 0.04 * h], [-0.46 * h, h, 0.05 * h]];
  const broken = p.set?.v === 1;
  const end = broken ? 0.7 : 0.26;
  return [{ mat: 'wood', geo: timber(rounded(broken ? whole.slice(0, 4) : whole, 12), [0, 0, 1], (t) => 0.72 * w * (1 - (1 - end) * t), 1.9, (t) => scaleRgb(mixRgb(KEEL, RIB, Math.min(1, 0.15 + t * 2)), 0.86 + 0.26 * rnd(p.seed, 3)), p.seed) }];
};
/** Her keel along z, going down into the snow at the stern; the post of her bow, up and over and to a point; and what is left of the wales that ran along her ribs, high on her whole side, broken off where they are. */
const keel: ShapeFn = (p) => {
  const [long, h] = [p.d, p.h];
  const s = long / 7.5;
  const path: V3[] = [[0, -0.6, -long], [0, 0.5 * h, -long * 0.72], [0, 0.66 * h, 0], [0, 0.8 * h, long * 0.66], [0, 2.2 * h, long * 0.94], [0, 5 * h, long * 1.1], [0, 8 * h, long * 1.16], [0, 10.4 * h, long * 1.04], [0, 11 * h, long * 0.86], [0, 10.2 * h, long * 0.74]];
  const wood = (t: number): Rgb => mixRgb(KEEL, RIB, 0.2 + 0.75 * t);
  const parts = [timber(rounded(path, 30), [1, 0, 0], (t) => p.w * (t < 0.34 ? 1 : 1 - 1.34 * (t - 0.34)), 1.7, wood, p.seed)];
  for (const [up, from, to] of [[0.64, 0.04, 0.8], [0.42, 0.24, 0.95]] as const) {
    const wale = Array.from({ length: 15 }, (_, k): V3 => {
      const t = from + (to - from) * (k / 14);
      const swell = Math.sin(Math.PI * (0.12 + 0.8 * t)) ** 0.7;
      return [-(2.5 + 0.05) * s * swell - 0.16 * s, up * 6 * s * swell, (t * 2 - 1) * long * 0.9];
    });
    parts.push(timber(wale, [1, 0, 0], (t) => 0.09 * s * Math.min(1, 6 * t + 0.25, 6 * (1 - t) + 0.25), 2.6, (t) => wood(0.5 + 0.3 * Math.sin(t * 30)), p.seed + up * 100));
  }
  return [{ mat: 'wood', geo: fuse(parts) }];
};

export const SUMMIT_SHAPES: Readonly<Record<string, ShapeFn>> = {
  pk_crag: (p) => [{ mat: 'rock', geo: crag(p) }],
  pk_adrift: (p) => [{ mat: 'rock', geo: adrift(p) }],
  pk_step: step, pk_loose: loose, pk_cairn: cairn, pk_ice: ice, pk_rib: rib, pk_keel: keel,
};

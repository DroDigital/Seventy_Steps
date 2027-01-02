/**
 * What the strange lands are built up of (2027-01-02; docs/FLORA_OUTER.md, "They are empty"; data/plantings.ts `Company`, world/companies.ts): stone that grew into pipes, by itself, in ranks as an organ has them, in
 * bundles as high as a tower, and fallen; the seats of a round court, broken, and the ribs and the drums that stand about it, all of it burnt white on the side that looks to the middle and black behind.
 * Each keeps within its prop's solid at the height of a man. What a pipe looks out of, and what a rib leans to, is its front (+z). Render only.
 */

import * as THREE from 'three';
import { createRng, type Rng } from '../core/rng';
import type { Prop } from '../world/props';
import { box, tileUv, tint } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { join, lump, roots, scatter } from './propKit';
import type { Piece } from './propShapes';

export const OWN_STONES = ['organ', 'pipe', 'pipe_fallen', 'great_pipes', 'tier', 'rib', 'drum'] as const;
export type OwnStone = (typeof OWN_STONES)[number];
export const isOwnStone = (form: string | undefined): form is OwnStone => (OWN_STONES as readonly (string | undefined)[]).includes(form);

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// --- pipes ---

const [BONE, STRAW, SOOT, BLOOD]: Rgb[] = [[1.6, 1.5, 1.24], [1.3, 1.16, 0.86], [0.05, 0.04, 0.03], [0.5, 0.16, 0.1]];

interface Pipe {
  readonly r: number;
  readonly h: number;
  readonly sides: number;
  readonly tone: number;
  /** How far its top is cut aslant, its low side to the front. */
  readonly cut: number;
  readonly holes: number;
  readonly mouth: boolean;
  readonly joints: number;
}

/** A hollow pipe on its foot: jointed as a reed is, its lip worn pale, dark within, dried blood where it was cut; holes down its front as for fingers, and the slit it speaks by. */
function pipe(o: Pipe, rng: Rng): THREE.BufferGeometry {
  const { r, h, sides } = o;
  const rings: { out: number; up: number; c: Rgb; top?: true }[] = [];
  const old = mixRgb(STRAW, BONE, rng() * 0.7);
  const add = (out: number, up: number, k: number, c: Rgb = old, top?: true): void => void rings.push({ out: out * r, up, c: scaleRgb(c, k * o.tone), ...(top && { top }) });
  add(1, 0, 0.42);
  add(0.97, Math.min(0.7, h * 0.12), 0.72);
  for (let k = 1; k <= o.joints; k++) {
    const y = h * (k / (o.joints + 1)) * (0.94 + 0.12 * rng());
    const s = Math.min(0.1, r * 0.2);
    add(0.9, y - s, 0.72);
    add(1, y, 1.16, BONE);
    add(0.9, y + s, 0.66);
  }
  add(0.9, h - r * 0.7, 0.92);
  add(0.99, h - r * 0.22, 1.1, BONE, true);
  add(0.98, h, 1.28, BONE, true);
  add(0.72, h, 0.9, BLOOD, true);
  add(0.66, h - r * 1.5, 1, SOOT, true);
  add(0, h - r * 1.6, 1, SOOT, true);
  const geo = new THREE.LatheGeometry(rings.map((q) => new THREE.Vector2(Math.max(1e-4, q.out), q.up)), sides).rotateY(Math.PI / sides);
  const pos = geo.getAttribute('position');
  const colour = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const q = rings[i % rings.length]!;
    colour.set(q.c, i * 3);
    if (q.top) pos.setY(i, pos.getY(i) - (pos.getZ(i) + r * 0.3) * o.cut);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  tileUv(geo, Math.PI * 2 * r, h);
  geo.computeVertexNormals();
  const parts: THREE.BufferGeometry[] = [geo];
  const face = r * Math.cos(Math.PI / sides); // (how far out the flat of its front is)
  const [low, high] = [Math.max(0.9, h * 0.2), h - r * (1.4 + o.cut)];
  const from = o.mouth ? low + r * 1.5 : low;
  const size = Math.min(r * 0.24, 0.3);
  const many = Math.min(o.holes, Math.floor((high - from) / (size * 4.2)));
  for (let k = 0; k < many; k++) {
    const y = from + ((high - from) * (k + 0.5 + (rng() - 0.5) * 0.2)) / many;
    parts.push(tint(new THREE.CylinderGeometry(size * 1.5, size * 1.7, 0.1, 8).rotateX(Math.PI / 2).translate(0, y, face * 0.95), scaleRgb(BONE, 0.95 * o.tone)));
    parts.push(tint(new THREE.CircleGeometry(size, 8).translate(0, y, face * 0.95 + 0.08), SOOT));
  }
  if (o.mouth) { // a slit, and the two lips of it
    parts.push(box(r * 0.72, r * 0.5, 0.1, 0, low, face * 0.93, SOOT));
    parts.push(box(r * 0.86, 0.12, r * 0.34, 0, 0, 0, scaleRgb(BONE, 1.05 * o.tone)).rotateX(0.5).translate(0, low - r * 0.3, face));
    parts.push(box(r * 0.8, r * 0.5, 0.1, 0, 0, 0, scaleRgb(BONE, 0.9 * o.tone)).rotateX(-0.28).translate(0, low + r * 0.5, face * 0.98));
  }
  return join(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}

const cinder = (p: Prop, r: number, h: number, rng: Rng, c: Rgb): THREE.BufferGeometry => lump(r, h, rng, scaleRgb(mixRgb(c, SOOT, 0.55), 0.8), scaleRgb(STRAW, 0.6), 0.2, { rough: 0.5, seg: 9, rows: 6 }).rotateY(p.seed % 6);

function onePipe(p: Prop, rng: Rng, c: Rgb): THREE.BufferGeometry {
  const r = p.w * 0.86;
  const geo = pipe({ r, h: p.h * (rng() < 0.22 ? 0.62 : 1), sides: 9, tone: 0.78 + 0.3 * rng(), cut: 0.45 + 0.8 * rng(), holes: p.h > 3 ? 3 + Math.floor(rng() * 3) : 2, mouth: rng() < 0.6, joints: Math.max(1, Math.round(p.h / 1.9)) }, rng);
  const lean = (rng() - 0.5) * 0.1;
  return join([geo.rotateZ(lean), cinder(p, p.w * 1.05, p.w * 0.5, rng, c).toNonIndexed()]);
}

/** Pipes shoulder to shoulder, by their length: in a sweep, or highest in the middle, or at both ends; a second rank behind, longer and slimmer. */
function organ(p: Prop, rng: Rng, c: Rgb): THREE.BufferGeometry {
  const r = Math.min(0.62, Math.max(0.34, p.d * 0.36));
  const sweep = Math.floor(rng() * 3);
  const flip = rng() < 0.5 ? -1 : 1;
  const parts: THREE.BufferGeometry[] = [];
  const length = (t: number): number => (sweep === 0 ? 0.34 + 0.66 * (0.5 + 0.5 * flip * t) ** 1.3 : sweep === 1 ? 1 - 0.62 * Math.abs(t) ** 1.25 : 0.42 + 0.58 * Math.abs(t) ** 1.5);
  for (const [rank, out, k, thin] of [[0, 0.5, 0.8, 1], [1, -0.42, 1, 0.84]] as const) {
    const own = r * thin;
    const n = Math.max(3, Math.round((p.w * 2) / (own * 2.06)));
    for (let i = 0; i < n; i++) {
      const t = n < 2 ? 0 : (i / (n - 1)) * 2 - 1;
      const gone = rng();
      const h = p.h * k * length(t) * (0.96 + 0.08 * rng()) * (gone < 0.07 ? 0.5 : 1);
      if (gone > 0.96) continue;
      const g = pipe({ r: own * (0.92 + 0.1 * rng()), h: Math.max(1.2, h), sides: rank ? 7 : 8, tone: (rank ? 0.74 : 0.98) + 0.24 * rng(), cut: rank ? 0.3 : 0.55 + 0.25 * rng(), holes: rank ? 0 : 1 + Math.floor(h / 2.6), mouth: !rank, joints: Math.max(1, Math.round(h / 2.3)) }, rng);
      const aslant = rng() < 0.08 ? (rng() - 0.5) * 0.22 : (rng() - 0.5) * 0.02;
      parts.push(g.rotateZ(aslant).translate(t * (p.w - own), 0, p.d * out + (rng() - 0.5) * 0.08));
    }
  }
  for (let k = 0; k < 4; k++) parts.push(cinder(p, p.d * (0.6 + 0.35 * rng()), 0.5 + 0.7 * rng(), rng, c).toNonIndexed().translate(((k + 0.5) / 4 - 0.5) * p.w * 1.8, 0, p.d * (k % 2 ? 0.35 : -0.3)));
  return join(parts);
}

/** As high as a tower: the same, rolled up, each pipe longer than the last. */
function greatPipes(p: Prop, rng: Rng, c: Rgb): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const from = Math.floor(rng() * 7);
  for (let k = 0; k < 8; k++) {
    const middle = k === 7;
    const r = p.w * (middle ? 0.36 : 0.33);
    const h = middle ? p.h : p.h * (0.36 + 0.56 * (((k + from) % 7) / 6) ** 1.15);
    const a = (k / 7) * Math.PI * 2;
    const g = pipe({ r, h, sides: 10, tone: 0.72 + 0.26 * rng(), cut: 0.6 + 0.3 * rng(), holes: 3 + Math.floor(h / 7), mouth: !middle, joints: Math.round(h / 5) + 1 }, rng);
    parts.push(middle ? g : g.translate(0, 0, p.w * 0.64).rotateY(a));
  }
  for (let k = 0; k < 6; k++) parts.push(cinder(p, p.w * 0.36, 1 + 1.3 * rng(), rng, c).toNonIndexed().translate(Math.sin(k * 1.05) * p.w * 0.66, 0, Math.cos(k * 1.05) * p.w * 0.66));
  return join(parts);
}

/** One that has fallen, in two: one may look in at the end of it. */
function fallenPipe(p: Prop, rng: Rng, c: Rgb): THREE.BufferGeometry {
  const r = p.d * 0.94;
  const at = 0.5 + 0.16 * rng();
  const long = p.w * 2;
  const lying = (h: number, x: number, turn: number): THREE.BufferGeometry => {
    const g = pipe({ r, h, sides: 9, tone: 0.7 + 0.25 * rng(), cut: 0.25 + 0.3 * rng(), holes: Math.round(h * 0.8), mouth: false, joints: Math.max(1, Math.round(h / 1.6)) }, rng);
    return g.rotateY(0.5 + rng() * 0.7).rotateZ(-Math.PI / 2).rotateY(turn).translate(x, r * 0.84, 0);
  };
  return join([lying(long * at - 0.15, -p.w, 0.03 * rng()), lying(long * (1 - at) - 0.25, -p.w + long * at + 0.15, (rng() - 0.5) * 0.16), cinder(p, p.d * 0.9, p.d * 0.6, rng, c).toNonIndexed().translate(p.w * (at * 2 - 1), 0, 0)]);
}

// --- what is burnt on one side ---

const [CHAR, ASH, EMBER, LIVE]: Rgb[] = [[0.14, 0.12, 0.125], [1.7, 1.6, 1.5], [0.7, 0.2, 0.14], [2.3, 0.74, 0.4]]; // (the last: an edge that still burns, seen from the side that no light falls on)

/** Every face of it coloured by how far it looks to the middle: ash-white there, black behind, and a dull red where the one goes over into the other. */
function burnt(geo: THREE.BufferGeometry, salt: number, k = 1): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const [pos, nor] = [g.getAttribute('position'), g.getAttribute('normal')];
  const colour = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const own = scatter(pos.getX(i), pos.getY(i), pos.getZ(i), salt);
    const heat = nor.getZ(i) * 0.9 + nor.getY(i) * 0.34 + (own - 0.5) * 0.42;
    const white = smooth(0.24, 0.86, heat);
    const red = smooth(0.06, 0.26, heat) * (1 - smooth(0.3, 0.62, heat));
    const foot = 0.62 + 0.38 * smooth(0, 1.1, pos.getY(i));
    colour.set(scaleRgb(mixRgb(mixRgb(CHAR, ASH, white), EMBER, red * 0.7), (0.84 + 0.3 * own) * foot * k), i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  return g;
}

/** What a stone of any other form is given in such a land: its own dark colour, and where a face of it begins to look to `middle` a thin edge of ember, and ash-white beyond. */
export function seared(pieces: Piece[], p: Prop, middle: { x: number; z: number }): Piece[] {
  const a = Math.atan2(middle.x - p.x, middle.z - p.z) - p.yaw;
  const [dx, dz] = [Math.sin(a), Math.cos(a)];
  return pieces.map((q) => {
    if (!q.geo || (q.mat !== 'stone' && q.mat !== 'rock')) return q;
    const g = q.geo.index ? q.geo.toNonIndexed() : q.geo;
    g.computeVertexNormals();
    const [pos, nor, had] = [g.getAttribute('position'), g.getAttribute('normal'), g.getAttribute('color')];
    const looks = (i: number): number => (nor.getX(i) * dx + nor.getZ(i) * dz) * 0.9 + nor.getY(i) * 0.24;
    const at = (i: number): string => `${pos.getX(i).toFixed(2)} ${pos.getY(i).toFixed(2)} ${pos.getZ(i).toFixed(2)}`;
    const most = new Map<string, number>(); // (of the faces that meet in a corner, the one that looks there most: the ember has eaten a little way round it)
    for (let i = 0; i < pos.count; i++) most.set(at(i), Math.max(most.get(at(i)) ?? -1, looks(i)));
    for (let i = 0; i < pos.count; i++) {
      const own = scatter(pos.getX(i), pos.getY(i), pos.getZ(i), p.seed % 83);
      const heat = looks(i) + (own - 0.5) * 0.34;
      const white = smooth(0.2, 0.84, heat);
      const red = smooth(-0.12, 0.14, heat) * (1 - smooth(0.34, 0.66, heat));
      const round = 0.3 * smooth(0.2, 0.7, most.get(at(i))!) * (1 - smooth(-0.1, 0.1, heat)) * smooth(0.1, 0.7, pos.getY(i));
      const c = mixRgb(mixRgb([had.getX(i), had.getY(i), had.getZ(i)], scaleRgb(ASH, 0.62), white), LIVE, Math.max(red * 0.5, round));
      had.setXYZ(i, c[0], c[1], c[2]);
    }
    return { ...q, geo: g };
  });
}

/** A length of the seats of a round court: from one step to six, each of its blocks shaken a little out of its place, and some of them gone. */
function tier(p: Prop, rng: Rng): THREE.BufferGeometry {
  const steps = Math.min(6, Math.max(1, Math.round(p.h / 0.82)));
  const deep = (p.d * 2) / steps;
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < steps; k++) {
    const blocks = 2 + Math.floor(rng() * 3);
    const cuts = Array.from({ length: blocks + 1 }, (_, n) => (n === 0 ? 0 : n === blocks ? 1 : (n + (rng() - 0.5) * 0.4) / blocks));
    for (let n = 0; n < blocks; n++) {
      const wide = (cuts[n + 1]! - cuts[n]!) * p.w * 2 - 0.07;
      const sunk = rng() < 0.14 ? 0.45 : 1;
      const high = ((k + 1) / steps) * p.h * (0.93 + 0.1 * rng()) * sunk;
      const g = box(wide, high + 0.3, deep - 0.05, 0, high / 2 - 0.15, 0, CHAR).rotateX((rng() - 0.5) * 0.07).rotateZ((rng() - 0.5) * 0.06).rotateY((rng() - 0.5) * 0.08);
      parts.push(tileUv(g, 2.4, 2).translate(((cuts[n]! + cuts[n + 1]!) / 2 - 0.5) * p.w * 2, 0, p.d - deep * (k + 0.5)));
    }
  }
  return burnt(join(parts), p.seed % 97);
}

/** A rib: it rises plumb, and bows over to the middle, keel behind and a hollow before. */
function rib(p: Prop, rng: Rng): THREE.BufferGeometry {
  const n = 9;
  const section: readonly (readonly [number, number])[] = [[-1, 0.55], [-0.34, 0.16], [0.34, 0.16], [1, 0.55], [0.5, -0.5], [0, -1], [-0.5, -0.5]];
  const reach = p.h * (0.3 + 0.16 * rng());
  const aside = (rng() - 0.5) * p.h * 0.08;
  const broken = rng() < 0.3 ? 0.62 + 0.2 * rng() : 1;
  const [place, uv, index]: [number[], number[], number[]] = [[], [], []];
  for (let j = 0; j <= n; j++) {
    const t = (j / n) * broken;
    const [y, z, lean] = [p.h * Math.sin(t * 1.5) / Math.sin(1.5), reach * t ** 2.4, Math.atan((reach * 2.4 * t ** 1.4) / (p.h * 1.5 * Math.cos(t * 1.5) / Math.sin(1.5)))];
    const k = (1 - 0.9 * t ** 1.5) * (1 + 0.14 * Math.sin(t * 26 + p.seed)) * (j === n && broken < 1 ? 0.8 : 1);
    section.forEach(([a, b], i) => {
      const [sx, sz] = [a * p.w * k, b * p.d * k];
      place.push(sx + aside * t * t, y - sz * Math.sin(lean) + (j === 0 ? -0.3 : 0), z + sz * Math.cos(lean));
      uv.push((i / section.length) * p.w * 3, (y / 2));
    });
  }
  const m = section.length;
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) {
    const [a, b] = [j * m + i, j * m + ((i + 1) % m)];
    index.push(a, b, a + m, b, b + m, a + m);
  }
  const top = n * m;
  for (let i = 1; i < m - 1; i++) index.push(top, top + i, top + i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(place.length), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return burnt(g, p.seed % 89, 1);
}

/** A drum nobody made: a hollow root as broad as a cart, and a hide over it, laced down, sagging, and now and then burst. */
function drum(p: Prop, rng: Rng): THREE.BufferGeometry {
  const sides = 20;
  const burst = rng() < 0.3;
  const { w, h } = p;
  const rings: readonly (readonly [number, number, number])[] = [
    [0.8, 0, 0], [0.93, 0.24, 1], [0.97, 0.52, 2], [0.9, 0.8, 1], [0.97, 0.85, 3], [0.98, 0.94, 3], [0.9, 1, 4], [0.62, burst ? 0.965 : 0.955, 5], burst ? [0.46, 0.84, 5] : [0.3, 0.93, 6], burst ? [0.34, 0.5, 7] : [0, 0.92, 6], ...(burst ? [[0, 0.45, 7] as const] : []),
  ];
  const geo = new THREE.LatheGeometry(rings.map(([o, y]) => new THREE.Vector2(Math.max(1e-4, o * w), y * h)), sides);
  const pos = geo.getAttribute('position');
  const colour = new Float32Array(pos.count * 3);
  const skin: Rgb = [1.15, 0.97, 0.82];
  const red: Rgb = [0.52, 0.18, 0.14];
  for (let i = 0; i < pos.count; i++) {
    const [ring, spoke] = [i % rings.length, Math.floor(i / rings.length) % sides];
    const of = rings[ring]![2];
    const own = scatter(spoke, ring, 0, p.seed % 71);
    const zig = (spoke % 2) ^ (ring % 2);
    const c: Rgb = of === 0 ? scaleRgb(CHAR, 0.6) : of <= 2 ? (zig ? scaleRgb(skin, 0.6) : scaleRgb(CHAR, 0.9 + 0.5 * own)) : of === 3 ? scaleRgb(red, 0.7 + 0.5 * own) : of === 4 ? scaleRgb(ASH, 0.95) : of === 5 ? scaleRgb(mixRgb(skin, red, 0.25 * own), 0.8 + 0.25 * (spoke % 2)) : of === 6 ? scaleRgb(skin, 1.12) : SOOT;
    colour.set(c, i * 3);
    if (of >= 1 && of <= 2) pos.setXYZ(i, pos.getX(i) * (0.95 + 0.07 * (spoke % 2)), pos.getY(i), pos.getZ(i) * (0.95 + 0.07 * (spoke % 2)));
    if (burst && (ring === 7 || ring === 8)) pos.setXYZ(i, pos.getX(i) * (0.75 + 0.5 * own), pos.getY(i), pos.getZ(i) * (0.75 + 0.5 * own));
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  tileUv(geo, Math.PI * 2 * w, h * 2);
  geo.computeVertexNormals();
  const tilt = (rng() - 0.5) * 0.12;
  return join([geo.toNonIndexed().rotateX(tilt).rotateZ(tilt * 0.7), ...roots(w * 0.34, 7, w * 0.95, scaleRgb(CHAR, 1.2), rng, 0.25).map((g) => (g.index ? g.toNonIndexed() : g))]);
}

/** One of them, in its prop's own frame, its feet at the origin. */
export function ownStone(form: OwnStone, p: Prop, c: Rgb): Piece[] {
  const rng = createRng(p.seed);
  const build: Record<OwnStone, () => THREE.BufferGeometry> = {
    organ: () => organ(p, rng, c), pipe: () => onePipe(p, rng, c), pipe_fallen: () => fallenPipe(p, rng, c), great_pipes: () => greatPipes(p, rng, c),
    tier: () => tier(p, rng), rib: () => rib(p, rng), drum: () => drum(p, rng),
  };
  return [{ mat: 'stone', geo: build[form]() }];
}

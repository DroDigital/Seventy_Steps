/**
 * Round 111, the rocks by realm (data/propLooks.ts): the lichened boulder every realm had, a boulder split by frost, a cluster of
 * stones, a ledge of strata, upthrust shards, the basalt columns of R'lyeh and the Piping Dark, prisms of crystal or ice, a pitted
 * reef stone, the wind-carved hoodoo of Pnakotus, the stalagmites of K'n-yan, and the near-perfect globes of the Gate of Spheres.
 * Each keeps within its rock's radius `w` and height `h`, so its collider is as it was. What faces up carries the realm's top: lichen,
 * moss, snow, salt or ash.
 */

import * as THREE from 'three';
import { createRng, type Rng } from '../core/rng';
import type { PropLook, RockForm } from '../data/propLooks';
import type { WorkForm } from '../data/works';
import type { Prop } from '../world/props';
import { tileUv, tint } from './meshKit';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import { join, lump, scatter, topCoat } from './propKit';
import type { Piece } from './propShapes';

/** A prism of `sides` sides from its foot, `r` wide and `h` tall, its top narrowed to `top` of `r`. */
const prism = (r: number, h: number, sides: number, c: Rgb, top = 1): THREE.BufferGeometry => tint(tileUv(new THREE.CylinderGeometry(r * top, r, h, sides).translate(0, h / 2, 0), r * sides * 0.6, h), c);

/** A tone of `c` drawn for one stone of several. */
const tone = (c: Rgb, rng: Rng, spread = 0.25): Rgb => scaleRgb(c, 1 - spread / 2 + spread * rng());

function split(p: Prop, rng: Rng, c: Rgb, look: PropLook): THREE.BufferGeometry {
  const gap = 0.06 + 0.06 * rng();
  const halves = [-1, 1].map((s) => {
    const g = lump(p.w * 0.92, p.h, rng, tone(c, rng, 0.15), look.top, look.topShare, { seg: 8, rows: 6 }); // (as coarse as it was: finer, more of the far half's faces fold over as they are pressed flat onto the cut, and are lit from behind)
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) pos.setX(i, s * Math.max(gap * p.w, s * pos.getX(i))); // each half cut flat where the frost opened it
    g.computeVertexNormals();
    return g;
  });
  return join(halves).rotateY(rng() * Math.PI);
}

function cluster(p: Prop, rng: Rng, c: Rgb, look: PropLook): THREE.BufferGeometry {
  const n = 3 + Math.floor(rng() * 3);
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const r = p.w * (k === 0 ? 0.6 : 0.25 + 0.2 * rng());
    const a = k * 2.4 + rng();
    const d = k === 0 ? 0 : p.w * (0.5 + 0.3 * rng());
    parts.push(lump(r, r * (0.6 + 0.4 * rng()), rng, tone(c, rng), look.top, look.topShare, { seg: 10, rows: 7 }).translate(Math.sin(a) * d, 0, Math.cos(a) * d));
  }
  return join(parts);
}

/**
 * A boulder of sandstone (2027-01-02): a block with sides and corners, in beds of a hand's depth and more, the hard ones standing out as sills, the soft ones worn back into the shade, a corner gone from one
 * here and there, the iron in some of them, a joint or two down through them all and over the top, which is flat and stained. A lump of so few points was one smooth flat colour where it lay by the lens,
 * beside sand that shows its every grain.
 */
function bedded(w: number, h: number, rng: Rng, c: Rgb, iron: Rgb, top: Rgb, share: number): THREE.BufferGeometry {
  const seg = 36;
  const foot = -0.24 * h;
  const sides = 5 + Math.floor(rng() * 3);
  const turn = rng() * 6.283;
  const corners = Array.from({ length: sides }, (_, k) => ({ a: ((k + 0.5 * (rng() - 0.5)) / sides) * 6.283, r: 0.84 + 0.24 * rng() }));
  /** How far out its plan goes toward `a`: straight from corner to corner, and a corner worn a little round. */
  const plan = (a: number): number => {
    for (let k = 0; k < sides; k++) {
      const [p, q] = [corners[k]!, corners[(k + 1) % sides]!];
      const wide = (((q.a - p.a) % 6.283) + 6.283) % 6.283;
      const off = (((a - turn - p.a) % 6.283) + 6.283) % 6.283;
      if (off <= wide) return Math.min(1, ((p.r * q.r * Math.sin(wide)) / (p.r * Math.sin(off) + q.r * Math.sin(wide - off))) * 1.03);
    }
    return 0.9;
  };
  const joints = Array.from({ length: 1 + Math.floor(rng() * 2) }, () => rng() * 3.14);
  const jointed = (a: number): number => Math.min(...joints.map((j) => Math.abs(Math.sin(a - j)))); // (each goes right through: in at one side and out at the other)
  const dip = [0.13 * (rng() - 0.5), 0.13 * (rng() - 0.5)] as const; // (no bed lies quite level)
  const breadth = (y: number): number => {
    const t = (y - foot) / (h - foot);
    return w * (t < 0.4 ? 0.9 + (0.1 * t) / 0.4 : 1 - 0.2 * ((t - 0.4) / 0.6) ** 2.4);
  };
  const rings: { y: number; r: (a: number) => number; c: Rgb }[] = [{ y: foot, r: () => 0.001, c: scaleRgb(c, 0.42) }]; // (closed underneath: a hoodoo's cap is seen from under it)
  let head = { r: (_: number): number => w, c };
  for (let y = foot; y < h - 1e-4;) {
    const end = h - y < 0.18 * h ? h : Math.min(h, y + (0.5 + 0.35 * h) * (0.07 + 0.2 * rng() ** 1.3));
    const [out, gone, wide, own] = [0.88 + 0.14 * rng(), rng() * 6.283, rng() < 0.55 ? 0.4 + 0.6 * rng() : 0, rng() * 50];
    const hue = scaleRgb(mixRgb(c, iron, rng() < 0.4 ? 0.4 + 0.45 * rng() : 0.16 * rng()), 0.72 + 0.44 * rng());
    const reach = (at: number, by: number) => (a: number): number => {
      const off = Math.abs(Math.atan2(Math.sin(a - gone), Math.cos(a - gone)));
      const broken = off < wide ? 0.8 : 1;
      const crack = jointed(a) < 0.1 ? 0.92 : 1;
      return breadth(at) * plan(a) * out * by * broken * crack * (0.97 + 0.06 * scatter(Math.cos(a) * 4, own, Math.sin(a) * 4, own));
    };
    const deep = end - y;
    rings.push({ y, r: reach(y, 0.93), c: scaleRgb(hue, 0.34) }, { y: y + deep * 0.14, r: reach(y + deep * 0.14, 0.985), c: scaleRgb(hue, 0.8) }, { y: y + deep * 0.5, r: reach(y + deep * 0.5, 1), c: hue });
    rings.push({ y: y + deep * 0.88, r: reach(y + deep * 0.88, 0.99), c: scaleRgb(hue, 1.08) }, { y: end, r: reach(end, 0.94), c: scaleRgb(hue, 1.14) });
    head = { r: reach(end, 0.94), c: hue };
    y = end;
  }
  const crown = head; // (its top, which is most of what is seen of it: nearly flat, and no one colour)
  for (const [out, up] of [[0.74, 0.03], [0.48, 0.045], [0.22, 0.05], [0.001, 0.05]] as const) rings.push({ y: h * (1 + up), r: (a) => crown.r(a) * out, c: scaleRgb(crown.c, 1.06) });
  const [pos, col, idx]: [number[], number[], number[]] = [[], [], []];
  for (let k = 0; k + 1 < rings.length; k++) { // each band has its own points, so that a sill has an edge; about it they are shared, so that it is round
    const from = pos.length / 3;
    for (const q of [rings[k]!, rings[k + 1]!]) for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const r = q.r(i === seg ? 0 : a);
      const [x, z] = [Math.cos(a) * r, -Math.sin(a) * r];
      const blotch = scatter((x / w) * 2.3, q.y * 3, (z / w) * 2.3, 7);
      const stained = (0.78 + 0.26 * scatter(Math.cos(a) * 9, q.y * 30, Math.sin(a) * 9, k) + 0.24 * blotch) * (jointed(a) < 0.1 ? 0.6 : 1);
      pos.push(x, q.y + dip[0] * x + dip[1] * z, z);
      col.push(q.c[0] * stained, q.c[1] * stained, q.c[2] * stained);
    }
    for (let i = 0; i < seg; i++) idx.push(from + i, from + i + 1, from + seg + 1 + i, from + i + 1, from + seg + 2 + i, from + seg + 1 + i);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 === 2 ? [] : [pos[i]! / 2])), 2));
  geo.setIndex(idx);
  return topCoat(geo, top, share);
}

/** Ledges of sandstone or slate, each course narrower than the one below and turned a little. */
function strata(p: Prop, rng: Rng, c: Rgb, look: PropLook, courses = 3 + Math.floor(rng() * 2)): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  let y = 0;
  for (let k = 0; k < courses; k++) {
    const h = (p.h / courses) * (0.8 + 0.4 * rng());
    const r = p.w * (1 - (k / courses) * 0.55) * (0.9 + 0.1 * rng());
    const own = tone(mixRgb(c, look.top, k % 2 ? 0.15 : 0), rng, 0.2);
    const course = look.bedded ? bedded(r, h * 0.62, rng, own, look.bedded, look.top, look.topShare * 0.6) : lump(r, h * 0.62, rng, own, look.top, look.topShare * 0.6, { rough: 0.22, floor: -0.62, seg: 10, rows: 6 });
    parts.push(course.scale(1, 1, 0.65 + 0.2 * rng()).rotateY(rng() * 0.8).translate((rng() - 0.5) * 0.15 * r, y + h * 0.38, 0));
    y += h * 0.92;
  }
  return join(parts);
}

/** Shards thrust up at angles, the tallest near the middle. */
function shard(p: Prop, rng: Rng, c: Rgb, look: PropLook): THREE.BufferGeometry {
  const n = 1 + Math.floor(rng() * 3);
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const r = p.w * (k ? 0.3 + 0.15 * rng() : 0.5);
    const h = p.h * (k ? 0.8 + 0.5 * rng() : 1.5 + 0.4 * rng());
    const a = k * 2.2 + rng();
    const d = k ? p.w * 0.55 : 0;
    const g = prism(r, h, 4 + Math.floor(rng() * 2), tone(c, rng, 0.2), 0.15 + 0.15 * rng()).translate(0, -0.2, 0).rotateZ((rng() - 0.5) * 0.5).rotateX((rng() - 0.5) * 0.5);
    parts.push(topCoat(g.translate(Math.sin(a) * d, 0, Math.cos(a) * d), look.top, look.topShare * 0.7));
  }
  parts.push(...spalls(p, c, n, (r, h, own) => topCoat(prism(r, h, 4 + Math.floor(own() * 2), tone(c, own, 0.2), 0.3 + 0.2 * own()).translate(0, -0.15, 0).rotateZ((own() - 0.5) * 0.7).rotateX((own() - 0.5) * 0.7), look.top, look.topShare * 0.7)));
  return join(parts);
}

/**
 * What lies about a rock of few tall pieces (2026-12-12): a rock's collider is a cylinder 0.8 of its breadth, and a lone shard or
 * stalagmite stands on half of that, so one walked into nothing a pace from it. Low pieces of the same stone ring its foot out to the
 * collider's edge, fewer where its own pieces already stand; drawn from a stream of their own, so the rock is as it was.
 */
function spalls(p: Prop, c: Rgb, has: number, make: (r: number, h: number, own: Rng) => THREE.BufferGeometry): THREE.BufferGeometry[] {
  const own = createRng(p.seed * 13 + 5);
  const n = 7 - has;
  void c;
  return Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 + own() * 0.6;
    const d = p.w * (0.56 + 0.12 * own());
    const r = p.w * (0.13 + 0.07 * own());
    return make(r, p.h * (0.25 + 0.3 * own()), own).translate(Math.sin(a) * d, 0, Math.cos(a) * d);
  });
}

/** Basalt columns, six-sided, close-packed, their tops cut at angles. */
function columns(p: Prop, rng: Rng, c: Rgb, look: PropLook): THREE.BufferGeometry {
  const r = p.w * 0.3;
  const spots: [number, number][] = [[0, 0], ...Array.from({ length: 6 }, (_, k): [number, number] => [Math.sin((k * Math.PI) / 3) * r * 1.8, Math.cos((k * Math.PI) / 3) * r * 1.8])];
  const parts: THREE.BufferGeometry[] = [];
  for (const [i, [x, z]] of spots.entries()) {
    if (i && rng() < 0.3) continue;
    const h = p.h * (i ? 0.5 + 0.8 * rng() : 1.4 + 0.4 * rng());
    const g = prism(r * 0.92, h, 6, tone(c, rng, 0.2)).rotateY(Math.PI / 6);
    const pos = g.getAttribute('position');
    const [sx, sz] = [(rng() - 0.5) * 0.6, (rng() - 0.5) * 0.6];
    for (let v = 0; v < pos.count; v++) if (pos.getY(v) > h - 1e-3) pos.setY(v, h + pos.getX(v) * sx + pos.getZ(v) * sz); // the top cut aslant
    parts.push(topCoat(g.translate(x, 0, z), look.top, look.topShare * 0.6));
  }
  return join(parts);
}

/** Prisms of crystal or ice: six-sided, pointed, leaning out from a common foot. */
function crystal(p: Prop, rng: Rng, c: Rgb): THREE.BufferGeometry {
  const pale = mixRgb(c, [0.86, 0.88, 0.9], 0.45);
  const n = 3 + Math.floor(rng() * 3);
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const r = p.w * (k ? 0.16 + 0.1 * rng() : 0.3);
    const h = p.h * (k ? 0.6 + 0.6 * rng() : 1.4 + 0.3 * rng());
    const shaft = prism(r, h, 6, tone(pale, rng, 0.2));
    const tip = tint(new THREE.ConeGeometry(r, r * 2, 6).translate(0, h + r, 0), scaleRgb(pale, 1.1));
    const a = k * 2.5 + rng();
    const lean = k ? 0.3 + 0.35 * rng() : (rng() - 0.5) * 0.2;
    parts.push(join([shaft, tip]).translate(0, -0.15, 0).rotateX(lean).rotateY(a).translate(Math.sin(a) * p.w * 0.15, 0, Math.cos(a) * p.w * 0.15));
  }
  return join(parts);
}

/** A reef stone: a squat boulder pitted all over, darker toward its foot where the tide stands. */
function porous(p: Prop, rng: Rng, c: Rgb, look: PropLook): THREE.BufferGeometry {
  const g = lump(p.w, p.h * 0.8, rng, c, look.top, look.topShare, { rough: 0.5, seg: 16, rows: 11 });
  const [pos, col] = [g.getAttribute('position'), g.getAttribute('color')];
  const salt = rng() * 100;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const pit = scatter(x, y, z, salt) < 0.28 ? 0.86 : 1; // the pits
    pos.setXYZ(i, x * pit, y * (pit < 1 ? 0.95 : 1), z * pit);
    const k = (pit < 1 ? 0.6 : 1) * (y < p.h * 0.2 ? 0.7 : 1); // the tide line
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

/** A hoodoo: a column of soft strata worn thin, a harder capstone on it. */
function hoodoo(p: Prop, rng: Rng, c: Rgb, look: PropLook): THREE.BufferGeometry {
  const stem = strata({ ...p, w: p.w * 0.45, h: p.h * 1.4 }, rng, c, look, 3);
  const dark = scaleRgb(c, 0.8);
  const cap = (look.bedded ? bedded(p.w * 0.75, p.h * 0.4, rng, dark, look.bedded, look.top, look.topShare) : lump(p.w * 0.75, p.h * 0.4, rng, dark, look.top, look.topShare, { rough: 0.3, floor: -0.5 })).translate(0, p.h * 1.4, 0);
  return join([stem, cap]);
}

/** Stalagmites: tapering cones banded by their drip, one great and a few small. */
function stalagmite(p: Prop, rng: Rng, c: Rgb): THREE.BufferGeometry {
  const n = 1 + Math.floor(rng() * 3);
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const r = p.w * (k ? 0.25 + 0.15 * rng() : 0.55);
    const h = p.h * (k ? 0.6 + 0.6 * rng() : 1.6 + 0.6 * rng());
    const g = tint(tileUv(new THREE.CylinderGeometry(r * 0.06, r, h, 14, 4).translate(0, h / 2, 0), r * 4, h), c);
    const [pos, col] = [g.getAttribute('position'), g.getAttribute('color')];
    for (let i = 0; i < pos.count; i++) {
      const band = 0.85 + 0.25 * Math.sin(pos.getY(i) * 5.3);
      col.setXYZ(i, col.getX(i) * band, col.getY(i) * band, col.getZ(i) * band);
    }
    const a = k * 2.3 + rng();
    const d = k ? p.w * 0.55 : 0;
    parts.push(g.translate(Math.sin(a) * d, -0.1, Math.cos(a) * d));
  }
  parts.push(...spalls(p, c, n, (r, h) => tint(tileUv(new THREE.CylinderGeometry(r * 0.1, r, h, 12, 3).translate(0, h / 2 - 0.1, 0), r * 4, h), scaleRgb(c, 0.9))));
  return join(parts);
}

/** A globe of the Gate of Spheres: near-perfect, half sunk, sometimes with a smaller beside it. */
function orb(p: Prop, rng: Rng, c: Rgb): THREE.BufferGeometry {
  const r = p.w * 0.75;
  const parts = [tint(tileUv(new THREE.SphereGeometry(r, 24, 16).translate(0, r * 0.55, 0), r * 3, r * 2), mixRgb(c, [0.7, 0.72, 0.78], 0.3))];
  if (rng() < 0.5) parts.push(tint(tileUv(new THREE.SphereGeometry(r * 0.35, 16, 12).translate(r * 1.1, r * 0.2, 0).rotateY(rng() * 6), r, r), scaleRgb(c, 0.85)));
  return join(parts);
}

/** A rock of `form` in the realm's look; `c` the region's stone. */
export function rockOf(form: Exclude<RockForm, WorkForm | 'drum'>, p: Prop, rng: Rng, c: Rgb, look: PropLook): Piece[] {
  const mat = look.rockMat ?? 'stone';
  const geo = ((): THREE.BufferGeometry => {
    switch (form) {
      case 'boulder':
        return look.bedded ? bedded(p.w, p.h, rng, c, look.bedded, look.top, look.topShare) : lump(p.w, p.h, rng, c, look.top, look.topShare);
      case 'split':
        return split(p, rng, c, look);
      case 'cluster':
        return cluster(p, rng, c, look);
      case 'strata':
        return strata(p, rng, c, look);
      case 'shard':
        return shard(p, rng, c, look);
      case 'columns':
        return columns(p, rng, c, look);
      case 'crystal':
        return crystal(p, rng, c);
      case 'porous':
        return porous(p, rng, c, look);
      case 'hoodoo':
        return hoodoo(p, rng, c, look);
      case 'stalagmite':
        return stalagmite(p, rng, c);
      case 'orb':
        return orb(p, rng, c);
    }
  })();
  // Keep every form's visible stone within the unchanged collider height, while
  // keeping the arrangement of its parts and its buried foot. Some forms add leaning tips.
  geo.computeBoundingBox();
  const top = geo.boundingBox!.max.y;
  if (top > p.h) geo.scale(1, p.h / top, 1);
  return [{ mat, geo }];
}

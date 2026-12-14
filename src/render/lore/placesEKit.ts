/**
 * What the last four courts of the Outer Dark are built with (2026-12-12; render/lore/placesEYog.ts, placesEAzathoth.ts, placesEPipers.ts,
 * placesENyarlathotep.ts): a colour for every point of a geometry (`paint`), the pale film of an iridescent thing (`sheen`), a globe of
 * it (`orb`), a tube swept along any path (`sweep`: a limb, a flute, a trumpet, a spiral arm), a lump of shapeless matter (`mass`),
 * a ring painted by the angle about it (`hoop`), a flat card seen from both sides (`card`) and a flat band along a path (`ribbon`). Every geometry carries position, normal,
 * uv and colour, wound outward. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hsvToRgb, type Rgb } from '../palette';

export type P3 = readonly [number, number, number];

export const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));

/** A scatter in [0, 1) from a seed and a count: the same every time. */
export const rnd = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** Paints every point of `geo` by where it is and which way it faces. */
export function paint(geo: THREE.BufferGeometry, fn: (p: THREE.Vector3, n: THREE.Vector3) => Rgb): THREE.BufferGeometry {
  const [pos, nor] = [geo.getAttribute('position'), geo.getAttribute('normal')];
  const col = new Float32Array(pos.count * 3);
  const [p, n] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < pos.count; i++) col.set(fn(p.fromBufferAttribute(pos, i), n.fromBufferAttribute(nor, i)), i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** The colour of a film of oil or soap at `t` (any number: the hues go round once for each whole number), `v` bright and `s` strong: pale, so no hue of it is a colour of its own. */
export const sheen = (t: number, v = 1, s = 0.4): Rgb => hsvToRgb(t, s, v);

/**
 * An iridescent globe of radius `r` about `at`: bands of film that wind round it from pole to pole, brighter above than below (it is
 * drawn self-lit, so the shade is painted). `seed` turns the bands; `v` is its brightness, `s` how strong its hues.
 */
export function orb(r: number, at: P3, seed: number, v = 1, s = 0.42, detail = 3): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, detail);
  paint(g, (_, n) => {
    const lon = Math.atan2(n.z, n.x);
    const t = seed * 0.37 + n.y * 0.8 + lon / (Math.PI * 2) + 0.07 * Math.sin(lon * 3 + n.y * 6 + seed);
    const shade = 0.42 + 0.58 * (0.5 + 0.5 * n.y) ** 0.8;
    const vein = 0.86 + 0.14 * Math.sin(n.y * 17 + lon * 2 + seed * 3);
    return sheen(t, v * shade * vein, s);
  });
  return g.translate(at[0], at[1], at[2]);
}

/**
 * A tube swept along `path`: `radius(t)` at each share of the way, `sides` round, closed at both ends; `colour(t, a)` paints it by the
 * share of the way and the angle about it (radians), `squash` flattens its section across its second axis. Smooth, wound outward.
 */
export function sweep(path: readonly P3[], radius: (t: number) => number, sides: number, colour: (t: number, a: number) => Rgb, squash = 1): THREE.BufferGeometry {
  const pts = path.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const n = pts.length;
  const tan = pts.map((_, i) => new THREE.Vector3().subVectors(pts[Math.min(n - 1, i + 1)]!, pts[Math.max(0, i - 1)]!).normalize());
  let nrm = new THREE.Vector3(0, 1, 0);
  if (Math.abs(tan[0]!.y) > 0.9) nrm = new THREE.Vector3(1, 0, 0);
  nrm.addScaledVector(tan[0]!, -nrm.dot(tan[0]!)).normalize();
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const rings: { p: THREE.Vector3; n: THREE.Vector3 }[][] = [];
  let run = 0;
  const runs: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i > 0) run += pts[i]!.distanceTo(pts[i - 1]!);
    runs.push(run);
    nrm = nrm.clone().addScaledVector(tan[i]!, -nrm.dot(tan[i]!)).normalize();
    const bin = new THREE.Vector3().crossVectors(tan[i]!, nrm);
    const r = Math.max(1e-3, radius(i / (n - 1)));
    rings.push(Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2;
      const dir = new THREE.Vector3().addScaledVector(nrm, Math.cos(a)).addScaledVector(bin, Math.sin(a) * squash);
      return { p: pts[i]!.clone().addScaledVector(dir, r), n: new THREE.Vector3().addScaledVector(nrm, Math.cos(a) * squash).addScaledVector(bin, Math.sin(a)).normalize() };
    }));
  }
  const push = (v: { p: THREE.Vector3; n: THREE.Vector3 }, s: number, t: number, c: Rgb): void => {
    pos.push(v.p.x, v.p.y, v.p.z);
    nor.push(v.n.x, v.n.y, v.n.z);
    uv.push(s, t);
    col.push(c[0], c[1], c[2]);
  };
  const girth = (i: number): number => Math.max(0.5, Math.round(Math.PI * radius(i / (n - 1))));
  for (let i = 0; i + 1 < n; i++) {
    for (let k = 0; k < sides; k++) {
      const k1 = (k + 1) % sides;
      const [a, b, c, d] = [rings[i]![k]!, rings[i]![k1]!, rings[i + 1]![k1]!, rings[i + 1]![k]!];
      const [t0, t1] = [i / (n - 1), (i + 1) / (n - 1)];
      const [a0, a1] = [(k / sides) * Math.PI * 2, ((k + 1) / sides) * Math.PI * 2];
      const [u0, u1] = [(k / sides) * girth(i), ((k + 1) / sides) * girth(i)];
      const [v0, v1] = [runs[i]! / 2, runs[i + 1]! / 2];
      push(a, u0, v0, colour(t0, a0)); push(b, u1, v0, colour(t0, a1)); push(d, u0, v1, colour(t1, a0));
      push(b, u1, v0, colour(t0, a1)); push(c, u1, v1, colour(t1, a1)); push(d, u0, v1, colour(t1, a0));
    }
  }
  for (const [i, sign] of [[0, -1], [n - 1, 1]] as const) { // the ends, closed
    const mid = { p: pts[i]!, n: tan[i]!.clone().multiplyScalar(sign) };
    const t = i / (n - 1);
    for (let k = 0; k < sides; k++) {
      const [a, b] = [{ p: rings[i]![k]!.p, n: mid.n }, { p: rings[i]![(k + 1) % sides]!.p, n: mid.n }];
      const [first, second] = sign > 0 ? [a, b] : [b, a];
      push(mid, 0.5, 0.5, colour(t, 0)); push(first, 0, 0, colour(t, 0)); push(second, 1, 0, colour(t, 0));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** A curve through `pts` (Catmull-Rom), as `n` points. */
export const curve = (pts: readonly P3[], n: number): P3[] => new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))).getPoints(n - 1).map((v) => [v.x, v.y, v.z] as const);

/**
 * A lump of shapeless matter: a ball of radii (rx, ry, rz) about `at`, heaved in and out by `rough` of itself in slow swells (the same
 * for the same `seed`), flat faced; `colour(up)` paints it by how far up it a point is (-1 its foot, 1 its top).
 */
export function mass(rx: number, ry: number, rz: number, at: P3, seed: number, rough: number, colour: (up: number, n: THREE.Vector3) => Rgb, detail = 3): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const pos = g.getAttribute('position');
  const v = new THREE.Vector3();
  const ph = [rnd(seed, 1) * 6.283, rnd(seed, 2) * 6.283, rnd(seed, 3) * 6.283];
  const ups = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const swell = 1 + rough * (Math.sin(v.x * 3.1 + ph[0]!) * Math.sin(v.y * 2.7 + ph[1]!) + 0.6 * Math.sin(v.z * 4.3 + v.x * 2.2 + ph[2]!) + 0.35 * Math.sin(v.y * 7.1 + v.z * 5.3 + ph[0]!));
    ups[i] = v.y;
    pos.setXYZ(i, v.x * rx * swell, v.y * ry * swell, v.z * rz * swell);
  }
  g.computeVertexNormals(); // (unindexed: flat)
  const nor = g.getAttribute('normal');
  const col = new Float32Array(pos.count * 3);
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) col.set(colour(ups[i]!, n.fromBufferAttribute(nor, i)), i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(rx + rz)), uv.getY(i) * Math.max(1, Math.round(ry)));
  return g.translate(at[0], at[1], at[2]);
}

/** A ring of radius `R` in the plane of x and y about the origin, its tube `tube` thick, painted by the angle about it. */
export function hoop(R: number, tube: number, colour: (a: number) => Rgb, segs = 96, sides = 8): THREE.BufferGeometry {
  const g = new THREE.TorusGeometry(R, tube, sides, segs);
  return paint(g, (p) => colour(Math.atan2(p.y, p.x)));
}

/** A flat card through the points `pts` (a fan about the first), seen from both sides: the second face lies `gap` behind the first. `colour(i)` paints its points. */
export function card(pts: readonly P3[], colour: (i: number) => Rgb, gap = 0.04): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const v = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const normal = new THREE.Vector3();
  for (let i = 1; i + 1 < v.length && normal.lengthSq() < 1e-10; i++) normal.crossVectors(new THREE.Vector3().subVectors(v[i]!, v[0]!), new THREE.Vector3().subVectors(v[i + 1]!, v[0]!));
  normal.normalize();
  for (const side of [1, -1]) {
    for (let i = 1; i + 1 < v.length; i++) {
      for (const k of side > 0 ? [0, i, i + 1] : [0, i + 1, i]) {
        const q = v[k]!.clone().addScaledVector(normal, side > 0 ? 0 : -gap);
        pos.push(q.x, q.y, q.z);
        nor.push(normal.x * side, normal.y * side, normal.z * side);
        uv.push(q.x / 2 + q.z / 2, q.y / 2);
        const c = colour(k);
        col.push(c[0], c[1], c[2]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/**
 * A flat band along `path` (a path that runs mostly level): `width(t)` to either side of it and `thick(t)` through it at each share of the
 * way, its top, its foot and both its edges, wound outward; `colour(t, side)` paints it by the share of the way and the side (-1 the left
 * edge, 0 the top and foot, 1 the right edge). Taper both ends to nothing and it needs no cap.
 */
export function ribbon(path: readonly P3[], width: (t: number) => number, thick: (t: number) => number, colour: (t: number, side: number) => Rgb): THREE.BufferGeometry {
  const pts = path.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const n = pts.length;
  const up = new THREE.Vector3(0, 1, 0);
  const rows = pts.map((p, i) => {
    const tan = new THREE.Vector3().subVectors(pts[Math.min(n - 1, i + 1)]!, pts[Math.max(0, i - 1)]!).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const t = i / (n - 1);
    const [w, h] = [Math.max(1e-3, width(t)), Math.max(1e-3, thick(t)) / 2];
    return { t, Lt: p.clone().addScaledVector(side, -w).addScaledVector(up, h), Rt: p.clone().addScaledVector(side, w).addScaledVector(up, h), Lb: p.clone().addScaledVector(side, -w).addScaledVector(up, -h), Rb: p.clone().addScaledVector(side, w).addScaledVector(up, -h), side };
  });
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  let run = 0;
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ca: Rgb, cb: Rgb, cc: Rgb, v0: number, v1: number): void => {
    const nrm = new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(b, a), new THREE.Vector3().subVectors(c, a)).normalize();
    for (const [p, c2, u, v] of [[a, ca, 0, v0], [b, cb, 1, v0], [c, cc, 1, v1]] as const) {
      pos.push(p.x, p.y, p.z);
      nor.push(nrm.x, nrm.y, nrm.z);
      uv.push(u, v);
      col.push(c2[0], c2[1], c2[2]);
    }
  };
  for (let i = 0; i + 1 < n; i++) {
    const [a, b] = [rows[i]!, rows[i + 1]!];
    const [v0, v1] = [run / 2, (run + a.Lt.distanceTo(b.Lt)) / 2];
    run += a.Lt.distanceTo(b.Lt);
    const [m0, m1, l0, l1, r0, r1] = [colour(a.t, 0), colour(b.t, 0), colour(a.t, -1), colour(b.t, -1), colour(a.t, 1), colour(b.t, 1)];
    tri(a.Lt, a.Rt, b.Rt, m0, m0, m1, v0, v1); tri(a.Lt, b.Rt, b.Lt, m0, m1, m1, v0, v1); // the top
    tri(a.Lb, b.Rb, a.Rb, m0, m1, m0, v0, v1); tri(a.Lb, b.Lb, b.Rb, m0, m1, m1, v0, v1); // the foot
    tri(a.Rb, b.Rb, b.Rt, r0, r1, r1, v0, v1); tri(a.Rb, b.Rt, a.Rt, r0, r1, r0, v0, v1); // the right edge
    tri(a.Lb, a.Lt, b.Lt, l0, l0, l1, v0, v1); tri(a.Lb, b.Lt, b.Lb, l0, l1, l1, v0, v1); // the left edge
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

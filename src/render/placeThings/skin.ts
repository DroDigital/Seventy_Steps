/**
 * What the things of placeThings/ are made with that curioKit.ts has not (2027-01-02): a skin laid over any form that can be said point by point, a
 * strip of hide along a line, and a cord that is laid of its own strands. Render only.
 */

import * as THREE from 'three';
import { chance, tube, V } from '../curioKit';
import { scaleRgb, type Rgb } from '../palette';

/** A skin of `nu` by `nv` cells: where a point of it lies, and its colour (`u`, `v` 0 to 1 over it). Its front is where `u` crosses `v`. */
export function skin(nu: number, nv: number, at: (u: number, v: number) => THREE.Vector3, paint: (u: number, v: number, p: THREE.Vector3) => Rgb): THREE.BufferGeometry {
  const n = (nu + 1) * (nv + 1);
  const [pos, uv, col] = [new Float32Array(n * 3), new Float32Array(n * 2), new Float32Array(n * 3)];
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) {
    const [u, v] = [i / nu, j / nv];
    const p = at(u, v);
    pos.set([p.x, p.y, p.z], k * 3);
    uv.set([p.x + p.z, p.y], k * 2);
    col.set(paint(u, v, p), k * 3);
  }
  const index: number[] = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i;
    const b = a + nu + 1;
    index.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** The seam of a skin that closes on itself in `u` (its first and last columns in one place), lit as if there were none. */
export function closed(geo: THREE.BufferGeometry, nu: number, nv: number): THREE.BufferGeometry {
  const n = geo.getAttribute('normal');
  for (let j = 0; j <= nv; j++) {
    const [a, b] = [j * (nu + 1), j * (nu + 1) + nu];
    const m = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, m.x, m.y, m.z);
    n.setXYZ(b, m.x, m.y, m.z);
  }
  return geo;
}

/** A frame carried along a line without turning about it: its points, and two ways across at each. */
function carried(curve: THREE.Curve<THREE.Vector3>, steps: number, first?: THREE.Vector3): { at: THREE.Vector3; a: THREE.Vector3; b: THREE.Vector3 }[] {
  const out: { at: THREE.Vector3; a: THREE.Vector3; b: THREE.Vector3 }[] = [];
  let a = first?.clone() ?? V(0.31, 0.17, 1);
  for (let i = 0; i <= steps; i++) {
    const t = curve.getTangentAt(i / steps);
    a = a.clone().addScaledVector(t, -a.dot(t)).normalize();
    out.push({ at: curve.getPointAt(i / steps), a, b: t.clone().cross(a).normalize() });
  }
  return out;
}

/** A strip of hide along points, `wide` across and `thick` through, its flat side toward `face` where it begins; `turn`: how far it twists on its way, radians; its colour by how far along and where about it a point is. */
export function strip(points: readonly THREE.Vector3[], wide: number, thick: number, face: THREE.Vector3, paint: (t: number, a: number) => Rgb, turn = 0, steps = points.length * 8): THREE.BufferGeometry {
  const line = carried(new THREE.CatmullRomCurve3([...points]), steps, face);
  const sides = 10;
  const geo = skin(sides, steps, (u, v) => {
    const { at, a, b } = line[Math.round(v * steps)]!;
    const [q, w] = [u * Math.PI * 2, turn * v];
    const [flat, edge] = [Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.6 * thick * 0.5, Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** 0.6 * wide * 0.5];
    const end = v === 0 || v === 1 ? 0.15 : 1;
    const [x, y] = [flat * Math.cos(w) - edge * Math.sin(w), flat * Math.sin(w) + edge * Math.cos(w)];
    return at.clone().addScaledVector(a, x * end).addScaledVector(b, y * end);
  }, (u, v) => paint(v, u * Math.PI * 2));
  return closed(geo, sides, steps);
}

/** A cord along a line, `r` its radius, laid of three strands that go round each other once in `lay` radii, each of yarns of its own; rough, and with fibres standing off it (`hairs` to a metre). */
export function cord(curve: THREE.Curve<THREE.Vector3>, r: number, c: Rgb, o: { lay?: number; hairs?: number; seed?: number; soil?: (at: THREE.Vector3) => number; step?: number } = {}): THREE.BufferGeometry[] {
  const { lay = 7.5, hairs = 0, seed = 0, soil = () => 1, step = 0.55 } = o;
  const long = curve.getLength();
  const steps = Math.max(8, Math.round(long / (r * step)));
  const line = carried(curve, steps);
  const round = 8;
  const strand = 0.54 * r;
  const out: THREE.BufferGeometry[] = [];
  const middle = (k: number, i: number): THREE.Vector3 => {
    const { at, a, b } = line[i]!;
    const q = (k / 3) * Math.PI * 2 + ((i / steps) * long * Math.PI * 2) / (lay * r);
    return at.clone().addScaledVector(a, Math.cos(q) * (r - strand)).addScaledVector(b, Math.sin(q) * (r - strand));
  };
  for (let k = 0; k < 3; k++) {
    const mids = Array.from({ length: steps + 1 }, (_, i) => middle(k, i));
    const own = 0.9 + 0.2 * chance(k, 181 + seed);
    const geo = skin(round, steps, (u, v) => {
      const i = Math.round(v * steps);
      const { at, a, b } = line[i]!;
      const q = u * Math.PI * 2 - (i * r * step * 9) / (r * 10);
      const rough = 1 + 0.07 * Math.sin(u * Math.PI * 6 + i * 0.9) + 0.05 * (chance(i * 9 + Math.round(u * round) % round, 183 + k + seed) - 0.5);
      void at;
      return mids[i]!.clone().addScaledVector(a, Math.cos(q) * strand * rough).addScaledVector(b, Math.sin(q) * strand * rough);
    }, (u, v, p) => {
      const i = Math.round(v * steps);
      const deep = p.distanceTo(line[i]!.at) / r; // what lies between two strands is in the dark
      const yarn = 0.86 + 0.14 * Math.sin(u * Math.PI * 6 + i * 0.9) + 0.14 * (chance(i * 9 + (Math.round(u * round) % round), 187 + k + seed) - 0.5);
      return scaleRgb(c, own * yarn * soil(p) * (0.42 + 0.58 * Math.min(1, Math.max(0, (deep - 0.45) / 0.5))));
    });
    out.push(closed(geo, round, steps));
  }
  for (let i = 0; i < Math.round(hairs * long); i++) {
    const { at, a, b } = line[Math.floor(chance(i, 191 + seed) * steps)]!;
    const q = chance(i, 192 + seed) * Math.PI * 2;
    const on = a.clone().multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q));
    const way = a.clone().cross(b).multiplyScalar(chance(i, 193 + seed) > 0.5 ? 1 : -1);
    const l = r * (0.5 + 1.1 * chance(i, 194 + seed));
    out.push(tube([at.clone().addScaledVector(on, r * 0.86), at.clone().addScaledVector(on, r * 1.02 + l * 0.35).addScaledVector(way, l * 0.5), at.clone().addScaledVector(on, r * 1.05 + l * 0.5).addScaledVector(way, l * 1.1)], r * 0.05, scaleRgb(c, 1.25 * soil(at)), 3, 5, 0.3));
  }
  return out;
}

/** What shines of itself, taken apart for the tests that ask what it looks like (tests/growths.test.ts, tests/lightBodies.test.ts): the bodies of a geometry that hang together. */
import * as THREE from 'three';
import type { Rgb } from '../src/render/palette';

export interface Body { box: THREE.Box3; faces: number; colours: Rgb[]; volume: number; area: number; from: THREE.Vector3 }
/** Whether a body is a lump broader than `than`: near as round as a ball (a stem is not), and that broad. */
export const lump = (b: Body, than: number): boolean => (Math.PI ** (1 / 3) * (6 * Math.abs(b.volume)) ** (2 / 3)) / b.area > 0.8 && (6 * Math.abs(b.volume)) / b.area > than;

/** The bodies of a geometry that hang together, each its box, its faces and its colours. */
export function bodies(g: THREE.BufferGeometry): Body[] {
  const pos = g.getAttribute('position'), col = g.getAttribute('color'), index = g.getIndex();
  const n = index ? index.count : pos.count;
  const at = (i: number): number => (index ? index.getX(i) : i);
  const key = (i: number): string => `${Math.round(pos.getX(i) * 2000)},${Math.round(pos.getY(i) * 2000)},${Math.round(pos.getZ(i) * 2000)}`;
  const ids = new Map<string, number>();
  const up: number[] = [];
  const find = (a: number): number => { while (up[a] !== a) a = up[a] = up[up[a]!]!; return a; };
  const id = (i: number): number => { const k = key(i); let v = ids.get(k); if (v === undefined) { v = up.length; up.push(v); ids.set(k, v); } return v; };
  for (let i = 0; i < n; i += 3) { const [a, b, c] = [id(at(i)), id(at(i + 1)), id(at(i + 2))]; up[find(a)] = find(b); up[find(b)] = find(c); }
  const out = new Map<number, Body>();
  const [p, q, r] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < n; i += 3) {
    const root = find(id(at(i)));
    const b = out.get(root) ?? { box: new THREE.Box3(), faces: 0, colours: [], volume: 0, area: 0, from: new THREE.Vector3().fromBufferAttribute(pos, at(i)) };
    for (let k = 0; k < 3; k++) { const v = at(i + k); b.box.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos, v)); b.colours.push([col.getX(v), col.getY(v), col.getZ(v)]); }
    b.faces++;
    p.fromBufferAttribute(pos, at(i)).sub(b.from), q.fromBufferAttribute(pos, at(i + 1)).sub(b.from), r.fromBufferAttribute(pos, at(i + 2)).sub(b.from);
    b.volume += p.dot(q.clone().cross(r)) / 6;
    b.area += q.clone().sub(p).cross(r.clone().sub(p)).length() / 2;
    out.set(root, b);
  }
  return [...out.values()];
}

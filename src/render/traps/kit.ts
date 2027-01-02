/**
 * What the traps' hardware is made of (2026-12-31): stone dressed and worn, iron and bronze, rope, timber, turned forms and chains, and the materials
 * they are drawn with. Metres, vertex colours, no index, every geometry with the same attributes, so any of them can be joined. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../../core/rng';
import { casting } from '../moonShadow';
import { tint, worldUv } from '../meshKit';
import { scaleRgb, type Rgb } from '../palette';
import { trueUv } from '../trueUv';
import { createWorldMaterial, type WorldMaterialOptions } from '../worldMaterial';

export type Geo = THREE.BufferGeometry;
export type P3 = readonly [x: number, y: number, z: number];

export const IRON: Rgb = [0.3, 0.29, 0.28];
export const RUST: Rgb = [0.4, 0.26, 0.17];
export const STEEL: Rgb = [0.5, 0.5, 0.52];
export const BRONZE: Rgb = [0.5, 0.38, 0.2];
export const BRASS: Rgb = [0.66, 0.5, 0.24];
export const VERDIGRIS: Rgb = [0.3, 0.46, 0.4];
export const LEAD: Rgb = [0.4, 0.42, 0.46];
export const OAK: Rgb = [0.42, 0.29, 0.18];
export const ROPE: Rgb = [0.5, 0.41, 0.27];
export const DARK: Rgb = [0.015, 0.014, 0.014];

const ORIGIN = { x: 0, z: 0 };
const ATTRIBUTES = ['position', 'normal', 'uv', 'color'];

/** A number of its own for `i`, 0..1, the same each time. */
export const own = (i: number, of = 0): number => hash2(i + 3, of + 11, 2741);

/** A geometry with no index and nothing on it but what all of them carry. */
export function flat(g: Geo): Geo {
  const f = g.index ? g.toNonIndexed() : g;
  for (const name of Object.keys(f.attributes)) if (!ATTRIBUTES.includes(name)) f.deleteAttribute(name);
  if (!f.getAttribute('uv')) f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.getAttribute('position').count * 2), 2));
  return f;
}
export const join = (parts: readonly (Geo | null | false | undefined)[]): Geo => mergeGeometries(parts.filter((p): p is Geo => !!p).map(flat))!;

/** A geometry's colours multiplied by what `k` says of each point: a shade, or a colour's own. */
export function shade(g: Geo, k: (x: number, y: number, z: number, i: number) => number | Rgb): Geo {
  const [p, c] = [g.getAttribute('position'), g.getAttribute('color')];
  for (let i = 0; i < p.count; i++) {
    const t = k(p.getX(i), p.getY(i), p.getZ(i), i);
    const [r, s, b] = typeof t === 'number' ? [t, t, t] : t;
    c.setXYZ(i, c.getX(i) * r, c.getY(i) * s, c.getZ(i) * b);
  }
  return g;
}

/** Each face its own way of looking: struck stone, cut crystal. */
export function faceted(g: Geo): Geo {
  const f = flat(g);
  f.computeVertexNormals();
  return f;
}

/** A thing's faces laid with their texture at its true size, by where they lie. */
export const laid = (g: Geo): Geo => {
  if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2)); // (built point by point, it has none)
  return worldUv(g, ORIGIN);
};
/** ...and a piece of wood's, its grain along it. */
export const grained = (g: Geo, seed = 8): Geo => trueUv(g, seed);

/** Points of a geometry moved by `by`, those that lie together moved together, and its normals made again across them. */
export function bent(g: Geo, by: (v: THREE.Vector3) => void): Geo {
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    by(v.fromBufferAttribute(p, i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** A slow noise over space, -1..1. */
export const rough = (x: number, y: number, z: number, of = 0): number =>
  (Math.sin(x * 5.1 + of * 1.7 + Math.sin(z * 3.7 + of)) + Math.sin(y * 6.3 + of * 2.3 + Math.sin(x * 4.3)) + Math.sin(z * 5.7 + of * 0.9 + Math.sin(y * 3.1))) / 3;

export interface Hewn { round?: number; wear?: number; cell?: number; seed?: number; edge?: number }
/** A block of dressed stone, `w` × `h` × `d` about (x, y, z): its arrises worn round by `round`, its faces out of true by `wear`, its edges paler where they are rubbed. */
export function hewn(w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb, o: Hewn = {}): Geo {
  const { round = 0.03, wear = 0.008, cell = 0.2, seed = 0, edge = 1.16 } = o;
  const n = (s: number): number => Math.max(2, Math.round(s / cell) + 1);
  const g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d));
  const p = g.getAttribute('position');
  const col = new Float32Array(p.count * 3);
  const half = [w / 2, h / 2, d / 2];
  const r = Math.min(round, half[0]!, half[1]!, half[2]!);
  const [v, core] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const near = [Math.abs(v.x) > half[0]! - 1e-4, Math.abs(v.y) > half[1]! - 1e-4, Math.abs(v.z) > half[2]! - 1e-4].filter(Boolean).length;
    core.set(THREE.MathUtils.clamp(v.x, r - half[0]!, half[0]! - r), THREE.MathUtils.clamp(v.y, r - half[1]!, half[1]! - r), THREE.MathUtils.clamp(v.z, r - half[2]!, half[2]! - r));
    v.sub(core);
    if (near > 1) v.setLength(r);
    v.add(core);
    const k = rough(v.x + x, v.y + y, v.z + z, seed);
    v.addScaledVector(core.copy(v).normalize(), wear * k);
    p.setXYZ(i, v.x, v.y, v.z);
    const s = (0.94 + 0.1 * own(seed, 1)) * (1 + 0.07 * k) * (near > 1 ? edge : 1);
    col.set([c[0] * s, c[1] * s, c[2] * s], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return flat(laid(g.translate(x, y, z)));
}

/** A bar of worked metal or wood with its edges broken: a box whose faces are drawn in by `r` and joined by slants. */
export function bar(w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb, r = Math.min(w, h, d) * 0.16): Geo {
  const at: number[] = [];
  const [a, b, e] = [w / 2, h / 2, d / 2];
  const quad = (...q: P3[]): void => void at.push(...q[0]!, ...q[1]!, ...q[2]!, ...q[0]!, ...q[2]!, ...q[3]!);
  const s = [-1, 1];
  for (const k of s) { // its six faces
    const o = (p: P3[]): P3[] => (k > 0 ? p : [...p].reverse());
    quad(...o([[k * a, -b + r, e - r], [k * a, -b + r, -e + r], [k * a, b - r, -e + r], [k * a, b - r, e - r]]) as [P3, P3, P3, P3]);
    quad(...o([[-a + r, k * b, e - r], [a - r, k * b, e - r], [a - r, k * b, -e + r], [-a + r, k * b, -e + r]]) as [P3, P3, P3, P3]);
    quad(...o([[-a + r, -b + r, k * e], [a - r, -b + r, k * e], [a - r, b - r, k * e], [-a + r, b - r, k * e]]) as [P3, P3, P3, P3]);
  }
  for (const i of s) for (const j of s) { // the slants of its twelve edges
    const o = (p: P3[]): P3[] => (i * j > 0 ? p : [...p].reverse());
    quad(...o([[i * a, j * (b - r), e - r], [i * a, j * (b - r), -e + r], [i * (a - r), j * b, -e + r], [i * (a - r), j * b, e - r]]) as [P3, P3, P3, P3]);
    quad(...o([[i * a, -b + r, j * (e - r)], [i * a, b - r, j * (e - r)], [i * (a - r), b - r, j * e], [i * (a - r), -b + r, j * e]]).reverse() as [P3, P3, P3, P3]);
    quad(...o([[-a + r, i * b, j * (e - r)], [a - r, i * b, j * (e - r)], [a - r, i * (b - r), j * e], [-a + r, i * (b - r), j * e]]).reverse() as [P3, P3, P3, P3]);
    for (const k of s) {
      const t: P3[] = [[i * a, j * (b - r), k * (e - r)], [i * (a - r), j * b, k * (e - r)], [i * (a - r), j * (b - r), k * e]];
      at.push(...(i * j * k > 0 ? t : t.reverse()).flat());
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((at.length / 3) * 2), 2));
  g.computeVertexNormals();
  return laid(tint(g.translate(x, y, z), c));
}

/** What is turned on a lathe about y: [radius, height] from the foot up. */
export const turned = (profile: readonly (readonly [number, number])[], c: Rgb, sides = 18): Geo =>
  flat(laid(tint(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), sides), c)));

/** A rod from `a` to `b`, `r` thick there and `r1` here. */
export function rod(a: P3, b: P3, r: number, c: Rgb, sides = 8, r1 = r): Geo {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const d = q.clone().sub(p);
  const g = new THREE.CylinderGeometry(r1, r, d.length(), sides, Math.max(1, Math.ceil(d.length() / 0.6)));
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
  return flat(laid(tint(g, c)));
}

/** A tube through `at`: `r` metres thick, or as much as `r` says at each share of the way. */
export function tube(at: readonly P3[], r: number | ((t: number) => number), c: Rgb | ((t: number) => Rgb), sides = 7, steps = at.length * 5): Geo {
  const path = new THREE.CatmullRomCurve3(at.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(path, steps, 1, sides, false);
  const [p, col] = [g.getAttribute('position'), new Float32Array(g.getAttribute('position').count * 3)];
  const [v, m] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i <= steps; i++) {
    path.getPointAt(i / steps, m);
    const k = typeof r === 'number' ? r : r(i / steps);
    const paint = typeof c === 'function' ? c(i / steps) : c;
    for (let j = 0; j <= sides; j++) {
      const n = i * (sides + 1) + j;
      v.fromBufferAttribute(p, n).sub(m).multiplyScalar(k).add(m);
      p.setXYZ(n, v.x, v.y, v.z);
      col.set(paint, n * 3);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return flat(laid(g));
}

/** A rope of two strands laid round each other, along `at`. */
export function cord(at: readonly P3[], r: number, c: Rgb = ROPE, turns = 9): Geo {
  const path = new THREE.CatmullRomCurve3(at.map((p) => new THREE.Vector3(...p)));
  const steps = Math.max(10, Math.round(turns * 5));
  const strands = [0, Math.PI].map((from) => {
    const frames = path.computeFrenetFrames(steps, false);
    const pts = Array.from({ length: steps + 1 }, (_, i): P3 => {
      const a = from + (i / steps) * turns * Math.PI * 2;
      const q = path.getPointAt(i / steps).addScaledVector(frames.normals[i]!, Math.cos(a) * r * 0.55).addScaledVector(frames.binormals[i]!, Math.sin(a) * r * 0.55);
      return [q.x, q.y, q.z];
    });
    return tube(pts, r * 0.62, scaleRgb(c, from ? 0.86 : 1), 5, steps);
  });
  return join(strands);
}

/** A chain hung from (x, y, z) down `long` metres, its links by turns across one another. */
export function chain(x: number, y: number, z: number, long: number, c: Rgb = IRON, link = 0.13, thick = 0.017): Geo {
  const n = Math.max(1, Math.round(long / (link * 0.78)));
  const step = long / n;
  return join(Array.from({ length: n }, (_, i) => {
    const g = new THREE.TorusGeometry(link * 0.36, thick, 5, 8).scale(1, 1.45, 1);
    if (i % 2) g.rotateY(Math.PI / 2);
    return flat(laid(tint(g.rotateY(0.12 * (own(i) - 0.5)).translate(x, y - (i + 0.5) * step, z), scaleRgb(c, 0.85 + 0.3 * own(i, 2)))));
  }));
}

/** The head of a rivet or a nail on a face that looks along (nx, ny, nz). */
export function stud(at: P3, out: P3, r: number, c: Rgb): Geo {
  const g = new THREE.SphereGeometry(r, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.6, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...out).normalize()));
  return flat(laid(tint(g.translate(...at), c)));
}

/** A flat shape of `points` (x, y), `thick` metres through about z 0, its edge broken. */
export function plate(points: readonly (readonly [number, number])[], thick: number, c: Rgb, holes: readonly (readonly (readonly [number, number])[])[] = [], bevel = thick * 0.3): Geo {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-4, thick - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 8 });
  return flat(laid(tint(g.translate(0, 0, -thick / 2 + bevel), c)));
}

/** The points of a circle, or of a part of one. */
export const ring = (r: number, n: number, from = 0, to = Math.PI * 2, x = 0, y = 0): [number, number][] =>
  Array.from({ length: n }, (_, i) => [x + Math.cos(from + ((to - from) * i) / (to - from >= Math.PI * 2 - 1e-6 ? n : n - 1)) * r, y + Math.sin(from + ((to - from) * i) / (to - from >= Math.PI * 2 - 1e-6 ? n : n - 1)) * r]);

const stuffs = new Map<string, THREE.ShaderMaterial>();
/** A material of the traps', made once. */
export function stuff(name: string, o: WorldMaterialOptions): THREE.ShaderMaterial {
  let m = stuffs.get(name);
  if (!m) stuffs.set(name, (m = createWorldMaterial({ seed: 11, vertexColors: true, vertexSnap: false, ...o })));
  return m;
}
export const METAL = (): THREE.ShaderMaterial => stuff('metal', { texture: 'cloth', neutralCloth: true, finish: 'metal' });
export const STONE = (): THREE.ShaderMaterial => stuff('stone', { texture: 'hewn', vary: 0.3 });
export const WOOD = (): THREE.ShaderMaterial => stuff('wood', { texture: 'wood', seed: 8 });
export const CLOTH = (): THREE.ShaderMaterial => stuff('cloth', { texture: 'cloth' });
export const PLAIN = (): THREE.ShaderMaterial => stuff('plain', { texture: 'cloth', neutralCloth: true });

/** A material of one trap's own whose light of itself changes (`uEmissive`); its owner lets it go. */
export const lightOf = (emissive: number, o: Partial<WorldMaterialOptions> = {}): THREE.ShaderMaterial => createWorldMaterial({ texture: 'cloth', neutralCloth: true, seed: 5, vertexColors: true, vertexSnap: false, emissive, ...o });

/** A mesh of the traps', that casts a shadow. */
export const mesh = (g: Geo, m: THREE.Material): THREE.Mesh => casting(new THREE.Mesh(g, m));

/** A sheet through four corners, `a` its colour toward the first two and `b` toward the last, seen from both sides. */
export function sheetOf(q: readonly [P3, P3, P3, P3], [a, b]: readonly [Rgb, Rgb]): Geo {
  const order = [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => [...q[i]!]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(order.length * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(order.flatMap((i) => [...(i < 2 ? a : b)]), 3));
  g.computeVertexNormals();
  return laid(g);
}

/**
 * What the built pieces of the Gorgon's, Martin's Beach's, Shub-Niggurath's and the Colossus's places share (2026-12-12; render/lore/shapes*.ts
 * of package PlacesB): a tube swept along a path with a girth that changes (a coil of hair, a rope, a root, a horn, a limb), a turned
 * solid, a fluted shaft, an oval body through rings set along any line, and `solid`, which makes one geometry of many parts with every
 * face its own points and its texture laid by where the face lies, a tile every two metres on every face (so no part of a piece is
 * drawn coarser than the rest, however it was stretched). Feet at the origin, y up. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tint } from '../meshKit';
import { moving, type Move } from '../motion';
import type { Rgb } from '../palette';

export type V3 = readonly [number, number, number];

/** A geometry's texture laid by where each of its faces lies: a tile every `metres` along the plane the face lies most in. The geometry is made unindexed. */
export function planar(geo: THREE.BufferGeometry, metres = 2, flat = false): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(name)) g.deleteAttribute(name);
  if (flat || !g.getAttribute('normal')) g.computeVertexNormals();
  const pos = g.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  const [a, b, c, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i + 2 < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    n.subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    const [nx, ny, nz] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    for (const [k, p] of [a, b, c].entries()) {
      const [u, v] = ny >= nx && ny >= nz ? [p.x, p.z] : nx >= nz ? [p.z, p.y] : [p.x, p.y];
      uv[(i + k) * 2] = u / metres;
      uv[(i + k) * 2 + 1] = v / metres;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Many tinted parts as one geometry, unindexed, its texture laid by `planar`. `flat`: every face shaded as a plane (cut stone, boards). `own`: each part's own texture kept (a tree's bark, which runs along its limbs). */
export function solid(parts: readonly THREE.BufferGeometry[], o: { metres?: number; flat?: boolean; own?: boolean } = {}): THREE.BufferGeometry {
  const kept = ['position', 'normal', 'color', ...(o.own ? ['uv'] : [])];
  const clean = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    for (const name of Object.keys(g.attributes)) if (!kept.includes(name)) g.deleteAttribute(name);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    return g;
  });
  const all = mergeGeometries(clean);
  return o.own ? all : planar(all, o.metres ?? 2, o.flat ?? false);
}

/** A tinted box, its middle at (x, y, z), turned `yaw` about the upright and tipped `pitch` about its own x before it is moved there. */
export function slab(w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb, yaw = 0, pitch = 0, roll = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  if (roll) g.rotateZ(roll);
  if (pitch) g.rotateX(pitch);
  if (yaw) g.rotateY(yaw);
  return tint(g.translate(x, y, z), c);
}

/** A solid turned about the upright from [radius, height] points, foot to top; an end whose radius is not 0 is closed flat. */
export function turned(points: readonly (readonly [number, number])[], sides: number, c: Rgb): THREE.BufferGeometry {
  const pts = [...points];
  if (pts[0]![0] > 1e-6) pts.unshift([0, pts[0]![1]]);
  if (pts[pts.length - 1]![0] > 1e-6) pts.push([0, pts[pts.length - 1]![1]]);
  return tint(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), sides), c);
}

/** A shaft of `flutes` hollows standing on `y0`: `r0` at its foot, `r1` at its top, with a swelling a third of the way up (the entasis). */
export function fluted(r0: number, r1: number, h: number, y0: number, flutes: number, c: Rgb, depth = 0.09): THREE.BufferGeometry {
  const rows = 6;
  const g = new THREE.CylinderGeometry(1, 1, h, flutes * 2, rows, false);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const rad = Math.hypot(x, z);
    if (rad < 1e-6) continue; // the caps' middles
    const t = y / h + 0.5;
    const ang = Math.atan2(z, x);
    const k = Math.round((ang / (Math.PI * 2)) * flutes * 2);
    const r = (r0 + (r1 - r0) * t + Math.sin(Math.PI * Math.min(1, t * 1.5)) * r0 * 0.025) * (((k % 2) + 2) % 2 ? 1 - depth : 1);
    pos.setXYZ(i, Math.cos(ang) * r, y, Math.sin(ang) * r);
  }
  g.computeVertexNormals();
  return tint(g.translate(0, y0 + h / 2, 0), c);
}

/**
 * A tube swept through `path` (a smooth curve through the points), `sides` round, its radius `r(t)` along it (t 0..1), closed at both
 * ends (to a point where the radius goes to nothing). `flat` < 1 squashes its section across the path's own side (a ribbon, a blade).
 * `along`: with a texture of its own that runs along it, two metres to a repeat, and draws in with its girth (`solid`'s `own`).
 */
export function tube(path: readonly V3[], r: number | ((t: number) => number), sides: number, c: Rgb, o: { steps?: number; flat?: number; tension?: number; along?: boolean } = {}): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', o.tension ?? 0.5);
  const steps = o.steps ?? Math.max(4, path.length * 4);
  const rad = typeof r === 'number' ? () => r : r;
  const pts: THREE.Vector3[] = [];
  const rings: THREE.Vector3[][] = [];
  let normal = new THREE.Vector3();
  let prev = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();
    if (i === 0) {
      const up = Math.abs(tan.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      normal = new THREE.Vector3().crossVectors(tan, up).normalize();
    } else { // carried along without twisting
      const axis = new THREE.Vector3().crossVectors(prev, tan);
      if (axis.lengthSq() > 1e-10) normal.applyAxisAngle(axis.normalize(), Math.acos(Math.min(1, Math.max(-1, prev.dot(tan)))));
    }
    prev = tan;
    const bin = new THREE.Vector3().crossVectors(tan, normal).normalize();
    const rr = Math.max(rad(t), 1e-4);
    pts.push(p);
    rings.push(Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2;
      return p.clone().addScaledVector(normal, Math.cos(a) * rr * (o.flat ?? 1)).addScaledVector(bin, Math.sin(a) * rr);
    }));
  }
  const pos: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3): void => void pos.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z);
  for (let i = 0; i < steps; i++) for (let k = 0; k < sides; k++) {
    const [a, b, cc, d] = [rings[i]![k]!, rings[i]![(k + 1) % sides]!, rings[i + 1]![(k + 1) % sides]!, rings[i + 1]![k]!];
    tri(a, b, cc);
    tri(a, cc, d);
  }
  for (let k = 0; k < sides; k++) {
    tri(pts[0]!, rings[0]![(k + 1) % sides]!, rings[0]![k]!);
    tri(pts[steps]!, rings[steps]![k]!, rings[steps]![(k + 1) % sides]!);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // smooth round the tube: each point's normal is from the path to it
  const nor = new Float32Array(pos.length);
  const at = new THREE.Vector3();
  const seg = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 3) {
    at.set(pos[i]!, pos[i + 1]!, pos[i + 2]!);
    let best = 0;
    let bd = Infinity;
    for (let j = 0; j <= steps; j++) { const d = at.distanceToSquared(pts[j]!); if (d < bd) { bd = d; best = j; } }
    seg.subVectors(at, pts[best]!);
    if (seg.lengthSq() < 1e-10) seg.copy(best === 0 ? curve.getTangent(0).negate() : curve.getTangent(1));
    seg.normalize();
    nor[i] = seg.x; nor[i + 1] = seg.y; nor[i + 2] = seg.z;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (o.along) { // a corner for each above, in their order
    const radii = pts.map((_, i) => Math.max(rad(i / steps), 1e-4));
    const round = (Math.PI * radii.reduce((s, x) => s + x, 0)) / radii.length;
    const far = [0];
    for (let i = 1; i <= steps; i++) far.push(far[i - 1]! + pts[i]!.distanceTo(pts[i - 1]!) / 2);
    const uv: number[] = [];
    const u = (k: number): number => (k / sides) * round;
    for (let i = 0; i < steps; i++) for (let k = 0; k < sides; k++) uv.push(u(k), far[i]!, u(k + 1), far[i]!, u(k + 1), far[i + 1]!, u(k), far[i]!, u(k + 1), far[i + 1]!, u(k), far[i + 1]!);
    const [foot, head] = [-radii[0]! / 2, far[steps]! + radii[steps]! / 2];
    for (let k = 0; k < sides; k++) uv.push(u(k + 0.5), foot, u(k + 1), 0, u(k), 0, u(k + 0.5), head, u(k), far[steps]!, u(k + 1), far[steps]!);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
  return ensureOutward(tint(g, c));
}

/** Turns over every face whose winding looks against its points' normals (a swept tube's frame may come out either way round). */
function ensureOutward(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const [pos, nor] = [g.getAttribute('position'), g.getAttribute('normal')];
  const [a, b, c, n, m] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let against = 0;
  const count = pos.count / 3;
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    n.subVectors(b, a).cross(m.subVectors(c, a));
    m.fromBufferAttribute(nor, i).add(new THREE.Vector3().fromBufferAttribute(nor, i + 1)).add(new THREE.Vector3().fromBufferAttribute(nor, i + 2));
    if (n.dot(m) < 0) against++;
  }
  if (against > count / 2) {
    const arr = pos.array as Float32Array;
    const na = nor.array as Float32Array;
    const col = g.getAttribute('color')?.array as Float32Array | undefined;
    const uv = g.getAttribute('uv')?.array as Float32Array | undefined;
    for (let i = 0; i < pos.count; i += 3) for (const [buf, n] of [[arr, 3], [na, 3], [col, 3], [uv, 2]] as const) {
      if (!buf) continue;
      for (let k = 0; k < n; k++) [buf[(i + 1) * n + k], buf[(i + 2) * n + k]] = [buf[(i + 2) * n + k]!, buf[(i + 1) * n + k]!];
    }
  }
  return g;
}

/** A ring of an oval body: its middle, its half breadth across (`rx`, along `side`) and its half height (`ry`). */
export interface Girth {
  at: V3;
  rx: number;
  ry: number;
}

/**
 * A body through `rings` set along any line (a couched beast's trunk, a neck, a paw): each ring an oval across the line's way, the
 * section squarer as `square` rises above 2 (2: an ellipse), `sides` round, closed at both ends. `up` is the way every ring's height looks.
 */
export function body(rings: readonly Girth[], sides: number, c: Rgb, square = 2.6, up: V3 = [0, 1, 0]): THREE.BufferGeometry {
  const e = 2 / square;
  const U = new THREE.Vector3(up[0], up[1], up[2]).normalize();
  const P = rings.map((r) => new THREE.Vector3(r.at[0], r.at[1], r.at[2]));
  const loops = rings.map((r, i) => {
    const tan = new THREE.Vector3().subVectors(P[Math.min(i + 1, P.length - 1)]!, P[Math.max(i - 1, 0)]!).normalize();
    const side = new THREE.Vector3().crossVectors(U, tan).normalize();
    const top = new THREE.Vector3().crossVectors(tan, side).normalize();
    return Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2 + Math.PI / sides;
      const [cs, sn] = [Math.cos(a), Math.sin(a)];
      return P[i]!.clone().addScaledVector(side, Math.sign(cs) * Math.abs(cs) ** e * r.rx).addScaledVector(top, Math.sign(sn) * Math.abs(sn) ** e * r.ry);
    });
  });
  const pos: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3): void => void pos.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z);
  for (let i = 0; i + 1 < loops.length; i++) for (let k = 0; k < sides; k++) {
    const [a, b, cc, d] = [loops[i]![k]!, loops[i]![(k + 1) % sides]!, loops[i + 1]![(k + 1) % sides]!, loops[i + 1]![k]!];
    tri(a, b, cc);
    tri(a, cc, d);
  }
  const last = loops.length - 1;
  for (let k = 0; k < sides; k++) {
    tri(P[0]!, loops[0]![(k + 1) % sides]!, loops[0]![k]!);
    tri(P[last]!, loops[last]![k]!, loops[last]![(k + 1) % sides]!);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // which way round it came out depends on the line's way: make its faces look away from its own middle line
  const nor = g.getAttribute('normal');
  const p = g.getAttribute('position');
  let against = 0;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    v.fromBufferAttribute(p, i);
    let best = P[0]!;
    let bd = Infinity;
    for (const q of P) { const d = v.distanceToSquared(q); if (d < bd) { bd = d; best = q; } }
    v.sub(best);
    if (v.x * nor.getX(i) + v.y * nor.getY(i) + v.z * nor.getZ(i) < 0) against++;
  }
  if (against > p.count / 6) {
    const arr = p.array as Float32Array;
    for (let i = 0; i < p.count; i += 3) for (let k = 0; k < 3; k++) [arr[(i + 1) * 3 + k], arr[(i + 2) * 3 + k]] = [arr[(i + 2) * 3 + k]!, arr[(i + 1) * 3 + k]!];
    g.computeVertexNormals();
  }
  return tint(g, c);
}

/** A lump of stone or flesh: a ball `r` across made uneven by `rough`, squashed to (sx, sy, sz), at (x, y, z). */
export function lumpAt(r: number, x: number, y: number, z: number, c: Rgb, scale: V3 = [1, 1, 1], salt = 1, rough = 0.18, detail = 1): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const [px, py, pz] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const s = Math.sin(Math.round(px * 997) * 12.9898 + Math.round(py * 997) * 78.233 + Math.round(pz * 997) * 37.719 + salt * 4.1414) * 43758.5453;
    const k = 1 + (s - Math.floor(s) - 0.5) * 2 * rough;
    pos.setXYZ(i, px * k * scale[0], py * k * scale[1], pz * k * scale[2]);
  }
  g.computeVertexNormals();
  return tint(g.translate(x, y, z), c);
}

/** A number in [0, 1) from a seed and an index, the same every time. */
export const pick = (seed: number, i: number): number => {
  const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** Darkens a geometry's colours toward `k` of themselves below `y`, over `fade` metres (soot at a wall's head, damp at its foot, by the sign of `fade`). */
export function shadeBy(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => number): THREE.BufferGeometry {
  const [pos, col] = [g.getAttribute('position'), g.getAttribute('color')];
  for (let i = 0; i < pos.count; i++) {
    const k = f(pos.getX(i), pos.getY(i), pos.getZ(i));
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
  }
  return g;
}

/**
 * Many parts that move of themselves (render/motion.ts), each about its own pivot, as one geometry: every point carries its own part's
 * motion, so a hundred strands of moss each swinging from where it hangs are one draw. Each part is tinted already; its texture is laid
 * by `planar`. Never merge the result with what stands still.
 */
export function movers(parts: readonly { geo: THREE.BufferGeometry; move: Move }[], metres = 2): THREE.BufferGeometry {
  return mergeGeometries(parts.map(({ geo, move }) => moving(planar(geo, metres), move)));
}

/** Bends a geometry's points by `f(x, y, z)` → [dx, dy, dz] (a sag, a lean, a twist), its normals made again. */
export function bend(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => readonly [number, number, number]): THREE.BufferGeometry {
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const [dx, dy, dz] = f(x, y, z);
    pos.setXYZ(i, x + dx, y + dy, z + dz);
  }
  g.computeVertexNormals();
  return g;
}

/** A flat shape in the x-y plane (points [x, y], counter-clockwise) pushed `depth` along z from `z0`: a pediment's tympanum, a gable, a slab with a ragged edge. */
export function plate(pts: readonly (readonly [number, number])[], depth: number, z0: number, c: Rgb): THREE.BufferGeometry {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return tint(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, z0), c);
}

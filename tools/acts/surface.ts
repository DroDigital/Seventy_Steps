/**
 * What there is to draw of a figure on the light table (tools/act_sheet.mjs): its one skin, laid on its joints as the vertex stage does it (render/shaders/skin.ts,
 * by dual quaternions, from the very numbers the game writes for the graphics card: render/figureBones.ts), and every other mesh that hangs on it and
 * is seen. Places are in the world, less `origin`. Development only.
 */

import * as THREE from 'three';
import type { Figure } from '../../src/render/figures';
import { writeBones } from '../../src/render/figureBones';
import type { FigureSkin } from '../../src/render/figureSkin';
import { BONE_FLOATS } from '../../src/render/figureSkinMath';

/** Which part of a body a point is. */
export const PART = { trunk: 0, head: 1, legs: 2, foreR: 3, foreL: 4, handR: 5, handL: 6, cloth: 7, upper: 8 } as const;
/** A colour for each of them (`--parts`). */
export const PART_COLOURS = [[92, 92, 92], [200, 200, 120], [60, 60, 140], [255, 120, 0], [0, 120, 255], [255, 70, 70], [70, 255, 255], [44, 44, 44], [122, 62, 62]] as const;

export interface Piece {
  name: string;
  mesh: THREE.Mesh;
  body: boolean; // the body's own skin, or something it wears, holds or sits on
  n: number; // points
  index: ArrayLike<number>;
  uv: Float32Array; // as the texture has them
  color: Float32Array;
  picture: { data: Uint8Array; w: number; h: number } | null;
  parts: Uint8Array | null; // of the body: PART by point
  at: Float32Array; // now, in the world, less the origin
  normal: Float32Array;
  double: boolean;
  glow: number;
}

interface Skinned extends Piece {
  skin: FigureSkin;
  rest: Float32Array;
  restNormal: Float32Array;
  bone: Uint16Array; // (the investigator has more than two hundred and fifty-six of them, sleeves and all)
  weight: Float32Array;
  bones: Float32Array;
}

const seen = (o: THREE.Object3D, root: THREE.Object3D): boolean => {
  for (let p: THREE.Object3D | null = o; p; p = p === root ? null : p.parent) if (!p.visible) return false;
  return true;
};

const floats = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, width: number): Float32Array => {
  const out = new Float32Array(a.count * width);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) out[i * width + k] = a.getComponent(i, k);
  return out;
};

function partOf(name: string): number {
  if (/^(hand|palm|thumb|index|middle|ring|little)/.test(name)) return name.includes('R') ? PART.handR : PART.handL;
  if (/^(elbow|forearm)/.test(name)) return name.includes('R') ? PART.foreR : PART.foreL;
  if (/^(arm|sleeve)/.test(name)) return PART.upper; // (the cloth of his sleeves has points of its own: render/sleeveRig.ts)
  if (/^(head|hat)/.test(name)) return PART.head;
  if (/^(leg|knee|foot)/.test(name)) return PART.legs;
  if (/^(skirt|scarf|shawl)/.test(name)) return PART.cloth;
  return PART.trunk;
}

/** Everything a figure is drawn from, found once; `place` lays it as the figure is posed now. */
export class Surface {
  private skinned: Skinned[] = [];
  private known = new Map<THREE.Mesh, Piece>();
  /** What is seen of it now. */
  pieces: Piece[] = [];

  constructor(readonly figure: Figure, private readonly far = false) {}

  private piece(mesh: THREE.Mesh): Piece {
    const before = this.known.get(mesh);
    if (before) return before;
    const geo = mesh.geometry;
    const material = mesh.material as THREE.ShaderMaterial;
    const n = geo.getAttribute('position').count;
    const map = material.uniforms?.uMap?.value as THREE.DataTexture | undefined;
    const image = map?.image as { data: Uint8Array; width: number; height: number } | undefined;
    const uvs = geo.getAttribute('uv') ? floats(geo.getAttribute('uv'), 2) : new Float32Array(n * 2);
    const scale = material.uniforms?.uUvScale?.value as THREE.Vector2 | undefined;
    if (scale) for (let i = 0; i < n; i++) [uvs[i * 2], uvs[i * 2 + 1]] = [uvs[i * 2]! * scale.x, uvs[i * 2 + 1]! * scale.y];
    const skin = this.figure.skin && (mesh === this.figure.skin.mesh || /^skin\d$/.test(mesh.name)) ? this.figure.skin : undefined;
    const piece: Piece = {
      name: mesh.name || mesh.parent?.name || '',
      mesh, body: !!skin, n,
      index: geo.index ? geo.index.array : Uint32Array.from({ length: n }, (_, i) => i),
      uv: uvs,
      color: geo.getAttribute('color') ? floats(geo.getAttribute('color'), 3) : new Float32Array(n * 3).fill(1),
      picture: image?.data ? { data: image.data, w: image.width, h: image.height } : null,
      parts: null,
      at: new Float32Array(n * 3),
      normal: new Float32Array(n * 3),
      double: material.side === THREE.DoubleSide,
      glow: Number(material.userData?.emissive ?? 0),
    };
    if (skin) {
      const s = piece as Skinned;
      s.skin = skin;
      s.rest = floats(geo.getAttribute('position'), 3);
      s.restNormal = floats(geo.getAttribute('normal'), 3);
      s.bone = Uint16Array.from(floats(geo.getAttribute('aSkinIndex'), 4), (b) => Math.max(0, b));
      s.weight = floats(geo.getAttribute('aSkinWeight'), 4);
      s.bones = new Float32Array(skin.names.length * BONE_FLOATS);
      const parts = skin.names.map(partOf);
      s.parts = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        let best = 0;
        for (let k = 1; k < 4; k++) if (s.weight[i * 4 + k]! > s.weight[i * 4 + best]!) best = k;
        s.parts[i] = parts[s.bone[i * 4 + best]!]!;
      }
      this.skinned.push(s);
    }
    this.known.set(mesh, piece);
    return piece;
  }

  /** The figure as it is posed now. */
  place(origin: { x: number; y: number; z: number }): Piece[] {
    const { figure: f } = this;
    f.root.updateMatrixWorld(true);
    this.pieces = [];
    const walk = (o: THREE.Object3D): void => {
      if (!o.visible) return;
      if (o instanceof THREE.LOD) { // (near by, or as from fourteen metres on)
        const level = o.levels[this.far ? Math.min(1, o.levels.length - 1) : 0];
        if (level) for (const c of [level.object]) this.take(c, origin);
        return;
      }
      if (o instanceof THREE.Mesh) this.take(o, origin);
      for (const c of o.children) walk(c);
    };
    walk(f.root);
    return this.pieces;
  }

  private take(o: THREE.Object3D, origin: { x: number; y: number; z: number }): void {
    if (!(o instanceof THREE.Mesh)) return;
    const material = o.material as THREE.ShaderMaterial;
    if (!material.uniforms?.uMap || material.visible === false || material.colorWrite === false) return; // (a shadow's stand-in, a mark)
    const p = this.piece(o);
    if (p.body) layBody(p as Skinned, this.figure.root, origin);
    else layThing(p, origin);
    this.pieces.push(p);
  }
}

/** Whether something of a figure is seen as it is posed. */
export const isSeen = (f: Figure, o: THREE.Object3D): boolean => seen(o, f.root);

const m3 = new THREE.Matrix3();

function layThing(p: Piece, origin: { x: number; y: number; z: number }): void {
  const [pos, nor] = [p.mesh.geometry.getAttribute('position'), p.mesh.geometry.getAttribute('normal')];
  const e = p.mesh.matrixWorld.elements;
  const n = m3.getNormalMatrix(p.mesh.matrixWorld).elements;
  for (let i = 0; i < p.n; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    p.at[i * 3] = e[0]! * x + e[4]! * y + e[8]! * z + e[12]! - origin.x;
    p.at[i * 3 + 1] = e[1]! * x + e[5]! * y + e[9]! * z + e[13]! - origin.y;
    p.at[i * 3 + 2] = e[2]! * x + e[6]! * y + e[10]! * z + e[14]! - origin.z;
    const [a, b, c] = nor ? [nor.getX(i), nor.getY(i), nor.getZ(i)] : [0, 1, 0];
    const [u, v, w] = [n[0]! * a + n[3]! * b + n[6]! * c, n[1]! * a + n[4]! * b + n[7]! * c, n[2]! * a + n[5]! * b + n[8]! * c];
    const l = Math.hypot(u, v, w) || 1;
    p.normal[i * 3] = u / l;
    p.normal[i * 3 + 1] = v / l;
    p.normal[i * 3 + 2] = w / l;
  }
}

/** The shader's `skinBlend`, by dual quaternions, for every point (render/figureSkinMath.ts `skinPoint`, unrolled: that one makes an array for each step of each point). */
function layBody(p: Skinned, root: THREE.Object3D, origin: { x: number; y: number; z: number }): void {
  const { bones: B, bone, weight, rest, restNormal, at, normal } = p;
  writeBones(p.skin, B);
  const e = root.matrixWorld.elements;
  const n = m3.getNormalMatrix(root.matrixWorld).elements;
  for (let i = 0; i < p.n; i++) {
    let r0 = 0, r1 = 0, r2 = 0, r3 = 0, d0 = 0, d1 = 0, d2 = 0, d3 = 0;
    for (let k = 0; k < 4; k++) {
      const w = weight[i * 4 + k]!;
      if (!(w > 0)) continue;
      const o = bone[i * 4 + k]! * BONE_FLOATS;
      let x = B[o]!, y = B[o + 1]!, z = B[o + 2]!, q = B[o + 3]!;
      const a = B[o + 4]!, b = B[o + 5]!, c = B[o + 6]!;
      if (x * r0 + y * r1 + z * r2 + q * r3 < 0) (x = -x, y = -y, z = -z, q = -q);
      r0 += w * x; r1 += w * y; r2 += w * z; r3 += w * q;
      const h = 0.5 * w;
      d0 += h * (a * q + b * z - c * y);
      d1 += h * (b * q + c * x - a * z);
      d2 += h * (c * q + a * y - b * x);
      d3 -= h * (a * x + b * y + c * z);
    }
    const l = Math.max(Math.sqrt(r0 * r0 + r1 * r1 + r2 * r2 + r3 * r3), 1e-5);
    r0 /= l; r1 /= l; r2 /= l; r3 /= l; d0 /= l; d1 /= l; d2 /= l; d3 /= l;
    const x = rest[i * 3]!, y = rest[i * 3 + 1]!, z = rest[i * 3 + 2]!;
    let u = r1 * z - r2 * y + r3 * x, v = r2 * x - r0 * z + r3 * y, w = r0 * y - r1 * x + r3 * z;
    const fx = x + 2 * (r1 * w - r2 * v) + 2 * (r3 * d0 - d3 * r0 + r1 * d2 - r2 * d1);
    const fy = y + 2 * (r2 * u - r0 * w) + 2 * (r3 * d1 - d3 * r1 + r2 * d0 - r0 * d2);
    const fz = z + 2 * (r0 * v - r1 * u) + 2 * (r3 * d2 - d3 * r2 + r0 * d1 - r1 * d0);
    at[i * 3] = e[0]! * fx + e[4]! * fy + e[8]! * fz + e[12]! - origin.x;
    at[i * 3 + 1] = e[1]! * fx + e[5]! * fy + e[9]! * fz + e[13]! - origin.y;
    at[i * 3 + 2] = e[2]! * fx + e[6]! * fy + e[10]! * fz + e[14]! - origin.z;
    const nx = restNormal[i * 3]!, ny = restNormal[i * 3 + 1]!, nz = restNormal[i * 3 + 2]!;
    u = r1 * nz - r2 * ny + r3 * nx; v = r2 * nx - r0 * nz + r3 * ny; w = r0 * ny - r1 * nx + r3 * nz;
    const gx = nx + 2 * (r1 * w - r2 * v), gy = ny + 2 * (r2 * u - r0 * w), gz = nz + 2 * (r0 * v - r1 * u);
    const [a, b, c] = [n[0]! * gx + n[3]! * gy + n[6]! * gz, n[1]! * gx + n[4]! * gy + n[7]! * gz, n[2]! * gx + n[5]! * gy + n[8]! * gz];
    const s = Math.hypot(a, b, c) || 1;
    normal[i * 3] = a / s;
    normal[i * 3 + 1] = b / s;
    normal[i * 3 + 2] = c / s;
  }
}

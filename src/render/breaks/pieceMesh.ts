/**
 * The meshes of a thing's pieces (docs/IMPACT.md §5): every piece's triangles in one mesh to each material the thing is drawn with, in the
 * world's own axes, so that thirty boards cost the draws of the one crate they were. Each piece is moved by its own place and turn
 * (`pose`); what lies still is not written again. The materials are the thing's own, and so are its shadows. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { casting } from '../moonShadow';
import { CORNER } from './cut';
import type { Piece } from './comeApart';

export interface Turn { x: number; y: number; z: number; w: number }

/** A piece's middle in the world, and its triangles about it. */
interface Laid { mesh: number; from: number; at: Float32Array; nor: Float32Array }

export interface PieceMeshes {
  readonly meshes: THREE.Mesh[];
  /** Where each piece's middle was in the whole thing. */
  readonly middles: readonly V3[];
  /** Sets a piece's middle and its turn about it. `flush` when all are set. */
  pose(piece: number, at: V3, q: Turn): void;
  flush(): void;
  dispose(): void;
}

/** The middle of a piece's corners, in the thing's own frame. */
export function middleOf(p: Piece): [number, number, number] {
  const [min, max] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (const h of p.hulls) for (let k = 0; k < h.length; k++) {
    min[k % 3] = Math.min(min[k % 3], h[k]);
    max[k % 3] = Math.max(max[k % 3], h[k]);
  }
  return [0, 1, 2].map((a) => (min[a] + max[a]) / 2) as [number, number, number];
}

/** The pieces of a thing at `at`, turned by `yaw`, drawn as `drawn` (the meshes it is drawn in, by the pieces' `of`) are; `casts` says which of those a body of shadows went with. */
export function layPieces(pieces: readonly Piece[], drawn: readonly THREE.Mesh[], at: V3, yaw: number, casts: (of: number) => boolean = () => false): PieceMeshes {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const mids = pieces.map(middleOf);
  const middles = mids.map(([x, y, z]) => ({ x: at.x + x * c + z * s, y: at.y + y, z: at.z - x * s + z * c }));
  const ofs = [...new Set(pieces.flatMap((p) => p.parts.map((q) => q.of)))];
  const meshes = ofs.map((of) => {
    const corners = pieces.reduce((n, p) => n + p.parts.reduce((m, q) => m + (q.of === of ? q.tris.length / CORNER : 0), 0), 0);
    const geo = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(corners * size), size));
    const made = drawn[of].material;
    const mesh = new THREE.Mesh(geo, Array.isArray(made) ? made[0] : made); // (a long mesh has its one material in a list, for the runs it is drawn by: render/streamCulling.ts)
    mesh.layers.mask = drawn[of].layers.mask;
    if (casts(of)) casting(mesh);
    mesh.renderOrder = drawn[of].renderOrder;
    mesh.name = 'Pieces';
    mesh.matrixAutoUpdate = false;
    return mesh;
  });
  const next = ofs.map(() => 0);
  const laid: Laid[][] = pieces.map((p, i) => p.parts.map((q) => {
    const m = ofs.indexOf(q.of);
    const n = q.tris.length / CORNER;
    const from = next[m];
    next[m] += n;
    const [pts, nor] = [new Float32Array(n * 3), new Float32Array(n * 3)];
    const [uv, col] = [meshes[m].geometry.getAttribute('uv').array, meshes[m].geometry.getAttribute('color').array] as Float32Array[];
    for (let k = 0; k < n; k++) {
      const t = k * CORNER;
      const [x, y, z] = [q.tris[t] - mids[i][0], q.tris[t + 1] - mids[i][1], q.tris[t + 2] - mids[i][2]];
      const o = k * 3;
      pts[o] = x * c + z * s;
      pts[o + 1] = y;
      pts[o + 2] = z * c - x * s;
      nor[o] = q.tris[t + 3] * c + q.tris[t + 5] * s;
      nor[o + 1] = q.tris[t + 4];
      nor[o + 2] = q.tris[t + 5] * c - q.tris[t + 3] * s;
      for (let a = 0; a < 2; a++) uv[(from + k) * 2 + a] = q.tris[t + 6 + a];
      for (let a = 0; a < 3; a++) col[(from + k) * 3 + a] = q.tris[t + 8 + a];
    }
    return { mesh: m, from, at: pts, nor };
  }));

  const pose = (i: number, p: V3, q: Turn): void => {
    const [xx, yy, zz, xy, xz, yz, wx, wy, wz] = [q.x * q.x, q.y * q.y, q.z * q.z, q.x * q.y, q.x * q.z, q.y * q.z, q.w * q.x, q.w * q.y, q.w * q.z];
    const [m00, m01, m02] = [1 - 2 * (yy + zz), 2 * (xy - wz), 2 * (xz + wy)];
    const [m10, m11, m12] = [2 * (xy + wz), 1 - 2 * (xx + zz), 2 * (yz - wx)];
    const [m20, m21, m22] = [2 * (xz - wy), 2 * (yz + wx), 1 - 2 * (xx + yy)];
    for (const l of laid[i]) {
      const [pos, nor] = [meshes[l.mesh].geometry.getAttribute('position').array, meshes[l.mesh].geometry.getAttribute('normal').array] as Float32Array[];
      for (let k = 0, o = l.from * 3; k < l.at.length; k += 3, o += 3) {
        const x = l.at[k];
        const y = l.at[k + 1];
        const z = l.at[k + 2];
        const a = l.nor[k];
        const b = l.nor[k + 1];
        const d = l.nor[k + 2];
        pos[o] = p.x + m00 * x + m01 * y + m02 * z;
        pos[o + 1] = p.y + m10 * x + m11 * y + m12 * z;
        pos[o + 2] = p.z + m20 * x + m21 * y + m22 * z;
        nor[o] = m00 * a + m01 * b + m02 * d;
        nor[o + 1] = m10 * a + m11 * b + m12 * d;
        nor[o + 2] = m20 * a + m21 * b + m22 * d;
      }
    }
  };
  const flush = (): void => {
    for (const m of meshes) {
      m.geometry.getAttribute('position').needsUpdate = true;
      m.geometry.getAttribute('normal').needsUpdate = true;
      m.geometry.computeBoundingSphere();
    }
  };
  middles.forEach((m, i) => pose(i, m, { x: 0, y: 0, z: 0, w: 1 }));
  flush();
  return {
    meshes, middles, pose, flush,
    dispose() {
      for (const m of meshes) m.geometry.dispose(); // (its materials are the thing's, and the world's)
    },
  };
}

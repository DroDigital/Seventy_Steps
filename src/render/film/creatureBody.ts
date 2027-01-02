/**
 * One of the game's own creatures in a film (2026-12-26): its baked model (docs/CREATURE_MODELS.md, the finest cut), stood by its own clips and carried point by point here instead of in a shader, so that
 * it can wear a film's material, threads and all, and is in every map and mirror a film has as the room is. A mesh to each part it names. Render only.
 */

import * as THREE from 'three';
import { GRAIN, type FineLook, type GrainName } from '../../data/filmMatter';
import { pageTexture } from '../models/modelBatch';
import { loadedModel } from '../models/modelLoad';
import { boneMatrices, createPose, createScratch, mixPose, sampleClip } from '../models/modelPose';
import type { Rgb } from '../palette';
import { fineMaterial } from './fine';
import { casts } from './setKit';

/** A clip of the creature's own, and the frame it is at (sixty a second). */
export type Moment = readonly [clip: string, frame: number];

export interface CreatureBody {
  readonly root: THREE.Group;
  readonly parts: Readonly<Record<string, THREE.Mesh>>;
  /** Stands it as `a` has it, `k` of the way to `b`. */
  stand(a: Moment, b?: Moment, k?: number): void;
  /** Where one of its anchors is now, in its own space. */
  at(anchor: string, into: THREE.Vector3): THREE.Vector3;
  dispose(): void;
}

/** How many metres of it the breadth of its page is, on the whole. */
function breadthOf(pos: Float32Array, uv: Uint16Array, index: Uint16Array): number {
  let [skin, page] = [0, 0];
  const [a, b, c, u, v] = Array.from({ length: 5 }, () => new THREE.Vector3());
  for (let i = 0; i < index.length; i += 3) {
    const [p, q, r] = [index[i], index[i + 1], index[i + 2]];
    a.fromArray(pos, p * 3);
    skin += u.crossVectors(b.fromArray(pos, q * 3).sub(a), c.fromArray(pos, r * 3).sub(a)).length();
    a.set(uv[p * 2], uv[p * 2 + 1], 0);
    page += v.crossVectors(b.set(uv[q * 2], uv[q * 2 + 1], 0).sub(a), c.set(uv[r * 2], uv[r * 2 + 1], 0).sub(a)).length();
  }
  return Math.sqrt(skin / Math.max(page, 1)) * 65535;
}

/** `near`: the stuff it is of, from a hand's breadth (data/filmMatter.ts), its slope and its light and dark; `worn`: what a place on it, as it rests, has of its colour. */
export function creatureBody(id: string, near: readonly [GrainName, number, number], more: Partial<FineLook> = {}, worn: (x: number, y: number, z: number) => Rgb = () => [1, 1, 1]): CreatureBody {
  const model = loadedModel(id);
  if (!model) throw new Error(`the film's ${id} has not been read`);
  const lod = model.lods[0];
  const n = lod.verts;
  const attribute = (size: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(n * size), size);
  const [pos, nrm, uv, colour] = [attribute(3), attribute(3), attribute(2), attribute(3)];
  for (let i = 0; i < n; i++) {
    uv.setXY(i, lod.uv[i * 2] / 65535, lod.uv[i * 2 + 1] / 65535);
    const shade = 0.35 + 0.65 * (lod.ao[i] / 255);
    const [r, g, b] = worn(lod.pos[i * 3], lod.pos[i * 3 + 1], lod.pos[i * 3 + 2]);
    colour.setXYZ(i, r * shade, g * shade, b * shade);
  }
  const wide = breadthOf(lod.pos, lod.uv, lod.index);
  const page = pageTexture(model, model.skins.base[0], 'bilinear');
  page.anisotropy = 16;
  const material = fineMaterial('sheeting', { near, ...more });
  const plain = new THREE.DataTexture(new Uint8Array([128, 128, 90, 255]), 1, 1);
  plain.needsUpdate = true;
  material.uniforms.uMap.value = page;
  material.uniforms.uMap2.value = plain;
  material.uniforms.uUvScale.value.set(1, 1);
  material.uniforms.uGrain.value.x = wide / GRAIN[near[0]].metres;
  const root = new THREE.Group();
  const parts: Record<string, THREE.Mesh> = {};
  model.parts.forEach((part, k) => {
    const faces: number[] = [];
    for (let i = 0; i < lod.index.length; i += 3) if (lod.part[lod.index[i]] === k) faces.push(lod.index[i], lod.index[i + 1], lod.index[i + 2]);
    if (!faces.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', pos).setAttribute('normal', nrm).setAttribute('uv', uv).setAttribute('color', colour).setIndex(faces);
    const mesh = casts(new THREE.Mesh(geo, material));
    mesh.frustumCulled = false; // (its box is that of the last moment)
    root.add((parts[part.name] = mesh));
  });
  const bones = model.bones.length;
  const [first, second, scratch, rows] = [createPose(bones), createPose(bones), createScratch(bones), new Float32Array(bones * 12)];
  const sample = ([clip, frame]: Moment, into: typeof first): void => sampleClip(model.clips.get(clip)!, frame, into);
  return {
    root,
    parts,
    stand(a, b, k = 0) {
      sample(a, first);
      if (b && k > 0) {
        sample(b, second);
        mixPose(first, second, k, first);
      }
      boneMatrices(model, first, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, rows, 0);
      const m = new Float32Array(12);
      for (let i = 0; i < n; i++) {
        m.fill(0);
        for (let w = 0; w < 4; w++) {
          const share = lod.weights[i * 4 + w] / 255;
          if (!share) continue;
          const o = lod.bones[i * 4 + w] * 12;
          for (let j = 0; j < 12; j++) m[j] += share * rows[o + j];
        }
        const [x, y, z] = [lod.pos[i * 3], lod.pos[i * 3 + 1], lod.pos[i * 3 + 2]];
        pos.setXYZ(i, m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]);
        const [nx, ny, nz] = [lod.nrm[i * 4], lod.nrm[i * 4 + 1], lod.nrm[i * 4 + 2]];
        const [ax, ay, az] = [m[0] * nx + m[1] * ny + m[2] * nz, m[4] * nx + m[5] * ny + m[6] * nz, m[8] * nx + m[9] * ny + m[10] * nz];
        const long = Math.hypot(ax, ay, az) || 1;
        nrm.setXYZ(i, ax / long, ay / long, az / long);
      }
      pos.needsUpdate = nrm.needsUpdate = true;
    },
    at(anchor, into) {
      const { bone, at } = model.anchors.find((a) => a.name === anchor)!;
      const o = bone * 12;
      const row = (r: number): number => rows[o + r * 4] * at[0] + rows[o + r * 4 + 1] * at[1] + rows[o + r * 4 + 2] * at[2] + rows[o + r * 4 + 3];
      return into.set(row(0), row(1), row(2));
    },
    dispose() {
      for (const mesh of Object.values(parts)) mesh.geometry.dispose();
      page.dispose();
      plain.dispose();
    },
  };
}

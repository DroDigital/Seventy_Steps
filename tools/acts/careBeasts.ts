/** Creatures on the light table of the care's scenes (tools/acts/careTable.ts): their own files' clips, played by the frame and skinned here as the vertex stage does it. Development only. */

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { capForm, capWay, skullForm, type CapWay } from '../../src/render/careActs/hats';
import { parseModel, type CreatureModel } from '../../src/render/models/modelFormat';
import { morphOffsets } from '../../src/render/models/modelMorphs';
import { boneMatrices, createPose, createScratch, sampleClip } from '../../src/render/models/modelPose';
import type { Piece } from './surface';

interface Beast {
  model: CreatureModel;
  clip: string;
  at: number; // the frame of it
  mats: Float32Array;
  morphs: Float32Array[]; // what each morph gives every vertex...
  weights: Float32Array; // ...and how far each is on
  piece: Piece;
}

export class Beasts {
  private readonly all = new Map<string, Beast>();
  get names(): Iterable<string> {
    return this.all.keys();
  }

  async add(name: string, asset: string, base: string): Promise<void> {
    const b = readFileSync(`${base}/creatures/models/${asset}.s7m`);
    const model = parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    const lod = model.lods[0]!;
    const page = model.pages[0]!;
    const n = lod.verts;
    const rgba = page.rgba;
    const piece: Piece = {
      name: asset, mesh: null as unknown as THREE.Mesh, body: false, n, index: lod.index, uv: Float32Array.from({ length: n * 2 }, (_, i) => lod.uv[i]! / 65535),
      color: Float32Array.from({ length: n * 3 }, (_, i) => lod.ao[Math.floor(i / 3)]! / 255), picture: { data: rgba, w: page.size, h: page.size }, parts: null, at: new Float32Array(n * 3), normal: new Float32Array(n * 3), double: false, glow: 0,
    };
    this.all.set(name, { model, clip: 'idle', at: 0, mats: new Float32Array(model.bones.length * 12), morphs: morphOffsets(model, 0), weights: new Float32Array(16), piece });
  }

  /** `clip` at its frame `at` from now on. */
  play(name: string, clip: string, at: number): void {
    const b = this.all.get(name)!;
    if (!b.model.clips.has(clip)) throw new Error(`${name} has no clip ${clip}: ${[...b.model.clips.keys()].join(' ')}`);
    [b.clip, b.at] = [clip, at];
  }

  pose(name: string, tr: { pos: { x: number; y: number; z: number }; yaw: number }, _t: number): void {
    const b = this.all.get(name)!;
    const pose = createPose(b.model.bones.length);
    const clip = b.model.clips.get(b.clip)!;
    sampleClip(clip, clip.loop ? b.at % clip.frames : Math.min(b.at, clip.frames), pose);
    b.weights.set(pose.morph);
    boneMatrices(b.model, pose, { ...tr.pos, yaw: tr.yaw, scale: 1 }, createScratch(b.model.bones.length), b.mats, 0);
  }

  /** The cap that is off somebody's head (src/render/careActs/hats.ts). */
  caps(of: (name: string) => { pos: { x: number; y: number; z: number }; yaw: number }, zero: THREE.Vector3): Piece[] {
    const out: Piece[] = [];
    for (const [name, { model, clip, at }] of this.all) {
      if (clip !== 'hybrid_hat') continue;
      this.way ??= capWay(model);
      this.form ??= { cap: capForm(model), head: skullForm(model) };
      const both = this.way(at);
      if (!both) continue;
      const tr = of(name);
      for (const what of ['cap', 'head'] as const) {
        const g = this.form[what].clone().applyMatrix4(new THREE.Matrix4().makeRotationY(tr.yaw).setPosition(tr.pos.x - zero.x, tr.pos.y - zero.y, tr.pos.z - zero.z).multiply(both[what]));
        const n = g.getAttribute('position').count;
        const take = (k: string): Float32Array => Float32Array.from(g.getAttribute(k).array);
        out.push({ name: what, mesh: null as unknown as THREE.Mesh, body: false, n, index: Array.from({ length: n }, (_, i) => i) as unknown as Piece['index'], uv: take('uv'), color: take('color').map((c) => c / 1.9), picture: null, parts: null, at: take('position'), normal: take('normal'), double: true, glow: 0 });
      }
    }
    return out;
  }
  private way?: (frame: number) => CapWay | null;
  private form?: { cap: THREE.BufferGeometry; head: THREE.BufferGeometry };

  pieces(zero: THREE.Vector3): Piece[] {
    return [...this.all.values()].map(({ model, mats, piece, morphs, weights }) => {
      const lod = model.lods[0]!;
      for (let i = 0; i < piece.n; i++) {
        let [x, y, z, a, b, c] = [0, 0, 0, 0, 0, 0];
        const [px, py, pz] = [0, 1, 2].map((k) => morphs.reduce((sum, m, j) => sum + weights[j]! * m[i * 3 + k]!, lod.pos[i * 3 + k]!)) as [number, number, number];
        const [nx, ny, nz] = [lod.nrm[i * 4]! / 127, lod.nrm[i * 4 + 1]! / 127, lod.nrm[i * 4 + 2]! / 127];
        for (let k = 0; k < 4; k++) {
          const w = lod.weights[i * 4 + k]! / 255;
          if (!w) continue;
          const o = lod.bones[i * 4 + k]! * 12;
          x += w * (mats[o]! * px + mats[o + 1]! * py + mats[o + 2]! * pz + mats[o + 3]!);
          y += w * (mats[o + 4]! * px + mats[o + 5]! * py + mats[o + 6]! * pz + mats[o + 7]!);
          z += w * (mats[o + 8]! * px + mats[o + 9]! * py + mats[o + 10]! * pz + mats[o + 11]!);
          a += w * (mats[o]! * nx + mats[o + 1]! * ny + mats[o + 2]! * nz);
          b += w * (mats[o + 4]! * nx + mats[o + 5]! * ny + mats[o + 6]! * nz);
          c += w * (mats[o + 8]! * nx + mats[o + 9]! * ny + mats[o + 10]! * nz);
        }
        piece.at.set([x - zero.x, y - zero.y, z - zero.z], i * 3);
        piece.normal.set([a, b, c], i * 3);
      }
      return piece;
    });
  }
}

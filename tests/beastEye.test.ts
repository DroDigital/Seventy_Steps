import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eyeAt, FILL, frameOf, outermost, skinNow, skinOf, viewOf, type Eye, type View } from '../src/render/beastEye';
import { parseModel } from '../src/render/models/modelFormat';
import { boneMatrices, createPose, createScratch, sampleClip } from '../src/render/models/modelPose';

// 2026-12-25: the eye before a creature on a page (render/beastEye.ts). It went by what of a body can be struck, as the body stood when it was first
// seen: a claw and a tail were cut off by the picture's edge.
const TAN = Math.tan((9 * Math.PI) / 180);
const HERE = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };
const SOME = ['ghoul', 'child_of_yig', 'deep_one_eldritch', 'serpent_man_eldritch']; // (the second flicks its tongue)

/** The most of its half picture that any of these ends takes, seen so: 1 is at its edge. */
function takes(ends: Float32Array, view: View, eye: Eye): number {
  let most = 0;
  for (let i = 0; i < ends.length; i += 4) {
    const along = (way: readonly number[]): number => ends[i]! * way[0]! + ends[i + 1]! * way[1]! + ends[i + 2]! * way[2]!;
    const off = view.far - along(eye.toward);
    most = Math.max(most, Math.abs(along(eye.right) - view.x) / (off * eye.across), Math.abs(along(eye.up) - view.y) / (off * eye.upward));
  }
  return most;
}

describe('the eye before a creature on a page', () => {
  it('stands as near as it can with all of a body in the picture, from every side of it', () => {
    const ends = Float32Array.from([0, 0, 0, 0, 0.4, 1.8, 0.2, 0, -0.9, 1.1, 2.4, 0, 1.6, 0.3, -1.2, 0]);
    for (const aspect of [0.65, 1, 2.2]) for (let turn = 0; turn < 6; turn += 0.7) {
      const eye = eyeAt(turn, 0.17, TAN, aspect);
      const most = takes(ends, viewOf(frameOf(ends, eye, FILL), eye, FILL), eye);
      expect(most, `${aspect} ${turn}`).toBeCloseTo(FILL, 5);
    }
  });

  it('has every point of a body in the picture in all it does as it stands, by the few of them it keeps', () => {
    for (const id of SOME) {
      const file = readFileSync(`public/creatures/models/${id}.s7m`);
      const model = parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
      const [lod, idle, n] = [model.lods[0]!, model.clips.get('idle')!, model.bones.length];
      const skin = skinOf(lod, n);
      const [pose, scratch, mats] = [createPose(n), createScratch(n), new Float32Array(n * 12)];
      const at = (frame: number): Float32Array => {
        sampleClip(idle, frame, pose);
        boneMatrices(model, pose, HERE, scratch, mats, 0);
        return skinNow(skin, mats);
      };
      let round: Float32Array = new Float32Array();
      for (let frame = 0; frame < idle.frames; frame += 4) round = outermost(Float32Array.from([...round, ...at(frame)]));
      for (let turn = 0; turn < 6; turn += 0.7) {
        const eye = eyeAt(turn, 0.1, TAN, 0.65);
        const view = viewOf(frameOf(round, eye, FILL), eye, FILL);
        for (let frame = 1; frame < idle.frames; frame += 9) {
          at(frame);
          const every = new Float32Array(lod.verts * 4);
          for (let v = 0; v < lod.verts; v++) for (let k = 0; k < 4; k++) {
            const [o, w] = [lod.bones[v * 4 + k]! * 12, lod.weights[v * 4 + k]! / 255];
            for (let row = 0; w && row < 3; row++) every[v * 4 + row]! += w * (mats[o + row * 4]! * lod.pos[v * 3]! + mats[o + row * 4 + 1]! * lod.pos[v * 3 + 1]! + mats[o + row * 4 + 2]! * lod.pos[v * 3 + 2]! + mats[o + row * 4 + 3]!);
          }
          expect(takes(every, view, eye), `${id}, frame ${frame}, seen from ${turn.toFixed(1)}`).toBeLessThan(FILL + 0.03);
        }
      }
    }
  });
});

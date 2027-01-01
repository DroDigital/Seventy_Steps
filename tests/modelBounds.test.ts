/**
 * The room a body takes that its bones place (render/models/modelBounds.ts): a picture leaves out what is told to be outside of it, so no part of the body may ever be
 * outside of what is told; and if much more were told than it takes, everything would be drawn in every shadow again (docs/IMPACT.md "What a fight costs").
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cutsOf, halvesOf } from './cutBench';
import type { Flesh } from '../src/render/models/flesh';
import { emptyBox, layBounds, reachOf, type Box } from '../src/render/models/modelBounds';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { boneMatrices, createPose, createScratch, pointOn, rowLength, sampleClip, skinTexels } from '../src/render/models/modelPose';
import { SKIN_HEADER } from '../src/render/shaders/skin';

const modelOf = (id: string): CreatureModel => {
  const b = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', `${id}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const PLACE = { x: 140, y: 7, z: -90, yaw: 2.1, scale: 1.3 };

/** The box told for `flesh` in a pose, and the box its corners really take. */
function boxes(m: CreatureModel, flesh: Flesh, clip: string, frame: number): { told: Box; is: Box } {
  const [pose, s, mats, row] = [createPose(m.bones.length), createScratch(m.bones.length), new Float32Array(m.bones.length * 12), new Float32Array(rowLength(m) * 4)];
  sampleClip(m.clips.get(clip)!, frame, pose);
  boneMatrices(m, pose, PLACE, s, mats, 0);
  [row[8], row[12], row[13], row[14]] = [PLACE.scale, PLACE.x, PLACE.y, PLACE.z];
  row[3] = -1; // (no slip)
  skinTexels(m, s, PLACE, row, SKIN_HEADER * 4);
  const [told, is] = [emptyBox(), emptyBox()];
  layBounds(reachOf(m, flesh.carried, flesh.index)!, row, 0, told);
  const [pos, bones, weights] = [flesh.carried.position.data, flesh.carried.aSkinIndex.data, flesh.carried.aSkinWeight.data];
  const p = { x: 0, y: 0, z: 0 };
  for (const v of new Set(flesh.index)) {
    const [at, sum] = [[0, 0, 0], [0, 1, 2, 3].reduce((n, k) => n + weights[v * 4 + k], 0)];
    for (let k = v * 4; k < v * 4 + 4; k++) {
      if (!weights[k]) continue;
      pointOn(mats, 0, bones[k], [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], p);
      [p.x, p.y, p.z].forEach((c, a) => { at[a] += (c * weights[k]) / sum; });
    }
    at.forEach((c, a) => {
      is[a] = Math.min(is[a], c);
      is[a + 3] = Math.max(is[a + 3], c);
    });
  }
  return { told, is };
}
const span = (b: Box): number => Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]);

describe('the room a cut body takes', () => {
  for (const id of ['ghoul', 'cthulhu_cultist', 'deep_one']) it(`${id}: holds all of what is left of it and of what came off, in any pose, and not much more`, () => {
    const m = modelOf(id);
    const cuts = cutsOf(m);
    for (const cut of [cuts[0], cuts[cuts.length - 1]]) for (const half of halvesOf(m, cut, 'flesh')) {
      for (const [clip, frame] of [['idle', 0], ['death', 25], ['death', 1e3]] as const) {
        const { told, is } = boxes(m, half, clip, frame);
        for (let a = 0; a < 3; a++) {
          expect(told[a], `${clip} ${frame}: its least on axis ${a}`).toBeLessThanOrEqual(is[a]);
          expect(told[a + 3], `${clip} ${frame}: its greatest on axis ${a}`).toBeGreaterThanOrEqual(is[a + 3]);
        }
        expect(span(told), `${clip} ${frame}: ${span(is).toFixed(2)} m across`).toBeLessThan(span(is) * 1.7 + 0.15);
      }
    }
  });
});

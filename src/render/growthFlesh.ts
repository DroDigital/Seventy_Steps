/**
 * The flesh of the limbs out of the investigator's clothes, and how a chain of joints is turned into it (docs/OUTSIDENESS.md 7.1): for those on him
 * (playerGrowth.ts) and for those that come up out of the dark when he bids them (growthShadows.ts), which are of the same make. One batch of
 * the creatures' renderer each, with the same page, the same share of green and the same way of taking the light.
 */

import * as THREE from 'three';
import type { CutLimb } from './growthLimbs';
import { createModelBatch, type ModelBatch } from './models/modelBatch';
import type { CreatureModel } from './models/modelFormat';
import { createScratch, skinTexels } from './models/modelPose';
import { turnFrame } from './models/modelRisen';
import { MODELS } from './models/modelSwitch';
import { SKIN_HEADER } from './shaders/skin';

/** How much of the page's own green they keep: the tale's are "greenish-grey". Its lights and darks are left as they are. */
export const GREY = 0.5;
/** Its thickness runs down it in slow swellings, as his own did ("as if from some circulatory cause"). */
export const PULSE = { deep: 0.05, hertz: 0.3, waves: 1.3 } as const; // (hertz: a man's breath at rest)
/** How much of the hue of his lantern and of the lamps they take. A creature takes a fifth, and is its own colour beside a fire; his coat takes all of it: by that alone they looked laid over him. */
const WARM = 0.7;

type V3 = [number, number, number];
const REST_WAY: V3 = [0, -1, 0];
const REST_BACK: V3 = [0, 0, 1];
const [way, back, at]: [V3, V3, V3] = [[0, -1, 0], [0, 0, 1], [0, 0, 0]];

export interface Place { x: number; y: number; z: number; yaw: number; scale: number }

export interface Flesh {
  batch: ModelBatch;
  scratch: ReturnType<typeof createScratch>;
  meshes: readonly THREE.Object3D[]; // by level of detail
  /** A chain of joints `p` (three numbers each, one more than it has bones) into the bones that carry its flesh: each turned to the next, its back (`from`) carried down it with the least turn; `thick`: of its own, by the joint. */
  lay(cut: CutLimb, p: Float32Array, from: ArrayLike<number>, clock: number, hidden: number, thick: (i: number) => number): void;
  /** A row of the batch at `place`: the limbs `shown`, with no colour left in them where he is of stone. */
  row(lod: number, place: Place, shown: (k: number) => boolean, stone: number): void;
}

export function createFlesh(scene: THREE.Scene, model: CreatureModel, limbs: number): Flesh {
  const before = new Set(scene.children);
  const batch = createModelBatch(scene, model, 'base', 2, MODELS.filter);
  batch.material.uniforms.uSpriteRevealMost = { value: 0 }; // (a creature gets its own colours back in the lantern's light, for it wears its realm's outside it; what these wear is `GREY`, and he always stands in that light)
  batch.material.uniforms.uSpriteWarm = { value: WARM };
  (batch.material.uniforms.uBreath.value as THREE.Vector3).set(2 ** limbs - 1, 0, PULSE.hertz); // (their green deepens as he breathes, as the tale has it: with his breath, not at the pace of Wilbur's, who lay dying)
  const scratch = createScratch(model.bones.length);
  for (let i = 3; i < scratch.wq.length; i += 4) scratch.wq[i] = 1;
  return {
    batch,
    scratch,
    meshes: scene.children.filter((o) => !before.has(o) && o.name === `creature:${model.id}:base`),
    lay({ first, joints, step }, p, from, clock, hidden, thick) {
      back[0] = from[0]; back[1] = from[1]; back[2] = from[2];
      for (let i = 0; i < joints; i++) {
        const o = i * 3;
        const [x, y, z] = [p[o + 3] - p[o], p[o + 4] - p[o + 1], p[o + 5] - p[o + 2]];
        const long = Math.sqrt(x * x + y * y + z * z) || 1e-6;
        way[0] = x / long; way[1] = y / long; way[2] = z / long;
        const along = back[0] * way[0] + back[1] * way[1] + back[2] * way[2];
        back[0] -= way[0] * along; back[1] -= way[1] * along; back[2] -= way[2] * along;
        const n = Math.sqrt(back[0] * back[0] + back[1] * back[1] + back[2] * back[2]) || 1;
        back[0] /= n; back[1] /= n; back[2] /= n;
        const bone = first + i;
        turnFrame(REST_WAY, REST_BACK, way, back, scratch.wq, bone * 4);
        at[0] = p[o]; at[1] = p[o + 1]; at[2] = p[o + 2];
        scratch.wp.set(at, bone * 3);
        const own = thick(i) * (1 + PULSE.deep * Math.sin(2 * Math.PI * (clock * PULSE.hertz - (PULSE.waves * i) / joints)));
        const drawn = long / step;
        scratch.ws[bone * 3] = scratch.ws[bone * 3 + 2] = own * (i > hidden ? Math.min(1.35, 1 / Math.sqrt(Math.max(0.1, drawn))) : 1); // (what it loses in length it has in girth)
        scratch.ws[bone * 3 + 1] = drawn;
      }
    },
    row(lod, place, shown, stone) {
      const o = batch.put(lod) * batch.stride;
      batch.rows.fill(0, o, o + SKIN_HEADER * 4);
      batch.rows[o + 4] = 1; // (no realm's colour is laid over it, as none is over him...)
      batch.rows[o + 6] = GREY * (1 - stone); // (...but "greenish-grey" beside his coat, where a body all of that green is a green one; and of stone it has no colour)
      batch.rows[o + 8] = 1.8;
      batch.rows[o + 9] = batch.rows[o + 13] = place.y;
      batch.rows[o + 12] = place.x;
      batch.rows[o + 14] = place.z;
      for (let k = 0; k < limbs; k++) batch.rows[o + 16 + k] = shown(k) ? 0 : k + 1; // (one that is not there is drawn to a point: shaders/skin.ts SKIN_PARTS)
      skinTexels(model, scratch, place, batch.rows, o + SKIN_HEADER * 4);
    },
  };
}

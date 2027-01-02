/**
 * A model drawn where the simulation has no creature (2026-12-31): what crosses the sky (flownBodies.ts), the small lives (lifeBodies.ts). Whoever
 * draws one poses it (`pose`) and says where it stands; here it is given its row: whole and unstruck, toned to its realm as a creature's body is,
 * and what hangs from it swinging. It is drawn from a batch of its own, in the creatures' own material, and casts as they do. Render only.
 */

import * as THREE from 'three';
import { SIM } from '../../data/tuning';
import { modelMatter } from '../creatureMatter';
import { layNightRead } from '../nightRead';
import type { Rgb } from '../palette';
import { SKIN_HEADER, SKIN_MORPH } from '../shaders/skin';
import { toneForForm } from '../spriteTone';
import { worldUniforms } from '../worldMaterial';
import { createModelBatch } from './modelBatch';
import type { CreatureModel, ModelClip } from './modelFormat';
import { boneMatrices, createChains, createPose, createScratch, skinTexels, type ChainState, type Placement, type Pose } from './modelPose';
import { MODEL_LOD, MODELS } from './modelSwitch';

/** What one that is drawn keeps between frames. */
export interface LentBody {
  readonly chains: ChainState;
  /** Its own (0..1): its place in its loops, and how much faster or slower than its kind it goes. */
  readonly seed: number;
  readonly pace: number;
}

export interface LentKind {
  readonly model: CreatureModel;
  /** The body as it stands this moment: whoever draws one sets it before `put`. */
  readonly pose: Pose;
  /** Where its bones are, in the world, of the one last given to `put` (modelPose.ts boneMatrices). */
  readonly mats: Float32Array;
  raise(seed: number): LentBody;
  begin(eye: THREE.Vector3): void;
  /** Draws one as `pose` has it, `seen` (0..1) of it there. */
  put(body: LentBody, at: Placement, seen: number, dt: number, t: number): void;
  finish(): void;
  /** Takes all of them out of the picture (2027-01-02): `finish` alone leaves the last that were put, and the dolphins and the leaping fish hung where they were when their sea was left. */
  clear(): void;
}

export interface LentLook {
  skin?: string; // ('base')
  /** How it is toned: by what name, from what colour if its model was not measured, and how much of its realm it takes, of a creature's share; `vivid` how many times over its own colour may be raised at the most (a creature's: spriteTone.ts BOOST_MOST). */
  tone: { key: string; matter?: Rgb; share?: number; vivid?: number };
  wrong?: number; // how far it refuses to hold its shape (render/eldritch.ts)
  texel?: (tall: number) => number; // a texel of the art it is drawn in, metres (a 320th of its height)
  fog?: { value: number }; // its own share of the world's fog
  night?: readonly [sky: number, moon: number]; // how many times over it takes the night's sky and its moon, being beyond any lantern (render/nightRead.ts)
  shade?: number; // the share of the place's own light it takes, where it is up in the dark of a vault: what is left is lit by lamps and the lantern, as the stones about it are
}

/** The frame a loop is at, `t` seconds in, for a body of its own pace and place. */
export const loopFrame = (clip: ModelClip, body: LentBody, t: number): number => (t * SIM.hz * body.pace + body.seed * clip.frames) % clip.frames;

const [turn, own, pitched, rolled] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const [AHEAD, ACROSS] = [new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)];
const root = new THREE.Vector3();

/** A posed body pitched up by `pitch` and rolled by `roll`, whole, about the point it stands on: as a slope lies, or as it goes through the air. The turn it was given. */
export function leanPose(pose: Pose, pitch: number, roll: number): THREE.Quaternion {
  turn.multiplyQuaternions(pitched.setFromAxisAngle(ACROSS, -pitch), rolled.setFromAxisAngle(AHEAD, roll));
  own.set(pose.rot[0], pose.rot[1], pose.rot[2], pose.rot[3]).premultiply(turn).toArray(pose.rot, 0);
  root.set(pose.pos[0], pose.pos[1], pose.pos[2]).applyQuaternion(turn).toArray(pose.pos, 0);
  return turn;
}

/** At most `capacity` of `model` at once. */
export function createLentKind(scene: THREE.Scene, model: CreatureModel, capacity: number, look: LentLook): LentKind {
  const batch = createModelBatch(scene, model, look.skin ?? 'base', capacity, MODELS.filter, look.wrong ?? 0);
  if (look.fog) batch.material.uniforms.uFogAmount = look.fog;
  batch.finish(); // (nobody is in it yet: out of sight)
  const pose = createPose(model.bones.length);
  const scratch = createScratch(model.bones.length);
  const mats = new Float32Array(model.bones.length * 12);
  const from = { x: 0, y: 0, z: 0 };
  const matter = modelMatter(model.meta) ?? look.tone.matter;

  const state = (row: Float32Array, o: number, at: Placement, seen: number, seed: number): void => {
    const mid = worldUniforms.uSpriteTints.value[2] as THREE.Vector3;
    const realm: [number, number, number] = [mid.x, mid.y, mid.z];
    const tone = toneForForm(look.tone.key, matter ?? realm, realm, (worldUniforms.uSpriteGrade.value as number) * (look.tone.share ?? 1), true);
    const tall = model.height * at.scale;
    row.fill(0, o, o + SKIN_HEADER * 4);
    row.set([0, 1 - seen, 0, 0, tone.cos, tone.sin, Math.min(tone.boost, look.tone.vivid ?? Infinity), tone.fill, tall, at.y, seed * Math.PI * 2, look.texel?.(tall) ?? tall / 320, at.x, at.y, at.z, 0], o);
  };

  return {
    model, pose, mats,
    raise: (seed) => ({ chains: createChains(model, seed), seed, pace: 0.93 + 0.14 * ((seed * 7.31) % 1) }),
    begin(eye) {
      Object.assign(from, { x: eye.x, y: eye.y, z: eye.z });
      batch.begin();
      if (look.night) layNightRead(model.id, batch.material.uniforms.uNightSky.value, batch.material.uniforms.uNightMoon.value, look.night);
      if (look.shade !== undefined) {
        batch.material.uniforms.uNightSky.value.copy(worldUniforms.uAmbient.value).multiplyScalar(look.shade - 1);
        batch.material.uniforms.uNightMoon.value.copy(worldUniforms.uLightColor.value).multiplyScalar(worldUniforms.uMoonRound.value * (look.shade - 1));
      }
    },
    put(body, at, seen, dt, t) {
      const far = Math.hypot(at.x - from.x, at.y - from.y, at.z - from.z) / Math.max(0.25, MODELS.detail) / at.scale;
      const row = batch.put(far < MODEL_LOD[0] ? 0 : far < MODEL_LOD[1] ? 1 : 2);
      if (row < 0) return;
      const o = row * batch.stride;
      state(batch.rows, o, at, seen, body.seed);
      boneMatrices(model, pose, at, scratch, mats, 0, body.chains, dt, t);
      skinTexels(model, scratch, at, batch.rows, o + SKIN_HEADER * 4);
      batch.rows.set(pose.morph, o + SKIN_MORPH.at * 4);
    },
    finish: () => batch.finish(),
    clear() {
      batch.begin();
      batch.finish();
    },
  };
}

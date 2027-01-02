/**
 * A roster creature's own body, carried through the air where there is no creature (2026-12-31: the Mi-Go, the night-gaunts and the Shantak that
 * cross the sky, render/skyLife.ts, which were its sprites). It plays its model's `fly`, its tail and all else that hangs from it swinging as
 * on the one that is fought (modelPose.ts), pitched and banked about its breast as its way takes it, in the same skin and the same light, toned
 * to the same realm (lentBodies.ts), with a share of the world's fog of its own; and it casts, so one that passes before the moon goes over the
 * ground as well. Render only.
 */

import * as THREE from 'three';
import { MODEL_TONE_SHARE } from '../../data/creatureFx';
import { bodyOf } from '../../data/bodies';
import { SKY_VISITORS, type SkyVisitor } from '../../data/fauna';
import { getEntity } from '../../data/registry';
import { REVIEWED_MATTER } from '../../data/reviewedLook';
import type { EntityDef } from '../../data/schema';
import { WRONGNESS } from '../eldritch';
import { spriteKey } from '../sprites/atlas';
import { createLentKind, leanPose, loopFrame, type LentBody, type LentKind } from './lentBodies';
import type { CreatureModel, ModelClip } from './modelFormat';
import { loadedModel } from './modelLoad';
import { boneMatrices, createPose, createScratch, sampleClip } from './modelPose';
import { showsModel } from './modelSwitch';
import { artTexel } from './modelWeather';

const FLY = 'fly';
const BREAST = /^(thorax|chest)$/; // the bone it is turned about, by the names the models give it
const SAMPLES = 8; // moments of its beat its breast is measured at

/** Where one is and how it lies in the air. */
export interface FlownAt {
  x: number; y: number; z: number; // its breast
  yaw: number;
  climb: number;
  bank: number;
}

/** What one that is drawn keeps between frames. */
export interface FlownBody extends LentBody {
  readonly shape: string;
  /** Times the size of the one that is fought. */
  readonly grown: number;
}

interface Kind {
  readonly def: EntityDef;
  readonly clip: ModelClip;
  readonly lent: LentKind;
  readonly breast: THREE.Vector3;
}

/** Where its breast is, on the whole, as it beats: in the model's own metres. */
export function breastOf(model: CreatureModel, clip: ModelClip): [number, number, number] {
  const [pose, scratch, mats] = [createPose(model.bones.length), createScratch(model.bones.length), new Float32Array(model.bones.length * 12)];
  const bone = Math.max(0, model.bones.findIndex((b) => BREAST.test(b.name)));
  const sum: [number, number, number] = [0, 0, 0];
  for (let k = 0; k < SAMPLES; k++) {
    sampleClip(clip, (k / SAMPLES) * clip.frames, pose);
    boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, mats, 0);
    for (let c = 0; c < 3; c++) sum[c] += scratch.wp[bone * 3 + c] / SAMPLES;
  }
  return sum;
}

/** Whether creature `id` can fly in its own body: its model is read, and has a beat for the air. */
const bodyFor = (id: string): { def: EntityDef; model: CreatureModel; clip: ModelClip } | undefined => {
  const def = getEntity(id);
  const model = def && showsModel(def.model) ? loadedModel(def.model.asset) : undefined;
  const clip = model?.clips.get(FLY);
  return def && model && clip ? { def, model, clip } : undefined;
};

export interface FlownBodies {
  /** One of creature `shape`, if it can be drawn in its own body: its place in its beat, and its size, from `seed` (0..1). */
  raise(shape: string, grown: number, seed: number): FlownBody | undefined;
  begin(eye: THREE.Vector3): void;
  /** Draws one, `t` seconds into its flight. `seen`: 0..1. */
  draw(body: FlownBody, at: FlownAt, t: number, dt: number, seen: number): void;
  finish(): void;
}

/** What is said of `id` as it crosses the sky. */
const visitor = (id: string): SkyVisitor | undefined => Object.values(SKY_VISITORS).flat().find((v) => v.shape === id);

/** At most `capacity` of a kind. `fog`: the share of the world's fog they take. */
export function createFlownBodies(scene: THREE.Scene, capacity: number, fog: { value: number }): FlownBodies {
  const kinds = new Map<string, Kind>();
  const kindOf = (id: string): Kind | undefined => {
    let kind = kinds.get(id);
    if (kind) return kind;
    const body = bodyFor(id);
    if (!body) return undefined;
    const { def, model, clip } = body;
    const key = spriteKey(id, undefined);
    const lent = createLentKind(scene, model, capacity, {
      skin: def.model!.skin, fog, night: visitor(id)?.night, wrong: WRONGNESS[def.tier], texel: (tall) => artTexel(def, tall),
      tone: { key, matter: REVIEWED_MATTER[key], share: MODEL_TONE_SHARE[id] },
    });
    kind = { def, clip, lent, breast: new THREE.Vector3(...breastOf(model, clip)) };
    kinds.set(id, kind);
    return kind;
  };
  for (const visitors of Object.values(SKY_VISITORS)) for (const v of visitors) if (v.shape) kindOf(v.shape); // made with the world, so the first to come costs no frame

  const [up, off] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3()];
  const place = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 };

  return {
    raise(shape, grown, seed) {
      const kind = kindOf(shape);
      return kind && { ...kind.lent.raise(seed), shape, grown };
    },
    begin(from) {
      for (const k of kinds.values()) k.lent.begin(from);
    },
    draw(body, at, t, dt, seen) {
      const k = kindOf(body.shape);
      if (!k) return;
      const { pose, model } = k.lent;
      place.scale = (bodyOf(k.def).height / model.height) * body.grown;
      sampleClip(k.clip, loopFrame(k.clip, body, t), pose);
      off.copy(k.breast).applyQuaternion(leanPose(pose, at.climb, at.bank)).multiplyScalar(place.scale).applyAxisAngle(up, at.yaw); // (its breast is what goes along its way)
      [place.x, place.y, place.z, place.yaw] = [at.x - off.x, at.y - off.y, at.z - off.z, at.yaw];
      k.lent.put(body, place, seen, dt, t);
    },
    finish() {
      for (const k of kinds.values()) k.lent.finish();
    },
  };
}

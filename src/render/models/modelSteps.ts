/**
 * The foot contacts a model's clips mark (docs/CREATURE_MODELS.md §8: "foot contacts (footfalls, prints, dust)"), handed from the
 * models' views to all that answers a step: a body drawn as its model leaves a print (render/creatureTracks.ts), raises dust
 * (render/creatureAir.ts), rings the water it wades (render/bodyWeather.ts) and is heard (render/audio/creatureSteps.ts) where each hand,
 * hoof or foot truly comes down, on the frame its clip says, and none of it by the distance it has covered. Each reader keeps its own
 * place in the feed, so none takes another's. Pure: no Three.js.
 */

import type { Entity } from '../../core/ecs';
import type { CreatureModel } from './modelFormat';
import { pointOn } from './modelPose';

export interface ModelStep {
  id: Entity;
  x: number; y: number; z: number; // where it came down
  yaw: number; // which way the body faces
  radius: number; // how broad its print
  fore: boolean; // a hand or a forefoot (an anchor named palm, hand or fore), not a hind foot
  time: number; // the render second it came down
  n: number; // its place in the feed
}

const KEEP = 48; // the contacts the feed holds
const FRESH = 0.25; // seconds a contact may wait to be answered: older (a pause, a held lab, a reader not asked for a while) is let go
const FORE = /^(palm|hand|fore)/;

export const MODEL_STEPS = {
  own: new Set<Entity>(), // the bodies whose contacts are their clips' to make
  last: [] as ModelStep[], // the latest contacts, oldest first
  serial: 0,
};

/** Whether an anchor that comes down is a hand or a forefoot. */
export const isFore = (anchor: string): boolean => FORE.test(anchor);

/** The contacts body `id` (drawn as `model`, its bones' matrices in `mats` from 0) has just made: each marker named for one of its anchors, where its bone has it now (`radius`: its print's, if not a man-sized foot's). */
export function layContacts(model: CreatureModel, markers: readonly string[], mats: Float32Array, body: { id: Entity; yaw: number; scale: number; time: number; radius?: number }): void {
  const at = { x: 0, y: 0, z: 0 };
  for (const name of markers) {
    const foot = model.anchors.find((n) => n.name === name);
    if (!foot) continue; // (a strike, a cry: not a contact)
    pointOn(mats, 0, foot.bone, foot.at, at);
    MODEL_STEPS.last.push({ id: body.id, x: at.x, y: at.y, z: at.z, yaw: body.yaw, radius: body.radius ?? 0.1 * body.scale, fore: isFore(name), time: body.time, n: ++MODEL_STEPS.serial });
  }
  if (MODEL_STEPS.last.length > KEEP) MODEL_STEPS.last.splice(0, MODEL_STEPS.last.length - KEEP);
}

/** A reader of the feed: each call gives the contacts laid since its last, none older than `fresh` seconds before `now`. */
export function stepReader(fresh = FRESH): (now: number) => ModelStep[] {
  let seen = MODEL_STEPS.serial;
  return (now) => {
    const out = MODEL_STEPS.last.filter((s) => s.n > seen && now - s.time <= fresh);
    seen = MODEL_STEPS.serial;
    return out;
  };
}

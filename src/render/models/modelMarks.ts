/**
 * The sounds and the blood a model's clips mark (2026-12-19, asked for: a boss's change of phase "smooth but visceral", with
 * "specialized sound design" and "lore-appropriate blood and gore"; docs/CREATURE_MODELS.md §8). A marker named `snd_<name>` is a sound of
 * the body's own (data/creatureFoley.ts `CLIP_SOUNDS`), handed on to the ear where its root is (render/audio/creatureFoley.ts reads the
 * feed); `gore_<bone>` is its blood (data/gore.ts) gushing from that bone, out from its middle and ahead, and spattering the ground;
 * `seep_<bone>` (2026-12-21) the same blood seeping out at that bone, a few slow drops and a small pool under it, no gush.
 * `land<k>_<bone>` (2026-12-24, the weight pass) is its weight coming down on the ground under that bone, `k` in tenths of the speed a body
 * of its size falls at: handed on to what answers it (render/landings.ts, render/audio/creatureFoley.ts, render/rumbleFx.ts). Laid
 * by the models' views for whatever the body plays (an act, a blow, a fall), as the contacts are (modelSteps.ts). Pure: no Three.js.
 */

import type { Entity } from '../../core/ecs';
import { assetOwner } from '../../data/modelAssets';
import { clipBase } from '../../data/modelStages';
import type { Blood } from '../blood';
import type { CreatureModel } from './modelFormat';
import { pointOn } from './modelPose';

export const SOUND_MARK = 'snd_';
export const GORE_MARK = 'gore_';
export const SEEP_MARK = 'seep_';
export const LAND_MARK = /^land([1-9])_(.+)$/;

export interface ModelMark {
  id: Entity;
  owner: string; // the creature whose model's clip marked it (data/modelAssets.ts `assetOwner`): whose sounds it is one of
  name: string; // the sound's, without its `snd_`
  clip: string; // the clip that marked it, of whatever phase (data/modelStages.ts `clipBase`): a blow's and a change of phase's may share a sound
  rest: boolean; // of the loop it stands in, and so come round again and again
  x: number; y: number; z: number; // where the body's root is
  time: number; // the render second it was passed
  n: number; // its place in the feed
}

/** A mass come down on the ground. */
export interface ModelLanding {
  id: Entity;
  owner: string;
  x: number; y: number; z: number; // where the bone it came down on is
  hard: number; // 0.1..0.9: its speed as it was stopped, against what a body of its size falls at
  height: number; // metres: the body's, as it is drawn
  radius: number; // metres: how broad what came down is
  time: number;
  n: number;
}

const KEEP = 32; // the marks the feed holds
const BROAD = 0.09; // of a body's height: how broad what it comes down on is, a hand, a knee or its belly
const FRESH = 0.25; // seconds a mark may wait to be heard: older is let go (a pause, a reader not asked for a while)

export const MODEL_MARKS = { last: [] as ModelMark[], serial: 0 };
export const MODEL_LANDINGS = { last: [] as ModelLanding[], serial: 0 };

/** How a bone's blood comes out, for a body `scale` times its model's size. */
export const MARK_GORE = {
  ahead: 0.5, // metres ahead of the body its jet is aimed past the bone (a bone at the body's middle spurts ahead)
  drops: 14, // drops thrown at once
  speed: 3.4, // m/s, at most
  pool: 0.9, // metres across, the spatter it leaves under the jet
};

/** How a bone's blood seeps (a `seep_` marker), for a body `scale` times its model's size: no jet, a few drops let fall, a small pool under it. */
export const MARK_SEEP = {
  out: 0.12, // metres out from the body its drops fall past the bone
  drops: 4, // drops let fall at once
  speed: 0.7, // m/s, at most
  pool: 0.3, // metres across, the stain it leaves under the bone
};

/** What body `id` (drawn as `model`, its bones' matrices in `mats` from 0) has just passed of its clip's marks: its sounds handed on, its blood spilt (`blood`, where there is one, and its `kind`); `clips`: the clip each of `markers` is of; `resting`: those of them that are of the loop it stands in. */
export function layMarks(model: CreatureModel, markers: readonly string[], mats: Float32Array, body: { id: Entity; yaw: number; scale: number; time: number; clips?: readonly string[] }, blood?: Blood, resting?: ReadonlySet<string>): void {
  const at = { x: 0, y: 0, z: 0 };
  const root = { x: 0, y: 0, z: 0 };
  let rooted = false;
  for (const [i, name] of markers.entries()) {
    const land = LAND_MARK.exec(name);
    if (land) {
      const under = model.bones.findIndex((b) => b.name === land[2]);
      if (under < 0) continue;
      pointOn(mats, 0, under, model.bones[under].at, at);
      const height = model.height * body.scale;
      MODEL_LANDINGS.last.push({ id: body.id, owner: assetOwner(model.id), x: at.x, y: at.y, z: at.z, hard: Number(land[1]) / 10, height, radius: BROAD * height, time: body.time, n: ++MODEL_LANDINGS.serial });
      continue;
    }
    const sound = name.startsWith(SOUND_MARK);
    const seep = name.startsWith(SEEP_MARK);
    if (!sound && !seep && !name.startsWith(GORE_MARK)) continue;
    if (!rooted) {
      pointOn(mats, 0, 0, model.bones[0].at, root);
      rooted = true;
    }
    if (sound) {
      MODEL_MARKS.last.push({ id: body.id, owner: assetOwner(model.id), name: name.slice(SOUND_MARK.length), clip: clipBase(body.clips?.[i] ?? ''), rest: resting?.has(name) ?? false, x: root.x, y: root.y, z: root.z, time: body.time, n: ++MODEL_MARKS.serial });
      continue;
    }
    const kind = blood?.kindOf(body.id) ?? 'none';
    const bone = model.bones.findIndex((b) => b.name === name.slice((seep ? SEEP_MARK : GORE_MARK).length));
    if (!blood || kind === 'none' || bone < 0) continue;
    pointOn(mats, 0, bone, model.bones[bone].at, at);
    if (seep) {
      const ox = at.x - root.x;
      const oz = at.z - root.z;
      const o = Math.hypot(ox, oz) || 1;
      const out = { x: ox / o, z: oz / o };
      blood.spray(at, out, kind, MARK_SEEP.drops, MARK_SEEP.speed * Math.sqrt(body.scale), body.time);
      blood.pool(at.x + out.x * MARK_SEEP.out * body.scale, at.z + out.z * MARK_SEEP.out * body.scale, kind, MARK_SEEP.pool * body.scale, body.time, undefined, at.y);
      continue;
    }
    const ahead = MARK_GORE.ahead * body.scale;
    const dx = at.x - root.x + Math.sin(body.yaw) * ahead;
    const dz = at.z - root.z + Math.cos(body.yaw) * ahead;
    const d = Math.hypot(dx, dz) || 1;
    const dir = { x: dx / d, z: dz / d };
    blood.gush(at, dir, kind, body.scale, body.time);
    blood.spray(at, dir, kind, MARK_GORE.drops, MARK_GORE.speed * Math.sqrt(body.scale), body.time);
    blood.pool(at.x + dir.x * ahead, at.z + dir.z * ahead, kind, MARK_GORE.pool * body.scale, body.time, undefined, at.y);
  }
  for (const feed of [MODEL_MARKS, MODEL_LANDINGS]) if (feed.last.length > KEEP) feed.last.splice(0, feed.last.length - KEEP);
}

/** A reader of a feed: each call gives what was laid since its last, none older than `fresh` seconds before `now`. */
function reader<T extends { n: number; time: number }>(feed: { last: T[]; serial: number }, fresh: number): (now: number) => T[] {
  let seen = feed.serial;
  return (now) => {
    const out = feed.last.filter((m) => m.n > seen && now - m.time <= fresh);
    seen = feed.serial;
    return out;
  };
}

/** The sound marks laid since it last read them. */
export const markReader = (fresh = FRESH): ((now: number) => ModelMark[]) => reader(MODEL_MARKS, fresh);

/** The masses come down since it last read them. */
export const landReader = (fresh = FRESH): ((now: number) => ModelLanding[]) => reader(MODEL_LANDINGS, fresh);

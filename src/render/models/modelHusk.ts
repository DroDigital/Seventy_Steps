/**
 * What a body leaves where it sat when its fight's change of phase gives it another (2026-12-19, the Whisperer: the gown, the waxen
 * face and the hands in Akeley's chair, torn open as the Mi-Go comes out of them). A recipe marked `husk` (data/schema.ts) is that
 * first body: from the change on, while the creature is drawn as its later body, the first is still drawn at its post (where one that
 * walks stood when it changed: the High Priest, whose cape and sleeves are left on the floor), playing its own `phase` clip from the frame of the change (the later body's opening move runs on the same frames: docs/PHASE_CHANGES.md) and
 * held at that clip's last frame after. Its `gore_` markers are passed as the frames go by (its `snd_` ones are the later body's to
 * mark). modelViews.ts writes the row and holds it (modelRemains.ts), so what is left stays when the creature dies, beside what its later
 * body leaves.
 * Pure: no Three.js.
 */

import type { Entity } from '../../core/ecs';
import { ailsKept } from '../ailShown';
import type { CreatureModel } from './modelFormat';
import { createChains, createPose, sampleClip, type ChainState, type Pose } from './modelPose';

export const HUSK_CLIP = 'phase';

interface Husk { model: CreatureModel; pose: Pose; chains: ChainState; frame: number; ails: Float32Array }

export interface ModelHusks {
  /** The husk of creature `id` at `frame` frames since its change: its pose, its chains, and what ailed the body as it was left (render/ailShown.ts `ailsKept`; it is the caller's to let it fade); `mark` is told each marker passed since the last call. Undefined for a model with no `phase` clip. */
  step(id: Entity, model: CreatureModel, frame: number, mark: (name: string, clip: string) => void): { pose: Pose; chains: ChainState; ails: Float32Array } | undefined;
  /** A creature drawn as its first body again (its fight begun anew) leaves none. */
  drop(id: Entity): void;
  forget(live: ReadonlySet<Entity>): void;
}

export function createModelHusks(): ModelHusks {
  const held = new Map<Entity, Husk>();
  return {
    step(id, model, frame, mark) {
      const clip = model.clips.get(HUSK_CLIP);
      if (!clip) return undefined;
      let h = held.get(id);
      if (!h || h.model !== model) held.set(id, (h = { model, pose: createPose(model.bones.length), chains: createChains(model, (id * 0.6180339887) % 1), frame: -1, ails: ailsKept(id) }));
      const at = Math.min(clip.frames, Math.max(0, frame));
      if (at < h.frame) h.frame = -1; // (its change begun again)
      for (const [name, frames] of Object.entries(clip.markers)) for (const k of frames) if (k > h.frame && k <= at) mark(name, clip.name);
      h.frame = at;
      sampleClip(clip, at, h.pose);
      return h;
    },
    drop(id) {
      held.delete(id);
    },
    forget(live) {
      for (const id of held.keys()) if (!live.has(id)) held.delete(id);
    },
  };
}

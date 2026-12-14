/**
 * A body held at its post (2026-12-14, raised for every creature; docs/CREATURE_MODELS.md §8): a model whose recipe is `posted` is
 * drawn and struck at the yaw it was set down at (systems/creatures.ts, `body.post`), never turned to its prey, and what its maker
 * names in its meta's `track` comes round to the way the simulation has it face instead: each bone its share of the turn, about its
 * parent's up, kept within the meta's `arc` (degrees each way; past it, it holds there). A bone named with a clip turns only while that
 * clip plays (the Whisperer's pointing arm through its needle, its lens machine through its scan), eased on and off; the rest always.
 * The turn comes round in small stiff steps (the tale's stiff nods), and back to nought as it dies. Pure: no Three.js.
 */

import type { CreatureModel } from './modelFormat';
import type { Pose } from './modelPose';

export const MODEL_TRACK = {
  step: (12 * Math.PI) / 180, // the stiff steps it comes round in
  speed: (150 * Math.PI) / 180, // radians a second it comes round at
  fall: (400 * Math.PI) / 180, // and back to nought as it dies
  ease: 6, // how fast a bone named with a clip takes up its turn and lets it go, 1/s
};

interface Tracked { bone: number; share: number; clip: string; on: number }

export interface Tracker {
  /** Lays the turn on `pose` (after every clip): `look` how far its facing is off the yaw it is drawn at (radians, signed). */
  lay(pose: Pose, look: number, clip: string, dying: boolean, dt: number): void;
}

/** Its maker's track, or null for a body with none. */
export function createTracker(model: CreatureModel): Tracker | null {
  const meta = model.meta.track as { arc: number; bones: [number, number, string][] } | undefined;
  if (!meta) return null;
  const arc = (meta.arc * Math.PI) / 180;
  const bones: Tracked[] = meta.bones.map(([bone, share, clip]) => ({ bone, share, clip, on: clip ? 0 : 1 }));
  let aim = 0;
  return {
    lay(pose, look, clip, dying, dt) {
      const want = dying ? 0 : Math.round(Math.max(-arc, Math.min(arc, look)) / MODEL_TRACK.step) * MODEL_TRACK.step;
      const most = (dying ? MODEL_TRACK.fall : MODEL_TRACK.speed) * dt;
      aim += Math.max(-most, Math.min(most, want - aim));
      for (const b of bones) {
        if (b.clip) b.on += ((clip === b.clip && !dying ? 1 : 0) - b.on) * Math.min(1, MODEL_TRACK.ease * dt);
        const half = (aim * b.share * b.on) / 2;
        if (Math.abs(half) < 1e-5) continue;
        const [s, c, o] = [Math.sin(half), Math.cos(half), b.bone * 4];
        const [x, y, z, w] = [pose.rot[o], pose.rot[o + 1], pose.rot[o + 2], pose.rot[o + 3]];
        pose.rot[o] = c * x + s * z; // (the turn about its parent's up, laid before its own: q(y) * r)
        pose.rot[o + 1] = c * y + s * w;
        pose.rot[o + 2] = c * z - s * x;
        pose.rot[o + 3] = c * w - s * y;
      }
    },
  };
}

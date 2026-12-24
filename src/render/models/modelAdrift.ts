/**
 * What goes its own way about a body, whatever the body does (2026-12-23, the sheets of Erich Zann's music that the wind of his window carries
 * round and in: docs/creature_models/zann_window_thing.md). A blow's clip begins and ends in one pose, so a sheet keyed in it would be snatched
 * back to its place at every blow; instead one loop has them (`adrift` in the model's meta, written by tools/creatures/build.py), run on a clock
 * of its own: faster while a clip its maker names plays (a gust). A clip that keys them itself (an arrival, a death) has them while it plays, and
 * the loop begins again from its first frame after it. Pure but for its buffers: no Three.js.
 */

import type { CreatureModel, ModelClip, ModelTrack } from './modelFormat';
import { createPose, mixBones, sampleClip, type Pose } from './modelPose';

interface Meta { clip: string; rates?: Record<string, number> }

export const ADRIFT = {
  blend: 0.4, // seconds they take to go over from one clip's keeping to another's
  ease: 4, // how fast a gust comes up and dies, 1/s
};

/** What plays: a clip and its frame. */
export interface Playing { clip: ModelClip; frame: number }

export interface Adrift {
  /** Lays them over `out`, `dt` seconds on: `act`, a horror's act under way, `move`, the clip its body plays. */
  lay(out: Pose, act: Playing | null, move: Playing | null, dt: number): void;
}

/** Whether a track goes anywhere: what is only held is written as two keys of one value. */
function moves({ values, times }: ModelTrack): boolean {
  const each = values.length / times.length;
  return values.some((v, i) => i >= each && v !== values[i - each]);
}

/** The loop, and the bones that are its own: those it moves (the rest stand in it as they are carried, and are the body's). */
export function adriftOf(model: CreatureModel): { loop: ModelClip; bones: number[]; rates: Record<string, number> } | null {
  const meta = model.meta.adrift as Meta | undefined;
  const loop = meta && model.clips.get(meta.clip);
  if (!loop) return null;
  const bones = [...new Set(loop.tracks.filter(moves).map((t) => t.bone))];
  return { loop, bones, rates: meta.rates ?? {} };
}

export function createAdrift(model: CreatureModel): Adrift | null {
  const mine = adriftOf(model);
  if (!mine) return null;
  const { loop, bones, rates } = mine;
  const own = new Set(bones);
  const keys = new Map<ModelClip, boolean>();
  const has = (p: Playing | null): p is Playing => {
    if (!p) return false;
    let k = keys.get(p.clip);
    if (k === undefined) keys.set(p.clip, (k = p.clip.tracks.some((t) => own.has(t.bone))));
    return k;
  };
  const [now, was, shown] = [createPose(model.bones.length), createPose(model.bones.length), createPose(model.bones.length)];
  let at = 0; // the loop's own clock, seconds
  let rate = 1;
  let keeper: ModelClip | null = null;
  let since = Infinity; // seconds since another clip took them
  return {
    lay(out, act, move, dt) {
      const wanted = Math.max(rates[act?.clip.name ?? ''] ?? 1, rates[move?.clip.name ?? ''] ?? 1);
      rate += (wanted - rate) * Math.min(1, ADRIFT.ease * dt);
      const from = has(act) ? act : has(move) ? move : null;
      at = from ? 0 : at + dt * rate;
      const clip = from?.clip ?? loop;
      sampleClip(clip, from ? from.frame : at * 60, now);
      if (keeper && keeper !== clip) {
        mixBones(shown, shown, 0, was, bones);
        since = 0;
      } else since += dt;
      keeper = clip;
      const t = Math.min(1, since / ADRIFT.blend);
      mixBones(was, now, t * t * (3 - 2 * t), shown, bones);
      mixBones(shown, shown, 0, out, bones);
    },
  };
}

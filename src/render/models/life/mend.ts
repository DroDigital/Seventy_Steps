/**
 * What is mended of the loops' own keys (docs/BOSS_MOTION.md), in a copy: the files are as they were made.
 *
 * Where a loop closes: in some of the clips the frame a loop begins and ends on was kept a jolt off the motion either side of it (the
 * Other Gods' trunks by thirty degrees): once a round the body shivers. That one key is put back between its neighbours; a loop that
 * closes as it should is left as it is. A quick turning back that is the motion's own, a feeler's whip, is known by there being others
 * like it in the loop. A leg is let alone: its joints were set together to put its foot where it is, and one of them mended without
 * the others would move it.
 *
 * And what trembles: Wilbur Whateley's twenty feelers were each kept off the others and off his belly key by key, and turn back and
 * forth by twenty degrees a frame. Such parts, named in his motion (`trembles`), are drawn through the middle of it. No Three.js.
 */

import type { CreatureModel, ModelClip } from '../modelFormat';
import { createPose, sampleClip } from '../modelPose';

type Track = ModelClip['tracks'][number];

const NEAR = 2.5; // frames to the keys either side, at the most, for one between them to be a jolt
const OFF = 4; // degrees it is off them, at the least
const LIKE = 2; // and so many times further than any other key of the loop is
const DEG = Math.PI / 180;

/** The angle between two of a track's keys, degrees. */
function between(v: ArrayLike<number>, a: number, b: number): number {
  let dot = 0;
  let [na, nb] = [0, 0];
  for (let c = 0; c < 4; c++) {
    dot += v[a * 4 + c] * v[b * 4 + c];
    na += v[a * 4 + c] ** 2;
    nb += v[b * 4 + c] ** 2;
  }
  return (2 * Math.acos(Math.min(1, Math.abs(dot) / (Math.sqrt(na * nb) || 1)))) / DEG;
}

/** The way round by a key `at`, over the way straight from the one before it to the one after. */
const detour = (v: ArrayLike<number>, before: number, at: number, after: number): number => between(v, before, at) + between(v, at, after) - between(v, before, after);

/** The track with its closing key put back, or the track itself. */
function closed(t: Track, frames: number): Track {
  const last = t.times.length - 1;
  if (t.kind !== 'rot' || last < 4 || t.times[0] !== 0 || t.times[last] !== frames) return t;
  const [h0, h1] = [frames - t.times[last - 1], t.times[1]];
  if (h0 > NEAR || h1 > NEAR) return t;
  const off = detour(t.values, last - 1, 0, 1);
  if (off < OFF) return t;
  for (let i = 1; i < last; i++) {
    if (t.times[i] - t.times[i - 1] > NEAR || t.times[i + 1] - t.times[i] > NEAR) continue;
    if (detour(t.values, i - 1, i, i + 1) * LIKE > off) return t;
  }
  const values = t.values.slice();
  let sign = 0;
  for (let c = 0; c < 4; c++) sign += values[(last - 1) * 4 + c] * values[4 + c];
  sign = sign < 0 ? -1 : 1;
  const u = h0 / (h0 + h1);
  for (let c = 0; c < 4; c++) values[c] = values[last * 4 + c] = (1 - u) * values[(last - 1) * 4 + c] + u * sign * values[4 + c]; // (the player makes it a turn again: what is read is normalised)
  return { ...t, values };
}

const WIDE = 4; // frames either side that a trembling part is drawn through the middle of (the width of a bell curve)
const EVERY = 2; // frames between the keys it is given

/** The tracks of `clip` that turn the bones in `which`, each drawn through the middle of its trembling. */
function stilled(model: CreatureModel, clip: ModelClip, which: ReadonlySet<number>): Map<Track, Track> {
  const frames = Math.round(clip.frames);
  const rots = Array.from({ length: frames }, (_, f) => {
    const pose = createPose(model.bones.length);
    sampleClip(clip, f, pose);
    return pose.rot;
  });
  const wide = Math.min(WIDE, frames / 12);
  const far = Math.ceil(wide * 2.5);
  const out = new Map<Track, Track>();
  for (const t of clip.tracks) {
    if (t.kind !== 'rot' || !which.has(t.bone)) continue;
    const o = t.bone * 4;
    const keys = Math.ceil(frames / EVERY);
    const times = Uint16Array.from({ length: keys + 1 }, (_, k) => Math.min(frames, k * EVERY));
    const values = new Int16Array((keys + 1) * 4);
    times.forEach((at, k) => {
      const mid = rots[at % frames];
      const sum = [0, 0, 0, 0];
      for (let d = -far; d <= far; d++) {
        const q = rots[(((at + d) % frames) + frames) % frames];
        let dot = 0;
        for (let c = 0; c < 4; c++) dot += q[o + c] * mid[o + c];
        const w = Math.exp(-0.5 * (d / wide) ** 2) * (dot < 0 ? -1 : 1);
        for (let c = 0; c < 4; c++) sum[c] += q[o + c] * w;
      }
      const n = 32767 / (Math.hypot(sum[0], sum[1], sum[2], sum[3]) || 1);
      for (let c = 0; c < 4; c++) values[k * 4 + c] = Math.round(sum[c] * n);
    });
    out.set(t, { ...t, times, values });
  }
  return out;
}

const kept = new WeakMap<ModelClip, readonly Track[]>();
const done = new WeakSet<CreatureModel>();

/** Mends the loops of `model`: its `legs` (every bone of them) as they are, what `trembles` stilled. Once for each model. */
export function mendLoops(model: CreatureModel, legs: ReadonlySet<number>, trembles?: RegExp): void {
  if (done.has(model)) return;
  done.add(model);
  const which = new Set(trembles ? model.bones.flatMap((b, i) => (trembles.test(b.name) ? [i] : [])) : []);
  for (const clip of model.clips.values()) {
    if (!clip.loop) continue;
    const still = which.size ? stilled(model, clip, which) : null;
    kept.set(clip, clip.tracks.map((t) => still?.get(t) ?? (legs.has(t.bone) ? t : closed(t, clip.frames))));
  }
}

/** A clip's tracks, a loop's closing as they should. */
export const tracksOf = (clip: ModelClip): readonly Track[] => kept.get(clip) ?? clip.tracks;

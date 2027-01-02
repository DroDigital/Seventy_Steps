/**
 * What is mended of the clips' own keys (docs/BOSS_MOTION.md), in a copy: the files are as they were made. Each clip as it is first
 * asked for (`tracksOf`).
 *
 * Where a joint jolts. The maker kept every part off every other key by key, and where the way between two keys was not clear an arm, a
 * feeler or a fold was put over to the other side in one frame, by as much as seventy degrees, to lie still again: eleven thousand times
 * in the bosses' clips. No living joint does that. So how fast a joint turns may change by only so much from one frame to the next
 * (`JOLT`); where it changes by more the turn is drawn over the few frames about it (steady.ts), but never near a frame that must be as it
 * was made (strike.ts): what struck still strikes. A leg's joints were set together to put its foot where it is, so they are drawn so
 * together, and in a gait not at all. A limb of many joints is drawn so together as well, by how its end is seen to go: ten joints that each
 * go over by a little in one frame flick the tip of it like a whip (2027-01-01); but the arms a mass goes on are its legs, and are left in a
 * gait as those are. Where something only comes down on the ground, that and what bears it must be as made, and nothing else. And what is
 * put somewhere else on that very frame is left to: that is done where it is not seen (Zann's pages, the robe that falls empty).
 *
 * Where a loop closes: in some of the clips the frame a loop begins and ends on was kept a jolt off the motion either side of it (the
 * Other Gods' trunks by thirty degrees): once a round the body shivers. That one key is put back between its neighbours; a loop that
 * closes as it should is left as it is. A quick turning back that is the motion's own, a feeler's whip, is known by there being others
 * like it in the loop.
 *
 * And what trembles: Wilbur Whateley's twenty feelers were each kept off the others and off his belly key by key, and turn back and
 * forth by twenty degrees a frame. Such parts, named in his motion (`trembles`), are drawn through the middle of it all the way. No Three.js.
 */

import { JOLT } from '../../../data/motion/motionTuning';
import type { CreatureModel, ModelClip } from '../modelFormat';
import type { Rig } from './rig';
import { joltsOf, mayJolt, REACH, steadied, type Track, turnsOf } from './steady';
import { fallsOf, type Moment, momentsOf, strikesOf } from './strike';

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

/** The frames at which each bone of `clip` is put somewhere else at once, itself or with what carries it: in one frame, and not as it goes there. */
function putElsewhere(model: CreatureModel, clip: ModelClip): Map<number, readonly number[]> {
  const own = new Map<number, number[]>();
  for (const { kind, bone, times, values, scale } of clip.tracks) {
    if (kind !== 'pos') continue;
    const far = (JOLT.elsewhere * model.height * 32767) / scale;
    const goes = (i: number): number => { // how far it goes a frame from key i to the next
      if (i < 0 || i >= times.length - 1) return 0;
      const [a, b] = [i * 3, i * 3 + 3];
      return Math.hypot(values[b] - values[a], values[b + 1] - values[a + 1], values[b + 2] - values[a + 2]) / (times[i + 1] - times[i]);
    };
    for (let i = 0; i < times.length - 1; i++) {
      if (times[i + 1] - times[i] > 1) continue;
      const most = goes(i);
      if (most < far || Math.max(goes(i - 1), goes(i + 1)) > most / 3) continue;
      const at = own.get(bone);
      if (at) at.push(times[i]);
      else own.set(bone, [times[i]]);
    }
  }
  if (!own.size) return own;
  const all = new Map<number, readonly number[]>();
  model.bones.forEach(({ parent }, b) => {
    const at = [...(all.get(parent) ?? []), ...(own.get(b) ?? [])];
    if (at.length) all.set(b, at);
  });
  return all;
}

/** How many frames about each frame a joint is to be drawn through for its `jolts` to be gone, those over `most`: the most of what `wide` says and that. */
function widen(jolts: Float32Array, frames: number, loop: boolean, wide: Float32Array, most: number): void {
  for (let f = 0; f <= frames; f++) {
    if (jolts[f] < most * JOLT.over) continue;
    const w = Math.min(loop ? JOLT.wideLoop : JOLT.wide, 0.5 * Math.sqrt(jolts[f] / most));
    const far = w * REACH;
    for (let d = -Math.ceil(far + JOLT.eases); d <= far + JOLT.eases; d++) {
      const g = loop ? (((f + d) % frames) + frames) % frames : f + d;
      if (g < 0 || g > frames) continue;
      wide[g] = Math.max(wide[g], w * Math.min(1, Math.max(0, (far + JOLT.eases - Math.abs(d)) / JOLT.eases)));
    }
  }
  if (loop) wide[frames] = wide[0];
}

/** `wide` kept off the frames that must be as they were made: in `moments`, at `places`, and at the two ends of what is no loop. */
function spare(wide: Float32Array, frames: number, loop: boolean, moments: readonly Moment[], places: readonly number[] | undefined): void {
  for (let f = 0; f <= frames; f++) {
    if (!wide[f]) continue;
    let clear = loop ? Infinity : Math.min(f, frames - f);
    for (const [from, to] of moments) clear = Math.min(clear, f < from ? from - f : f > to ? f - to : 0);
    if (places) for (const at of places) clear = Math.min(clear, f <= at ? at - f : f - at - 1);
    wide[f] = Math.min(wide[f], clear / REACH);
  }
}

/** The limbs of `model` that are chains: each run of bones of one name, by number, one borne by the other (feelerL0_0 to feelerL0_9), and each arm from the shoulder to the hand; none of them a leg's. */
export function chainsOf({ bones }: CreatureModel, rig: Rig): (readonly number[])[] {
  const legs = new Set(rig.legs.flatMap((l) => [...l.bones, ...l.below]));
  const stem = (b: number): string => bones[b].name.replace(/\d+/g, '#');
  const next = bones.map(() => -1);
  const borne = new Set<number>();
  bones.forEach(({ name, parent }, b) => {
    if (parent < 0 || legs.has(b) || legs.has(parent) || next[parent] >= 0 || !/\d/.test(name) || stem(parent) !== stem(b)) return;
    next[parent] = b;
    borne.add(b);
  });
  const runs = bones.flatMap((_, b) => {
    if (borne.has(b) || next[b] < 0) return [];
    const run = [b];
    while (next[run[run.length - 1]] >= 0) run.push(next[run[run.length - 1]]);
    return [run];
  });
  const arms = rig.arms.map(({ shoulder, upper, fore, hand }) => [shoulder, upper, fore, hand].filter((b) => b >= 0 && !legs.has(b)));
  return [...runs, ...arms].filter((run) => run.length > 2);
}

/** How each joint of a chain stands against what bears the chain, from how each stands against the one before it (`turns`; null: it does not turn): into `turns` of the chain. */
export function alongOf(turns: readonly (Float32Array | null)[], frames: number): Float32Array[] {
  let was: Float32Array | null = null;
  return turns.map((own) => {
    const out = new Float32Array((frames + 1) * 4);
    for (let o = 0; o < out.length; o += 4) {
      const [ax, ay, az, aw] = was ? [was[o], was[o + 1], was[o + 2], was[o + 3]] : [0, 0, 0, 1];
      const [bx, by, bz, bw] = own ? [own[o], own[o + 1], own[o + 2], own[o + 3]] : [0, 0, 0, 1];
      out[o] = aw * bx + ax * bw + ay * bz - az * by;
      out[o + 1] = aw * by - ax * bz + ay * bw + az * bx;
      out[o + 2] = aw * bz + ax * by - ay * bx + az * bw;
      out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
    }
    was = out;
    return out;
  });
}

interface Mender { model: CreatureModel; legOf: ReadonlyMap<number, number>; legs: number; rig: Rig; chains: readonly (readonly number[])[]; goesOn: ReadonlySet<number>; trembles: ReadonlySet<number> }

/** The tracks of `clip` with what is wrong with them mended. */
function mended({ model, legOf, legs, rig, chains, goesOn, trembles }: Mender, clip: ModelClip): readonly Track[] {
  const frames = Math.round(clip.frames);
  if (frames < 4) return clip.tracks;
  const { loop } = clip;
  const least = (loop ? JOLT.loop : JOLT.most) * JOLT.over;
  const wides: (Float32Array | undefined)[] = []; // for each leg, how wide it is drawn: all its joints alike
  const jolts = new Float32Array(frames + 1);
  const work = clip.tracks.map((t): { own: Track; turns: Float32Array; wide: Float32Array } | null => {
    const leg = legOf.get(t.bone) ?? -1;
    if (t.kind !== 'rot' || (leg >= 0 && clip.stride > 0)) return null;
    const own = loop && leg < 0 ? closed(t, clip.frames) : t;
    const shivers = trembles.has(t.bone);
    if (!shivers && !mayJolt(own, least)) return leg >= 0 || own !== t ? { own, turns: NONE, wide: NONE } : null;
    const turns = turnsOf(own, frames);
    const wide = leg >= 0 ? (wides[leg] ??= new Float32Array(frames + 1)) : new Float32Array(frames + 1);
    if (shivers) wide.fill(Math.min(JOLT.trembles, frames / 12));
    else {
      joltsOf(turns, frames, loop, jolts);
      widen(jolts, frames, loop, wide, loop ? JOLT.loop : JOLT.most);
    }
    return { own, turns, wide };
  });
  // and each chain by what its end does
  const at = new Map(clip.tracks.flatMap((t, i) => (t.kind === 'rot' ? [[t.bone, i] as const] : [])));
  for (const chain of chains) {
    if (clip.stride > 0 && goesOn.has(chain[0])) continue;
    const rows = chain.map((b) => at.get(b) ?? -1);
    if (!rows.some((i) => i >= 0 && mayJolt(work[i]?.own ?? clip.tracks[i], (JOLT.most * JOLT.over) / chain.length))) continue;
    const turns = rows.map((i) => (i < 0 ? null : work[i]?.turns.length ? work[i]!.turns : turnsOf(work[i]?.own ?? clip.tracks[i], frames)));
    const wide = new Float32Array(frames + 1);
    for (const along of alongOf(turns, frames)) {
      joltsOf(along, frames, loop, jolts);
      widen(jolts, frames, loop, wide, JOLT.most);
    }
    if (wide.some((v) => v > 0)) rows.forEach((i, k) => {
      if (i < 0) return;
      const w = work[i];
      work[i] = { own: w?.own ?? clip.tracks[i], turns: turns[k]!, wide: wide.map((v, f) => Math.max(v, w?.wide[f] ?? 0)) };
    });
  }
  const strikes = strikesOf(rig, clip);
  const falls = fallsOf(model, clip);
  let places: ReturnType<typeof putElsewhere> | null = null;
  return clip.tracks.map((t, i) => {
    const w = work[i];
    if (!w) return t;
    const wide = wides[legOf.get(t.bone) ?? legs] ?? w.wide;
    if (!wide.some((v) => v > 0)) return w.own;
    places ??= putElsewhere(model, clip);
    spare(wide, frames, loop, legOf.has(t.bone) ? momentsOf(rig, clip) : [...strikes, ...falls.filter(({ bones }) => bones.has(t.bone)).map(({ at }) => at)], places.get(t.bone));
    return wide.some((v) => v > 0) ? steadied(w.own, w.turns.length ? w.turns : turnsOf(w.own, frames), wide, frames, loop) : w.own;
  });
}

const NONE = new Float32Array(0);
const menders = new WeakMap<ModelClip, Mender>();
const kept = new WeakMap<ModelClip, readonly Track[]>();
const waiting = new WeakMap<CreatureModel, ModelClip[]>(); // those of a model's clips that nothing has asked for yet

/** Has the clips of `model` mended as they are asked for, `trembles` drawn through the middle of its trembling; `goesOn`: the arms it goes on, that has no legs. */
export function mendClips(model: CreatureModel, rig: Rig, trembles?: RegExp, goesOn?: RegExp): void {
  if (waiting.has(model)) return;
  const named = (which?: RegExp): Set<number> => new Set(model.bones.flatMap((b, i) => (which?.test(b.name) ? [i] : [])));
  const mender: Mender = {
    model, rig, legs: rig.legs.length, chains: chainsOf(model, rig),
    legOf: new Map(rig.legs.flatMap((l, i) => [...l.bones, ...l.below].map((b) => [b, i] as const))),
    goesOn: named(goesOn), trembles: named(trembles),
  };
  const clips = [...model.clips.values()];
  for (const clip of clips) menders.set(clip, mender);
  waiting.set(model, clips.reverse());
}

/** Mends one more of `model`'s clips, so that few are left to be when they are first played: once a picture, till all are. */
export function mendNext(model: CreatureModel): void {
  const left = waiting.get(model);
  while (left?.length) {
    const clip = left.pop()!;
    if (kept.has(clip)) continue;
    tracksOf(clip);
    return;
  }
}

/** A clip's tracks, mended if they are those of a body that has a life. */
export function tracksOf(clip: ModelClip): readonly Track[] {
  const had = kept.get(clip);
  if (had) return had;
  const mender = menders.get(clip);
  if (!mender) return clip.tracks;
  const tracks = mended(mender, clip);
  kept.set(clip, tracks);
  return tracks;
}

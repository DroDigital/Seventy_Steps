/**
 * The frames of a clip that must be drawn as they were made (docs/BOSS_MOTION.md): those a blow strikes at (what the picture shows then is
 * what the simulation does), the one a thing is thrown or let go at, and those a hand or a claw comes down at. What is laid over a clip
 * gives way before each of them and comes back after. Pure numbers, no Three.js.
 */

import { STRIKE } from '../../../data/motion/motionTuning';
import type { CreatureModel, ModelClip } from '../modelFormat';
import { smooth } from './drift';
import { underneath, type Rig } from './rig';

export type Moment = readonly [from: number, to: number];

const SAID = /^(snd_|gore_|cry|whole$|swap$|rises$|down$|up$|hit[01]$)/; // markers that are heard, or that time something else

const found = new WeakMap<ModelClip, readonly Moment[]>();

/** The moments of `clip`, in its frames, in order. */
export function momentsOf(rig: Rig, clip: ModelClip): readonly Moment[] {
  let moments = found.get(clip);
  if (moments) return moments;
  const { markers } = clip;
  const steps = new Set(rig.legs.map((l) => l.foot)); // (a foot's own contact is the feet's business: feet.ts)
  const all: Moment[] = [];
  if (markers.hit0 && markers.hit1) markers.hit0.forEach((f, i) => all.push([f, markers.hit1[i] ?? f]));
  for (const name in markers) if (!SAID.test(name) && !steps.has(name) && !/^foot|^heel|^toe/.test(name)) for (const f of markers[name]) all.push([f, f]);
  moments = all.sort((a, b) => a[0] - b[0]);
  found.set(clip, moments);
  return moments;
}

const FALLS = /^land/; // where something of it only comes down on the ground
const struck = new WeakMap<ModelClip, readonly Moment[]>();

/** Those of them at which `clip` strikes, or lets something go: not where it only comes down on the ground, which what is laid over its trunk need not wait for (2026-12-29). */
export function strikesOf(rig: Rig, clip: ModelClip): readonly Moment[] {
  let strikes = struck.get(clip);
  if (strikes) return strikes;
  const { markers } = clip;
  const falls = new Set(Object.keys(markers).filter((name) => FALLS.test(name)).flatMap((name) => markers[name]));
  const [from, to] = [markers.hit0 ?? [], markers.hit1 ?? []];
  strikes = momentsOf(rig, clip).filter(([a, b]) => !falls.has(a) || a !== b || from.some((f, i) => a >= f && a <= (to[i] ?? f)));
  struck.set(clip, strikes);
  return strikes;
}

/** Each frame at which something of `model` comes down on the ground in `clip`, and what that concerns: the bone that does, what bears it and what it bears (or all of it, where the mark names none). */
export function fallsOf(model: CreatureModel, clip: ModelClip): { at: Moment; bones: ReadonlySet<number> }[] {
  const { bones } = model;
  return Object.entries(clip.markers).flatMap(([name, frames]) => {
    if (!FALLS.test(name)) return [];
    const bone = bones.findIndex((b) => b.name === name.replace(/^land\d*_?/, ''));
    const all = new Set<number>(bone < 0 ? bones.keys() : underneath(model, bone));
    for (let b = bone; b >= 0; b = bones[b].parent) all.add(b);
    return frames.map((f) => ({ at: [f, f] as const, bones: all }));
  });
}

/** How near frame `f` is to a strike: 1 in it, 0 clear of it. `root`: the time its size takes, against a man's (a giant has further to come back to its clip). */
export function strikeAt(moments: readonly Moment[], f: number, root: number): number {
  let most = 0;
  const longer = Math.min(STRIKE.longer, Math.max(1, root));
  for (const [from, to] of moments) {
    const off = f < from ? (from - f) / (STRIKE.before * longer) : f > to ? (f - to) / (STRIKE.after * longer) : 0;
    if (off < 1) most = Math.max(most, 1 - smooth(off));
  }
  return most;
}

/** How many frames `f` is from the nearest of the frames that must be as they were made, the clip's two ends among them. */
export function clearOf(moments: readonly Moment[], f: number, frames: number): number {
  let least = Math.min(f, frames - f);
  for (const [from, to] of moments) least = Math.min(least, f < from ? from - f : f > to ? f - to : 0);
  return Math.max(0, least);
}

/** Seconds from `frame` until it strikes: nought in the midst of it, Infinity if it does no more. */
export function soonOf(moments: readonly Moment[] | null, frame: number): number {
  for (const [from, to] of moments ?? []) if (frame <= to) return Math.max(0, from - frame) / 60;
  return Infinity;
}

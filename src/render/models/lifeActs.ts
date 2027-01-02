/**
 * What a small life does with its body (2026-12-31; its doings are critterLife.ts's, its bodies tools/fauna's): which clip it plays, and how fast. A
 * bird sits, calls, crouches and springs as it takes fright, beats up and away, and then beats and rides by turns; a cat sits down as it comes to
 * rest, lies, gets up before it walks; a rat runs with its feet at the pace of the ground. No Three.js.
 */

import type { LifeModel } from '../../data/lifeModels';
import { SIM } from '../../data/tuning';
import type { Rng } from '../../core/rng';
import { noteAt } from '../chorus';
import type { Life } from '../critterLife';
import type { ClipPlay } from './clipPlay';

/** How far a bull-frog is through its note (render/chorus.ts); undefined: it is silent. */
export const noteOf = (l: Life, t: number): number | undefined => noteAt(t, l.x, l.z, (l.phase * 0.618) % 1);

/** What one keeps of its own between frames. */
export interface Acts {
  readonly rng: Rng;
  rest: string; // the clip it rests in
  rested: boolean; // ...chosen since it last went
  rides: boolean; // on spread wings, not beating
  until: number; // when it changes from the one to the other
  calls: boolean; // it has cried, and has yet to be seen to
  frame: number; // where the clip of what it does was when it was last looked at
}

export const createActs = (rng: Rng): Acts => ({ rng, rest: 'sit', rested: false, rides: false, until: 0, calls: false, frame: Infinity });

const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();

/** How fast a stride's clip goes for the ground under it to be still: `pace` m/s, of a body `scale` times its model. */
export function strideRate(play: ClipPlay, name: string, pace: number, scale: number): number {
  const clip = play.clipOf(name);
  return clip && clip.stride > 0 ? (pace * clip.frames) / (SIM.hz * clip.stride * scale) : 1;
}

const WILD_RESTS = { high: ['sit', 'sit', 'lie', 'lie', 'stand'], low: ['sit', 'sit', 'sit', 'lie', 'stand'] } as const;
const SIDLES = 0.6; // m/s a crab runs from
const GREAT = 0.7; // metres: what is larger has to gather way, and its stride with it
const RUNS = [1.1, 1.5] as const; // m/s: below the first it walks, past the second it runs

/** On its perch: the rate its clip goes at. */
export function onPerch(l: Life, a: Acts, play: ClipPlay): number {
  const spring = play.clipOf('spring');
  if (l.mode === 'flee' && spring) {
    const frame = spring.frames + l.t * SIM.hz; // (its last frame as it leaves)
    if (frame < 0) return 1;
    play.play('spring', 0.06, 0);
    play.frame = Math.min(spring.frames, frame);
    a.calls = false;
    return 0;
  }
  if (a.calls && play.has('call')) play.play('call', 0.12);
  a.calls = false;
  if (play.name !== 'call' || play.done) play.play('sit', 0.25, a.rng() * 600);
  return 1;
}

const FLED = 2.4; // seconds a bird that has taken fright beats before it first rides

/** On the wing, `t` the time now. */
export function onWing(l: Life, a: Acts, play: ClipPlay, life: LifeModel, t: number): number {
  const rise = play.clipOf('rise');
  if (rise && l.mode === 'flee' && !l.pass && l.t * SIM.hz < rise.frames) {
    play.play('rise', 0.02, 0);
    play.frame = l.t * SIM.hz;
    return 0;
  }
  if (play.name === 'rise') play.play('flap', 0.05, 0);
  if (life.beats && life.rides && play.has('glide') && t > a.until && (l.pass || l.t > FLED)) {
    a.rides = a.until > 0 ? !a.rides : !l.pass; // (one that has fled that long rides at once; a flock's are all beating as it comes)
    a.until = t + between(a.rng, a.rides ? life.rides : life.beats);
  } else if (!l.pass && l.mode === 'flee' && l.t <= FLED) a.rides = false;
  play.play(a.rides ? 'glide' : 'flap', 0.3, a.rng() * 300);
  return a.rides ? 1 : 1 + Math.max(-0.25, Math.min(0.3, l.vy * 0.12));
}

/** One whose own life says what it does and how it goes (roundLife.ts). */
function asTold(l: Life, play: ClipPlay, scale: number): number {
  if (l.mode !== 'rest' && l.gait) {
    play.play(l.gait, 0.18, play.clip?.stride ? (play.frame / play.clip.frames) * (play.clipOf(l.gait)?.frames ?? 0) : 0); // (from one gait into the other in step)
    return strideRate(play, l.gait, Math.hypot(l.vx, l.vz), scale);
  }
  const act = l.act && play.has(l.act) ? l.act : 'stand';
  const moves = !play.clipOf(act)?.loop; // (a move that is played through is come to at once: what it begins in is what was)
  play.play(act, moves ? 0.16 : play.clip && !play.clip.loop ? 0.22 : 0.34, 0);
  return 1;
}

/** On its feet, sat down or lying. */
export function onLegs(l: Life, a: Acts, play: ClipPlay, scale: number, t = 0): number {
  if (l.rover || l.drinker) return asTold(l, play, scale);
  if (l.mode === 'flee' && l.act && play.has(l.act)) { // (it does not go: it shuts; or it leaps, and is as far through its leap as it has come)
    a.rested = false;
    play.play(l.act, 0.06, 0);
    if (l.through === undefined) return 1;
    play.frame = l.through * play.clip!.frames;
    return 0;
  }
  if (l.def.habit === 'bask' && (l.mode === 'flee' || l.mode === 'move')) { // a lizard: over the stone in a flash, or up again by starts
    a.rested = false;
    const pace = Math.hypot(l.vx, l.vz);
    if (l.mode === 'flee' ? l.t < 0 : pace < 0.05) return play.play('alert', 0.07), 1;
    play.play('run', 0.05);
    return strideRate(play, 'run', l.def.speed * (l.mode === 'flee' ? 1 : 0.34), scale);
  }
  if (l.def.sidles && (l.mode === 'flee' || l.mode === 'move')) { // a crab: in starts, its legs going the way it goes, and stock still between
    a.rested = false;
    const pace = Math.hypot(l.vx, l.vz);
    if (pace < 0.03) return play.play(l.mode === 'flee' && l.t < 0 ? 'alert' : 'sit', 0.09), 1;
    const gait = pace > SIDLES ? 'run' : 'walk';
    play.play(gait, 0.07);
    return strideRate(play, gait, pace, scale) * (l.side ?? 1);
  }
  if (l.mode === 'flee') {
    a.rested = false;
    if (l.t < 0) return play.play(l.company ? 'alert' : 'stand', 0.14), 1;
    if (l.fall !== undefined && l.t < l.fall && play.has('leap')) {
      play.play('leap', 0.07, 0);
      play.frame = (l.t / l.fall) * play.clip!.frames;
      return 0;
    }
    play.play('run', 0.12);
    return strideRate(play, 'run', l.def.size > GREAT ? Math.hypot(l.vx, l.vz) : l.def.speed, scale);
  }
  if (l.mode === 'move') {
    a.rested = false;
    if (l.t < 0) { // getting up
      if (play.name === 'sit' || play.name === 'down') play.play('up', 0.14);
      else if (play.name === 'lie') play.play('stand', 0.5);
      return 1;
    }
    const pace = Math.hypot(l.vx, l.vz);
    const runs = play.has('run') && (play.name === 'run' ? pace > RUNS[0] : pace > RUNS[1]);
    const gait = runs || !play.has('walk') ? 'run' : 'walk';
    play.play(gait, 0.16);
    return strideRate(play, gait, pace, scale) * (l.company?.herd.line ? (l.side ?? 1) : 1); // (one of a row goes either way, and never turns)
  }
  if (l.act === 'pipe' && play.has('pipe')) { // a bull-frog: its throat is filled by the fireflies' clock, and between its notes it sits
    a.rested = false;
    const note = noteOf(l, t);
    if (note === undefined) return play.play('sit', 0.25, a.rng() * 600), 1;
    play.play('pipe', 0.1, 0);
    play.frame = note * play.clip!.frames;
    return 0;
  }
  if (l.act && play.has(l.act)) { // what one of a company does: it feeds, listens, sits
    a.rested = false;
    play.play(l.act, play.name === 'walk' || play.name === 'run' ? 0.3 : 0.45, l.act === 'alert' || !play.clipOf(l.act)?.loop ? 0 : a.rng() * 600);
    const now = play.clip!.frames ? play.frame % play.clip!.frames : 0;
    if (l.def.slaps?.some((at) => a.frame < at && now >= at)) l.splash = true; // (it throws itself flat on the water)
    a.frame = now;
    return 1;
  }
  if (!a.rested) {
    const rests = l.nest.set?.pose ? [l.nest.set.pose] : l.high ? WILD_RESTS.high : WILD_RESTS.low;
    a.rest = [rests[Math.floor(a.rng() * rests.length)], 'sit', 'idle'].find((name) => play.has(name)) ?? 'idle';
    a.rested = true;
  }
  if (!play.clip) play.play(a.rest, 0, a.rng() * 900);
  else if (play.name !== a.rest) restIn(a.rest, play);
  return 1;
}

/** Comes to rest in `rest`: to sit or to lie it lets itself down first. */
function restIn(rest: string, play: ClipPlay): void {
  if (rest === 'stand' || !play.has('down')) return play.play(rest, 0.3);
  if (play.name !== 'down' && play.name !== 'sit') return play.play('down', 0.18);
  if (play.done || play.name === 'sit') play.play(rest, rest === 'lie' ? 0.8 : 0.2);
}

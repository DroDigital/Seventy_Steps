/**
 * No great adversary is ever put from one pose to another in a single picture (docs/BOSS_MOTION.md; the author, 2026-12-20: "Make sure
 * no animation (for this and future ones) ever looks stiff"): the jolts its clips were made with are drawn out, but never where a blow
 * lands; it comes round where it stands in steps of its own, not in a patter; and as it sets off, stops, turns back, looks behind it or
 * holds a wound, no part of it leaps.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import { FEET, WHEEL } from '../src/data/motion/motionTuning';
import type { Variant } from '../src/data/registry';
import { gaitOf } from '../src/render/models/life/gait';
import { alongOf, chainsOf, tracksOf } from '../src/render/models/life/mend';
import { joltsOf, turnsOf } from '../src/render/models/life/steady';
import { fallsOf, momentsOf, strikesOf, type Moment } from '../src/render/models/life/strike';
import { resolveCreature, toCombatant } from '../src/systems/creatures';
import { ADVERSARIES, blowOn, living, sharpest, type Living } from './lifeRig';

const BODIES = [...ADVERSARIES, 'curwen_pit_thing'].sort();
const FAR = 9; // frames from where a clip must be as it was made: from there on nothing of a jolt is left
const LANDS = /^mask/; // what is thrown down stops at once, where it strikes the floor

/** How many frames `f` of a clip is from any of `moments` and, if it is no loop, from its ends. */
const clearOf = (moments: readonly Moment[], f: number, frames: number, loop: boolean): number => Math.min(loop ? Infinity : Math.min(f, frames - f), ...moments.map(([from, to]) => (f < from ? from - f : f > to ? f - to : 0)));

describe('the clips of a great adversary', () => {
  it.each(BODIES)('%s: its joints are put over in no single frame, and strike where they were made to', (id) => {
    const { model, rig } = living(id);
    const legs = new Set(rig.legs.flatMap((l) => [...l.bones, ...l.below]));
    const sharp: string[] = [];
    const off: string[] = [];
    let kept = 0;
    for (const clip of model.clips.values()) {
      const frames = Math.round(clip.frames);
      const [all, strikes, falls] = [momentsOf(rig, clip), strikesOf(rig, clip), fallsOf(model, clip)];
      const tracks = tracksOf(clip);
      const jolts = new Float32Array(frames + 1);
      clip.tracks.forEach((made, i) => {
        const now = tracks[i];
        if (now === made) {
          kept++;
          return;
        }
        const where = `${clip.name} ${model.bones[made.bone].name}`;
        if (legs.has(made.bone) && clip.stride > 0) off.push(`${where}: a leg of a gait`);
        const [was, is] = [turnsOf(made, frames), turnsOf(now, frames)];
        const moments = legs.has(made.bone) ? all : [...strikes, ...falls.filter(({ bones }) => bones.has(made.bone)).map(({ at }) => at)]; // (where a hand comes down it is that arm that must be as made, and the trunk that bears it, and no feeler of the face)
        for (const [from, to] of moments) {
          for (let f = Math.max(0, Math.round(from)); f <= Math.min(frames, Math.round(to)); f++) {
            let dot = 0;
            for (let c = 0; c < 4; c++) dot += was[f * 4 + c] * is[f * 4 + c];
            const deg = (Math.acos(Math.min(1, Math.abs(dot))) * 360) / Math.PI;
            if (deg > 0.3) off.push(`${where}@${f}: ${deg.toFixed(1)} degrees`);
          }
        }
        joltsOf(is, frames, clip.loop, jolts);
        if (LANDS.test(model.bones[made.bone].name)) return;
        const most = clip.loop ? 9 : 32;
        for (let f = 0; f <= frames; f++) if (jolts[f] > most && clearOf(moments, f, frames, clip.loop) > FAR) sharp.push(`${where}@${f}: ${jolts[f].toFixed(0)}`);
      });
    }
    expect(kept, 'what has no jolt is played from the file itself').toBeGreaterThan(0);
    expect(off).toEqual([]);
    expect(sharp).toEqual([]);
  });

  it.each(BODIES)('%s: no end of a limb of many joints is flicked by all of them going over at once', (id) => { // (600 times in all, by as much as 62 degrees, as long as each joint was looked at by itself)
    const { model, rig } = living(id);
    const sharp: string[] = [];
    for (const clip of model.clips.values()) {
      const frames = Math.round(clip.frames);
      const moments = momentsOf(rig, clip);
      const turns = new Map(tracksOf(clip).flatMap((t) => (t.kind === 'rot' ? [[t.bone, turnsOf(t, frames)] as const] : [])));
      const jolts = new Float32Array(frames + 1);
      for (const chain of chainsOf(model, rig)) {
        if (LANDS.test(model.bones[chain[0]].name)) continue;
        alongOf(chain.map((b) => turns.get(b) ?? null), frames).forEach((along, k) => {
          joltsOf(along, frames, clip.loop, jolts);
          for (let f = 0; f <= frames; f++) if (jolts[f] > 40 && clearOf(moments, f, frames, clip.loop) > FAR) sharp.push(`${clip.name} ${model.bones[chain[k]].name}@${f}: ${jolts[f].toFixed(0)}`);
        });
      }
    }
    expect(sharp).toEqual([]);
  });
});

/** How fast the simulation brings a body round where it stands, radians a second. */
function turnsAt(id: string): number {
  const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
  return toCombatant(resolveCreature(base, form as Variant | undefined)!).brain!.params.turnRate;
}

const TREADS = BODIES.filter((id) => motionOf(id)!.steps && living(id).model.clips.has('turn') && living(id).rig.legs.length);

describe('a great adversary that comes round where it stands', () => {
  it.each(TREADS)('%s steps round, no quicker than its size can, on feet that stay', (id) => {
    const l = living(id);
    const rate = turnsAt(id);
    const turn = l.model.clips.get('turn')!;
    const { feet } = gaitOf(l.model, l.rig, turn, false);
    const ticks = l.play(200, (k) => ({ turned: k >= 20 && k < 170 ? rate / 60 : 0 }));
    const seconds = 150 / 60;
    const quickest = (WHEEL.most * 60) / turn.frames;
    l.rig.legs.forEach((leg, i) => {
      if (feet[i].duty >= 1) return;
      const floor = Math.min(...ticks.map((t) => t.feet[i][1]));
      let [slid, steps] = [0, 0];
      let lifted = false; // (off the ground for good: it rolls and quivers a little where it stands)
      for (let k = 21; k < 170; k++) {
        const [a, b] = [ticks[k - 1].feet[i], ticks[k].feet[i]];
        const low = Math.max(a[1], b[1]) < floor + 0.012 * leg.length;
        if (low) slid += Math.hypot(b[0] - a[0], b[2] - a[2]);
        if (low && lifted) steps++;
        lifted = low ? false : lifted || b[1] > floor + 0.03 * leg.length;
      }
      const round = rate * seconds * Math.hypot(...feet[i].mid); // how far the ground under it goes by
      const needs = round / seconds / (FEET.most * leg.length); // the steps a second it takes to cover that, at the end of its reach each time
      expect(steps / seconds, `${leg.foot}: steps a second`).toBeLessThan(Math.max(quickest * 1.25 + 0.8, 2 * needs));
      expect(slid / Math.max(round, 0.3 * leg.length), `${leg.foot}: so much of the way round it slides`).toBeLessThan(0.3);
    });
  });
});

/** The joints whose leaping would be seen: its trunk, neck and head, and its arms to the hands. */
const seen = ({ rig }: Living): number[] => [...new Set([rig.hips, ...rig.trunk, ...rig.crown, ...rig.arms.flatMap((a) => [a.shoulder, a.upper, a.fore, a.hand])])].filter((b) => b >= 0);

describe('what a great adversary is about', () => {
  it.each(BODIES)('%s goes from one thing to the next with nothing of it leaping', (id) => {
    const l = living(id);
    const { speed, brain } = toCombatant(resolveCreature(id) ?? resolveCreature(id.replace(/_(eldritch|boss)$/, ''), id.endsWith('_boss') ? 'boss' : 'eldritch')!);
    const pace = (0.75 * Math.min(speed, 3.4)) / 60;
    const turn = (brain!.params.turnRate * 0.8) / 60;
    const quarry = { left: 0, up: 1.45, ahead: -4 }; // (he has gone behind it)
    const did = [
      ...l.play(30), ...l.play(60, () => ({ moved: { left: 0, ahead: pace } })), ...l.play(40, () => ({ moved: { left: pace, ahead: 0 } })), ...l.play(40),
      ...l.play(40, () => ({ turned: turn })), ...l.play(40, () => ({ turned: -turn })), ...l.play(30), ...l.play(40, () => ({ quarry })), ...l.play(40, (k) => ({ quarry: { ...quarry, left: (k % 20) / 40 - 0.25 } })),
    ];
    const worst = sharpest(l, did, seen(l));
    expect(worst.much, `${worst.bone}@${worst.at}`).toBeLessThan(14);
  });

  it.each(BODIES)('%s takes a wound in its flank, and holds it, with nothing of it leaping', (id) => {
    const l = living(id);
    const [first] = l.play(30);
    const struck = Math.max(l.rig.chest, 0);
    let worst = { much: 0, bone: '', at: 0 };
    for (const from of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
      l.player.wound!(blowOn(l, first, struck, from, true));
      const now = sharpest(l, l.play(110).slice(2), seen(l)); // (the blow itself is as sudden as it is: what comes of it is not)
      if (now.much > worst.much) worst = now;
    }
    expect(worst.much, `${worst.bone}@${worst.at}`).toBeLessThan(16);
  });
});

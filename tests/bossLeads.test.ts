/**
 * What goes first (docs/BOSS_MOTION.md; 2027-01-02). Judges who were shown a body's clips alone beside the same clips with its life laid over
 * them liked the clips better in three things, and in each of them the life had taken from the clip what was good in it: a body that comes
 * round is led by its look and its shoulders, and its hips follow; what a blow does to a body it does at once; and a body that steps out of
 * the way of one drives itself off a foot that stands, and is not simply somewhere else. Here that is held for every one of them.
 */

import { describe, expect, it } from 'vitest';
import { SLIP } from '../src/data/motion/motionTuning';
import { motionOf } from '../src/data/motion/bossMotion';
import type { Variant } from '../src/data/registry';
import { rigOf } from '../src/render/models/life/rig';
import { EVADE } from '../src/systems/bossArena';
import { resolveCreature, toCombatant } from '../src/systems/creatures';
import type { CombatantDef } from '../src/data/placeholders';
import { stepAt } from '../src/systems/travel';
import { ADVERSARIES, living, loadedOf, type Living, type Tick } from './lifeRig';

const DEG = Math.PI / 180;
const BODIES = [...ADVERSARIES, 'curwen_pit_thing'].sort();

function fighter(id: string): CombatantDef {
  const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
  return toCombatant((resolveCreature(id) ?? resolveCreature(base!, form as Variant | undefined))!);
}

/** Which way bone `b` faces over the ground, radians from where it does at rest, off the way the body does. */
function faces(t: Tick, b: number): number {
  const [x, y, z, w] = t.q.subarray(b * 4, b * 4 + 4);
  return Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y));
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** How far bone `b` is before the way the body faces (+) or behind it, degrees, as that comes round to its left: at each tick, against how it stood. */
const before = (ticks: readonly Tick[], b: number, from: number): number[] => ticks.slice(from).map((t) => wrap(faces(t, b) - faces(ticks[from - 1], b)) / DEG);

/** It comes round to its left to one who stands a good way round it, at the pace its fight has it turn. */
function roundTo(l: Living, rate: number): Tick[] {
  const [stands, round, far] = [30, 80 * DEG, 2 + 0.7 * l.model.height];
  return l.play(stands + 24, (k) => {
    const left = k < stands ? 0 : round - (k - stands + 1) * rate; // (he is before it, and then he has gone round it)
    return { turned: k >= stands && left > -rate ? rate : 0, quarry: { left: Math.sin(Math.max(0, left)) * far, up: 1.45, ahead: Math.cos(Math.max(0, left)) * far } };
  });
}

/** How far all of it has gone from how it was at the first of `ticks`, of its height: a mean over its bones. */
const gone = (l: Living, was: Tick, now: Tick): number => {
  const n = l.model.bones.length;
  let sum = 0;
  for (let b = 0; b < n; b++) sum += Math.hypot(now.p[b * 3] - was.p[b * 3], now.p[b * 3 + 1] - was.p[b * 3 + 1], now.p[b * 3 + 2] - was.p[b * 3 + 2]);
  return sum / n / l.model.height;
};

/** A step aside as its fight has it, to its left, from how it stands: at each of the thirty ticks before it, and of the forty after that. */
const stepped = (l: Living): Tick[] => l.play(70, (k) => {
  const frame = k - 30;
  if (frame < 0 || frame >= EVADE.frames) return {};
  return { kind: 'evade', move: 'evade', frame, frames: EVADE.frames, moved: { left: stepAt(EVADE.motion!, frame), ahead: 0 } };
});

/** Those the life steps aside itself, on legs: the others spring or slither there, or leap by a clip of their own. */
const STEPS = BODIES.filter((id) => !motionOf(id)!.place && !loadedOf(id).clips.has('evade') && rigOf(loadedOf(id), motionOf(id)!).legs.some((leg) => leg.side));

describe('a great adversary', () => {
  const DRAGGED = ['daemon_pipers']; // (its heap goes round and its two necks are dragged after, piping on: that is the one it is)
  const turns = BODIES.filter((id) => !motionOf(id)!.place && loadedOf(id).clips.has('turn') && !DRAGGED.includes(id) && rigOf(loadedOf(id), motionOf(id)!).trunk.length);
  it.each(turns)('%s comes round led by its look, or by the top of it, and its hips last', (id) => {
    const l = living(id);
    const { rig } = l;
    const looks = rig.head >= 0 && !!l.motion.gaze;
    const ticks = roundTo(l, Math.min(1.6, fighter(id).brain!.params.turnRate) / 60);
    const top = before(ticks, looks ? rig.head : rig.trunk.at(-1)!, 30);
    const hips = before(ticks, rig.hips, 30);
    const why = `${id}: the top of it ${top.map((v) => v.toFixed(0)).join(' ')}, its hips ${hips.map((v) => v.toFixed(0)).join(' ')}`;
    expect(Math.max(...top), why).toBeGreaterThan(looks ? 2.5 : 1); // it goes before the way the body faces...
    expect(top[11] - hips[11], why).toBeGreaterThan(5); // ...and a fifth of a second on the hips are well behind it
  });

  it.each(BODIES.filter((id) => loadedOf(id).clips.has('stagger')))('%s is thrown out of its balance by a blow as quickly as its clip has it', (id) => {
    const { frames } = loadedOf(id).clips.get('stagger')!;
    const struck = (l: Living): number => {
      const ticks = l.play(37, (k) => (k < 30 ? {} : { kind: 'reaction', move: 'stagger', frame: k - 30, frames }));
      return gone(l, ticks[29], ticks[35]);
    };
    const [clip, life] = [struck(living(id, false)), struck(living(id))];
    expect(life / clip).toBeGreaterThan(0.8); // (a tenth of a second on. What the life lays over it may take it further)
  });

  it.each(STEPS)('%s goes aside from a blow off a foot that stands, and its body comes after that', (id) => {
    const l = living(id);
    const ticks = stepped(l);
    const { legs, hips } = l.rig;
    const long = Math.max(...legs.map((leg) => leg.length));
    const lows = legs.map((_, i) => Math.min(...ticks.map((t) => t.feet[i][1])));
    const up = (t: Tick, i: number, high: number): boolean => t.feet[i][1] - lows[i] > high * long;
    const left = (t: Tick, i: number): boolean => up(t, i, 0.06) || Math.hypot(t.feet[i][0] - ticks[29].feet[i][0], t.feet[i][2] - ticks[29].feet[i][2]) > 0.08 * long;
    const pushes = ticks.slice(30).findIndex((t) => legs.every((_, i) => left(t, i))); // the frame by which none of its feet stands where it stood
    const way = ticks.map((t) => (t.place[0] + t.p[hips * 3] - ticks[29].place[0] - ticks[29].p[hips * 3]) / SLIP.far);
    const least = legs.some((_, i) => up(ticks[29], i, 0.06)) ? 3 : (l.motion.slips ?? 1) < 1 ? 4 : 5; // (one that stands with a foot up already has only the other to push with; and one that is robed to the floor, or old, goes off a shorter step)
    if (SLIP.far / long < SLIP.strides) expect(pushes).toBeGreaterThanOrEqual(least); // (one that has no legs to speak of is flung there whole)
    if (SLIP.far / long < SLIP.steps[0]) expect(ticks.slice(30).filter((t) => legs.every((_, i) => up(t, i, 0.1)))).toEqual([]); // (what is so great that this is one stride of it strides, and is never in the air)
    expect(way[32]).toBeLessThan(SLIP.far / long < SLIP.strides ? 0.08 : 0.2); // (three frames on the simulation has it nearly a quarter of the way: that was the snap)
    expect(Math.abs(way[69] - 1)).toBeLessThan(0.1);
  });
});

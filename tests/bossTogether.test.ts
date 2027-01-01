/**
 * What a body's life lays over its clips where two things want the same limb, or one ends as another begins (docs/BOSS_MOTION.md;
 * 2027-01-01): each of these was seen in the game's own fights before it was mended, and is held here where it was seen.
 */

import { describe, expect, it } from 'vitest';
import { castOf } from '../src/data/motion/casts';
import { motionOf } from '../src/data/motion/bossMotion';
import { HABITS } from '../src/data/motion/motionTuning';
import type { Motion } from '../src/data/motion/motionTypes';
import type { Variant } from '../src/data/registry';
import { addsOf, movedIn } from '../src/render/models/life/gesture';
import { habitsOf, layHabits } from '../src/render/models/life/habit';
import { LOOPS_MOST, createLoops, createRounds, layLoops, sayLoop } from '../src/render/models/life/loops';
import { createLay } from '../src/render/models/life/stand';
import type { PlayInput } from '../src/render/models/modelPlayer';
import { resolveCreature, toCombatant } from '../src/systems/creatures';
import { ADVERSARIES, blowOn, living, loadedOf, type Living, type Tick } from './lifeRig';

const DEG = 180 / Math.PI;
const IDLE = ADVERSARIES.filter((id) => motionOf(id)!.habits?.length);

/** What the simulation knows of the body `id`. */
function fighterOf(id: string): ReturnType<typeof toCombatant> {
  const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
  return toCombatant(resolveCreature(base!, form as Variant | undefined)!);
}

/** `l` does its blow `name`, and stands for `after` ticks. */
function strikes(l: Living, id: string, name: string, after = 0): Tick[] {
  const { frames, hit } = fighterOf(id).moves[name]!;
  const blow = l.play(frames, (f): Partial<PlayInput> => ({ kind: 'attack', move: name, frame: f, frames, window: hit?.window }));
  return [...blow, ...(after ? l.play(after) : [])];
}

const named = (l: Living, name: string): number => l.model.bones.findIndex((b) => b.name === name);

/** How far bone `b` turns from one tick to the next, degrees. */
function turnOf(a: Tick, c: Tick, b: number): number {
  const o = b * 4;
  return 2 * DEG * Math.acos(Math.min(1, Math.abs([0, 1, 2, 3].reduce((sum, k) => sum + a.q[o + k]! * c.q[o + k]!, 0))));
}

/** How far bone `b` is from where it is in `c`, metres. */
const between = (a: Tick, c: Tick, b: number): number => Math.hypot(...[0, 1, 2].map((k) => a.p[b * 3 + k]! - c.p[b * 3 + k]!));

describe('the habits of one that waits', () => {
  it.each(IDLE)('of %s never have hold of one limb two at a time, and none begins while it speaks', (id) => {
    const model = loadedOf(id);
    const [lay, move] = [createLay(model.bones.length), new Float32Array(3)];
    const root = Math.sqrt(Math.max(1, model.height / 1.8));
    const habits = habitsOf(model, motionOf(id)!.habits!, 0.3, root);
    const begun = new Set<unknown>();
    for (let t = 0; t < 240; t += 1 / 30) {
      layHabits(habits, lay, move, 1 / 30, 1, 1, root, null);
      for (const act of habits.acts) begun.add(act.gesture);
      const held = habits.acts.flatMap((act) => [...act.uses]);
      expect(new Set(held).size, `${id} at ${t.toFixed(1)}`).toBe(held.length);
    }
    expect(begun.size).toBe(habits.list.length); // (and none of them is kept from ever coming)
    habits.acts.length = 0;
    for (let t = 0; t < 60; t += 1 / 30) layHabits(habits, lay, move, 1 / 30, 1, 1, root, new Set());
    expect(habits.acts).toHaveLength(0);
    layHabits(habits, lay, move, 1 / 30, 1, 1, root, null);
    expect(habits.acts).toHaveLength(0);
    for (let t = 0; t < HABITS.quiet * root + 30; t += 1 / 30) layHabits(habits, lay, move, 1 / 30, 1, 1, root, null);
    expect(habits.acts.length + begun.size).toBeGreaterThan(0);
  });
});

it('what is laid over a loop comes on from rest, however loud that loop is as an act ends', () => {
  const model = loadedOf('black_man');
  const adds = addsOf(model, motionOf('black_man')!.adds!);
  const clip = model.clips.get('idle')!;
  const [rounds, loops, lay, move] = [createRounds(), createLoops(), createLay(model.bones.length), new Float32Array(3)];
  expect(movedIn(adds, clip).size).toBeGreaterThan(0);
  const loud: number[] = [];
  for (let k = 0; k < 90; k++) {
    for (let i = 0; i < LOOPS_MOST; i++) sayLoop(loops, i, i ? null : clip, k, k > 10 && !i ? 1 : 0);
    layLoops(rounds, adds, loops, 1 / 60, 1, lay, move, 1);
    loud.push(rounds.is[0]!.loud);
  }
  const grows = loud.slice(11).map((v, k) => v - loud[10 + k]!);
  expect(grows[0]).toBeLessThan(0.5 * Math.max(...grows)); // (it began at its quickest)
  expect(loud.at(-1)).toBeGreaterThan(0.95);
});

describe('what is said of how it casts a blow', () => {
  it.each([['dr_munoz', 'munoz_ammonia', 1], ['ephraim_waite', 'ephraim_storm', 1], ['nyarlathotep', 'nyar_pharaoh', 1]] as const)("%s, %s: holds in a later phase, whose clip has the phase in its name", (id, name, stage) => {
    const motion = motionOf(id)!;
    expect(motion.casts!.blows).toHaveProperty(name);
    expect(motion.casts!.blows).not.toHaveProperty(`${name}@${stage}`);
    const without = { ...motion, casts: { ...motion.casts!, blows: {} } };
    const { frames } = fighterOf(id).moves[name]!;
    const [said, unsaid] = [motion, without].map((m) => living(id, true, 0.3, m).play(frames, (f) => ({ kind: 'attack', move: `${name}@${stage}`, frame: f, frames, cast: castOf(fighterOf(id).moves[name]!), stage })));
    const l = living(id);
    const turned = Math.max(...said!.map((t, k) => Math.max(...l.model.bones.map((_, b) => turnOf(t, unsaid![k]!, b)))));
    expect(turned).toBeGreaterThan(5);
  });
});

describe('the feet of an act of all the body', () => {
  it.each([['charles_le_sorcier', 'arrive', 0.02], ['keziah_mason', 'arrive', 0.07], ['black_man', 'arrive', 0.06]] as const)('%s, %s: stay where the clip has them', (id, act, most) => {
    const [l, alone] = [living(id), living(id, false)];
    const frames = l.model.clips.get(act)!.frames;
    for (const body of [l, alone]) body.player.act(act, 1 + 1 / 60);
    const [now, clip] = [l.play(frames - 8), alone.play(frames - 8)];
    /** How far its feet go over the ground while they are down. */
    const slides = (ticks: readonly Tick[]): number => Math.max(...l.rig.legs.map((leg, i) => {
      let far = 0;
      for (let k = 1; k < ticks.length; k++) {
        const [a, b] = [ticks[k - 1]!.feet[i]!, ticks[k]!.feet[i]!];
        if (Math.max(a[1]!, b[1]!) < l.model.bones[leg.point.bone]!.at[1] + 0.01 * l.model.height) far += Math.hypot(b[0]! - a[0]!, b[2]! - a[2]!);
      }
      return far;
    }));
    expect(slides(now) - slides(clip)).toBeLessThan(most * l.model.height);
  });
});

describe('a head thrown back in a blow', () => {
  it.each([['lilith', 'lilith_hymn'], ['wilbur_whateley', 'wilbur_bleat'], ['zkauba_eldritch', 'zkauba_suns'], ['bokrug', 'bokrug_flood']] as const)('%s, %s: is not brought down again to look at who it fights', (id, name) => {
    const motion = motionOf(id)!;
    const gaze = motion.gaze as Exclude<Motion['gaze'], null | undefined>;
    const kept = living(id);
    const held = living(id, true, 0.3, { ...motion, gaze: { ...gaze, throws: 0 } });
    const alone = living(id, false);
    const head = kept.rig.head;
    const face = (t: Tick): number => { // how far it looks up, degrees
      const [x, y, z, w] = [0, 1, 2, 3].map((k) => t.q[head * 4 + k]!) as [number, number, number, number];
      return DEG * Math.asin(Math.max(-1, Math.min(1, 2 * (y * z - w * x))));
    };
    const [now, was, clip] = [kept, held, alone].map((l) => strikes(l, id, name).map(face));
    const top = clip!.indexOf(Math.max(...clip!));
    expect(now![top]! - was![top]!).toBeGreaterThan(8);
    expect(now![top]!).toBeLessThan(clip![top]! + 35);
  });
});

it("a foot whose step is cut short by a blow comes down from where it was, and its thigh does not turn over (the Other Gods')", () => {
  const l = living('other_gods');
  const stood = l.play(30);
  l.player.hurt('front', 1 + 31 / 60);
  l.player.wound!(blowOn(l, stood.at(-1)!, named(l, 'footR'), [0, 1], true));
  const ticks = [stood.at(-1)!, ...l.play(90)];
  const worst = Math.max(...['thighR', 'thighL', 'shinR', 'shinL'].flatMap((name) => ticks.slice(1).map((t, k) => turnOf(ticks[k]!, t, named(l, name)))));
  expect(worst).toBeLessThan(25);
});

it("the Terrible Old Man's cane comes home to his side from a cutlass", () => {
  for (const blow of ['oldman_cutlass', 'oldman_cutlass_2']) {
    const [l, alone] = [living('terrible_old_man'), living('terrible_old_man', false)];
    for (const body of [l, alone]) body.play(30);
    const [now, clip] = [l, alone].map((body) => strikes(body, 'terrible_old_man', blow, 30));
    const tip = l.rig.legs.findIndex((leg) => leg.foot === 'caneTip');
    for (let k = 12; k <= 30; k++) {
      const [a, b] = [now!.at(k - 31)!.feet[tip]!, clip!.at(k - 31)!.feet[tip]!];
      expect(Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!) / l.model.height, `${blow} ${k}`).toBeLessThan(0.08);
    }
  }
});

it('a beast that comes round where it stands does not set one forepaw on the other', () => {
  for (const id of ['colossus_pyramids', 'the_hound']) {
    const l = living(id);
    const turns = fighterOf(id).brain!.params.turnRate / 60;
    const ticks = l.play(150, () => ({ turned: turns }));
    const [left, right] = [1, -1].map((side) => l.rig.legs.findIndex((leg) => leg.fore && leg.side === side));
    const rest = Math.abs(l.model.bones[l.rig.legs[left!]!.point.bone]!.at[0] - l.model.bones[l.rig.legs[right!]!.point.bone]!.at[0]);
    const near = Math.min(...ticks.slice(40).map((t) => Math.hypot(t.feet[left!]![0]! - t.feet[right!]![0]!, t.feet[left!]![2]! - t.feet[right!]![2]!)));
    expect(near / rest, id).toBeGreaterThan(0.25);
  }
});

it('a hand that holds a struck arm closes its fingers round it', () => {
  const bends = (fingers: boolean): number => {
    const l = living('hypnos', true, 0.3);
    const stood = l.play(30, () => ({ stage: 1 }));
    if (fingers) l.player.wound!(blowOn(l, stood.at(-1)!, named(l, 'foreL'), [1, 0], true));
    const ticks = l.play(32, () => ({ stage: 1 }));
    const [end, hand] = [named(l, 'mi3R'), named(l, 'handR')];
    return turnOf(ticks.at(-1)!, { ...ticks.at(-1)!, q: Float32Array.from(ticks.at(-1)!.q, (_, i) => ticks.at(-1)!.q[hand * 4 + (i % 4)]!) }, end);
  };
  expect(bends(true) - bends(false)).toBeGreaterThan(30);
});

it('the arms of the thing in the pit give way as it dies', () => {
  const l = living('curwen_pit_thing');
  const stood = l.play(30);
  const dead = l.play(80, (f) => ({ kind: 'death', move: 'death', frame: f, frames: 80 }));
  /** How far its elbow stands up over the line from its shoulder to its hand, of its height. */
  const props = (t: Tick, arm: string): number => {
    const [a, b, c] = ['A', 'B', 'C'].map((joint) => t.p[named(l, arm + joint) * 3 + 1]!) as [number, number, number];
    return (b - (a + c) / 2) / l.model.height;
  };
  for (const arm of ['hand', 'long']) expect(props(dead.at(-1)!, arm), arm).toBeLessThan(0.04);
  expect(between(stood.at(-1)!, dead.at(-1)!, named(l, 'handC'))).toBeLessThan(0.1 * l.model.height); // (the hands lie where they lay)
});

it('the thing in the pit lets go of the rim and takes hold of it again with no elbow of it thrown over', () => {
  const l = living('curwen_pit_thing');
  const ticks = l.play(600);
  const arms = ['handA', 'handB', 'longA', 'longB'].map((name) => named(l, name));
  expect(Math.max(...ticks.slice(1).map((t, k) => Math.max(...arms.map((b) => turnOf(ticks[k]!, t, b)))))).toBeLessThan(25);
});

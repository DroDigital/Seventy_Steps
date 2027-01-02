/**
 * The arms a mass has strewn about itself on the ground (Ghatanothoa's ring of sixteen; docs/BOSS_MOTION.md, "The feet"): what of one lies
 * there stays where it was laid while the body heaves itself on or comes round over it, it is of its own length, goes into no floor, leaps
 * nowhere, strikes where its clip has it strike, and is not dead when he only sits there.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import { turnedBy } from '../src/render/models/life/stand';
import { armsOf, type Arm } from '../src/render/models/life/strewnArm';
import { attacksOf, resolveCreature, toCombatant } from '../src/systems/creatures';
import { deeds } from './lifeDeeds';
import { ADVERSARIES, living, sharpest, type Tick } from './lifeRig';

const STREWN = ADVERSARIES.filter((id) => motionOf(id)!.strewn);
const LIES = 0.0015; // of its height: so near where it lies on the ground a joint is there
const SETS = 3; // ticks in which it is still coming down, or already taken up
const STAYS = 0.03; // of its height: how far a joint that lies may go over the ground till it is taken up again (it was up to a third of it)...
const RAKES = 0.045; // ...and one that a blow flings along it at who it strikes
const NEAR = 0.03; // of its height: how near where its clip has it one that is flung is as that strikes
const FLUNG = 0.5; // of its height a second: an end that its clip has go so quickly up to then is flung
const LEAPS = 50; // degrees a frame each frame: how fast one link turns on the one before never changes by more, when it strikes at nobody
const LONG = [0.8, 1.45] as const; // of its own length: no link is ever shorter or longer

const V = new Float32Array(3);

/** Where the joints of `arm` are, and its end, by the way the body stands. */
function jointsOf(arm: Arm, t: Tick): number[][] {
  const all = arm.bones.map((b) => [t.p[b * 3]!, t.p[b * 3 + 1]!, t.p[b * 3 + 2]!]);
  const last = arm.bones.at(-1)!;
  turnedBy(t.q, last * 4, arm.end, V);
  all.push([t.p[last * 3]! + V[0]!, t.p[last * 3 + 1]! + V[1]!, t.p[last * 3 + 2]! + V[2]!]);
  return all;
}

const between = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

interface Place { x: number; z: number; where: string; rakes: boolean }
interface Worst { much: number; where: string }

describe('the arms a mass has strewn about itself', () => {
  it.each(STREWN)('of %s stay where they were laid, are of their own length and go into no floor', (id) => {
    const l = living(id);
    const { height } = l.model;
    const { moves } = toCombatant(resolveCreature(id)!);
    const arms = armsOf(l.model, l.motion.strewn!);
    const links = arms.flatMap((arm) => arm.bones);
    expect(arms.length).toBeGreaterThan(7);
    const lay = arms.map((arm) => Array.from(arm.over, (): Place[] => [])); // where each joint has lain since it was laid down
    const [slid, raked, deep]: Worst[] = [{ much: 0, where: '' }, { much: 0, where: '' }, { much: 0, where: '' }];
    const [short, long]: Worst[] = [{ much: 1, where: '' }, { much: 1, where: '' }];
    const taken = (all: Place[]): void => {
      const from = all[SETS];
      const worst = all.some((at) => at.rakes) ? raked! : slid!;
      for (const to of from ? all.slice(SETS, -SETS) : []) {
        const much = Math.hypot(to.x - from!.x, to.z - from!.z) / height;
        if (much > worst.much) Object.assign(worst, { much, where: `${to.where} of ${all.length} ticks` });
      }
      all.length = 0;
    };
    const look = (arm: Arm, a: number, t: Tick, said: string, rakes: boolean): void => {
      const [x, z, yaw] = t.place;
      const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
      const all = jointsOf(arm, t);
      all.forEach((at, j) => {
        const where = `${l.model.bones[arm.bones[Math.min(j, arm.bones.length - 1)]!]!.name} ${said}`;
        const high = (at[1]! - arm.over[j]!) / height;
        if (high < LIES) lay[a]![j]!.push({ x: at[0]! * c + at[2]! * s + x, z: at[2]! * c - at[0]! * s + z, where, rakes });
        else taken(lay[a]![j]!);
        if (-high > deep!.much) Object.assign(deep!, { much: -high, where });
        if (!j) return;
        const much = between(at, all[j - 1]!) / arm.long[j - 1]!;
        if (much < short!.much) Object.assign(short!, { much, where });
        if (much > long!.much) Object.assign(long!, { much, where });
      });
    };
    for (const [name, ticks] of deeds(l, id)) {
      const window = moves[name]?.hit?.window;
      if (!window) {
        const { much, bone, at } = sharpest(l, ticks, links);
        expect(much, `${name}: ${bone}@${at}`).toBeLessThan(LEAPS);
      }
      ticks.forEach((t, k) => arms.forEach((arm, a) => look(arm, a, t, `${name}@${k}`, !!window && k >= window[0] - 12 && k < window[1])));
    }
    lay.flat().forEach(taken);
    expect(slid!.much, slid!.where).toBeLessThan(STAYS);
    expect(raked!.much, raked!.where).toBeLessThan(RAKES);
    expect(short!.much, short!.where).toBeGreaterThan(LONG[0]);
    expect(long!.much, long!.where).toBeLessThan(LONG[1]);
    expect(deep!.much, deep!.where).toBeLessThan(0.003);
  });

  it.each(STREWN)('of %s are bent as its clip bends them while it goes and comes round, and not in zigzags', (id) => {
    /** How much one joint of an arm is bent the other way than the one before it, degrees, as one looks down on it: the worst of each arm, and of them all the mean. */
    const kinks = (alive: boolean): Map<string, number> => {
      const l = living(id, alive);
      const arms = armsOf(l.model, l.motion.strewn!);
      const all = new Map<string, number>();
      for (const [name, ticks] of deeds(l, id)) {
        if (name === 'stopping') break; // (he goes by then, and has gone round)
        const each = ticks.filter((_, k) => k >= 40 && k % 5 === 0).flatMap((t) => arms.map((arm) => {
          const at = jointsOf(arm, t);
          const ways = at.slice(1).map((to, j) => Math.atan2(to[0]! - at[j]![0]!, to[2]! - at[j]![2]!));
          const bends = ways.slice(1).map((way, j) => Math.atan2(Math.sin(way - ways[j]!), Math.cos(way - ways[j]!)));
          return Math.max(...bends.slice(1).map((bend, j) => Math.abs(bend - bends[j]!))) * (180 / Math.PI);
        }));
        all.set(name, each.reduce((sum, kink) => sum + kink, 0) / each.length);
      }
      return all;
    };
    const [now, clips] = [kinks(true), kinks(false)];
    for (const name of ['going ahead', 'going round who it faces']) expect(now.get(name)!, name).toBeLessThan(1.5 * clips.get(name)!);
  });

  it.each(STREWN)('of %s feel about them when it only sits there, one at a time and never all', (id) => {
    const l = living(id);
    const arms = armsOf(l.model, l.motion.strewn!);
    l.play(60);
    const up = arms.map(() => 0);
    const each: number[] = [];
    for (const t of l.play(900)) {
      const off = arms.map((arm) => {
        const end = jointsOf(arm, t).at(-1)!;
        return end[1]! - arm.over.at(-1)! > 0.02 * l.model.height;
      });
      off.forEach((is, a) => (up[a] = up[a]! + Number(is)));
      each.push(off.filter(Boolean).length);
    }
    expect(up.filter((n) => n > 10).length).toBeGreaterThan(3);
    expect(Math.max(...each)).toBeLessThan(arms.length / 2);
  });

  it.each(STREWN)('of %s are where its clips fling them as that strikes', (id) => {
    const def = resolveCreature(id)!;
    const { moves } = toCombatant(def);
    const { height } = living(id).model;
    let flung = 0;
    for (const name of attacksOf(def)) {
      const { frames, hit } = moves[name]!;
      if (!hit) continue;
      const [on] = hit.window;
      const blow = (alive: boolean): Tick[] => {
        const l = living(id, alive);
        l.play(30);
        return l.play(on + 1, (f) => ({ kind: 'attack', move: name, frame: f, frames, window: hit.window }));
      };
      const [now, clip] = [blow(true), blow(false)];
      const l = living(id);
      for (const arm of armsOf(l.model, l.motion.strewn!)) {
        const ends = clip.slice(-12).map((t) => jointsOf(arm, t).at(-1)!);
        const quickest = Math.max(...ends.slice(1).map((end, k) => 60 * between(end, ends[k]!))) / height;
        if (quickest < FLUNG) continue;
        flung++;
        const [a, b] = [jointsOf(arm, now.at(-1)!), jointsOf(arm, clip.at(-1)!)];
        const far = Math.max(...a.map((at, j) => between(at, b[j]!))) / height;
        expect(far, `${name}: ${l.model.bones[arm.bones[0]!]!.name}`).toBeLessThan(NEAR);
      }
    }
    expect(flung).toBeGreaterThan(5);
  });
});

/**
 * The motion of the great adversaries (docs/BOSS_MOTION.md; 2026-12-27, the author: "Review and significantly improve all boss
 * animations to make them more realistic and natural"): each has motion data of its own whose names its model knows, stands alive but
 * where it is still on purpose, sets its feet down where they stay whichever way it goes, and strikes where its clip was made to.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import { SLIP } from '../src/data/motion/motionTuning';
import type { MotionManner, MotionStroke } from '../src/data/motion/motionTypes';
import type { Variant } from '../src/data/registry';
import { EVADE } from '../src/systems/bossArena';
import { resolveCreature, toCombatant } from '../src/systems/creatures';
import { ADVERSARIES, apart, living, type Living, type Tick } from './lifeRig';
import { modelOf } from './modelRig';

const BODIES = [...ADVERSARIES, 'curwen_pit_thing'].sort(); // (what is kept in Curwen's pit has no script of its own: a boss of his house all the same)

describe('the motion of the great adversaries', () => {
  it('has something of its own to say of every one of them', () => {
    expect(BODIES.filter((id) => !motionOf(id))).toEqual([]);
  });

  it.each(BODIES)('names nothing %s has not', (id) => {
    const model = modelOf(id);
    const motion = motionOf(id)!;
    const names = model.bones.map((b) => b.name);
    const { rig } = living(id);
    const want = motion.rig ?? {};
    expect([rig.hips >= 0, rig.head >= 0, rig.base >= 0]).toEqual([!!want.hips, !!want.head, !!want.base]);
    expect(rig.trunk.length).toBe(want.trunk?.length ?? 0);
    expect(rig.crown.length).toBe((want.neck?.length ?? 0) + (want.head ? 1 : 0));
    expect(rig.arms.length).toBe(want.arms?.length ?? 0);
    expect(rig.legs.length).toBe(want.legs?.length ?? 0);
    const strokes = (all: readonly { does: readonly MotionStroke[] }[] = []): RegExp[] => all.flatMap((a) => a.does.filter((d) => (!d.move && !d.morph) || d.bones.source !== '^$').map((d) => d.bones)); // (one that only moves the hips names none)
    const said = (m: MotionManner): (RegExp | undefined)[] => [
      ...(m.waves ?? []).map((w) => w.bones), ...(m.swells ?? []).map((w) => w.bones), ...strokes(m.hurt?.own),
      ...(m.hurt?.shy ?? []).map((s) => s.bones), m.hurt?.dent?.bones, m.gaze?.plumb,
    ];
    const every = [
      want.limbs, motion.surges, motion.trembles, motion.lies, ...(motion.skin ?? []).flatMap(({ of, not }) => [of, not]), ...(motion.holds ?? []).flatMap(({ thing, by }) => [thing, ...by].map((b) => new RegExp(`^${b}$`))),
      ...Object.values(motion.adds ?? {}).flatMap(strokes), ...strokes(motion.habits), ...(motion.soft ?? []).map((s) => s.bones), ...said(motion), ...(motion.later ?? []).flatMap(said),
    ];
    expect(every.filter((r) => r && !names.some((n) => r.test(n))).map(String)).toEqual([]);
    const parts = [...model.parts.map((p) => p.name), 'head', 'trunk', 'arm', 'leg', 'limb', 'tail', 'wing', 'mass'];
    const wounds = [motion, ...(motion.later ?? [])].flatMap((m) => m.hurt?.own ?? []).flatMap(({ at, not }) => [at, not]);
    expect(wounds.filter((r) => r && !parts.some((p) => r.test(p))).map(String)).toEqual([]);
  });

  it.each(BODIES.filter((id) => motionOf(id)!.adds || motionOf(id)!.casts?.blows))('lays over the clips of %s only what they last', (id) => {
    const model = modelOf(id);
    const { adds = {}, casts } = motionOf(id)!;
    for (const [name, list] of Object.entries(adds)) {
      const clip = model.clips.get(name) ?? model.clips.get(`${name}@1`);
      expect(clip, name).toBeDefined();
      for (const { from, to } of list) {
        expect(from, name).toBeGreaterThanOrEqual(0);
        expect(from, name).toBeLessThan(clip!.frames);
        expect(to, name).toBeGreaterThan(from);
        if (!clip!.loop && name !== 'death') expect(to, name).toBeLessThanOrEqual(clip!.frames); // (one that lies dead goes on lying as it fell)
      }
    }
    const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
    const { moves } = toCombatant((resolveCreature(id) ?? resolveCreature(base!, form as Variant | undefined))!);
    expect(Object.keys(casts?.blows ?? {}).filter((name) => !moves[name])).toEqual([]);
  });

  it('steps aside from a blow as far, and for as long, as the simulation carries it', () => {
    expect([SLIP.frames, SLIP.carried, SLIP.far]).toEqual([EVADE.frames, EVADE.motion!.window[1] - EVADE.motion!.window[0], EVADE.motion!.distance]);
  });
});

/** The furthest any joint of the body (not what hangs loose) is from where it first was, over some ticks, of its height. */
function stir(l: Living, ticks: readonly Tick[], of: readonly number[]): number {
  return of.length ? of.reduce((sum, b) => sum + Math.max(...ticks.map((t) => apart(l.model, ticks[0], t, b))), 0) / of.length : 0;
}

const finite = (ticks: readonly Tick[]): boolean => ticks.every((t) => t.p.every(Number.isFinite) && t.q.every(Number.isFinite));

describe('a great adversary', () => {
  it.each(BODIES)('%s stands alive, or still on purpose', (id) => {
    const l = living(id);
    const ticks = l.play(200);
    expect(finite(ticks)).toBe(true);
    const body = l.model.bones.map((_, i) => i).filter((i) => i > 0);
    const much = stir(l, ticks, body);
    if (l.motion.still?.share === 0) expect(much).toBeLessThan(0.02);
    else expect(much).toBeGreaterThan(l.motion.still || id === 'umr_at_tawil' || id === 'ancient_ones' || id === 'tsathoggua' ? 0.004 : 0.012);
  });

  const WAYS = [['ahead', 0, 1], ['aside', 1, 0], ['back', 0, -0.6]] as const;
  it.each(BODIES.filter((id) => motionOf(id)!.steps && living(id).rig.legs.length))('%s sets its feet down where they stay, whichever way it goes', (id) => {
    for (const [way, left, ahead] of WAYS) {
      const l = living(id);
      const root = Math.max(1, Math.sqrt(l.model.height / 1.8));
      const walk = l.model.clips.get('walk')!;
      const pace = (0.75 * walk.stride) / walk.frames; // metres a tick, at an easy walk
      const ticks = l.play(Math.round(110 * root), () => ({ moved: { left: left * pace, ahead: ahead * pace } })).slice(Math.round(35 * root));
      expect(finite(ticks)).toBe(true);
      const went = pace * Math.hypot(left, ahead) * (ticks.length - 1);
      const slid = l.rig.legs.map((leg, i) => {
        const floor = Math.min(...ticks.map((t) => t.feet[i][1]));
        let sum = 0;
        for (let k = 1; k < ticks.length; k++) {
          const [a, b] = [ticks[k - 1].feet[i], ticks[k].feet[i]];
          if (Math.max(a[1], b[1]) < floor + 0.012 * leg.length) sum += Math.hypot(b[0] - a[0], b[2] - a[2]);
        }
        return sum / went;
      });
      // (as their clips alone had it, a boss that circled slid its standing foot the whole of the way)
      expect(Math.max(...slid), `${way}: the worst foot slides so much of the way`).toBeLessThan(0.35);
    }
  });
});

/** Every blow a body strikes, by the simulation's own frames: those of its moves its model has a clip for. */
function blowsOf(id: string): { name: string; frames: number; window: readonly [number, number] }[] {
  const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
  const def = resolveCreature(base, form as Variant | undefined)!;
  const { clips, borrows } = modelOf(id);
  return Object.entries(toCombatant(def).moves).flatMap(([name, m]) => (m.hit && (clips.has(name) || borrows[name]) ? [{ name, frames: m.frames, window: m.hit.window }] : []));
}

describe('a blow of a great adversary', () => {
  it.each(BODIES.filter((id) => blowsOf(id).length))('%s strikes where its clip was made to', (id) => { // (three strike with nothing of their own body: what they send does)
    const blows = blowsOf(id);
    for (const blow of [blows[0], blows[Math.floor(blows.length / 2)]]) {
      const [clip, body] = [living(id, false), living(id)];
      const until = Math.min(blow.frames, blow.window[1] + 1);
      const strike = (l: Living): Tick[] => {
        l.play(30);
        return l.play(until, (k) => ({ kind: 'attack', move: blow.name, frame: k, frames: blow.frames, window: blow.window }));
      };
      const [made, drawn] = [strike(clip), strike(body)];
      expect(finite(drawn)).toBe(true);
      const { rig, model } = body;
      for (const [what, b] of [['chest', rig.chest], ['head', rig.head]] as const) {
        if (b < 0) continue;
        const off = Math.max(...made.map((t, k) => (k >= blow.window[0] ? apart(model, t, drawn[k], b) : 0)));
        expect(off, `${blow.name}: its ${what} is so much of its height from its clip's while it strikes`).toBeLessThan(0.055);
      }
    }
  });
});

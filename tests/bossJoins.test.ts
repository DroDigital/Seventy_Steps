/**
 * Where one thing a great adversary does meets the next (docs/BOSS_MOTION.md, "A wound"; 2027-01-02, as the onset of a wound and the step
 * aside came together): a wound that also staggers it, a blow of its own begun with a hand still on the wound, a wound in the midst of a
 * step aside. Each was smooth by itself, and between two of them a hand, a foot, a limb or all of it was somewhere else in one picture. How
 * quickly a joint goes may change from one picture to the next by what the two do each by itself, and by a little more.
 */
import { describe, expect, it } from 'vitest';
import type { Variant } from '../src/data/registry';
import type { PlayInput } from '../src/render/models/modelPlayer';
import { EVADE } from '../src/systems/bossArena';
import { attacksOf, resolveCreature, toCombatant } from '../src/systems/creatures';
import { stepAt } from '../src/systems/travel';
import { ADVERSARIES, blowOn, living, type Living, type Tick } from './lifeRig';

const BODIES = [...ADVERSARIES, 'curwen_pit_thing'].sort();
const BEFORE = 30; // ticks it stands first
const SMALL = 0.5; // metres: what is no higher than that darts

type Each = (k: number) => Partial<PlayInput>;
interface Play { ticks: number; each?: Each }

const STANDS: Each = () => ({});
const aside = (k: number): Partial<PlayInput> =>
  (k < EVADE.frames ? { kind: 'evade', move: 'evade', frame: k, frames: EVADE.frames, moved: { left: stepAt(EVADE.motion!, k), ahead: 0 } } : {});
const reels = (frames: number): Each => (k) => (k < frames ? { kind: 'reaction', move: 'stagger', frame: k, frames } : {});

/** Its moves as its fight has them, and the first blow of its own that takes some time to come (null: it has none). */
function foughtAs(id: string): { moves: ReturnType<typeof toCombatant>['moves']; blow: string | null } | null {
  const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
  const def = resolveCreature(base!, form as Variant | undefined);
  if (!def) return null;
  const { moves } = toCombatant(def);
  return { moves, blow: attacksOf(def).find((n) => (moves[n]!.hit?.window[0] ?? 0) > 12) ?? null };
}

/** It stands, `before` of `each` goes by, it is struck on `part` (or not), and the rest of that goes by: every tick from there on, and the two before it. */
function met(id: string, part: string | null, { ticks, each = STANDS }: Play, before = 0): { l: Living; out: Tick[] } {
  const l = living(id);
  const lead = [...l.play(BEFORE), ...(before ? l.play(before, each) : [])];
  if (part) l.player.wound!(blowOn(l, lead.at(-1)!, l.model.parts.find((p) => p.name === part)!.capsules[0][0]));
  return { l, out: [...lead.slice(-2), ...l.play(ticks - before, (k) => each(before + k))] };
}

/** The most that the way of any of `bones` changes from one tick to the next, `from` ticks after the wound on, of its height. */
function starts({ l, out }: { l: Living; out: Tick[] }, from: number, bones: readonly number[], until = Infinity): { much: number; where: string } {
  let worst = { much: 0, where: '' };
  for (let k = Math.max(2, from + 2); k < Math.min(out.length, until + 2); k++) {
    for (const b of bones) {
      const off = [0, 1, 2].map((c) => out[k].p[b * 3 + c] - 2 * out[k - 1].p[b * 3 + c] + out[k - 2].p[b * 3 + c]);
      const much = Math.hypot(off[0], off[1], off[2]) / l.model.height;
      if (much > worst.much) worst = { much, where: `${l.model.bones[b].name}, ${k - 2} ticks on` };
    }
  }
  return worst;
}

/** What of it is flesh: cloth and what hangs loose go by themselves. */
function fleshOf({ model }: Living): number[] {
  const hangs = new Set([...model.chains.flatMap((c) => [...c.bones]), ...model.drapes.flatMap((d) => d.columns.flat())]);
  return model.bones.flatMap((_, i) => (i > 0 && !hangs.has(i) ? [i] : []));
}

const armsOf = ({ model, rig }: Living): number[] => {
  const arms = new Set(rig.arms.flatMap((a) => [a.fore, a.hand]));
  return model.bones.flatMap((_, i) => (arms.has(i) ? [i] : []));
};

/** One part of each kind that it has: its trunk, a head, an arm, a leg, a limb, a tail. */
function oneOfEach({ model, regions }: Living): string[] {
  const found = new Map<string, string>();
  for (const p of model.parts) if (p.capsules.length && !found.has(regions[p.capsules[0][0]].of)) found.set(regions[p.capsules[0][0]].of, p.name);
  return [...found.values()];
}

describe('from one thing into the next', () => {
  it.each(BODIES)('%s takes its hands from a wound to a blow of its own without a leap', (id) => {
    const fought = foughtAs(id);
    const l = living(id);
    if (!fought?.blow || !l.rig.arms.length) return;
    const name = fought.blow;
    const { frames, hit } = fought.moves[name]!;
    const sets = 24; // (its hand is there by then)
    const play = { ticks: sets + 30, each: (k: number): Partial<PlayInput> => (k < sets ? {} : { kind: 'attack', move: name, frame: k - sets, frames, window: hit!.window }) };
    const bones = armsOf(l);
    const calm = starts(met(id, null, play), sets - 2, bones);
    for (const part of oneOfEach(l)) {
      const { much, where } = starts(met(id, part, play), sets - 2, bones);
      expect(much, `${id}, struck on its ${part}: its ${where}, into ${name}`).toBeLessThan(calm.much + 0.07);
    }
  }, 120_000);

  it.each(BODIES)('%s is staggered by the blow that wounds it, and nothing of it leaps', (id) => {
    const l = living(id);
    const frames = foughtAs(id)?.moves.stagger?.frames;
    if (!frames) return;
    const play = { ticks: frames + 24, each: reels(frames) };
    const bones = fleshOf(l);
    const calm = starts(met(id, null, play), 4, bones);
    for (const part of oneOfEach(l)) {
      const { much, where } = starts(met(id, part, play), 4, bones); // (the blow itself is over in three)
      expect(much, `${id}, struck on its ${part}: its ${where}`).toBeLessThan(calm.much + (l.model.height < SMALL ? 0.25 : 0.07));
    }
  }, 120_000);

  it.each(BODIES)('%s, struck in the midst of a step aside, comes down from it as it would have', (id) => {
    const l = living(id);
    const play = { ticks: EVADE.frames + 30, each: aside };
    const bones = fleshOf(l);
    const calm = starts(met(id, null, play, 14), 3, bones);
    for (const part of oneOfEach(l)) {
      const { much, where } = starts(met(id, part, play, 14), 3, bones);
      expect(much, `${id}, struck on its ${part}: its ${where}`).toBeLessThan(calm.much + (l.model.height < SMALL ? 0.25 : 0.09));
    }
  }, 120_000);

  it('lets go of no hand, foot, stick or bud in one picture that a wound has sent somewhere', () => {
    // what each of these did before: the High Priest's flute was held up till a step it did not take was over, the Old Man was hoisted on his own cane as
    // it came down, Medusa's elbow was before her breast at once as her hand went home, a shoggoth's limb swelled past a size in its clip and was half as
    // long, and the lesser one's, next to nothing in a step aside, was thrown ten times its height away
    const cases = [
      ['high_priest_eldritch', 'lamp', { ticks: 44 }, 0, 0.035],
      ['terrible_old_man', 'cane', { ticks: 44 }, 0, 0.045],
      ['medusa_gorgon', 'handR', { ticks: 70, each: aside }, 12, 0.1],
      ['shoggoth_boss', 'podR5', { ticks: 58, each: aside }, 16, 0.06],
      ['shoggoth', 'podR1', { ticks: 58, each: aside }, 12, 0.07],
    ] as const;
    for (const [id, part, play, before, most] of cases) {
      const { l, out } = met(id, part, play, before);
      const { much, where } = starts({ l, out }, 6, fleshOf(l));
      expect(much, `${id}, struck on its ${part}: its ${where}`).toBeLessThan(most);
    }
  }, 60_000);
});

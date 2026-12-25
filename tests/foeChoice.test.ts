/**
 * How a standard enemy with blows of its own chooses (2026-12-02; docs/CREATURE_MODELS.md §10: "its brain uses them sensibly: by distance,
 * never the same twice running, ranged blows taking turns in a pack ... walls, peace and a pack's turns shelter the investigator as they do
 * now"; systems/foeChoice.ts, systems/tactics.ts). The choice alone, then ghouls in the arena: one from afar, a pack about the investigator,
 * one behind a pillar, and all of them while the investigator is sheltered.
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { distXZ } from '../src/core/geom';
import { createRng } from '../src/core/rng';
import { ATTACKS } from '../src/data/attacks';
import { getEntity } from '../src/data/registry';
import { AI, RANK } from '../src/data/tuning';
import type { Game } from '../src/systems/components';
import { creatureModel, spawnCreature, toCombatant } from '../src/systems/creatures';
import { chooseOwn, isAfar } from '../src/systems/foeChoice';
import { createGame } from '../src/systems/game';
import { botFight } from './botHelpers';
import { place, steps } from './helpers';

const ghoul = getEntity('ghoul')!;
const def = toCombatant(ghoul).brain!;
const OPENS: readonly string[] = ghoul.behavior.attacks;
const AFAR = OPENS.filter(isAfar);
const lengthOf = (move: string): number => ATTACKS[move as keyof typeof ATTACKS].windup + ATTACKS[move as keyof typeof ATTACKS].active + ATTACKS[move as keyof typeof ATTACKS].recovery;

describe('the choice of a standard enemy with blows of its own', () => {
  const rolls = (d: number, turn: Partial<Parameters<typeof chooseOwn>[4]> = {}, n = 400): string[] => {
    const rng = createRng(11);
    return Array.from({ length: n }, () => chooseOwn(def, d, rng, true, { only: false, shoot: () => true, ...turn }) ?? 'none');
  };

  it('knows the ghoul\'s thrown bone and its glibber for blows from afar, and nothing of the shared library', () => {
    expect(AFAR.sort()).toEqual(['ghoul_bone', 'ghoul_glibber']);
    expect(isAfar('projectile')).toBe(false);
    expect(isAfar('roar')).toBe(false);
    expect(isAfar('charles_vial')).toBe(false); // (a horror's are its script's)
  });

  it('chooses by distance: jaws and claws in reach, the bound across a few paces, the bone and the cry beyond', () => {
    expect(new Set(rolls(1.2))).toEqual(new Set(['ghoul_snap', 'ghoul_rake', 'ghoul_worry']));
    expect(new Set(rolls(2.35))).toEqual(new Set(['ghoul_worry', 'ghoul_bound']));
    expect(new Set(rolls(3.5))).toEqual(new Set(['ghoul_bound', 'ghoul_glibber']));
    expect(new Set(rolls(5))).toEqual(new Set(['ghoul_bound', 'ghoul_glibber', 'ghoul_bone']));
    expect(new Set(rolls(8))).toEqual(new Set(['ghoul_glibber', 'ghoul_bone']));
    expect(new Set(rolls(14))).toEqual(new Set(['none']));
  });

  it('where a blow at close quarters fits too, one from afar weighs less', () => {
    const at = rolls(3.5, {}, 2000);
    const cries = at.filter((m) => m === 'ghoul_glibber').length / at.length;
    expect(cries).toBeGreaterThan(0.25);
    expect(cries).toBeLessThan(0.42); // (a third: RANK.afarLean of the bound's weight)
    expect(RANK.afarLean).toBeLessThan(1);
  });

  it('never strikes the same blow twice running', () => {
    for (const d of [1, 2.35, 3.5, 5, 8]) for (const last of OPENS) expect(rolls(d, { last }), `${last} at ${d} m`).not.toContain(last);
    expect(chooseOwn(def, 8, createRng(1), true, { last: 'ghoul_bone', only: false, shoot: () => true })).toBe('ghoul_glibber');
    const still = { ...def, attacks: def.attacks.filter((a) => a.move === 'ghoul_snap') };
    expect(chooseOwn(still, 1, createRng(1), false, { last: 'ghoul_snap', only: false, shoot: () => true })).toBe('ghoul_snap'); // (one that cannot move does not stand mute)
    expect(chooseOwn(still, 1, createRng(1), true, { last: 'ghoul_snap', only: false, shoot: () => true })).toBeNull();
  });

  it('but a swarm, whose hundred mouths are one blow, strikes it again and again (2026-12-02, Phase 3: its exception)', () => {
    const rats = toCombatant(getEntity('rat_swarm')!).brain!;
    expect(rats.attacks.map((a) => a.move)).toEqual(['rats_devour']);
    for (const seed of [1, 2, 3]) expect(chooseOwn(rats, 1, createRng(seed), true, { last: 'rats_devour', only: false, shoot: () => true })).toBe('rats_devour');
    expect(chooseOwn(rats, 3, createRng(1), true, { last: 'rats_devour', only: false, shoot: () => true })).toBeNull(); // (out of its reach, nothing)
  });

  it('strikes from afar only when it may, and one waiting out of reach strikes nothing else', () => {
    expect(new Set(rolls(5, { shoot: () => false }))).toEqual(new Set(['ghoul_bound']));
    expect(new Set(rolls(8, { shoot: () => false }))).toEqual(new Set(['none']));
    expect(new Set(rolls(5, { only: true }))).toEqual(new Set(['ghoul_glibber', 'ghoul_bone']));
    expect(new Set(rolls(5, { only: true, shoot: () => false }))).toEqual(new Set(['none']));
    let asked = 0;
    rolls(1.2, { shoot: () => (asked++, true) });
    expect(asked, 'the line to its prey is not looked along where no blow from afar fits').toBe(0);
  });
});

const find = (g: Game, model: string): Entity => [...g.ecs.c.model].find(([, m]) => m === model)![0];
const brain = (g: Game, id: Entity) => g.ecs.c.brain.get(id)!;
const pos = (g: Game, id: Entity) => g.ecs.c.transform.get(id)!.pos;

/** The arena with a ghoul at (4, −9), the investigator unkillable, and every blow a ghoul begins written down as the game runs. */
function arena(): { g: Game; foe: Entity; player: Entity; run: (frames: number, each?: () => void) => Begun[] } {
  const g = createGame({ creature: 'ghoul' });
  g.ecs.c.health.get(g.player.id)!.immortal = true;
  const was = new Map<Entity, string | null>();
  const run = (frames: number, each?: () => void): Begun[] => {
    const out: Begun[] = [];
    for (let i = 0; i < frames; i++) {
      steps(g, 1);
      each?.();
      for (const [id, a] of g.ecs.c.actor) {
        if (id === g.player.id || !g.ecs.c.brain.has(id)) continue;
        if (a.move !== (was.get(id) ?? null) && a.move !== null && OPENS.includes(a.move)) out.push({ id, move: a.move, at: g.frame, gap: distXZ(pos(g, id), pos(g, g.player.id)), token: !!brain(g, id).token });
        was.set(id, a.move);
      }
    }
    return out;
  };
  return { g, foe: find(g, creatureModel('ghoul')), player: g.player.id, run };
}
interface Begun { id: Entity; move: string; at: number; gap: number; token: boolean }

describe('ghouls in the arena, with blows of their own', () => {
  it('one that sees the investigator eight metres off strikes from afar first, then closes; and no blow of its comes twice running', () => {
    const { g, foe, player, run } = arena();
    place(g, player, 4, -1, Math.PI);
    const begun = run(60 * 40);
    expect(begun.length).toBeGreaterThan(8);
    expect(AFAR).toContain(begun[0].move);
    expect(begun[0].gap).toBeGreaterThan(4);
    expect(begun.some((b) => !isAfar(b.move))).toBe(true);
    for (let i = 1; i < begun.length; i++) expect(begun[i].move, `blow ${i}`).not.toBe(begun[i - 1].move);
    for (const b of begun) {
      const [lo, hi] = def.attacks.find((a) => a.move === b.move)!.range;
      expect(b.gap, b.move).toBeGreaterThanOrEqual(lo - 0.3);
      expect(b.gap, b.move).toBeLessThanOrEqual(hi + 0.3);
    }
    expect(brain(g, foe).recent![0]).toBe(begun[begun.length - 1].move);
  });

  it('a pack: two close in as before, the rest wait out of reach and strike from afar in turn, never two at once, a long breath between', () => {
    const { g, foe, player, run } = arena();
    place(g, player, 0, 5, 0);
    const foes = [foe, ...[[-6, 0], [6, 0], [-6, 10], [6, 10], [0, -4]].map(([x, z]) => spawnCreature(g, 'ghoul', { x, z, yaw: 0 })!)];
    for (const f of foes) Object.assign(brain(g, f), { state: 'engage', target: player, aware: 1 });
    let most = 0;
    const frames = 5 * (lengthOf('ghoul_bone') + RANK.afarGap); // (long enough for five turns of the pack's long breath, whatever it is tuned to)
    const begun = run(frames, () => {
      most = Math.max(most, foes.filter((f) => isAfar(g.ecs.c.actor.get(f)!.move ?? '')).length);
      expect(foes.filter((f) => brain(g, f).token).length).toBeLessThanOrEqual(AI.tokens);
    });
    const afar = begun.filter((b) => isAfar(b.move));
    expect(most, 'blows from afar under way at once').toBe(1);
    expect(afar.length).toBeGreaterThan(3);
    expect(new Set(afar.map((b) => b.id)).size, 'more than one of the pack takes a turn').toBeGreaterThan(1);
    expect(afar.some((b) => !b.token), 'one waiting its turn strikes from afar where it waits').toBe(true);
    for (let i = 1; i < afar.length; i++) expect(afar[i].at - afar[i - 1].at, `between blows from afar ${i - 1} and ${i}`).toBeGreaterThanOrEqual(lengthOf(afar[i - 1].move) + RANK.afarGap);
    expect(afar.length, 'the pack\'s blows from afar, however many wait: one a long breath at most').toBeLessThanOrEqual(Math.ceil(frames / (lengthOf('ghoul_bone') + RANK.afarGap)));
    for (const b of begun) if (!isAfar(b.move) && !b.token) expect(b.gap, `${b.move} by one waiting its turn`).toBeLessThanOrEqual(def.params.range[1] + 1 + 0.3); // (it strikes at close quarters only what comes to it, as before)
    for (const f of foes) {
      const mine = begun.filter((b) => b.id === f);
      for (let i = 1; i < mine.length; i++) expect(mine[i].move).not.toBe(mine[i - 1].move);
    }
  });

  it('the bot still fells it, from near and from far, in both its forms', () => {
    for (const variant of [undefined, 'eldritch'] as const) for (const start of [5, 9, 15]) {
      const fight = botFight('ghoul', 60 * 90, variant, { start });
      expect(fight.bad, `from ${start} m`).toEqual([]);
      expect(fight.fell, `from ${start} m`).toBe(true);
    }
  });

  it('behind a pillar, or while the investigator is sheltered, nothing is thrown and nothing cried', () => {
    const walled = arena();
    place(walled.g, walled.foe, 8.5, -6, 0);
    place(walled.g, walled.player, 8.5, 4, Math.PI); // the pillar at (8.5, 2) stands between
    Object.assign(brain(walled.g, walled.foe), { state: 'engage', target: walled.player, aware: 1, speed: 0 }); // (held where it stands, so the pillar stays between)
    expect(walled.run(60 * 6).filter((b) => isAfar(b.move))).toEqual([]);

    const open = arena();
    place(open.g, open.foe, 4, -6, 0);
    place(open.g, open.player, 4, 2, Math.PI);
    Object.assign(brain(open.g, open.foe), { state: 'engage', target: open.player, aware: 1, speed: 0 });
    expect(open.run(60 * 6).filter((b) => isAfar(b.move)).length).toBeGreaterThan(0);

    const peace = arena();
    place(peace.g, peace.player, 4, -1, Math.PI);
    peace.g.sheltered = true;
    expect(peace.run(60 * 8)).toEqual([]);
  });
});

describe('the bot still fells each standard enemy whose blows are its own (2026-12-02, Phase 3)', () => {
  /** Each creature, and the mind it is fought with (a Being from Beyond is there only to a mind sunk past its floor). */
  const FELLED: readonly (readonly [string, number | undefined])[] = [['reanimated_corpse', undefined], ['cthulhu_cultist', undefined], ['exham_troglodyte', undefined], ['rat_swarm', undefined], ['moon_bog_wraith', undefined], ['being_from_beyond', 10]];

  it.each(FELLED)('%s, from near and from far', (id, sanity) => {
    for (const start of [5, 9, 15]) {
      const fight = botFight(id, 60 * 90, undefined, { start, ...(sanity !== undefined && { sanity }) });
      expect(fight.bad, `from ${start} m`).toEqual([]);
      expect(fight.fell, `from ${start} m`).toBe(true);
    }
  });
});

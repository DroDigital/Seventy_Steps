/**
 * The standard enemies' own movesets (2026-12-02; docs/CREATURE_MODELS.md §10: "each fights as itself, near and far"; data/foeMoves.ts).
 * tests/bossMovesets.test.ts holds what is asked of every moveset that is its creature's own (no blow struck by two, none another's shape
 * renamed, every chain its own); this holds what more is asked of a standard enemy: which of the 44 are still on the shared blows (a list
 * that may only shrink), and for each that has its own: five attacks or more, a quick blow, a heavy one and a chain at close quarters, two
 * from afar; tells that are honest; a floor under every wind-up; no blow heavier than the shared blow it is built on and the whole set no
 * heavier than the sum written for it; a cry that takes no more of the mind than one of its landed blows; two blows to choose between at every
 * distance, so that none need come twice running; and for each attack its own mark and matter, its own sound, its performer, and what it
 * teaches. Where its tale forbids the full set (2026-12-02, Phase 3: a swarm, and those that work on the mind alone), its reason is written
 * in place of the set's shape (`EXCEPT`); the rest is asked of it all the same. The brain's side of it is tests/foeChoice.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { ATTACKS, LIBRARY, attackRange, pacedAttack, type AttackDef } from '../src/data/attacks';
import { OWNER, OWN_SPECS, baseOf, isFoeBlow } from '../src/data/bossMoves';
import { CREATURE_SOUNDS } from '../src/data/creatureSounds';
import { FOE_BLOWS, MARKS, MATTERS, OWN_BLOWS, TEMPOS, blowOf } from '../src/data/foeBlows';
import { FOE_MOVES } from '../src/data/foeMoves';
import { FOE_PACE, fromAfar, leastFoeWindup } from '../src/data/foePace';
import { ENTITIES, getEntity, paramsOf } from '../src/data/registry';
import { SAMPLE_SETS } from '../src/data/samples';
import type { AttackId, LibraryId } from '../src/data/schema';
import { SHOTS } from '../src/data/shotForms';
import { AI } from '../src/data/tuning';
import { attacksOf, reachOf, toCombatant } from '../src/systems/creatures';
import { tipOf } from '../src/systems/deathNotes';
import { attackSound, tellSound } from '../src/render/audio/foley';

/** The standard enemies: no boss script, not an ally, and not one of the two vanquished as horrors with none. */
const standard = ENTITIES.filter((d) => d.tier !== 'ally' && !d.bossScript && !['voice_in_the_tomb', 'curwen_pit_thing'].includes(d.id));
const own = standard.filter((d) => d.behavior.attacks.some(isFoeBlow));

/** Still on the shared blows (docs/CREATURE_MODELS.md §10 gives each its own in turn). This list may only shrink: take a creature out as its moveset is written. */
const SHARED_STILL = [
  'albino_penguin', 'beast_in_the_cave', 'being_of_ib', 'cat_from_saturn', 'child_of_yig', 'dagon_priest', 'deep_one', 'dhole', 'elder_thing',
  'flying_polyp', 'formless_spawn', 'ghast', 'gnoph_keh', 'gnorri', 'gug', 'gyaa_yothn', 'hybrid_mummy', 'innsmouth_hybrid', 'kn_yan_dweller', 'man_of_leng',
  'martense_degenerate', 'mi_go', 'moon_beast', 'nameless_city_reptile', 'night_gaunt', 'serpent_man', 'shantak', 'shoggoth',
  'star_spawn', 'thousand_young', 'venusian_man_lizard', 'wamp', 'winged_hybrid', 'yekubian', 'yithian', 'ym_bhi', 'zoog',
];

/** The shared blows each creature struck before its own were written: the jobs its own set does, and the budget it shares. */
const WAS: Readonly<Record<string, readonly LibraryId[]>> = {
  ghoul: ['bite', 'sweep', 'lunge', 'combo'],
  reanimated_corpse: ['grab', 'sweep'], // (2026-12-02, Phase 3)
  cthulhu_cultist: ['sweep', 'lunge', 'combo'],
  exham_troglodyte: ['bite', 'grab'],
  rat_swarm: ['bite'],
  moon_bog_wraith: ['roar', 'grab'],
  being_from_beyond: ['grab', 'tentacle_burst'],
};

/**
 * What each set's blows may weigh in all, their powers summed (2026-12-02, Phase 3, the lead's call: the brief's "its total threat stays" is
 * what a lone one and a pack take in a minute, measured in docs/creature_models/movesets_phase3.md, not the old blows' sum). Where five or six
 * blows now do what two or three did, each is lifted near the blow it replaced, none past the shared blow it is built on; the rest weigh what
 * their old blows did.
 */
const WEIGHS: Readonly<Record<string, number>> = {
  ghoul: 6.3, // as its bite, sweep, lunge and chain of three
  reanimated_corpse: 3.75, // its grab and sweep had 2.4
  cthulhu_cultist: 6.5, // its sweep, lunge and chain of three had 5.4 (its two blows from afar are cries since 2026-12-03, its tale's)
  exham_troglodyte: 3.8, // its bite and grab had 2.3
  rat_swarm: 0.9, // as its bite
  moon_bog_wraith: 1.4, // as its roar and grab
  being_from_beyond: 2.6, // as its grab and tentacles
};

/**
 * Those whose tale forbids the full set (docs/CREATURE_MODELS.md §10: "those that work on the mind alone or are harmless by design, which
 * tests/foesStrike.test.ts lists, and the two swarms"), and why: every attack is still its own and shares the budget, but in place of five
 * attacks, a quick one, a heavy one and a chain at close quarters and two from afar, this. A swarm strikes its one blow again and again
 * (systems/foeChoice.ts).
 */
const EXCEPT: Readonly<Record<string, string>> = {
  rat_swarm: 'a swarm: its hundred mouths are one blow, struck again and again ("the lean, filthy, ravenous army which had swept all before it and devoured"); it has no heavy blow, no chain, and nothing it throws or cries',
  moon_bog_wraith: 'it works on the mind from where it is (foesStrike): its flutes pipe and its arms beckon the body toward the bog, and it draws under only one who comes into its arms; no quick blow, no heavy one, no chain, and nothing thrown',
  being_from_beyond: 'it works on the mind (foesStrike: unseen by the sane, and by its tale "it was the seeing that made the poor devils scream so"); to a mind sunk far enough to see it, it launches itself and devours, and its filaments quiver; it throws nothing and cries nothing',
};
/** The standard enemies tests/foesStrike.test.ts lists as working on the mind alone (`MIND_ONLY`), the harmless penguin among them. */
const MIND = ['albino_penguin', 'being_from_beyond', 'moon_bog_wraith'];

const chain = (id: AttackId): AttackId[] => (ATTACKS[id].follow ? [id, ...chain(ATTACKS[id].follow!)] : [id]);
const weight = (ids: readonly AttackId[]): number => ids.flatMap(chain).reduce((sum, id) => sum + ATTACKS[id].power, 0);
const opens = (id: string): AttackDef[] => getEntity(id)!.behavior.attacks.map((a) => ATTACKS[a]);
const close = (a: AttackDef): boolean => a.kind === 'melee';
const each = own.map((d) => [d.id] as const);

describe('which standard enemies fight as themselves (2026-12-02)', () => {
  it('there are 44 standard enemies; those with their own blows are written in data/foeMoves.ts, and the rest are listed, a list that may only shrink', () => {
    expect(standard).toHaveLength(44);
    expect(own.map((d) => d.id)).toEqual(['cthulhu_cultist', 'ghoul', 'reanimated_corpse', 'exham_troglodyte', 'rat_swarm', 'moon_bog_wraith', 'being_from_beyond']);
    expect(standard.filter((d) => !own.includes(d)).map((d) => d.id).sort()).toEqual(SHARED_STILL);
    expect(Object.keys(FOE_MOVES).sort()).toEqual(own.map((d) => d.id).sort());
    expect(Object.keys(WAS).sort()).toEqual(own.map((d) => d.id).sort());
    expect(Object.keys(WEIGHS).sort()).toEqual(own.map((d) => d.id).sort());
    expect(SHARED_STILL.length).toBeLessThanOrEqual(37);
  });

  it('the exceptions are the swarms and those that work on the mind alone, no other, each with its reason', () => {
    const swarms = own.filter((d) => d.behavior.archetype === 'swarm').map((d) => d.id);
    expect(Object.keys(EXCEPT).sort()).toEqual([...swarms, ...MIND.filter((id) => own.some((d) => d.id === id))].sort());
    for (const why of Object.values(EXCEPT)) expect(why.length).toBeGreaterThan(80);
  });

  it('one with its own strikes nothing shared, and its eldritch form strikes the same', () => {
    for (const d of own) {
      for (const id of attacksOf(d)) expect(OWNER[id], `${d.id} strikes ${id}`).toBe(d.id);
      expect(Object.keys(FOE_MOVES[d.id as keyof typeof FOE_MOVES]).sort()).toEqual([...attacksOf(d)].sort());
      expect(toCombatant(d).brain!.own).toBe(true);
    }
    expect(toCombatant(getEntity('deep_one')!).brain!.own).toBeUndefined();
    expect(toCombatant(getEntity('keziah_mason')!).brain!.own).toBeUndefined(); // (a horror's blows are its own too, but it fights by its script)
  });
});

describe.each(each)("%s's own moveset", (id) => {
  const def = getEntity(id)!;
  const all = attacksOf(def);
  const blows = opens(id);

  it('five attacks or more: at close quarters a quick blow, a heavy one and a chain, and two from afar (or its reason)', () => {
    if (EXCEPT[id]) return void expect(def.behavior.attacks.length, 'what its tale gives').toBeGreaterThanOrEqual(1);
    expect(blows.length).toBeGreaterThanOrEqual(5);
    const near = blows.filter(close);
    expect(near.filter((a) => !a.follow).length).toBeGreaterThanOrEqual(2);
    expect(def.behavior.attacks.some((a) => close(ATTACKS[a]) && chain(a).length >= 2), 'a chain of two or more').toBe(true);
    expect(blows.filter(fromAfar).length).toBeGreaterThanOrEqual(2);
    for (const a of blows) expect(close(a) || fromAfar(a), 'each is one or the other').toBe(true);
  });

  it('tells are honest: the quick blow winds up shorter and smaller than the heavy one (where it has both), and every wind-up keeps its floor', () => {
    const single = blows.filter((a) => close(a) && !a.follow && !(a.lunge && a.lunge > 1));
    if (!EXCEPT[id]) {
      const quick = single.reduce((a, b) => (b.windup < a.windup ? b : a));
      const heavy = single.reduce((a, b) => (b.power > a.power ? b : a));
      expect(quick).not.toBe(heavy);
      expect(quick.windup).toBeLessThan(heavy.windup);
      expect(quick.radius!).toBeLessThan(heavy.radius!);
      expect(quick.power).toBeLessThan(heavy.power);
    }
    const lead = new Map(all.filter((a) => ATTACKS[a].follow).map((a) => [ATTACKS[a].follow!, ATTACKS[a]]));
    for (const a of all) {
      expect(ATTACKS[a].windup, a).toBeGreaterThanOrEqual(leastFoeWindup(ATTACKS[a], lead.get(a)));
      expect(pacedAttack(a, reachOf(def)), `${a} is struck as it is written`).toBe(ATTACKS[a]);
    }
  });

  it('a blow from afar is announced: a sound as it begins, 0.67 s at least to turn to it, never oftener than every two seconds, a bolt a roll outruns', () => {
    for (const a of def.behavior.attacks.filter((x) => fromAfar(ATTACKS[x]))) {
      const tell = tellSound(id, a);
      expect(tell, `${a} has no tell`).toBeDefined();
      expect(SAMPLE_SETS[tell!], a).toBeDefined();
      expect(ATTACKS[a].windup, a).toBeGreaterThanOrEqual(FOE_PACE.afar);
      expect(ATTACKS[a].range[0], `${a} is not struck in a blade's reach`).toBeGreaterThanOrEqual(Math.min(paramsOf(def.behavior).range[1], FOE_PACE.blade)); // (the reach it keeps, or a blade's: a mind-thief keeps further off than it strikes)
      const cycle = ATTACKS[a].windup + ATTACKS[a].active + ATTACKS[a].recovery + Math.max(paramsOf(def.behavior).cooldown[0], AI.rangedGap);
      expect(cycle / 60, a).toBeGreaterThanOrEqual(2);
      if (ATTACKS[a].bolts) expect(ATTACKS[a].bolts!.speed, a).toBeLessThanOrEqual(13);
      if (ATTACKS[a].bolts) expect(SHOTS[id], `${id} throws a thing of its own`).toBeDefined();
    }
    for (const a of def.behavior.attacks.filter((x) => !fromAfar(ATTACKS[x]))) expect(tellSound(id, a), a).toBeUndefined();
  });

  it('shares the budget of the blows it replaced: none heavier than the blow it is built on, the set no heavier than written, a cry no more than a landed blow', () => {
    for (const a of all) {
      const base = LIBRARY[OWN_SPECS[a].of];
      expect(ATTACKS[a].power, a).toBeLessThanOrEqual(base.power);
      expect(ATTACKS[a].poise, a).toBeLessThanOrEqual(base.poise);
      expect(ATTACKS[a].sanity ?? 0, a).toBeLessThanOrEqual(base.sanity ?? 0);
      expect(ATTACKS[a].unblockable ?? false, a).toBe(base.unblockable ?? false);
    }
    expect(weight(def.behavior.attacks)).toBeLessThanOrEqual(WEIGHS[id] + 1e-9);
    expect(weight(def.behavior.attacks)).toBeGreaterThan(WEIGHS[id] * 0.9); // (and no lighter than a tenth under it: the same threat, shared out)
    expect(WEIGHS[id], 'never written lighter than its old blows').toBeGreaterThanOrEqual(weight(WAS[id]) - 1e-9);
    for (const job of WAS[id]) expect(def.behavior.attacks.map(baseOf), `the ${job}'s job is still done`).toContain(job);
    const moves = toCombatant(def).moves;
    for (const a of all) if (moves[a].sanity) expect(moves[a].sanity!.amount, a).toBeLessThanOrEqual(def.stats.sanityDamage);
    for (const a of all) if (moves[a].sanity) expect(moves[a].hit ?? moves[a].volley, `${a} takes the mind, not the body`).toBeUndefined();
  });

  it('has two blows to choose between at every distance it strikes from, so none need come twice running (or its reason)', () => {
    if (EXCEPT[id]) return void expect(EXCEPT[id]).toBeTruthy();
    const brackets = def.behavior.attacks.map((a) => attackRange(a, reachOf(def)));
    const far = Math.max(...brackets.map((r) => r[1]));
    for (let d = 0; d <= far; d += 0.05) expect(brackets.filter((r) => d >= r[0] && d <= r[1]).length, `at ${d.toFixed(2)} m`).toBeGreaterThanOrEqual(2);
  });

  it('each attack has its own mark and matter in its creature\'s colours, its own sound, its performer, its origin if it looses anything, and what it teaches', () => {
    const lines = OWN_BLOWS[id];
    expect(Object.keys(lines).sort()).toEqual([...all].sort());
    const seen = new Set<string>();
    for (const a of all) {
      const b = lines[a];
      expect(blowOf(id, a)).toBe(b);
      expect(MARKS, a).toContain(b.mark);
      expect(TEMPOS, a).toContain(b.tempo);
      expect(MATTERS, a).toContain(b.matter);
      if (b.accent) expect(b.accent, a).not.toBe(b.mark);
      expect(b.hues, a).toEqual(FOE_BLOWS[id].hues);
      const key = `${b.mark}/${b.tempo}/${b.matter}/${b.accent ?? ''}`;
      expect(seen.has(key), `${a} is drawn as another of its blows: ${key}`).toBe(false);
      seen.add(key);
      expect(CREATURE_SOUNDS[id].attacks?.[a], `${a} has no sound of its own`).toBeDefined();
      expect(attackSound(id, a)?.set).toBe(CREATURE_SOUNDS[id].attacks![a]);
      expect(OWN_SPECS[a].by, `${a} names no performer`).toBeTruthy();
      const looses = !!(ATTACKS[a].bolts || ATTACKS[a].sanity || ATTACKS[a].cloud || ATTACKS[a].shot || ATTACKS[a].sweep || ATTACKS[a].barrage);
      expect(!!OWN_SPECS[a].from, `${a}: an origin is named where something leaves the body, and only there`).toBe(looses);
      expect(tipOf(a), a).toBeTruthy();
    }
    expect(blowOf(id)).toBe(FOE_BLOWS[id]);
    expect(blowOf(id, 'stagger')).toBe(FOE_BLOWS[id]);
    expect(new Set(def.behavior.attacks.map((a) => CREATURE_SOUNDS[id].attacks![a])).size, 'no two of its attacks sound alike').toBe(def.behavior.attacks.length);
    expect(new Set(def.behavior.attacks.map((a) => tipOf(a))).size).toBe(def.behavior.attacks.length);
  });
});

describe('the ghoul, as the game compiles it', () => {
  const moves = toCombatant(getEntity('ghoul')!).moves;

  it('keeps the frames of the blows it had, so each clip keyed for them still fits', () => {
    expect([moves.ghoul_snap.frames, moves.ghoul_snap.hit!.window, moves.ghoul_snap.hit!.reach]).toEqual([43, [18, 23], 1.1]);
    expect([moves.ghoul_rake.frames, moves.ghoul_rake.hit!.window, moves.ghoul_rake.hit!.arc, moves.ghoul_rake.hit!.reach]).toEqual([50, [22, 28], [80, -60], 1.3]);
    expect([moves.ghoul_worry.frames, moves.ghoul_worry_2.frames, moves.ghoul_worry_3.frames]).toEqual([32, 28, 75]);
    expect([moves.ghoul_worry.then, moves.ghoul_worry_2.then, moves.ghoul_worry_3.then]).toEqual(['ghoul_worry_2', 'ghoul_worry_3', undefined]);
    expect([moves.ghoul_bound.frames, moves.ghoul_bound.hit!.window]).toEqual([72, [28, 38]]);
    expect(moves.ghoul_bound.motion!.distance).toBeGreaterThan(3);
  });

  it('throws one bone, straight, and its glibber takes the mind alone', () => {
    expect(moves.ghoul_bone.volley).toMatchObject({ count: 1, spread: 0, lob: false });
    expect(moves.ghoul_bone.hit).toBeUndefined();
    expect(moves.ghoul_glibber.sanity).toMatchObject({ sight: false });
    expect(moves.ghoul_glibber.hit ?? moves.ghoul_glibber.volley ?? moves.ghoul_glibber.pool).toBeUndefined();
    expect(SHOTS.ghoul.bolt).toBe('bone');
  });
});

describe('the reanimated corpse, as the game compiles it (2026-12-02, Phase 3: its model\'s clips are keyed on these frames)', () => {
  const moves = toCombatant(getEntity('reanimated_corpse')!).moves;

  it('claws, seizes, hammers and beats its head in on the frames its clips are keyed to', () => {
    expect([moves.corpse_claw.frames, moves.corpse_claw.hit!.window, moves.corpse_claw.hit!.arc]).toEqual([47, [20, 25], [55, -25]]);
    expect([moves.corpse_seize.frames, moves.corpse_seize.hit!.window, moves.corpse_seize.hit!.unblockable]).toEqual([84, [34, 40], true]);
    expect([moves.corpse_batter.frames, moves.corpse_batter.hit!.window, moves.corpse_batter.then]).toEqual([39, [26, 31], 'corpse_batter_2']);
    expect([moves.corpse_batter_2.frames, moves.corpse_batter_2.hit!.window, moves.corpse_batter_2.then]).toEqual([61, [16, 21], undefined]);
  });

  it('heaves one stone, lobbed, on frame 54, and screams with the mind alone', () => {
    expect(moves.corpse_stone.volley).toMatchObject({ frame: 54, count: 1, spread: 0, lob: true });
    expect(moves.corpse_stone.hit).toBeUndefined();
    expect(moves.corpse_scream.sanity).toMatchObject({ window: [44, 74], sight: false });
    expect(moves.corpse_scream.hit ?? moves.corpse_scream.volley).toBeUndefined();
    expect(SHOTS.reanimated_corpse.bolt).toBe('masonry');
  });
});

describe('the cultist, as the game compiles it (2026-12-02, Phase 3: its model\'s clips will be keyed on these frames)', () => {
  const moves = toCombatant(getEntity('cthulhu_cultist')!).moves;

  it('cuts, offers, dances its rite and runs on the frames its clips are keyed to', () => {
    expect([moves.cultist_cut.frames, moves.cultist_cut.hit!.window, moves.cultist_cut.hit!.arc]).toEqual([43, [18, 23], [65, -35]]);
    expect([moves.cultist_offering.frames, moves.cultist_offering.hit!.window]).toEqual([77, [36, 41]]);
    expect([moves.cultist_rite.frames, moves.cultist_rite_2.frames, moves.cultist_rite_3.frames]).toEqual([34, 30, 73]);
    expect([moves.cultist_rite.then, moves.cultist_rite_2.then, moves.cultist_rite_3.then]).toEqual(['cultist_rite_2', 'cultist_rite_3', undefined]);
    expect([moves.cultist_jostle.frames, moves.cultist_jostle.hit!.window, moves.cultist_jostle.hit!.push]).toEqual([74, [30, 40], 1.6]);
    expect(moves.cultist_jostle.motion!.distance).toBeGreaterThan(3);
  });

  it('howls and chants with the mind alone, and throws nothing (2026-12-03: its tale gives it nothing to throw, and nowhere to carry a thing)', () => {
    expect(moves.cultist_howl.sanity).toMatchObject({ window: [42, 62], sight: false });
    expect(moves.cultist_chant.sanity).toMatchObject({ window: [46, 82], sight: false });
    for (const a of ['cultist_howl', 'cultist_chant'] as const) expect(moves[a].hit ?? moves[a].volley, a).toBeUndefined();
    expect(SHOTS.cthulhu_cultist).toBeUndefined();
  });
});

describe('the Exham troglodyte, as the game compiles it (2026-12-02, Phase 3: its model\'s clips will be keyed on these frames)', () => {
  const moves = toCombatant(getEntity('exham_troglodyte')!).moves;

  it('gnaws, drags and falls on its prey in a frenzy on the frames its clips are keyed to', () => {
    expect([moves.trog_gnaw.frames, moves.trog_gnaw.hit!.window, moves.trog_gnaw.hit!.arc]).toEqual([47, [18, 23], [25, -25]]);
    expect([moves.trog_drag.frames, moves.trog_drag.hit!.window, moves.trog_drag.hit!.unblockable]).toEqual([82, [32, 38], true]);
    expect([moves.trog_frenzy.frames, moves.trog_frenzy.hit!.window, moves.trog_frenzy.then]).toEqual([36, [22, 28], 'trog_frenzy_2']);
    expect([moves.trog_frenzy_2.frames, moves.trog_frenzy_2.hit!.window, moves.trog_frenzy_2.then]).toEqual([59, [18, 23], undefined]);
  });

  it('lobs one skull on frame 44, and gibbers with the mind alone', () => {
    expect(moves.trog_skull.volley).toMatchObject({ frame: 44, count: 1, spread: 0, lob: true });
    expect(moves.trog_gibber.sanity).toMatchObject({ window: [48, 66], sight: false });
    expect(moves.trog_gibber.hit ?? moves.trog_gibber.volley).toBeUndefined();
    expect(SHOTS.exham_troglodyte.bolt).toBe('cranium');
  });
});

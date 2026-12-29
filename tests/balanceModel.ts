/**
 * What a person has when they reach each boss (playtest round 25; the horrors' bands, bandRuns.ts). Round 60 (a
 * playthrough came to R'lyeh at level 26, where this model, which met the bosses in order of their health, had Cthulhu
 * met at 44): the world is open, so the bosses are met ring by ring as it opens about the start (`RINGS`). In each ring
 * its lesser foes give their Echoes in step with its named horrors and colossi, met the weak first, and each slain
 * gives most of its own. Its gods (the Great Old Ones and the Outer Gods) may be met in any order, so each is met
 * halfway through its ring, and no god's Echoes are ever in hand: a person may leave every one of them for later. The
 * Echoes go on levels as a person builds: Vigour and Might most, Endurance less. Star-stones left by the bosses slain
 * are set into the sword-cane, and what is over once it has all it takes into the revolver.
 */

import { BOSS_STANDING } from '../src/data/bossStanding';
import { ENTITIES, getEntity } from '../src/data/registry';
import type { EntityDef } from '../src/data/schema';
import { OUTER_DARK, REGIONS } from '../src/data/regions';
import { GUN, REAGENT, REINFORCE, LEVELS, type LevelId } from '../src/data/tuning';
import { stonesOf } from '../src/systems/arms';
import { levelCost } from '../src/systems/levels';
import { healthAt } from '../src/systems/levelWorth';
import { worldLayout } from '../src/world/placements';
import { regionPlan } from '../src/world/regionPlan';

/**
 * Round 68: the Reagent a person carries at a boss. The world holds thirteen Silver Vials (ten in the lairs and dungeons, two from quests,
 * one for sale) among its forty-seven horrors, found as the bosses are, and the kit holds `REAGENT.maxDoses` of them at the most. Until
 * then every fight was weighed against the four doses of the start, which let a late god cost a bot "one life" when a person carried
 * three times the cure.
 */
export const VIALS = 13;
export const dosesAt = (rank: number, bosses: number): number => Math.min(REAGENT.maxDoses, REAGENT.doses + Math.floor((VIALS * rank) / bosses));

/**
 * The Laudanum the measured players carry past the start's two doses, by how many horrors they have met: one Draught, from the third horror on. A Draught is three
 * insight, a horror's sight is one or two, and the books of the hub and Arkham are eight, so that a person who wants both has them by the sixth horror, and all of
 * Resolve soon after, which takes three fifths off whatever the mind loses. These players are given neither the second Draught nor Resolve: what their fights
 * may come to (bands.ts) was set with three doses and no more, and holds only for them. (For half a day, 2026-12-29, they had both Draughts from the sixth horror on.
 * One who never dodges beat Cthulhu eight times in twelve where it had been four at the most, and nothing about Cthulhu had changed.) What a whole mind is worth stands
 * in docs/REBALANCE.md.
 */
export const draughtsAt = (rank: number): number => (rank < 2 ? 0 : 1);

export const KILLED = 0.6; // the share of a ring's lesser foes a person has killed by the time they leave it
const KEPT = 0.85; // the share of a boss's Echoes that are kept (some are lost to a death on the way)
const BUILD: readonly LevelId[] = ['vigour', 'might', 'vigour', 'endurance', 'might'];

export interface Standing {
  id: string;
  rank: number; // among the bosses, from 0
  echoes: number;
  levels: Record<LevelId, number>;
  hp: number; // the investigator's most health at these levels
  stones: number; // star-stones in hand
  reinforced: number; // levels set into the sword-cane
  gun: number; // ...and, once that has all the star-stones it takes, into the revolver
}

const bountyOf = (id: string): number => ENTITIES.find((e) => e.id === id)?.drops.echoes ?? 0;

/**
 * How many lesser foes each region had before round 61 raised its density and set a guard about its points of interest. The model
 * credits a person with exactly these (the plan's scatter is its last loop, so its first posts, `p:<region>:0..n`, are the old ones,
 * unchanged in id, foe and place) and no more: the extra foes are the world's added challenge and the secrets' loot, a margin over the
 * standing the bots fight at, not a fresh round of levels the bosses were never measured at (docs/DECISIONS.md, round 61).
 */
const CREDITED: Record<string, number> = { hub: 100, arkham: 114, dunwich: 92, innsmouth: 105, providence: 129, vermont: 82, mountains: 69, pnakotus: 80, kn_yan: 88, dreamlands: 241, rlyeh: 80, yuggoth: 76, beyond: 74, ...Object.fromEntries(OUTER_DARK.map((r) => [r, 0])) }; // (the Outer Dark's foes are the world's added challenge, not credited: round 73)

/** The world's lesser foes (the bosses aside) in `regions` (all of them by default): how many, and every Echo they carry, as the model credits them. */
export function lesserFoes(regions?: readonly string[]): { count: number; echoes: number } {
  const w = worldLayout();
  let [count, echoes] = [0, 0];
  for (const r of REGIONS.filter((x) => !regions || regions.includes(x.id))) {
    const spawns = [...[...regionPlan(r).spawns.values()].flat(), ...w.spawns.filter((x) => x.region === r.id)].filter((s) => !s.id.startsWith('boss:') && !s.id.startsWith('poi:'));
    const scatter = spawns.filter((s) => s.id.startsWith(`p:${r.id}:`));
    const old = Math.max(0, (CREDITED[r.id] ?? spawns.length) - (spawns.length - scatter.length)); // the scatter posts there were
    const credited = spawns.filter((s) => !s.id.startsWith(`p:${r.id}:`) || Number(s.id.split(':')[2]) < old);
    [count, echoes] = [count + credited.length, echoes + credited.reduce((n, s) => n + bountyOf(s.entity), 0)];
  }
  return { count, echoes };
}

/** Every Echo the world's lesser foes carry (the bosses' own are the bosses'), in `regions` (all of them by default). */
export const lesserEchoes = (regions?: readonly string[]): number => lesserFoes(regions).echoes;

/** The levels `echoes` buy, as the build goes. */
export function buy(echoes: number): Record<LevelId, number> {
  const levels: Record<LevelId, number> = { vigour: 0, endurance: 0, might: 0 };
  for (let i = 0; ; i++) {
    const id = BUILD[i % BUILD.length];
    if (levels[id] >= LEVELS[id].max) {
      if ((Object.keys(levels) as LevelId[]).every((k) => levels[k] >= LEVELS[k].max)) break;
      continue;
    }
    const cost = levelCost(levels[id]); // (2026-11-29: each attribute's own curve)
    if (echoes < cost) break;
    echoes -= cost;
    levels[id]++;
  }
  return levels;
}

/** How many levels `stones` star-stones set in at `cost` each. */
function levelsFor(stones: number, cost: readonly number[]): number {
  let level = 0;
  while (level < cost.length && stones >= cost[level]) stones -= cost[level++];
  return level;
}
/** Levels of reinforcement `stones` star-stones set in (the star-stones' five: the shards of the land's secrets past them are not counted, as the hoards are not). */
export const reinforceWith = (stones: number): number => levelsFor(stones, REINFORCE.cost);
/** Levels the revolver has from what the cane has left of `stones`. */
export const gunWith = (stones: number): number => levelsFor(stones - REINFORCE.cost.reduce((a, b) => a + b, 0), GUN.level.cost);

/** The realms in the rings a person meets them in (round 60). */
export const RINGS: readonly (readonly string[])[] = [
  ['hub'], // the university, about the first Elder Sign
  ['arkham'], // the main line's first realm
  ['vermont', 'providence', 'dunwich', 'innsmouth'], // the waking world beyond, open from the start
  ['dreamlands', 'rlyeh', 'yuggoth', 'kn_yan', 'mountains', 'pnakotus'], // down the stair and through the waking world's gates
  ['beyond', ...OUTER_DARK], // past Kadath's seals, and through the Ultimate Void into the Outer Dark's six dimensions (round 73)
];

/**
 * The order the horrors of a ring are met in, the weak first: that of the table their standings are kept in (data/bossStanding.ts). Until the
 * rebalance (2026-12-25) it was read from their health, which says now how long a fight should last, not how early it comes. One new to the
 * table comes after those in it, by its health.
 */
const ORDER = new Map(Object.keys(BOSS_STANDING).map((id, i) => [id, i]));
const earlier = (a: EntityDef, b: EntityDef): number => (ORDER.get(a.id) ?? ORDER.size) - (ORDER.get(b.id) ?? ORDER.size) || a.stats.hp - b.stats.hp || a.id.localeCompare(b.id);

/** A Great Old One or an Outer God: met in any order, its Echoes never counted toward another's standing. */
export const isGod = (id: string): boolean => ['great_old_one', 'outer_god'].includes(getEntity(id)?.tier ?? '');

const standingOf = (b: EntityDef, rank: number, echoes: number, stones: number): Standing => {
  const levels = buy(Math.round(echoes));
  return { id: b.id, rank, echoes: Math.round(echoes), levels, hp: healthAt(levels.vigour), stones, reinforced: reinforceWith(stones), gun: gunWith(stones) };
};

/**
 * The standing of the investigator at each scripted boss, ring by ring. With `regions`, only those realms' bosses and
 * lesser foes count (round 47: the opening, Arkham and the hub about the first Elder Sign, as a new player meets them,
 * with nothing yet from farther realms).
 */
export function standings(regions?: readonly string[]): Standing[] {
  const rings = RINGS.map((r) => r.filter((x) => !regions || regions.includes(x))).filter((r) => r.length);
  const ringOf = (e: EntityDef): number => rings.findIndex((r) => e.regions.some((x) => r.includes(x)));
  const out: Standing[] = [];
  let [echoes, stones] = [0, 0]; // what the rings behind gave
  rings.forEach((_, k) => {
    const bosses = ENTITIES.filter((e) => e.bossScript && ringOf(e) === k).sort(earlier);
    const [minor, gods] = [bosses.filter((b) => !isGod(b.id)), bosses.filter((b) => isGod(b.id))];
    const lesser = KILLED * lesserEchoes(rings[k]);
    let [slain, left] = [0, 0];
    minor.forEach((b, i) => {
      out.push(standingOf(b, out.length, echoes + lesser * ((i + 0.5) / minor.length) + KEPT * slain, stones + left));
      [slain, left] = [slain + bountyOf(b.id), left + stonesOf(b.id)];
    });
    for (const b of gods) out.push(standingOf(b, out.length, echoes + lesser / 2 + (KEPT * slain) / 2, stones + Math.floor(left / 2)));
    [echoes, stones] = [echoes + lesser + KEPT * slain, stones + left];
  });
  return out;
}

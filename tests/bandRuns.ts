/** The fights the bands are measured on (docs/REBALANCE.md): which player, at which standing, against which horror, and what they come to over many. */

import { REAGENT, REINFORCE, LEVELS } from '../src/data/tuning';
import { dosesAt, standings, type Standing } from './balanceModel';
import { PERSONAS, personaFight, type Kit, type Outcome, type PersonaId, type Waiver } from './personas';

export type Place = 'standing' | 'cap' | 'met'; // met: an ordinary enemy's (foeRuns.ts)

/** What the players play badly, and are let off (tests/balance.test.ts `WAIVED`). */
export const WAIVES: Readonly<Record<string, readonly Waiver[]>> = { ghatanothoa: ['petrify'], shub_niggurath: ['roots'], great_ones: ['void'], umr_at_tawil: ['void'] };

let table: Standing[] | undefined;
export const bosses = (): Standing[] => (table ??= standings());

/** What a person carries to `s` where they meet it, or with everything bought. */
export function kitAt(s: Standing, place: Place): Kit {
  if (place === 'standing') return { levels: s.levels, reinforced: s.reinforced, doses: dosesAt(s.rank, bosses().length) };
  return { levels: { vigour: LEVELS.vigour.max, endurance: LEVELS.endurance.max, might: LEVELS.might.max }, reinforced: REINFORCE.max, doses: REAGENT.maxDoses };
}

export interface Tally {
  id: string;
  who: PersonaId;
  place: Place;
  fights: number;
  wins: number; // the share won
  seconds: number; // how long the won ones lasted (the lost ones, where none was won)
  spent: number; // health lost, in lives, over the won ones (as above)
  bar: number; // the same against the health alone
  foe: number; // the share of the horror's health left, over the lost ones
  timeouts: number;
  struck: number;
  landed: number;
  broken: number;
}

const mean = (list: readonly number[]): number => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

export function tally(id: string, who: PersonaId, place: Place, runs: readonly Outcome[]): Tally {
  const won = runs.filter((r) => r.won);
  const lost = runs.filter((r) => !r.won);
  const of = won.length ? won : lost;
  return {
    id, who, place,
    fights: runs.length,
    wins: won.length / runs.length,
    seconds: mean(of.map((r) => r.seconds)),
    spent: mean(of.map((r) => r.spent)),
    bar: mean(of.map((r) => r.bar)),
    foe: mean(lost.map((r) => r.foe)),
    timeouts: lost.filter((r) => !r.died).length,
    struck: mean(runs.map((r) => r.struck)),
    landed: mean(runs.map((r) => r.landed)),
    broken: mean(runs.map((r) => r.broken)),
  };
}

/** `fights` fights of `who` against the horror of `s`. */
export function measure(s: Standing, who: PersonaId, place: Place, fights: number, from = 0): Outcome[] {
  const kit = kitAt(s, place);
  return Array.from({ length: fights }, (_, i) => personaFight({ id: s.id, kit, persona: PERSONAS[who], seed: from + i, waive: WAIVES[s.id] }));
}

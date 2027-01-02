/** The fights the bands are measured on (docs/REBALANCE.md): which player, at which standing, against which horror, and what they come to over many. */

import { KEEPSAKES } from '../src/data/keepsakes';
import type { Variant } from '../src/data/registry';
import { REAGENT, REINFORCE, LEVELS } from '../src/data/tuning';
import { metAs } from '../src/systems/threat';
import { dosesAt, draughtsAt, standings, type Standing } from './balanceModel';
import { MATES, PERSONAS, personaFight, type Kit, type Outcome, type PersonaId, type Road, type Tried, type Waiver } from './personas';

export type Place = 'standing' | 'cap' | 'short' | 'met' | Later; // short: come too early, with half of what it is met with (2026-12-27); met: an ordinary enemy's (foeRuns.ts)
/** A later journey, met with what a person has as the first one ends (the last horror's standing), or with everything bought. */
type Later = 'ng1' | 'ng7' | 'ng7cap';
const journeyOf = (place: Place): number => (place.startsWith('ng') ? parseInt(place.slice(2), 10) : 0);

/** What the players play badly, and are let off: Ghatanothoa's gaze (a person looks away), Shub-Niggurath's roots (cuts them down first), and the void round the hidden platforms (keeps to them). */
export const WAIVES: Readonly<Record<string, readonly Waiver[]>> = { ghatanothoa: ['petrify'], shub_niggurath: ['roots'], great_ones: ['void'], umr_at_tawil: ['void'] };

let table: Standing[] | undefined;
export const bosses = (): Standing[] => (table ??= standings());
/** The fights there are: a horror met with another is fought beside it, not alone (personas.ts `MATES`). */
export const encounters = (): Encounter[] => [...bosses().filter((s) => !Object.values(MATES).includes(s.id)), ...FORMS.map((id) => ({ ...bosses().find((s) => s.id === metAs(id))!, id, variant: 'boss' as const }))];
/** The boss forms of ordinary creatures, which a dungeon of the third ring holds: each is met at the standing of its ring's first horror (systems/threat.ts `metAs`). */
const FORMS = ['shoggoth', 'flying_polyp'];
export type Encounter = Standing & { variant?: Variant };
export { MATES };

/** What a person carries to `s` where they meet it, or with everything bought. */
export function kitAt(s: Standing, place: Place): Kit {
  if (place === 'ng1' || place === 'ng7') return kitAt(bosses().at(-1)!, 'standing');
  if (place === 'standing') return { levels: s.levels, reinforced: s.reinforced, doses: dosesAt(s.rank, bosses().length), draughts: draughtsAt(s.rank) };
  if (place === 'short') return halfOf(kitAt(s, 'standing'));
  return { levels: { vigour: LEVELS.vigour.max, endurance: LEVELS.endurance.max, might: LEVELS.might.max }, reinforced: REINFORCE.max, rounds: KEEPSAKES.sextonBelt.rounds + KEEPSAKES.alertPouch.rounds, doses: REAGENT.maxDoses, draughts: draughtsAt(bosses().length) }; // (everything Echoes and star-stones buy: of the mind they have what the bands were set with, balanceModel.ts)
}

/** Half of what `kit` has: of its levels and its reinforcement, and of the doses found past the first kit's. (A Draught is bought with insight, not with Echoes: it is had or not.) */
const halfOf = ({ levels, reinforced, doses, draughts }: Kit): Kit => ({
  levels: { vigour: levels.vigour >> 1, endurance: levels.endurance >> 1, might: levels.might >> 1 },
  reinforced: reinforced >> 1,
  doses: REAGENT.doses + ((doses - REAGENT.doses) >> 1),
  draughts,
});

export interface Tally {
  id: string;
  who: PersonaId;
  place: Place;
  fights: number;
  wins: number; // the share won
  seconds: number; // how long the won ones lasted (the lost ones, where none was won)
  spent: number; // health lost, in lives, over the won ones (as above)
  bar: number; // the same against the health alone
  cost: number; // the lives the whole fight would cost, from every one of them, the lost ones too: past 1 it is lost more often than won
  foe: number; // the share of the horror's health left, over the lost ones
  timeouts: number;
  struck: number;
  landed: number;
  broken: number;
  by: Record<string, number>; // the bars of health each blow took, a fight
}

const mean = (list: readonly number[]): number => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

/** What each blow took in a fight, the most first. */
function taken(runs: readonly Outcome[]): Record<string, number> {
  const all = new Map<string, number>();
  for (const r of runs) for (const [blow, bars] of Object.entries(r.by)) all.set(blow, (all.get(blow) ?? 0) + bars / runs.length);
  return Object.fromEntries([...all].sort((a, b) => b[1] - a[1]));
}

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
    cost: mean(runs.map((r) => r.spent)) / Math.max(0.05, mean(runs.map((r) => 1 - r.foe))),
    foe: mean(lost.map((r) => r.foe)),
    timeouts: lost.filter((r) => !r.died).length,
    struck: mean(runs.map((r) => r.struck)),
    landed: mean(runs.map((r) => r.landed)),
    broken: mean(runs.map((r) => r.broken)),
    by: taken(runs),
  };
}

/** `fights` fights of `who` against the horror of `s`. */
export function measure(s: Encounter, who: PersonaId, place: Place, fights: number, from = 0, tried?: Tried, road?: Road): Outcome[] {
  const kit = kitAt(s, place);
  return Array.from({ length: fights }, (_, i) => personaFight({ id: s.id, variant: s.variant, kit, persona: PERSONAS[who], seed: from + i, waive: WAIVES[s.id], tried, cycle: journeyOf(place), road }));
}

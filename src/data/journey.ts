/**
 * The journey's shape (2026-11-28; asked: the average player "lacks clear guidance", walks into "areas that exceed their skill level",
 * and the game "risks being perceived as a boss rush or a purely visual journey rather than a structured title"). Two tables:
 *
 * - `PARTS`: the main line as six named parts, each begun when the main line reaches a stage of one of its quests (data/quests.ts).
 *   The journal's Journey page lists them, a card names each as it begins (systems/journey.ts, ui/partCards.ts).
 * - `REALM_RING`: the ring each realm is met in as the world opens about the start (the order tests/balanceModel.ts `RINGS` gives the
 *   balance table, held equal to it by tests/journey.test.ts). A realm whose horrors have no standing of their own takes its ring's.
 *
 * What a realm or a horror asks of the investigator is read from these and `bossStanding.ts` by systems/threat.ts. Data only.
 */

export type PartId = 'sleepers' | 'witch' | 'stair' | 'seals' | 'kadath' | 'key';

export interface PartDef {
  id: PartId; // its words are `part.<id>` and `part.<id>.line` (data/lang)
  quest: string; // the main quest whose stage begins it...
  stage: number; // ...and which stage
  view: string; // the Elder Sign whose ground it is pictured by (ui/plates.ts)
}

/** The parts of the journey, in order. */
export const PARTS: readonly PartDef[] = [
  { id: 'sleepers', quest: 'sleepers', stage: 0, view: 'hub_quad' },
  { id: 'witch', quest: 'witch_house', stage: 0, view: 'arkham_witch' },
  { id: 'stair', quest: 'descent', stage: 0, view: 'hub_dream' },
  { id: 'seals', quest: 'kadath', stage: 0, view: 'dunwich_sentinel' },
  { id: 'kadath', quest: 'kadath', stage: 1, view: 'dream_hatheg' },
  { id: 'key', quest: 'silver_key', stage: 0, view: 'beyond_court' },
];

/** The ring each realm is met in: the university; Arkham; the waking world beyond; down the stair and through the gates; past Kadath. */
export const REALM_RING: Readonly<Record<string, number>> = {
  hub: 0,
  arkham: 1,
  providence: 2,
  dunwich: 2,
  innsmouth: 2,
  vermont: 2,
  mountains: 3,
  pnakotus: 3,
  kn_yan: 3,
  rlyeh: 3,
  yuggoth: 3,
  dreamlands: 3,
  beyond: 4,
  cloud_summit: 4,
  black_wood: 4,
  pale_lattice: 4,
  piping_dark: 4,
  spheres: 4,
  court_centre: 4,
};

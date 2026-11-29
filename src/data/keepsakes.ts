/**
 * Keepsakes (2026-11-29, asked: finds that are not Echoes): one-of-a-kind things that lie at a secret of the land (data/pois.ts `keep`),
 * one in each of eleven realms, each a lasting change to how the investigator goes about, with no price and no slot: a third relic
 * worn, more rounds and flasks carried, a wider lantern, a map that marks secrets from further off, a cheaper run, a quieter step,
 * Echoes kept through a fall, cheaper wares. Their names and lines are the interface's (data/lang/keepsakes: `keep.<id>`, `.note`,
 * `.gift`). Numbers add (slots, rounds, oil) or multiply (1: none); `kept` is a share. Data only.
 */

export interface Keepsake {
  slots?: number; // relics worn at once, more
  rounds?: number; // spare rounds carried, more
  oil?: number; // flasks of lamp oil carried, more
  lantern?: number; // the lantern's reach
  survey?: number; // how far off charted ground shows a secret's "?" on the map
  sprint?: number; // what a run costs in stamina
  noise?: number; // how far a footstep carries
  kept?: number; // the share of the Echoes carried that stays through a fall
  prices?: number; // what the merchants ask
}

export const KEEPSAKES = {
  sextonBelt: { rounds: 6 },
  oldGold: { prices: 0.8 },
  flaskCase: { oil: 2 },
  starryLens: { lantern: 1.2 },
  fieldGlass: { survey: 2 },
  campBoots: { sprint: 2 / 3 },
  crawlWraps: { noise: 2 / 3 },
  tsathTally: { kept: 0.5 },
  alertPouch: { rounds: 6 },
  cylinderSling: { oil: 2 },
  silverChain: { slots: 1 },
} satisfies Record<string, Keepsake>;
export type KeepsakeId = keyof typeof KEEPSAKES;
export const KEEPSAKE_IDS = Object.keys(KEEPSAKES) as KeepsakeId[];
export const isKeepsake = (id: string): id is KeepsakeId => (KEEPSAKE_IDS as readonly string[]).includes(id);

/** The key a keepsake found is kept under among what was told (`ow.told`), so the save holds it. */
export const keepKey = (id: string): string => `keep:${id}`;
/** A keepsake's pickup among the things taken (`ow.read`), by the place it lies at. */
export const keepName = (poi: string): string => `Keepsake: ${poi}`;

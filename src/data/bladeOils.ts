/**
 * The weapon oils (2026-12-29, docs/AFFLICTIONS.md §4): five, one for each affliction, rubbed along a blade with a cloth. For a minute after,
 * every blow of that weapon that lands loads what the oil brings on (data/afflictions.ts), by the time the blow takes: a razor's four cuts and
 * an axe's two load alike in the same breath. Leeches, wolfsbane and phosphorus in oil stood in any apothecary's cabinet of the day; the brine
 * is out of Dr. Muñoz's cooling engine (Cool Air), and the last is pressed from the haunted tree whose sap the zoogs ferment (The
 * Dream-Quest of Unknown Kadath). Where they are found is data/foeLoot.ts's to say, and who sells them data/wares.ts's. Data only.
 */

import type { AfflictionId } from './afflictions';

export const BLADE_OIL_IDS = ['leech', 'aconite', 'phosphorus', 'rime', 'moontree'] as const;
export type BladeOilId = (typeof BLADE_OIL_IDS)[number];
export const isBladeOil = (id: unknown): id is BladeOilId => (BLADE_OIL_IDS as readonly unknown[]).includes(id);

/** What each brings on. */
export const BLADE_OILS: Readonly<Record<BladeOilId, AfflictionId>> = {
  leech: 'bleed',
  aconite: 'poison',
  phosphorus: 'burn',
  rime: 'frost',
  moontree: 'delirium',
};

export const COATING = {
  frames: 3600, // a minute on the blade
  dry: 600, // of which the last ten seconds are seen to be running out
  load: 0.9, // by the frame a blow takes before the next may follow: the cane's light blow leaves about 20, its heavy one twice that
  keen: 1.5, // a critical strike carries it deeper
} as const;

/** The most of each carried. */
export const BLADE_OIL_CARRY = 5;

/**
 * Points of interest (round 61: "address map sparsity by introducing points of interest marked with a grayed-out ? until discovered,
 * with scripted or dynamic events drawn from Lovecraft's narratives, chests of Echoes, anomalous phenomena, and dense areas of foes
 * and loot"). Each stands at a feature the region plan already placed (the nth of its kind: a graveyard, a ring of stones, a ruin,
 * an outcrop, a grove) or at a spot found on the land (a shore, a cliff, a clearing for a maze), is shown on the map as a "?" once
 * the ground near it is charted, and is found by coming to it: its name is read out, its line spoken, its chest set down (Echoes for
 * whoever takes them), its foes already at their posts (world/poiPlan.ts), its phenomenon drawn (render/poiFx.ts). Pure data: no Three.js.
 */

import type { FeatureKind } from '../world/features';
import type { KeepsakeId } from './keepsakes';
import type { LanternOilId } from './lanternOils';
import type { MonumentSpec } from './monuments';
import { MONUMENTS } from './monuments';
import { POIS_BEYOND } from './poisBeyond';
import { POIS_DREAM } from './poisDream';
import { POIS_OUTER } from './poisOuter';
import { POIS_WAKING } from './poisWaking';
import type { PropKind } from './regions';

export type PoiKind = 'tale' | 'hoard' | 'rite' | 'anomaly' | 'den';
export const POI_KINDS: readonly PoiKind[] = ['tale', 'hoard', 'rite', 'anomaly', 'den'];

/** How a place's phenomenon is drawn (render/poiFx.ts): its form, in one of the anomaly hues (nothing else is saturated). */
export interface PoiFx {
  form: 'column' | 'ring' | 'motes' | 'sheet';
  hue: 'magenta' | 'purple' | 'green' | 'bone';
}

/** Where a place stands: at a feature of the region plan, or on the land near a point (metres from the region's south-west corner, as sites are). */
export type PoiAt =
  | { civic: string } // a town's named building (data/townPlans*.ts; 2026-11-28)
  | { feature: FeatureKind; nth: number }
  | { near: readonly [u: number, v: number]; as: 'shore' | 'cliff' | 'clearing' }
  | { site: readonly [u: number, v: number, face: number] }; // ground of its own, levelled, where its monument is raised: where its middle is, and the way its front looks (degrees: 0 north, 90 east)

export interface PoiDef {
  id: string;
  region: string;
  at: PoiAt;
  name: string;
  kind: PoiKind; // the mark it is given on the map once found, and how it is sorted in the tests
  story: string; // the tale of Lovecraft's it recalls
  line: string; // said on finding it
  again?: string; // said when one comes back into it (the places that speak twice)
  foes?: { ids: readonly string[]; n: number }; // the guard that stands about it, drawn from these
  hoard?: number; // Echoes in the chest set down near its heart
  shard?: true; // and a shard of the Shining Trapezohedron with them, its light magenta: a weapon's level past its fifth (2026-11-29; systems/arms.ts)
  keep?: KeepsakeId; // the keepsake that lies at its heart, one of a kind (data/keepsakes.ts; 2026-11-29)
  flasks?: number; // flasks of lamp oil lying about its heart, for whoever does not buy them (round 106: data/wares.ts; taken whole, or left where they lie)
  vessel?: LanternOilId; // an oil for the lantern that lies here in what it comes in, once: each has one place where its tale would have it, whoever is out of luck with the slain (2026-12-28; data/lanternOils.ts)
  fx?: PoiFx;
  aura?: number; // sanity a second while within it: below nothing drains, above mends
  insight?: number; // insight for finding it (default POI.insight for an anomaly or a tale, none for the rest)
  dress?: readonly (readonly [PropKind, number])[]; // what is set about it besides: a kind and how many
  maze?: boolean; // walls of stone laid out about its middle (a clearing for it is found)
  monument?: MonumentSpec; // the great work raised on its site (data/monuments.ts; world/monumentPlan.ts): walked into, its guard and its chest within
}

export const POIS: readonly PoiDef[] = [...POIS_WAKING, ...POIS_BEYOND, ...POIS_DREAM, ...POIS_OUTER, ...MONUMENTS];
export const poisOf = (region: string): readonly PoiDef[] => POIS.filter((p) => p.region === region);
export const poiDef = (id: string): PoiDef | undefined => POIS.find((p) => p.id === id);

/** The kind of the mark kept in the save among what was told: `poi:<id>`. */
export const poiKey = (id: string): string => `poi:${id}`;
/** A chest's name among the things taken: `Hoard: <id>`. */
export const hoardName = (id: string): string => `Hoard: ${id}`;
/**
 * The shards of the Shining Trapezohedron in the chests among `read` (the things taken): what a save older than the shards is owed, as it has
 * opened chests that hold one now and a chest opened is never set down again (systems/pois.ts; 2026-11-29, Codex on PR 331).
 */
export const shardsOpened = (read: Iterable<string>): number => {
  const taken = new Set(read);
  return POIS.filter((p) => p.shard && taken.has(hoardName(p.id))).length;
};
/** The pickup of a place's flasks of lamp oil, among the things taken (round 106). */
export const flaskName = (id: string): string => `Flask: ${id}`;
/** An oil for the lantern lying at a place, among the things taken. */
export const vesselName = (id: string): string => `Vessel: ${id}`;

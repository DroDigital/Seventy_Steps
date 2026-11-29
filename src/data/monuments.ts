/**
 * The monuments (asked: "each region should include a minimum of several themed and accessible buildings, monuments, structures,
 * containing enemies and/or loot, visually striking and impressive"): great works of each realm's own making, three or four to a realm,
 * each a point of interest (data/pois.ts) with ground of its own: a site levelled for it, a blueprint raised on it (world/monuments/*.ts
 * through world/monumentKit.ts), its guard at their posts within it and its chest at its heart. A row says where it stands and which
 * way its front looks, which blueprint it is, and how that is dressed here: the stone's tint, the hue of its light, its variant.
 * Found, named and kept as every secret is. The lines are the game's own. Pure data.
 */

import type { Glow } from './arenaSets';
import { MONUMENTS_DEEP } from './monumentsDeep';
import { MONUMENTS_DREAM } from './monumentsDream';
import { MONUMENTS_WAKING } from './monumentsWaking';
import type { PoiDef } from './pois';
import type { Vec3 } from './tuning';

/** The blueprints (world/monuments/index.ts holds one for each). */
export const MONUMENT_FORMS = [
  // the waking world
  'observatory', 'rotunda', 'campanile', 'theatre', 'gallows_hill', 'mausoleum', 'abbey', 'covered_bridge', 'great_barn', 'mill', 'lighthouse', 'shipwreck',
  'depot', 'windmill', 'arcade', 'minehead', 'barrow', 'furnace',
  // the realms beyond
  'star_tower', 'bridge_towers', 'elder_spires', 'great_dome', 'ziggurat', 'pylon_avenue', 'temple', 'arena', 'sealed_gate', 'copper_temple', 'hypostyle',
  'twisted_spire', 'great_bridge', 'terraced_tower', 'alien_works', 'great_clock', 'titan_arch', 'needle_towers',
  // the dream and the Outer Dark
  'twin_beacons', 'domed_palace', 'polygon_temple', 'guardian_stair', 'sky_stair', 'hermitage', 'bell_frame', 'rib_vault', 'mother_tree', 'effigy',
  'crystal_nave', 'gnomon', 'lattice', 'sound_mirror', 'great_horn', 'great_harp', 'great_key', 'three_ages', 'mirror_ring', 'vortex_pit', 'dark_chambers', 'spiral_court',
] as const;
export type MonumentForm = (typeof MONUMENT_FORMS)[number];

export interface MonumentSpec {
  form: MonumentForm;
  tint?: Vec3; // the colour its stone leans toward (else the realm's)
  glow?: Glow; // the hue of what glows in it
  v?: number; // the blueprint's variant, where it has more than one (a lighthouse whole or broken)
}

/** A monument: a point of interest on a site of its own, with its blueprint. */
export type MonumentDef = PoiDef & { at: { site: readonly [u: number, v: number, face: number] }; monument: MonumentSpec };

export const MONUMENTS: readonly MonumentDef[] = [...MONUMENTS_WAKING, ...MONUMENTS_DEEP, ...MONUMENTS_DREAM];

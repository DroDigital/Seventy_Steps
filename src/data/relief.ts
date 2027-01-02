/**
 * Each realm's relief (2026-11-29, asked: "the global terrain appears excessively flat across nearly all regions"). A realm's
 * biome (data/regions.ts) gives the small swell of its ground, a metre or a few either way; this lifts it into the land the tales
 * walk through: broad rolling hills, ridges that run on and the dales between them, eased flat inside every town (a street is
 * not laid up a cliff). Only ever a lift from the biome's ground, so no coast drowns. Data only: world/relief.ts shapes it.
 */

export interface Relief {
  hills: number; // metres the highest of its rolling hills rise above its lowest ground
  scale: number; // metres between one hill and the next, roughly
  ridge: number; // 0..1: the share of its relief that runs in sharp ridges rather than domes
  lowland: number; // 0..1: the share of its ground left as lowland, flat between the hills
}

const r = (hills: number, scale: number, ridge = 0, lowland = 0.3): Relief => ({ hills, scale, ridge, lowland });

/** Every realm's relief; a realm not named keeps its biome's ground alone. */
export const RELIEF: Readonly<Record<string, Relief>> = {
  hub: r(7, 210, 0, 0.45), // the college's low hills over the Miskatonic
  arkham: r(12, 220, 0.15, 0.35), // the hills west of Arkham, and the heath's blasted hollow
  dunwich: r(34, 170, 0.1, 0.2), // the Round Hills: domed, steep, crowding the valley
  innsmouth: r(6, 230, 0, 0.55), // salt marsh and dunes, a low ridge behind the town
  providence: r(13, 200, 0.2, 0.35), // Providence's seven hills, Kingsport's cliffs
  vermont: r(30, 190, 0.35, 0.2), // the wooded hills of the Whisperer: high and close
  mountains: r(46, 210, 0.8, 0.1), // the foothills of the Mountains of Madness
  pnakotus: r(12, 120, 0.6, 0.3), // the desert's dunes and the stone ridges under them
  kn_yan: r(9, 150, 0.3, 0.4), // the blue-lit cavern's floor, heaved and broken
  dreamlands: r(16, 240, 0.25, 0.35), // the Dreamlands' meadows and Hatheg-Kla's foothills
  rlyeh: r(14, 140, 0.7, 0.3), // the risen land's black, wrongly angled ridges
  yuggoth: r(12, 160, 0.4, 0.3), // Yuggoth's terraced fungus hills
  beyond: r(10, 138, 0.7, 0.32), // long low ridges: what stands on them stands against the light (2027-01-02: 4 and 200, and the land lay as flat as its water)
  cloud_summit: r(28, 130, 0.72, 0.16), // the summit's broken shoulders
  black_wood: r(10, 130, 0.1, 0.3), // the wood heaves like a body
  pale_lattice: r(7.5, 150, 0.1, 0.45),
  piping_dark: r(13, 115, 0.6, 0.25), // ridges that the pipes stand along (2027-01-02: it lay all but flat)
  spheres: r(8, 104, 0, 0.34), // domes, as of globes under the ground (2027-01-02: 4 and 240)
  court_centre: r(7, 150, 0.2, 0.35), // a floor that has been danced out of true
};

/** How far into a town its streets are kept level: wholly within `inner` of its radius, the hills' full height beyond `outer`. */
export const TOWN_CALM = { inner: 0.75, outer: 1.5, kept: 0.08 } as const; // `kept`: the share of the hills a town's centre still keeps

/** Metres about each site the hills are kept level within (`inner`) and rise back to their height by (`outer`): from a dungeon's rooms, an arena's ring, an Elder Sign or a gate. */
export const SITE_CALM = {
  dungeon: { inner: 10, outer: 70 },
  arena: { inner: 45, outer: 110 },
  sign: { inner: 12, outer: 50 },
  gate: { inner: 12, outer: 50 },
  clearing: { inner: 70, outer: 130 }, // a secret's maze (world/poiPlan.ts)
  monument: { inner: 60, outer: 120 }, // a monument's ground (world/monumentSite.ts)
  shore: { inner: 20, outer: 110 }, // from a realm's edge with no realm beyond it
} as const;

/** A crag raised under a secret that stands on a cliff (world/poiPlan.ts `cliffAt`): a level top `top` metres across from its middle, falling `height` metres by `foot`. */
export const CRAG = { top: 15, foot: 23, height: 9 } as const;

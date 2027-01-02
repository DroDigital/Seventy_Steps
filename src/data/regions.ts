/**
 * The regions of spec §3D: the hub, open regions and the realms beyond, each with its legacy
 * dungeon and boss(es). A region is a rectangle of 512 m tiles on the world map with a biome (its
 * seeded heightfield, ground, props) and a spawn table. The waking world is one landmass around the
 * hub; every realm beyond is an island of its own, reached through a gate (sites.ts).
 */

import type { Vec3 } from './tuning';

/** Every prop the world stands up; biomes scatter the first six, region plans place the rest (world/features.ts). */
export const PROP_KINDS = [
  'tree', 'rock', 'pillar', 'monolith', 'grave', 'ruin', 'pine', 'cross', 'obelisk', 'house', 'wall', 'fence', 'lamp', 'log', 'firepit', 'bush', 'stump', 'altar',
  'spire', 'tower', 'cone', 'pyramid', 'block', 'globe', // the realms' landmarks (round 12; render/landmarkShapes.ts)
  'set', // a piece of an arena's set (round 61: a baked model, data/models + render/modelKit.ts, or a built one, render/setShapes.ts): never scattered or planned, only placed
  'steeple', // a church's tower (2026-11-28: the towns by the text, world/civics.ts; render/steepleShape.ts): placed by a town's plan, never scattered
] as const;
export type PropKind = (typeof PROP_KINDS)[number];

/** Ground textures a biome may use (a subset of render/textures.ts's kinds). */
export type GroundTexture = 'rot' | 'stone' | 'slab' | 'flesh' | 'water' | 'grass' | 'mud' | 'sand' | 'snow' | 'dirt' | 'gravel' | 'leaves';

export interface Biome {
  base: number; // metres: mean ground height
  amp: number; // metres of relief either way
  scale: number; // metres per noise cell
  octaves: number;
  texture: GroundTexture;
  patch?: GroundTexture; // laid over it in patches, so a field is not all one ground (round 32)
  tint: Vec3; // ground vertex colour
  sea: boolean; // dark water beyond its coast; otherwise the abyss
  props: Partial<Record<PropKind, number>>; // weights
  density: number; // props per chunk
}

export interface SpawnTable {
  density: number; // creatures per chunk of open ground
  table: Readonly<Record<string, number>>; // entity id → weight
}

export interface RegionDef {
  id: string;
  name: string;
  dungeon: string;
  bosses: readonly string[]; // entity ids
  area: readonly [tx: number, tz: number, w: number, h: number]; // tiles on the region grid (north = +z)
  biome: Biome;
  spawns: SpawnTable;
}

const biome = (base: number, amp: number, scale: number, texture: GroundTexture, tint: Vec3, sea: boolean, density: number, props: Biome['props'], patch?: GroundTexture): Biome => ({
  base,
  amp,
  scale,
  octaves: 3,
  texture,
  ...(patch && { patch }),
  tint,
  sea,
  density,
  props,
});

/** Every realm of the game, in the order that seeds their land (a region's place in this list is part of its terrain). */
const ALL: readonly RegionDef[] = [
  {
    id: 'hub', name: 'Miskatonic University', dungeon: 'University Library', bosses: [], area: [0, 0, 1, 1],
    biome: biome(3, 1.2, 40, 'grass', [0.52, 0.5, 0.5], true, 7, { tree: 3, pillar: 2, ruin: 2, grave: 1 }, 'leaves'),
    spawns: { density: 0.5, table: { exham_troglodyte: 2, rat_swarm: 3, being_from_beyond: 1, reanimated_corpse: 1 } },
  },
  {
    id: 'arkham', name: 'Arkham & the Blasted Heath', dungeon: 'The Witch House', bosses: ['colour_out_of_space', 'keziah_mason', 'brown_jenkin'], area: [-1, 0, 1, 1],
    biome: biome(4, 2.5, 50, 'grass', [0.5, 0.5, 0.46], true, 9, { tree: 4, grave: 3, ruin: 2, rock: 2 }, 'rot'),
    spawns: { density: 1.2, table: { reanimated_corpse: 3, rat_swarm: 2, moon_bog_wraith: 2, ghoul: 1 } },
  },
  {
    id: 'dunwich', name: 'Dunwich & the Round Hills', dungeon: 'Sentinel Hill', bosses: ['dunwich_horror'], area: [-1, 1, 1, 1],
    biome: biome(9, 7, 60, 'grass', [0.58, 0.5, 0.42], true, 8, { monolith: 3, tree: 3, rock: 2 }, 'dirt'),
    spawns: { density: 1.1, table: { thousand_young: 2, martense_degenerate: 3, rat_swarm: 2, mi_go: 1 } },
  },
  {
    id: 'innsmouth', name: 'Innsmouth & Devil Reef', dungeon: "Y'ha-nthlei", bosses: ['father_dagon', 'mother_hydra'], area: [1, 1, 1, 1],
    biome: biome(2.5, 1.4, 35, 'mud', [0.46, 0.52, 0.5], true, 8, { ruin: 3, rock: 2, pillar: 1 }, 'gravel'),
    spawns: { density: 1.4, table: { deep_one: 3, innsmouth_hybrid: 3, dagon_priest: 1 } },
  },
  {
    id: 'providence', name: 'Providence & Kingsport', dungeon: "Curwen's catacombs; Starry Wisdom church", bosses: ['joseph_curwen', 'haunter_of_the_dark'], area: [1, 0, 1, 1],
    biome: biome(5, 3.5, 45, 'grass', [0.5, 0.5, 0.52], true, 8, { grave: 3, ruin: 3, tree: 2, pillar: 1 }, 'leaves'),
    spawns: { density: 1.2, table: { ghoul: 3, cthulhu_cultist: 3, winged_hybrid: 2, being_from_beyond: 1 } },
  },
  {
    id: 'vermont', name: 'Vermont Hills', dungeon: 'Akeley farmhouse / Mi-Go outpost', bosses: ['whisperer'], area: [0, 1, 1, 1],
    biome: biome(12, 10, 70, 'grass', [0.46, 0.54, 0.46], true, 11, { tree: 6, rock: 3 }, 'leaves'),
    spawns: { density: 1.4, table: { mi_go: 2, martense_degenerate: 3, rat_swarm: 2, moon_bog_wraith: 1 } },
  },
  {
    id: 'mountains', name: 'Mountains of Madness', dungeon: 'Elder Thing city', bosses: ['shoggoth'], area: [-4, 4, 1, 1],
    biome: biome(15, 13, 60, 'snow', [0.52, 0.52, 0.55], true, 6, { rock: 3, monolith: 2 }), // (2026-12-23: snow from end to end, no bare gravel showing through it)
    spawns: { density: 1.9, table: { elder_thing: 2, shoggoth: 1, albino_penguin: 3, gnoph_keh: 2 } },
  },
  {
    id: 'pnakotus', name: 'Pnakotus', dungeon: 'Archives of the Great Race', bosses: ['flying_polyp'], area: [-2, 4, 1, 1],
    biome: biome(3.5, 2.5, 40, 'sand', [0.55, 0.5, 0.45], false, 7, { monolith: 3, ruin: 3, rock: 1 }, 'gravel'),
    spawns: { density: 1.7, table: { yithian: 2, flying_polyp: 1, nameless_city_reptile: 3, hybrid_mummy: 2 } },
  },
  {
    id: 'kn_yan', name: "K'n-yan & N'kai", dungeon: 'Tsath', bosses: ['yig', 'tsathoggua', 'nug', 'yeb'], area: [0, 4, 1, 1],
    biome: biome(4, 3, 30, 'slab', [0.46, 0.5, 0.62], false, 9, { pillar: 3, rock: 3, monolith: 1 }, 'gravel'),
    spawns: { density: 1.8, table: { serpent_man: 2, kn_yan_dweller: 3, ym_bhi: 2, gyaa_yothn: 1, beast_in_the_cave: 1, child_of_yig: 2, formless_spawn: 1 } },
  },
  {
    id: 'dreamlands', name: 'Dreamlands', dungeon: 'Ulthar → Leng → Vaults of Zin → Kadath', bosses: ['high_priest', 'bokrug', 'great_ones'], area: [-1, 7, 2, 2],
    biome: biome(6, 5, 55, 'grass', [0.54, 0.5, 0.58], true, 10, { tree: 4, pillar: 2, ruin: 2, rock: 1 }, 'dirt'),
    spawns: {
      density: 1.9,
      table: { ghoul: 2, ghast: 2, zoog: 3, night_gaunt: 1, moon_beast: 1, man_of_leng: 2, cat_from_saturn: 1, wamp: 1, gnorri: 1, being_of_ib: 1, gug: 1, dhole: 1, shantak: 1 },
    },
  },
  {
    id: 'rlyeh', name: "Mu & R'lyeh", dungeon: "Risen R'lyeh", bosses: ['ghatanothoa', 'cthulhu'], area: [2, 4, 1, 1],
    biome: biome(4, 3.5, 25, 'stone', [0.46, 0.52, 0.5], true, 11, { monolith: 4, pillar: 2 }, 'rot'), // (9 until 2026-11-29: the citadel's court took a tenth of the realm's ground, and what is left is laid thicker for it)
    spawns: { density: 1.9, table: { deep_one: 3, cthulhu_cultist: 2, star_spawn: 1, dagon_priest: 1, innsmouth_hybrid: 1 } },
  },
  {
    id: 'yuggoth', name: 'Yuggoth', dungeon: 'Mi-Go cities', bosses: ['rhan_tegoth', 'hastur'], area: [4, 4, 1, 1],
    biome: biome(5, 4, 40, 'flesh', [0.62, 0.53, 0.54], true, 8, { monolith: 3, pillar: 3 }, 'rot'), // (2027-01-02: [0.55, 0.46, 0.5], and the lichen in his lantern's light was a dark brick red)
    spawns: { density: 1.8, table: { mi_go: 3, venusian_man_lizard: 2, yekubian: 1, being_from_beyond: 2 } },
  },
  {
    id: 'beyond', name: 'Beyond the Gate', dungeon: 'The Ultimate Void', bosses: ['umr_at_tawil'], area: [3, 7, 1, 1],
    biome: biome(4, 1.5, 30, 'water', [0.45, 0.45, 0.5], false, 6, { monolith: 3, pillar: 2 }),
    spawns: { density: 1.8, table: { dhole: 1, yekubian: 2, being_from_beyond: 2, cat_from_saturn: 2, flying_polyp: 1 } },
  },
  // The Outer Dark (round 73): the Outer Gods are gone out of the earth and the dream into the gulfs, each into a dimension of its own, six of them in a chain of
  // gates beyond the Ultimate Void, every one stranger than the one before. They lie in a row a tile apart (so no two are joined into one realm: each is an island, as
  // the far realms are) and last of the list (so the seed of every older region's land is as it was). Their sites and gates are in sites.ts, their looks in
  // looks.ts, their skies in cosmos.ts.
  {
    id: 'cloud_summit', name: 'The Cloud Summit', dungeon: 'None: a summit above the storm', bosses: ['other_gods'], area: [5, 7, 1, 1],
    biome: biome(8, 3, 45, 'snow', [0.64, 0.63, 0.68], false, 4, { monolith: 3, rock: 2, pillar: 1 }),
    spawns: { density: 0.9, table: { night_gaunt: 3, shantak: 1, moon_beast: 1, being_from_beyond: 1 } },
  },
  {
    id: 'black_wood', name: 'The Black Wood', dungeon: 'None: a wood that is a body', bosses: ['shub_niggurath'], area: [7, 7, 1, 1],
    biome: biome(3, 4, 32, 'leaves', [0.42, 0.28, 0.24], false, 9, { tree: 4, rock: 1, grave: 1 }, 'flesh'),
    spawns: { density: 1.1, table: { thousand_young: 1, rat_swarm: 3, mi_go: 1, being_from_beyond: 1 } },
  },
  {
    id: 'pale_lattice', name: 'The Pale Lattice', dungeon: 'None: a ring of prisms in stilled time', bosses: ['ancient_ones'], area: [9, 7, 1, 1],
    biome: biome(4, 0.8, 60, 'slab', [0.74, 0.76, 0.74], false, 4, { pillar: 3, monolith: 2, rock: 1 }),
    spawns: { density: 0.9, table: { yithian: 2, being_from_beyond: 1, yekubian: 1 } },
  },
  {
    id: 'piping_dark', name: 'The Piping Dark', dungeon: 'None: a dark that is a sound', bosses: ['daemon_pipers'], area: [11, 7, 1, 1],
    biome: biome(4, 1.5, 35, 'gravel', [0.3, 0.28, 0.24], false, 6, { pillar: 4, obelisk: 2, monolith: 1 }, 'slab'),
    spawns: { density: 1, table: { flying_polyp: 2, night_gaunt: 2, dhole: 1 } },
  },
  {
    id: 'spheres', name: 'The Gate of Spheres', dungeon: 'None: the gate that is every gate', bosses: ['yog_sothoth'], area: [13, 7, 1, 1],
    biome: biome(4, 1, 40, 'water', [0.42, 0.46, 0.58], false, 5, { monolith: 2, globe: 3, pillar: 1 }),
    spawns: { density: 1, table: { dhole: 2, being_from_beyond: 2, cat_from_saturn: 1, flying_polyp: 1 } },
  },
  {
    id: 'court_centre', name: 'The Court at the Centre', dungeon: 'None: the middle of all', bosses: ['azathoth', 'nyarlathotep'], area: [15, 7, 1, 1],
    biome: biome(3, 1.2, 50, 'slab', [0.16, 0.16, 0.22], false, 3, { monolith: 3, pillar: 1 }),
    spawns: { density: 0.7, table: { being_from_beyond: 2, night_gaunt: 1, yekubian: 1 } },
  },
  // The Stairs of Slumber (round 123, asked: "the whole stairs are visible on the openworld dreamlands map which doesn't make much sense, it should
  // have its own realm"): the seventy steps and the seven hundred, between the waking world and the dream, are a realm of their own, an island two
  // tiles west of the Dreamlands that holds nothing but the stairs (sites.ts) hung in the dark: no land is walked, nothing grows, no weather comes.
  // Last of the list, so every other realm's land keeps its seed.
  {
    id: 'slumber_stairs', name: 'The Stairs of Slumber', dungeon: 'The Stairs of Slumber', bosses: [], area: [-3, 7, 1, 1],
    biome: biome(6, 0, 60, 'slab', [0.2, 0.18, 0.24], false, 0, {}),
    spawns: { density: 0, table: {} },
  },
];

// The demo's edge land (docs/DEMO_BUILD.md): the demo build keeps `hub` and `arkham` of ALL (tools/demo/rules/world.ts cuts the rest) and
// adds what lay past them as bare, unnamed ground. The seed of a realm's land is its place in this list, so the four stand where
// Dunwich, Innsmouth, Providence and Vermont stood, with their area and ground: the university's and Arkham's land is then the very
// land of the full game, and a demo save carries over. `full_game` is the one island, last, where the two gates of the university end.
const edge = (id: string, area: RegionDef['area'], b: Biome): RegionDef => ({ id, name: 'Beyond the Mist', dungeon: '', bosses: [], area, biome: b, spawns: { density: 0, table: {} } });
const EDGE: readonly RegionDef[] = [
  edge('d_edge', [-1, 1, 1, 1], biome(9, 7, 60, 'grass', [0.58, 0.5, 0.42], true, 0, {}, 'dirt')),
  edge('i_edge', [1, 1, 1, 1], biome(2.5, 1.4, 35, 'mud', [0.46, 0.52, 0.5], true, 0, {}, 'gravel')),
  edge('p_edge', [1, 0, 1, 1], biome(5, 3.5, 45, 'grass', [0.5, 0.5, 0.52], true, 0, {}, 'leaves')),
  edge('v_edge', [0, 1, 1, 1], biome(12, 10, 70, 'grass', [0.46, 0.54, 0.46], true, 0, {}, 'leaves')),
];
const FAR: RegionDef = edge('full_game', [-4, 4, 1, 1], biome(4, 1, 40, 'slab', [0.5, 0.5, 0.5], false, 0, {}));

export const REGIONS: readonly RegionDef[] = __DEMO__ ? [...ALL, ...EDGE, FAR] : ALL;

export const REGION_IDS: readonly string[] = REGIONS.map((r) => r.id);

/**
 * The realms that are one place and no land (round 123: the Stairs of Slumber, hung in the dark): their ground is never walked, so no road,
 * secret, page, box of cartridges or foe of the open ground is laid in them (world/regionPlan.ts), and the rules every other realm keeps of
 * those do not hold of them.
 */
export const LANDLESS: ReadonlySet<string> = new Set(['slumber_stairs']);

/** The six dimensions beyond the Ultimate Void (round 73), in the order their gates chain: where the Outer Gods are. */
export const OUTER_DARK: readonly string[] = ['cloud_summit', 'black_wood', 'pale_lattice', 'piping_dark', 'spheres', 'court_centre'];

export const getRegion = (id: string): RegionDef | undefined => REGIONS.find((r) => r.id === id);

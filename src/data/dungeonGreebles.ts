/**
 * What lies about the waking world's dungeons (2026-12-14, asked: the floors and walls wanted "irregularity and natural imperfections",
 * "greebling and sparse flora", "the established lore and narrative as the foundational design language"): each dungeon's own small
 * things at its walls' feet, by its tale. What has fallen from its walls (`rubble`, and `shards` of what they are faced with), what
 * has been left or blown in (`litter`), and what grows: `roots` down from the earth above, `moss` and a damp stain at the foot, `fungi`,
 * pale `weeds` in the cracks and `ferns` where a little light or air comes in. Each a share (0 none, 1 thick); none glows, none is in
 * the way (render/dungeonGreeble.ts lays them). Render only.
 */

export type Shard = 'tile' | 'brick' | 'plaster' | 'slate' | 'stone';
export type Litter = 'paper' | 'straw' | 'bones' | 'shells' | 'leaves' | 'rags';

export interface Greebles {
  rubble: number;
  shards?: Shard;
  litter?: Litter;
  roots?: number;
  moss?: number;
  fungi?: number;
  weeds?: number;
  ferns?: number;
}

export const DUNGEON_GREEBLES: Readonly<Record<string, Greebles>> = {
  library: { rubble: 0.1, litter: 'paper' }, // dust and slips torn from the catalogue; nothing grows among Armitage's books
  witch_house: { rubble: 0.35, shards: 'plaster', litter: 'straw', fungi: 0.2 }, // the garret's plaster down from its slant, the rat-holes' nesting, the rot in its corners
  sentinel_hill: { rubble: 0.8, shards: 'stone', roots: 0.7, moss: 0.6, ferns: 0.35, weeds: 0.3 }, // the hill's own earth and rock, and its roots
  yhanthlei: { rubble: 0.45, shards: 'stone', litter: 'shells', moss: 0.8 }, // the reef's halls: silt, shell and weed, no root of land
  curwen_catacombs: { rubble: 0.5, shards: 'stone', litter: 'bones', roots: 0.25, fungi: 0.25, moss: 0.2 }, // under the Pawtuxet farm, the dead and the nitre
  starry_wisdom: { rubble: 0.45, shards: 'slate', litter: 'rags', weeds: 0.25, moss: 0.25 }, // the church shut since '77, its roof's slates and its windows' leads fallen in, weeds at its doors
  akeley: { rubble: 0.25, litter: 'straw', roots: 0.35, weeds: 0.3 }, // a Vermont farmhouse, the hills' roots in its cellars
  alchemist_cellars: { rubble: 0.7, shards: 'stone', moss: 0.55, fungi: 0.35, ferns: 0.2 }, // the château's crumbling cellars, damp and green
  outsider_crypt: { rubble: 0.6, shards: 'stone', litter: 'bones', roots: 0.8, moss: 0.5, fungi: 0.2 }, // the castle under its wood: "the roots of trees" in the crypt
  hound_churchyard: { rubble: 0.5, shards: 'brick', litter: 'bones', roots: 0.75, moss: 0.5, weeds: 0.25 }, // the Dutch churchyard's vaults under its graves
  deserted_house: { rubble: 0.4, shards: 'plaster', litter: 'leaves', fungi: 0.35, weeds: 0.2 }, // the house left to the weather
  swamp_tomb: { rubble: 0.5, shards: 'stone', litter: 'leaves', roots: 0.6, moss: 1, fungi: 0.5, ferns: 0.5 }, // the tomb the swamp has nearly taken
  shunned_cellar: { rubble: 0.3, shards: 'brick', roots: 0.6, moss: 0.25 }, // the elm's roots in Benefit Street's cellar (its fungi are its own)
  red_hook_vaults: { rubble: 0.55, shards: 'brick', litter: 'rags', moss: 0.35 }, // the vaults under the waterfront, the squalor overhead come down
  whateley_farm: { rubble: 0.3, litter: 'straw', weeds: 0.4, fungi: 0.15 }, // the farmhouse gutted for what grew in it
  waite_house: { rubble: 0.3, shards: 'plaster', litter: 'shells', moss: 0.35 }, // Innsmouth's salt in a shipowner's house
  munoz_rooms: { rubble: 0.1, shards: 'plaster', litter: 'paper' }, // the brownstone kept cold: nothing grows
  old_man_house: { rubble: 0.15, litter: 'rags' }, // a sea-captain's house, kept and dusty
  rue_dauseil: { rubble: 0.2, shards: 'plaster', litter: 'paper' }, // Zann's lodging: his sheets of music, the plaster's falls
};

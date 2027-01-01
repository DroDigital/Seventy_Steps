/**
 * The legacy dungeons' kits (playtest round 12: Ulthar, the Fungoid Cities, the Elder Thing City,
 * the Witch House and Sentinel Hill were all the one stone-brick kit): what a dungeon's walls and
 * floors are made of, their tone, their trim (masonry: plinths, cornices, pilasters; timber: beams
 * and posts; none), and how many pilasters bear a flame. The walls' shapes are the kit's alone
 * (world/dungeonParts.ts); only their look changes. Data only.
 */

import { DUNGEON_SKINS } from './dungeonSkins';
import type { Vec3 } from './tuning';

/** Textures a kit may use (a subset of render/textures.ts's kinds). */
export type KitTexture = 'stone' | 'slab' | 'wood' | 'rot' | 'flesh' | 'brick' | 'rock' | 'cobble' | 'mud' | 'shingle'
  | 'clapboard' | 'grass' | 'sand' | 'snow' | 'dirt' | 'gravel' | 'leaves' // (2026-11-29: these seven only outside, on a house's facing and a barrow's turf: render/dungeonShell.ts)
  | 'plaster' | 'panel' | 'tile' | 'parquet' // indoors, a dungeon's own skin (data/dungeonSkins.ts)
  // 2026-12-23, what one place alone is built of (render/texturePlaces.ts), and two of the far realms' grounds (textureGroundFar.ts)
  | 'hewn' | 'rubble' | 'basalt' | 'octa' | 'elder' | 'frieze' | 'onyx' | 'drowned' | 'obsidian' | 'mycel' | 'paper' | 'boards' | 'marble' | 'tomette' | 'encaustic' | 'mosaic' | 'rosette' | 'keyed' | 'wrack' | 'cyclops' | 'fungus';

/** What a dungeon sounds like inside (render/audio/gameAudio.ts): open ruins keep the region's own ambience. */
export type KitSound = 'cave' | 'house' | 'drowned' | 'open';

export interface DungeonKit {
  wall: KitTexture;
  floor: KitTexture;
  tone?: Vec3; // tint of the walls and floors (absent: the region's ground)
  mix: number; // share of the tone over pale stone
  trim: 'masonry' | 'timber' | 'none';
  flames: number; // share of pilasters (or posts) that bear a sconce's flame
  // Round 13 (the dungeons had no ceilings, so the ruins and the cellars were alike, and each dripped):
  roof: 'vault' | 'beams' | 'open'; // a ceiling of the wall's stone, of boards on dark beams, or the sky (ruins)
  sound: KitSound;
  shell: 'mound' | 'building' | 'none'; // outside: earth and rock heaped over it, a building's roof, or bare ruins
  banked?: boolean; // an open room the hill is heaped about, to its walls' broken tops (2026-12-23: world/moundHill.ts; Sentinel Hill was a box of rock walls in a field)
  below?: string; // (a KitId) the kit of rooms sunk below the entrance (a house's cellar is not of boards)
  aloft?: boolean; // 2026-12-31: open overhead, and yet its light comes from above, not from the land's low moon (data/moonlight.ts): it lies under the sea
  gloom: number; // round 58: how dark its roofed rooms are kept, 0..1 (world/gloom.ts: DUNGEON_LIGHT): the lantern is what is walked by in a crypt, a cellar and a mine; a library, a church and a marble hall have their candles
}

export const KITS = {
  masonry: { wall: 'stone', floor: 'slab', mix: 0.35, trim: 'masonry', flames: 0.33, roof: 'vault', sound: 'cave', shell: 'mound', gloom: 0.88 },
  library: { wall: 'brick', floor: 'slab', tone: [0.86, 0.76, 0.66], mix: 0.35, trim: 'masonry', flames: 0.5, roof: 'beams', sound: 'house', shell: 'building', below: 'crypt', gloom: 0.52 },
  timber: { wall: 'wood', floor: 'wood', tone: [0.72, 0.64, 0.54], mix: 0.5, trim: 'timber', flames: 0.2, roof: 'beams', sound: 'house', shell: 'building', below: 'cellar', gloom: 0.76 },
  townhouse: { wall: 'brick', floor: 'wood', tone: [0.78, 0.68, 0.6], mix: 0.35, trim: 'timber', flames: 0.25, roof: 'beams', sound: 'house', shell: 'building', below: 'cellar', gloom: 0.76 },
  cellar: { wall: 'brick', floor: 'mud', tone: [0.62, 0.56, 0.5], mix: 0.5, trim: 'none', flames: 0.15, roof: 'vault', sound: 'cave', shell: 'mound', gloom: 0.9 },
  mine: { wall: 'rock', floor: 'mud', tone: [0.5, 0.52, 0.5], mix: 0.6, trim: 'timber', flames: 0.1, roof: 'vault', sound: 'cave', shell: 'mound', gloom: 0.95 },
  brick: { wall: 'brick', floor: 'cobble', tone: [0.8, 0.7, 0.64], mix: 0.35, trim: 'masonry', flames: 0.3, roof: 'vault', sound: 'cave', shell: 'mound', gloom: 0.85 },
  crypt: { wall: 'stone', floor: 'slab', tone: [0.66, 0.7, 0.66], mix: 0.45, trim: 'masonry', flames: 0.25, roof: 'vault', sound: 'cave', shell: 'mound', gloom: 0.92 },
  church: { wall: 'stone', floor: 'slab', tone: [0.6, 0.6, 0.62], mix: 0.45, trim: 'masonry', flames: 0.4, roof: 'beams', sound: 'house', shell: 'building', below: 'crypt', gloom: 0.72 },
  marble: { wall: 'marble', floor: 'marble', tone: [0.9, 0.86, 0.8], mix: 0.3, trim: 'masonry', flames: 0.5, roof: 'vault', sound: 'house', shell: 'building', gloom: 0.62 },
  hill: { wall: 'rock', floor: 'mud', tone: [0.64, 0.66, 0.6], mix: 0.5, trim: 'none', flames: 0, roof: 'open', sound: 'open', shell: 'none', banked: true, gloom: 0.5 },
  drowned: { wall: 'drowned', floor: 'wrack', tone: [0.52, 0.64, 0.6], mix: 0.65, trim: 'none', flames: 0, roof: 'vault', sound: 'drowned', shell: 'mound', gloom: 0.9 },
  sunken: { wall: 'drowned', floor: 'wrack', tone: [0.52, 0.64, 0.6], mix: 0.65, trim: 'none', flames: 0, roof: 'open', sound: 'open', shell: 'none', banked: true, aloft: true, gloom: 0.5 }, // the drowned temple, its vault fallen (round 24: Dagon and Hydra stood fifteen metres tall, and the vault's slab, six up, pushed them out through the wall; round 61: they are eleven and ten and a half)
  elder: { wall: 'elder', floor: 'rosette', tone: [0.84, 0.86, 0.88], mix: 0.5, trim: 'none', flames: 0, roof: 'open', sound: 'open', shell: 'none', gloom: 0.5 },
  basalt: { wall: 'basalt', floor: 'octa', tone: [0.42, 0.42, 0.47], mix: 0.65, trim: 'masonry', flames: 0, roof: 'vault', sound: 'cave', shell: 'mound', gloom: 0.9 },
  tsath: { wall: 'frieze', floor: 'keyed', tone: [0.55, 0.6, 0.74], mix: 0.55, trim: 'masonry', flames: 0.5, roof: 'open', sound: 'open', shell: 'none', gloom: 0.5 },
  dream: { wall: 'stone', floor: 'slab', tone: [0.92, 0.82, 0.66], mix: 0.4, trim: 'masonry', flames: 0.4, roof: 'vault', sound: 'cave', shell: 'mound', gloom: 0.62 },
  // Round 104, the Stairs of Slumber by depth: the light slumber's warm stone, the Cavern of Flame's fire-reddened rock, then the seven
  // hundred steps going grey and violet, and below the span bluer and darker still, their walls' torches fewer as the newels' fires take over.
  // Round 123 (asked: "still too overcast and not eerie and dark enough"): the light slumber's, the seven hundred's and the last reach's rooms are kept as dark as a crypt's, deeper the lower (0.5, 0.6 and 0.7 were); the cavern is a refuge, lit by its flame.
  // Round 122: the cavern is raw rock, no cornice, pilaster or iron sconce, lit by its own flame (data/roomSets.ts; KIT_LOOKS in data/dungeonLooks.ts gives each of these kits its pillars, frieze and roof).
  // Round 120 (asked: fewer torches): the head's and the cavern's walls keep fewer of them (0.7 and 0.9 were), and no wall over the void hangs one (render/wallTorches.ts).
  dreamflame: { wall: 'rock', floor: 'slab', tone: [0.98, 0.74, 0.56], mix: 0.45, trim: 'none', flames: 0, roof: 'vault', sound: 'cave', shell: 'mound', gloom: 0.4 },
  dreamdeep: { wall: 'stone', floor: 'slab', tone: [0.72, 0.66, 0.82], mix: 0.5, trim: 'masonry', flames: 0.3, roof: 'vault', sound: 'cave', shell: 'mound', gloom: 0.82 },
  dreamabyss: { wall: 'rock', floor: 'slab', tone: [0.54, 0.58, 0.76], mix: 0.6, trim: 'masonry', flames: 0.3, roof: 'vault', sound: 'cave', shell: 'mound', gloom: 0.9 },
  onyx: { wall: 'onyx', floor: 'marble', tone: [0.4, 0.4, 0.46], mix: 0.65, trim: 'masonry', flames: 0.35, roof: 'open', sound: 'open', shell: 'none', gloom: 0.5 },
  cyclopean: { wall: 'cyclops', floor: 'cyclops', tone: [0.44, 0.54, 0.5], mix: 0.7, trim: 'none', flames: 0, roof: 'open', sound: 'open', shell: 'none', gloom: 0.5 },
  fungoid: { wall: 'mycel', floor: 'fungus', tone: [0.56, 0.5, 0.56], mix: 0.6, trim: 'none', flames: 0, roof: 'open', sound: 'open', shell: 'none', gloom: 0.5 },
  void: { wall: 'obsidian', floor: 'obsidian', tone: [0.24, 0.24, 0.3], mix: 0.8, trim: 'none', flames: 0, roof: 'open', sound: 'open', shell: 'none', gloom: 0.5 },
} satisfies Record<string, DungeonKit>;

export type KitId = keyof typeof KITS;

/** Each dungeon's kit; the rest are masonry. */
export const DUNGEON_KITS: Readonly<Record<string, KitId>> = {
  library: 'library',
  witch_house: 'timber',
  sentinel_hill: 'hill',
  yhanthlei: 'drowned',
  curwen_catacombs: 'crypt',
  starry_wisdom: 'church',
  akeley: 'timber',
  elder_city: 'elder',
  archives: 'basalt',
  tsath: 'tsath',
  slumber: 'dream',
  ulthar_kadath: 'onyx',
  risen_rlyeh: 'cyclopean',
  migo_cities: 'fungoid',
  ultimate_void: 'void',
  // The lairs (lairs.ts): houses of wood, cellars of brick, tombs of stone.
  munoz_rooms: 'townhouse',
  alchemist_cellars: 'crypt',
  outsider_crypt: 'crypt',
  hound_churchyard: 'crypt',
  deserted_house: 'timber',
  swamp_tomb: 'crypt',
  shunned_cellar: 'townhouse',
  red_hook_vaults: 'brick',
  old_man_house: 'timber',
  whateley_farm: 'timber',
  waite_house: 'timber',
  sculptor_studio: 'marble',
  rue_dauseil: 'timber',
};

const skinned = new Map<string, DungeonKit>();

/** A dungeon's own kit in its own skin (2026-11-29, data/dungeonSkins.ts: its walls, floor and stone its own), one object for every room of it. */
export function kitOf(dungeon: string): DungeonKit {
  const id: KitId = DUNGEON_KITS[dungeon] ?? 'masonry';
  const skin = DUNGEON_SKINS[dungeon];
  if (!skin) return KITS[id];
  let k = skinned.get(dungeon);
  if (!k) skinned.set(dungeon, (k = { ...(KITS[id] as DungeonKit), ...skin }));
  return k;
}

/**
 * A room's kit: its own (`kit` in dungeons.ts), else its dungeon's, unless the room is sunk below
 * the entrance and the dungeon's kit says what lies below (a house's cellar).
 */
export function roomKitId(dungeon: string, room: { kit?: KitId; sunk: boolean }): KitId {
  if (room.kit) return room.kit;
  const id = DUNGEON_KITS[dungeon] ?? 'masonry';
  const below = (KITS[id] as DungeonKit).below as KitId | undefined;
  return room.sunk && below ? below : id;
}

export function roomKit(dungeon: string, room: { kit?: KitId; sunk: boolean }): DungeonKit {
  const id = roomKitId(dungeon, room);
  return id === (DUNGEON_KITS[dungeon] ?? 'masonry') ? kitOf(dungeon) : KITS[id];
}

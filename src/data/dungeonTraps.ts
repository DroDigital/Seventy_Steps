/**
 * Each dungeon's own traps (2026-11-27, asked: "all dungeons currently feature an identical large pit hazard, which becomes repetitive.
 * Implement distinct, unique traps for each dungeon", then "some dungeons can have less, some more and some none"). A dungeon has none,
 * one or two mechanisms of its own, each laid in the rooms named here and nowhere a sign stands or a horror is fought: what it does (`kind`), what it is made of (`look`, a matter of data/arenaWays.ts: its colours, its burst and
 * its sound, render/wayFx.ts and audio/wayAudio.ts), what is said the first time it is met, and the shape its pit rooms' chasms are cut in
 * (`pit`, world/pitForms.ts). No two dungeons share a kind in the same matter, nor a pit's shape (tests/dungeonTraps.test.ts).
 * world/trapPlan.ts lays them, systems/dungeonTraps.ts plays them, render/trapViews.ts draws them. Data only.
 */

import type { Look } from './arenaWays';

/**
 * What a trap is: a mechanism with its hardware in plain sight, and a warning before it strikes (2026-11-27, asked: "floor spikes and
 * wall-mounted projectiles triggered by pressure plates ... and other innovative mechanisms", "don't overdo it in quantity, and never make
 * the traps feel unfair or frustrating").
 * 'spikes': points under the floor; stepped on, it gives and rattles, and a breath later they thrust up: step off it.
 * 'darts': a pressure plate, and a mouth in the wall across from it; stepped on, it clicks, the mouth opens, and a volley crosses the room
 *   along the line through the plate: step off the line.
 * 'blades': a blade swung from the ceiling across the way, in plain sight: pass behind it.
 * 'flames': a nozzle in the wall that hisses and glows, then throws a jet of fire part way across the room, in a rhythm: wait it out.
 * 'crusher': a slab hung under the ceiling that sheds dust and drops, in a rhythm, its shadow on the floor: stand clear of its shadow.
 * 'boulder': a pressure plate; stepped on, the far wall rumbles and a stone ball rolls down the room's length: step aside, there is room.
 * 'gas': a vent in the floor that puffs a cloud now and then, which takes the breath (or the mind), never the body.
 * 'watcher': an eye under the ceiling that marks where the investigator stands, now and then, and strikes there: keep moving.
 * 'tide': a wave that rolls down the room from its far end, row after row, with a roar before it.
 * 2026-12-31 (asked: the plates "nearly invisible, thereby requiring players to exercise greater caution"): what is stepped on is a piece of the
 * floor itself (world/plateBeds.ts), and nothing marks it but a hairline, a shade, a hollow or the holes its points come through; what it looses is
 * in plain sight as it was. Each mechanism is built as its own dungeon would have built it (`form`), and no two share one.
 */
export type TrapKind = 'spikes' | 'darts' | 'blades' | 'flames' | 'crusher' | 'boulder' | 'gas' | 'watcher' | 'tide';

/** What a trap is built as, by its kind (render/traps/): each dungeon's own, out of the words said of it. */
export const TRAP_FORMS = {
  spikes: ['nails', 'coral', 'crystals', 'stakes'],
  darts: ['panel', 'loophole', 'lens', 'harpoon'],
  blades: ['clapper', 'machine', 'scythe', 'lead'],
  flames: ['outer', 'baths', 'engine', 'furnace'],
  crusher: ['press', 'fivefold', 'cyclopean', 'portcullis', 'plinth'],
  boulder: ['hillstone', 'lengstone', 'cask'],
  gas: ['fissure', 'jar', 'fungi', 'bog', 'nitre'],
  watcher: ['dreamer', 'congeries', 'mirror', 'eyes'],
  tide: ['undertow', 'snowwind', 'music'],
} as const satisfies Readonly<Record<TrapKind, readonly string[]>>;
export type TrapForm = (typeof TRAP_FORMS)[TrapKind][number];

export interface TrapDef {
  kind: TrapKind;
  form: TrapForm;
  look: Look;
  rooms: readonly string[]; // where it is laid: never a sign's room nor a horror's nor the way in
  words: string; // said the first time one of its rooms is entered
  of?: 'sanity' | 'stamina'; // gas: what it takes
}

/** A dungeon's traps (none, one or two mechanisms: the great dungeons have more, the small lairs fewer) and the shape its pits are cut in. */
export interface DungeonTraps {
  traps: readonly TrapDef[];
  pit?: PitForm; // how its pit rooms' chasms are cut (a dungeon with no pit room has none)
}

/** The shapes a pit room's chasm may be cut in (world/pitForms.ts `PIT_FORMS`). */
export type PitForm = 'square' | 'grid' | 'trenches' | 'rifts' | 'twin' | 'slot' | 'offset' | 'shaft' | 'checker' | 'lane' | 'ladder' | 'gallery';

const t = <K extends TrapKind>(kind: K, form: (typeof TRAP_FORMS)[K][number], look: Look, rooms: readonly string[], words: string, of?: TrapDef['of']): TrapDef => ({ kind, form, look, rooms, words, ...(of && { of }) });
const set = (traps: readonly TrapDef[], pit?: PitForm): DungeonTraps => ({ traps, ...(pit && { pit }) });

/**
 * Every dungeon's, by its id. Those not here keep none: the Stairs of Slumber (a dream's descent, kept by its priests), the Waite house
 * and Muñoz's rooms (a man's house is trap enough).
 */
export const DUNGEON_TRAPS: Readonly<Record<string, DungeonTraps>> = {
  // the waking world
  library: set([t('darts', 'panel', 'sign', ['stacks_w', 'catalogue'], 'The restricted stacks were guarded: mind the plates.'), t('crusher', 'press', 'sand', ['vaults'], 'The old book presses still fall.')], 'grid'),
  witch_house: set([t('spikes', 'nails', 'stain', ['lodgers', 'ratholes', 'sump'], 'Nails stand ready under the rotten boards.')], 'twin'),
  sentinel_hill: set([t('boulder', 'hillstone', 'sand', ['ledge', 'stones'], 'A stone of the hill is poised to fall.'), t('gas', 'fissure', 'void', ['hollow'], 'The hill breathes something not of earth.', 'sanity')]),
  yhanthlei: set([t('tide', 'undertow', 'brine', ['cells', 'causeway'], 'The undertow comes down the halls.'), t('spikes', 'coral', 'brine', ['sluice'], 'Coral points grow under the silt.')], 'trenches'),
  curwen_catacombs: set([t('darts', 'loophole', 'salt', ['pens', 'catacomb'], 'Curwen guarded his Saltes with plate and bolt.'), t('gas', 'jar', 'salt', ['saltes'], 'The Saltes hang in the air.', 'stamina')], 'shaft'),
  starry_wisdom: set([t('blades', 'clapper', 'star', ['choir', 'belfry'], 'The clappers swing though no bell rings.')]),
  akeley: set([t('flames', 'outer', 'bolt', ['tunnel', 'gallery'], 'The Outer Ones’ nozzles arc across the tunnels.')]),
  // the deep world
  elder_city: set([t('crusher', 'fivefold', 'frost', ['arcade', 'tunnels'], 'The fivefold slabs still fall and rise.'), t('tide', 'snowwind', 'frost', ['warren'], 'The wind off the peaks rolls through the warren.')], 'checker'),
  archives: set([t('blades', 'machine', 'sign', ['shelves', 'catalogue', 'gallery'], 'The Great Race’s machines still swing.'), t('darts', 'lens', 'glass', ['basalt'], 'The basalt gallery is set with plates.')]),
  tsath: set([t('spikes', 'crystals', 'void', ['dark_way', 'cloister'], 'The blue stones are set with points.'), t('flames', 'baths', 'void', ['baths'], 'Blue fire breathes from the baths’ mouths.')], 'rifts'),
  ulthar_kadath: set([t('boulder', 'lengstone', 'frost', ['road'], 'The men of Leng roll stones on those who climb.'), t('blades', 'scythe', 'eye', ['monastery'], 'The monastery’s scythes swing in the dark.')]),
  // the far realms
  risen_rlyeh: set([t('crusher', 'cyclopean', 'brine', ['angled_gallery', 'angle_top'], 'The cyclopean blocks drop at wrong angles.'), t('watcher', 'dreamer', 'coil', ['star_tomb'], 'The dreamer’s eye is on you.')]),
  migo_cities: set([t('gas', 'fungi', 'spore', ['hive', 'conduit'], 'The fungi exhale: hold your breath.', 'stamina'), t('flames', 'engine', 'star', ['chute'], 'The chute’s engines flare.')], 'offset'),
  ultimate_void: set([t('watcher', 'congeries', 'void', ['drift', 'lattice'], 'Something in the void marks where you stand.')]),
  // the lairs
  alchemist_cellars: set([t('flames', 'furnace', 'flame', ['dungeon', 'vault'], 'The alchemist’s furnace breathes through the walls.'), t('crusher', 'portcullis', 'flame', ['cellarway'], 'The portcullis hangs by a rotten rope.')]),
  outsider_crypt: set([t('watcher', 'mirror', 'glass', ['gallery', 'cloister'], 'Something in the glass watches where you stand.')]),
  hound_churchyard: set([t('spikes', 'stakes', 'sand', ['tombs', 'catacomb'], 'The grave-robbers spiked their way.')], 'ladder'),
  deserted_house: set([t('watcher', 'eyes', 'eye', ['stair_hall', 'landing'], 'Eyes in the dark follow every step.')]),
  swamp_tomb: set([t('gas', 'bog', 'coil', ['reeds', 'passage'], 'The miasma clogs the chest.', 'stamina')], 'lane'),
  shunned_cellar: set([t('gas', 'nitre', 'stain', ['nitre'], 'The nitre exhales a pale vapour.', 'sanity')], 'slot'),
  red_hook_vaults: set([t('darts', 'harpoon', 'brine', ['sewer', 'quay'], 'The smugglers set harpoons in the walls.')]),
  old_man_house: set([t('blades', 'lead', 'bolt', ['kitchen', 'upper'], 'The lead pendulums swing.')]),
  whateley_farm: set([t('boulder', 'cask', 'coil', ['hayloft'], 'Something unseen shoves things down the loft.')]),
  sculptor_studio: set([t('crusher', 'plinth', 'sign', ['loggia', 'landing'], 'The plinths overhead are not at rest.')]),
  rue_dauseil: set([t('tide', 'music', 'sign', ['alley', 'hallway'], 'The music comes down the street in waves.')]),
};

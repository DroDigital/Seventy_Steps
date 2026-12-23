/**
 * Each dungeon as it is seen from outside (2026-11-29, asked: the dungeons "seem incongruous and poorly integrated into the
 * environment", "many appearing identical"). Every house-kit dungeon wore one pitched roof of the same grey over each of its
 * rooms, bare plank walls without a window, so a farmhouse, a Paris lodging and Federal Hill's church all stood as one long
 * barn. Now a house is clad as the towns about it are, its rooms roofed in its own forms at heights of their own, with
 * windows in two rows (some boarded, a few lit), chimneys, a plinth, and a steeple, a cupola or a belfry where the tale has
 * one; what is not a house lies under a hill of its realm's own ground (2026-12-23: world/moundHill.ts), entered by a front of
 * its own tale (`BARROWS`). Data only: render/dungeonShell.ts, shellRoofs.ts, shellFacade.ts and hillWorks.ts draw it.
 */

import type { KitId } from './kits';
import type { Vec3 } from './tuning';

/** A roof's section across its ridge (render/shellRoofs.ts). */
export type RoofForm = 'gable' | 'steep' | 'gambrel' | 'saltbox' | 'hip' | 'mansard';

export interface HouseShell {
  roofs: readonly RoofForm[]; // the forms its rooms take, one chosen for each room by its place
  roof: Vec3; // the shingles' or slates' tint
  clad: 'clapboard' | 'brick' | 'stone' | 'boards'; // what its outer walls are faced with outside
  cladTint: Vec3;
  trim: Vec3; // window frames, corner boards, the door's hood
  storey: readonly [number, number]; // metres an attic storey may rise over a room's walls, least and most
  chimneys: number; // the share of its rooms with a chimney
  windows: number; // the share of a wall's window places that have one
  boarded: number; // ...of which this share are boarded up
  lit: number; // ...and this share have a light behind them
  shutters: number; // the share of the rest that keep their shutters
  tower?: 'steeple' | 'cupola' | 'belfry'; // over its entrance room
}

const house = (o: Partial<HouseShell> & Pick<HouseShell, 'roofs' | 'roof' | 'clad' | 'cladTint'>): HouseShell => ({
  trim: [0.5, 0.46, 0.42], storey: [0, 2.6], chimneys: 0.45, windows: 0.7, boarded: 0.2, lit: 0.06, shutters: 0.4, ...o,
});

/** The house kits' own look, wherever a dungeon says nothing of its own. */
export const KIT_HOUSES: Partial<Record<KitId, HouseShell>> = {
  timber: house({ roofs: ['gable', 'gambrel', 'saltbox'], roof: [0.5, 0.47, 0.44], clad: 'clapboard', cladTint: [0.62, 0.6, 0.56] }),
  townhouse: house({ roofs: ['gambrel', 'hip', 'gable'], roof: [0.46, 0.47, 0.5], clad: 'brick', cladTint: [0.74, 0.6, 0.52], storey: [1, 3.2] }),
  library: house({ roofs: ['hip', 'hip', 'steep'], roof: [0.42, 0.47, 0.46], clad: 'brick', cladTint: [0.78, 0.64, 0.54], trim: [0.82, 0.8, 0.74], storey: [0.8, 3], chimneys: 0.3, lit: 0.12, boarded: 0, shutters: 0, tower: 'cupola' }),
  church: house({ roofs: ['steep', 'steep', 'gable'], roof: [0.4, 0.41, 0.46], clad: 'stone', cladTint: [0.6, 0.6, 0.62], trim: [0.42, 0.4, 0.4], storey: [0, 1.5], chimneys: 0, windows: 0.55, boarded: 0.5, lit: 0.04, shutters: 0, tower: 'steeple' }),
  marble: house({ roofs: ['hip', 'gable'], roof: [0.64, 0.5, 0.42], clad: 'stone', cladTint: [0.88, 0.85, 0.8], trim: [0.86, 0.84, 0.8], storey: [0, 1.2], chimneys: 0, windows: 0.5, boarded: 0, lit: 0.1, shutters: 0 }),
};

/** Each dungeon's own, over its kit's. */
export const DUNGEON_HOUSES: Readonly<Record<string, Partial<HouseShell>>> = {
  // Keziah's house: gambrels over gambrels, its paint gone black, the attic's slant over all and one light in a high window
  witch_house: { roofs: ['gambrel', 'gambrel', 'steep'], roof: [0.38, 0.37, 0.38], cladTint: [0.42, 0.4, 0.4], storey: [1.4, 3.4], boarded: 0.45, lit: 0.08, chimneys: 0.6 },
  // a house shunned for a lifetime, its boards silvered and its windows nailed shut
  deserted_house: { roofs: ['gable', 'saltbox'], roof: [0.48, 0.46, 0.44], cladTint: [0.56, 0.55, 0.53], boarded: 0.7, lit: 0, shutters: 0.2, chimneys: 0.35 },
  // the Whateleys' farmhouse, its upper storey boarded up and gutted for what grew in it
  whateley_farm: { roofs: ['saltbox', 'gable', 'gable'], roof: [0.44, 0.4, 0.36], clad: 'boards', cladTint: [0.5, 0.44, 0.38], boarded: 0.8, lit: 0, shutters: 0, storey: [0, 1.6], chimneys: 0.3 },
  // the Waite house on Washington Street: a decayed gambrel of the old shipowners, salt-grey
  waite_house: { roofs: ['gambrel', 'hip', 'gambrel'], roof: [0.44, 0.48, 0.48], cladTint: [0.54, 0.6, 0.6], trim: [0.6, 0.64, 0.62], boarded: 0.5, lit: 0.05, shutters: 0.6, storey: [1, 3] },
  // Akeley's farmhouse: white once, its windows lit late, under the wooded hills
  akeley: { roofs: ['gable', 'gable', 'saltbox'], roof: [0.42, 0.44, 0.42], cladTint: [0.76, 0.75, 0.7], trim: [0.82, 0.8, 0.76], boarded: 0.05, lit: 0.18, shutters: 0.7, chimneys: 0.6 },
  // the Terrible Old Man's house by the sea in Kingsport, among the gnarled trees
  old_man_house: { roofs: ['gambrel', 'saltbox'], roof: [0.4, 0.42, 0.44], cladTint: [0.58, 0.6, 0.6], boarded: 0.3, lit: 0.18, shutters: 0.5, chimneys: 0.6, storey: [1, 2.6] },
  // the shunned house on Benefit Street: a farmhouse of the old colony, its cellar giving onto the street
  shunned_cellar: { roofs: ['gambrel', 'gambrel', 'gable'], cladTint: [0.56, 0.56, 0.53], clad: 'clapboard', boarded: 0.3, lit: 0, shutters: 0.6, chimneys: 0.55, storey: [0.6, 2.4] }, // (2026-12-12, lairsA: its clapboards unpainted grey, no lamp behind a pane in the house no one would live in)
  // Dr. Muñoz's rooms in a West Fourteenth Street brownstone: flat tops, high storeys
  munoz_rooms: { roofs: ['hip', 'mansard'], roof: [0.4, 0.4, 0.44], clad: 'stone', cladTint: [0.5, 0.38, 0.31], storey: [2, 3.4], chimneys: 0.6, boarded: 0, lit: 0.14, shutters: 0 }, // (2026-12-12, lairsA: "a four-storey mansion of brownstone", its stone brown)
  // the Rue d'Auseil: a Paris lodging under mansards of slate, its gable the street's highest
  rue_dauseil: { roofs: ['steep', 'steep', 'mansard'], roof: [0.38, 0.4, 0.46], clad: 'stone', cladTint: [0.7, 0.68, 0.64], trim: [0.44, 0.42, 0.42], storey: [2.4, 4.2], chimneys: 0.8, boarded: 0.15, lit: 0.1, shutters: 0.8 },
  // the Starry Wisdom church on Federal Hill: a steep dark nave, its windows boarded, its steeple over the square
  starry_wisdom: { roofs: ['steep'], roof: [0.24, 0.24, 0.27], cladTint: [0.36, 0.35, 0.37], boarded: 0.8, lit: 0 }, // "the great black church", soot-dark, its windows boarded ("The Haunter of the Dark")
  // the Miskatonic's library: brick, slate, a cupola
  library: { roofs: ['hip', 'hip', 'gable'], tower: 'cupola' },
  // a sculptor's studio in the Dreamlands: pale stone under warm tiles
  sculptor_studio: { roofs: ['hip', 'gable'], tower: 'belfry' },
};

/** The look a dungeon's house rooms of kit `kit` wear outside. */
export function houseShell(dungeon: string, kit: KitId): HouseShell | null {
  const base = KIT_HOUSES[kit];
  if (!base) return null;
  const own = DUNGEON_HOUSES[dungeon];
  return own ? { ...base, ...own } : base;
}

/**
 * How a barrow is entered, and what stands on its hill (2026-12-23, asked: "make those dungeons look way better from the outside"; the
 * hill itself is world/moundHill.ts's): the front built over its way in, the sides of the cut before it, what is left on its crest, and
 * what lies about its foot, each from its own tale. Drawn by render/hillWorks.ts, the loose things placed by world/hillOutside.ts.
 */
export interface BarrowLook {
  front: 'castle' | 'trilith' | 'mausoleum' | 'outhouse' | 'vault' | 'cyclopean' | 'reef';
  wings: 'ashlar' | 'slabs' | 'rubble';
  stuff: 'stone' | 'brick' | 'rock' | 'hewn'; // ('hewn': each block of it one stone, no wall of it laid in courses)
  courses?: 'stone' | 'rubble'; // how its walls of stone are laid (2026-12-23: as its cellars are, data/dungeonSkins.ts); dressed ashlar unless it says
  tint: Vec3; // its masonry's colour
  crown?: 'keep' | 'blacktower' | 'steeple' | 'ring' | 'chimney' | 'monoliths';
  things?: readonly (readonly [model: string, weight: number])[]; // baked models scattered on the hill and at its foot
  count?: number; // how many of them
  lamp?: boolean; // a lantern burns at the way in
}

export const BARROWS: Readonly<Record<string, BarrowLook>> = {
  // "The Alchemist": the counts' château on its hill, all but one of its towers fallen, its cellars under it
  alchemist_cellars: { front: 'castle', wings: 'ashlar', stuff: 'stone', courses: 'rubble', tint: [0.62, 0.57, 0.5], crown: 'keep', things: [['rn_wall_broken', 2], ['tp_rubble_1', 2], ['tp_rubble_2', 2]], count: 14 },
  // "The Outsider": "one black tower which reached above the trees into the unknown outer sky, but that was partly ruined"
  outsider_crypt: { front: 'trilith', wings: 'slabs', stuff: 'rock', tint: [0.36, 0.37, 0.38], crown: 'blacktower', things: [['grave_broken', 2], ['grave_round', 1], ['gy_stone_7', 2], ['tp_rubble_1', 1]], count: 12 },
  // "The Hound": the old Holland churchyard, "the ancient grave", its "antique ivied church pointing a huge spectral finger at the livid sky"
  hound_churchyard: { front: 'mausoleum', wings: 'ashlar', stuff: 'brick', tint: [0.6, 0.52, 0.47], crown: 'steeple', things: [['gy_stone_1', 3], ['gy_stone_4', 3], ['gy_stone_7', 3], ['grave_cross', 2], ['grave_wide', 1], ['grave_broken', 2]], count: 42 },
  // "The Statement of Randolph Carter": "a repellent array of antique slabs, urns, cenotaphs, and mausolean facades; all crumbling, moss-grown, and moisture-stained"
  swamp_tomb: { front: 'mausoleum', wings: 'slabs', stuff: 'stone', courses: 'rubble', tint: [0.5, 0.56, 0.47], crown: 'ring', things: [['gy_grave', 3], ['urn', 2], ['gy_stone_4', 2], ['grave_wide', 2], ['px_obelisk_s', 1], ['grave_broken', 2]], count: 30 },
  // "The Shadow over Innsmouth": what the Deep Ones raised, come up through Devil Reef
  yhanthlei: { front: 'reef', wings: 'rubble', stuff: 'rock', tint: [0.42, 0.52, 0.5], crown: 'monoliths', things: [['yh_coral_a', 2], ['yh_coral_b', 2], ['yh_coral_c', 2]], count: 26 },
  // "The Case of Charles Dexter Ward": the Pawtuxet farm's "great stone outbuilding, with only high narrow slits for windows"
  curwen_catacombs: { front: 'outhouse', wings: 'ashlar', stuff: 'stone', tint: [0.56, 0.55, 0.52], crown: 'chimney', things: [['tp_rubble_1', 1], ['tp_rubble_2', 1]], count: 6, lamp: true },
  // "The Horror at Red Hook": Suydam's vaults of old brick under Parker Place
  red_hook_vaults: { front: 'vault', wings: 'ashlar', stuff: 'brick', tint: [0.6, 0.47, 0.42], crown: 'chimney', things: [['tp_rubble_1', 1], ['tp_rubble_2', 1]], count: 8, lamp: true },
  // "The Dunwich Horror": the hill itself, its paths open to the sky between crags; the stones stand within, on its crown
  sentinel_hill: { front: 'trilith', wings: 'rubble', stuff: 'rock', tint: [0.5, 0.5, 0.45], things: [], count: 0 },
  // "The Shadow out of Time": the blocks of the Great Race's city standing out of the Australian sand
  archives: { front: 'cyclopean', wings: 'slabs', stuff: 'hewn', tint: [0.5, 0.46, 0.43], crown: 'monoliths', things: [], count: 0 },
};

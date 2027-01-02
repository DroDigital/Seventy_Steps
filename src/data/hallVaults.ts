/**
 * The roofs over the roofed boss halls (2026-12-25, asked: "review every boss arena and boss room, and make them look significantly better
 * in every way"): each was one flat slab six metres up over a floor of forty-eight, so that a church's steeple, a barn, a tomb and a
 * marble studio were one low cellar. Each now has the roof its tale gives it, sprung from the tops of its walls and carried by the pillars
 * the hall has (world/roomStyle.ts says where those stand). By boss; metres over the hall's floor. The walls, the pillars and the slab that
 * keeps the camera down are as they were (world/dungeonParts.ts): this is what is seen above them (render/vaults/). Data only.
 * 2027-01-02: and over a room that is nobody's hall, where the room asks for one by name (`vault`, data/dungeons.ts).
 */

import type { KitTexture } from './kits';
import type { Vec3 } from './tuning';

/** What a roof is made as: over the whole hall, over a nave between two rows of pillars with an aisle either side, or round, on a ring of them. */
export type VaultForm =
  | 'gable' | 'gambrel' | 'hull' | 'garret' | 'spire' | 'sail' | 'jack' // over all of it: rafters; a barn's broken slope; a ship's hull upturned; a crooked garret; a steeple; a dome on the walls themselves; brick arches between beams
  | 'groin' | 'barrel' | 'cove' // a nave: groined bays; one long barrel; a coved and coffered flat
  | 'cave' // one skin of raw rock from the floor up
  | 'dome' | 'hive' | 'stepped' | 'glass' | 'bottle'; // round: a dome on a drum; a tomb's corbelled hive; rings of cyclopean blocks; iron and panes; an oubliette's neck

/** A window high in a wall, a gable or a drum: `at` along the wall from its middle (a drum's: degrees, 0 the far side), `h` its middle's height. */
export interface HighPane {
  on: 'left' | 'right' | 'far' | 'entry' | 'drum';
  at: number;
  h: number;
  wide: number;
  tall: number;
  form: 'lancet' | 'round' | 'square' | 'louvre';
  glass: Vec3;
}

export interface HallVault {
  form: VaultForm;
  spring: number; // where it leaves the walls (of a nave or a drum: its own spring, over the pillars)
  crown: number;
  aisle?: readonly [spring: number, crown: number]; // of what lies about a nave or a drum
  ridge?: 'across'; // its ridge runs across the way in (else along it)
  web?: KitTexture; // what it is laid in (else the hall's own walls' or boards)
  tint?: Vec3; // over the hall's own tone
  every?: number; // metres between its trusses, ribs or frames
  eye?: { wide: number; glass: Vec3; rag?: true }; // it is open at its crown (`rag`: broken through)
  panes?: readonly HighPane[];
  hung?: 'roots'; // what has come down from it
}

const MOON: Vec3 = [0.6, 0.68, 0.86];
const NIGHT: Vec3 = [0.3, 0.35, 0.46];
const FROST: Vec3 = [0.5, 0.6, 0.7];
const row = (on: HighPane['on'], ats: readonly number[], p: Omit<HighPane, 'on' | 'at'>): HighPane[] => ats.map((at) => ({ on, at, ...p }));

export const HALL_VAULTS: Readonly<Record<string, HallVault>> = {
  // Muñoz's cold room: the winter-garden of a grand house gone down in the world, its iron and glass furred with ammonia frost.
  dr_munoz: { form: 'glass', spring: 8.6, crown: 14.5, aisle: [6.2, 7.6], every: 16, eye: { wide: 3, glass: FROST } },
  // The alchemist's laboratory: one long smoke-black barrel over the furnaces.
  charles_le_sorcier: { form: 'barrel', spring: 7.4, crown: 13.6, aisle: [6.2, 8.2], every: 9, eye: { wide: 1, glass: [0.6, 0.55, 0.42] }, panes: row('far', [0], { h: 10.6, wide: 2.2, tall: 2.2, form: 'round', glass: [0.5, 0.42, 0.28] }) },
  // The Outsider's castle: "infinitely old and infinitely horrible, full of dark passages and having high ceilings".
  the_outsider: { form: 'groin', spring: 9.6, crown: 17.5, aisle: [6.4, 9], panes: [...row('right', [-13.5, -4.5, 4.5, 13.5], { h: 13, wide: 1.5, tall: 4.6, form: 'lancet', glass: MOON }), ...row('left', [-13.5, -4.5, 4.5, 13.5], { h: 13, wide: 1.5, tall: 4.6, form: 'lancet', glass: NIGHT })] },
  // The Witch House: no two of its planes agree, and the north of it comes down to where her wall slants in (render/lore/wakingAWitch.ts).
  keziah_mason: { form: 'garret', spring: 6.2, crown: 14, every: 3.4, web: 'plaster' },
  // The ossuary under the old Dutch churchyard: a hive of brick, and the shaft the two of them dug down to it.
  the_hound: { form: 'hive', spring: 6.6, crown: 14, aisle: [6.1, 6.9], eye: { wide: 1.7, glass: MOON } },
  // The attic of the deserted house, open to its ridge, and the round window of its gable.
  the_unnamable: { form: 'gable', spring: 6.2, crown: 17, every: 4.5, panes: [...row('far', [0], { h: 12.2, wide: 3, tall: 3, form: 'round', glass: MOON }), ...row('entry', [0], { h: 11.6, wide: 1.8, tall: 1.8, form: 'round', glass: NIGHT })] },
  // The tomb under Big Cypress Swamp, its crown fallen in, the swamp's roots come down through it.
  voice_in_the_tomb: { form: 'dome', spring: 7, crown: 11.5, aisle: [6.1, 7.2], eye: { wide: 2.4, glass: [0.36, 0.42, 0.34], rag: true }, hung: 'roots' },
  // The Whateleys' house gutted to its ridge: a barn's broken roof, and the storm at its gable.
  wilbur_whateley: { form: 'gambrel', spring: 6.4, crown: 18, every: 4.5, panes: [...row('far', [-5, 5], { h: 12.4, wide: 1.6, tall: 2.6, form: 'square', glass: NIGHT }), ...row('entry', [0], { h: 14, wide: 2.2, tall: 2.2, form: 'round', glass: NIGHT })] },
  // Old Ephraim's study: a captain's great room, coved and coffered, its clerestory on the sea's side.
  ephraim_waite: { form: 'cove', spring: 8.8, crown: 11.8, aisle: [6.3, 6.9], every: 4.5, panes: [...row('right', [-13.5, -4.5, 4.5, 13.5], { h: 7.85, wide: 3.4, tall: 1.4, form: 'square', glass: [0.42, 0.5, 0.54] }), ...row('far', [0], { h: 9, wide: 5, tall: 2, form: 'square', glass: [0.46, 0.56, 0.6] })] },
  // One of the pits: a bottle of stone, and its mouth a long way up.
  curwen_pit_thing: { form: 'bottle', spring: 6.1, crown: 19, eye: { wide: 2.2, glass: [0.5, 0.56, 0.56] } },
  // Curwen's crypt, "vaulted": Romanesque bays on ten squat piers.
  joseph_curwen: { form: 'groin', spring: 6.8, crown: 12, aisle: [6.2, 8.6], panes: row('far', [0], { h: 9.6, wide: 1.2, tall: 2.4, form: 'lancet', glass: [0.3, 0.42, 0.6] }) },
  // The steeple of the Free-Will Church: louvred on every side, and all the dark of the spire over it.
  haunter_of_the_dark: { form: 'spire', spring: 15.5, crown: 33, every: 5, panes: (['left', 'right', 'far', 'entry'] as const).flatMap((on) => row(on, [-14, -7, 0, 7, 14], { h: 12, wide: 2.2, tall: 4.6, form: 'louvre', glass: on === 'left' ? MOON : NIGHT })) },
  // The cellar of the Shunned House, long and low, brick arches turned between great beams.
  shunned_house_entity: { form: 'jack', spring: 6.2, crown: 8.6 },
  // Red Hook: a dome of old brick on a drum of coloured lights.
  lilith: { form: 'dome', spring: 10.6, crown: 18.5, aisle: [6.3, 8.4], every: 16, eye: { wide: 2.2, glass: [0.62, 0.36, 0.2] }, panes: Array.from({ length: 16 }, (_, k): HighPane => ({ on: 'drum', at: k * 22.5 + 11.25, h: 8.7, wide: 1.5, tall: 2.6, form: 'lancet', glass: k % 2 ? [0.66, 0.3, 0.14] : [0.56, 0.42, 0.16] })) },
  // The Terrible Old Man's: the hull of his own clipper, turned keel up for a roof, and her stern windows on the harbour.
  terrible_old_man: { form: 'hull', spring: 6.1, crown: 14, every: 2.7, panes: row('far', [-7.6, -3.8, 0, 3.8, 7.6], { h: 8.8, wide: 2.6, tall: 2.8, form: 'square', glass: [0.42, 0.52, 0.56] }) },
  // Akeley's farmhouse: log rafters from wall to wall, and two windows on the hills, where they come.
  whisperer: { form: 'gable', spring: 6.2, crown: 15, ridge: 'across', every: 4, panes: [...row('right', [-6, 6], { h: 8.8, wide: 2.6, tall: 3, form: 'square', glass: [0.5, 0.58, 0.62] }), ...row('left', [0], { h: 9.4, wide: 2.2, tall: 2.6, form: 'square', glass: NIGHT })] },
  // The Great Race's archives: rings of basalt blocks, each oversailing the last, to a light no one has lit.
  flying_polyp: { form: 'stepped', spring: 9.5, crown: 25, aisle: [6.4, 9], eye: { wide: 3.2, glass: [0.56, 0.66, 0.72] } },
  // The dreamer's studio: marble, sprung from the walls themselves, and all the stars on it; the red-gold light comes in at one high round pane.
  hypnos: { form: 'sail', spring: 6.6, crown: 17.5, every: 6, eye: { wide: 1.6, glass: [0.36, 0.42, 0.6] }, panes: [{ on: 'far', at: 6, h: 9.2, wide: 2.6, tall: 2.6, form: 'round', glass: [0.95, 0.52, 0.2] }, { on: 'left', at: -6, h: 9.2, wide: 1.9, tall: 3, form: 'lancet', glass: MOON }] },
  // Zann's garret: the highest in the street, all roof.
  zann_window_thing: { form: 'gable', spring: 6.2, crown: 18.5, every: 3.4, web: 'plaster', panes: row('far', [0], { h: 11.5, wide: 3.4, tall: 5, form: 'lancet', glass: [0.44, 0.5, 0.66] }) },
  // The cavern of flame: raw rock from its floor to where the smoke is, split by clefts that the fire is seen in (render/vaults/cave.ts).
  cavern_of_flame: { form: 'cave', spring: 6, crown: 21, tint: [0.86, 0.8, 0.8] },
};

/** The raised roof a room asks for: its own, or the one of the hall of whoever is fought there. */
export const vaultNamed = (def: { readonly vault?: string; readonly boss?: readonly string[] }): HallVault | undefined => HALL_VAULTS[vaultKey(def)];
/** What its form is known by. */
export const vaultKey = (def: { readonly vault?: string; readonly boss?: readonly string[] }): string => def.vault ?? def.boss?.[0] ?? '';

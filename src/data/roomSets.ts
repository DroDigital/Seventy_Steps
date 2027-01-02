/**
 * The sets of the rooms that are no boss's (round 79, the asset brief for every dungeon: "tall scholarly reading hall; ordered catalogue,
 * abandoned stacks, bindery worktables" for the Library, "two eternal flame sources" for the Cavern of Flame): a few halls that a place
 * has a picture of, furnished with the models the brief names, by the same machinery as a boss hall's (data/hallSets.ts, world/hallSet.ts).
 * Keyed by the dungeon's id and the room's ('library/foyer'); what is read and kept clear is the hall's: its walls, doorways and the room's
 * own things, with the fight's circle drawn smaller (`ROOM_INNER`), so that a room's walls are lined and its middle left to those who cross it.
 * Hearts may stand anywhere. Data only.
 */

import { at, put, ring, scatter, wall, type ArenaSet } from './arenaSets';

const DARK: [number, number, number] = [0.34, 0.28, 0.24];
const DAMP: [number, number, number] = [0.4, 0.36, 0.34];
type Tone = { tint?: readonly [number, number, number] };

/** A row of bays or cases along some walls (angles from the way in: 0 is the wall it comes through), touching, each turned square to its wall; those that would stand across a doorway or into a pillar are not stood. */
const row = (of: string, r: number, walls: readonly number[], o: Tone & { size?: number } = {}) => put(of, wall(r, 1.35, { walls, face: 'wall' }), { hung: true, join: true, tint: o.tint, size: o.size });
/** Shelves hung on walls, at the height of a hand held up. */
const shelves = (walls: readonly number[], lift: number, o: Tone = {}) => put('bookshelf', wall(0.92, 1.9, { walls, face: 'wall' }), { hung: true, join: true, lift, tint: o.tint });
const piles = (n: number, o: Tone = {}) => put('bookpile', scatter(n, [0.4, 0.8], { face: 'free' }), { walk: true, tint: o.tint });

/** A few of a thing in each corner of a room (2026-12-12: an ordinary room's floor is its corners, its middle kept and its doorways' ways). */
const corners = (of: string, n: number, o: { size?: number | [number, number]; tint?: [number, number, number] } = {}) => [45, 135, 225, 315].map((a) => put(of, scatter(n, [0.8, 1], { arc: [a - 18, a + 18], face: 'free' }), { size: o.size, tint: o.tint }));

export const ROOM_SETS: Readonly<Record<string, ArenaSet>> = {
  // The Witch House's halls (2026-12-13, render/lore/wakingAWitch.ts): the lodgers' few oil lamps on their brackets, and Dombrowski's votive under his icon.
  'witch_house/parlour': {
    puts: [put('wa_kez_lamp', wall(0.97, 7, { face: 'wall' }), { hung: true, lift: 1.9 })],
  },
  'witch_house/landing': {
    puts: [put('wa_kez_lamp', wall(0.97, 7, { face: 'wall' }), { hung: true, lift: 1.9 })],
  },
  'witch_house/dombrowski': {
    puts: [put('wa_kez_votive', at(0.97, 180, { face: 'wall' }), { hung: true, lift: 1.0 }), put('wa_kez_lamp', at(0.97, 270, { face: 'wall' }), { hung: true, lift: 1.9 })],
  },
  // The foyer of the University Library: the first bays of the stacks along the side walls, a few piles of books on the floor.
  'library/foyer': {
    puts: [row('bookcase', 0.915, [90, 270]), piles(3)],
  },
  // The reading hall under its high windows: bays along its side walls, cases at the entry with a shelf on the wall above them, pages left on the floor; its far wall is its windows' (2026-12-22, reported: they stood in the cases there; render/lore/wakingALibrary.ts).
  'library/reading': {
    puts: [row('bookcase', 0.915, [90, 270]), row('bookcase', 0.86, [0]), shelves([0], 2.78), piles(5)],
  },
  // The periodicals room: cases along the side walls, low ones at the entry and the far wall under the racks the papers hang on, the bays gone over to dust.
  'library/periodicals': {
    puts: [row('bookcase', 0.86, [90, 270]), row('bookcase_low', 0.86, [0, 180]), piles(5)],
  },
  // The restricted room, where the Necronomicon is kept: bays all about, darker than the rest, nothing left lying.
  'library/restricted': {
    puts: [row('bookcase', 0.915, [0, 90, 270, 180], { tint: DARK })],
  },
  // The bindery of the sub-basement: worktables' cases about the walls with a shelf over each, piles of what was being mended, damp.
  'library/bindery': {
    puts: [row('bookcase_low', 0.86, [0, 90, 270], { tint: DAMP }), shelves([90, 270], 2.1, { tint: DAMP }), piles(6, { tint: DAMP })], // (2026-12-22: its far wall is the standing press's bench's, the entry's the hides')
  },
  // Where the seventy steps begin (round 122: the priests below wear the pshent, so the light slumber's head is an Egyptian temple's): a pair of sphinxes couched either side of the way, facing whoever comes in.
  'slumber/threshold': {
    puts: [put('dream_sphinx', at(0, 0, { side: 4.7, mirror: true, face: 'in' }), { heart: true, bare: true })],
  },
  // The Cavern of Flame (round 122, the tale's: "the cavern of flame" and "the bearded priests Nasht and Kaman-Thah" with their "pshent-bearing heads"):
  // a wide hall of raw rock (dungeons.ts), the flame that names it standing out of a rift at its heart within a ring of stalagmites, and the priests' seated effigies either side of the way on down to the seven hundred steps.
  // Round 123: a cavern of flame, not a black hall with one fire in it: four fissures about the flame that fire breaks out of, two flanking the
  // priests at their place (dungeons.ts `allyAt`) and two nearer the way in, so that it and they are seen from the stair. 2027-01-02: the effigies are as tall as the cavern is now.
  'slumber/cavern': {
    puts: [
      put('cleft', at(0, 0, { face: 'free' }), { heart: true }), put('priest', at(0.43, 180, { side: 6.9, mirror: true, face: 'in' }), { heart: true, bare: true }),
      put('vent', at(0.2, 180, { side: 12, mirror: true, face: 'in' }), { heart: true }), put('vent', at(0.33, 0, { side: 12, mirror: true, face: 'in' }), { heart: true }),
    ],
  },
  // 2027-01-02 (docs/SLUMBER.md): the terrace of the sleepers, three hundred steps and more below the cavern: "the dreamers of all the worlds", a king's bier, a lady's and a clerk's, and one that is empty. Against its two sides: the fight has the middle.
  'slumber/landing_1': {
    puts: [
      put('bier', at(0.228, 0, { side: 5.25, mirror: true, face: 'in' }), { heart: true, bare: true, join: true }), put('bier', at(0.228, 180, { side: 5.25, face: 'in' }), { heart: true, bare: true, join: true }),
      put('bier_empty', at(0.228, 180, { side: -5.25, face: 'in' }), { heart: true, bare: true, join: true }),
    ],
  },
  // The gate of deeper slumber: two braziers on one side of its aisle, the last light of the stair (round 104: the hall moved; its colonnade and its gate leave room for them only there).
  'slumber/deeper': {
    puts: [put('ss_brazier', at(0.3, 120, { face: 'in' }), { lit: 'torch', size: 1.3, heart: true }), put('ss_brazier', at(0.7, 45, { face: 'in' }), { lit: 'torch', size: 1.3, heart: true })],
  },
  // 2026-12-12, the halls of six lairs, each by its tale (render/lore/rooms*.ts dresses their walls and air; their small halls, all doorways
  // and corners, hold little).
  // The crypt under Red Hook's dance-hall church ("The Horror at Red Hook"), where the kidnapped were kept: coffins, and the urns.
  'red_hook_vaults/crypt': {
    puts: [put('coffin', at(0.214, 180, { face: 'in', side: -5 })), put('urn', at(0.743, 180, { face: 'in' }), { size: 1.1, tint: DAMP })],
  },
  // The Terrible Old Man's yard ("The Terrible Old Man"): a gnarled tree, and the large stones oddly grouped and painted like the idols of some obscure Eastern temple.
  'old_man_house/well_yard': {
    puts: [
      put('lb_gnarled_tree', at(0.786, 180, { face: 'in' }), { heart: true, join: true, size: 0.9 }),
      put('lb_idol_stone', at(0.629, 180, { face: 'in', side: 2.3 }), { heart: true, join: true }), put('lb_idol_stone', at(0.686, 180, { face: 'in', side: -2.1 }), { heart: true, join: true, size: 0.85 }), put('lb_idol_stone', at(0.557, 180, { face: 'in', side: 1.2 }), { heart: true, join: true, size: 0.7 }),
    ],
  },
  // His front hall: bottles about the floor.
  'old_man_house/front_hall': {
    puts: [put('ph_bottle', scatter(6, [0.6, 0.84], { face: 'free' }), { size: [1.4, 1.9] })],
  },
  // The Whateley barn ("The Dunwich Horror"): the bones of the cattle that went.
  'whateley_farm/barn': {
    puts: [put('bn_ribcage', at(0.214, 180, { face: 'in', side: -5 }), { size: 1.5 }), put('bn_ribcage', at(0.743, 180, { face: 'in' }), { size: 1.3 })],
  },
  // Asenath's laboratory behind the library ("The Thing on the Doorstep"): bottles, a shelf.
  'waite_house/laboratory': {
    puts: [put('ph_bottle', scatter(7, [0.6, 0.86], { face: 'free' }), { size: [1.3, 1.8] }), put('fh_shelf', at(0.88, 180, { face: 'wall' }), { hung: true })],
  },
  // The cellar where Edward hid what he had done: the boxes heaped over the earth he dug.
  'waite_house/cellar': {
    puts: [put('lb_buried_boxes', at(0.214, 180, { face: 'in', side: -5 }), { heart: true }), put('crate', at(0.743, 180, { face: 'in' }), { size: 1.1 })],
  },
  // The tower's terrace under the stars ("Hypnos"): urns and a column or two of the Greek mind.
  'sculptor_studio/terrace': {
    puts: [put('urn', scatter(4, [0.66, 0.86], { face: 'free' }), { size: 1.2, tint: [0.84, 0.84, 0.86] }), put('column', scatter(2, [0.78, 0.86], { arc: [100, 260] }), { size: 0.7 })],
  },
  // The Starry Wisdom church ("The Haunter of the Dark", 2026-12-12): the nave's last columns and its pews gone to rot, all four of its walls doors.
  'starry_wisdom/nave': {
    puts: [put('ca_column_small', ring(0.85, 4, { face: 'in' }), { size: 1.6, tint: [0.36, 0.36, 0.4] })],
  },
  // The chapel: "the hour-glass pulpit" under its sounding-board against its one wall without a door, pews against the others, guttered candles.
  'starry_wisdom/chapel': {
    puts: [put('sw_pulpit', at(0.86, 90, { face: 'wall' }), { hung: true, heart: true }), put('sw_pulpit', at(0.86, 270, { face: 'wall' }), { hung: true, heart: true }), put('candles', scatter(4, [0.55, 0.95], { face: 'free' }), { walk: true }), put('bench', wall(0.9, 2.4, { walls: [0, 180], face: 'wall' }), { hung: true, size: 1.1, tint: [0.3, 0.26, 0.22] })],
  },
  // The organ loft: the organ against its far wall, the vestry's desk with the record book in cryptogram, the loft's rail along its sides (round 79's).
  'starry_wisdom/loft': {
    puts: [put('sw_organ', at(0.86, 180, { face: 'wall' }), { hung: true, heart: true }), put('sw_desk', at(0.8, 90, { face: 'wall' }), { hung: true }), put('sw_desk', at(0.8, 270, { face: 'wall' }), { hung: true }), put('ca_railing', wall(0.95, 2.6, { walls: [90, 270], face: 'wall' }), { hung: true, join: true, tint: [0.3, 0.26, 0.22] })],
  },
  // The undercroft: the sect's dead in their coffins along its walls (clear of its buttresses), their candles burnt down.
  'starry_wisdom/undercroft': {
    puts: [put('coffin', wall(0.9, 2.5, { walls: [270], face: 'wall' }), { hung: true, size: 0.9 }), put('coffin', at(0.9, 180, { face: 'wall' }), { hung: true, size: 0.9 }), put('candles', scatter(5, [0.55, 0.95], { face: 'free' }), { walk: true }), put('bones_laid', scatter(2, [0.7, 0.98], { face: 'free' }), {})],
  },
  // Akeley's farmhouse ("The Whisperer in Darkness", 2026-12-12): the parlour's hearth and shelves, a trunk; the kitchen's range and
  // table; the barn's cart and barrels; the root cellar's barrels and crates; under them the Outer Ones' racks of brain-cylinders and
  // their machines.
  'akeley/parlour': {
    puts: [put('fh_hearth', at(0.9, 90, { face: 'wall' }), { hung: true, heart: true, size: 1.3 }), put('fh_hearth', at(0.9, 270, { face: 'wall' }), { hung: true, heart: true, size: 1.3 }), put('fh_shelf', wall(0.92, 3.2, { walls: [90, 270], face: 'wall' }), { hung: true, join: true, size: 1.2 })],
  },
  'akeley/kitchen': {
    puts: [put('fh_stove', at(0.9, 90, { face: 'wall' }), { hung: true, heart: true, size: 1.1 }), put('fh_stove', at(0.9, 270, { face: 'wall' }), { hung: true, heart: true, size: 1.1 }), put('fh_shelf', wall(0.92, 2.6, { walls: [0, 180], face: 'wall' }), { hung: true, join: true, size: 1.2 }), ...corners('fh_crate', 2, { size: 1.2 })],
  },
  'akeley/barn': {
    puts: [put('rn_cart', at(0.85, 90, { face: 'wall' }), { hung: true, size: 0.8 }), put('rn_cart', at(0.85, 270, { face: 'wall' }), { hung: true, size: 0.8 }), ...corners('rn_barrel', 2, { size: 1.1 }), ...corners('fh_crate', 2, { size: 1.4 })],
  },
  'akeley/root_cellar': {
    puts: [...corners('rn_barrel', 2, { size: 1.1, tint: DAMP }), ...corners('fh_crate', 2, { size: 1.3, tint: DAMP })],
  },
  'akeley/cylinders': {
    puts: [put('ak_machine', at(0.88, 180, { face: 'wall' }), { hung: true, heart: true }), put('ak_shelf', wall(0.95, 3.4, { walls: [90, 180, 270], face: 'wall' }), { hung: true, join: true })],
  },
  'akeley/vault': {
    puts: [put('ak_shelf', wall(0.95, 3.4, { walls: [90, 270], face: 'wall' }), { hung: true, join: true }), ...corners('ak_machine', 1)],
  },
  // The Elder Things' city ("At the Mountains of Madness", 2026-12-12): their five-pointed tables in the plaza and the observatory, slabs
  // of the bas-reliefs fallen in the murals' room, the dead the shoggoth left in the sketches' room.
  'elder_city/plaza': {
    puts: [...corners('ec_table', 1), put('ec_slab', wall(0.95, 3.4, { walls: [90, 270], face: 'wall' }), { hung: true, join: true })],
  },
  'elder_city/observatory': {
    puts: [put('ec_slab', wall(0.95, 3.2, { walls: [90, 180, 270], face: 'wall' }), { hung: true, join: true }), ...corners('ec_table', 1)],
  },
  'elder_city/murals': {
    puts: [put('ec_slab', wall(0.95, 3.2, { walls: [90, 180, 270], face: 'wall' }), { hung: true, join: true }), ...corners('ec_table', 1)],
  },
  'elder_city/sketches': {
    puts: [put('ec_slab', wall(0.95, 3.2, { walls: [90, 270], face: 'wall' }), { hung: true, join: true }), ...corners('ec_body', 1), ...corners('ec_table', 1)],
  },
  // The Great Race's archives ("The Shadow Out of Time", 2026-12-12): stacks of the cases, a reading-pedestal, a fallen block.
  'archives/machines': {
    puts: [put('ar_case', wall(0.95, 2.4, { walls: [90, 180, 270], face: 'wall' }), { hung: true, join: true }), ...corners('ar_case', 1), ...corners('ar_block', 1)],
  },
  'archives/earth_race': {
    puts: [put('ar_case', wall(0.95, 4.8, { walls: [90, 270], face: 'wall' }), { hung: true, join: true }), ...corners('ar_case', 1), ...corners('ar_lectern', 1)],
  },
  // Curwen's study under the bungalow ("The Case of Charles Dexter Ward", 2026-12-22): its walls are its books (render/lore/wakingACurwen.ts), so
  // what is his stands on the floor: the desk with the cipher open on it, his chair, the table of his salts, a chest, papers.
  'curwen_catacombs/study': {
    puts: [put('sw_desk', at(0.4, 180, { face: 'in' }), { heart: true }), put('sw_chair', at(0.62, 180, { face: 'in' })), put('lb_bottle_table', at(0.68, 100, { face: 'in' })), put('chest', at(0.72, 232, { face: 'in' })), put('candles', at(0.6, 140)), piles(5)],
  },
  // The barrow of Sentinel Hill ("The Dunwich Horror": bones have been dug out of its rings): the dead lie along its slabs.
  'sentinel_hill/barrow': {
    puts: corners('bones_laid', 1),
  },
  // 2026-12-12 (lairsA): St John's museum under the old house ("The Hound"): the winged daemon spewing its light, mummies in their cases (render/lore/lairsAHound.ts).
  'hound_churchyard/charnel': {
    puts: [put('hnd_daemon', at(0.66, 180, { face: 'in' }), { heart: true }), put('hnd_case', at(0.9, 90, { mirror: true, face: 'in' }), { hung: true })],
  },
  // 2026-12-12 (lairsA): the coal room under Munoz's flat ("Cool Air"): the house's furnace that fed his machine (render/lore/lairsAMunoz.ts).
  'munoz_rooms/coal_room': {
    puts: [put('mun_boiler', at(0.7, 180, { face: 'in' }), { heart: true }), put('mun_coal', at(0.75, 125, { face: 'free' })), put('mun_coal', at(0.75, 235, { face: 'free' }))],
  },
};

/**
 * The sets of the rooms that are no boss's (round 79, the asset brief for every dungeon: "tall scholarly reading hall; ordered catalogue,
 * abandoned stacks, bindery worktables" for the Library, "two eternal flame sources" for the Cavern of Flame): a few halls that a place
 * has a picture of, furnished with the models the brief names, by the same machinery as a boss hall's (data/hallSets.ts, world/hallSet.ts).
 * Keyed by the dungeon's id and the room's ('library/foyer'); what is read and kept clear is the hall's: its walls, doorways and the room's
 * own things, with the fight's circle drawn smaller (`ROOM_INNER`), so that a room's walls are lined and its middle left to those who cross it.
 * Hearts may stand anywhere. Data only.
 */

import { at, put, scatter, wall, type ArenaSet } from './arenaSets';

const DARK: [number, number, number] = [0.34, 0.28, 0.24];
const DAMP: [number, number, number] = [0.4, 0.36, 0.34];
type Tone = { tint?: readonly [number, number, number] };

/** A row of bays or cases along some walls (angles from the way in: 0 is the wall it comes through), touching, each turned square to its wall; those that would stand across a doorway or into a pillar are not stood. */
const row = (of: string, r: number, walls: readonly number[], o: Tone & { size?: number } = {}) => put(of, wall(r, 1.35, { walls, face: 'wall' }), { hung: true, join: true, tint: o.tint, size: o.size });
/** Shelves hung on walls, at the height of a hand held up. */
const shelves = (walls: readonly number[], lift: number, o: Tone = {}) => put('bookshelf', wall(0.92, 1.9, { walls, face: 'wall' }), { hung: true, join: true, lift, tint: o.tint });
const piles = (n: number, o: Tone = {}) => put('bookpile', scatter(n, [0.4, 0.8], { face: 'free' }), { walk: true, tint: o.tint });

export const ROOM_SETS: Readonly<Record<string, ArenaSet>> = {
  // The foyer of the University Library: the first bays of the stacks along the side walls, a few piles of books on the floor.
  'library/foyer': {
    puts: [row('bookcase', 0.915, [90, 270]), piles(3)],
  },
  // The reading hall under its high windows: bays along three walls, cases at the fourth, pages left on the floor, a shelf on the wall above them.
  'library/reading': {
    puts: [row('bookcase', 0.915, [90, 270, 180]), row('bookcase', 0.86, [0]), shelves([0], 2.6), piles(5)],
  },
  // The periodicals room: cases along the walls, low ones at the entry, the bays gone over to dust.
  'library/periodicals': {
    puts: [row('bookcase', 0.86, [90, 270, 180]), row('bookcase_low', 0.86, [0]), piles(5)],
  },
  // The restricted room, where the Necronomicon is kept: bays all about, darker than the rest, nothing left lying.
  'library/restricted': {
    puts: [row('bookcase', 0.915, [0, 90, 270, 180], { tint: DARK })],
  },
  // The bindery of the sub-basement: worktables' cases about the walls with a shelf over each, piles of what was being mended, damp.
  'library/bindery': {
    puts: [row('bookcase_low', 0.86, [0, 90, 270, 180], { tint: DAMP }), shelves([0, 90, 270, 180], 2.1, { tint: DAMP }), piles(6, { tint: DAMP })],
  },
  // Where the seventy steps begin (round 122: the priests below wear the pshent, so the light slumber's head is an Egyptian temple's): a pair of sphinxes couched either side of the way, facing whoever comes in.
  'slumber/threshold': {
    puts: [put('sphinx', at(0, 0, { side: 5, mirror: true, face: 'in' }), { size: 0.45, heart: true })],
  },
  // The Cavern of Flame (round 122, the tale's: "the cavern of flame" and "the bearded priests Nasht and Kaman-Thah" with their "pshent-bearing heads"):
  // a wide hall of raw rock (dungeons.ts), the flame that names it standing out of a rift at its heart within a ring of stalagmites, and the priests' seated effigies either side of the way on down to the seven hundred steps.
  // Round 123: a cavern of flame, not a black hall with one fire in it: four fissures about the flame that fire breaks out of, two flanking the
  // priests at their place (dungeons.ts `allyAt`) and two nearer the way in, so that it and they are seen from the stair.
  'slumber/cavern': {
    puts: [
      put('cleft', at(0, 0, { face: 'free' }), { heart: true }), put('priest', at(0.5, 180, { side: 6, mirror: true, face: 'in' }), { heart: true }),
      put('vent', at(0.33, 180, { side: 12, mirror: true, face: 'in' }), { heart: true }), put('vent', at(0.33, 0, { side: 12, mirror: true, face: 'in' }), { heart: true }),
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
};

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
  // 2026-12-12 (lairsA): St John's museum under the old house ("The Hound"): the winged daemon spewing its light, mummies in their cases (render/lore/lairsAHound.ts).
  'hound_churchyard/charnel': {
    puts: [put('hnd_daemon', at(0.66, 180, { face: 'in' }), { heart: true }), put('hnd_case', at(0.9, 90, { mirror: true, face: 'in' }), { hung: true })],
  },
  // 2026-12-12 (lairsA): the coal room under Munoz's flat ("Cool Air"): the house's furnace that fed his machine (render/lore/lairsAMunoz.ts).
  'munoz_rooms/coal_room': {
    puts: [put('mun_boiler', at(0.7, 180, { face: 'in' }), { heart: true }), put('mun_coal', at(0.75, 125, { face: 'free' })), put('mun_coal', at(0.75, 235, { face: 'free' }))],
  },
};

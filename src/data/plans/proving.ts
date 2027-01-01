/**
 * The proving ground (2026-12-31, docs/CHAMBERS.md): a small castle, its chapel, its undercroft and the rock under them, laid out as a place one could walk, and using every single thing a plan
 * of chambers can say: every outline, roof, deck, pit, rail, way and head. It stands nowhere in the world: tests walk it, `tools/dungeon_map.mjs proving` draws it, and the makers of the
 * drawing photograph it. When a plan learns to say something new, it is said here first.
 *
 * One comes in from the south (+z) through the porch to the court. West of it lies the chapel, forty metres long, its gallery at five metres, its crypt exactly beneath. North, a round tower goes
 * from the crypt's floor to a loft over the leads, and the leads run to a lift that goes down again past the court to the rock. From the crypt a low passage winds east under the court to a
 * five-sided chamber; a ramp falls from it to a cave with a pool and a ledge; past the cave a rift is crossed by a bridge, a stair goes down, and at its foot is the round hall.
 * A back stair, barred within, comes up from the five-sided chamber to the porch.
 */

import { band, corners, flight, landing, onSheet, slab, way, type ChamberDef, type UV } from '../chambers';
import type { DungeonPlan } from '../chamberRooms';

/** The winding passage's line and the cave's, on the sheet. */
const WINDING: readonly UV[] = [[-7.5, 5], [-3.7, 5], [-1.7, 0], [1.9, -2], [5.6, 0.33], [8.65, 1.32]];
const CAVE = corners(-10, [[24.9, -9], [27, -4.6], [33, -3.8], [39, -8], [41, -17], [39, -26], [33.5, -33], [28, -33.6], [26, -29], [29, -22], [25.4, -15]], true);

const chambers: readonly ChamberDef[] = [
  {
    id: 'porch', kind: 'hall', at: [0, 0, -5.3], shape: { kind: 'rect', wide: 10, long: 9, cut: 1.2 }, high: 5, roof: { kind: 'beams', gap: 2.2 }, skin: 'castle',
    walls: [{ kind: 'wainscot', on: 'all', high: 1.5 }, { kind: 'band', up: 3.6 }, { kind: 'bench', on: 'u-' }],
    lights: [{ look: 'lantern_hung', at: [0, 0.6], y: 3.4 }],
    set: [{ id: 'trestle_table', at: [-2.4, 1.2], face: 90 }],
    words: 'THE PROVING GROUND',
    outside: { top: 'gable', rise: 3 },
  },
  {
    id: 'court', kind: 'court', ...corners(0, [[-14.5, -10.8], [12, -10.8], [17, -14], [17, -27.4], [9, -27.4], [9, -24.5], [-14.5, -24.5]]), high: 9, roof: { kind: 'sky' }, skin: 'castle',
    walls: [{ kind: 'buttresses', on: 'v+', gap: 5 }],
    decks: [
      slab(4.75, -8.3, 11, -4.6, 1.6, { under: 'solid', rail: ['parapet', null, null, null] }), // a mounting terrace along the south wall...
      { kind: 'flight', from: [-0.6, -6.6], to: [4.8, -6.6], y0: 0, y1: 1.6, wide: 2.6, under: 'solid', ramp: true, rail: ['parapet', null] }, // ...and its ramp
    ],
    pits: [{ kind: 'pool', at: [-1.2, 1.9], shape: { kind: 'round', r: 1.2, sides: 12 }, y: -2.4, water: -1.4 }], // the well
    foes: [{ id: 'cthulhu_cultist', at: [-8, 2], face: 90, walk: [[-8, 2], [6, 2]] }],
    outside: { top: 'none' },
  },
  {
    id: 'nave', kind: 'hall', at: [-22, 0, -20], shape: { kind: 'apse', wide: 12, long: 40 }, high: 9, roof: { kind: 'groin', bays: [3, 10], rise: 3.4, pointed: true, ribs: true }, skin: 'castle',
    walls: [{ kind: 'pilasters', gap: 4, wide: 0.6, deep: 0.2 }, { kind: 'arcade', on: 'u-', gap: 4, high: 3.2 }],
    columns: [{ from: [-2, -16], to: [-2, 12], n: 8, r: 0.42, form: 'cluster', both: true }],
    decks: [
      { kind: 'ring', inner: 2.7, y: 5, rail: 'balustrade', gap: [[[-6, 13.5], [6, 13.5]]] }, // the gallery, open at the apse
      { kind: 'floor', at: [0, 16], shape: { kind: 'rect', wide: 14, long: 8 }, y: 0.4, under: 'solid' }, // the sanctuary's step, cut to the apse
    ],
    lights: [{ look: 'candles_altar', at: [0, 17], y: 1.4 }],
    set: [{ id: 'pew', row: [[-0.9, -12], [-0.9, 4]], n: 7, face: 0 }, { id: 'altar_block', at: [0, 16.6], y: 0.4, face: 180 }],
    foes: [{ id: 'cthulhu_cultist', at: [0, 12], y: 0.4, face: 0 }, { id: 'cthulhu_cultist', at: [-4.6, -4], y: 5, face: 90, walk: [[-4.6, -12], [-4.6, 8]] }],
    sign: { id: 'proving_nave', name: 'The Chapel', at: [4.4, -17], face: 270, rest: [3, -17] },
    outside: { top: 'gable', rise: 5 },
  },
  {
    id: 'crypt', kind: 'hall', at: [-22, -6, -20], shape: { kind: 'apse', wide: 12, long: 40 }, high: 2.6, roof: { kind: 'groin', bays: [4, 10], rise: 1.2 }, skin: 'undercroft',
    walls: [{ kind: 'niches', on: 'u-', gap: 4, wide: 1.6, high: 1.2, up: 0.5, deep: 0.45 }],
    columns: [{ from: [-3, -16], to: [-3, 8], n: 7, r: 0.4, form: 'square', both: true }, { from: [0, -16], to: [0, 8], n: 7, r: 0.4, form: 'round' }],
    pits: [{ kind: 'basin', at: [0, 14], shape: { kind: 'rect', wide: 4.4, long: 5.4 }, y: -7.2, rail: 'iron' }], // the saint's place, a man's waist lower
    decks: [flight([0, 13.1], [0, 11.3], -7.2, -6, 1.8, { under: 'solid' })],
    foes: [{ id: 'ghoul', at: [0, 15], y: -7.2, face: 0, lurk: true }, { id: 'rat_swarm', at: [4.4, -10] }],
    tome: { name: 'A Proof in Stone', insight: 1, at: [0, 16], y: -7.2 },
  },
  {
    id: 'tower', kind: 'stair', at: [-8.5, -6, -30.5], shape: { kind: 'round', r: 4.8 }, high: 22, roof: { kind: 'beams' }, skin: 'castle',
    decks: [ // two turns and a half, always to the left as one climbs, with an open eye
      { kind: 'spiral', at: [0, 0], r0: 2.2, r1: 4.8, y0: -6, y1: 0, from: 40, sweep: -190, core: 'open', rail: ['iron', null] },
      landing([0, 0], 2.2, 4.8, 0, 210, -60, { rail: ['iron', null] }),
      { kind: 'spiral', at: [0, 0], r0: 2.2, r1: 4.8, y0: 0, y1: 5, from: 150, sweep: -220, core: 'open', rail: ['iron', null] },
      landing([0, 0], 2.2, 4.8, 5, 290, -40, { rail: ['iron', null] }),
      { kind: 'spiral', at: [0, 0], r0: 2.2, r1: 4.8, y0: 5, y1: 11.5, from: 250, sweep: -500, core: 'open', rail: ['iron', null] }, // (more than a whole turn: it winds over itself)
      landing([0, 0], 2.2, 4.8, 11.5, 110, -110, { rail: ['iron', null] }),
      { kind: 'floor', at: [0, 0], shape: { kind: 'round', r: 2.25 }, y: 11.5, rail: 'iron' }, // a table over the eye
      { kind: 'ladder', at: [0, 1.7], face: 0, y0: 11.5, y1: 17.2, look: 'wood' },
    ],
    lights: [{ look: 'sconce', at: [0, 4.6], y: 13.4, face: 180 }],
    foes: [{ id: 'cthulhu_cultist', at: [2.2, 2.7], y: 11.5, face: 200 }],
    outside: { top: 'none' },
  },
  {
    id: 'loft', kind: 'hall', at: [-8.5, 17.2, -30.5], shape: { kind: 'rect', wide: 8.4, long: 9 }, high: 4.2, roof: { kind: 'slant', low: 1.7, toward: 'u-' }, skin: 'garret',
    masses: [{ kind: 'block', at: [2.9, -3.2], shape: { kind: 'rect', wide: 1.8, long: 1.6 }, look: 'brick' }], // the chimney goes up through it
    box: [3.2, 1.6], vial: { name: 'Silver Vial: the Loft', at: [2.6, 3.6] },
    outside: { top: 'gable', rise: 2 },
  },
  {
    id: 'leads', kind: 'court', at: [4.5, 11.5, -30.4], turn: 90, shape: { kind: 'rect', wide: 3.2, long: 14 }, high: 1.2, roof: { kind: 'sky' }, skin: 'castle',
    outside: { top: 'battlements' },
  },
  {
    id: 'lift', kind: 'shaft', at: [14.2, -6, -30.4], shape: { kind: 'rect', wide: 3, long: 3.2 }, high: 21, skin: 'castle',
    decks: [{ kind: 'lift', id: 'proving_lift', at: [0, 0], shape: { kind: 'rect', wide: 2.8, long: 3 }, stops: [0, 11.5, -6], look: 'cage_iron', call: true }],
    outside: { top: 'hip', rise: 2 },
  },
  {
    id: 'winding', kind: 'passage', at: [-7.5, -6, -13.6], shape: band(WINDING, 2.4), high: 2.5, roof: { kind: 'slabs' }, skin: 'undercroft',
    foes: [{ id: 'rat_swarm', at: [-1.8, 0.6] }],
  },
  {
    id: 'five', kind: 'hall', at: [6, -6, -16.5], shape: { kind: 'ngon', n: 5, r: 4 }, high: 2.5, roof: { kind: 'corbel', rise: 2.1 }, skin: 'undercroft',
    lights: [{ look: 'brazier', at: [0, 0] }],
    foes: [{ id: 'ghoul', at: [-1.8, 1.6], face: 108 }],
  },
  {
    id: 'back_stair', kind: 'stair', at: [10, -6, -5], shape: { kind: 'rect', wide: 6, long: 8 }, high: 9.4, roof: { kind: 'truss', rise: 1.6 }, skin: 'garret',
    decks: [
      flight([-1.75, 1.6], [-1.75, -2.4], -6, -3, 2.4, { under: 'open', rail: [null, null] }),
      slab(-3, -4, 3, -2.4, -3, { under: 'open' }),
      flight([1.75, -2.4], [1.75, 1.6], -3, 0, 2.4, { under: 'open' }),
      slab(-3, 1.6, 3, 4, 0, { under: 'open', rail: 'timber' }),
    ],
    masses: [{ kind: 'partition', from: [0, -2.3], to: [0, 1.6], y1: 1, look: 'timber', doors: [{ s: 3, y: -6, wide: 1.2 }] }], // a plank wall between the flights, a cupboard's door in its foot
    outside: { top: 'gable', rise: 2 },
  },
  {
    id: 'slope', kind: 'passage', at: [16.94, -10, -12.95], turn: 108, shape: { kind: 'rect', wide: 3.2, long: 13 }, high: 6.4, roof: { kind: 'barrel', rise: 0.8, ribs: 4 }, skin: 'undercroft',
    decks: [slab(-1.6, -6.5, 1.6, -5.2, -6, { under: 'solid' }), { kind: 'flight', from: [0, -5.2], to: [0, 5.2], y0: -6, y1: -10, wide: 3.2, under: 'solid', ramp: true }],
  },
  {
    id: 'cave', kind: 'cave', ...CAVE, high: 6.6, roof: { kind: 'cave', rise: 1.6 }, skin: 'rock',
    pits: [{ kind: 'pool', at: onSheet(CAVE, 33.4, -11), shape: { kind: 'oval', wide: 7, long: 5.4 }, y: -10.4, water: -10.1 }],
    decks: [
      { kind: 'floor', at: [0, 0], shape: { kind: 'poly', points: [onSheet(CAVE, 20, -24.6), onSheet(CAVE, 30.5, -24.4), onSheet(CAVE, 34.6, -28.6), onSheet(CAVE, 36, -38), onSheet(CAVE, 20, -38)] }, y: -6, under: 'solid' }, // the ledge, cut to the cave's own line
      { kind: 'ladder', at: onSheet(CAVE, 32.93, -26.27), face: 315, y0: -10, y1: -6, look: 'holds' },
    ],
    foes: [{ id: 'ghoul', at: onSheet(CAVE, 36, -20), face: 180 }, { id: 'ghoul', at: onSheet(CAVE, 31, -30), y: -6, face: 135, lurk: true }],
    cache: onSheet(CAVE, 37.6, -10),
  },
  {
    id: 'adit', kind: 'passage', at: [21, -6, -30.4], turn: 90, shape: { kind: 'rect', wide: 2.6, long: 8.2 }, high: 2.6, roof: { kind: 'slabs' }, skin: 'rock',
  },
  {
    id: 'rift', kind: 'hall', at: [33, -10, 8], turn: 180, shape: { kind: 'rect', wide: 12, long: 20 }, high: 8, roof: { kind: 'night' }, skin: 'rock',
    pits: [{ kind: 'chasm', at: [0, 0], shape: { kind: 'rect', wide: 14, long: 8 }, deep: 16 }],
    decks: [slab(-1.1, -4.1, 1.1, 4.1, -10, { under: 'open', thick: 0.3, rail: ['rope', null, 'rope', null] })],
    foes: [{ id: 'cthulhu_cultist', at: [3.4, 6.6], face: 180 }],
  },
  {
    id: 'descent', kind: 'stair', at: [33, -14, 24], turn: 180, shape: { kind: 'rect', wide: 3.4, long: 9.6 }, high: 7.4, roof: { kind: 'slant', low: 3, toward: 'v+' }, skin: 'undercroft',
    decks: [slab(-1.7, -4.8, 1.7, -3.4, -10, { under: 'solid' }), flight([0, -3.4], [0, 2.6], -10, -14, 3.4, { under: 'solid' })],
  },
  {
    id: 'rotunda', kind: 'hall', at: [33, -14, 43], turn: 180, shape: { kind: 'round', r: 13 }, high: 6, roof: { kind: 'dome', rise: 6 }, skin: 'undercroft',
    walls: [{ kind: 'pilasters', gap: 6.8, wide: 0.8, deep: 0.3 }],
    boss: ['charles_le_sorcier'], bossAt: [0, 5], ring: { at: [0, 0], r: 12 }, variant: 'boss',
  },
  {
    id: 'reliquary', kind: 'hall', at: [-33, -6, -26], shape: { kind: 'oval', wide: 7, long: 6 }, high: 2.4, roof: { kind: 'dome', rise: 1.6 }, skin: 'undercroft',
    hoard: { echoes: 200, stones: 1, at: [0, 0] },
  },
];

export const PROVING: DungeonPlan = {
  id: 'proving',
  name: 'The Proving Ground',
  region: 'arkham',
  chambers,
  ways: [
    way('porch', null, { at: [0, 0], wide: 2.8, high: 3.4, head: 'round', leaf: 'oak_double' }),
    way('porch', 'court', { at: [0, -10.3], wide: 2.8, high: 3.4, head: 'round' }),
    way('court', 'nave', { at: [-15.25, -18.5], wide: 3, high: 4.4, head: 'pointed' }),
    way('nave', 'court', { at: [-15.25, -12.6], y: 1.4, wide: 1.6, high: 3, head: 'pointed', kind: 'window' }),
    way('nave', 'court', { at: [-15.25, -22.4], y: 5, wide: 1.4, high: 2.6, head: 'pointed', kind: 'drop' }), // a door high in the wall, its stair gone
    way('nave', null, { at: [-22, 0.6], y: 6, wide: 4, high: 4.4, head: 'round', kind: 'window' }),
    way('tower', 'court', { at: [-8.5, -25.1], y: 0, wide: 1.6, high: 2.5, head: 'round' }),
    way('tower', 'nave', { at: [-14.6, -30.5], y: 5, wide: 1.5, high: 2.4, head: 'round' }),
    way('tower', 'crypt', { at: [-14.6, -30.5], y: -6, wide: 1.6, high: 2.4, head: 'segment' }),
    way('tower', 'leads', { at: [-3.1, -30.5], y: 11.5, wide: 1.5, high: 2.4, head: 'round' }),
    way('loft', 'tower', { at: [-8.5, -31.6], wide: 1.4, long: 1.5, kind: 'hatch' }),
    way('loft', null, { at: [-8.5, -35.6], y: 17.2, wide: 3, high: 2.2, kind: 'balcony' }),
    way('leads', 'lift', { at: [12.1, -30.4], y: 11.5, wide: 2, high: 2.4 }),
    way('lift', 'court', { at: [14.2, -28.1], y: 0, wide: 2, high: 2.6, head: 'segment' }),
    way('lift', 'adit', { at: [16.3, -30.4], y: -6, wide: 2, high: 2.4 }),
    way('adit', 'cave', { at: [25.8, -30.4], y: -6, wide: 2, high: 2.4, head: 'broken' }),
    way('crypt', 'winding', { at: [-15.5, -18.6], wide: 1.6, high: 2.3, head: 'round' }),
    way('winding', 'five', { at: [1.67, -15.09], wide: 1.5, high: 2.3, head: 'trapezoid' }),
    way('crypt', 'reliquary', { at: [-28.7, -26], wide: 1.2, high: 2.2, hidden: { minInsight: 2 } }),
    way('five', 'back_stair', { at: [8, -10.7], wide: 1.6, high: 2.3, head: 'segment' }),
    way('back_stair', 'porch', { at: [6, -7.6], y: 0, wide: 1.4, high: 2.4, kind: 'shortcut', leaf: 'oak_barred' }),
    way('five', 'slope', { wide: 2.2, high: 2.5, head: 'round' }),
    way('slope', 'cave', { at: [23.9, -10.7], wide: 2.4, high: 2.8, head: 'broken' }),
    way('cave', 'rift', { at: [33, -3], wide: 3, high: 4, head: 'broken' }),
    way('rift', 'descent', { at: [33, 18.6], y: -10, wide: 2.2, high: 2.6, head: 'slab' }),
    way('descent', 'rotunda', { at: [33, 29.4], wide: 2.4, high: 3, head: 'round' }),
  ],
};

/**
 * The citadel of R'lyeh and its Great Door ("The Call of Cthulhu", III; round 71: the forecourt of leaning slabs; round 75: the lagoon and the door's platform; rebuilt 2026-11-28 to follow
 * Johansen's account). What the text gives, and what is built of it: "a coast-line of mingled mud, ooze, and weedy Cyclopean masonry", the men landing "at a sloping mud-bank" and climbing
 * "over titan oozy blocks which could have been no mortal staircase": banks of mud lie against the walls and before the gate with weed on them, a boat is drawn up by the lagoon, and from
 * either flank of the court blocks of green stone rise step on step, each higher than the last, to the door. "The hideous monolith-crowned citadel", "the unbelievable size of the greenish
 * stone blocks", "the dizzying height of the great carven monolith": behind the door the citadel goes on up in blocks thirty metres high and over them all the monolith, ninety, its
 * hieroglyphs lit green; more such masonry leans over the walls from outside ("vast angles and stone surfaces ... too great to belong to any thing right or proper for this earth").
 * "The immense carved door ... like a great barn-door", known for a door "because of the ornate lintel, threshold, and jambs around it": the doorway is twenty-five metres high between two
 * jambs of coursed blocks under a lintel of three courses, bas-reliefs on the jambs' faces, a threshold of broad steps, one leaf in it, shut, light in its seams and a darkness "almost
 * material" coming out under it. "An angle of masonry which shouldn't have been there; an angle which was acute, but behaved as if it were obtuse": two walls meet too sharply at the
 * entrant's left hand, a mist in their throat. The court's eight walls meet at no right angle, and its floor is flags too great for any builder. Design, not text: the lagoon with its
 * quay, anchor and ribbed hull (the sea does not leave R'lyeh), the obelisks. Pure: no Three.js.
 */

import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { bearing, wallAbout } from './common';
import { bed, shaped, SURFACE, type PoolSpec, type TerraceSpec } from './water';

const SLAB: Put = { tint: [0.4, 0.58, 0.48], keep: 0.55 };
const OOZE: Put = { tint: [0.3, 0.46, 0.38], keep: 0.5 };
const STEP: Put = { tint: [0.5, 0.68, 0.58], keep: 0.6 }; // the titan stair's blocks, paler than the walls behind them
const DEEP: Put = { tint: [0.22, 0.34, 0.3], keep: 0.4 }; // what stands beyond the walls, darker with the distance
const MUD: Put = { tint: [0.2, 0.25, 0.22], keep: 0.3 };
const WEED: Put = { tint: [0.16, 0.3, 0.22], keep: 0.4, walk: true };
const GLYPH = { glow: [0.07, 0.27, 0.18] } as const; // the monolith's hieroglyphs: the horror's green, as little of it as an ember has (2027-01-02: at three times this they were two ladders of bright dashes in the mist, and nothing told that they were cut in a stone)

/** How high the blocks of the court's wall stand, one beside another, metres: none is under fourteen, and no two together are of a height (2027-01-02: all were fourteen, and from without it was one line ruled across the sky). */
const COURSE = [14, 17.5, 15.2, 21, 16.4, 14.6, 18.8, 14.2, 23, 16] as const;

// the lagoon at the right-hand corner: an irregular pool about (51, 33), sunk 1.2 m (its bank is clear of the wall, the fight's fog and the stake), and the platform of the Great Door
const [PA, PC, UP] = [51, 33, 1.4];
const radius = (t: number): number => 8 + 1.1 * Math.sin(3 * t) + 0.7 * Math.cos(5 * t + 1);
const LAGOON: PoolSpec = {
  pts: Array.from({ length: 12 }, (_, k) => [PA + Math.cos((k / 12) * 2 * Math.PI) * radius((k / 12) * 2 * Math.PI), PC + Math.sin((k / 12) * 2 * Math.PI) * radius((k / 12) * 2 * Math.PI)] as [number, number]),
  depth: 1.2, bank: 2.6, tint: [0.06, 0.2, 0.17], foam: [0.5, 0.72, 0.62], flow: [-0.15, 0.1], glow: 0.4,
};
const DOOR_FLOOR: TerraceSpec = { pts: [[-66.2, -14], [-66.2, 14], [-53.5, 14], [-53.5, -14]], rise: UP, blend: 2.4 };
const DOOR = -63.2; // where the Great Door stands, on its platform
// the titan stair: blocks about the fight's ring at either flank as (a, c to either side, metres high, degrees turned), each higher than the last toward the door
const STAIR: readonly (readonly [number, number, number, number])[] = [[-27, 46.5, 7, 14], [-37.5, 38.5, 12, -9], [-45, 30, 18, 21], [-51.5, 21.5, 24, -6]];
// the flags of the court's floor, within the fight (walked over): (a, c, length, breadth, degrees)
const FLAGS: readonly (readonly [number, number, number, number, number])[] = [[-20, 12, 26, 18, 17], [14, -22, 22, 16, -31], [24, 20, 18, 24, 52], [-12, -32, 20, 14, 74], [-31, -13, 16, 22, -12], [4, 4, 14, 14, 38], [35, -4, 16, 12, 9]];
// the citadel's blocks about the monolith: (a, c, half breadth, height, degrees turned)
const CITADEL: readonly (readonly [number, number, number, number, number])[] = [[-84, -24, 7, 30, 14], [-86, 21, 8, 34, -11], [-96, -32, 6, 24, 31], [-97, 30, 6.5, 27, -24], [-90, 2, 9, 18, 4]];
// the citadel beyond the door and the masonry beyond the side walls: (a, c, scale, degrees turned, metres sunk)
const BEYOND: readonly (readonly [number, number, number, number, number])[] = [[-85, 27, 5, 12, 4], [-87, -33, 5.4, -18, 4], [-74, -47, 3.4, 33, 2], [-75, 47, 3.6, -27, 2], [8, 83, 3.6, 8, 2], [-45, 67, 3.2, -40, 2], [-20, -80, 3.8, -11, 2], [37, -75, 3.3, 24, 2], [57, 69, 2.9, 50, 1]];

export const cthulhu: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const gate = h.gate.width / 2 + 0.9;
  const ground = shaped(c, [LAGOON], [DOOR_FLOOR]);
  const [bedY, surfY] = [bed(LAGOON), -LAGOON.depth * SURFACE];
  // eight walls, none of them at a right angle to the next; the front's middle is the gate
  const pts: [number, number][] = [[G, 0], [G, 46], [40, 70], [-20, 66], [-62, 40], [-70, -12], [-48, -60], [10, -68], [G, -46]];
  wallAbout(c, 'px_slab', pts, h.gate.width / 2 + 4.4, { ...SLAB, s: 2, lap: 0.8, highs: COURSE }); // (2026-12-22: from the piers' outer faces, half a metre lapped: it ran through them, and their glyphs were inside it)

  // the gate's flanking cyclopean piers and outer obelisks, and one at each corner the wall turns most
  for (const side of [-1, 1]) {
    c.add('px_monolith', G, side * (h.gate.width / 2 + 2.5), { ...SLAB, s: 1.5, height: 18.5, face: 'front', dye: GLYPH });
    c.add('px_obelisk', G + 1, side * (gate + 4.6), { ...SLAB, s: 2.3, face: 'front' });
  }
  for (const [a, cc] of [[40, 70], [-62, 40], [-70, -12], [-48, -60], [10, -68]] as const) c.add('px_obelisk', a, cc, { ...SLAB, s: 1.7, face: 'in', height: 24 });

  // the citadel behind the door: blocks of unbelievable size, and over them the great carven monolith; more of the city's masonry leaning over the side walls
  c.built('rly_monolith', -104, -3, { face: 'front', turn: 7, size: [8, 6, 92], y: -3, tint: DEEP.tint, walk: true }); // (2026-12-12: four courses, each leaned and turned from the one under it, the squid-dragon cut in the second, its hieroglyphs lit green; render/lore/shapesRlyeh.ts)
  for (const [a, cc, w, h, turn] of CITADEL) c.built('rly_block', a, cc, { face: 'front', turn, size: [w, w * 0.7, h], y: -2, tint: DEEP.tint, walk: true, v: 1 }); // the citadel's blocks about the monolith's foot, thirty metres high
  for (const [i, [a, cc, s, turn, sink]] of BEYOND.entries()) {
    if (i % 3 === 1) c.built('rly_block', a, cc, { face: 'in', turn, size: [2.5 * s, 2.4 * s, 7 * s * 0.8], y: -sink, tint: DEEP.tint, walk: true, glow: 'green' }); // (the city's own masonry, a seam of the green light in a joint)
    else c.add('px_slab', a, cc, { ...DEEP, s, stretch: [1, 1, 2], face: 'in', turn, y: -sink });
  }
  for (const side of [-1, 1]) c.add('px_obelisk', -82, side * 13 - 3, { ...DEEP, s: 3.6, face: 'front', turn: side * 9, y: -2 });

  // the titan stair: from either flank, blocks rising step on step to the door, three courses each, no step a mortal one
  for (const side of [-1, 1]) for (const [a, cc, tall, turn] of STAIR) c.add('px_slab', a, side * cc, { ...STEP, s: 1.6, stretch: [1, 1, 2.2], height: tall, face: 'in', turn: side * turn });

  // slabs standing in the court at no angle in particular, between the fight and the walls of the front half
  for (let i = 0; i < 14; i++) {
    const th = ((i + 0.3) * 2 * Math.PI) / 14 + 0.17;
    if (bearing(th) < 0.5 || bearing(th) > Math.PI - 1.15) continue; // (the gate's way is kept clear, and the stair's flanks are its own)
    const rad = c.R + 8 + (i % 3) * 2.8;
    if (i % 3 === 0) c.built('rly_block', Math.cos(th) * rad, Math.sin(th) * rad, { face: 'in', turn: (i * 67) % 90 - 45, size: [2.4 + (i % 4) * 0.4, 1.8, 6 + (i % 4) * 1.6], tint: OOZE.tint });
    else c.add('px_slab', Math.cos(th) * rad, Math.sin(th) * rad, { ...OOZE, s: 1.1 + (i % 4) * 0.2, face: 'in', turn: (i * 67) % 90 - 45, jitter: 0.8 });
  }
  // the angle that should not be there: two walls meeting far too sharply by the way in, its point toward the fight
  c.built('rly_angle', 51.6, -30, { face: 'front', size: [7, 8, 10], tint: OOZE.tint }); // (2026-12-12: its two walls shaded as an open corner is and turning, one against the other, about the edge they share)

  // the floor: flags too great for any builder, laid at no angle to one another
  for (const [i, [a, cc, len, wide, deg]] of FLAGS.entries()) c.add('tp_floor', a, cc, { ...(i % 2 ? OOZE : MUD), face: 'front', turn: deg, stretch: [len / 2.4, 1, wide / 2.4], walk: true });

  // the Great Door at the back on its raised platform: a doorway between two jambs of coursed blocks under a lintel, one leaf shut in it, bas-reliefs on the jambs, a threshold of broad steps
  c.built('rly_door', DOOR, 0, { face: 'in', size: [13.8, 2.8, 27], y: UP, tint: SLAB.tint }); // (2026-12-12: the one great leaf, carved with the squid-dragon, balanced and given inward at the top, green light in its seams, weed down its lintel; render/lore/shapesRlyeh.ts)
  for (const side of [-1, 1]) c.built('rly_block', DOOR - 1, side * 21, { face: 'in', turn: side * 8, size: [5, 4, 19 + side * 3], y: UP - 0.6, tint: SLAB.tint }); // the citadel's first courses either side of the door
  c.add('tp_stairs', -53.4 + 1.7, 0, { ...SLAB, face: 'front', turn: 180, stretch: [8, UP / 2.76, 0.7], walk: true, bank: true });

  // the lagoon: a quay of bollards about its bank, steps going down into it on the court's side, an anchor, a hull sunk to its ribs, lilies on the water, and the boat the men landed in
  for (let k = 0; k < 12; k++) {
    if (k === 0 || (k >= 5 && k <= 7)) continue; // (the wall's side, and the steps')
    const t = (k / 12) * 2 * Math.PI;
    c.add('px_bollard', PA + Math.cos(t) * (radius(t) + 3.6), PC + Math.sin(t) * (radius(t) + 3.6), { s: 1.6, tint: [0.3, 0.38, 0.34], keep: 0.5 });
  }
  c.add('tp_stairs', PA - radius(Math.PI) - 1.2, PC, { ...OOZE, face: 'front', turn: 180, stretch: [3, 0.3, 0.55], walk: true, y: -0.5 });
  c.add('px_anchor', PA - 12, PC + 5, { s: 2.2, face: 'front', turn: 70, tint: [0.3, 0.36, 0.32], keep: 0.5 });
  c.add('px_hull', PA + 1.4, PC + 1.6, { yaw: 0.4, s: 1.5, y: bedY + 0.1, tint: [0.3, 0.34, 0.3], keep: 0.5, walk: true });
  c.add('nt_canoe', PA - 3.5, PC - 13.2, { face: 'front', turn: 62, s: 1.5, tint: [0.3, 0.34, 0.3], keep: 0.5 });
  for (let i = 0; i < 5; i++) c.add('nt_lily', PA - 4 + (i % 3) * 3.2, PC - 5 + i * 2.6, { y: surfY + 0.05, keep: 0.4, tint: [0.2, 0.34, 0.3], jitter: 0.5, s: 1.4, walk: true });

  // mud and ooze banked against the walls and before the gate (the sloping bank the men landed at), weed on every bank
  const banks = [[G - 5, -24, 0, 1.3], [G - 5.5, 16.5, 0, 0.9], [22, -58.5, 22, 1.2], [-28, -58, -8, 1.3], [-57, -31, -65, 1.1], [-56, 33, 58, 1.1], [-2, 62, 0, 1.3], [G + 9, -17, 12, 1.4], [G + 10, 18, -10, 1.5], [G + 17, -33, 30, 1.2], [G + 16, 35, -26, 1.2]] as const;
  for (const [i, [a, cc, turn, s]] of banks.entries()) {
    c.add('px_dune', a, cc, { ...MUD, face: 'front', turn, s, stretch: [1, 0.42, 1] });
    for (const k of [-1, 0, 1]) {
      const [wa, wc] = [a + (k * 3.4 + (i % 2)) * Math.cos(turn * 0.0175), cc + k * 3.1 * (i % 2 ? 1 : -1)];
      const sz = 1.5 + ((i + k + 1) % 3) * 0.3;
      if (k === 0) c.flora('bush', wa, wc, { form: i % 2 ? 'tendril' : 'scrub', h: 1.2 * sz, r: 1.0 * sz, y: 1.12 * s - 0.3, tint: WEED.tint, turn: i * 50 + k * 70 });
      else c.flora('bush', wa, wc, { form: 'rushes', h: 1.1 * sz, r: 0.75 * sz, y: -0.05, tint: WEED.tint, turn: i * 50 + k * 70, face: 'front' });
    }
  }

  // what stirs: a green light in the door's seams and a darkness out from under it, bubbles and a mist on the lagoon, spores crossing the court, the miasma welling in the angle and about the monolith
  c.emit({ at: [DOOR + 1, 0], y: [1, 22], r: 6, rate: 5, life: [3, 5], size: [0.16, 0.3], colour: [0.2, 0.95, 0.6], alpha: 0.8, rise: 0.4, drift: 0.4, shape: 'spark', glow: true, reach: 150 });
  c.emit({ at: [DOOR + 2, -8], to: [DOOR + 2, 8], y: [0.2, 3], rate: 2, life: [4, 7], size: [3, 5], grow: 1.5, colour: [0.2, 0.55, 0.4], alpha: 0.14, rise: 0.12, shape: 'wisp', glow: true, reach: 140 });
  c.emit({ at: [DOOR + 3, -6], to: [DOOR + 3, 6], y: [1.4, 6], rate: 1.6, life: [5, 9], size: [4, 7], grow: 1.6, colour: [0.02, 0.04, 0.04], alpha: 0.3, rise: 0.5, flow: { x: 0.3, z: 0 }, shape: 'wisp', reach: 140 });
  c.emit({ at: [DOOR + 3.4, -12], to: [DOOR + 3.4, 12], y: [12, 24], rate: 3, life: [1.6, 2.8], size: [0.1, 0.2], colour: [0.12, 0.26, 0.18], alpha: 0.85, gravity: 7, drift: 0.05, shape: 'disc', reach: 140 }); // (the sea still running off the lintel and its weed)
  c.emit({ at: [PA, PC], y: [surfY, surfY + 0.7], r: 7, rate: 3.4, life: [2.4, 4], size: [0.12, 0.22], colour: [0.4, 1, 0.7], alpha: 0.7, rise: 0.3, drift: 0.2, shape: 'bubble', glow: true, reach: 120 });
  c.emit({ at: [PA, PC], y: [surfY + 0.1, surfY + 1.2], r: 7.4, rate: 2, life: [4, 7], size: [2.4, 4], grow: 1.4, colour: [0.28, 0.6, 0.46], alpha: 0.16, rise: 0.15, flow: { x: -0.3, z: 0.2 }, shape: 'wisp', reach: 120 });
  c.emit({ at: [-40, -40], to: [30, -40], y: [0.3, 6], rate: 3, life: [5, 8], size: [0.1, 0.18], colour: [0.3, 1, 0.65], alpha: 0.6, drift: 0.5, flow: { x: 0.8, z: 0.3 }, shape: 'spark', glow: true, reach: 130 });
  c.emit({ at: [53, -30], y: [0.2, 4], r: 4, rate: 2, life: [4, 7], size: [2, 3.6], grow: 1.5, colour: [0.24, 0.6, 0.44], alpha: 0.2, rise: 0.2, drift: 0.2, shape: 'wisp', glow: true, reach: 110 });
  c.emit({ at: [-94, -3], y: [8, 84], r: 12, rate: 4, life: [4, 7], size: [0.2, 0.36], colour: [0.2, 0.95, 0.6], alpha: 0.8, rise: 0.3, drift: 0.5, shape: 'spark', glow: true, reach: 190 });
  return { outline: pts, ahead: G, outer: 30, fogHeight: 5, ...ground };
};

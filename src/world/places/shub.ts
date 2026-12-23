/**
 * The black grove of Shub-Niggurath, the Black Goat of the Woods with a Thousand Young (round 71; trunks, roots and pods grown in code, the packs' dead and living trees for the wood beyond;
 * docs/BOSS_PLACES.md; 2026-11-28: the goat, the cave's mouth and the way in mended). Lovecraft gives her no place, only the woods and the cry: the litany "Ia! Shub-Niggurath! The Black
 * Goat of the Woods with a Thousand Young!" is chanted in the wooded hills ("The Whisperer in Darkness", recorded "near the closed mouth of the cave where the wooded west slope of Dark
 * Mountain rises"), and her temples stood in K'n-yan and Mu. So the design is the game's own, a wood that is a body, built toward those hints: a wall of trunks that have grown into
 * one another, ten metres of them in a ring that bulges and gathers in lobes, closed but for the way in, which is a throat: between two great trees and under three arches of root, each
 * wider than the last. Over the back of the grove stand the Goat's two horns, thirty metres of them, curving apart against the sky; under them, in the wall behind the altar, is the
 * closed mouth of a cave, the hollow the litany is said into. The Thousand Young are everywhere: pods hung inside the wall, split along a seam and glowing, nests of eggs, pale growths
 * at the wall's foot; roots cross the ground between the wall and the fight, none in it. The trees of the wood stand beyond, over the wall, so the grove is seen from within as a shut
 * room of boughs. 2026-12-12: the horns, her Young and her altar are built in code (render/lore/shapesShub.ts). Spores lift from the ground in six places. The fog is held low so the wall shows over it. Pure: no Three.js.
 */

import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { bearing, polar, wallAbout, within } from './common';

const BARK: Put = { tint: [0.42, 0.3, 0.3], keep: 0.5 };
const WOOD: Put = { tint: [0.3, 0.24, 0.26], keep: 0.35 };

export const shub: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const near = (th: number): number => Math.cos(bearing(th) / 2) ** 6; // 1 at the front, falling away to the sides
  const r = (th: number): number => G - 9.5 + 9.5 * near(th) + 3.2 * Math.sin(7 * th) * (1 - near(th)); // the wall's middle line: lobes, and the front's flat
  const pts = polar(r, 36);
  const gate = h.gate.width / 2 + 0.9;
  const at = (th: number, d: number): [number, number] => [Math.cos(th) * (r(th) + d), Math.sin(th) * (r(th) + d)];

  wallAbout(c, 'px_hedge', pts, gate, { ...BARK, height: 10, stretch: [1.22, 1, 1], lap: 1 }); // (each trunk a little broader than it grew, lapping the next by a metre: a fifth fewer of them)

  // the wood beyond, standing over the wall: dead trunks and the Black Wood's living trees, the biggest either side of the way in
  const wood = ['gt_dead_4', 'sinew', 'gt_dead_6', 'gt_dead_3'] as const;
  for (let i = 0; i < 26; i++) {
    const th = ((i + 0.5) * 2 * Math.PI) / 26;
    if (bearing(th) < 0.3) continue;
    const [a, cc] = at(th, 4.6 + (i % 3) * 1.6);
    const pick = wood[i % 4]!;
    if (pick === 'sinew') c.flora('tree', a, cc, { form: i % 8 === 1 ? 'sinew' : 'swamp', h: 12.5 + (i % 3) * 1.1, face: 'front', turn: i * 37, jitter: 1.2 });
    else c.add(pick, a, cc, { ...WOOD, face: 'front', turn: i * 37, s: 1.0 + (i % 3) * 0.12, jitter: 1.2, ground: true });
  }
  for (const side of [-1, 1]) {
    c.flora('tree', G + 4, side * 14.5, { form: 'sinew', h: 14.5, face: 'front', turn: side * 20, jitter: 0.4 });
    c.add('gt_dead_5', G + 14, side * 21, { ...WOOD, face: 'front', turn: -side * 35, s: 1.15, jitter: 0.6, ground: true });
    c.add('gt_dead_4', G + 17.4, side * 12, { ...WOOD, face: 'front', turn: side * 60, s: 0.95, jitter: 0.6, ground: true });
  }

  // the way in: three arches of root over the approach, each wider than the last, and a pod hung on every other post of them
  for (const [i, a] of [G + 3, G + 9.5, G + 16].entries()) c.add('px_root', a, 0, { ...BARK, face: 'front', s: 1.65 + i * 0.35, jitter: 0.2, y: -0.5 }); // (they stand, clear of the gate (2026-12-14): a root's arch is solid as it is drawn, its legs and its low boughs, its crown over a body)
  for (const [a, side] of [[G + 2, 1], [G + 10, -1], [G + 17, 1]] as const) c.add('px_pod', a, side * (7.4 + a * 0.05), { tint: [0.62, 0.45, 0.27], keep: 0.5, s: 1.9, jitter: 0.3 });

  // the Black Goat: two horns over the back of the grove, curving apart, and under them the closed mouth of the cave in the wall behind the altar
  const back = r(Math.PI);
  for (const side of [-1, 1]) c.built('sn_horn', -back - 9, side * 12, { face: 'front', v: side > 0 ? 1 : 0, turn: side * 8 }); // (2026-12-12: ringed and turning as a goat's, render/lore/shapesShub.ts)
  c.add('kc_gate_rock', -back + 3.4, 0, { ...WOOD, face: 'in', s: 2, y: -0.4 });
  c.built('sn_altar', -back + 7, 0, { face: 'in', glow: 'magenta' }); // her altar before it, the offerings of the rite on it

  // her Young (2026-12-12, render/lore/shapesShub.ts): things of the wood that are and are not trees, on hoofed legs, their boughs feelers that move; among the dead trees beyond the wall, and three within it at the back
  for (let i = 0; i < 9; i++) {
    const th = ((i + 0.05) * 2 * Math.PI) / 9 + 0.35;
    if (bearing(th) < 0.7) continue;
    const [a, cc] = at(th, 7.5 + (i % 2) * 2.5);
    c.built('sn_young', a, cc, { face: 'in', turn: i * 29, s: 1.05 + (i % 3) * 0.14, v: i % 3 === 2 ? 1 : 0, glow: 'magenta' });
  }
  for (const th of [Math.PI - 0.62, Math.PI + 0.62, Math.PI + 1.5]) {
    const [a, cc] = at(th, -4.2);
    c.built('sn_young', a, cc, { face: 'in', s: 0.9, v: 1, glow: 'magenta' });
  }
  c.emit({ at: [-back + 4, 0], y: [0.4, 6], r: 3.4, rate: 2.4, life: [4, 7], size: [2.4, 4], grow: 1.5, colour: [0.06, 0.03, 0.05], alpha: 0.34, rise: 0.2, drift: 0.2, shape: 'wisp', reach: 110 });

  // pods hung inside the wall, in the colour of what is in them; roots across the ground between it and the fight
  for (let i = 0; i < 17; i++) {
    const th = ((i + 0.5) * 2 * Math.PI) / 17;
    if (bearing(th) < 0.4) continue;
    const [a, cc] = at(th, -2.7 - (i % 2) * 0.8);
    c.add('px_pod', a, cc, { tint: [0.7, 0.54, 0.3], keep: 0.55, s: 1.5 + (i % 3) * 0.35, face: 'in', jitter: 0.3 });
  }
  for (let i = 0; i < 15; i++) {
    const th = ((i + 0.2) * 2 * Math.PI) / 15 + 0.2;
    if (bearing(th) < 0.5) continue;
    const [a, cc] = at(th, -5.2 - (i % 3) * 0.9);
    c.add('px_root', a, cc, { ...BARK, face: 'in', turn: 90 + (i % 2 ? 22 : -22), s: 0.62 + (i % 3) * 0.12, stretch: [1, Math.hypot(a, cc) < c.R + 4 ? 0.2 : 0.8, 1], walk: true }); // (2026-12-22: by the fight's ring they lie low, to be stepped over: arches as tall as a man were sunk till they were gone)
  }

  // her young (web parts, docs/WEB_PARTS.md): mushrooms along the wall's foot between the pods, a nest of eggs here and there, and strange trees among the dead ones beyond the wall
  for (let i = 0; i < 16; i++) {
    const th = ((i + 0.3) * 2 * Math.PI) / 16;
    if (bearing(th) < 0.45) continue;
    const [a, cc] = at(th, -1.9 - (i % 3) * 0.5);
    for (let k = 0; k < 3; k++) if (!within(c, a + (k - 1) * 0.9, cc + (k % 2 ? 0.7 : -0.5), 0.1)) c.add(k === 1 ? 'wk_mushroom_b' : 'wk_mushroom_a', a + (k - 1) * 0.9, cc + (k % 2 ? 0.7 : -0.5), { tint: [0.86, 0.5, 0.64], keep: 0.35, walk: true, s: 0.8 + ((i + k) % 3) * 0.25, turn: i * 41 + k * 70 });
  }
  for (const th of [0.9, 2.1, 3.3, 4.4, 5.4]) {
    if (bearing(th) < 0.5) continue;
    const [a, cc] = at(th, -4.6);
    for (let k = 0; k < 3; k++) c.add('wk_egg', a + Math.cos(k * 2.1) * 1.3, cc + Math.sin(k * 2.1) * 1.3, { tint: [0.84, 0.68, 0.62], keep: 0.35, s: 0.8 + (k % 2) * 0.3, face: 'in' });
  }
  for (let i = 0; i < 8; i++) {
    const th = ((i + 0.25) * 2 * Math.PI) / 8;
    if (bearing(th) < 0.6) continue;
    const [a, cc] = at(th, 8 + (i % 2) * 2.2);
    c.add(i % 2 ? 'wk_tree_spikes' : 'wk_tree_spiral', a, cc, { tint: [0.4, 0.26, 0.3], keep: 0.35, face: 'front', turn: i * 53, s: 1.1 + (i % 3) * 0.2, jitter: 0.8 });
  }

  // what the grove breathes out: spores on the air in six places, a red haze under the pods
  for (let i = 0; i < 6; i++) {
    const [a, cc] = at(((i + 0.5) * 2 * Math.PI) / 6, -4);
    if (bearing(((i + 0.5) * 2 * Math.PI) / 6) < 0.5) continue;
    c.emit({ at: [a, cc], y: [0.4, 4.4], r: 4.4, rate: 3, life: [4, 7], size: [0.1, 0.18], colour: [0.95, 0.4, 0.6], alpha: 0.8, rise: 0.25, drift: 0.4, shape: 'spark', glow: true, reach: 110 });
    c.emit({ at: [a, cc], y: [0.2, 1.4], r: 5, rate: 1.4, life: [5, 8], size: [2, 3.4], grow: 1.5, colour: [0.5, 0.22, 0.3], alpha: 0.16, rise: 0.12, drift: 0.2, shape: 'wisp', reach: 110 });
  }
  c.emit({ at: [-back + 7, 0], y: [1.4, 2.4], r: 1.4, rate: 1.2, life: [3, 5], size: [0.5, 0.9], grow: 1.6, colour: [0.6, 0.2, 0.3], alpha: 0.2, rise: 0.4, drift: 0.2, shape: 'wisp', glow: true, reach: 90 }); // what rises off the altar
  return { outline: pts, ahead: G, outer: 13, fogHeight: 3.6 };
};

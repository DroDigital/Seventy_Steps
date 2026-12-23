/**
 * The summit of Hatheg-Kla ("The Other Gods"; round 71: pack 16's hexagonal crags; round 75: monoliths, cairns, spires, the dance; rebuilt 2026-11-28 to follow the tale). What the
 * text gives, and what is built of it: the peak "rises like a rock statue in a silent temple" out of the stony desert, so the court is a crown of naked crags of three heights sunk to
 * their shoulders in the summit, closed but for the cleft between two horns of rock, with higher peaks standing behind them and, behind those, the "slopes of ice" that "shoot up endlessly
 * into the black heavens": needles of ice taller than anything but the four twisted spires the storm falls on. "The moon is dark ... upon the moon hath sunk an eclipse foretold in no books":
 * a black moon ringed with a thread of light hangs in the notch at the back, over the horror. The gods of earth "come in their ships of cloud" to "dance reminiscently on the summits":
 * two pale hulls ride the cloud banks beyond the crags, the ring of eleven carved stones about the fight is their dance (a light runs from one to the next and ends in the dark moon), and
 * mist lies on the floor. What the men of Ulthar, Nir and Hatheg found is in the floor of the fight: "graven in the naked stone of the summit a curious and Cyclopean symbol fifty cubits
 * wide, as if the rock had been riven by some titanic chisel", six dark cuts twenty-three metres across (its form is not told: the game's own, and no light in it). Cairns of the searchers
 * mark the cleft. Design, not text: the carved stones, the four spires, the hexagonal floor the gods dance on. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { bearing, polar, sky, within } from './common';

const PEAK: Put = { tint: [0.56, 0.54, 0.66], keep: 0.55 };
const FAR: Put = { tint: [0.4, 0.4, 0.54], keep: 0.4 }; // the peaks behind, darker with the distance
const ICE: Put = { tint: [0.84, 0.88, 1], keep: 0.3 };
const CARVED: Put = { tint: [0.66, 0.64, 0.74], keep: 0.4 };
const CUT: Put = { tint: [0.1, 0.1, 0.15], keep: 0 }; // the riven rock of the symbol
const CLOUD = [0.78, 0.8, 0.92] as const;
const SOLID = ['hx_mountain', 'hx_hill', 'hx_rocks', 'hx_mountain'] as const;
const SINK = { hx_mountain: 1.4, hx_hill: 1.2, hx_rocks: 0.9 } as const; // times its scale: a crag is sunk to the shoulder of its hexagonal foot
const LIGHT = [0.8, 0.84, 1] as const;
const SPIRE = 40; // metres: the spires' height, the highest things on the summit, where the lightning falls
const STAGE = 6.7; // metres: the top of the hexagonal floor the gods of earth dance on, on the back crag's peaks
const MOON = { a: 27, y: 46, s: 9 } as const; // the dark moon: metres behind the wall, its middle's height, half its breadth
// the symbol: each cut as (a, c, length, breadth, degrees from the court's cross line); fifty cubits from end to end
const SYMBOL: readonly (readonly [number, number, number, number, number])[] = [[0.6, 0, 23, 1.1, 8], [3.4, -6.2, 12.5, 0.9, 64], [-2.2, 6.6, 8.5, 0.9, -58], [-6.6, -3.2, 5, 0.9, 20], [6.4, 5.2, 6.2, 0.8, 96], [8.2, 7.6, 4.6, 0.8, 22]];

export const othergods: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const ring = G - 3; // the crags' middle line
  const jamb = h.gate.width / 2 + 0.05; // the horns' inner edge: an opening exactly the gate's, whatever turns a crag's box (a box turned out is wider than the crag)
  const first = Math.asin((jamb + 16 + 2.4) / ring); // the first crag's middle: clear of the horn's own box
  const n = Math.ceil((Math.PI - first) / 0.4); // crags a side: no more than 0.4 radians apart (15.6 m at this radius, a crag's breadth at 1.9), so each laps the next whatever turns it
  const step = (Math.PI - first) / n;
  const at = (th: number, rad: number): [number, number] => [Math.cos(th) * rad, Math.sin(th) * rad];

  // the crown of crags: from either side of the cleft round to the one at the back, three heights, each sunk to its shoulder; the outline is the ring they stand on
  const crag = (th: number, side: number, k: number): void => {
    const id = SOLID[(k + (side > 0 ? 1 : 0)) % 4]!;
    const s = id === 'hx_mountain' ? 1.9 + (k % 3) * 0.2 : id === 'hx_hill' ? 2.1 : 2.3;
    c.add(id, Math.cos(th) * ring, side * Math.sin(th) * ring, { ...PEAK, face: 'out', s, y: -SINK[id] * s, jitter: 0.5, turn: (k * 23) % 40 - 20 });
  };
  for (const side of [-1, 1]) for (let k = 0; k < n; k++) crag(first + k * step, side, k);
  crag(Math.PI, 1, n + 2);
  // the horns of rock either side of the cleft (square to the way in: a box's inner edge is the gate's, and it stands forward of the stake and the candle), and the searchers' cairns before them
  for (const side of [-1, 1]) {
    c.add('hx_mountain', G + 3, side * (jamb + 8), { ...PEAK, face: 'front', s: 2.0, stretch: [1, 1.7, 1], y: -6.2 });
    c.add('px_cairn', G + 14.5, side * (jamb + 2.6), { ...PEAK, s: 1.9, jitter: 0.2 });
    c.add('px_cairn', G - 6, side * (jamb + 3.4), { ...PEAK, s: 1.3, jitter: 0.2 });
    c.add('hx_tower', G + 13, side * (jamb + 23), { ...FAR, face: 'front', s: 2, stretch: [0.7, 3, 0.7], y: -36.4, turn: side * 14 }); // (a needle of rock: the pack's turret drawn out thin, all of it but its point in the mountain)
  }

  // the peaks behind the crown, half as high again, in the gaps between the crags; none in the notch at the back, where the moon hangs
  for (let i = 0; i < 12; i++) {
    const th = 0.95 + (i * (2 * Math.PI - 1.9)) / 11;
    if (bearing(th) > Math.PI - 0.34) continue;
    const [a, cc] = at(th, ring + 12.5 + (i % 2) * 3);
    c.add('hx_mountain', a, cc, { ...FAR, face: 'out', s: 3.0 + (i % 3) * 0.4, y: -5.5, turn: i * 31, stretch: [1, 1.08 + (i % 2) * 0.12, 1] });
  }
  // the slopes of ice beyond them: needles in threes, the middle one the tallest, shooting up into the black
  for (let i = 0; i < 9; i++) {
    const th = 0.78 + (i * (2 * Math.PI - 1.56)) / 8;
    const [a, cc] = at(th, ring + 21 + (i % 3) * 2);
    for (const [k, d] of [-1, 0, 1].entries()) c.add('px_shard', a - Math.sin(th) * d * 3.2, cc + Math.cos(th) * d * 3.2, { ...ICE, face: 'out', s: d === 0 ? 5.6 + (i % 3) * 0.5 : 3.4 + ((i + k) % 2) * 0.7, y: -4, turn: i * 40 + k * 55 });
  }

  // the ring of carved stones about the fight, three heights; the gods' dance runs from one to the next
  const N = 11;
  const dance: V3[] = [];
  for (let i = 0; i < N; i++) {
    const th = (i + 0.5) * ((2 * Math.PI) / N);
    const [a, cc, tall] = [Math.cos(th) * (c.R + 6.2), Math.sin(th) * (c.R + 6.2), 8 + (i % 3) * 2.4];
    c.add('px_monolith', a, cc, { ...CARVED, height: tall, s: 0.9, dye: { glow: [0.72, 0.76, 0.95] } });
    dance.push(sky(c, a, cc, tall + 0.4));
  }
  // the summit's own stones and ice between the dance and the crags: a cairn, boulders, a tooth of ice, by turns
  for (let i = 0; i < 22; i++) {
    const th = (i + 0.4) * ((2 * Math.PI) / 22);
    if (bearing(th) < 0.45) continue;
    const [a, cc] = at(th, c.R + 8.4 + (i % 3) * 1.1);
    if (within(c, a, cc, 2.6)) continue; // (in a crag's foot)
    if (i % 4 === 0) c.add('px_cairn', a, cc, { ...PEAK, s: 1.6 + (i % 2) * 0.5, jitter: 0.6, turn: i * 47 });
    else if (i % 4 === 2) c.add('px_shard', a, cc, { ...ICE, s: 0.7 + (i % 3) * 0.25, jitter: 0.6, turn: i * 47 });
    else c.add(`st_rock_${[1, 3, 4, 5][((i - 1) / 2) % 4]}`, a, cc, { ...PEAK, s: 2.6 + (i % 3) * 0.7, jitter: 1, turn: i * 47 });
  }

  // four spires of twisted stone, taller than the peaks they stand in, at the sides and the back's corners: the storm falls on them
  const rods: V3[] = [];
  for (const th of [Math.PI * 0.52, Math.PI * 0.8, Math.PI * 1.2, Math.PI * 1.48]) {
    const [a, cc] = at(th, c.R + 17);
    c.add('px_spire', a, cc, { ...CARVED, height: SPIRE, s: 1.7 });
    rods.push(sky(c, a, cc, SPIRE));
  }

  // the symbol, fifty cubits wide, graven in the naked rock where the fight is: dark cuts, walked over
  for (const [a, cc, len, wide, deg] of SYMBOL) c.add('tp_floor', a, cc, { ...CUT, face: 'front', turn: deg, stretch: [len / 2.4, 1, wide / 2.4], walk: true });

  // at the back, under the notch: the hexagonal floor the gods of earth dance on, and over it the moon gone dark, a thread of light about its rim
  const back = -(ring + MOON.a);
  c.add('px_dais', -ring, 0, { ...CARVED, face: 'front', s: 1.7, y: STAGE - 1.6, walk: true, dye: { glow: [0.5, 0.52, 0.62] } }); // (2026-12-22: laid across the back crag's two peaks: it was on the ground, inside the crag)
  // (2026-12-12, render/lore/shapesHatheg.ts: the moon as Barzai saw it last, a black disc with a thread of light about its rim, its corona in two layers turning against one another)
  c.built('hk_eclipse', back, 0, { face: 'front', size: [MOON.s / 0.76, 0.6, MOON.y * 2] });
  const moon = sky(c, back, 0, MOON.y);
  // "Merciful gods of earth, I am falling into the sky!": from the floor the gods dance on to the dark moon, the stones and the ice of the summit torn loose and rising, each turning
  // slowly about the column's axis and the higher the wider; among them the wise man himself, his robe and beard streaming back at the earth
  const FALL = 19;
  for (let i = 0; i < FALL; i++) {
    const t = 0.04 + (i / (FALL - 1)) * 0.86;
    const ice = i % 3 === 1;
    c.built('hk_skystone', -ring + t * (back + ring), 0, { y: STAGE + 0.6 + t * (MOON.y - MOON.s - STAGE - 2.9), size: [1.6 + 6.4 * t, 1, (ice ? 1.4 : 2.4) * (1.25 - 0.55 * t)], v: ice ? 1 : 0, turn: i * 137, tint: PEAK.tint });
  }
  c.built('hk_barzai', -ring + 0.8 * (back + ring), 0, { y: STAGE + 0.6 + 0.8 * (MOON.y - MOON.s - STAGE - 2.9), size: [3.4, 0.5, 2.4], turn: 70 });

  // the ships of cloud the gods of earth come in, riding the banks beyond the crags at either hand
  const ships = [[-14, ring + 17, 23, 2.3, 24], [10, -(ring + 19), 29, 1.9, -38]] as const;
  for (const [a, cc, y, s, turn] of ships) {
    c.add('px_hull', a, cc, { y, s, face: 'front', turn, dye: { wood: [0.74, 0.76, 0.88] }, keep: 0.1, walk: true });
    c.emit({ at: [a, cc], y: [y - 3, y + 2], r: 11 * (s / 2), rate: 3.4, life: [7, 11], size: [7, 12], grow: 1.3, colour: CLOUD, alpha: 0.2, drift: 0.3, flow: { x: -0.3, z: 0.2 }, shape: 'wisp', reach: 150 });
  }

  // cloud on the summit's floor, and in banks beyond the crags; the mist the gods come in, thickest under the moon; what clings to the spires' points
  c.emit({ at: [0, 0], y: [0.2, 2.4], r: c.R + 4, rate: 7, life: [6, 10], size: [3.4, 6], grow: 1.5, colour: CLOUD, alpha: 0.14, drift: 0.5, flow: { x: 0.6, z: 0.4 }, shape: 'wisp', reach: 110 });
  for (let i = 0; i < 6; i++) {
    const th = ((i + 0.5) * 2 * Math.PI) / 6;
    c.emit({ at: at(th, ring + 12), y: [4, 16], r: 9, rate: 2.4, life: [8, 13], size: [8, 14], grow: 1.3, colour: [0.74, 0.76, 0.9], alpha: 0.13, drift: 0.4, flow: { x: -0.4, z: 0.3 }, shape: 'wisp', reach: 140 });
  }
  c.emit({ at: [-ring, 0], y: [STAGE, STAGE + 5], r: 6, rate: 4, life: [5, 8], size: [2.4, 4.4], grow: 1.5, colour: [0.82, 0.84, 0.98], alpha: 0.2, rise: 0.3, drift: 0.4, shape: 'wisp', reach: 110 });
  c.emit({ at: [back + 2, 0], y: [MOON.y - MOON.s - 1, MOON.y + MOON.s + 1], r: MOON.s + 1, rate: 5, life: [3, 5], size: [0.14, 0.26], colour: [0.85, 0.88, 1], alpha: 0.9, rise: 0.1, drift: 0.6, shape: 'spark', glow: true, reach: 170 });
  for (const tip of rods) {
    const [a, cc] = [(tip.x - c.s.x) * c.f.x + (tip.z - c.s.z) * c.f.z, (tip.x - c.s.x) * c.l.x + (tip.z - c.s.z) * c.l.z];
    c.emit({ at: [a, cc], y: [SPIRE - 0.5, SPIRE + 0.4], r: 0.3, rate: 5, life: [0.6, 1.2], size: [0.15, 0.3], grow: 0.4, colour: [0.75, 0.82, 1], alpha: 0.9, drift: 0.9, shape: 'spark', glow: true, reach: 130 });
  }

  // the dance: a light runs from one carved stone's top to the next about the ring, and ends in the dark moon
  const puff = { shape: 'ring', count: 2, size: [0.8, 1.2], life: [0.9, 1.4], colour: LIGHT, alpha: 0.8, glow: true } as const;
  const signals = [{ kind: 'chase', at: dance, every: [9, 16], step: 0.28, thread: LIGHT, core: [1, 1, 1], width: 0.22, puff, last: { ...puff, shape: 'spark', count: 40, size: [0.15, 0.3], life: [1, 2], spread: 5, rise: 1.2, at: moon } }] as const;
  return { outline: polar((th) => (bearing(th) < 0.01 ? G : ring + 0.5), 36).map(([a, cc], i) => (i === 0 ? [G, 0] : [a, cc]) as [number, number]), ahead: G, outer: 26, rods, signals, fogHeight: 5 };
};

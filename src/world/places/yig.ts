/**
 * The serpent mound of Yig ("The Curse of Yig" and "The Mound"; round 71's coil and round 75's ground, built on 2026-11-28 toward the tales). What the text says and what stands for it:
 * "Yig, the snake-god of the central plains tribes ... the Father of Serpents": the wall is the ridged body of an enormous serpent lying in a ring, its head at the gate a jaw of fangs (the round's own image), and behind it, on
 *   the greatest of the mounds, a stone cobra twenty-four metres high rears over the court (Animex's snake statue, drawn out): the god himself, seen from the road over the coil;
 * the Mound of the second tale, "a lone huge mound" on the Oklahoma plain, and the country of mounds about it: the tumuli stand against the coil's far side all round (they were drifts laid so low they did not show);
 * "the tom-toms in the Pawnee, Wichita, and Caddo country pounded ceaselessly week in and week out in August, September, and October" to drive him off in the autumn: six great drums stand about the court between the pits;
 * the medicine-men's "rattles and whistles", the offerings of the rites: the shrine in the coil on its plateau, four columns and a beam, the lesser cobra on its post, masks, bones, braziers, and the four pits of what was given;
 * Walker and Audrey Davis's one-room cabin with its stone chimney, and their wagon: the cabin of boards stands by the road before the jaw with its chimney, the wagon is in the court where it was left.
 * K'n-yan's blue light and the shrines of Tulu beside Yig's are not shown: the place keeps the game's few colours. The fog is held low so the coil shows over it. Pure: no Three.js.
 */

import { HOUSE, type House } from '../../data/arenaHouses';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { bearing, column, polar, wallAbout } from './common';
import { shaped, type TerraceSpec } from './water';

const UP = 1.0; // metres: the shrine's plateau
const DOWN = -1.1; // metres: the pits

const SCALE: Put = { tint: [0.76, 0.72, 0.58], keep: 0.55 }; // (2027-01-02: a third paler, so that the roof's light shows its scales and it is a body and no black bank)
const SAND: Put = { tint: [0.78, 0.66, 0.46], keep: 0.4 };

export const yig: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const near = (th: number): number => Math.cos(bearing(th) / 2) ** 6;
  const r = (th: number): number => G - 5 + 5 * near(th) + 3.2 * Math.sin(5 * th) * (1 - near(th));
  const pts = polar(r, 40);
  const gate = h.gate.width / 2 + 0.7;
  const [b, w] = [-r(Math.PI) + 3.4, 7]; // the shrine's floor's back edge; its half-breadth

  // the ground: the plateau under the shrine, and a pit sunk where the coil swells (a radial 6 m by a tangential 6.4 m, at radius 32.5 about where its body stands furthest)
  const pit = (th: number): TerraceSpec => {
    const [u, v] = [[Math.cos(th), Math.sin(th)], [-Math.sin(th), Math.cos(th)]] as const;
    const at = (k: number, l: number): [number, number] => [u[0] * (32.5 + k) + v[0] * l, u[1] * (32.5 + k) + v[1] * l];
    return { pts: [at(-3, -3.2), at(-3, 3.2), at(3, 3.2), at(3, -3.2)], rise: DOWN, blend: 1.8 };
  };
  const pits = [0.314, 1.571, 4.084, 5.341];
  const ground = shaped(c, [], [{ pts: [[b - 0.6, -w - 0.6], [b - 0.6, w + 0.6], [b + 5.6, w + 0.6], [b + 5.6, -w - 0.6]], rise: UP, blend: 2.4 }, ...pits.map(pit)]);

  // the body, sunk a little into the ground, and the dunes it has gathered on its far side
  wallAbout(c, 'px_serpent', pts, gate, { ...SCALE, y: -0.55, lap: 0.5 });
  for (const [i, th] of [0.7, 1.35, 2.0, 2.7, 3.4, 4.1, 4.9, 5.6].entries()) c.add('px_dune', Math.cos(th) * (r(th) + 14), Math.sin(th) * (r(th) + 14), { ...SAND, tint: [0.56, 0.48, 0.34], face: 'out', s: 1.1 + (i % 3) * 0.2, stretch: [1, 1.9, 1] }); // (the mounds: they stand, a body does not walk through them)

  // the Mound, the greatest of them, behind the coil, and Yig reared on it over the court
  const back = -r(Math.PI);
  c.add('px_dune', back - 19, 0, { ...SAND, tint: [0.56, 0.48, 0.34], face: 'front', stretch: [38 / 12, 10 / 3, 28 / 8] });
  // (2026-12-12: the Animex cobra that reared here was Asia's hooded snake; the plains' Father of Serpents is a rattler, built in code: render/lore/shapesYig.ts)
  c.built('yig_father', back - 18, 0, { face: 'front', s: 1.15, y: 8.6, tint: [0.78, 0.5, 0.36], glow: 'green' });

  // the medicine-men's poles about the court, between the drums and the pits: gourd rattles, feathers and shed skins on thongs from each bar
  for (const deg of [36, 72, 110, 142, -36, -72, -110, -142]) c.built('yig_pole', Math.cos((deg * Math.PI) / 180) * 30.5, Math.sin((deg * Math.PI) / 180) * 30.5, { face: 'in', s: 0.95 + ((deg + 360) % 3) * 0.05 });
  // the dens of his children in the red rock: two at the coil's foot in the court, four outside it between the mounds
  for (const th of [Math.PI * 0.89, -Math.PI * 0.89]) c.built('yig_den', Math.cos(th) * (r(th) - 4.2), Math.sin(th) * (r(th) - 4.2), { face: 'in', s: 1.1 });
  for (const [i, th] of [1.02, 1.68, 2.35, 3.75, 4.5, 5.25].entries()) c.built('yig_den', Math.cos(th) * (r(th) + 8), Math.sin(th) * (r(th) + 8), { face: 'in', s: 1.2 + (i % 3) * 0.25, turn: i * 37, ground: true });
  // the settlers' corn, cut and stood in shocks in the field beyond the cabin; and four shocks left at the shrine's foot, for him, as the old people left them
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) c.built('yig_stook', G + 9 + i * 3.4 + (j % 2) * 1.1, 15 + j * 3.6, { s: 0.9 + ((i * 7 + j * 3) % 5) * 0.06, turn: i * 61 + j * 23, ground: true });

  // the tom-toms of the autumn rites, about the court between the pits
  for (const deg of [54, 130, 155, -155, -90, -20]) c.add('px_drum', Math.cos((deg * Math.PI) / 180) * 29, Math.sin((deg * Math.PI) / 180) * 29, { tint: [0.34, 0.28, 0.2], keep: 0.4, dye: { cloth: [0.56, 0.47, 0.33] }, s: 0.9, round: true, turn: deg });

  // the settlers' cabin by the road before the jaw: one room of boards, a plank roof, a stone chimney at its end
  const [ca, cc0, cw, cd] = [G + 6, 27, 3, 2.5];
  const boards: Put = { tint: [0.36, 0.3, 0.24], keep: 0.3 };
  for (const side of [-1, 1]) {
    c.run('fh_wall', [ca - cw, cc0 + side * cd], [ca + cw, cc0 + side * cd], boards);
    c.run('fh_wall', [ca + side * cw, cc0 - cd], [ca + side * cw, cc0 + cd], boards);
  }
  c.run('fh_floor', [ca, cc0 - cd - 0.4], [ca, cc0 + cd + 0.4], { y: 3.5, stretch: [1, 1, 2 * cw + 0.8], length: 2, walk: true });
  c.add('px_chimney', ca, cc0 + cd + 0.9, { ...SAND, keep: 0.3, height: 6, s: 0.6 });
  c.built('yig_den', ca + 4.6, cc0 - 6, { face: 'in', s: 0.8, turn: 40, ground: true }); // the rocks by the cabin where Audrey Davis killed the brood of young rattlers with her spade

  // the head: two arms of the body flaring from the gate, fangs along the inside of each, a great tooth either side of the way in
  for (const side of [-1, 1]) {
    c.run('px_serpent', [G + 0.4, side * (gate + 0.5)], [G + 13, side * (gate + 10)], { ...SCALE, y: -0.5, s: 0.8, lap: 0.4 });
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.7) / 5.4;
      c.add('px_fang', G + 0.4 + 12.6 * t, side * (gate + 0.5 + 9.5 * t - 2.1), { tint: [0.85, 0.82, 0.7], keep: 0.9, face: 'front', turn: side * -25, s: 1.1 + (i % 2) * 0.4 });
    }
    c.add('px_fang_big', G + 0.2, side * (gate + 2.1), { tint: [0.85, 0.82, 0.7], keep: 0.9, face: 'front', turn: side * 90, s: 1.15 });
    const top = column(c, G, side * (h.gate.width / 2 + 1.15), 2, { ...SAND, s: 1.05 });
    c.add('px_brazier', G, side * (h.gate.width / 2 + 1.15), { y: top, s: 1.1, tint: [0.4, 0.34, 0.28], keep: 0.5, lit: 'fire', walk: true });
    // a fire on the ground before either arm, where whoever brings him something passes: its light goes up over the fangs, the scales and the eye, and the jaw is seen for one from the road (2027-01-02: the
    // gate was one dark mass, for the bowls on its pillars burn ten metres over it)
    c.add('px_brazier', G + 11.2, side * (gate + 5.6), { s: 0.9, tint: [0.4, 0.34, 0.28], keep: 0.5, lit: 'fire' });
    // its two eyes, each in its orbit of scales (2027-01-02: a ball of yellow stone, which the roof's light turned into a flat green disc; render/lore/shapesYig.ts)
    c.built('yig_eye', G + 13.2, side * (gate + 10.1), { face: 'front', turn: side * -14, y: 1.75, tint: [0.76, 0.72, 0.58], v: side > 0 ? 0 : 1, walk: true });
  }

  // the shrine in the coil: a raised floor, stairs from the court, four columns and a beam, a totem of masks, bones and a brazier
  c.add('tp_floor', b + 3.2, 0, { ...SAND, stretch: [(w * 2) / 2.4, 0.4, 2.67], face: 'front', y: UP, floor: UP, walk: true }); // (a floor of flags laid on the plateau; 2026-12-22: its face a hand's breadth proud of it, not a centimetre under)
  for (const [a, cc] of [[b + 0.9, -w + 0.9], [b + 0.9, w - 0.9], [b + 5.5, -w + 0.9], [b + 5.5, w - 0.9]] as const) column(c, a, cc, 1, { ...SAND, y: UP, s: 0.9 });
  c.run('tp_beam', [b + 0.9, -w + 0.4], [b + 0.9, w - 0.4], { ...SAND, y: 5.0 + UP });
  c.run('tp_beam', [b + 5.5, -w + 0.4], [b + 5.5, w - 0.4], { ...SAND, y: 5.0 + UP });
  c.add('yg_snake', b + 3.2, 0, { ...SAND, y: UP, face: 'front', keep: 0.5, s: 0.85 }); // the totem: the stone cobra coiled on its post, its hood raised to the court
  for (const side of [-1, 1]) c.add('px_mask', b + 1.4, side * 4.8, { y: 3.4 + UP, face: 'front', s: 1.5, tint: [0.88, 0.8, 0.55], keep: 0.7, walk: true });
  for (const side of [-1, 1]) {
    c.add('px_brazier', b + 4.6, side * 4.2, { y: UP, tint: [0.4, 0.34, 0.28], keep: 0.5, s: 1.3, lit: 'fire' });
    c.add('tp_flag_stars', b + 1.4, side * 3.2, { y: 2.4 + UP, face: 'front', s: 1.3, walk: true });
    c.add('bn_pile_skull', b + 5.2, side * 1.9, { y: UP, floor: UP, s: 1.4, jitter: 0.3, walk: true });
  }
  for (const side of [-1, 1]) for (const dc of [6.2, 8.6]) c.built('yig_stook', b + 6.6, side * dc, { s: 0.85, turn: dc * 40 });
  for (const [a, cc] of [[b + 3.4, 5.2], [b + 2.2, -5.2], [b + 4.6, 0.6]] as const) c.add('bn_ribcage', a, cc, { y: UP, floor: UP, s: 1.6, jitter: 0.5, face: 'front', turn: a * 31, walk: true });
  // the pits: what was given to him, thrown down: a heap of skulls, a ribcage, a spine, and a fang that was left standing
  for (const [i, th] of pits.entries()) {
    const at = (k: number, l: number): [number, number] => [Math.cos(th) * (32.5 + k) - Math.sin(th) * l, Math.sin(th) * (32.5 + k) + Math.cos(th) * l];
    c.add('bn_pile_skull', ...at(0.6, 0.8), { y: DOWN, floor: DOWN, s: 1.7, jitter: 0.5, walk: true });
    c.add('bn_ribcage', ...at(-1.2, -1.4), { y: DOWN, floor: DOWN, s: 1.8, jitter: 0.4, turn: i * 70, walk: true });
    c.add(i % 2 ? 'bn_spine' : 'bn_leg', ...at(1.4, -1.6), { y: DOWN, floor: DOWN, s: 1.8, jitter: 0.3, turn: i * 41, walk: true });
    c.add('px_fang', ...at(-0.4, 1.8), { tint: [0.85, 0.82, 0.7], keep: 0.9, y: DOWN - 0.1, s: 0.9, turn: i * 90 }); // (2026-11-27: a fang stands: it was walked through)
  }
  const out = b + 9.6; // the court before the shrine: bones where they were left, the settlers' wagon
  for (const [i, [a, cc]] of ([[out, -9.4], [out + 3, 11], [out + 1.4, 3], [out + 6, -3]] as const).entries()) c.add(i % 2 ? 'bn_spine' : 'bn_leg', a, cc, { s: 1.6, jitter: 1, face: 'front', turn: i * 49, walk: true });
  c.add('rn_cart', out + 4, -14.5, { yaw: 2.2, s: 1.2, tint: [0.4, 0.34, 0.28], keep: 0.5 });
  c.add('rn_barrel', out + 4.8, -17.3, { s: 1.3, jitter: 0.4, tint: [0.4, 0.34, 0.28], keep: 0.5 });

  // what stirs: dust walking along the ground, embers at the braziers, a thin dust let fall from under the head's eyes
  c.emit({ at: [-r(Math.PI) + 6, -14], to: [G - 12, -14], y: [0.2, 2.2], rate: 3.4, life: [4, 7], size: [1.6, 2.8], grow: 1.4, colour: [0.74, 0.6, 0.4], alpha: 0.2, drift: 0.3, flow: { x: 0.9, z: 0.2 }, shape: 'wisp', reach: 100 });
  c.emit({ at: [b + 4.6, -4.2], to: [b + 4.6, 4.2], y: [1.6, 3.4], rate: 2.6, life: [2, 3.6], size: [0.1, 0.16], colour: [1, 0.6, 0.25], alpha: 0.9, rise: 0.8, drift: 0.3, shape: 'spark', glow: true, reach: 90 });
  c.emit({ at: [0, 0], y: [2.5, 4.6], r: 31, rate: 0.7, life: [5, 8], size: [0.16, 0.26], colour: [0.86, 0.84, 0.78], end: [0.5, 0.16, 0.12], alpha: 0.8, drift: 0.5, flow: { x: 0.6, z: 0.2 }, shape: 'feather', reach: 90 }); // a feather off the poles, now and then, on the dry wind
  for (const side of [-1, 1]) c.emit({ at: [G + 13.5, side * (gate + 10.2)], y: [1.1, 1.7], r: 0.6, rate: 1.1, life: [2, 3.5], size: [0.4, 0.8], grow: 1.5, colour: [0.56, 0.48, 0.36], alpha: 0.16, rise: -0.25, shape: 'wisp', reach: 60 });
  return { outline: pts, ahead: G, outer: 24, fogHeight: 3.6, ...ground };
};

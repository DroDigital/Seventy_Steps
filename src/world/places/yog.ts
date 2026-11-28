/**
 * The precinct of the Gate (round 71's seven walls of crystal and ring of arches and round 75's armillaries, helices and current kept; docs/BOSS_PLACES.md). The text's own: "Yog-Sothoth
 * knows the gate. Yog-Sothoth is the gate. Yog-Sothoth is the key and guardian of the gate. Past, present, future, all are one in Yog-Sothoth" and the hill-top where it is called, "the
 * great rings of rough-hewn stone columns" about "the table-like rock" (The Dunwich Horror); the thing itself "only a congeries of iridescent globes, yet stupendous in its malign
 * suggestiveness" (The Horror in the Museum); and beyond the Ultimate Gate no place at all (Through the Gates of the Silver Key). So: the Gate is the god and stands at the back of the
 * court, three great rings of light about one middle, each turned from the last (what was, is and will be, one), and in them the congeries, one great globe and a score of lesser heaped
 * about it at heights no frame holds, some let go into the air over the court and beyond the walls; under it a floor of no colour, and before it the table-like rock. About the fight a
 * ring of rough standing stones, as on the hill; outside them the game's arches, each opening on the next and none on anything, with a helix of twisted crystal between; then the seven
 * walls of crystal, banks of prisms that rise from the gate round to the back, a shard over each corner. The crystal, the arches and the armillaries are the game's: the text gives the
 * Gate no precinct. Now and then a light passes from arch to arch round the court and into the rings, where the globes flare. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { HOUSE, type House } from '../../data/arenaHouses';
import { MODEL_INFO } from '../../data/models/index';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { bearing, sky } from './common';

const CRYSTAL: Put = { tint: [0.66, 0.72, 0.96], keep: 0.35 };
const ROUGH: Put = { tint: [0.34, 0.34, 0.4], keep: 0.5 }; // the hill's stones: no crystal
const STONES = ['nt_menhir_a', 'nt_menhir_c', 'nt_menhir_d', 'nt_menhir_c', 'nt_menhir_b'] as const;
/** The globes' sheens: pale, each leaning its own way (iridescent, none of them a colour). */
const SHEEN = [[0.78, 0.84, 1], [0.86, 0.78, 1], [0.78, 0.94, 0.92], [0.94, 0.86, 0.96], [0.84, 0.86, 1]] as const;
/** The lesser globes of the congeries about the great one: metres along the front and to the left of the Gate's middle, metres up, and scale. */
const HEAP = [[0.6, -5.2, 3.2, 1.5], [1.4, 4.6, 2.6, 1.2], [-0.8, 7.6, 7.4, 0.9], [0.4, -8.4, 9.2, 1.1], [1.8, 2.2, 14.6, 1.3], [-1.2, -3.4, 16.4, 0.8], [0.2, 6.2, 17.8, 1.0], [2.4, -6.6, 13.2, 0.7],
  [3.2, 0.8, 4.4, 0.8], [-0.4, -10.6, 4.8, 0.7], [0.8, 10.2, 12.2, 0.6], [2.8, -1.8, 20.6, 0.9], [4.6, 5.4, 9.8, 0.5], [5.2, -4.2, 7.2, 0.6]] as const;

export const yog: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const gate = h.gate.width / 2 + 0.9;
  const circ = G / Math.cos(Math.PI / 7);
  const verts: [number, number][] = Array.from({ length: 7 }, (_, k) => { const th = (Math.PI / 7) * (2 * k + 1); return [Math.cos(th) * circ, Math.sin(th) * circ]; });
  const outline = verts.map(([a, cc]) => [a, cc] as [number, number]);
  // the vertices run from the front's left corner round to its right, so the front is the edge between the last and the first

  // the walls: banks of prisms, each side in a row, rising from 8 m by the gate to 17 at the back, a gap of the gate's width in the front
  let n = 0;
  const hw = h.gate.width / 2;
  for (const side of [-1, 1]) c.add('px_prism', G, side * (hw + 2.4), { ...CRYSTAL, s: 1.7, height: 11, face: 'front' }); // (square to the way, its edge stands on the seal's: the opening is no wider than the door)
  for (let k = 0; k < 7; k++) {
    const [p, q] = [verts[k]!, verts[(k + 1) % 7]!];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const count = Math.round(len / 4.4);
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const [a, cc] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      if (Math.abs(a - G) < 0.5 && Math.abs(cc) < hw + 5.5) continue; // the gate, and the prism either side of it, which is set by hand
      c.add('px_prism', a, cc, { ...CRYSTAL, s: 1.7, height: 8 + 5 * (bearing(Math.atan2(cc, a)) / Math.PI) ** 1.5 + ((n++ * 37) % 5), face: 'in', turn: n * 23 });
    }
  }
  for (const side of [-1, 1]) c.add('px_obelisk', G + 1.5, side * (gate + 4.4), { ...CRYSTAL, s: 2.1, face: 'front' });

  // a crystal at each corner of the walls, standing over them: the back's the tallest
  for (const [k, [a, cc]] of verts.entries()) c.add('px_shard', a * 0.95, cc * 0.95, { ...CRYSTAL, height: 17 + 12 * (bearing(Math.atan2(cc, a)) / Math.PI) ** 2 + (k % 3) * 2, s: 1.5, keep: 0.6, face: 'in', turn: k * 51 });
  // and crystal grown at the walls' feet outside, at the corners that are not the gate's (the same matter as the walls; the game's, as they are)
  for (const [k, [a, cc]] of verts.entries()) if (k > 0 && k < verts.length - 1) c.add(k % 2 ? 'wk_crystal' : 'wk_crystals', a * 1.12, cc * 1.12, { ...CRYSTAL, s: 0.9 + (k % 3) * 0.15, keep: 0.6, face: 'out', turn: k * 37 });
  // the armillaries either side of the way in, rings turned about one another
  for (const side of [-1, 1]) c.add('px_armillary', G - 12, side * 12, { tint: [0.72, 0.76, 1], keep: 0.7, s: 0.9, turn: side * 30 });

  // the hill's ring: rough-hewn standing stones about the fight, none across the way in nor before the Gate
  for (let i = 0; i < 16; i++) {
    const th = (i + 0.5) * ((2 * Math.PI) / 16);
    if (bearing(th) < 0.3 || bearing(th) > Math.PI - 0.3) continue;
    c.add(STONES[i % 5]!, Math.cos(th) * (c.R + 4.2), Math.sin(th) * (c.R + 4.2), { ...ROUGH, s: 1.05 + ((i * 3) % 4) * 0.12, face: 'in', turn: (i * 67) % 90 });
  }
  // a ring of arches outside the stones, each turned a little from the last, a helix of crystal between some; the light passes through the arches in turn
  const gateway: V3[] = [];
  for (let i = 0; i < 7; i++) {
    const th = (i + 1) * ((2 * Math.PI) / 7);
    if (bearing(th) < 0.5) continue;
    const [a, cc, k] = [Math.cos(th) * (c.R + 10.5), Math.sin(th) * (c.R + 10.5), 3.4 + (i % 3) * 0.5];
    c.add('rn_arch_goth', a, cc, { ...CRYSTAL, face: 'in', turn: i % 2 ? 25 : -25, s: k });
    gateway.push(sky(c, a, cc, MODEL_INFO.rn_arch_goth!.y1 * k + 0.6));
    const mid = th + Math.PI / 7;
    if (bearing(mid) > 0.5 && bearing(mid) < Math.PI - 0.5) c.add('px_helix', Math.cos(mid) * (c.R + 10.5), Math.sin(mid) * (c.R + 10.5), { tint: [0.74, 0.74, 1], keep: 0.8, s: 1.2, turn: i * 40, walk: false });
  }

  // the Gate, at the back: three rings of light about one middle, each turned from the last; the congeries of globes in them; the floor of no colour; the table-like rock before it
  const back = -c.R - 12.5;
  const mid = 12.2; // metres up: the rings' middle
  for (const [i, turn] of [0, 60, 120].entries()) c.add('px_ring', back, 0, { face: 'front', turn, s: 3.6, y: 0.7, tint: SHEEN[i]!, keep: 0.9 });
  c.add('px_sphere', back, 0, { y: mid - 3.4, s: 3.4, tint: SHEEN[0], keep: 0.9, walk: true, round: true });
  for (const [i, [a, cc, y, s]] of HEAP.entries()) c.add('px_sphere', back + a, cc, { y, s: s * 1.5, tint: SHEEN[(i + 1) % 5]!, keep: 0.9, walk: true, round: true });
  for (const [i, [a, cc, y, s]] of ([[-2.6, 4.8, 8.6, 1.5], [1.6, -5.4, 1.2, 1.3], [-1.8, -2.6, 19.2, 1.1], [3.8, 8.6, 0.6, 0.9]] as const).entries()) c.add('px_globes', back + a, cc, { y, s, tint: SHEEN[(i + 3) % 5]!, keep: 0.9, walk: true, round: true, turn: i * 77 });
  c.add('tp_floor', back, 0, { tint: [0, 0, 0.02], keep: 0, face: 'front', stretch: [20 / 2.4, 0.5, 16 / 2.4], y: 0.05, walk: true });
  c.add('nt_stone_flat', -c.R - 4.4, 0, { ...ROUGH, s: 2.5, stretch: [1.25, 0.62, 0.8], face: 'front', keep: 0.6 });
  // globes let go: over the court's corners and out beyond the walls, higher as they go
  for (let i = 0; i < 9; i++) {
    const th = Math.PI + (i - 4) * 0.56;
    const out = i % 2 ? G + 8 + (i % 3) * 3 : c.R + 13;
    if (bearing(th) < 0.7) continue;
    c.add(i % 4 === 1 ? 'px_globes' : 'px_sphere', Math.cos(th) * out, Math.sin(th) * out, { y: i % 2 ? 19 + (i % 4) * 4 : 12 + (i % 3) * 3.5, s: i % 2 ? 1.6 + (i % 3) * 0.5 : 0.9, tint: SHEEN[i % 5]!, keep: 0.9, walk: true, round: true });
  }

  c.emit({ at: [back, 0], y: [0.2, 24], r: 9, rate: 4.4, life: [4, 8], size: [0.22, 0.4], colour: [0.8, 0.78, 1], alpha: 0.85, rise: 1.4, drift: 0.5, shape: 'rune', glow: true, spin: 0.4, reach: 140 });
  c.emit({ at: [back, 0], y: [7, 16], r: 4, rate: 2, life: [3, 5], size: [1.6, 3], grow: 1.5, colour: [0.55, 0.5, 0.9], alpha: 0.2, shape: 'wisp', glow: true, reach: 140 });
  c.emit({ at: [back + 1, 0], y: [2, 20], r: 8, rate: 1.6, life: [3, 6], size: [0.5, 0.9], grow: 1.2, colour: [0.84, 0.86, 1], alpha: 0.5, rise: 0.6, drift: 0.3, shape: 'bubble', glow: true, reach: 140 });
  for (let i = 0; i < 6; i++) {
    const th = ((i + 0.5) * 2 * Math.PI) / 6 + 0.1;
    if (bearing(th) < 0.5) continue;
    c.emit({ at: [Math.cos(th) * (G - 8), Math.sin(th) * (G - 8)], y: [0.2, 1.6], r: 6, rate: 1.6, life: [5, 8], size: [2.4, 4], grow: 1.4, colour: [0.5, 0.5, 0.78], alpha: 0.14, drift: 0.3, flow: { x: 0.4, z: -0.3 }, shape: 'wisp', reach: 120 });
  }

  // the Gate's current: a light passes through each arch in turn, round the court, and the globes at the back take it
  const flare = { shape: 'rune', count: 3, size: [0.35, 0.55], life: [1.2, 1.9], colour: [0.8, 0.78, 1], alpha: 0.9, rise: 0.8, spread: 1.4, glow: true, spin: 0.6 } as const;
  const signals = [{ kind: 'chase', at: gateway, every: [10, 17], step: 0.45, thread: [0.62, 0.66, 1], core: [1, 1, 1], width: 0.3, puff: flare, last: { ...flare, shape: 'spark', count: 60, size: [0.15, 0.3], life: [1.2, 2.4], spread: 8, rise: 1.4, at: sky(c, back, 0, mid) } }] as const;
  return { outline, ahead: G, outer: 12, signals, fogHeight: 5 };
};

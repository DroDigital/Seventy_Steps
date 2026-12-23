/**
 * The precinct of the Gate (round 71's seven walls of crystal and ring of arches and round 75's armillaries, helices and current kept; docs/BOSS_PLACES.md). The text's own: "Yog-Sothoth
 * knows the gate. Yog-Sothoth is the gate. Yog-Sothoth is the key and guardian of the gate. Past, present, future, all are one in Yog-Sothoth" and the hill-top where it is called, "the
 * great rings of rough-hewn stone columns" about "the table-like rock" (The Dunwich Horror); the thing itself "only a congeries of iridescent globes, yet stupendous in its malign
 * suggestiveness" (The Horror in the Museum); and beyond the Ultimate Gate no place at all (Through the Gates of the Silver Key). So: the Gate is the god and stands at the back of the
 * court, three great rings of light about one middle, each tumbling on its own axis (what was, is and will be, one), and in them the congeries, one great globe of oil-bright film
 * and thirty lesser in four groups, each group wheeling about the middle on its own axis, the whole lit from within (`yog_rings`, `yog_congeries`, 2026-12-12); globes let go into
 * the air over the court and beyond the walls turn as they drift (`yog_globe`), and one hangs in each arch; the silver key, its bow three knotted rings, turns slowly on end at the
 * foot of the Gate (`yog_key`); under it a floor of no colour, and before it the table-like rock. About the fight a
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
    for (let i = 0; i < count; i++) { // (2026-12-22: the last of a side is the first of the next: at every corner two stood one in the other)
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
  for (const [k, [a, cc]] of verts.entries()) if (k > 0 && k < verts.length - 1) c.add(k % 2 ? 'wk_crystal' : 'wk_crystals', a * 1.12, cc * 1.12, { ...CRYSTAL, dye: { glow: [0.34, 0.46, 0.66] }, s: 0.9 + (k % 3) * 0.15, keep: 0.1, face: 'out', turn: k * 37 });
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
    c.built('yog_globe', a, cc, { y: MODEL_INFO.rn_arch_goth!.y1 * k * 0.42, size: [0.85, 0.85, 1.7], v: i % 3 === 1 ? 1 : 0 }); // a globe let go in each arch's opening, which opens on nothing
    const mid = th + Math.PI / 7;
    if (bearing(mid) > 0.5 && bearing(mid) < Math.PI - 0.5) c.add('px_helix', Math.cos(mid) * (c.R + 10.5), Math.sin(mid) * (c.R + 10.5), { tint: [0.74, 0.74, 1], keep: 0.8, s: 1.2, turn: i * 40, walk: false });
  }

  // the Gate, at the back: three rings of what was, is and will be, turning through one another about one middle; in them the congeries,
  // a great globe and twenty-nine lesser in four heaps that wheel about it each on its own axis (render/lore/placesEYog.ts); the floor of
  // no colour under it; before it the table-like rock, and stood in the rock as in a lock the silver key, turning
  const back = -c.R - 12.5;
  const mid = 12.2; // metres up: the rings' middle
  c.built('yog_rings', back, 0, { face: 'front', size: [10.2, 10.2, mid * 2] });
  c.built('yog_congeries', back, 0, { face: 'front', size: [8.6, 8.6, mid * 2], turn: 30 });
  c.add('tp_floor', back, 0, { tint: [0, 0, 0.02], keep: 0, face: 'front', stretch: [20 / 2.4, 0.5, 16 / 2.4], y: 0.05, walk: true });
  c.add('nt_stone_flat', -c.R - 4.4, 0, { ...ROUGH, s: 2.5, stretch: [1.25, 0.62, 0.8], face: 'front', keep: 0.6 });
  c.built('yog_key', -c.R - 4.4, 0, { face: 'front', y: -1.2, size: [1.5, 0.4, 10.5], tint: [0.66, 0.68, 0.74] });
  // globes let go: over the court's corners and out beyond the walls, higher as they go, each turning and bobbing on its own; a few lit
  for (let i = 0; i < 9; i++) {
    const th = Math.PI + (i - 4) * 0.56;
    const out = i % 2 ? G + 8 + (i % 3) * 3 : c.R + 13;
    if (bearing(th) < 0.7) continue;
    const r = i % 2 ? 1.6 + (i % 3) * 0.5 : 0.9;
    c.built('yog_globe', Math.cos(th) * out, Math.sin(th) * out, { y: i % 2 ? 19 + (i % 4) * 4 : 12 + (i % 3) * 3.5, size: [r, r, r * 2], v: i % 4 === 1 ? 1 : 0, ...(i % 4 === 3 && { lit: 'sigil' as const }) });
  }
  for (const [i, [a, cc, y, r]] of ([[-2.6, 13.8, 7.6, 1.2], [1.6, -14.4, 4.2, 1.0], [3.8, 15.6, 16.4, 0.8], [-1.8, -13.2, 19.2, 1.3]] as const).entries()) c.built('yog_globe', back + a, cc, { y, size: [r, r, r * 2], v: i % 2 }); // (strays beside the rings)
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

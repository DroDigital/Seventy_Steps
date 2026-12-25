/**
 * The Ancient Ones on their pedestals, beyond the First Gate ("Through the Gates of the Silver Key", IV and V; round 71's hexagon of pale prisms kept as the wall a fight needs,
 * docs/BOSS_PLACES.md). The text's own: "an oddly curved line (neither semicircle, ellipse, parabola, nor hyperbola)" of pedestals "more nearly hexagonal than otherwise", each "surmounted
 * by cloaked, ill-defined Shapes" that wear "tall, uncertainly coloured mitres" and grasp "long sceptres whose carven heads bodied forth a grotesque and archaic mystery"; one pedestal
 * vacant, "taller than the rest, and at the centre of the oddly curved line"; the "cloudy, floor-like lower level"; the Guide's "quasi-sphere" of obscurely iridescent metal that pulses
 * with a light of no assignable colour while the Shapes sway; and, last, the Ultimate Gate, "a titan arch". So: nine pedestals stand behind the fight on an arc of a spiral that opens as
 * it goes, eight of them carrying a cloaked Shape with its mitre and its sceptre, the ninth and tallest, in the middle, bare; the sphere hangs before the bare one and takes the light
 * that runs from sceptre to sceptre along the line; and beyond the back wall the titan arch stands over everything, a dark with no colour in its opening and letters rising out of it.
 * The text gives the Shapes no number and the place no wall: eight, and the hexagon, are the game's. The older boundary of basalt outside, the avenue and the steps are round 71's; two of
 * round 75's barrels and stelae are left out among the basalt (the camp's dead are another tale's). Cloud lies on the floor; pale motes hang in stilled air. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { HOUSE, type House } from '../../data/arenaHouses';
import type { Seat } from '../enclosure';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { bearing, sky } from './common';

const PALE: Put = { tint: [0.82, 0.84, 0.9], keep: 0.5 };
const CLOAK: Put = { tint: [0.5, 0.5, 0.56], keep: 0.35 }; // "some neutral-coloured fabric"
const BASALT: Put = { tint: [0.24, 0.24, 0.28], keep: 0.5 };
const BASALTS = ['bs_mid', 'bs_a', 'bs_low', 'bs_b', 'bs_c'] as const;
const RAD = Math.PI / 180;
const SHAPES = 9; // the pedestals of the line: eight Shapes and the vacant one

export const ancients: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const gate = h.gate.width / 2 + 0.9;
  const circ = G / Math.cos(Math.PI / 6);
  const verts: [number, number][] = Array.from({ length: 6 }, (_, k) => [Math.cos((30 + 60 * k) * RAD) * circ, Math.sin((30 + 60 * k) * RAD) * circ]);

  // the six walls of prisms at one height; the corner prisms rise from the front's to the back's, where the Gate stands
  const CORNER = [12.5, 12.5, 15, 19, 19, 15]; // the corner each side begins at: the front's two, the sides', the back's
  for (let k = 0; k < 6; k++) {
    const [p, q] = [verts[(k + 5) % 6]!, verts[k]!]; // (the first side is the front's: from the right-hand corner to the left)
    const n = Math.round(circ / 4.2);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const [a, cc] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      if (k === 0 && Math.abs(cc) < gate + 2.2) continue;
      c.add('px_prism', a, cc, { ...PALE, s: 1.6, height: i === 0 ? CORNER[k]! : 7.2, y: (i % 2) * 0.05, face: 'in', turn: 30 }); // (2026-12-22: every other a finger higher: they lap, and their feet's tops were one plane)
    }
  }
  for (const side of [-1, 1]) c.add('px_prism', G, side * (h.gate.width / 2 + 2.4), { ...PALE, s: 1.6, height: 10.6, face: 'front' }); // tall flanking prisms framing the 9 m gate

  // the floor: hexagonal tiles laid edge to edge in the ring between the fight and the walls
  for (let j = -7; j <= 7; j++) {
    for (let i = -7; i <= 7; i++) {
      const [x, z] = [8 * i + (j % 2 ? 4 : 0), 6.93 * j];
      const d = Math.hypot(x, z);
      if (d < c.R + 5 || d > G - 6) continue;
      c.add('hx_tile', x, z, { ...PALE, face: 'front', y: -0.18, walk: true, keep: 0.4 });
    }
  }

  // the oddly curved line: nine hexagonal pedestals on an arc that opens as it goes (no conic), from the right of the back round to its left; a Shape on each but the middle one
  const chant: V3[] = [];
  const seats: Seat[] = []; // (where the Ancient One is drawn as its model, so are they: data/keepingTime.ts)
  const standsFor = 'ancient_ones';
  for (let i = 0; i < SHAPES; i++) {
    const t = i / (SHAPES - 1);
    const [th, r] = [(105 + 150 * t) * RAD, c.R + 5.4 + 6.2 * t ** 1.7];
    const [a, cc] = [Math.cos(th) * r, Math.sin(th) * r];
    const vacant = i === (SHAPES - 1) / 2;
    const top = vacant ? 6.6 : 4.4 + ((i * 5) % 3) * 0.25;
    c.add('px_prism', a, cc, { ...PALE, s: 1.5, height: top, face: 'in', keep: 0.6 });
    c.add('px_dais', a, cc, { ...PALE, s: 0.54, y: top - 0.2, face: 'in', turn: 90, keep: 0.6 }); // (its cornice: a hexagonal slab a little wider than the shaft)
    if (vacant) continue;
    // (2026-12-12: render/lore/shapesAncients.ts) the Shape itself, seated, its robe pooled on the cornice in folds, its hood with nothing to be made out in it, the tall
    // uncertainly coloured mitre in two leaves, and at its hand the long sceptre standing on the pedestal, its carven head a knot of horns about a stone that holds a light;
    // its head and mitre nod, slowly, in sleep, none in time with another. The Shapes are not of one height.
    const k = 1 + ((i * 3) % 4) * 0.05;
    const [W, H] = [1.3 * k, 5.6 * k];
    c.built('anc_shape', a, cc, { face: 'in', size: [W, 1.2 * k, H], y: top + 0.31, tint: CLOAK.tint, standsFor });
    const [ua, uc] = [-Math.cos(th), -Math.sin(th)]; // (its front, toward the centre)
    const [sa, sc] = [a + 0.92 * W * uc + 0.62 * W * ua, cc - 0.92 * W * ua + 0.62 * W * uc]; // where its sceptre stands
    const at = sky(c, a, cc, top + 0.31);
    seats.push({ of: standsFor, at, yaw: Math.atan2(c.s.x - at.x, c.s.z - at.z), size: 1.74 + ((i * 3) % 4) * 0.072 });
    chant.push(sky(c, sa, sc, top + 0.31 + H * 1.18 + 0.62));
  }
  // the quasi-sphere, hung before the vacant pedestal where the Guide held it
  const [qa, qy] = [-(c.R + 2.4), 6.2];
  c.built('anc_sphere', qa, 0, { face: 'in', size: [1.4, 1.4, 2.8], y: qy - 0.1 }); // (2026-12-12: not quite round, of a metal whose tone slides as it turns, seams of pale light on it; it turns and rides the air)

  // within the gate: two pairs of low prisms either side of the way in, and a tall one at four bearings of the front half (round 71's lattice)
  for (const [a, cc, tall] of [[G - 7, 8.4, 3.2], [G - 13, 10.4, 4.6]] as const) for (const side of [-1, 1]) c.add('px_prism', a, side * cc, { ...PALE, s: 1.1, height: tall, face: 'front', turn: 30 });
  for (const deg of [36, 72, 288, 324]) c.add('px_prism', Math.cos(deg * RAD) * (c.R + 8), Math.sin(deg * RAD) * (c.R + 8), { ...PALE, s: 1.25, height: deg % 72 ? 13 : 10, face: 'in', turn: 30 });

  // the Ultimate Gate: a titan arch beyond the back wall, the dark of no colour in its opening, a taller prism either side of it
  const back = -(G + 9.5);
  c.built('anc_gate', back - 1.5, 0, { face: 'front', size: [19, 3, 46], tint: PALE.tint }); // (2026-12-12: piers of coursed blocks, the great hand carved over the arch, broken rings of pale light turning in the dark of its opening; render/lore/shapesAncients.ts)
  for (const side of [-1, 1]) c.add('px_prism', back + 1, side * 17.5, { ...PALE, s: 2.2, height: 23, face: 'front', turn: 30 });

  // the older boundary outside: basalt columns in clusters, eroded, set about the precinct; a barrel and a star-cut stele among them, either side
  for (let i = 0; i < 24; i++) {
    const th = (i + 0.5) * ((2 * Math.PI) / 24);
    if (bearing(th) < 0.42 || bearing(th) > Math.PI - 0.45) continue; // (not across the way in, nor behind the arch)
    const r = circ + 7 + (i % 3) * 2.2;
    c.add(BASALTS[i % 5]!, Math.cos(th) * r, Math.sin(th) * r, { ...BASALT, face: 'in', turn: (i * 41) % 60, s: 1.1 + (i % 4) * 0.18, jitter: 1.2 });
  }
  for (const side of [-1, 1]) {
    c.add('px_barrel', Math.cos(1.9) * (circ + 3.4), side * Math.sin(1.9) * (circ + 3.4), { tint: [0.42, 0.46, 0.44], keep: 0.7, s: 0.9, turn: side * 31 });
    c.add('px_star', G + 17.5, side * 17, { ...PALE, dye: { glow: [0.16, 0.16, 0.3] }, face: 'front', s: 1.1 });
  }
  // the avenue from the gate: pairs of prisms, tiles down its middle, basalt standing beyond them
  for (let i = 0; i < 4; i++) {
    const a = G + 6 + i * 5;
    for (const side of [-1, 1]) c.add('px_prism', a, side * 6.4, { ...PALE, s: 1.1, height: 5.6 - i * 0.5, face: 'front', turn: 30 });
    c.add('hx_tile', a + 1.5, 0, { ...PALE, face: 'front', y: -0.18, walk: true, s: 0.7 }); // (from the threshold's last step on: 2026-12-22, the first lay through two of them)
  }
  for (const side of [-1, 1]) c.add('bs_b', G + 22, side * 11, { ...BASALT, face: 'front', turn: side * 30, s: 1.4 });
  // the threshold: broad steps (pack 18's) laid across the way in at the gate, walked over, so the entrance is aligned to the stair
  c.add('dg_stairs_wide', G + 2.2, 0, { ...PALE, face: 'front', walk: true, bank: true, s: 1.0, y: -0.1, height: 0.7 });

  // the cloudy floor, the stilled motes, the sphere's pulse, and what rises out of the Gate
  c.emit({ at: [0, 0], y: [0.1, 1.4], r: G - 6, rate: 8, life: [6, 10], size: [3, 5.5], grow: 1.4, colour: [0.8, 0.82, 0.9], alpha: 0.13, drift: 0.3, flow: { x: 0.3, z: 0.2 }, shape: 'wisp', reach: 120 });
  c.emit({ at: [0, 0], y: [0.4, 12], r: G - 6, rate: 5, life: [6, 10], size: [0.1, 0.18], colour: [0.92, 0.94, 1], alpha: 0.7, drift: 0.15, rise: 0.05, shape: 'spark', glow: true, reach: 120 });
  c.emit({ at: [qa, 0], y: [qy + 1.2, qy + 1.4], r: 0.3, rate: 0.7, life: [1.6, 2.4], size: [1.4, 1.8], grow: 3.2, colour: [0.6, 1, 0.82], alpha: 0.45, shape: 'ring', glow: true, reach: 110 });
  c.emit({ at: [back + 2, 0], y: [1, 26], r: 8, rate: 3, life: [4, 8], size: [0.24, 0.42], colour: [0.84, 0.86, 1], alpha: 0.8, rise: 1.2, drift: 0.4, shape: 'rune', glow: true, spin: 0.4, reach: 150 });
  for (let k = 1; k < 6; k++) {
    const [p, q] = [verts[k - 1]!, verts[k]!];
    c.emit({ at: [p[0] * 0.9, p[1] * 0.9], to: [q[0] * 0.9, q[1] * 0.9], y: [0.1, 1.2], rate: 1.4, life: [5, 8], size: [2, 3.2], grow: 1.3, colour: [0.76, 0.78, 0.86], alpha: 0.12, drift: 0.2, shape: 'wisp', reach: 110 });
  }

  // the chant: a light goes from sceptre to sceptre along the line, and the sphere takes it and pulses
  const glint = { shape: 'ring', count: 2, size: [0.7, 1.1], life: [0.9, 1.5], colour: [0.88, 0.92, 1], alpha: 0.8, glow: true } as const;
  const signals = [{ kind: 'chase', at: chant, every: [10, 17], step: 0.5, thread: [0.85, 0.9, 1], core: [1, 1, 1], width: 0.25, puff: glint, last: { ...glint, shape: 'spark', count: 40, size: [0.15, 0.3] as const, life: [1.4, 2.4] as const, colour: [0.6, 1, 0.82] as const, spread: 4, rise: 0.6, at: sky(c, qa, 0, qy + 1.3) } }] as const;
  return { outline: [verts[5]!, ...verts.slice(0, 5)].map(([a, cc]) => [a, cc] as [number, number]), ahead: G, outer: 16, signals, seats, fogHeight: 4 };
};

/**
 * The court of Azathoth at the centre of ultimate Chaos (round 71's thirteen dancers on their wall and round 75's light from head to head kept; docs/BOSS_PLACES.md). The text's own:
 * "the black throne of Azathoth at the centre of ultimate Chaos" ("a curiously environed black throne", The Dreams in the Witch House) and "the spiral black vortices of that ultimate
 * void"; the god "encircled by his flopping horde of mindless and amorphous dancers, and lulled by the thin monotonous piping of a daemoniac flute held in nameless paws" (The Haunter
 * of the Dark); "the muffled, maddening beating of vile drums and the thin, monotonous whine of accursed flutes; to which detestable pounding and piping dance slowly, awkwardly, and
 * absurdly the gigantic ultimate gods, the blind, voiceless, tenebrous, mindless Other Gods" in "inconceivable, unlighted chambers beyond time" (The Dream-Quest of Unknown Kadath).
 * So: at the back of the court a black throne twenty-four metres tall stands empty on two black steps, four great flutes on end about it; the place is laid as a vortex, seven arms that
 * wind out from the fight through the wall and beyond it, each a seam of black rock with a cold fissure along it (`aza_seams`), a low black obelisk, then a great drum or a bubbling
 * mass, then twisted spires that rise as they go out; overhead the same seven arms go on as bands of black void, edged with a thin cold light, wheeling slowly about an inner
 * funnel that turns faster over the fight (`aza_vortex`, 2026-12-12); the thirteen blind dancers ring the fight on the low wall, hand to hand, and five more, twice their height,
 * shapeless heaps with flopping limbs, rock slowly in the dark beyond it between the arms (`aza_dancer`). Nothing is lit: the only
 * light is the small cold one over each dancer's head, which goes from one to the next round the ring. The thirteen and the wall are the game's; the text gives the horde no number.
 * Low clouds of nothing cross the floor, white embers fall, the drums' skins ring. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import { HOUSE, type House } from '../../data/arenaHouses';
import { AZA_VORTEX } from '../../data/lore/kitsPlacesE';
import type { PlaceFn } from '../enclosurePlace';
import type { Court, Put } from '../placeKit';
import { bearing, polar, sky, wallAbout } from './common';

const BLACK: Put = { tint: [0.2, 0.19, 0.28], keep: 0.3 };
const VOID: Put = { tint: [0.13, 0.12, 0.2], keep: 0.2 }; // what stands beyond the wall: darker
const DANCERS = ['fg_dance_a', 'fg_dance_c', 'fg_dance_b', 'fg_dance_d'] as const;
const RAD = Math.PI / 180;
const plays = (part: 'dancer' | 'light' | 'flute' | 'drum', n: number): NonNullable<Put['plays']> => ({ of: 'azathoth', part, n }); // they play their part in his fight (render/courtPlays.ts)
const ARMS = AZA_VORTEX.arms; // the arms of the vortex: each winds through 50 degrees from the fight's edge to its last spire

export const azathoth: PlaceFn = (c: Court, h: House) => {
  const G = c.R + (h.reach ?? HOUSE.reach);
  const near = (th: number): number => Math.cos(bearing(th) / 2) ** 10;
  const r = (th: number): number => G - 3 + 3 * near(th);
  const pts = polar(r, 48);
  const gate = h.gate.width / 2 + 0.9;
  wallAbout(c, 'tp_wall_mid', pts, gate, { ...BLACK, stretch: [1, 2, 6], height: 4.4, lap: 0.4 });

  // thirteen, between the front's two: of four bodies, each drawn out its own way, all turned the same way about the ring; a light over each head
  const heads: V3[] = [];
  for (let i = 0; i < 13; i++) {
    const th = ((i + 0.5) * 2 * Math.PI) / 13;
    const k = ((i * 5) % 7) / 6;
    const [a, cc] = [Math.cos(th) * (r(th) - 0.4), Math.sin(th) * (r(th) - 0.4)];
    const [s, tall] = [4.9 + (i % 4) * 0.4, 1 + (1 - k) * 0.25];
    c.add(DANCERS[i % 4]!, a, cc, { tint: [0.46 - k * 0.1, 0.44, 0.62 + k * 0.1], keep: 0.5, y: 4.2, face: 'in', turn: 90 + ((i * 29) % 40) - 20, s, stretch: [1.4 + k * 0.4, tall, 1.4 - k * 0.2], walk: true, plays: plays('dancer', i) });
    const y = 4.2 + 2.6 * s * tall + 1.4 + (i % 3) * 1.2;
    c.add('px_sphere', a * 0.97, cc * 0.97, { y, s: 0.6, tint: [0.78, 0.8, 1], keep: 0.9, walk: true, round: true, plays: plays('light', i) });
    heads.push(sky(c, a * 0.97, cc * 0.97, y + 0.6));
  }

  // the black throne, empty, on two black steps at the back of the court; four great flutes stood on end about it, piping what is not heard
  const seat = -(c.R + 8.8);
  c.add('tp_wall_mid', seat + 1.2, 0, { ...BLACK, face: 'front', stretch: [9.6, 0.25, 30] }); // the lower step: 23 m by 14.4 m, 0.6 m
  c.add('tp_wall_mid', seat, 0, { ...BLACK, face: 'front', stretch: [9, 0.5, 25], keep: 0.2 }); // the upper: 21.6 m by 12 m, 1.2 m
  c.add('wk_throne', seat - 0.4, 0, { tint: [0.1, 0.09, 0.15], keep: 0.15, face: 'front', s: 5, y: 1.2 });
  for (const [i, [a, cc, tall]] of ([[seat + 2.6, 13.6, 27], [seat + 4.8, 18.4, 20], [seat + 2.6, -13.6, 24], [seat + 4.8, -18.4, 29]] as const).entries()) c.add('wf_flute', a, cc, { ...BLACK, s: 1.5, height: tall, round: true, turn: cc * 9, plays: plays('flute', i) });

  // the vortex: seven arms winding out from the fight's edge, through the wall and beyond it; the drums and the bubbling masses are of them
  const drums: [number, number][] = [];
  const wall = G - 3;
  for (let k = 0; k < ARMS; k++) {
    const at = (rad: number): [number, number, number] => { const th = AZA_VORTEX.angle(k, rad, c.R + 5, wall + 15.5); return [Math.cos(th) * rad, Math.sin(th) * rad, th]; }; // (the arms the floor's seams follow)
    const throne = (th: number): boolean => bearing(th) > Math.PI - 0.45; // the throne's own ground, within the wall
    const [a0, c0, t0] = at(c.R + 5);
    if (!throne(t0)) c.add('px_obelisk', a0, c0, { ...BLACK, s: 0.62, height: 6.5 + (k % 3), turn: k * 37 });
    const [a1, c1, t1] = at(c.R + 10.4);
    if (!throne(t1)) {
      if (k === 0 || k === ARMS - 1) c.add('px_globes', a1, c1, { tint: [0.38, 0.21, 0.56], keep: 0.8, s: 1.5, round: true, turn: k * 61 }); // (the two arms nearest the way in: a mass of dark light)
      else { c.add('px_drum', a1, c1, { tint: [0.3, 0.26, 0.34], keep: 0.5, s: 2.1, plays: plays('drum', drums.length) }); drums.push([a1, c1]); }
    }
    for (const [i, rad] of [wall + 5, wall + 10.2, wall + 15.5].entries()) { // beyond the wall: twisted spires, rising as the arm goes out
      const [a, cc, th] = at(rad);
      if (bearing(th) < 0.36) continue; // (the court before the gate is the way's own)
      c.add('px_spire', a, cc, { ...VOID, s: 1.1 + i * 0.25, height: 13 + i * 6.5 + (k % 2) * 2, turn: k * 53 + i * 70 });
    }
  }
  // the gigantic ultimate gods beyond the wall, in the gaps between the arms and one behind the throne: shapeless masses twice the dancers'
  // height and more, tenebrous, with flopping limbs, each rocking slowly on its foot to a beat of its own (render/lore/placesEAzathoth.ts)
  for (const [i, [deg, tall]] of ([[77, 21], [128, 24], [180, 30], [232, 23], [283, 20]] as const).entries()) {
    const out = wall + (deg === 180 ? 13 : 11.5);
    c.built('aza_dancer', Math.cos(deg * RAD) * out, Math.sin(deg * RAD) * out, { face: 'in', turn: i * 47, size: [tall * 0.25, tall * 0.25, tall], tint: [0.11 + (i % 2) * 0.03, 0.095, 0.15], plays: plays('dancer', 13 + i) });
  }
  // the vortex itself over the court, wheeling about the god's middle, and its seven arms cut in the floor and risen as ridges beyond the wall
  c.built('aza_vortex', 0, 0, { face: 'front', size: [wall + 14, wall + 14, 47] });
  c.built('aza_seams', 0, 0, { face: 'front', size: [wall + 15.5, c.R + 5, 1.3] });
  // a bubbling mass either side of the throne's steps, and the two drums that keep the way in
  for (const side of [-1, 1]) {
    c.add('px_globes', seat + 7.6, side * 9.6, { tint: [0.38, 0.21, 0.56], keep: 0.8, s: 1.2, round: true, turn: side * 61 });
    c.add('px_drum', G - 8, side * 8.5, { tint: [0.3, 0.26, 0.34], keep: 0.5, s: 1.5, face: 'front', plays: plays('drum', drums.length) });
    drums.push([G - 8, side * 8.5]);
  }

  // posts of black stone either side of the way in: tall monoliths framing the 12 m gate and obelisks beyond them
  for (const side of [-1, 1]) {
    c.add('px_monolith', G, side * (h.gate.width / 2 + 1.75), { ...BLACK, face: 'front', s: 1.45, height: 13.6 });
    c.add('px_sphere', G, side * (h.gate.width / 2 + 1.75), { y: 14.5, s: 0.55, tint: [0.78, 0.8, 1], keep: 0.9, walk: true, round: true });
    c.add('px_obelisk', G + 1.5, side * (gate + 3.8), { ...BLACK, s: 1.3, face: 'front' });
  }

  // what crosses the floor: low clouds of nothing, a white ember falling, a cold light at the gate; the drums' skins ring; a dark breath off the throne
  c.emit({ at: [0, 0], y: [0.1, 2], r: c.R + 8, rate: 7, life: [6, 10], size: [4, 7], grow: 1.6, colour: [0.2, 0.18, 0.3], alpha: 0.2, drift: 0.5, flow: { x: 0.5, z: 0.4 }, shape: 'wisp', reach: 150 });
  c.emit({ at: [0, 0], y: [8, 24], r: c.R + 10, rate: 5, life: [5, 8], size: [0.1, 0.18], colour: [1, 0.95, 0.95], alpha: 0.8, rise: -1.2, drift: 0.4, shape: 'spark', glow: true, reach: 150 });
  c.emit({ at: [G - 3, 0], y: [0.6, 5], r: 3, rate: 2.4, life: [3, 5], size: [0.16, 0.3], colour: [0.8, 0.82, 1], alpha: 0.7, rise: 0.4, drift: 0.4, shape: 'rune', glow: true, spin: 0.5, reach: 120 });
  for (const [a, cc] of drums) c.emit({ at: [a, cc], y: [5, 6.6], r: 0.6, rate: 0.45, life: [1.4, 2], size: [1.6, 2.2], grow: 3, colour: [0.6, 0.56, 0.8], alpha: 0.4, shape: 'ring', glow: true, reach: 130 });
  c.emit({ at: [seat, 0], y: [2, 18], r: 6, rate: 2.2, life: [4, 7], size: [2.6, 4.4], grow: 1.5, colour: [0.16, 0.13, 0.26], alpha: 0.3, rise: 0.5, drift: 0.4, shape: 'wisp', reach: 150 });

  // the light goes from head to head round the whole ring, and ends in white embers over the fight
  const spark = { shape: 'spark', count: 6, size: [0.15, 0.25], life: [0.7, 1.3], colour: [0.85, 0.88, 1], alpha: 0.95, spread: 1.6, rise: 0.6, glow: true } as const;
  const signals = [{ kind: 'chase', at: heads, every: [9, 15], step: 0.3, thread: [0.75, 0.78, 1], core: [1, 1, 1], width: 0.3, puff: spark, last: { ...spark, colour: [1, 0.95, 0.95] as const, count: 70, size: [0.2, 0.4] as const, life: [2, 3.6] as const, spread: 9, rise: -1.4, at: sky(c, 0, 0, 36) } }] as const;
  return { outline: pts, ahead: G, outer: 12, signals, fogHeight: 4 };
};

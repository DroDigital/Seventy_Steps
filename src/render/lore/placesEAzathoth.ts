/**
 * The court of Azathoth's own pieces (2026-12-12; world/places/azathoth.ts stands them, data/lore/kitsPlacesE.ts sizes them). "The spiral
 * black vortices of that ultimate void" (The Dreams in the Witch House) and "the black throne of Azathoth at the centre of ultimate Chaos";
 * "the gigantic ultimate gods, the blind, voiceless, tenebrous, mindless Other Gods" that "dance slowly, awkwardly, and absurdly" to the drums
 * and flutes (The Dream-Quest of Unknown Kadath), his "flopping horde of mindless and amorphous dancers" (The Haunter of the Dark). So: the
 * seven arms of a vortex cut into the floor and risen as black ridges beyond the wall; and the dancers beyond it, shapeless masses twenty
 * metres tall with flopping limbs, each rocking slowly on its foot to a beat of its own. Nothing is built over the court: the vortex of black
 * arms that wheeled there hid the black hole of its sky (render/shaders/skyCosmos.ts) and was taken out (2026-12-28, the author's word).
 * Render only.
 */

import * as THREE from 'three';
import { AZA_VORTEX } from '../../data/lore/kitsPlacesE';
import type { Prop } from '../../world/props';
import { moving } from '../motion';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { curve, mass, merged, ribbon, rnd, sweep, type P3 } from './placesEKit';

const EDGE: Rgb = [0.5, 0.46, 0.62]; // the cold thin light on an arm's leading edge: grey, not a hue of its own
const DIM: Rgb = [0.16, 0.13, 0.22];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * The seven arms cut into the floor and risen beyond the wall: from `p.d` metres out from the middle (inside the court, a black glassy
 * seam a hand high with a fissure of cold light along it) to `p.w` (beyond the wall, a ridge `p.h` high). Built at the court's middle,
 * facing the way out of the gate, so the arms lie as the planner's (data/lore/kitsPlacesE.ts AZA_VORTEX); none on the throne's ground.
 */
export function azaSeams(p: Prop): Piece[] {
  const [r0, r1] = [p.d, p.w];
  const wall = AZA_VORTEX.wall(r0, r1);
  const rock: THREE.BufferGeometry[] = [];
  const glow: THREE.BufferGeometry[] = [];
  const bearing = (th: number): number => Math.abs(Math.atan2(Math.sin(th), Math.cos(th)));
  for (let k = 0; k < AZA_VORTEX.arms; k++) {
    const pts: P3[] = [];
    for (let i = 0; i <= 90; i++) {
      const r = r0 + ((r1 - r0) * i) / 90;
      const th = AZA_VORTEX.angle(k, r, r0, r1);
      if (bearing(th) > Math.PI - 0.45 && r < wall) { if (pts.length > 2) break; continue; } // (the throne's ground)
      pts.push([-Math.sin(th) * r, 0, Math.cos(th) * r]); // (the court's (a, c) is the piece's (z, -x))
    }
    if (pts.length < 4) continue;
    const n = pts.length;
    const out = (i: number): number => { const r = Math.hypot(pts[i]![0], pts[i]![2]); return Math.max(0, Math.min(1, (r - wall + 1) / (r1 - wall))); };
    const path = pts.map(([x, , z], i) => [x, 0.04 + p.h * 0.5 * out(i) ** 0.8, z] as const);
    rock.push(ribbon(path, (t) => (0.5 + 1.4 * out(Math.round(t * (n - 1)))) * Math.min(1, (1 - t) * 6, t * 12 + 0.3), (t) => 0.1 + p.h * out(Math.round(t * (n - 1))) ** 0.8, (t, side) => (side ? [0.09, 0.08, 0.12] : mix([0.05, 0.045, 0.07], [0.12, 0.11, 0.16], 0.5 + 0.5 * Math.sin(t * 40)))));
    glow.push(ribbon(path.map(([x, y, z], i) => [x, y + 0.05 + p.h * 0.5 * out(i) ** 0.8 + 0.02, z] as const), (t) => 0.07 * Math.min(1, (1 - t) * 8, t * 16), () => 0.03, (t) => mix(DIM, EDGE, 0.55 + 0.35 * Math.sin(t * 23 + k))));
  }
  return [{ mat: 'rock', geo: merged(rock) }, { mat: 'glow', geo: merged(glow) }];
}

/**
 * A dancer, one of the gigantic ultimate gods: a shapeless tenebrous mass `p.h` tall, heaped lump on lump with a blind knob for a head,
 * and four or five limbs flopping out of it as they will; the whole rocks slowly on its foot, each to its own beat (`p.seed`).
 */
export function azaDancer(p: Prop): Piece[] {
  const H = p.h;
  const s = p.seed;
  const lean = (rnd(s, 1) - 0.5) * 0.25;
  const DARK: Rgb = p.set?.tint ?? [0.12, 0.1, 0.16];
  const shade = (up: number): Rgb => mix(mix(DARK, [0.03, 0.025, 0.05], 0.5), mix(DARK, [0.3, 0.27, 0.36], 0.35), 0.5 + 0.5 * up);
  const parts: THREE.BufferGeometry[] = [];
  const lumps: [number, number, number, number][] = [[0.24, 0.22, 0.19, 0], [0.19, 0.2, 0.47, 0.06], [0.15, 0.15, 0.7, -0.05], [0.07, 0.06, 0.88, 0.1]]; // (rx, ry, y, x) as shares of H
  for (const [i, [rx, ry, y, x]] of lumps.entries()) parts.push(mass(rx * H * (0.9 + rnd(s, i + 5) * 0.3), ry * H, rx * H * (0.75 + rnd(s, i + 9) * 0.25), [x * H + lean * y * H, y * H, (rnd(s, i + 13) - 0.5) * 0.06 * H], s + i, 0.18, (up) => shade(up * 0.5 + (y - 0.4))));
  const limbs = 4 + Math.floor(rnd(s, 20) * 2);
  for (let k = 0; k < limbs; k++) {
    const a = (k / limbs) * Math.PI * 2 + rnd(s, k + 30) * 0.8;
    const y0 = H * (0.42 + rnd(s, k + 40) * 0.36);
    const reach = H * (0.3 + rnd(s, k + 50) * 0.25);
    const droop = rnd(s, k + 60) < 0.5 ? -1 : 0.6; // some hang, some are flung up
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const path = curve([[dx * H * 0.1, y0, dz * H * 0.1], [dx * reach * 0.5, y0 + H * 0.08, dz * reach * 0.5], [dx * reach * 0.85, y0 + droop * H * 0.1, dz * reach * 0.85 + H * 0.04], [dx * reach, y0 + droop * H * 0.24, dz * reach]], 24);
    const r = H * (0.03 + rnd(s, k + 70) * 0.02);
    parts.push(sweep(path, (t) => r * (1.2 - t) + 0.05, 7, (t) => shade(0.2 - t * 0.6)));
  }
  const geo = moving(merged(parts), { pivot: [0, 0, 0], axis: [Math.cos(rnd(s, 80) * 6.28), 0, Math.sin(rnd(s, 80) * 6.28)], swing: 0.06 + rnd(s, 81) * 0.04, rate: 0.32 + rnd(s, 82) * 0.22, phase: rnd(s, 83) * 6.28 });
  return [{ mat: 'rock', geo }];
}

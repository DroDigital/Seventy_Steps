/**
 * The Stairs of Slumber ("The Dream-Quest of Unknown Kadath"; 2026-12-12), beside what rounds 104 to 123 built of them (world/abyssStair.ts,
 * render/stairNewels.ts, setShapesDream.ts, data/slumberTuning.ts: none of it is touched here). Carter "descended the seventy steps to the
 * cavern of flame and talked of this design to the bearded priests Nasht and Kaman-Thah", who wear the pshent; then "the seven hundred
 * steps to the Gate of Deeper Slumber", which opens on "the enchanted wood" with its "phosphorescent fungi" and "great gnarled trunks".
 * So the head of the stair, the priests' temple, has its lamps of bronze hung on chains from the vault and the winged disc over the way
 * down; the cavern has the priests' censers swinging on their chains and, in the rock either side of the way to the deeper steps, their
 * own crowned and bearded faces cut huge; and at the last reach the wood comes through: roots down the walls from the vault, others
 * hanging and stirring, and the fungi glowing pale on the stone about the gate. Render only.
 */

import { bracket } from '../growths';
import { censerPot } from '../lampForms';
import type { RoomOwnFn, RoomCtx } from '../roomOwn';
import type { Rgb } from '../palette';
import { scaleRgb } from '../palette';
import { ball, cube, cyl, frame, lathe, limb, rnd, type Frame, type G } from './deepKit';
import { clearOfWays } from './deepSkyline';

const BRONZE: Rgb = [0.62, 0.46, 0.24];
const ROOT: Rgb = [0.3, 0.24, 0.2];
const FUNGUS: Rgb = [0.72, 0.9, 0.95]; // the wood's cold phosphor, a bluish white (no anomaly hue)

/** A lamp of bronze on a chain from the vault, lit. (2026-12-22: it hangs still: it swung, and its flame was an egg of light beside a second flame that did not.) */
function lamp(x: RoomCtx, f: Frame, u: number, v: number, k: number): void {
  const top = x.top - x.floor;
  f.put('wall', cube(0.36, 0.08, 0.36, u, top - 0.04, v, scaleRgb(BRONZE, 0.7))); // its hook-plate on the vault
  f.put('wall', [limb([u, top, v], [u, top - 1.5, v], 0.025, 0.025, scaleRgb(BRONZE, 0.6), 4), lathe([[0.04, 0], [0.26, 0.08], [0.34, 0.22], [0.2, 0.3], [0.13, 0.32], [0.11, 0.3], [0, 0.27]], u, top - 2.3, v, BRONZE, 16), cyl(0.045, 0.028, 0.09, u, top - 2.04, v, scaleRgb(BRONZE, 0.45), 8)]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + k; f.put('wall', limb([u, top - 1.5, v], [u + Math.cos(a) * 0.31, top - 2.06, v + Math.sin(a) * 0.31], 0.015, 0.015, scaleRgb(BRONZE, 0.6), 4)); }
  f.light('fire', u, top - 1.8, v, { burns: 'wick', flame: 1.15, seat: -0.16 }); // (a dungeon's flames are torches and fires: tests/worldLights.test.ts)
}

/** The winged disc of the priests' temple over the way on, cut in low relief on the far wall above its lintel. */
function wingedDisc(f: Frame): void {
  const z = f.half - 0.56;
  const parts: G[] = [cyl(0.42, 0.42, 0.08, 0, 0, 0, [0.96, 0.78, 0.42], 18).rotateX(Math.PI / 2).translate(0, 4.6, z)];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) parts.push(cube(2.6 - i * 0.32, 0.13, 0.05, s * (0.55 + (2.6 - i * 0.32) / 2), 4.78 - i * 0.15, z - 0.005 * i, i % 2 ? [0.72, 0.6, 0.4] : [0.42, 0.52, 0.66])); // its feathers in rows
    parts.push(limb([s * 0.4, 4.36, z], [s * 0.2, 4.0, z], 0.07, 0.05, [0.6, 0.5, 0.3], 5)); // the uraei hanging from it
  }
  f.put('trim', parts);
}

/** A censer of the priests on its chain from the cavern's vault, swinging, its coals lit. */
function censer(x: RoomCtx, f: Frame, u: number, v: number, k: number): void {
  const top = x.top - x.floor;
  const pivot: [number, number, number] = [u, top, v];
  const m = { pivot, axis: [1, 0, 0] as const, swing: 0.1, rate: 0.7 + k * 0.05, phase: k * 2.3 };
  f.put('wall', cube(0.4, 0.08, 0.4, u, top - 0.04, v, scaleRgb(BRONZE, 0.6)));
  f.put('wall', limb(pivot, [u, 3.68, v], 0.03, 0.03, scaleRgb(BRONZE, 0.55), 4), m);
  x.hang(censerPot(1.7, BRONZE), [u, 3.7, v], m); // (2026-12-23: its coals were shut in it)
}

/** A bearded face crowned with the pshent cut huge in the rock of the far wall: about 4.4 m from beard to crown. */
function face(f: Frame, u: number): void {
  const z = f.half - 0.5;
  const rock: Rgb = [0.72, 0.5, 0.38];
  const parts: G[] = [
    ball(1, u, 2.9, z, rock, 2, [1.0, 1.3, 0.34]), // the face
    cube(0.36, 0.7, 0.4, u, 2.95, z - 0.4, scaleRgb(rock, 1.1)), // its nose
    cube(0.9, 1.3, 0.34, u, 1.15, z - 0.12, scaleRgb(rock, 0.9)), // the plaited beard, square
    ...[0, 1, 2, 3].map((i) => cube(0.94, 0.06, 0.38, u, 0.65 + i * 0.3, z - 0.16, scaleRgb(rock, 0.75))), // its plaits
    cube(0.56, 0.1, 0.08, u - 0.36, 3.25, z - 0.33, scaleRgb(rock, 0.55)), cube(0.56, 0.1, 0.08, u + 0.36, 3.25, z - 0.33, scaleRgb(rock, 0.55)), // the eyes, lidded
    lathe([[0.95, 0], [0.86, 0.4], [0.62, 0.9], [0.5, 1.15]], u, 4.0, z - 0.02, scaleRgb(rock, 1.05), 10).scale(1, 1, 0.38).translate(0, 0, z * 0.62 - 0.01), // the white crown's bulb
    cube(2.2, 0.5, 0.42, u, 4.05, z - 0.1, scaleRgb(rock, 0.95)), // the red crown's brim
    cube(0.4, 1.4, 0.36, u + 0.9, 4.55, z - 0.08, scaleRgb(rock, 0.95)), // its tall back
  ];
  f.put('wall', parts);
}

/** The enchanted wood coming through: roots down the walls from the vault, roots hanging and stirring, the pale fungi on the stone. */
function wood(x: RoomCtx, f: Frame): void {
  const h = f.half - 0.5;
  const top = x.top - x.floor;
  for (let i = 0; i < 14; i++) { // roots down the walls, held to them
    const k = 300 + i;
    const side = i % 3;
    const t = (rnd(k, 1) * 2 - 1) * (h - 1.5);
    const [u, v, nu, nv] = side === 0 ? [t, h, 0, -1] : side === 1 ? [-h, t, 1, 0] : [h, t, -1, 0];
    if (!clearOfWays(x, u, v, 2.4)) continue;
    const r = 0.1 + rnd(k, 2) * 0.12;
    const low = 0.4 + rnd(k, 3) * 2.4;
    const parts: G[] = [];
    let prev: [number, number, number] = [u + nu * r * 0.6, top + 0.1, v + nv * r * 0.6];
    for (let j = 1; j <= 5; j++) {
      const y = top - (top - low) * (j / 5);
      const p: [number, number, number] = [u + nu * r * 0.6 + (side === 0 ? (rnd(k, j) - 0.5) * 0.9 : 0), y, v + nv * r * 0.6 + (side === 0 ? 0 : (rnd(k, j) - 0.5) * 0.9)];
      parts.push(limb(prev, p, r * (1 - (j - 1) * 0.15), r * (1 - j * 0.15), scaleRgb(ROOT, 0.85 + rnd(k, 9) * 0.3), 5 + (i % 2))); // (one root, one shade: two lengths of it meet in one plane)
      prev = p;
    }
    f.put('wood', parts);
    for (let j = 0; j < 3; j++) if (rnd(k, 20 + j) < 0.7) { // the fungi on the stone beside it, pale and glowing
      const y = low + 0.3 + rnd(k, 23 + j) * 2;
      const off = (rnd(k, 26 + j) - 0.5) * 1.4;
      const [fu, fv] = side === 0 ? [u + off, v] : [u, v + off];
      f.put('glow', bracket(0.17 + rnd(k, 29 + j) * 0.14, scaleRgb(FUNGUS, 0.6 + rnd(k, 32 + j) * 0.3), k * 3 + j).translate(fu, y, fv)); // (2026-12-23: shelves of it, half in the stone they grow from: they were flat lozenges)
    }
  }
  for (let i = 0; i < 9; i++) { // roots hanging from the vault over the floor, stirring
    const k = 400 + i;
    const [u, v] = [(rnd(k, 1) * 2 - 1) * (h - 2), (rnd(k, 2) * 2 - 1) * (h - 2)];
    const len = 1.2 + rnd(k, 3) * 1.6;
    const pivot: [number, number, number] = [u, top, v];
    f.put('wood', [limb([u, top + 0.15, v], [u + 0.2, top - len * 0.6, v + 0.1], 0.09, 0.05, ROOT, 5), limb([u + 0.2, top - len * 0.6, v + 0.1], [u + 0.1, top - len, v - 0.1], 0.05, 0.02, ROOT, 4)], { pivot, axis: [1, 0, 0.4], swing: 0.05, rate: 0.35 + rnd(k, 4) * 0.2, phase: k });
  }
}

export const SLUMBER_ROOMS: Readonly<Record<string, RoomOwnFn>> = {
  'slumber/threshold': (x) => {
    const f = frame(x);
    wingedDisc(f);
    lamp(x, f, -3.2, 2.5, 1);
    lamp(x, f, 3.2, 2.5, 2);
  },
  'slumber/cavern': (x) => {
    const f = frame(x);
    face(f, -7.5);
    face(f, 7.5);
    for (const [u, v, k] of [[-9, 8, 1], [9, 8, 2], [-9, -6, 3], [9, -6, 4]] as const) censer(x, f, u, v, k);
  },
  'slumber/deeper': (x) => wood(x, frame(x)),
};

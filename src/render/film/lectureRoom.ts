/**
 * The lecture room (2026-12-26; setLecture.ts plays in it): a hall of the old college, dark oak to the height of a man, cases of books down the one side and tall windows down the other, enamelled lamps
 * hanging unlit in the morning, long benches, and the professor's platform under a slate as broad as the wall. Render only.
 */

import type { Rgb } from '../palette';
import { BRASS, OAK, openBook, readingTable, rod, turned, WALNUT } from './furnish';
import { pendant } from './lamps';
import { cornice, panelled } from './panelling';
import { prop, type PropName } from './propModel';
import { elms } from './readingHall';
import { cases } from './shelves';
import { BOARD } from './chalkBoard';
import { casts, pierced, sash, slab, type Kit, type Opening } from './setKit';

export const ROOM = { left: -5, right: 5, back: -3, near: 7.6, high: 4.9, step: 0.2 } as const;
const PLASTER: Rgb = [0.46, 0.4, 0.31];
const STAINED: Rgb = [0.27, 0.165, 0.1];
const MIDDLE = 2.3; // (of the long walls)
const LONG = ROOM.near - ROOM.back + 1;
const WINDOWS: readonly Opening[] = [-0.95, 1.95, 4.85].map((z) => ({ x: z - MIDDLE, wide: 1.55, sill: 1.2, head: 4.1 }));
const DADO = 1.42;
export const BENCHES = [1.55, 3.2] as const; // where each row's desk stands
export const SEATS = [-3.05, -1.75, -0.45, 0.85, 2.15] as const;
export const DESK_TOP = 0.76;

/** A scanned thing, stood somewhere. */
function stands(kit: Kit, name: PropName, at: readonly [number, number, number], yaw = 0, scale = 1): void {
  const o = casts(prop(name));
  o.position.set(...at);
  o.rotation.y = yaw;
  o.scale.setScalar(scale);
  kit.root.add(o);
}

/** The slate in its frame, and on the ledge under it what a lecture leaves there. */
function framed(kit: Kit): void {
  const [half, low, top] = [BOARD.w / 2, BOARD.y - BOARD.h / 2, BOARD.y + BOARD.h / 2];
  const [z, out] = [ROOM.back + 0.03, ROOM.back + 0.1];
  const wide = 0.12;
  for (const [x0, x1, y0, y1] of [[-half - wide, half + wide, top, top + wide], [-half - wide, half + wide, low - wide, low], [-half - wide, -half, low, top], [half, half + wide, low, top]] as const) kit.lay('polish', slab(x0, x1, y0, y1, z, out, STAINED, 0.012));
  kit.put('polish', { y: top + wide, z: ROOM.back + 0.05 }, ...cornice(BOARD.w + 2 * wide + 0.1, 0.09, 0.09, STAINED));
  kit.lay('polish', slab(-half - 0.06, half + 0.06, low - 0.05, low - 0.022, out - 0.02, out + 0.1, STAINED, 0.006), slab(-half - 0.06, half + 0.06, low - 0.022, low - 0.008, out + 0.085, out + 0.1, STAINED, 0.004));
  for (const [x, long, turn] of [[-1.42, 0.07, 0.2], [-1.3, 0.045, 1.3], [0.12, 0.06, 0.5], [1.94, 0.03, 0.9], [1.99, 0.075, 0.1]] as const) kit.put('paper', { x, y: low - 0.0145, z: out + 0.04, yaw: turn }, rod([-long / 2, 0, 0], [long / 2, 0, 0], 0.0062, [0.9, 0.9, 0.86], 10));
  kit.put('felt', { x: -0.62, y: low - 0.022, z: out + 0.035, yaw: 0.12 }, slab(-0.07, 0.07, 0, 0.022, -0.025, 0.025, [0.46, 0.45, 0.42]));
  kit.put('polish', { x: -0.62, y: low, z: out + 0.035, yaw: 0.12 }, slab(-0.07, 0.07, 0, 0.018, -0.025, 0.025, [0.42, 0.26, 0.15]));
}

export function lectureRoom(kit: Kit): void {
  const { left, right, back, near, high, step } = ROOM;
  kit.lay('boards', slab(left, right, -0.2, 0, back, near, [0.4, 0.28, 0.18]), slab(left, right, 0, step, back, back + 2.05, [0.38, 0.27, 0.18]));
  kit.lay('polish', slab(left, right, step - 0.035, step + 0.004, back + 1.98, back + 2.08, STAINED, 0.012));
  kit.lay('plaster', slab(left, right, 0, high, back - 0.2, back, PLASTER), slab(left - 0.2, left, 0, high, back, near, PLASTER), slab(left, right, 0, high, near, near + 0.2, PLASTER), slab(left, right, high, high + 0.2, back, near, [0.42, 0.38, 0.31]));
  for (const z of [-0.9, 1.6, 4.1, 6.6]) kit.lay('wood', slab(left, right, high - 0.26, high, z - 0.12, z + 0.12, STAINED, 0.02)); // its beams
  // the windows' wall
  const wall = { x: right, z: MIDDLE, yaw: -Math.PI / 2 };
  kit.put('plaster', wall, pierced(LONG, high, 0.42, WINDOWS, PLASTER));
  for (const o of WINDOWS) {
    kit.put('paint', wall, ...sash(o, 0.27, 3, 5, [0.42, 0.36, 0.27], 0.034));
    kit.put('polish', wall, slab(o.x - o.wide / 2 - 0.1, o.x + o.wide / 2 + 0.1, o.sill - 0.05, o.sill, -0.3, 0.07, STAINED, 0.012));
    for (const s of [-1, 1]) kit.put('polish', wall, slab(o.x + s * (o.wide / 2 + 0.05) - 0.05, o.x + s * (o.wide / 2 + 0.05) + 0.05, o.sill, o.head + 0.1, -0.02, 0.035, STAINED, 0.01));
    kit.put('polish', wall, slab(o.x - o.wide / 2 - 0.13, o.x + o.wide / 2 + 0.13, o.head, o.head + 0.13, -0.02, 0.05, STAINED, 0.012));
    kit.put('iron', { ...wall }, ...Array.from({ length: 9 }, (_, i) => slab(o.x - 0.6 + i * 0.15 - 0.035, o.x - 0.6 + i * 0.15 + 0.035, 0.12, 0.92, 0.05, 0.17, [0.3, 0.28, 0.25], 0.02))); // the pipes that warm it
  }
  // oak round the wall behind the platform
  const every = (from: number, to: number, each: number): number[] => Array.from({ length: Math.floor((to - from) / each) }, (_, i) => from + (i + 1) * each).filter((x) => x < to - 0.2);
  kit.put('polish', { y: step, z: back }, ...panelled(right - left, DADO - step - 0.3, STAINED, { across: every(left, right, 0.72), rail: 0.085, proud: 0.022 }));
  for (const s of [-1, 1]) kit.put('polish', { x: s * 3.7, y: DADO - 0.3, z: back }, ...panelled(2.6, 1.55, STAINED, { across: [-0.42, 0.42], rail: 0.085, proud: 0.022 }), ...cornice(2.6, 0.08, 0.07, STAINED).map((g) => g.translate(0, 1.55, 0)));
  framed(kit);
  cases(kit, { x: left, z: 2.6, yaw: Math.PI / 2 }, 4, 3.3, 23, STAINED);
  // what stands on the platform
  readingTable(kit, { x: -2.95, y: step, z: -1.75 }, 1.7, 0.78, [0.3, 0.18, 0.11]);
  const top = step + 0.765;
  stands(kit, 'volumes', [-3.62, top, -1.92], 0.12);
  stands(kit, 'microscope', [-2.44, top, -1.86], 0.7);
  openBook(kit, { x: -2.86, y: top, z: -1.6, yaw: Math.PI + 0.12 }, 0.4);
  kit.put('polish', { x: 3.62, y: step, z: back + 0.36 }, slab(-0.2, 0.2, 0, 0.1, -0.2, 0.2, STAINED, 0.012), slab(-0.15, 0.15, 0.1, 1.06, -0.15, 0.15, STAINED, 0.01), slab(-0.2, 0.2, 1.06, 1.12, -0.2, 0.2, STAINED, 0.012));
  stands(kit, 'bust', [3.62, step + 1.12, back + 0.36], -0.75, 1.12);
  stands(kit, 'painting', [-3.72, 3.35, back + 0.02], 0, 2);
  // the benches
  for (const z of BENCHES) {
    const [l, r] = [-3.85, 2.95];
    kit.lay('polish', slab(l, r, DESK_TOP - 0.035, DESK_TOP, z - 0.24, z + 0.24, OAK, 0.01), slab(l, r, 0.1, DESK_TOP - 0.035, z - 0.235, z - 0.21, [0.4, 0.27, 0.16], 0.004), slab(l, r, 0.4, 0.44, z + 0.42, z + 0.8, OAK, 0.012));
    for (const x of [l + 0.04, (l + r) / 2, r - 0.04]) kit.lay('polish', slab(x - 0.03, x + 0.03, 0, DESK_TOP - 0.03, z - 0.22, z + 0.22, WALNUT), slab(x - 0.03, x + 0.03, 0, 0.4, z + 0.46, z + 0.76, WALNUT));
    for (const [i, x] of SEATS.entries()) { // each's book, and the ink they share
      kit.put('paper', { x: x + 0.07, y: DESK_TOP, z: z - 0.03, yaw: 0.16 - 0.08 * i }, slab(-0.105, 0.105, 0, 0.007, -0.14, 0.14, [0.8, 0.76, 0.66]));
      if (i % 2) kit.put('metal', { x: x + 0.52, y: DESK_TOP, z: z - 0.18 }, turned([[0, 0], [0.026, 0], [0.026, 0.006], [0.014, 0.01], [0, 0.01]], BRASS, 20));
    }
  }
  for (const [x, z] of [[-1.9, 0.3], [1.9, 0.3], [-1.9, 2.9], [1.9, 2.9], [-1.9, 5.4], [1.9, 5.4]] as const) pendant(kit, { x, y: 3.05, z }, high - 3.05, false);
  elms(kit.root).root.rotation.y = -Math.PI / 2; // (in the yard outside)
}

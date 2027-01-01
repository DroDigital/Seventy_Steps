/**
 * The front of a house somebody has shut themselves up in (2026-12-27, docs/SIDE_QUESTS.md; data/shutIns.ts): where its windows and its
 * lantern are. A town's ground-floor windows stand high over the street (1.8 to 3.3 m to their middles, for the look of the
 * storeys), too high for anybody within to be seen at one: here the front's row is brought down to where a person stands, the nearest
 * window to the door is theirs, and the pier between that door and the row's other half is kept for the lantern. One plan in the house's own
 * frame (front toward +z, the door in its middle), read by what is drawn (render/shutInFront.ts, houseMesh.ts), what is solid
 * (houseAddons.ts) and where one knocks (shutInPlan.ts). Pure: no Three.js.
 */

import type { HouseStyle } from '../data/townTypes';
import { houseAddons, houseHalf } from './houseAddons';
import { planFront, windowColumns, type Front } from './houseFront';
import type { Prop } from './props';

export const SHUT_FRONT = {
  eye: 1.95, // metres up, the middle of a window of the row: its sill at the waist of one who stands on the floor within (0.4 m up)
  near: 1.7, // metres from the door's middle, the nearest a window's stands: the door's case and the lantern have the room between
  lamp: { x: 0.99, y: 2.17, z: 0.42 }, // the lantern's flame: beside the door, away from their window, out from the wall, and so high that whoever passes along the wall goes under it
} as const;

/** How far in from the front wall's face the wood of such a door is, in metres, by how the house is built (render/houseDetail.ts sets the leaf there: tests/shutIns.test.ts holds the two together). */
export const LEAF_IN: Readonly<Record<HouseStyle, number>> = { brick: 0.15, stone: 0.15, clapboard: 0.06, hovel: 0.015 };

/** Columns this near the middle stand over the door. */
const OVER_DOOR = 1.1;

/** Where a window of the front that would stand at `x` stands on such a house: no nearer the door than leaves room for the lantern. */
const rowX = (x: number): number => (Math.abs(x) < OVER_DOOR ? x : Math.sign(x) * Math.max(Math.abs(x), SHUT_FRONT.near));

/** The columns of such a house's front (2026-12-28: laid out about its door as every front is, houseFront.ts). Its ground-floor row has no shutters, and stands under a porch's roof where there is no room beside it. */
function rowsOf(p: Prop): Front {
  const plan = { masonry: p.style === 'brick' || p.style === 'stone', porch: houseAddons(p).porch, bay: null, shutters: false };
  const wx = houseHalf(p)[0];
  const front = planFront(wx, plan);
  const { low, high } = front.low.length ? front : planFront(wx, { ...plan, porch: false });
  return { low: low.map(rowX), high: high.map(rowX) };
}

export interface ShutFront {
  window: { x: number; y: number }; // the middle of their window, on the front wall's face
  lamp: { x: number; y: number; z: number }; // the lantern's flame, z from the front wall's face
  side: -1 | 1; // the side of the door their window is on; the lantern hangs on the other
  rows: Front; // the middles of all the front's windows
}

/** The front of a shut-in's house, or null where it has no window to be seen at. */
export function shutFront(p: Prop): ShutFront | null {
  const rows = rowsOf(p);
  const nearest = (xs: readonly number[]): number | undefined => [...xs].sort((a, b) => Math.abs(a) - Math.abs(b))[0];
  const kept = nearest(windowColumns(houseHalf(p)[0]).filter((x) => Math.abs(x) >= OVER_DOOR)) ?? -1; // (an even front has one as near on either hand: theirs is on the side it was first given, by data/shutIns.ts)
  const near = nearest(rows.low.filter((x) => x * kept > 0)) ?? nearest(rows.low);
  if (near === undefined) return null;
  const side = near < 0 ? -1 : 1;
  return { window: { x: near, y: SHUT_FRONT.eye }, lamp: { x: -side * SHUT_FRONT.lamp.x, y: SHUT_FRONT.lamp.y, z: SHUT_FRONT.lamp.z }, side, rows };
}

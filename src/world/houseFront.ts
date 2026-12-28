/**
 * A house front laid out before it is built (2026-12-28, reported: "some windows on the house models are overlapping/clipping with other
 * windows, doors or apexes"). Its windows stood every 2.3 m from its left corner, and nothing told them of the door in its middle, of the
 * porch's roof, or of the bay window, which stood wherever half the wall's breadth fell: over half of the world's houses had a window run
 * into one of them. A front whose columns stand clear is left as it was. Any other is laid from its door outward, as such houses were
 * built: a window over the door, columns evenly to either side of it, and a bay in the middle of its half in place of the ground-floor
 * windows there. One plan for what is drawn (render/houseMesh.ts) and what is solid (houseAddons.ts: the bay's box). In the house's own
 * frame (front toward +z, the door at x = 0). Pure: no Three.js.
 */

/** How far a window reaches from its middle: to the end of its lintel, or of its open shutters; and up and down, by the tallest of the casings (render/houseDetail.ts `casing`). */
export const WINDOW_REACH = { plain: 0.65, shuttered: 1.03, up: 0.91, down: 0.74 } as const;
/** What stands on the front, half its breadth: a door's surround with its hood or pediment, a porch's roof, a bay window's roof and sill. */
export const FRONT_HALF = { door: 0.85, porch: 1.3, bay: 1.05 } as const;
/** The least wall left between a window and what stands beside it, and between two windows (their shutters may stand nearer). */
const GAP = 0.1;
const APART = { plain: 0.3, shuttered: 0.12 } as const;
/** What the corner's own dressing takes, a finger past it: a frame house's corner boards, a masonry house's quoins. */
const CORNER = { board: 0.17, quoin: 0.58 } as const;
/** Metres from one column to the next, and the least from the last one's middle to the corner, where there is room. */
const STEP = 2.3;
const MARGIN = 1.2;
/** Columns this near the middle stand over the door: they have no window on the ground floor. */
const OVER_DOOR = 1.1;

export interface FrontParts {
  masonry: boolean; // brick or stone: quoins at its corners
  porch: boolean;
}

export interface FrontPlan extends FrontParts {
  shutters: boolean;
  bay: number | null; // the middle of its bay window (`baySpot`)
}

/** The middles of a front's windows: on the ground floor, and on the floors over it. */
export interface Front {
  low: number[];
  high: number[];
}

/** The columns of windows along a wall `wx` half wide with nothing on it but them: every 2.3 m from its left corner. */
export function windowColumns(wx: number): number[] {
  const out: number[] = [];
  for (let x = -wx + 1.3; x <= wx - 1.2; x += STEP) out.push(x);
  return out;
}

const reachOf = (shutters: boolean): number => (shutters ? WINDOW_REACH.shuttered : WINDOW_REACH.plain);
const doorHalf = (porch: boolean): number => (porch ? FRONT_HALF.porch : FRONT_HALF.door);
const cornerOf = (masonry: boolean): number => (masonry ? CORNER.quoin : CORNER.board);
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** The nearest and the furthest from the door a window's middle may stand, and the least from one's middle to the next. */
function bounds(wx: number, { masonry, porch }: FrontParts, shutters: boolean): { near: number; far: number; pitch: number } {
  const reach = reachOf(shutters);
  const pitch = reach * 2 + (shutters ? APART.shuttered : APART.plain);
  return { near: Math.max(doorHalf(porch) + GAP + reach, pitch), far: wx - cornerOf(masonry) - reach, pitch }; // (`near` a pitch off the window over the door besides)
}

/** The columns to one side of the door, from it outward: as many as stand about 2.3 m apart, evenly out to the corner's margin. */
function halfColumns(wx: number, parts: FrontParts, shutters: boolean): number[] {
  const { near, far, pitch } = bounds(wx, parts, shutters);
  if (near > far) return [];
  const last = clamp(wx - MARGIN, near, far);
  for (let n = Math.round(last / STEP); n > 1; n--) {
    const first = Math.max(near, last / n);
    const step = (last - first) / (n - 1);
    if (step >= pitch) return Array.from({ length: n }, (_, k) => first + k * step);
  }
  return [clamp(wx * 0.55, near, last)];
}

/** Where a bay window stands on the side `side` of the door: in the middle of the windows of that half, clear of the door and the corner; null where there is no room for it. */
export function baySpot(wx: number, side: -1 | 1, parts: FrontParts): number | null {
  const [near, far] = [doorHalf(parts.porch) + GAP + FRONT_HALF.bay, wx - cornerOf(parts.masonry) - FRONT_HALF.bay];
  if (near > far) return null;
  const half = halfColumns(wx, parts, false);
  const middle = half.length ? half.reduce((a, x) => a + x, 0) / half.length : wx * 0.55;
  return side * clamp(middle, near, far);
}

/** A front's windows. */
export function planFront(wx: number, plan: FrontPlan): Front {
  const { near, far } = bounds(wx, plan, plan.shutters);
  const reach = reachOf(plan.shutters);
  const asWas = windowColumns(wx);
  const beside = asWas.filter((x) => Math.abs(x) >= OVER_DOOR);
  if (plan.bay === null && beside.every((x) => Math.abs(x) >= doorHalf(plan.porch) + GAP + reach && Math.abs(x) <= far + 0.03)) { // (one a finger too near its corner stands in by that much)
    const within = (x: number): number => clamp(x, -far, far);
    return { low: beside.map(within), high: asWas.map((x) => (Math.abs(x) >= OVER_DOOR ? within(x) : x)) };
  }
  let half = halfColumns(wx, plan, plan.shutters);
  if (plan.bay !== null && half.length === 1) half = [clamp(Math.abs(plan.bay), near, far)]; // one column a side: on the bay's own line, and as far on the door's other side
  const left = half.map((x) => -x).reverse();
  return {
    low: [...(plan.bay !== null && plan.bay < 0 ? [] : left), ...(plan.bay !== null && plan.bay > 0 ? [] : half)],
    high: [...left, 0, ...half],
  };
}

/** Whether a front has room for its windows' shutters. */
export function shuttersFit(wx: number, parts: FrontParts): boolean {
  const { near, far } = bounds(wx, parts, true);
  return near <= far;
}

/** Whether windows at `columns` have room for their shutters, between one another and at the corners. */
export function shuttersClear(wx: number, columns: readonly number[], parts: FrontParts): boolean {
  const { far, pitch } = bounds(wx, parts, true);
  return columns.every((x, k) => Math.abs(x) <= far + 0.03 && (k === 0 || x - columns[k - 1]! >= pitch - 0.01));
}

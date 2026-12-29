/**
 * What the seventy lights show between two places (2026-12-28; docs/VEIL.md): the Elder Sign; on the way through a gate, the arch of the gate on the
 * other side; and on the way down into the dream, the seventy steps themselves, seen from above. Each light has its way through its figure, stroke by
 * stroke from the root: it runs up it as the other place is made, and back down it into the flame as that opens. Pure numbers, in the picture's
 * pixels from the figure's middle (y down): tests/deepBetween.test.ts.
 */

import { FOOT, ROOT, SEVENTY, SIGN, STEP } from './seventy';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Figure {
  /** For each light its way from the root to its place, a step of `STEP` pixels at a time; the last is where it stands. */
  readonly ways: readonly (readonly Point[])[];
  /** How far along the figure from its root each stands (0..1). */
  readonly along: readonly number[];
  /** Where on its way (0..1) the light before it on its stroke stands: from there to its own place a thread of light is seen once both do (1: there is none). */
  readonly before: readonly number[];
  /** The root, where all of them set out, and the figure's foot. */
  readonly root: Point;
  /** How high it reaches (y). */
  readonly top: number;
}

/** Points each `STEP` apart from `a` to `b`, without `a` itself; the last is `b`. */
function line(a: Point, b: Point): Point[] {
  const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / STEP));
  return Array.from({ length: n }, (_, i) => ({ x: a.x + ((b.x - a.x) * (i + 1)) / n, y: a.y + ((b.y - a.y) * (i + 1)) / n }));
}

/** The Elder Sign: up the stem, and out along a branch. */
export const THE_SIGN: Figure = (() => {
  const root = { x: 0, y: ROOT };
  const ways = SIGN.map((p) => {
    const joint = { x: 0, y: p.joint };
    const stem = p.joint < root.y - 0.01 ? [root, ...line(root, joint)] : [root];
    return p.x === 0 ? stem : [...stem, ...line(joint, p)];
  });
  return { root, ways, along: SIGN.map((p) => p.along), before: ways.map((way) => (way.length > 1 ? 1 - 1 / (way.length - 1) : 1)), top: Math.min(...SIGN.map((p) => p.y)) };
})();

/** The picture's pixels to a metre of a gate (at `door` 1), and how high over its threshold its middle is taken to be (metres). */
export const GATE_PIXELS = 17.5;
export const GATE_MIDDLE = 2.2;

/** The corners of a gate's opening, in metres from the middle of its threshold (render/gateOpenings.ts). */
export type Outline = readonly (readonly [x: number, y: number])[];

/** Its edge, from the middle of the threshold round and back there: in the gate's own pixels, about its middle. */
function round(outline: Outline): Point[] {
  const corners = outline.map(([x, y]) => ({ x: x * GATE_PIXELS, y: (GATE_MIDDLE - y) * GATE_PIXELS }));
  const foot = Math.max(...corners.map((p) => p.y));
  const root = { x: 0, y: foot };
  const n = corners.length;
  const first = corners.findIndex((p, i) => p.x <= 0 && corners[(i + 1) % n]!.x > 0 && Math.min(p.y, corners[(i + 1) % n]!.y) > foot - GATE_PIXELS); // the sill runs from this corner to the next
  const at = first < 0 ? 0 : first;
  return [root, ...Array.from({ length: n }, (_, i) => corners[(at + 1 + i) % n]!), root];
}

/** How far round the edge that place on it is which lies nearest to each point of a box about it (render/portalOutline.ts): 0 at the middle of the threshold, 255 over it, on either side. */
export function alongEdge(box: { readonly x0: number; readonly y0: number; readonly w: number; readonly h: number; readonly cols: number; readonly rows: number }, outline: Outline): Uint8Array {
  const way = round(outline);
  const legs = way.slice(1).map((b, i) => ({ a: way[i]!, x: b.x - way[i]!.x, y: b.y - way[i]!.y, long: Math.hypot(b.x - way[i]!.x, b.y - way[i]!.y) }));
  const whole = legs.reduce((sum, l) => sum + l.long, 0);
  const out = new Uint8Array(box.cols * box.rows);
  for (let j = 0; j < box.rows; j++) for (let i = 0; i < box.cols; i++) {
    const [px, py] = [(box.x0 + ((i + 0.5) / box.cols) * box.w) * GATE_PIXELS, (GATE_MIDDLE - box.y0 - ((j + 0.5) / box.rows) * box.h) * GATE_PIXELS];
    let [least, at, walked] = [Infinity, 0, 0];
    for (const l of legs) {
      const k = l.long ? Math.min(1, Math.max(0, ((px - l.a.x) * l.x + (py - l.a.y) * l.y) / (l.long * l.long))) : 0;
      const off = Math.hypot(px - l.a.x - l.x * k, py - l.a.y - l.y * k);
      if (off < least) [least, at] = [off, walked + k * l.long];
      walked += l.long;
    }
    out[j * box.cols + i] = Math.round((Math.min(at, whole - at) / (whole / 2)) * 255);
  }
  return out;
}

/** How far off a gate's opening every point about it is, over a square grid: 0 at its edge and within it, 255 at `reach` metres. `x0`, `y0`: the corner of what it covers (metres, y up from the threshold); `w`, `h`: how much. */
export interface Off {
  readonly x0: number;
  readonly y0: number;
  readonly w: number;
  readonly h: number;
  readonly cells: number;
  readonly reach: number;
  readonly data: Uint8Array;
}
export function offEdge(outline: Outline, reach = 5, cells = 96): Off {
  const [xs, ys] = [outline.map((p) => p[0]), outline.map((p) => p[1])];
  const [x0, y0] = [Math.min(...xs) - reach, Math.min(...ys) - reach];
  const [w, h] = [Math.max(...xs) + reach - x0, Math.max(...ys) + reach - y0];
  const data = new Uint8Array(cells * cells);
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
    const [px, py] = [x0 + ((i + 0.5) / cells) * w, y0 + ((j + 0.5) / cells) * h];
    let [least, within] = [Infinity, false];
    for (let k = 0; k < outline.length; k++) {
      const [[ax, ay], [bx, by]] = [outline[k]!, outline[(k + 1) % outline.length]!];
      const [ex, ey] = [bx - ax, by - ay];
      const along = Math.min(1, Math.max(0, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey || 1)));
      least = Math.min(least, Math.hypot(px - ax - ex * along, py - ay - ey * along));
      if (ay > py !== by > py && px < ax + (ex * (py - ay)) / ey) within = !within;
    }
    data[j * cells + i] = within ? 0 : Math.min(255, Math.round((least / reach) * 255));
  }
  return { x0, y0, w, h, cells, reach, data };
}

/** The opening of a gate, lit about its edge: from the middle of the threshold round both sides, in turns, to where they meet over it. */
export function gateFigure(outline: Outline): Figure {
  const about = round(outline);
  const root = about[0]!;
  const each = (way: readonly Point[]): Point[] => { // a pixel at a time along it, as far as half way round
    const whole = way.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - way[i]!.x, p.y - way[i]!.y), 0);
    const out: Point[] = [];
    for (let i = 1, walked = 0; i < way.length && walked < whole / 2; i++) {
      const [a, b] = [way[i - 1]!, way[i]!];
      const long = Math.hypot(b.x - a.x, b.y - a.y);
      for (let d = 0; d < long && walked + d < whole / 2; d++) out.push({ x: a.x + ((b.x - a.x) * d) / long, y: a.y + ((b.y - a.y) * d) / long });
      walked += long;
    }
    return out;
  };
  const sides = [each(about), each([...about].reverse())] as const;
  const half = SEVENTY / 2;
  const share = Array.from({ length: SEVENTY }, (_, i) => ((i >> 1) + 0.5) / half);
  return {
    root,
    top: Math.min(...about.map((p) => p.y)),
    along: share,
    before: share.map((k, i) => (i < 2 ? 0 : share[i - 2]! / k)),
    ways: share.map((k, i) => {
      const side = sides[i % 2]!;
      const way = side.slice(0, Math.max(2, Math.round(k * (side.length - 1)) + 1));
      return way.filter((_, j) => j % 3 === 0 || j === way.length - 1);
    }),
  };
}

/** How large a figure may stand, its foot on the line that all of them have it on and its top so far down the picture (`h`: its rows). */
const CLEAR = 0.07;
export const mostOf = (figure: Figure, h: number): number => (h * (FOOT - CLEAR)) / (figure.root.y - figure.top);

/** The point `k` (0..1) of the way along `way`. */
export function onWay(way: readonly Point[], k: number): Point {
  const at = Math.min(1, Math.max(0, k)) * (way.length - 1);
  const i = Math.min(way.length - 2, Math.floor(at));
  if (i < 0) return way[0]!;
  const [a, b, f] = [way[i]!, way[i + 1]!, at - i];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** The stair into the dream, as it is looked down on: how many steps to a turn, how much smaller each turn is than the one over it, and how far from the well's middle the first step's inner edge is. */
export const STAIR = { turn: 14, shrinks: 1.72, first: 226 } as const;

/** Where step `n` (0: the highest) has its light when we are `down` turns into the stair and it has turned by `round` (turns); and how large all is there. */
export function onStair(n: number, down: number, round: number): Point & { readonly size: number } {
  const size = STAIR.shrinks ** (down - n / STAIR.turn);
  const a = Math.PI * 2 * ((n + 0.55) / STAIR.turn + round);
  const r = STAIR.first * size * 1.16;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r, size };
}

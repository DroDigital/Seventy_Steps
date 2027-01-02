/**
 * What an eye of the investigator's is like (2027-01-02, asked for: "the eyes look especially bad from the side and afar … find out why and fix"). His model has a brow and a hollow under it, and no eye in
 * that; what was painted into the hollow, and then made out on its own faces by the line of sight, could not stand out from them: from the side it was as round as from before, and no eyeball had a part
 * in the outline of his face. So he gets what a face has there: a ball with its clear dome before the iris, which turns; two lids lying on it, as thick as lids are, that go with it; the fold over the one
 * and what is slack under the other. These are its numbers; render/film/eyes.ts puts it into his face, and shaders/wetEyes.ts, which has the ball and the edges of the lids by the same ones, lights it.
 * Render only.
 *
 * Millimetres, from the middle of the eye: x toward his temple, y up, z out of his face, from `EYE.flat` before the middle of his head.
 */

export const EYE = {
  flat: 167, // his face at an eye, before the middle of his head
  ball: 12.6, // the radius of it...
  out: 1.9, // ...how far its front stands before the face there...
  wide: [17.6, 15.3], // ...and how wide it is toward the nose and toward the temple: what fills an eye's corners is no longer the ball itself, and lies flatter
  dome: [8.2, 5.6], // the clear part's radius, and how far before the ball's middle its own lies
  iris: [6.1, 10.5], // the radius of the iris, and how far before the ball's middle that lies
  nose: [-15.2, -1.9], // the corner by the nose...
  temple: [14.3, 0.5], // ...and the other
  rise: 3.35, // how high over the line between them the edge of the upper lid goes, and how far under it that of the lower: an eye that has read all night
  sink: 4.55,
  lid: 1.65, // how thick a lid is
  goes: [0.92, 0.34], // how much of what the iris goes up and down the lids go with it
} as const;
/** The middle of his right eye and of his left, at rest. */
export const EYES_AT = [[-42.8, 1735.7], [28.2, 1735.7]] as const;
/** The bit of flesh in the corner by the nose: where, from that corner, how wide and high, and how far it stands out. */
export const FLESH = { at: [1.9, 0.2], wide: [1.9, 1.5], high: 1.5 } as const;
/** An edge's way from corner to corner, 1 at its farthest: k s^a (1 - s)^b. Steep at the nose, and highest a little before the middle; the lower one hangs lowest past it. */
export const OVER = [2.4914, 0.62, 0.7] as const;
export const UNDER = [3.6442, 1.1, 0.8] as const;

/** How an eye stands: where it looks (the sines of how far it is turned toward the temple and up), and how far it is shut, 0 to 1. */
export interface Looks {
  aside: number;
  up: number;
  shut: number;
}
export const AT_REST: Looks = { aside: 0, up: 0, shut: 0 };

export const between = (a: number, b: number, k: number): number => a + (b - a) * k;
export const smooth = (from: number, to: number, x: number): number => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
const bell = (x: number, wide: number): number => {
  const k = (x / wide) ** 2;
  return k > 9 ? 0 : Math.exp(-k);
};
/** The greater of two, with no edge where they meet. */
const most = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + h * h * k * 0.25;
};
const arch = ([k, a, b]: typeof OVER | typeof UNDER, s: number): number => k * s ** a * (1 - s) ** b;

/** All of it that goes by how far across an eye a place is, and by nothing that moves: told once for every corner there is. */
export interface Column {
  readonly x: number;
  readonly line: number; // the height of the line between its corners
  readonly over: number; // how much of the upper lid's rise there is, and of the lower one's sinking
  readonly under: number;
  readonly thick: number; // how thick a lid is: hardly at all in the corners
  readonly fold: number; // how high the fold is that the upper one goes into: low at the nose, and hanging over the edge again toward the temple
  readonly full: number; // how much it is two lids, and not the corner they are one in
  readonly wide: number; // what is left for the ball's height (the square of it, of 1)
  readonly flesh: number;
  readonly sinks: number; // how deep his skin may sink between the ball and the bone under an eye, and over it
  readonly hollow: number;
  readonly beside: number; // how much of what is beside an eye is made here
}
export function column(x: number): Column {
  const s = Math.min(1, Math.max(0, (x - EYE.nose[0]) / (EYE.temple[0] - EYE.nose[0])));
  const corner = Math.min(s, 1 - s);
  const line = between(EYE.nose[1], EYE.temple[1], s);
  const over = arch(OVER, s);
  const aside = smooth(7, EYE.temple[0], x);
  return {
    x, line, over,
    under: arch(UNDER, s),
    thick: EYE.lid * between(0.25, 1, smooth(0, 0.14, corner)),
    fold: line + EYE.rise * over + 1.7 + 1.9 * smooth(0, 0.35, s) - 1.5 * smooth(0.55, 1, s),
    full: smooth(0, 0.16, corner),
    wide: 1 - (x / (x < 0 ? EYE.wide[0] : EYE.wide[1])) ** 2,
    flesh: FLESH.high * bell(x - EYE.nose[0] - FLESH.at[0], FLESH.wide[0]),
    sinks: between(-1.7, -5, aside),
    hollow: between(-7.5, -5, aside),
    beside: (1 - smooth(0.6, 8.6, x - EYE.temple[0])) * (1 - smooth(0.4, 4.8, EYE.nose[0] - x)),
  };
}

/** How high the edge of the lower lid is, and that of the upper. */
export const lowerEdge = (c: Column, { up, shut }: Looks): number => c.line - (EYE.sink - up * EYE.ball * EYE.goes[1] - 0.9 * shut) * c.under;
export const upperEdge = (c: Column, its: Looks): number => between(c.line + (EYE.rise + its.up * EYE.ball * EYE.goes[0]) * c.over, lowerEdge(c, its) + 0.05, its.shut);

/** How far outside the opening between his lids a place is, as they stand open at rest. */
export function outside(c: Column, y: number): number {
  for (const [cx, cy, past] of [[...EYE.nose, c.x <= EYE.nose[0]], [...EYE.temple, c.x >= EYE.temple[0]]] as const) if (past) return Math.hypot(c.x - cx, y - cy);
  return Math.max(y - upperEdge(c, AT_REST), lowerEdge(c, AT_REST) - y);
}

/** How far the ball stands out. */
export function ballAt(c: Column, y: number, { aside, up }: Looks): number {
  const white = EYE.ball * Math.sqrt(Math.max(c.wide - (y / EYE.ball) ** 2, 0.02));
  const [bx, by] = [c.x - aside * EYE.dome[1], y - up * EYE.dome[1]];
  const in_ = EYE.dome[0] ** 2 - bx * bx - by * by;
  const dome = in_ > 0 ? Math.sqrt(Math.max(1 - aside * aside - up * up, 0.05)) * EYE.dome[1] + Math.sqrt(in_) : 0;
  return most(white, dome, 0.5) - EYE.ball + EYE.out + (c.flesh > 1e-3 ? c.flesh * bell(y - EYE.nose[1] - FLESH.at[1], FLESH.wide[1]) : 0);
}

/** How much of what one sees of him there is made here, and not as his model has it: all of it on his lids, and nothing any more at the brow, the nose, the cheek and the temple. */
export function share(c: Column, y: number): number {
  if (!c.beside) return 0;
  const low = c.line - EYE.sink * c.under;
  return c.beside * (1 - smooth(c.fold - 0.4, c.fold + 3, y)) * (1 - smooth(3.5, 12, low - y));
}

/** How far his lids stand out, and what is over and under them. */
export function lidAt(c: Column, y: number, its: Looks): number {
  const lies = most(ballAt(c, y, its), between(c.hollow, c.sinks, smooth(1, -5, y)), 1.6) + c.thick;
  const [high, low] = [upperEdge(c, its), lowerEdge(c, its)];
  if (y >= (high + low) / 2) {
    const v = y - high;
    const fold = y - (c.fold + 0.3 * its.up * EYE.ball * EYE.goes[0] * c.over - 0.9 * its.shut);
    const slack = 1 - 0.65 * its.shut;
    return lies + c.full * (-0.5 * bell(v, 0.42) + 0.2 * bell(v - 1.3, 0.8) - 0.85 * slack * bell(fold, 0.55) + 1.5 * slack * smooth(0, 1.9, fold));
  }
  const v = low - y;
  return lies + c.full * (-0.35 * bell(v, 0.5) + 0.45 * bell(v - 2.9, 1.9) - 0.12 * bell(v - 4.6, 0.55) - 0.4 * bell(v - 7.6, 1.9));
}

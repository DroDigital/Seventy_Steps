/**
 * What keeps one from falling: stone balusters under a coping, a parapet plain or pierced, iron uprights with their scrolls, a joiner's handrail on turned balusters, a board nailed
 * to posts, a rope, a kerb. One call draws a whole run along a line that may turn corners and climb a stair; part of it may be gone, its ends torn, its bars bent.
 *
 * The line is the middle of its foot, as [x, y, z]. The names are those the plans know (docs/CHAMBERS.md `RailId`), and some besides.
 */

import { add3, clamp, cross3, dot3, len3, lerp, mad3, mix3, mul3, norm3, Parts, stream, sub3, type Slot, type Tone, type V2, type V3 } from './mesh';
import { bar, coping, handrail, pen, rod, scaled, type Profile } from './profile';
import { beam, block, lump, stone } from './stone';
import { freeTrack, ringTrack, sweep } from './sweep';
import { foil } from './windows';

export type RailKind = 'parapet' | 'pierced' | 'balustrade' | 'iron' | 'timber' | 'turned' | 'plank' | 'rope' | 'kerb';

export interface RailOptions {
  kind: RailKind;
  line: readonly V3[]; // the middle of its foot
  closed?: boolean;
  high?: number;
  post?: number; // about how far its posts stand apart
  ends?: readonly [boolean, boolean]; // whether a post (a newel, a pedestal) stands at its first and its last point (both)
  gone?: readonly (readonly [from: number, to: number])[]; // metres along it that have fallen: torn ends, bent bars
  worn?: number; // 0..1: how many of its balusters and bars are missing or bent (0)
  out?: 1 | -1; // which side is the drop: 1 its right as it goes (an iron rail's scrolls, a parapet's weathering)
  slot?: Slot;
  seed?: number;
  tone?: Tone;
}

const HIGH: Record<RailKind, number> = { parapet: 1.05, pierced: 1.05, balustrade: 1.05, iron: 1.05, timber: 1.02, turned: 0.92, plank: 0.95, rope: 0.95, kerb: 0.4 };
export const THICK: Record<RailKind, number> = { parapet: 0.28, pierced: 0.24, balustrade: 0.24, iron: 0.08, timber: 0.12, turned: 0.08, plank: 0.1, rope: 0.08, kerb: 0.3 };
const POST: Record<RailKind, number> = { parapet: 3.2, pierced: 2.6, balustrade: 2.6, iron: 2, timber: 1.9, turned: 9, plank: 1.7, rope: 1.8, kerb: 1.1 };

interface Run { at: V3[]; length: number; from: number; torn: readonly [boolean, boolean]; post: readonly [boolean, boolean] }

export function rail(o: RailOptions): Parts {
  const out = new Parts();
  const line = o.closed ? [...o.line, o.line[0]] : o.line;
  const seed = o.seed ?? 1;
  runsOf(line, o).forEach((run, i) => {
    const own = { ...o, seed: seed * 7 + i, high: o.high ?? HIGH[o.kind] };
    DRAW[o.kind](out, run, own, stream(own.seed * 53));
  });
  return out;
}

type Own = RailOptions & { high: number; seed: number };

/** What is left of the line between the gaps in it. */
function runsOf(line: readonly V3[], o: RailOptions): Run[] {
  const marks = [0];
  for (let i = 0; i + 1 < line.length; i++) marks.push(marks[i] + len3(sub3(line[i + 1], line[i])));
  const total = marks[marks.length - 1];
  const gaps = [...(o.gone ?? [])].map(([a, b]) => [clamp(a, 0, total), clamp(b, 0, total)] as const).sort((a, b) => a[0] - b[0]);
  const out: Run[] = [];
  let from = 0;
  const put = (a: number, b: number): void => {
    if (b - a < 0.15) return;
    const at: V3[] = [pointAt(line, marks, a)];
    line.forEach((p, i) => marks[i] > a + 1e-4 && marks[i] < b - 1e-4 && at.push(p));
    at.push(pointAt(line, marks, b));
    const [first, last] = [a < 1e-6, b > total - 1e-6];
    out.push({ at, length: b - a, from: a, torn: [!first, !last], post: [first ? (o.closed ? true : o.ends?.[0] ?? true) : false, last ? (o.closed ? false : o.ends?.[1] ?? true) : false] });
  };
  for (const [a, b] of gaps) {
    put(from, a);
    from = Math.max(from, b);
  }
  put(from, total);
  return out;
}
function pointAt(line: readonly V3[], marks: readonly number[], s: number): V3 {
  let i = 0;
  while (i + 2 < line.length && marks[i + 1] < s) i++;
  return mix3(line[i], line[i + 1], clamp((s - marks[i]) / Math.max(1e-9, marks[i + 1] - marks[i])));
}

/** A run's own measure: where it is at so many metres, and which way it goes there, and its corners. */
function gauge(run: Run): { at: (s: number) => V3; way: (s: number) => V3; yaw: (s: number) => number; corners: number[] } {
  const marks = [0];
  for (let i = 0; i + 1 < run.at.length; i++) marks.push(marks[i] + len3(sub3(run.at[i + 1], run.at[i])));
  const way = (s: number): V3 => {
    let i = 0;
    while (i + 2 < run.at.length && marks[i + 1] <= s) i++;
    return norm3(sub3(run.at[i + 1], run.at[i]));
  };
  const corners: number[] = [];
  for (let i = 1; i + 1 < run.at.length; i++) {
    const [a, b] = [norm3(sub3(run.at[i], run.at[i - 1])), norm3(sub3(run.at[i + 1], run.at[i]))];
    if (dot3(a, b) < 0.93) corners.push(marks[i]);
  }
  return { at: (s) => pointAt(run.at, marks, s), way, yaw: (s) => { const d = way(s); return Math.atan2(d[0], d[2]); }, corners };
}

/** Where posts stand: at the ends that have one, at every corner, and between them no farther apart than `each`. */
function postsOf(run: Run, corners: readonly number[], each: number): number[] {
  const fixed = [0, ...corners, run.length];
  const out: number[] = [];
  for (let i = 0; i + 1 < fixed.length; i++) {
    const [a, b] = [fixed[i], fixed[i + 1]];
    const n = Math.max(1, Math.round((b - a) / each));
    for (let k = i ? 0 : 1; k < n; k++) out.push(a + ((b - a) * k) / n);
  }
  if (run.post[0]) out.unshift(0);
  if (run.post[1]) out.push(run.length);
  return out;
}

const lift = (at: readonly V3[], y: number): V3[] => at.map((p): V3 => [p[0], p[1] + y, p[2]]);

/** A profile given about the line's middle (x to its right, y up), along a run at a height. */
function along(out: Parts, run: Run, p: Profile, y: number, slot: Slot, o: Own, more: { stones?: number; soft?: number } = {}): void {
  sweep(out, p, freeTrack(lift(run.at, y), [0, 1, 0], false, more.soft ?? 20), {
    slot, seed: o.seed, tone: o.tone, stones: more.stones, start: run.torn[0] ? 'broken' : 'flat', end: run.torn[1] ? 'broken' : 'flat',
  });
}

/** A turned or cut upright of stone or wood: its outline by height (0..1) and breadth (0..1), round. */
const VASE: readonly V2[] = [[0, 0.72], [0.07, 0.72], [0.075, 0.5], [0.1, 0.62], [0.13, 0.5], [0.2, 0.82], [0.3, 1], [0.42, 0.9], [0.6, 0.52], [0.76, 0.4], [0.8, 0.42], [0.81, 0.58], [0.845, 0.58], [0.86, 0.42], [0.93, 0.5], [0.935, 0.72], [1, 0.72]];
const SPINDLE: readonly V2[] = [[0, 1], [0.2, 1], [0.205, 0.55], [0.225, 0.85], [0.25, 0.5], [0.3, 0.9], [0.4, 0.95], [0.62, 0.55], [0.76, 0.42], [0.78, 0.62], [0.8, 0.44], [0.82, 1], [1, 1]];

export function turnedPost(out: Parts, at: V3, high: number, r: number, form: readonly V2[], slot: Slot, sides: number, seed: number, tone?: Tone): void {
  const pts = form.map(([t]): V3 => [0, t * high, 0]);
  const size = (s: number): number => {
    const t = s / high;
    for (let i = 0; i + 1 < form.length; i++) if (t <= form[i + 1][0] + 1e-6) return lerp(form[i][1], form[i + 1][1], clamp((t - form[i][0]) / Math.max(1e-6, form[i + 1][0] - form[i][0])));
    return form[form.length - 1][1];
  };
  const own = new Parts();
  sweep(own, rod(r, sides), freeTrack(pts, [0, 0, 1]), { slot, seed, tone, size });
  out.add(own, { at });
}

const DRAW: Record<RailKind, (out: Parts, run: Run, o: Own, r: () => number) => void> = {
  parapet(out, run, o) {
    const [slot, t] = [o.slot ?? 'trim', THICK.parapet];
    const cap = 0.17;
    along(out, run, flat(t, o.high - cap + 0.01), -0.03, 'wall', o);
    along(out, run, coping(t, cap, 0.05), o.high - cap, slot, o, { stones: 1.1 });
  },

  pierced(out, run, o) {
    // Panels of trefoils or quatrefoils cut through, between piers; as along a tower's head or a gallery's front.
    const [slot, t] = [o.slot ?? 'trim', THICK.pierced];
    const g = gauge(run);
    const posts = postsOf(run, g.corners, o.post ?? POST.pierced);
    along(out, run, coping(t, 0.16, 0.04), o.high - 0.16, slot, o, { stones: 1 });
    along(out, run, flat(t, 0.16), -0.03, slot, o, { stones: 1 });
    const [y0, y1] = [0.13, o.high - 0.15];
    const stops = [0, ...posts.filter((s) => s > 0.01 && s < run.length - 0.01), run.length];
    for (let i = 0; i + 1 < stops.length; i++) {
      const [a, b] = [stops[i], stops[i + 1]];
      const size = y1 - y0;
      const n = Math.max(1, Math.round((b - a) / size));
      for (let k = 0; k < n; k++) foilPanel(out, g, lerp(a, b, k / n), lerp(a, b, (k + 1) / n), y0, y1, t * 0.5, slot, o.tone);
    }
    for (const s of posts) pedestal(out, g, s, 0.3, o.high + 0.04, slot, o);
  },

  balustrade(out, run, o, r) {
    const [slot, t] = [o.slot ?? 'trim', THICK.balustrade];
    const g = gauge(run);
    const posts = postsOf(run, g.corners, o.post ?? POST.balustrade);
    const [foot, head] = [0.14, 0.15];
    along(out, run, flat(t, foot + 0.03), -0.03, slot, o, { stones: 1.2 });
    along(out, run, railStone(t + 0.06, head), o.high - head, slot, o, { stones: 1.3 });
    const stops = [0, ...posts.filter((s) => s > 0.01 && s < run.length - 0.01), run.length];
    for (let i = 0; i + 1 < stops.length; i++) {
      const [a, b] = [stops[i], stops[i + 1]];
      const n = Math.max(1, Math.round((b - a - 0.2) / 0.235));
      for (let k = 0; k < n; k++) {
        if (r() < (o.worn ?? 0)) continue;
        const s = lerp(a + 0.12, b - 0.12, (k + 0.5) / n);
        const p = g.at(s);
        turnedPost(out, [p[0], p[1] + foot - 0.02, p[2]], o.high - head - foot + 0.05, 0.085, VASE, slot, 8, o.seed + i * 40 + k, o.tone);
      }
    }
    for (const s of posts) pedestal(out, g, s, 0.34, o.high + 0.03, slot, o);
  },

  iron(out, run, o, r) {
    const slot = o.slot ?? 'iron';
    const g = gauge(run);
    const posts = postsOf(run, g.corners, o.post ?? POST.iron);
    along(out, run, scaled({ closed: true, knots: bar(0.05, 0.022, 0.008).knots }, 1), o.high - 0.011, slot, o);
    along(out, run, bar(0.028, 0.012), 0.11, slot, o);
    along(out, run, bar(0.022, 0.012), o.high - 0.17, slot, o);
    for (const s of posts) {
      const p = g.at(s);
      beam(out, [p[0], p[1] - 0.05, p[2]], [p[0], p[1] + o.high - 0.01, p[2]], 0.034, 0.034, { slot, seed: o.seed, bevel: 0.006, rough: 0, tone: o.tone, up: g.way(s) });
      turnedPost(out, [p[0], p[1] + o.high - 0.005, p[2]], 0.11, 0.032, [[0, 0.5], [0.2, 0.5], [0.24, 0.8], [0.55, 1], [0.85, 0.6], [1, 0.05]], slot, 8, 1, o.tone);
      // its foot is held in a small cup of lead, its back stayed by a scroll on the side of the drop
      block(out, [p[0], p[1] - 0.02, p[2]], [0.085, 0.05, 0.085], { slot, seed: o.seed + 1, bevel: 0.012, rough: 0.001, tone: o.tone });
      const side = mul3(norm3(cross3(g.way(s), [0, 1, 0])), o.out ?? 1);
      scroll(out, [p[0], p[1] + 0.11, p[2]], side, 0.2, 0.42, slot, o);
    }
    const stops = [0, ...posts.filter((s) => s > 0.01 && s < run.length - 0.01), run.length];
    for (let i = 0; i + 1 < stops.length; i++) {
      const [a, b] = [stops[i], stops[i + 1]];
      const n = Math.max(2, Math.round((b - a) / 0.15));
      for (let k = 1; k < n; k++) {
        const torn = o.worn ?? 0;
        if (r() < torn * 0.5) continue;
        const s = lerp(a, b, k / n);
        const p = g.at(s);
        const bent = r() < torn ? (r() - 0.5) * 0.3 : 0;
        const side = cross3(g.way(s), [0, 1, 0]);
        const mid: V3 = [p[0] + side[0] * bent, p[1] + o.high * 0.52, p[2] + side[2] * bent];
        const pts: V3[] = bent ? [[p[0], p[1] + 0.1, p[2]], mid, [p[0], p[1] + o.high - 0.16, p[2]]] : [[p[0], p[1] + 0.1, p[2]], [p[0], p[1] + o.high - 0.16, p[2]]];
        if (Math.abs((k % 4) - 2) < 0.5 && !bent) {
          // every fourth a twisted bar with a collar
          sweep(out, bar(0.019, 0.019), freeTrack(pts, [0, 0, 1]), { slot, tone: o.tone, step: 0.05, turn: (q) => clamp((q - 0.16) / 0.4) * Math.PI * 2.5 });
          block(out, [p[0], p[1] + o.high * 0.42, p[2]], [0.036, 0.03, 0.036], { slot, bevel: 0.006, rough: 0, tone: o.tone });
        } else sweep(out, rod(0.0095, 5), freeTrack(pts, [0, 0, 1]), { slot, tone: o.tone });
      }
    }
  },

  timber(out, run, o, r) {
    // A carpenter's: squared posts with their arrises off, a rail let into them, slats or two bars.
    const slot = o.slot ?? 'timber';
    const g = gauge(run);
    const posts = postsOf(run, g.corners, o.post ?? POST.timber);
    along(out, run, bar(0.095, 0.075, 0.014), o.high - 0.04, slot, o);
    along(out, run, bar(0.05, 0.075, 0.008), 0.14, slot, o);
    for (const s of posts) {
      const p = g.at(s);
      sweep(out, bar(0.115, 0.115, 0.014), freeTrack([[p[0], p[1] - 0.16, p[2]], [p[0], p[1] + o.high + 0.06, p[2]]], g.way(s)), { slot, seed: o.seed + s, tone: o.tone, end: 'flat', start: 'flat' });
      block(out, [p[0], p[1] + o.high + 0.06, p[2]], [0.15, 0.03, 0.15], { slot, seed: o.seed + s, bevel: 0.01, rough: 0, tone: o.tone });
    }
    const stops = [0, ...posts.filter((s) => s > 0.01 && s < run.length - 0.01), run.length];
    for (let i = 0; i + 1 < stops.length; i++) {
      const [a, b] = [stops[i], stops[i + 1]];
      const n = Math.max(2, Math.round((b - a) / 0.19));
      for (let k = 1; k < n; k++) {
        if (r() < (o.worn ?? 0)) continue;
        const p = g.at(lerp(a, b, k / n));
        const lean = r() < (o.worn ?? 0) ? (r() - 0.5) * 0.3 : (r() - 0.5) * 0.008;
        const d = g.way(lerp(a, b, k / n));
        beam(out, [p[0], p[1] + 0.15, p[2]], [p[0] + d[0] * lean, p[1] + o.high - 0.06, p[2] + d[2] * lean], 0.022, 0.062, { slot: 'board', seed: o.seed + i * 30 + k, bevel: 0.003, rough: 0.001, tone: o.tone, up: d });
      }
    }
  },

  turned(out, run, o, r) {
    // A house's of 1740: a moulded rail on turned balusters, its newel a small column.
    const slot = o.slot ?? 'board';
    const g = gauge(run);
    along(out, run, handrail(1.05), o.high, slot, o);
    for (const s of postsOf(run, g.corners, o.post ?? POST.turned)) {
      const p = g.at(s);
      turnedPost(out, [p[0], p[1] - 0.05, p[2]], o.high + 0.09, 0.055, SPINDLE, slot, 10, o.seed, o.tone);
      block(out, [p[0], p[1] - 0.06, p[2]], [0.125, 0.25, 0.125], { slot, seed: o.seed, bevel: 0.006, rough: 0, tone: o.tone });
      turnedPost(out, [p[0], p[1] + o.high + 0.02, p[2]], 0.05, 0.09, [[0, 0.85], [0.3, 1], [0.8, 0.9], [1, 0.3]], slot, 12, o.seed, o.tone);
    }
    const n = Math.max(1, Math.round(run.length / 0.125));
    for (let k = 1; k < n; k++) {
      if (r() < (o.worn ?? 0)) continue;
      const p = g.at((run.length * k) / n);
      turnedPost(out, [p[0], p[1] - 0.01, p[2]], o.high - 0.05, 0.022, SPINDLE, slot, 6, o.seed + k, o.tone);
    }
  },

  plank(out, run, o, r) {
    const slot = o.slot ?? 'board';
    const g = gauge(run);
    const posts = postsOf(run, g.corners, o.post ?? POST.plank);
    for (const s of posts) {
      const p = g.at(s);
      beam(out, [p[0], p[1] - 0.2, p[2]], [p[0] + (r() - 0.5) * 0.05, p[1] + o.high + 0.05 + r() * 0.08, p[2] + (r() - 0.5) * 0.05], 0.09, 0.09, { slot: 'timber', seed: o.seed + s * 3, bevel: 0.008, rough: 0.006, tone: o.tone, up: g.way(s) });
    }
    const stops = [...new Set([0, ...posts, run.length])];
    for (let i = 0; i + 1 < stops.length; i++) {
      for (const [y, w] of [[o.high - 0.05, 0.16], [o.high * 0.52, 0.13]] as const) {
        if (r() < (o.worn ?? 0)) continue;
        const [a, b] = [g.at(stops[i] - (i ? 0.1 : 0)), g.at(stops[i + 1] + 0.08)];
        const side = mul3(norm3(cross3(g.way((stops[i] + stops[i + 1]) / 2), [0, 1, 0])), 0.058 * -(o.out ?? 1));
        const [j, k] = [(r() - 0.5) * 0.06, (r() - 0.5) * 0.06];
        beam(out, [a[0] + side[0], a[1] + y + j, a[2] + side[2]], [b[0] + side[0], b[1] + y + k, b[2] + side[2]], 0.026, w, { slot, seed: o.seed + i * 7 + w * 100, bevel: 0.004, rough: 0.004, tone: o.tone });
      }
    }
  },

  rope(out, run, o, r) {
    const g = gauge(run);
    const posts = [...new Set([0, ...postsOf(run, g.corners, o.post ?? POST.rope), run.length])].sort((a, b) => a - b);
    const heads = posts.map((s) => {
      const p = g.at(s);
      const h: V3 = [p[0] + (r() - 0.5) * 0.06, p[1] + o.high + 0.06, p[2] + (r() - 0.5) * 0.06];
      beam(out, [p[0], p[1] - 0.2, p[2]], h, 0.075, 0.075, { slot: 'timber', seed: o.seed + s, bevel: 0.012, rough: 0.006, tone: o.tone, up: g.way(s) });
      for (const y of [0.05, 0.47]) sweep(out, rod(0.014, 5), ringTrack(0.06, h[1] - y - 0.03, 8, [lerp(h[0], p[0], y), lerp(h[2], p[2], y)]), { slot: 'rope', wall: false });
      return h;
    });
    for (let i = 0; i + 1 < heads.length; i++) {
      for (const y of [0.07, 0.49]) {
        const [a, b] = [mad3(heads[i], [0, 1, 0], -y), mad3(heads[i + 1], [0, 1, 0], -y)];
        const sag = len3(sub3(b, a)) * (0.055 + r() * 0.05);
        const pts = [...Array(9).keys()].map((k): V3 => mad3(mix3(a, b, k / 8), [0, 1, 0], -sag * (1 - (k / 4 - 1) ** 2)));
        sweep(out, rod(0.014, 6), freeTrack(pts, [0, 1, 0], false, 60), { slot: 'rope', tone: o.tone, turn: (s) => s * 22, step: 0.12 });
      }
    }
  },

  kerb(out, run, o) {
    const t = THICK.kerb;
    along(out, run, { closed: true, knots: pen(t / 2, -0.05).to(t / 2, o.high - 0.05).to(t / 2 - 0.05, o.high).to(-t / 2 + 0.05, o.high).to(-t / 2, o.high - 0.05).to(-t / 2, -0.05).knots }, 0, o.slot ?? 'trim', o, { stones: o.post ?? POST.kerb });
  },
};

/** A wall's body: its foot on the line. */
const flat = (w: number, h: number): Profile => pen(w / 2, 0).to(w / 2, h).to(-w / 2, h).to(-w / 2, 0).done(true);
/** The stone rail over balusters: a fillet, a swelling side, a top just rounded to throw the rain. */
const railStone = (w: number, h: number): Profile => {
  const half = pen(w / 2 - 0.045, 0, 3).to(w / 2 - 0.045, h * 0.18).ovolo(w / 2, h * 0.52).to(w / 2, h * 0.84).to(w / 2 - 0.03, h).knots;
  return { closed: true, knots: [...half, ...[...half].reverse().map((k, i) => ({ ...k, x: -k.x, soft: i > 0 && k.soft }))] };
};

function pedestal(out: Parts, g: ReturnType<typeof gauge>, s: number, w: number, high: number, slot: Slot, o: Own): void {
  const p = g.at(s);
  const own = new Parts();
  const c = { slot, seed: o.seed + Math.round(s * 10), tone: o.tone, rough: 0.002 };
  block(own, [0, -0.06, 0], [w, 0.22, w], { ...c, bevel: 0.015 });
  block(own, [0, 0.16, 0], [w - 0.05, high - 0.3, w - 0.05], { ...c, bevel: 0.01 });
  block(own, [0, high - 0.14, 0], [w + 0.05, 0.1, w + 0.05], { ...c, bevel: 0.022 });
  const b: V3[] = [];
  for (let i = 0; i < 8; i++) b.push([(i & 1 ? 1 : -1) * (i & 2 ? 0.02 : w / 2), high - 0.045 + (i & 2 ? 0.11 : 0), (i & 4 ? 1 : -1) * (i & 2 ? 0.02 : w / 2)]);
  stone(own, b, { ...c, bevel: 0.004, rough: 0 });
  out.add(own, { at: p, yaw: g.yaw(s) });
}

/** A flat bar curled at both ends: the smith's S, from a post's foot outward. */
export function scroll(out: Parts, at: V3, side: V3, wide: number, high: number, slot: Slot, o: { tone?: Tone }): void {
  const pts: V3[] = [];
  const curl = (cx: number, cy: number, r0: number, a0: number, a1: number): void => {
    const n = 11;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = lerp(a0, a1, t);
      const r = r0 * lerp(0.24, 1, a1 > a0 ? t : 1 - t);
      pts.push([at[0] + side[0] * (cx + Math.cos(a) * r), at[1] + cy + Math.sin(a) * r, at[2] + side[2] * (cx + Math.cos(a) * r)]);
    }
  };
  const r = wide * 0.5;
  curl(wide * 0.55, r * 0.9, r, -Math.PI * 1.2, Math.PI * 0.75);
  curl(wide * 0.3, high - r * 0.5, r * 0.5, Math.PI * 2.1, -Math.PI * 0.1);
  sweep(out, bar(0.008, 0.024), freeTrack(pts, () => cross3(side, [0, 1, 0]), false, 40), { slot, tone: o.tone, start: 'flat', end: 'flat' });
}

/** A panel with a foiled hole through it, between two places of a run. */
function foilPanel(out: Parts, g: ReturnType<typeof gauge>, s0: number, s1: number, y0: number, y1: number, thick: number, slot: Slot, tone?: Tone): void {
  const [a, b] = [g.at(s0), g.at(s1)];
  const d = sub3(b, a);
  const l = Math.hypot(d[0], d[2]);
  const way: V3 = [d[0] / l, 0, d[2] / l];
  const n: V3 = [-way[2], 0, way[0]];
  const put = (x: number, y: number, z: number): V3 => [a[0] + way[0] * x + n[0] * z, a[1] + (d[1] * x) / l + y, a[2] + way[2] * x + n[2] * z];
  const r = Math.min(l, y1 - y0) / 2 - 0.045;
  const hole = foil(4, r, 4).map(([x, y]): V2 => [l / 2 + x, (y0 + y1) / 2 + y]);
  const edge: V2[] = [[0, y0], [l, y0], [l, y1], [0, y1]];
  for (const z of [1, -1]) out.sheet(slot).face(edge.map(([x, y]) => put(x, y, (z * thick) / 2)), mul3(n, z), tone, 0.92, [s0, 0], [0, 1, 0], [hole.map(([x, y]) => put(x, y, (z * thick) / 2))]);
  for (let i = 0; i < hole.length; i++) {
    const [p, q] = [hole[i], hole[(i + 1) % hole.length]];
    const m: V3 = add3(mul3(way, l / 2 - (p[0] + q[0]) / 2), [0, (y0 + y1) / 2 - (p[1] + q[1]) / 2, 0]);
    const e = norm3(cross3(n, sub3(put(q[0], q[1], 0), put(p[0], p[1], 0))));
    out.sheet(slot).face([put(p[0], p[1], thick / 2), put(q[0], q[1], thick / 2), put(q[0], q[1], -thick / 2), put(p[0], p[1], -thick / 2)], dot3(e, m) < 0 ? mul3(e, -1) : e, tone, 0.72);
  }
}

/** What lies under a gap in a rail: its stones, or a bar or two. */
export function fallenRail(o: { kind: RailKind; n?: number; seed?: number; tone?: Tone }): Parts {
  const out = new Parts();
  const r = stream((o.seed ?? 1) * 31);
  const n = o.n ?? 5;
  for (let i = 0; i < n; i++) {
    const at: V3 = [(r() - 0.5) * 1.6, 0, (r() - 0.5) * 1.1];
    const a = r() * Math.PI;
    const d: V3 = [Math.cos(a), 0, Math.sin(a)];
    if (o.kind === 'iron') beam(out, [at[0], 0.02, at[2]], mad3([at[0], 0.02 + r() * 0.2, at[2]], d, 0.8), 0.02, 0.02, { slot: 'iron', bevel: 0.002, rough: 0.01, seed: i });
    else if (o.kind === 'timber' || o.kind === 'plank' || o.kind === 'turned' || o.kind === 'rope') beam(out, [at[0], 0.03, at[2]], mad3([at[0], 0.03 + r() * 0.1, at[2]], d, 0.5 + r() * 0.6), 0.03, 0.08, { slot: 'board', seed: i, rough: 0.006 });
    else if (o.kind === 'balustrade' && i % 2) {
      const own = new Parts();
      turnedPost(own, [0, -0.36, 0], 0.72, 0.085, VASE, 'trim', 8, i, o.tone);
      out.add(own, { at: [at[0], 0.075, at[2]], pitch: Math.PI / 2, yaw: a });
    } else lump(out, at, [0.34 + r() * 0.3, 0.18 + r() * 0.1, 0.26], (o.seed ?? 1) * 9 + i, { slot: 'trim' });
  }
  return out;
}

/**
 * What stands in a chamber or out of its walls, placed (2026-12-31, docs/CHAMBERS.md §2 `WallFeature`, `ColumnRow`, `Mass`): the drawing builds each where it is told here, and solids.ts makes
 * solid what a body can walk into, so that the two never part.
 *
 * A wall's relief is spaced along its **runs**: the stretches between true corners, a round wall being one run without an end. Pilasters stand at the bays' ends and never in a corner;
 * niches and blind arches in the bays' middles. Whatever would stand in a way's opening, or in a hand's breadth beside it, is left out. Pure.
 */

import { CHAMBER, type OnWall, type Side, type WallFeature } from '../../data/chambers';
import { frameIn, nearestOn, outlineOf, toWorld, wayOut, wound } from './outline';
import { roofAt } from './surfaces';
import type { ChamberLayout, ColumnLayout, FeatureLayout, MassLayout, WayLayout } from './types';

/** A stretch of one side of the outline. */
interface Stretch {
  edge: number;
  s0: number;
  s1: number;
}

const SIDES: Readonly<Record<Side, readonly [number, number]>> = { 'u+': [1, 0], 'u-': [-1, 0], 'v+': [0, 1], 'v-': [0, -1] };
const LOOKS = Math.cos((50 * Math.PI) / 180);
const CORNER = Math.cos((35 * Math.PI) / 180);

const lengthOf = (c: ChamberLayout, i: number): number => {
  const [a, b] = [c.outline[i]!, c.outline[(i + 1) % c.outline.length]!];
  return Math.hypot(b.x - a.x, b.z - a.z);
};

/** The runs of wall a feature goes along. `closed`: one that comes round to its own start. */
export function runsOn(c: ChamberLayout, on: OnWall = 'all'): { parts: Stretch[]; closed: boolean }[] {
  const n = c.outline.length;
  if (Array.isArray(on)) {
    const [p, q] = (on as readonly [readonly [number, number], readonly [number, number]]).map((w) => toWorld(c.frame, w[0], w[1])) as [{ x: number; z: number }, { x: number; z: number }];
    const [a, b] = [nearestOn(c.outline, p.x, p.z), nearestOn(c.outline, q.x, q.z)];
    const parts: Stretch[] = [];
    for (let i = a.edge, guard = 0; guard <= n; guard++, i = (i + 1) % n) {
      const last = i === b.edge && (guard > 0 || b.s >= a.s);
      parts.push({ edge: i, s0: guard ? 0 : a.s, s1: last ? b.s : lengthOf(c, i) });
      if (last) break;
    }
    return [{ parts: parts.filter((s) => s.s1 - s.s0 > 1e-3), closed: false }];
  }
  const want = on === 'all' ? null : SIDES[on as Side];
  const looks = (i: number): boolean => {
    if (!want) return true;
    const o = wayOut(c.outline, i);
    const m = toWorld({ ...c.frame, x: 0, z: 0 }, want[0], want[1]);
    return o.x * m.x + o.z * m.z >= LOOKS;
  };
  const corner = (i: number): boolean => { // between side i and the next
    const [p, q] = [wayOut(c.outline, i), wayOut(c.outline, (i + 1) % n)];
    return p.x * q.x + p.z * q.z < CORNER || !looks(i) || !looks((i + 1) % n);
  };
  const breaks = c.outline.map((_, i) => i).filter(corner);
  const whole = (i: number): Stretch => ({ edge: i, s0: 0, s1: lengthOf(c, i) });
  if (!breaks.length) return looks(0) ? [{ parts: c.outline.map((_, i) => whole(i)), closed: true }] : [];
  return breaks.map((b, k) => {
    const parts: Stretch[] = [];
    const end = breaks[(k + 1) % breaks.length]!;
    for (let i = (b + 1) % n; ; i = (i + 1) % n) {
      if (looks(i)) parts.push(whole(i));
      if (i === end) break;
    }
    return { parts, closed: false };
  }).filter((r) => r.parts.length);
}

/** Whether a way's opening takes the wall there: from `s` - `half` to `s` + `half` along a side, between two heights. */
function opened(c: ChamberLayout, ways: readonly WayLayout[], x: number, z: number, half: number, y0: number, y1: number): boolean {
  return c.mouths.some((m) => {
    const w = ways[m.way]!;
    if (w.sill >= y1 || w.sill + w.high <= y0) return false;
    const right = { x: -m.out.z, z: m.out.x };
    return Math.abs((x - m.x) * right.x + (z - m.z) * right.z) < w.wide / 2 + half + 0.15 && Math.abs((x - m.x) * m.out.x + (z - m.z) * m.out.z) < 1.5;
  });
}

function oneFeature(c: ChamberLayout, ways: readonly WayLayout[], def: WallFeature): FeatureLayout[] {
  const out: FeatureLayout[] = [];
  const put = (e: number, s: number, wide: number, deep: number, y0: number, y1: number): void => {
    const [a, l, o] = [c.outline[e]!, lengthOf(c, e), wayOut(c.outline, e)];
    const b = c.outline[(e + 1) % c.outline.length]!;
    const [x, z] = [a.x + ((b.x - a.x) * s) / l, a.z + ((b.z - a.z) * s) / l];
    out.push({ def, x, z, yaw: Math.atan2(-o.x, -o.z), wide, deep, y0, y1 });
  };
  const f = c.floor;
  for (const run of runsOn(c, def.on)) {
    const long = run.parts.reduce((n, p) => n + p.s1 - p.s0, 0);
    const at = (d: number): Stretch & { s: number } => {
      let left = d;
      for (const p of run.parts) {
        if (left <= p.s1 - p.s0) return { ...p, s: p.s0 + left };
        left -= p.s1 - p.s0;
      }
      const p = run.parts[run.parts.length - 1]!;
      return { ...p, s: p.s1 };
    };
    if ('gap' in def) {
      const n = Math.max(1, Math.round(long / def.gap));
      const ends = def.kind === 'pilasters' || def.kind === 'buttresses';
      const [wide, deep] = def.kind === 'pilasters' ? [def.wide ?? 0.5, def.deep ?? 0.18]
        : def.kind === 'buttresses' ? [def.wide ?? 0.8, def.deep ?? 0.45]
          : def.kind === 'arcade' ? [(long / n) * 0.8, -(def.deep ?? 0.2)] : [def.wide, -(def.deep ?? 0.4)];
      const [y0, y1] = def.kind === 'arcade' || def.kind === 'niches' ? [f + (def.up ?? 0), f + (def.up ?? 0) + def.high] : [f, c.spring];
      for (let i = ends && !run.closed ? 1 : 0; i < n; i++) {
        const p = at(((i + (ends ? 0 : 0.5)) * long) / n);
        const before = out.length;
        put(p.edge, p.s, wide, deep, y0, y1);
        const q = out[before]!;
        if (opened(c, ways, q.x, q.z, wide / 2, y0, y1)) out.length = before;
      }
      continue;
    }
    const [deep, y0, y1] = def.kind === 'bench' ? [def.deep ?? 0.45, f, f + (def.high ?? 0.45)] : def.kind === 'band' ? [0.06, f + def.up, f + def.up + (def.high ?? 0.25)] : [0.05, f, f + def.high];
    for (const p of run.parts) { // one that goes on and on: a piece to each side of the wall, cut at the ways
      const cuts = Math.max(1, Math.ceil((p.s1 - p.s0) / 0.25));
      let start: number | null = null;
      const step = (p.s1 - p.s0) / cuts;
      for (let i = 0; i <= cuts; i++) {
        const before = out.length;
        if (i < cuts) put(p.edge, p.s0 + step * (i + 0.5), step, deep, y0, y1);
        const q = out[before];
        out.length = before;
        const free = !!q && !opened(c, ways, q.x, q.z, 0, y0, y1);
        if (free && start === null) start = i;
        if (!free && start !== null) {
          put(p.edge, p.s0 + (step * (start + i)) / 2, step * (i - start), deep, y0, y1);
          start = null;
        }
      }
    }
  }
  return out;
}

export const featuresOf = (c: ChamberLayout, ways: readonly WayLayout[]): FeatureLayout[] => (c.def.walls ?? []).flatMap((w) => oneFeature(c, ways, w));

/** The pillars, each from its foot to the roof's springing, or to the deck it bears. */
export function columnsOf(c: ChamberLayout): ColumnLayout[] {
  const yaw = Math.atan2(c.frame.sin, -c.frame.cos);
  return (c.def.columns ?? []).flatMap((r) => {
    const places = Array.from({ length: r.n }, (_, i): [number, number] => {
      const t = r.n > 1 ? i / (r.n - 1) : 0;
      return [r.from[0] + (r.to[0] - r.from[0]) * t, r.from[1] + (r.to[1] - r.from[1]) * t];
    });
    const all = r.both ? [...places, ...places.map(([u, v]): [number, number] => [-u, v])] : places;
    return all.map(([u, v]) => {
      const p = toWorld(c.frame, u, v);
      const y0 = r.y0 === undefined ? c.floor : c.base + r.y0;
      let y1 = r.y1 === undefined ? c.spring : c.base + r.y1;
      if (r.y1 === undefined) {
        for (const s of c.surfaces) if ((s.kind === 'deck' || s.kind === 'ring') && s.solid === undefined && s.y0 > y0 + 1 && s.y0 - s.thick < y1 && bears(s, p.x, p.z)) y1 = s.y0 - s.thick;
      }
      return { def: r, x: p.x, z: p.z, yaw, r: r.r, y0, y1 };
    });
  });
}

const bears = (s: ChamberLayout['surfaces'][number], x: number, z: number): boolean => s.region.some((r) => nearestOn(r.outer, x, z).d < 0.3 || insideOuter(r.outer, x, z));

function insideOuter(p: readonly { x: number; z: number }[], x: number, z: number): boolean {
  let within = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i]!.z > z !== p[j]!.z > z && x < ((p[j]!.x - p[i]!.x) * (z - p[i]!.z)) / (p[j]!.z - p[i]!.z) + p[i]!.x) within = !within;
  return within;
}

/** The solids that stand in it: a block whole, a partition cut at its doors. */
export function massesOf(c: ChamberLayout): MassLayout[] {
  return (c.def.masses ?? []).flatMap((m): MassLayout[] => {
    const y0 = m.y0 === undefined ? c.floor : c.base + m.y0;
    if (m.kind === 'block') {
      const outline = outlineOf(m.shape, frameIn(c.frame, m.at, m.turn));
      const roof = Math.min(c.top, ...outline.map((p) => roofAt(c, p.x, p.z)));
      return [{ def: m, outline, y0, y1: m.y1 === undefined ? (Number.isFinite(roof) ? roof : c.top) : c.base + m.y1 }];
    }
    const [p, q] = [toWorld(c.frame, m.from[0], m.from[1]), toWorld(c.frame, m.to[0], m.to[1])];
    const long = Math.hypot(q.x - p.x, q.z - p.z);
    const [dx, dz, t] = [(q.x - p.x) / long, (q.z - p.z) / long, (m.thick ?? 0.12) / 2];
    const roof = Math.max(roofAt(c, p.x, p.z), roofAt(c, (p.x + q.x) / 2, (p.z + q.z) / 2), roofAt(c, q.x, q.z));
    const y1 = m.y1 === undefined ? (Number.isFinite(roof) ? roof : c.top) : c.base + m.y1;
    const piece = (s0: number, s1: number, a: number, b: number): MassLayout[] => (s1 - s0 < 0.01 || b - a < 0.01 ? [] : [{
      def: m, y0: a, y1: b,
      outline: wound([{ x: p.x + dx * s0 - dz * t, z: p.z + dz * s0 + dx * t }, { x: p.x + dx * s1 - dz * t, z: p.z + dz * s1 + dx * t }, { x: p.x + dx * s1 + dz * t, z: p.z + dz * s1 - dx * t }, { x: p.x + dx * s0 + dz * t, z: p.z + dz * s0 - dx * t }]),
    }]);
    const doors = [...(m.doors ?? [])].map((d) => ({ s0: d.s - (d.wide ?? 1.4) / 2, s1: d.s + (d.wide ?? 1.4) / 2, y0: d.y === undefined ? y0 : c.base + d.y, high: d.high ?? 2.3 }));
    const cuts = [0, long, ...doors.flatMap((d) => [d.s0, d.s1])].filter((s) => s >= 0 && s <= long).sort((a, b) => a - b);
    return cuts.slice(1).flatMap((s1, i) => {
      const s0 = cuts[i]!;
      const here = doors.filter((d) => d.s0 < s1 - 1e-6 && d.s1 > s0 + 1e-6).sort((a, b) => a.y0 - b.y0);
      const out: MassLayout[] = [];
      let from = y0;
      for (const d of here) {
        out.push(...piece(s0, s1, from, d.y0));
        from = Math.max(from, d.y0 + d.high);
      }
      return [...out, ...piece(s0, s1, from, y1)];
    });
  });
}

/** Whether a wall's relief is met by a body: it stands out of the wall by a hand's breadth. */
export const standsOut = (f: FeatureLayout): boolean => f.deep >= 0.12;

export const LEAST_WAY = CHAMBER.way;

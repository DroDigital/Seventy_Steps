/**
 * A wall's own relief gives way to what is hung on it (2026-12-22; reported: "windows are clipping into furniture and doorway"). Each room's
 * wall takes a motif drawn by its place in its dungeon (wallMotifs.ts: pilasters, posts, string courses, raised panels) and its hall's
 * frieze runs round it (dungeonFriezes.ts); the room's own builder and a boss hall's lore hang windows, portraits, tablets and clocks where
 * the tale has them. Neither knew of the other: a pilaster stood through the middle of a portrait, a frieze's band ran before a window's
 * panes. Now, once every room has said what it hung (`Dressed.hung`), what of the relief would stand before it is taken back on that face
 * of the wall alone (a pilaster is one stone through the wall, seen in the next room too): a figure, all of it that touches, sinks into the
 * wall; a band is broken off at the two sides of the thing and goes on beyond. Render only.
 */

import * as THREE from 'three';
import type { BoxPart } from '../world/dungeonParts';
import { clamped, opened, putTogether, takenApart, type Attrs, type Stone } from './stoneCut';

/** The box about a piece: least x, y, z, then greatest. */
export type Box6 = readonly [number, number, number, number, number, number];

/** What counts as hung to be seen: its foot over a chair's back and under the roof's timbers, this much of it each way at least, no wider than a run of panelling (it may be as tall as a window, and as wide as it likes if it stands `deep` out, further than any relief: a wall of books), and nearer the wall than this. */
const HUNG = { foot: 0.95, head: 4.6, least: 0.16, most: 4.2, off: 0.42, deep: 0.2 } as const;
/** Pieces this near one another on the wall are one thing: a window's casing, bars and panes. */
const JOIN = 0.02;
/** A band: a stone run along the wall longer than this, and no higher than that. */
const BAND = { long: 2.6, high: 0.5 } as const;
/** Metres a stone taken back stands within the wall's face. */
const SUNK = 0.012;
/** Metres kept clear at a hung thing's sides where a band is broken off. */
const EDGE = 0.01;
/** Metres the stretch of a band drawn back into the wall runs on into what goes on at its sides: three stones, not one with corners shared (what is read as one piece has one box about it: tests/clipAudit.ts). */
const LAP = 0.002;

/** A thing hung on a face of a wall: its extent along the wall (x or z) and up, how far its front stands off the face, and the extent of the whole it is part of. */
export interface Hung { s0: number; s1: number; y0: number; y1: number; out: number; whole: { s0: number; s1: number } }

interface Face { thin: 0 | 2; long: 0 | 2; at: number; dir: 1 | -1 }

/** The two faces of a wall. */
const facesOf = (w: BoxPart): [Face, Face] => {
  const alongX = w.max.x - w.min.x >= w.max.z - w.min.z;
  const [thin, long] = alongX ? [2, 0] as const : [0, 2] as const;
  return [{ thin, long, at: alongX ? w.max.z : w.max.x, dir: 1 }, { thin, long, at: alongX ? w.min.z : w.min.x, dir: -1 }];
};

/** What hangs on each face of each wall, of the pieces in `boxes`: `out[wall][0]` on the face toward greater x or z, `[1]` on the other. */
export function hungOn(boxes: readonly { box: Box6; floor: number }[], walls: readonly (BoxPart | null)[]): Map<number, [Hung[], Hung[]]> {
  const out = new Map<number, [Hung[], Hung[]]>();
  const cell = 8;
  const near = new Map<string, number[]>();
  walls.forEach((w, i) => {
    if (!w) return;
    for (let x = Math.floor((w.min.x - 1) / cell); x <= Math.floor((w.max.x + 1) / cell); x++) for (let z = Math.floor((w.min.z - 1) / cell); z <= Math.floor((w.max.z + 1) / cell); z++) {
      const key = `${x},${z}`;
      (near.get(key) ?? near.set(key, []).get(key)!).push(i);
    }
  });
  const loose = new Map<number, [Hung[], Hung[]]>();
  for (const { box: b, floor } of boxes) {
    const [cx, cz] = [(b[0] + b[3]) / 2, (b[2] + b[5]) / 2];
    let best: { wall: number; face: 0 | 1; off: number; h: Hung } | null = null;
    for (const i of near.get(`${Math.floor(cx / cell)},${Math.floor(cz / cell)}`) ?? []) {
      const w = walls[i]!;
      if (b[4] < w.min.y + 0.05 || b[1] > w.max.y - 0.05 || b[1] < floor + HUNG.foot || b[1] > floor + HUNG.head) continue;
      facesOf(w).forEach((f, k) => {
        const [lo, hi] = f.long === 0 ? [w.min.x, w.max.x] : [w.min.z, w.max.z];
        const c = f.long === 0 ? cx : cz;
        if (c < lo || c > hi) return;
        const [front, back] = [(f.dir > 0 ? b[f.thin + 3]! : -b[f.thin]!) - f.dir * f.at, (f.dir > 0 ? b[f.thin]! : -b[f.thin + 3]!) - f.dir * f.at];
        if (front <= 0.004 || back > HUNG.off || back < -0.6) return;
        if (!best || Math.abs(back) < Math.abs(best.off)) best = { wall: i, face: k as 0 | 1, off: back, h: { s0: b[f.long]!, s1: b[f.long + 3]!, y0: b[1], y1: b[4], out: front, whole: { s0: b[f.long]!, s1: b[f.long + 3]! } } };
      });
    }
    if (!best) continue;
    const { wall, face, h } = best as { wall: number; face: 0 | 1; h: Hung };
    (loose.get(wall) ?? loose.set(wall, [[], []]).get(wall)!)[face].push(h);
  }
  for (const [wall, both] of loose) {
    const kept = both.map((list) => {
      const group = joined(list);
      const wholes = new Map<number, { s0: number; s1: number; y0: number; y1: number; out: number }>();
      list.forEach((h, i) => {
        const w = wholes.get(group[i]!) ?? { s0: Infinity, s1: -Infinity, y0: Infinity, y1: -Infinity, out: 0 };
        wholes.set(group[i]!, { s0: Math.min(w.s0, h.s0), s1: Math.max(w.s1, h.s1), y0: Math.min(w.y0, h.y0), y1: Math.max(w.y1, h.y1), out: Math.max(w.out, h.out) });
      });
      return list.filter((h, i) => {
        const w = wholes.get(group[i]!)!;
        h.whole = { s0: w.s0, s1: w.s1 };
        const [wide, high] = [w.s1 - w.s0, w.y1 - w.y0];
        return Math.min(wide, high) >= HUNG.least && (wide <= HUNG.most || w.out > HUNG.deep);
      });
    }) as [Hung[], Hung[]];
    if (kept[0].length || kept[1].length) out.set(wall, kept);
  }
  return out;
}

/** Which of `list` hold together on the wall: a number for each, the same for those that touch. */
function joined(list: readonly Hung[]): number[] {
  const root = list.map((_, i) => i);
  const find = (i: number): number => { while (root[i] !== i) i = root[i] = root[root[i]!]!; return i; };
  const order = list.map((_, i) => i).sort((a, b) => list[a]!.s0 - list[b]!.s0);
  const open: number[] = [];
  for (const i of order) {
    const h = list[i]!;
    for (let k = open.length - 1; k >= 0; k--) {
      const o = list[open[k]!]!;
      if (o.s1 + JOIN < h.s0) { open.splice(k, 1); continue; }
      if (o.y0 - JOIN <= h.y1 && h.y0 - JOIN <= o.y1) root[find(i)] = find(open[k]!);
    }
    open.push(i);
  }
  return list.map((_, i) => find(i));
}

/**
 * The relief `g` of a wall (every stone of it a closed piece) as it stands with what is hung on the wall's faces: the same geometry where
 * nothing is in its way. `sided`: the pieces lie on one face of the wall (a frieze), and one taken back is left out altogether; without it
 * only what passes through the wall is the motif's own (a torch's iron, a niche's frame and a fallen stone keep their places).
 */
export function giveWay(g: THREE.BufferGeometry, wall: BoxPart, hung: readonly [readonly Hung[], readonly Hung[]], sided = false): THREE.BufferGeometry {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  if (min.x > wall.max.x + 0.3 || max.x < wall.min.x - 0.3 || min.z > wall.max.z + 0.3 || max.z < wall.min.z - 0.3 || min.y > wall.max.y || max.y < wall.min.y) return g;
  const faces = facesOf(wall);
  const frontOf = (f: Face, b: ArrayLike<number>): number => (f.dir > 0 ? b[f.thin + 3]! : -b[f.thin]!) - f.dir * f.at;
  const backOf = (f: Face, b: ArrayLike<number>): number => (f.dir > 0 ? b[f.thin]! : -b[f.thin + 3]!) - f.dir * f.at;
  const box = [min.x, min.y, min.z, max.x, max.y, max.z];
  const over = (b: readonly number[], f: Face, h: Hung): boolean => Math.min(b[f.long + 3]!, h.s1) - Math.max(b[f.long]!, h.s0) > 0.02 && Math.min(b[4]!, h.y1) - Math.max(b[1]!, h.y0) > 0.02;
  const things = faces.map((f, k) => hung[k]!.filter((h) => h.out < frontOf(f, box) + 0.004 && over(box, f, h))); // (none of it stands before the rest, or beside them)
  if (!things[0]!.length && !things[1]!.length) return g;
  const { attrs, stones } = takenApart(g);
  let changed = false;
  let live = stones;
  const thick = faces[0].at - faces[1].at;
  faces.forEach((f, k) => {
    if (!things[k]!.length) return;
    const [low, high] = f.long === 0 ? [wall.min.x, wall.max.x] : [wall.min.z, wall.max.z];
    const through = (b: number[]): boolean => frontOf(f, b) > 0.005 && b[f.long]! < high && b[f.long + 3]! > low && (sided ? Math.abs(backOf(f, b)) < 0.1 : backOf(f, b) < -thick - 0.004);
    const isBand = (b: number[]): boolean => b[f.long + 3]! - b[f.long]! > BAND.long && b[4]! - b[1]! < BAND.high;
    const before = (b: number[], h: Hung): boolean => over(b, f, h) && frontOf(f, b) > h.out - 0.004;
    const mine = live.filter((s) => through(s.b));
    // figures: every stone of one that touches goes with the first that is in the way
    const figures = mine.filter((s) => !isBand(s.b));
    const gone = new Set(figures.filter((s) => things[k]!.some((h) => before(s.b, h))));
    for (const s of gone) for (const o of figures) { // (a set is walked as it grows)
      if (!gone.has(o) && [f.long, 1].every((a) => Math.min(s.b[a + 3]!, o.b[a + 3]!) - Math.max(s.b[a]!, o.b[a]!) > -0.004)) gone.add(o);
    }
    const broken = new Map(mine.filter((s) => isBand(s.b)).map((s) => [s, things[k]!.filter((h) => before(s.b, h)).map((h) => [h.whole.s0 - EDGE, h.whole.s1 + EDGE] as [number, number]).sort((a, b) => a[0] - b[0])] as const).filter(([, cuts]) => cuts.length));
    if (!gone.size && !broken.size) return;
    changed = true;
    live = live.flatMap((s) => {
      if (gone.has(s)) return sided ? [] : [sunk(opened(s, attrs), f, attrs)];
      const cuts = broken.get(s);
      if (!cuts) return [s];
      const whole = opened(s, attrs);
      const next: Stone[] = [];
      let from = s.b[f.long]!;
      const end = s.b[f.long + 3]!;
      for (const [a, b] of cuts) {
        if (a > from + 0.05) next.push(clamped(whole, f.long, from, a, attrs));
        const [m0, m1] = [Math.max(from, Math.min(a, end)), Math.min(b, end)];
        if (!sided && m1 > m0 + 0.01) next.push(sunk(clamped(whole, f.long, m0 - LAP, m1 + LAP, attrs), f, attrs)); // (on the wall's other face the band goes on)
        from = Math.max(from, b);
      }
      if (from < end - 0.05) next.push(clamped(whole, f.long, from, end, attrs));
      return next;
    });
  });
  if (!changed) return g;
  return putTogether(g, attrs, live);
}

/** A stone drawn back into the wall on the face `f`. */
const sunk = (s: Stone, f: Face, attrs: Attrs): Stone => (f.dir > 0 ? clamped(s, f.thin, -Infinity, f.at - SUNK, attrs) : clamped(s, f.thin, f.at + SUNK, Infinity, attrs));

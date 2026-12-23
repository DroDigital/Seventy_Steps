/**
 * What stops feet, shots and the lens at the hill over a dungeon (moundHill.ts), as parts of the dungeon that are not drawn. Pure.
 */

import type { DungeonLayout } from './dungeonKit';
import type { Part } from './dungeonParts';
import { bankEnds, grounded, outerFace } from './moundBanks';
import { cutAt, drumFits, HILL, hillAt, hillOf, hillStones, inHill, MOUTH_CLEAR, smoothRise, type Hill, type HillMouth, type HillStone } from './moundHill';
import { DIRS, rectDistance } from './worldMap';

/** How far from a doorway's middle its cut's built sides stand, and how thick they are (render/hillWorks.ts builds on them). */
export const MOUTH_SIDE = [MOUTH_CLEAR + 0.1, HILL.mouth + 0.6] as const;
/** ...and how far the piers of the front at the porch's mouth do. */
export const MOUTH_PIER = 2.1;

/**
 * What stops feet and the lens at the hill heaped over a dungeon's mound rooms (moundHill.ts), none of it seen: a box against each
 * outer wall as deep as the hill stands up along the whole of it, drums along its foot, and the built sides of the cut before a way in.
 * (Round 13 to 2026-12-23: a band 3.4 m deep along each wall, square at the corners.)
 */
export function hillParts(d: DungeonLayout, out: Part[]): void {
  const hill = hillOf(d);
  if (!hill) return;
  const none = (room: number, x0: number, x1: number, z0: number, z1: number, top: number, foot = -3): void =>
    void out.push({ shape: 'box', look: 'none', solid: true, room, min: { x: x0, y: d.base + foot, z: z0 }, max: { x: x1, y: d.base + top, z: z1 } });
  const nearest = (x: number, z: number): number => d.rooms.reduce((best, r) => (rectDistance(r.rect, x, z) < rectDistance(d.rooms[best].rect, x, z) ? r.index : best), 0);
  const walls = [...out];
  for (const p of walls) {
    if (!grounded(d, p) || !inHill(d, d.rooms[p.room])) continue; // not a lintel over the way in
    const n = DIRS[p.outer];
    const alongX = n.z !== 0;
    const face = outerFace(p);
    const [e0, e1] = bankEnds(d, walls, p);
    let [a0, a1] = alongX ? [p.min.x, p.max.x] : [p.min.z, p.max.z];
    for (const m of hill.mouths) { // beside a way in it stops at the cut's side
      const c = alongX ? m.x : m.z;
      if (m.side !== p.outer || Math.abs((alongX ? m.z : m.x) - face) > 1) continue;
      if (a1 <= c) a1 = Math.min(a1, c - MOUTH_CLEAR);
      else if (a0 >= c) a0 = Math.max(a0, c + MOUTH_CLEAR);
    }
    const at = (a: number, o: number): number => (alongX ? smoothRise(hill, a, face + n.z * o) : smoothRise(hill, face + n.x * o, a));
    const open = (a: number, o: number): boolean => o > 1 && !(alongX ? hillAt(hill, a, face + n.z * o) : hillAt(hill, face + n.x * o, a)); // another way in's cut, another room
    let deep: number = HILL.foot[1];
    for (let a = a0; a <= a1; a += 1) for (let o = 0.5; o < deep; o += 0.25) if (at(a, o) < HILL.toe + 0.1 || open(a, o)) deep = o;
    if (deep < 0.75 || a1 - a0 < 0.2) continue;
    const turn = Math.min(4, deep) * 0.65; // past a corner, as far as the flank turning it stands up
    if (e0 === 'corner') a0 -= turn;
    if (e1 === 'corner') a1 += turn;
    const back = face - (n.x + n.z) * 0.8; // from within the wall, so a body well inside is put out and never in
    const [f0, f1] = [Math.min(back, face + (n.x + n.z) * deep), Math.max(back, face + (n.x + n.z) * deep)];
    const top = Math.max(2.2, at((a0 + a1) / 2, 0.5));
    if (alongX) none(p.room, a0, a1, f0, f1, top);
    else none(p.room, f0, f1, a0, a1, top);
  }
  for (const m of hill.mouths) {
    const n = DIRS[m.side];
    /** A box before the way in: across from a0 to a1, out from o0 to o1. */
    const before = (a0: number, a1: number, o0: number, o1: number, top: number, foot?: number): void => {
      const [p0, p1, q0, q1] = [m.x + n.x * o0, m.x + n.x * o1, m.z + n.z * o0, m.z + n.z * o1];
      if (n.x !== 0) none(m.room, Math.min(p0, p1), Math.max(p0, p1), m.z + a0, m.z + a1, top, foot);
      else none(m.room, m.x + a0, m.x + a1, Math.min(q0, q1), Math.max(q0, q1), top, foot);
    };
    const long = mouthRun(hill, m);
    for (const s of [-1, 1]) {
      const side = (a: number, b: number): [number, number] => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
      before(...side(...MOUTH_SIDE), 0.5, HILL.brow, 2.6); // the porch's sides
      for (let o = HILL.brow; o < long; o += 0.5) before(...side(cutAt(o) - 0.05, cutAt(o) + 1), o, Math.min(long, o + 0.5), 2.6); // and those of the cut, splaying out from it
      before(...side(MOUTH_PIER, MOUTH_SIDE[1]), HILL.brow - 0.4, HILL.brow + 0.5, HILL.porch); // and the front's piers
    }
    before(-MOUTH_SIDE[1], MOUTH_SIDE[1], 0.5, HILL.brow + 0.5, HILL.porch, HILL.porch - 0.5); // the porch's roof
  }
  // its foot last: a body the boxes put out of the hill is then out before the drums' middles, and they put it out the rest of the way
  const drum = (q: HillStone): void => void out.push({ shape: 'cyl', look: 'none', x: q.x, z: q.z, radius: q.radius, y0: d.base - 3, y1: d.base + q.top, solid: true, room: nearest(q.x, q.z) });
  hillStones(d, hill).forEach(drum);
  const w = hill.nx - 1;
  const held = new Uint8Array(w * (hill.nz - 1)); // which metres of the field something stands in already
  const hold = (p: Part): void => {
    if (p.look !== 'none' || !p.solid || (p.shape === 'box' && p.min.y >= d.base + 1)) return;
    const [x0, x1, z0, z1] = p.shape === 'cyl' ? [p.x - p.radius, p.x + p.radius, p.z - p.radius, p.z + p.radius] : [p.min.x, p.max.x, p.min.z, p.max.z];
    for (let j = Math.max(0, Math.floor(z0 - hill.z0 - 0.8)); j < Math.min(hill.nz - 1, z1 - hill.z0 + 0.8); j++) {
      for (let i = Math.max(0, Math.floor(x0 - hill.x0 - 0.8)); i < Math.min(w, x1 - hill.x0 + 0.8); i++) {
        const [x, z] = [hill.x0 + i + 0.5, hill.z0 + j + 0.5];
        if (p.shape === 'cyl' ? Math.hypot(p.x - x, p.z - z) < p.radius + 0.3 : x > x0 - 0.3 && x < x1 + 0.3 && z > z0 - 0.3 && z < z1 + 0.3) held[j * w + i] = 1;
      }
    }
  };
  out.forEach(hold);
  for (let j = 0; j < hill.nz - 1; j++) { // and wherever between them it stands open yet
    for (let i = 0; i < hill.nx - 1; i++) {
      const [x, z] = [hill.x0 + i + 0.5, hill.z0 + j + 0.5];
      if (held[j * w + i] || smoothRise(hill, x, z) < 0.9 || !hillAt(hill, x, z) || d.rooms.some((r) => rectDistance(r.rect, x, z) < 0.5)) continue;
      const radius = drumFits(d, x, z, 1.5);
      if (!radius) continue;
      drum({ x, z, radius, top: Math.max(2.2, smoothRise(hill, x, z)) });
      hold(out[out.length - 1]!);
    }
  }
}

/** How far out from a way in its cut's built sides run: to where the hill beside it has come down to the land. */
export function mouthRun(h: Hill, m: HillMouth): number {
  const n = DIRS[m.side];
  let o = 2;
  const side = (s: number): number => smoothRise(h, m.x + n.x * o + (n.x ? 0 : s * (cutAt(o) + 0.7)), m.z + n.z * o + (n.z ? 0 : s * (cutAt(o) + 0.7)));
  while (o < HILL.foot[1] * 1.4 && Math.max(side(-1), side(1)) > HILL.toe) o += 0.5;
  return o;
}

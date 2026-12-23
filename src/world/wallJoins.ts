/**
 * Where two dungeon walls meet. Each wall runs half its thickness past its
 * cell's corners so that its neighbours' ends are buried in it. Coplanar overlaps
 * fight for depth even when both walls use the same material. The
 * wall that lies within the other's height is cut back where its end runs into it (whole when they run
 * alike or the other ends flush with its face, to the other's middle when it passes through), so that no face of one lies in the plane of a face of
 * the other. What stands (colliders, banks, doorways) is unchanged: only what is drawn. Pure: no
 * Three.js.
 */

import type { BoxPart, Part } from './dungeonParts';

const EPS = 0.01;

const long = (b: BoxPart): 'x' | 'z' => (b.max.x - b.min.x >= b.max.z - b.min.z ? 'x' : 'z');
const other = (a: 'x' | 'z'): 'x' | 'z' => (a === 'x' ? 'z' : 'x');

/** `q` with its end cut back where it runs into `p`; `q` itself when it need not be. */
export function cutBack(q: BoxPart, p: BoxPart): BoxPart {
  const overlap = (a: 'x' | 'y' | 'z'): [number, number] => [Math.max(q.min[a], p.min[a]), Math.min(q.max[a], p.max[a])];
  const [ox, oy, oz] = [overlap('x'), overlap('y'), overlap('z')];
  if (ox[1] - ox[0] < EPS || oy[1] - oy[0] < EPS || oz[1] - oz[0] < EPS) return q; // they do not meet
  if (q.min.y < p.min.y - EPS || q.max.y > p.max.y + EPS) return q; // `q` is not within `p`'s height: cutting it would open a hole
  const along = long(q);
  const across = other(along);
  const [o, oa] = [{ x: ox, z: oz }[along], { x: ox, z: oz }[across]];
  if (oa[0] > q.min[across] + EPS || oa[1] < q.max[across] - EPS) return q; // it is not `q`'s whole thickness that lies in `p`
  const [atLow, atHigh] = [o[0] <= q.min[along] + EPS, o[1] >= q.max[along] - EPS];
  if (atLow === atHigh) return q; // in the middle of `q`, or all of it: no end
  // in line, or across with `p`'s end flush with `q`'s face (their end and that face would lie in one plane): the whole stub; across, passing through: to `p`'s middle
  const flush = p.max[across] <= q.max[across] + EPS || p.min[across] >= q.min[across] - EPS;
  const cut = long(p) === along || flush ? o[1] - o[0] : (o[1] - o[0]) / 2;
  const out: BoxPart = { ...q, min: { ...q.min }, max: { ...q.max } };
  if (atLow) out.min[along] += cut;
  else out.max[along] -= cut;
  return out;
}

/** How far a floor's edge, or a wall's foot, is drawn back from the face it would lie in one plane with. */
const SHY = 0.006;

/**
 * Where a floor or a step runs into a wall (through a doorway, or under the wall that stands on it) and ends flush with its far face, or a
 * wall's foot is level with the underside of the floor it is built into, two faces of two stones lie in one plane and fight for it: a
 * band under a doorway, a whole wall's breadth seen from the room below (2026-12-22). The floor's edge is drawn a few millimetres short,
 * and the wall's foot as much higher, each still well within the other. Only what is drawn: the colliders keep their boxes.
 */
export function shiedFrom(seen: { part: Part; index: number }[]): { part: Part; index: number }[] {
  const box = (p: Part, look: (l: string) => boolean): p is BoxPart => p.shape === 'box' && look(p.look);
  const walls = seen.filter((s) => box(s.part, (l) => l === 'wall'));
  const floors = seen.filter((s) => box(s.part, (l) => l === 'floor' || l === 'step'));
  const foot = new Map<number, number>();
  const cut = new Map<number, BoxPart>();
  const cells = new Map<string, typeof walls>();
  const over = (b: BoxPart, f: (k: string) => void): void => {
    for (let i = Math.floor(b.min.x / 8); i <= Math.floor(b.max.x / 8); i++) for (let j = Math.floor(b.min.z / 8); j <= Math.floor(b.max.z / 8); j++) f(`${i},${j}`);
  };
  for (const w of walls) over(w.part as BoxPart, (k) => void (cells.get(k)?.push(w) ?? cells.set(k, [w])));
  for (const s of floors) {
    const f = s.part as BoxPart;
    const near = new Set<(typeof walls)[number]>();
    over(f, (k) => cells.get(k)?.forEach((w) => near.add(w)));
    for (const { part, index } of near) {
      const w = part as BoxPart;
      if ((['x', 'y', 'z'] as const).some((a) => Math.min(f.max[a], w.max[a]) - Math.max(f.min[a], w.min[a]) < EPS)) continue;
      if (Math.abs(w.min.y - f.min.y) < SHY) foot.set(index, f.min.y + SHY);
      for (const a of ['x', 'z'] as const) for (const end of ['min', 'max'] as const) {
        if (Math.abs(f[end][a] - w[end][a]) > 0.001 || f.max[a] - f.min[a] < 2 * SHY + EPS) continue;
        const c = cut.get(s.index) ?? { ...f, min: { ...f.min }, max: { ...f.max } };
        c[end][a] = f[end][a] + (end === 'min' ? SHY : -SHY);
        cut.set(s.index, c);
      }
    }
  }
  return seen.map((s) => {
    const y = foot.get(s.index);
    if (y !== undefined) return { ...s, part: { ...(s.part as BoxPart), min: { ...(s.part as BoxPart).min, y } } };
    const c = cut.get(s.index);
    return c ? { ...s, part: c } : s;
  });
}

/** Metres a roof's end toward a room open to the sky stops short of the middle of the wall it rests on. */
const SHORT = 0.06;

/**
 * Over the broken wall of a room open to the sky the ends of its neighbours' roofs are seen, and the earth heaped about that room is cut
 * in the same middle plane of the wall (render/hillMesh.ts): the slab's end and the earth's face flickered (2026-12-23, Y'ha-nthlei's temple).
 * The slab stops a hand short of it, still well within the wall, and the earth covers it. `open`: whether the room at (x, z) is open. Only what is drawn.
 */
export function roofsShort(seen: { part: Part; index: number }[], open: (x: number, z: number) => boolean): { part: Part; index: number }[] {
  return seen.map((s) => {
    const p = s.part;
    if (p.look !== 'ceiling' || p.shape !== 'box') return s;
    const cut: BoxPart = { ...p, min: { ...p.min }, max: { ...p.max } };
    for (const a of ['x', 'z'] as const) for (const [end, way] of [['min', -1], ['max', 1]] as const) {
      const b = other(a);
      const beyond = [0.25, 0.5, 0.75].map((k) => p.min[b] + (p.max[b] - p.min[b]) * k); // (its neighbours along that side)
      if (beyond.some((v) => (a === 'x' ? open(p[end].x + way, v) : open(v, p[end].z + way)))) cut[end][a] -= way * SHORT;
    }
    return { ...s, part: cut };
  });
}

/** A dungeon's parts as they are drawn, with their original indices and overlapping wall ends trimmed: every pair, or only those `apart` says (the walls the torches are hung along are cut only where two kits meet, as before the trim was drawn at every join: render/siteMeshes.ts). */
export function drawn(parts: readonly Part[], apart: (i: number, j: number) => boolean = () => true): { part: Part; index: number }[] {
  const shape: Part[] = [...parts];
  const walls = parts.flatMap((p, i) => (p.shape === 'box' && p.look === 'wall' ? [i] : []));
  for (let a = 1; a < walls.length; a++) {
    for (let b = 0; b < a; b++) {
      const [i, j] = [walls[a], walls[b]];
      if (!apart(i, j)) continue;
      const [q, p] = [shape[i] as BoxPart, shape[j] as BoxPart];
      const cut = cutBack(q, p);
      if (cut !== q) shape[i] = cut;
      else {
        const back = cutBack(p, q);
        if (back !== p) shape[j] = back;
      }
    }
  }
  return shape.map((part, index) => ({ part, index }));
}

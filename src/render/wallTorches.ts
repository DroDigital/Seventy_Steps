/**
 * Where a dungeon's torches hang on a wall (sconces.ts makes each one): evenly along it, on a face that looks into a
 * room. Round 37: a torch stood where a pilaster or a stack of shelves is built against the wall hung inside it (1124 of
 * the dungeons' 1694 lights did: a stop on the four-metre grid of the pilasters, or on the face of a stack that lies in
 * the wall's own thickness), lighting nothing but the street outside by its glow through the brick. It now moves along
 * the wall to the bay beside, or to the wall's other face where a room lies on each side, and where there is no clear
 * place it hangs none. Pure but for the geometry it makes.
 */

import { floorAt, roomAt, type DungeonLayout } from '../world/dungeonKit';
import type { Part } from '../world/dungeonParts';
import { DIRS } from '../world/worldMap';
import { isAbyss } from '../world/abyssStair';
import { EDGE, facesOf, keepBracket, sconce, sconceLight, type SconceSite } from './sconces';
import type { LightSpot } from './worldLights';

/** What a wall needs to know of its place to hang torches: which face looks into a room (outer walls have one), the floor each face looks onto, whether a point stands inside another solid of the dungeon, (round 120) whether a face looks out over a flight over the void, where no torch hangs, and (2026-11-27) whether a flame there would be by what burns: a case of books of the room's set. */
export type WallContext = { inner: (alongX: boolean) => number; floor: (x: number, z: number, fallback: number) => number; buried: (x: number, y: number, z: number) => boolean; void?: (x: number, z: number) => boolean; kindles?: (x: number, y: number, z: number) => boolean };

/** A wall part's torch context: the face of an outer wall that looks inward, the floor under any point, and whether a point is inside another of the dungeon's solids (`solids`, but for ceilings: only those near the wall are looked through). */
export function wallContext(L: DungeonLayout, p: Part, solids: readonly Part[], kindles?: WallContext['kindles']): WallContext {
  const dir = 'outer' in p && p.outer ? DIRS[p.outer] : null;
  let close: readonly Part[] | undefined; // found when the first torch asks
  const near = (): readonly Part[] => (close ??= p.shape !== 'box' ? [] : solids.filter((q) => q !== p && q.shape === 'box' && q.min.x < p.max.x + 1 && q.max.x > p.min.x - 1 && q.min.z < p.max.z + 1 && q.max.z > p.min.z - 1));
  return {
    inner: (alongX) => (dir ? -(alongX ? dir.z : dir.x) : 0),
    floor: (x, z, fallback) => {
      const r = roomAt(L, x, z);
      return r ? floorAt(r, x, z) : fallback;
    },
    void: (x, z) => isAbyss(roomAt(L, x, z)), // (round 120: a flight over the void is lit by its own newels' few fires, and a torch on the shaft's wall would hang over nothing)
    kindles,
    buried: (x, y, z) => near().some((q) => q.shape === 'box' && x > q.min.x && x < q.max.x && z > q.min.z && z < q.max.z && y > q.min.y && y < q.max.y),
  };
}

/** Metres a torch may step along its wall from where it was hung, off what its room's builder hung there. */
const ASIDE = [0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.6, -1.6, 2, -2, 2.5, -2.5, 3, -3, 3.6, -3.6, 4.2, -4.2, 5, -5];
const SHIFTS = [0, 2, -2, 1, -1]; // metres along a wall that a torch may move to stand clear of what is built against it: the middle of the bay beside a pilaster, nearer one's edge

/** A wall's run as its torches see it, from its box at the base height `base`: along its longer side (a square block cut back a little for drawing would otherwise turn its torches to its other faces). */
export function wallRun(min: { x: number; z: number }, max: { x: number; z: number }, base: number): Parameters<typeof hangTorches>[1] {
  const [w, d, x, z] = [max.x - min.x, max.z - min.z, (min.x + max.x) / 2, (min.z + max.z) / 2];
  const alongX = w >= d;
  return { along: (t, a) => (alongX ? [x + t, z + a] : [x + a, z + t]), thick: alongX ? d : w, alongX, base, len: alongX ? w : d };
}

/** The torches (bracket, flame and light) of a wall `len` metres long, hung at its `stops` (metres from its middle). */
export function hangTorches(stops: readonly number[], w: { along: (t: number, across: number) => [number, number]; thick: number; alongX: boolean; base: number; len: number }, ctx: WallContext): ReturnType<typeof sconce>[] {
  const edge = Math.max(0, w.len / 2 - EDGE);
  const hung: ReturnType<typeof sconce>[] = [];
  stops.forEach((stop, j) => {
    const faces = ctx.inner(w.alongX);
    const first = facesOf(faces, j);
    for (const across of faces !== 0 ? [first] : [first, -first]) {
      const [qx, qz] = w.along(stop, across * (w.thick / 2 + 0.8));
      if (ctx.void?.(qx, qz)) continue; // a face over the void hangs none (round 120)
      const [bx, bz] = w.alongX ? [0, across] : [across, 0]; // from the wall's face to the flame
      const site = (t: number): SconceSite => {
        const [[x, z], [px, pz]] = [w.along(t, 0), w.along(t, across * (w.thick / 2 + 0.8))];
        return { x, z, across, alongX: w.alongX, floor: ctx.floor(px, pz, w.base) };
      };
      const hangs = (t: number, l: LightSpot): boolean => { // whether a torch at `t` along the wall, its flame at `l`, hangs clear
        if (Math.abs(t) > edge + 1e-9) return false;
        if ([0, 1, 2].some((k) => [-1, 0, 1].some((side) => ctx.buried(l.x - bx * 0.11 * k + (w.alongX ? side * 0.12 : 0), l.y - 0.1, l.z - bz * 0.11 * k + (w.alongX ? 0 : side * 0.12))))) return false; // flame, cup and bracket
        return !ctx.kindles?.(l.x, l.y, l.z); // nor by a case of books (2026-11-27)
      };
      for (const shift of SHIFTS) {
        const at = site(stop + shift);
        if (!hangs(stop + shift, sconceLight(at, w.thick))) continue;
        const s = sconce(at, w.thick);
        const l = { ...s.light };
        keepBracket(s.light, { parts: [s.iron, s.brand], face: [at.x + bx * (w.thick / 2), at.z + bz * (w.thick / 2)], out: [bx, bz], others: () => ASIDE.flatMap((a) => { // (2026-12-22: render/torchWay.ts)
          const to = site(stop + shift + a);
          const move: [number, number, number] = [to.x - at.x, to.floor - at.floor, to.z - at.z];
          return hangs(stop + shift + a, { ...l, x: l.x + move[0], y: l.y + move[1], z: l.z + move[2] }) ? [move] : [];
        }) });
        hung.push(s);
        return;
      }
    }
  });
  return hung;
}

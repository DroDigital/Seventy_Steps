/**
 * The trees a planted realm has over those its plan always had (2027-01-01; docs/FLORA.md, "Planting a realm"; data/plantings.ts `Groves`): groves of one kind with a few of another among them, tallest in
 * the middle, long along the slope, far enough apart to walk and to fight between; single ones over the open land; and what was sculpted and is solid (data/stands.ts), by ones and threes, where it likes the
 * ground. They are laid when everything else of the plan is, out of a stream of their own, so that nothing else has moved by them; never on a way, a site, a post, or where something is to be found or read;
 * and the ground a glade would have is left to it. Props like any other: what stops one, hides one and falls to the mist is known of them as of every tree. Pure.
 */

import type { XZ } from '../core/geom';
import { createRng, hash2 } from '../core/rng';
import { grovesOf, liked, PLANTINGS, type Groves, type Solid } from '../data/plantings';
import type { RegionDef } from '../data/regions';
import { standDef } from '../data/stands';
import { WORLD } from '../data/tuning';
import { gladeSpot, type Glade } from './gladeSpots';
import { contactsOf, edgeDistance, type Contact } from './groundContact';
import { inlandWater } from './inlandWater';
import { offHeart } from './landHeart';
import { layCompanies } from './companies';
import { layMasses } from './masses';
import { makeProp, type Prop } from './props';
import { strandAt, surface } from './terrain';
import { rowBy } from './traces';
import { regionAt, regionRect } from './worldMap';
import { worldLayout, type SpawnPoint } from './placements';
import { shutFront } from './shutInHouse';
import { clearSight } from './shutInSight';
import { beforeDoors, hides } from './tidyProps';
import type { DoorLayout } from './dungeonKit';
import { layWorks } from './works';

/** What of the plan they keep off. */
export interface GroveGround {
  readonly props: readonly Prop[];
  readonly spawns: readonly SpawnPoint[];
  /** What is to be found, read or fought over there, and how far about it they keep off: towns, camps, secrets, monuments, a trader, a shut-in's front. */
  readonly found: readonly { readonly x: number; readonly z: number; readonly r: number }[];
  readonly roads: readonly { readonly pts: readonly XZ[]; readonly width: number; readonly street: boolean }[];
  /** The places that hold what an errand is for: what is set down whole keeps out of the way one comes to it. */
  readonly sites: readonly Sighted[];
  /** The doors of the realm's dungeons that lead out on to the land. */
  readonly doors: readonly DoorLayout[];
  /** Clear by `m` metres of every road, way and site. */
  readonly open: (x: number, z: number, m: number) => boolean;
}

const K = {
  /** Metres a trunk keeps from a road's edge, a post, the edge of what is built. */
  road: 3, post: 5, built: 1.6,
  steep: 0.62,
  /** Metres over the sea, or from a pool's water, it must stand. */
  dry: 1.1,
  cell: 8,
} as const;

const slopeOf = (x: number, z: number): XZ => ({ x: (surface(x + 1.5, z) - surface(x - 1.5, z)) / 3, z: (surface(x, z + 1.5) - surface(x, z - 1.5)) / 3 });

/** What stands solid, by squares, so that it can be asked about a place. */
function standing(props: readonly Prop[]) {
  const cells = new Map<number, Contact[]>();
  const key = (i: number, j: number): number => i * 65536 + j;
  /** `slim`: also where it is too slim to leave a mark on the ground: nothing else may be rooted in it. */
  const add = (p: Prop, slim = false): void => {
    const fence: readonly Contact[] = p.kind === 'fence' ? [{ x: p.x, z: p.z, hx: p.w, hz: Math.max(p.d, 0.1), yaw: p.yaw, round: false, reach: 0 }] : []; // (it has no contact of its own: grass grows through it, but no trunk)
    const marks = contactsOf([p]);
    const thin: readonly Contact[] = slim && !marks.length ? [{ x: p.x, z: p.z, hx: p.w, hz: p.w, yaw: 0, round: true, reach: 0 }] : [];
    for (const c of [...marks, ...fence, ...thin]) {
      const r = c.round ? c.hx : Math.hypot(c.hx, c.hz);
      for (let i = Math.floor((c.x - r) / K.cell); i <= Math.floor((c.x + r) / K.cell); i++) for (let j = Math.floor((c.z - r) / K.cell); j <= Math.floor((c.z + r) / K.cell); j++) {
        const at = cells.get(key(i, j));
        if (at) at.push(c);
        else cells.set(key(i, j), [c]);
      }
    }
  };
  for (const p of props) add(p);
  /** No solid nearer than `m` to (x, z). */
  const clear = (x: number, z: number, m: number): boolean => {
    for (let i = Math.floor((x - m) / K.cell); i <= Math.floor((x + m) / K.cell); i++) for (let j = Math.floor((z - m) / K.cell); j <= Math.floor((z + m) / K.cell); j++) {
      if (cells.get(key(i, j))?.some((c) => edgeDistance(c, x, z) < m)) return false;
    }
    return true;
  };
  return { add, clear };
}

/** Where one stands still in a realm and looks at its sky: its gates and its signs. */
const eyesOf = (region: string): readonly XZ[] => [...worldLayout().gates, ...worldLayout().signs].filter((q) => q.region === region);

/** The trees and the solid stands a realm is planted with, and what it is built up of (world/companies.ts). */
export function planGroves(region: RegionDef, ground: GroveGround): Prop[] {
  const planting = PLANTINGS[region.id];
  if (!planting || (!planting.groves && !planting.solids?.length && !planting.companies?.length && !planting.masses?.length && !planting.works?.length)) return [];
  const rect = regionRect(region);
  const rng = createRng((hash2(rect.x0, rect.z0, WORLD.seed + 7701) * 4294967296) >>> 0);
  const km2 = ((rect.x1 - rect.x0) * (rect.z1 - rect.z0)) / 1e6;
  const out: Prop[] = [];
  const solid = standing(ground.props);
  const built = planting.glades ? standing(ground.props) : solid; // (without what is planted here)
  const posts = new Map<string, XZ[]>();
  const cell = (x: number, z: number): string => `${Math.floor(x / 16)},${Math.floor(z / 16)}`;
  for (const s of ground.spawns) posts.set(cell(s.at.x, s.at.z), [...(posts.get(cell(s.at.x, s.at.z)) ?? []), s.at]);
  const glades = planting.glades;
  const spots = new Map<string, Glade | null>();
  /** The first of the places square (i, j) looks for its glade at that will do: what plantSheet.ts `gladeOf` asks of it, before any tree of these stands. */
  const gladeTo = (i: number, j: number): Glade | null => {
    const known = spots.get(`${i},${j}`);
    if (known !== undefined) return known;
    let out: Glade | null = null;
    for (let n = 0; n < (glades!.tries ?? 1) && !out; n++) {
      const g = gladeSpot(glades!, i, j, n);
      if (!g) break;
      if (regionAt(g.x, g.z)?.id !== region.id || (glades!.off && liked(glades!.off, offHeart(planting, g.x, g.z)) < 0.5) || !ground.open(g.x, g.z, g.r + 1.5) || !built.clear(g.x, g.z, g.r * 0.75)) continue;
      const y = surface(g.x, g.z);
      if (y < WORLD.seaLevel + 1 || ground.spawns.some((s) => Math.hypot(s.at.x - g.x, s.at.z - g.z) < g.r + 1)) continue;
      if ([0, 1, 2, 3, 4, 5].every((k) => Math.abs(surface(g.x + Math.cos(k * 1.047) * g.r, g.z + Math.sin(k * 1.047) * g.r) - y) <= glades!.slope * g.r)) out = g;
    }
    spots.set(`${i},${j}`, out);
    return out;
  };
  const inGlade = (x: number, z: number): boolean => {
    if (!glades) return false;
    const g = gladeTo(Math.floor(x / glades.every), Math.floor(z / glades.every));
    return !!g && Math.hypot(x - g.x, z - g.z) < g.r + 1;
  };
  /** Whether something of `half` metres may be rooted here, `apart` from what else stands. */
  const fit = (x: number, z: number, half: number, apart: number): boolean => {
    if (x < rect.x0 + 3 || x > rect.x1 - 3 || z < rect.z0 + 3 || z > rect.z1 - 3 || regionAt(x, z)?.id !== region.id) return false;
    if (ground.found.some((f) => Math.hypot(f.x - x, f.z - z) < f.r + half) || inGlade(x, z)) return false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (posts.get(cell(x + i * 16, z + j * 16))?.some((p) => Math.hypot(p.x - x, p.z - z) < K.post + half)) return false;
    if (!solid.clear(x, z, Math.max(apart, half + K.built)) || !ground.open(x, z, K.road + half)) return false;
    const y = surface(x, z);
    if (y < WORLD.seaLevel + K.dry || strandAt(x, z)) return false;
    const water = inlandWater(x, z);
    return (water === null || y > water + K.dry) && Math.hypot(slopeOf(x, z).x, slopeOf(x, z).z) < K.steep;
  };
  /** The same for a piece of what is set down whole: it is never laid where it would have to be taken away again (`keepSights`), for others stand against it or hang over it. */
  const fitWhole = (x: number, z: number, half: number, apart: number): boolean => !inLane(ground.sites, x, z, half) && !beforeDoors(ground.doors, x, z, half) && fit(x, z, half, apart);
  const range = ([lo, hi]: readonly [number, number], t: number): number => lo + (hi - lo) * t;
  const put = (p: Prop, slim = false): void => {
    out.push(p);
    solid.add(p, slim);
  };
  const tree = (k: Groves['kinds'][number], x: number, z: number, high: number): void => {
    const h = range(k.tall, Math.min(1, Math.max(0, high * 0.72 + 0.28 * rng())));
    put({ ...makeProp(k.kind, x, z, rng, undefined, [h * 0.042 * (0.85 + 0.3 * rng()) * (k.stout ?? 1), 0, h]), form: k.form });
  };
  const draw = (g: Groves, t: number): Groves['kinds'][number] => {
    let left = t * g.kinds.reduce((s, k) => s + k.weight, 0);
    return g.kinds.find((k) => (left -= k.weight) < 0) ?? g.kinds[g.kinds.length - 1]!;
  };

  /** By pairs along every road that is no street, `every` metres from pair to pair: each place that is fit for something of `half` metres. */
  const alongRoads = ({ off, every }: { readonly off: number; readonly every: number }, half: number, plant: (x: number, z: number) => void): void => {
    for (const road of ground.roads) {
      if (road.street) continue;
      let left = every / 2; // (metres on to the next pair)
      for (let k = 1; k < road.pts.length; k++) {
        const [a, b] = [road.pts[k - 1]!, road.pts[k]!];
        const long = Math.hypot(b.x - a.x, b.z - a.z);
        for (; left < long; left += every) {
          const [x, z] = [a.x + ((b.x - a.x) * left) / long, a.z + ((b.z - a.z) * left) / long];
          const out = (road.width / 2 + off) / long;
          for (const s of [-1, 1]) {
            const [px, pz] = [x - (b.z - a.z) * out * s, z + (b.x - a.x) * out * s];
            if (fit(px, pz, half, every * 0.6)) plant(px, pz);
          }
        }
        left -= long;
      }
    }
  };

  if (planting.companies) layCompanies(planting, rect, { fit: fitWhole, put, roads: ground.roads, eyes: eyesOf(region.id) });
  // What stands gathered is laid first: it is the greatest, and the trees find their places about it.
  if (planting.masses) {
    layMasses(planting.masses, { rect, rng, roads: ground.roads, fit: fitWhole, put, wants: (l, x, z) => {
      const fall = slopeOf(x, z);
      return (l.slope ? liked(l.slope, Math.hypot(fall.x, fall.z)) : 1) * (l.high ? liked(l.high, surface(x, z) - WORLD.seaLevel) : 1) * (l.off ? liked(l.off, offHeart(planting, x, z)) : 1);
    } });
  }
  if (planting.works) layWorks(planting.works, { rect, rng, roads: ground.roads, fit: fitWhole, put });
  for (const g of grovesOf(planting)) {
    /** Whether a tree of these stands so far from the realm's heart. */
    const so = (x: number, z: number): boolean => !g.off || rng() < liked(g.off, offHeart(planting, x, z));
    const room = (rect.x1 - rect.x0 - 20), deep = (rect.z1 - rect.z0 - 20);
    const grove = (cx: number, cz: number, r: number): void => {
      const fall = slopeOf(cx, cz);
      const along = Math.hypot(fall.x, fall.z) > 0.06 ? Math.atan2(-fall.z, fall.x) : rng() * Math.PI; // the bearing it is long on: across the fall of the land
      const [ux, uz] = [Math.sin(along), Math.cos(along)];
      const [main, other] = [draw(g, rng()), draw(g, rng())];
      const at = (p: number, q: number): readonly [number, number] => [cx + ux * p - uz * q, cz + uz * p + ux * q];
      if (g.rows) {
        const [m, n] = [Math.round((r * 1.2) / g.apart), Math.round((r * 0.85) / g.apart)];
        for (let i = -m; i <= m; i++) for (let j = -n; j <= n; j++) {
          const [x, z] = at((i + (rng() - 0.5) * 0.1) * g.apart, (j + (rng() - 0.5) * 0.1) * g.apart);
          if (Math.hypot(i / (m + 0.5), j / (n + 0.5)) < 1.12 && fit(x, z, 0.35, g.apart * 0.62) && so(x, z)) tree(main, x, z, 0.45 + 0.35 * rng());
        }
        return;
      }
      const tries = Math.ceil((r * r * 9) / (g.apart * g.apart));
      for (let t = 0; t < tries; t++) {
        const [a, d] = [rng() * Math.PI * 2, Math.sqrt(rng())];
        const [x, z] = at(Math.cos(a) * d * r * 1.35, Math.sin(a) * d * r * 0.74);
        const apart = g.apart * (0.72 + 0.5 * d + 0.3 * rng()); // (close in its middle, loose at its rim)
        if (fit(x, z, 0.35, apart) && so(x, z)) tree(rng() < 0.78 ? main : other, x, z, 1 - 0.8 * d);
      }
    };
    const had: XZ[] = [];
    for (const p of g.about ? ground.props : []) {
      if (!g.about!.includes(p.kind) || had.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < g.radius[1] * 1.5)) continue;
      had.push(p);
      grove(p.x, p.z, range(g.radius, rng()));
    }
    if (g.avenue) alongRoads(g.avenue, 0.35, (x, z) => void (so(x, z) && tree(g.kinds[0]!, x, z, 0.4 + 0.3 * rng())));
    for (let n = Math.round(g.groves * km2); n > 0; n--) grove(rect.x0 + 10 + room * rng(), rect.z0 + 10 + deep * rng(), range(g.radius, rng()));
    for (let n = Math.round(g.lone * km2); n > 0; n--) {
      const [x, z] = [rect.x0 + 10 + room * rng(), rect.z0 + 10 + deep * rng()];
      if (fit(x, z, 0.35, g.apart * 1.3) && so(x, z)) tree(draw(g, rng()), x, z, 0.35 + 0.65 * rng());
    }
  }
  const yawOf = (s: Solid, own: number): number => (s.turn ? s.turn.at + (own - 0.5) * s.turn.wander : own * Math.PI * 2);
  const strew = (s: Solid): void => {
    const def = standDef(s.form).solid!;
    const set = (px: number, pz: number, tall: number): void => put({ ...makeProp(def.kind, px, pz, rng, yawOf(s, rng()), [def.w * tall, (def.d ?? 0) * tall, def.h * tall]), form: s.form }, !!s.rows);
    if (s.avenue) alongRoads(s.avenue, def.w * s.tall[1], (px, pz) => void (rng() < s.avenue!.left && set(px, pz, range(s.tall, rng()))));
    let left = Math.round(s.per * km2);
    for (let tries = left * 24; tries > 0 && left > 0; tries--) {
      const [x, z] = [rect.x0 + 8 + (rect.x1 - rect.x0 - 16) * rng(), rect.z0 + 8 + (rect.z1 - rect.z0 - 16) * rng()];
      const y = surface(x, z);
      const fall = slopeOf(x, z);
      const water = Math.max(WORLD.seaLevel, inlandWater(x, z) ?? -Infinity);
      const wants = (s.likes?.slope ? liked(s.likes.slope, Math.hypot(fall.x, fall.z)) : 1) * (s.likes?.high ? liked(s.likes.high, y - WORLD.seaLevel) : 1) * (s.likes?.over ? liked(s.likes.over, y - water) : 1) * (s.likes?.off ? liked(s.likes.off, offHeart(planting, x, z)) : 1) *
        (s.likes?.shade ? liked(s.likes.shade, solid.clear(x, z, 4) ? (solid.clear(x, z, 8) ? 0 : 0.5) : 0.9) : 1);
      if (rng() >= wants) continue;
      const many = s.many?.[Math.floor(rng() * s.many.length)] ?? 1;
      const turn = rng() * Math.PI * 2;
      const row = s.rows ? rowBy(planting.traces, x, z, turn) : null;
      let first = true;
      for (let k = 0; k < many && left > 0; k++) {
        const tall = range(s.tall, k ? 0.5 * rng() : 0.45 + 0.55 * rng());
        const half = Math.max(def.w, def.d ?? 0) * tall;
        const away = k ? (half * 2 + 1.4) * (0.9 + 0.5 * rng()) : 0;
        const on = (k - (many - 1) / 2) * (s.rows ?? 0);
        const [px, pz] = row ? [row.at.x + Math.sin(row.along) * on, row.at.z + Math.cos(row.along) * on] : [x + Math.sin(turn + k * 2.4) * away, z + Math.cos(turn + k * 2.4) * away];
        if (!fit(px, pz, half, half + (k ? Math.max(0.9, (s.rows ?? 0) * 0.5) : 2.2))) {
          if (first && !row) break;
          continue;
        }
        first = false;
        left--;
        set(px, pz, tall);
      }
    }
  };
  for (const s of planting.solids ?? []) strew(s);
  return out;
}

/** Metres before a thing somebody sends one for that stay open, and how wide: it is looked for from the way one comes (errandSpots.ts). */
const LANE = { long: 16, half: 2.2, more: 0.22 } as const;

/** A place, and where in it lies what an errand is for. */
export type Sighted = { readonly errand: XZ | null; readonly yaw: number };

/** Whether something of `half` metres at (x, z) would stand on the way one comes to what an errand is for. */
const inLane = (sites: readonly Sighted[], x: number, z: number, half: number): boolean => sites.some(({ errand, yaw }) => {
  if (!errand) return false;
  const [dx, dz, sin, cos] = [x - errand.x, z - errand.z, Math.sin(yaw), Math.cos(yaw)];
  const along = dx * sin + dz * cos;
  return along > -1 && along < LANE.long && Math.abs(dx * cos - dz * sin) < LANE.half + LANE.more * Math.max(0, along) + half;
});

/**
 * Takes out of `props`, in place, those of `planted` that stand where something has to be seen (2027-01-02): before the lit door of somebody shut in, whose lantern a grove hid from a third of the
 * land before it; on the way one comes to what an errand is for; and before the way into a dungeon (an elm stood in the middle of the arch at Red Hook). Everything else the land's plan had already
 * made room for; the groves come after it.
 */
export function keepSights(props: Prop[], planted: readonly Prop[], sites: readonly Sighted[], shutIns: readonly { readonly house: Prop }[], doors: readonly DoorLayout[]): void {
  const mine = new Set(planted);
  for (let i = props.length - 1; i >= 0; i--) {
    const p = props[i]!;
    if (mine.has(p) && (inLane(sites, p.x, p.z, Math.max(p.w, p.d) / 2) || beforeDoors(doors, p.x, p.z, hides(p)))) props.splice(i, 1);
  }
  for (const { house } of shutIns) {
    const front = shutFront(house);
    if (front) clearSight(house, front, props, mine);
  }
}

/**
 * What stands on a dungeon's hill and about its foot (2026-12-23): the realm's own trees, bushes and boulders (its biome's, as thick as
 * the land grows them), the boulders bedded where the rock comes through, and the loose things of its tale (`BARROWS`: headstones, urns,
 * coral, fallen masonry). The land's own scatter keeps off a dungeon's whole bounds, so all that ground was bare. Each keeps clear of the
 * rooms not under the hill, of every way in and of one another. Pure: the layout and the hill alone, for it is laid while the land is.
 */

import { createRng, hash2 } from '../core/rng';
import { BARROWS } from '../data/dungeonShells';
import { MODEL_INFO } from '../data/models/index';
import type { PropKind, RegionDef } from '../data/regions';
import type { DungeonLayout } from './dungeonKit';
import { beforeMouth, cragAt, crestOf, hillAt, hillOf, riseAt, smoothRise, underHill, type Hill } from './moundHill';
import { propAt, type Prop } from './props';
import { DIRS, rectDistance } from './worldMap';

const SKIRT = 3; // metres past the dungeon's bounds that are held level (placements.ts `PAD.skirt`, less one)
const AREA = 64 * 64; // a chunk: what a biome's density is counted over
const GROWS: ReadonlySet<PropKind> = new Set<PropKind>(['tree', 'pine', 'bush', 'rock', 'stump', 'log']);

/** The hill's height over the base at (x, z), and how steep it is there. */
const lie = (h: Hill | null, x: number, z: number): { y: number; steep: number } => {
  if (!h || !hillAt(h, x, z)) return { y: 0, steep: 0 };
  const e = 1;
  return { y: riseAt(h, x, z), steep: Math.hypot(smoothRise(h, x + e, z) - smoothRise(h, x - e, z), smoothRise(h, x, z + e) - smoothRise(h, x, z - e)) / (2 * e) };
};

/** The lowest ground, over the base, about a thing of radius `r` at (x, z). */
const lowest = (h: Hill, x: number, z: number, r: number): number => Math.min(...Array.from({ length: 8 }, (_, k) => lie(h, x + Math.cos((k * Math.PI) / 4) * r, z + Math.sin((k * Math.PI) / 4) * r).y));

/** How low a boulder of radius `r` at (x, z) is bedded: by the lowest ground about it, so its underside is in the earth all round; null where the slope would lay it bare or bury it. */
function bedded(h: Hill, x: number, z: number, r: number, tall: number): number | null {
  let [lo, hi] = [Infinity, -Infinity];
  for (let k = 0; k < 8; k++) {
    const y = lie(h, x + Math.cos((k * Math.PI) / 4) * r * 0.85, z + Math.sin((k * Math.PI) / 4) * r * 0.85).y;
    [lo, hi] = [Math.min(lo, y), Math.max(hi, y)];
  }
  return hi - lo > tall * 0.62 ? null : lo + 0.02 - tall * 0.1;
}

/** Whether a thing of radius `r` at (x, z) is clear of the ways in, and of what is not under the hill. */
export function clearOutside(d: DungeonLayout, x: number, z: number, r: number): boolean {
  const near = d.rooms.filter((q) => !underHill(d, q));
  if (near.some((q) => rectDistance(q.rect, x, z) < r + 1.2)) return false;
  return d.doors.every((o) => {
    if (o.b) return true;
    const w = beforeMouth(o, x, z);
    return w.o < -0.5 || w.o > 16 || Math.abs(w.a) > r + 4.2;
  });
}

export function hillOutside(d: DungeonLayout, region: RegionDef): Prop[] {
  const h = hillOf(d);
  if (!h) return [];
  const rng = createRng((hash2(d.origin.x, d.origin.z, 4021) * 4294967296) >>> 0);
  const out: Prop[] = [];
  const bounds = { x0: d.rect.x0 - SKIRT, x1: d.rect.x1 + SKIRT, z0: d.rect.z0 - SKIRT, z1: d.rect.z1 + SKIRT };
  const [w, l] = [bounds.x1 - bounds.x0, bounds.z1 - bounds.z0];
  const spot = (): [number, number] => [bounds.x0 + rng() * w, bounds.z0 + rng() * l];
  const taken: { x: number; z: number; r: number }[] = [];
  const free = (x: number, z: number, r: number): boolean => taken.every((q) => Math.hypot(q.x - x, q.z - z) > q.r + r) && clearOutside(d, x, z, r);
  const put = (p: Prop, r: number): void => {
    out.push(p);
    taken.push({ x: p.x, z: p.z, r });
  };
  const crest = BARROWS[d.def.id]?.crown ? crestOf(h) : null;
  if (crest) { // what is left on its crest (render/hillWorks.ts) keeps its ground; a church's steeple is one of the world's own
    taken.push({ ...crest, r: 9 });
    if (BARROWS[d.def.id]!.crown === 'steeple') out.push({ ...propAt('steeple', crest.x, d.base + riseAt(h, crest.x, crest.z) - 0.9, crest.z, rng, Math.atan2(DIRS[h.mouths[0]!.side].x, DIRS[h.mouths[0]!.side].z), [2.3, 2.3, 21]), civic: 'holed' });
  }
  // boulders where the rock comes through, on its ledges and under its breaks
  const rocky = region.biome.props.rock ? 1 : 0.6;
  for (let k = 0; k < (w * l) / 14; k++) {
    const [x, z] = spot();
    const g = lie(h, x, z);
    if (g.y < 0.6 || cragAt(h, x, z) < 0.3 || rng() > rocky) continue;
    const r = 0.8 + 1.7 * rng() * rng();
    const tall = r * (0.85 + 0.4 * rng());
    const y = bedded(h, x, z, r, tall);
    if (y === null || !free(x, z, r * 0.8)) continue;
    put(propAt('rock', x, d.base + y, z, rng, undefined, [r, 0, tall]), r * 0.8);
  }
  // the things of its tale: thick at the foot and on the gentler slopes
  const look = BARROWS[d.def.id];
  const sum = (look?.things ?? []).reduce((a, [, n]) => a + n, 0);
  for (let k = 0, n = 0; look?.things?.length && k < 900 && n < (look.count ?? 0); k++) {
    const [x, z] = spot();
    const g = lie(h, x, z);
    if (g.steep > 0.75 || inHouseSide(d, x, z)) continue;
    let roll = rng() * sum;
    const id = look.things.find(([, m]) => (roll -= m) < 0)?.[0] ?? look.things[0]![0];
    const m = MODEL_INFO[id];
    if (!m) continue;
    const s = 0.9 + 0.45 * rng();
    const r = Math.max(m.x1, m.z1) * s;
    if (!free(x, z, r + 0.3)) continue;
    const yaw = (rng() < 0.7 ? 0 : Math.PI / 2) + (rng() - 0.5) * 0.5;
    const low = lowest(h, x, z, r); // bedded by the lowest ground under it (2026-12-23: the lower stones of a heap hung a foot over the slope)
    if (g.y - low > m.y1 * s * 0.4) continue;
    out.push({ kind: 'set', x, y: d.base + Math.min(g.y - 0.08, low - 0.02), z, w: m.x1 * s, d: m.z1 * s, h: m.y1 * s, yaw, seed: Math.floor(rng() * 1e6), set: { id, scale: s, tint: look.tint, keep: 0.5, round: m.round } });
    taken.push({ x, z, r: r + 0.3 });
    n++;
  }
  // and what the realm grows
  const kinds = (Object.entries(region.biome.props) as [PropKind, number][]).filter(([k]) => GROWS.has(k));
  const all = kinds.reduce((a, [, n]) => a + n, 0);
  const share = all / Math.max(1e-6, Object.values(region.biome.props).reduce((a: number, n) => a + (n ?? 0), 0));
  const want = kinds.length ? Math.round(((region.biome.density * share * w * l) / AREA) * 1.5) : 0;
  for (let k = 0, n = 0; k < want * 6 && n < want; k++) {
    const [x, z] = spot();
    const g = lie(h, x, z);
    let roll = rng() * all;
    let kind = kinds.find(([, m]) => (roll -= m) < 0)?.[0] ?? 'bush';
    if ((kind === 'tree' || kind === 'pine') && (g.steep > 0.95 || rng() < 0.25)) kind = 'bush'; // no tree out of a crag's face
    if (kind === 'log' && g.steep > 0.25) kind = 'stump';
    const p = propAt(kind, x, 0, z, rng);
    const r = kind === 'tree' ? 2.4 : kind === 'pine' ? 1.9 : kind === 'log' ? 2 : kind === 'rock' ? p.w : 0.9;
    if (inHouseSide(d, x, z) || !free(x, z, r)) continue;
    if (kind === 'rock') {
      const y = bedded(h, x, z, p.w, p.h);
      if (y !== null) put({ ...p, y: d.base + y }, r);
      n++;
      continue;
    }
    // a trunk's foot stands into the slope, on its lower side
    put({ ...p, y: d.base + g.y - Math.min(0.5, g.steep * (kind === 'tree' || kind === 'pine' ? p.w * 1.3 : p.w * 0.6)) }, r);
    n++;
  }
  return out;
}

/** Close under a house's wall: its own ground, not the hill's. */
const inHouseSide = (d: DungeonLayout, x: number, z: number): boolean => d.rooms.some((q) => !underHill(d, q) && rectDistance(q.rect, x, z) < 3);

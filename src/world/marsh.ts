/**
 * Where the land holds water of itself (2027-01-01; data/marsh.ts): its closed hollows, filled nearly to where they would run over. Each is found in the land as it is (nothing is dug), lies whole
 * in one chunk, and keeps off ways, sites, walls and places. Shallow: a foot splashes in it (groundKind.ts), a body rings it (render/wading.ts), what lives by water lives by it (herds.ts). It is
 * laid when everything else of the land is, and nothing of the plan asks for it: where anything stands has not moved by it. Pure: no Three.js.
 */

import { drain, keepFirst } from '../core/slicer';
import { MARSH, MARSHES, type MarshRule } from '../data/marsh';
import { WORLD } from '../data/tuning';
import { chunkContent } from './chunks';
import { inlandWater } from './inlandWater';
import { worldLayout } from './placements';
import { regionPlan } from './regionPlan';
import { segmentDistance } from './roads';
import { padDistance } from './sitePads';
import { inDungeon, surface } from './terrain';
import { chunkKey, chunkOf, type Rect } from './worldMap';

/** A pool of the marsh. */
export interface MarshPool {
  readonly x: number; // its deepest place
  readonly z: number;
  readonly y: number; // its surface
  readonly deep: number;
  readonly area: number; // square metres
  readonly bounds: Rect; // of its water
  readonly rule: MarshRule;
  /** Whether (x, z) is of its hollow: the ground there may stand out of the water. */
  within(x: number, z: number): boolean;
}

const WALLS: ReadonlySet<string> = new Set(['house', 'wall', 'ruin', 'steeple', 'tower', 'monolith', 'obelisk', 'pillar', 'grave', 'cross', 'lamp', 'sign']);

/** The cells of the hollow whose lowest is `from`, as they would fill, each with the height the water stands at when it comes to it; and the height it runs over at. */
function filling(h: Float32Array, n: number, from: number): { cells: number[]; brim: number } {
  const cells = [from];
  const seen = new Set(cells);
  const rim: number[] = [];
  let level = h[from]!;
  const look = (k: number): boolean => {
    const [i, j] = [k % n, Math.floor(k / n)];
    if (i === 0 || j === 0 || i === n - 1 || j === n - 1) return false; // (it would go on past this piece of the land)
    for (const q of [k - 1, k + 1, k - n, k + n]) if (!seen.has(q)) seen.add(q), rim.push(q);
    return true;
  };
  if (!look(from)) return { cells, brim: level };
  while (rim.length) {
    let low = 0;
    for (let r = 1; r < rim.length; r++) if (h[rim[r]!]! < h[rim[low]!]!) low = r;
    const k = rim[low]!;
    if (h[k]! < level - 1e-6 || h[k]! > h[from]! + 0.6) break; // it runs over there; or it is deep enough, wherever it would
    rim[low] = rim[rim.length - 1]!;
    rim.pop();
    level = h[k]!;
    cells.push(k);
    if (!look(k)) break;
  }
  return { cells, brim: level };
}

/** The cells of a water, and those about them, where its bank comes up through it. */
function about(wet: readonly number[], n: number): Set<number> {
  const own = new Set<number>();
  for (const k of wet) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) own.add(k + b * n + a);
  return own;
}

/** The lowest the land is along the edge of all that is its own. */
function bankOf(own: ReadonlySet<number>, n: number, x0: number, z0: number): number {
  const S = MARSH.cell;
  let low = Infinity;
  for (const k of own) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    if (own.has(k + j * n + i)) continue;
    const [x, z] = [x0 + (k % n) * S + (i * S) / 2, z0 + Math.floor(k / n) * S + (j * S) / 2];
    for (let t = -2; t <= 2; t++) low = Math.min(low, surface(x + (j * t * S) / 4, z + (i * t * S) / 4));
  }
  return low;
}

/** The pools of chunk (cx, cz): the heights of its ground are taken a row at a time, and then its hollows one by one. */
function* poolsOf(cx: number, cz: number): Generator<void, MarshPool[]> {
  const content = chunkContent(cx, cz);
  const rule = content.region && MARSHES[content.region.id];
  if (!rule) return [];
  const S = MARSH.cell;
  const n = WORLD.chunk / S + 1;
  const [x0, z0] = [cx * WORLD.chunk, cz * WORLD.chunk];
  const h = new Float32Array(n * n);
  for (let j = 0; j < n; j++, yield) for (let i = 0; i < n; i++) h[j * n + i] = surface(x0 + i * S, z0 + j * S);
  const at = (k: number): { x: number; z: number } => ({ x: x0 + (k % n) * S, z: z0 + Math.floor(k / n) * S });
  const plan = regionPlan(content.region!);
  const places = [...plan.features.filter((f) => f.kind === 'camp' || f.kind === 'graveyard'), ...plan.traders, ...plan.shutIns.map((s) => s.step)];
  const walls = content.props.filter((p) => WALLS.has(p.kind));
  const pads = worldLayout().chunk(cx, cz).pads;
  const out: MarshPool[] = [];
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) {
    const low = j * n + i;
    let least = true;
    for (let b = -1; b <= 1 && least; b++) for (let a = -1; a <= 1; a++) if ((a || b) && (h[low + b * n + a]! < h[low]! || (h[low + b * n + a] === h[low] && b * n + a < 0))) least = false;
    if (!least) continue;
    yield;
    const { cells, brim } = filling(h, n, low);
    const bottom = h[low]!;
    if (brim - bottom < rule.brim) continue;
    let level = bottom + Math.min(rule.deep, (brim - bottom) * rule.filled);
    const wetAt = (y: number): number[] => cells.filter((k) => h[k]! < y);
    while (wetAt(level).length * S * S > rule.most) level -= 0.02;
    let wet = wetAt(level);
    let own = about(wet, n);
    for (let t = 0; t < 12 && wet.length * S * S >= rule.least; t++) { // the land between the cells may lie lower than they do: the water is let down till its bank holds it all round
      const bank = bankOf(own, n, x0, z0);
      if (bank >= level) break;
      level = bank - 0.005;
      [wet, own] = [wetAt(level), about(wetAt(level), n)];
    }
    if (wet.length * S * S < rule.least || level - bottom < 0.09) continue;
    const spoilt = wet.some((k) => {
      const { x, z } = at(k);
      return inDungeon(x, z) || inlandWater(x, z) !== null || content.roads.some((s) => segmentDistance(x, z, s.a, s.b) < s.width / 2 + rule.road) || pads.some((p) => padDistance(p, x, z) < rule.pad)
        || walls.some((p) => Math.hypot(p.x - x, p.z - z) < Math.hypot(p.w, p.d) * 0.5 + rule.wall) || places.some((f) => Math.hypot(f.x - x, f.z - z) < rule.place + ('r' in f ? (f.r as number) : 0));
    });
    if (spoilt) continue;
    const of = [...own].map(at);
    const bounds = { x0: Math.min(...of.map((p) => p.x)), z0: Math.min(...of.map((p) => p.z)), x1: Math.max(...of.map((p) => p.x)), z1: Math.max(...of.map((p) => p.z)) };
    out.push({ ...at(low), y: level, deep: level - bottom, area: wet.length * S * S, bounds, rule, within: (x, z) => own.has(Math.round((z - z0) / S) * n + Math.round((x - x0) / S)) });
  }
  return out;
}

const known = new Map<number, readonly MarshPool[]>();

/** The marsh's pools in chunk (cx, cz), looked for a little at a time. A sliced job. */
export function* marshJob(cx: number, cz: number): Generator<void, readonly MarshPool[]> {
  const key = chunkKey(cx, cz);
  const pools = known.get(key);
  if (pools) return pools;
  const out = yield* poolsOf(cx, cz);
  if (known.size > 2000) known.clear();
  return keepFirst(known, key, out);
}

/** ...at once. */
export const marshIn = (cx: number, cz: number): readonly MarshPool[] => known.get(chunkKey(cx, cz)) ?? drain(marshJob(cx, cz));

/** The height of what water stands on the land at (x, z), a court's, a scene's or the marsh's; null where none does. The bed may stand out of it: ask the ground. */
export function standingWater(x: number, z: number): number | null {
  const own = inlandWater(x, z);
  if (own !== null) return own;
  for (const p of marshIn(chunkOf(x), chunkOf(z))) if (p.within(x, z)) return p.y;
  return null;
}

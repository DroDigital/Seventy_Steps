/**
 * An arena in the open (spec §3D): its ring (standing stones, or its style's pieces: round 13), the
 * well at its heart, its dressing, and its bosses' spawns about the centre. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { hash2 } from '../core/rng';
import { ARENA_HOUSES } from '../data/arenaHousesAll';
import { ARENA_SETS } from '../data/arenaSetsAll';
import { arenaStyle } from '../data/arenaStyles';
import type { RegionDef } from '../data/regions';
import type { ArenaSite } from '../data/sites';
import { WORLD } from '../data/tuning';
import { arenaProps, reach } from './arenaDecor';
import { within } from './enclosure';
import { courtLand, enclosureLand, gateReach, hasOutline, planEnclosure } from './enclosurePlan';
import { frontOf } from './arenaFront';
import { arenaSet } from './arenaSet';
import { editInPlace } from './edits/editApply';
import type { Collider } from './colliders';
import { landHeight } from './land';
import type { SpawnPoint, WorldLayout } from './placements';
import { propColliders, standing, type Prop } from './props';
import { flattenPad, type Pad } from './sitePads';

/** A dressing prop's collider into the world (fires have none). */
export function propCollide(p: Prop, collide: (c: Collider) => void): void {
  for (const c of standing(p, propColliders(p))) collide(c);
}

/** The level ground an arena without a house asks of the land: beyond its ring, fading out over `blend`. */
const PLAIN = { beyond: 8, blend: 14 } as const;

/** Exact ground height at (x, z) after the arena's pads flatten the land. */
function groundWith(pads: readonly Pad[], x: number, z: number): number {
  let h = landHeight(x, z);
  for (const pd of pads) h = flattenPad(pd, h, x, z);
  return h;
}

/** Snaps grounded props to the lowest terrain under their footprint (clamped so slopes never bury small pieces). */
function snapGrounded(props: readonly Prop[], pads: readonly Pad[]): void {
  for (const p of props) {
    if (p.ground === undefined) continue;
    const mid = groundWith(pads, p.x, p.z);
    const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)];
    const [w, d] = [p.w, p.d || p.w];
    let low = mid;
    for (const [lx, lz] of [[w, d], [-w, d], [w, -d], [-w, -d]] as const) {
      low = Math.min(low, groundWith(pads, p.x + lx * c + lz * s, p.z - lx * s + lz * c));
    }
    const drop = Math.min(mid - low, Math.min(p.h * 0.35, 1.8));
    p.y = mid - drop + p.ground;
  }
}

/** An arena: its ring of standing stones, the well at its heart, its house, and its bosses. `pad` lays the level ground it asks of the land (before anything else is stood on it). */
export function placeArena(w: WorldLayout, region: RegionDef, p: XZ, a: ArenaSite, collide: (c: Collider) => void, spawn: (s: SpawnPoint) => void, pad: (p: Pad) => void): void {
  const y = landHeight(p.x, p.z); // the level of its ground: the land at the fight's centre
  const style = arenaStyle(a.bosses[0]);
  const set = ARENA_SETS[a.bosses[0]]; // round 61: a horror with a set of its own has it, in the place of its style's ring and heart
  const spec = ARENA_HOUSES[a.bosses[0]!]; // round 63: a horror with a house has the wall about it, and the dressing of its court is kept within
  const site = { x: p.x, z: p.z, y, radius: a.radius };
  const front = frontOf(w.signs, region.id, p.x, p.z, (f) => !spec || (courtLand(region.id, p.x, p.z, a.radius, f, gateReach(spec)) && (!hasOutline(spec) || enclosureLand(region.id, planEnclosure(spec, a.bosses[0]!, { ...site, front: f }))))); // (the gate faces the Elder Sign, unless there is no land there to lay its court on, or its walls)
  const ring = a.radius + 1.5;
  const n = !set && style.ring === 'stones' ? Math.max(6, Math.round((2 * Math.PI * ring) / 5.5)) : 0; // other rings are props (arenaDecor.ts)
  const house = spec ? planEnclosure(spec, a.bosses[0]!, { ...site, front }) : undefined;
  const pads: Pad[] = [house ? house.pad(y, PLAIN.blend) : { kind: 'circle', x: p.x, z: p.z, radius: PLAIN.beyond + a.radius, blend: PLAIN.blend, level: y }, ...(house?.under?.(y) ?? [])];
  for (const pd of pads) pad(pd); // (a river's bed, sunk below the level it is laid in)
  if (house) snapGrounded(house.props, pads);
  const decor = set ? arenaSet(set, { x: p.x, z: p.z, y, radius: a.radius, front, well: !!a.well }, house && ((d, _piece, k) => !within(house, d, k ?? reach(d)))) : arenaProps(style, p.x, p.z, y, a.radius, !!a.well);
  if (house) {
    decor.push(...house.props);
    w.pieces.push(house.piece);
  }
  editInPlace(`arena:${a.bosses[0]}`, decor); // (the world editor's edits: round 110)
  for (const d of decor) propCollide(d, collide);
  const stones = Array.from({ length: n }, (_, k) => {
    const t = (k / n) * Math.PI * 2;
    return { x: p.x + Math.cos(t) * ring, z: p.z + Math.sin(t) * ring, radius: 0.7, height: 2.5 + 3 * hash2(k, n, WORLD.seed) };
  });
  for (const s of stones) collide({ kind: 'cylinder', x: s.x, z: s.z, radius: s.radius, y0: y - 0.3, y1: y + s.height, stands: true });
  if (a.well) collide({ kind: 'cylinder', x: p.x, z: p.z, radius: 2.75, y0: y - 12, y1: y + 0.9, stands: true });
  w.arenas.push({ region: region.id, x: p.x, z: p.z, y, radius: a.radius, well: !!a.well, bosses: a.bosses, stones, decor, front, ground: set?.ground, air: set?.air, candle: set?.candle, house });
  // The floor the fight is held on (2026-12-14, asked for: no unseen wall inside the seen ones): the whole court to its wall's middle line,
  // where its colliders stop a body first, and the gate's opening holds it; with no house, its ring of stones.
  const floor = house ? house.gap : (q: XZ) => Math.hypot(q.x - p.x, q.z - p.z) - ring;
  const spread = Math.min(8, a.radius / 3);
  a.bosses.forEach((id, k) => {
    const dx = (k - (a.bosses.length - 1) / 2) * spread;
    const at = { x: p.x + dx, z: p.z + (a.well ? a.radius / 2 : 0), yaw: Math.atan2(front.x, front.z) }; // (it waits facing its gate: tests/bossFacing.test.ts)
    spawn({ id: `boss:${id}`, entity: id, variant: a.variant, region: region.id, at, unique: true, arena: { x: p.x, y, z: p.z, radius: a.radius, gap: floor } });
  });
}

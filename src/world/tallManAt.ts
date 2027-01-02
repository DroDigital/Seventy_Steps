/**
 * Where the tall man can stand (2027-01-02; docs/OUTSIDENESS.md 5.4, docs/THE_TALL_MAN.md): on the ground where a horror has fallen, by the white stone on
 * Meadow Hill, and at the inner corner of a wall in each of the waking towns. Measured with the same solids a body is stopped by: a man has room there and
 * an arm's length about him, the ground is even and dry, one can walk straight up to him, and he is never in a way out, nor before a relic, an altar, a
 * door, a gate or a sign. Nothing is drawn by lot, and nothing is moved for him. Which of his places he takes, and when, is systems/tallMan.ts's. Pure: no Three.js.
 */

import { yawOf, type XZ } from '../core/geom';
import { HIS_HILL } from '../data/tallManTuning';
import { REGIONS } from '../data/regions';
import { resolveCapsule, type CollisionWorld } from './colliders';
import { riseAbout } from './errandSpots';
import { gatePlan, type FogWall } from './gatePlan';
import { houseAddons, houseFrame, houseHalf } from './houseAddons';
import { inlandWater } from './inlandWater';
import { worldLayout } from './placements';
import { placeSpot } from './poiSites';
import { regionPlan } from './regionPlan';
import { dungeonRoomAt } from './terrain';
import { nearestRoad } from './planFill';
import { realmAt, yawOfDir } from './worldMap';

/** A place for him, and the way he looks when nobody is by. */
export interface HisSpot extends XZ {
  yaw: number;
}

/** An inner corner of a house's wall: where the two walls meet, and the way out of it. */
export interface Corner extends XZ {
  region: string;
  yaw: number; // from the angle, out between the two walls
  y: number; // the ground at its foot
}

const MAN = { radius: 0.35, height: 2.05 } as const; // (he is a head taller than most, and has a hat on)
const ROOM = 0.75; // metres about him in which nothing stands
const EVEN = 0.22; // metres the ground about his feet differs by at the most
const FROM = { arena: 9, least: 4.2, most: 12.5, steps: 0.9 } as const; // metres from the middle: where he likes to stand, and as near and as far as he will
const ROUND = 36; // bearings looked along
const SIDES = 12; // parts of the round, and how many places are wanted in each
const EACH = 3;
const CLEAR = { gate: 5, door: 3.4, way: 2.1, sign: 5, portal: 6, thing: 2.6, lamp: 2.2 } as const; // metres he keeps from a court's gate, a door of a room, the line to it from the middle, a sign, a gate to another land, whatever lies there to be taken, and the lamp left at the middle

const far = (a: XZ, b: XZ): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Whether a body `r` broad stands at a place without being shoved off it. */
export function bodyFits(w: CollisionWorld, at: XZ, r: number): boolean {
  const pos = { x: at.x, y: w.ground(at.x, at.z), z: at.z };
  resolveCapsule(w, pos, r, MAN.height);
  return Math.hypot(pos.x - at.x, pos.z - at.z) < 0.01;
}

/** Whether one can walk in a straight line from one place to another, without a wall, a pit or a step higher than a stair's. */
export function walksTo(w: CollisionWorld, from: XZ, to: XZ): boolean {
  const n = Math.max(1, Math.ceil(far(from, to) / 0.35));
  let y = w.ground(from.x, from.z);
  for (let i = 1; i <= n; i++) {
    const p = { x: from.x + ((to.x - from.x) * i) / n, z: from.z + ((to.z - from.z) * i) / n };
    const here = w.ground(p.x, p.z);
    if (Math.abs(here - y) > 0.34 || !bodyFits(w, p, 0.4)) return false;
    y = here;
  }
  return true;
}

const dry = (w: CollisionWorld, p: XZ): boolean => (inlandWater(p.x, p.z) ?? -Infinity) < w.ground(p.x, p.z) - 0.02;

/** Ground on which he can stand anywhere: room about him, even and dry. */
export const holds = (w: CollisionWorld, p: XZ): boolean => dry(w, p) && riseAbout(p) <= EVEN && bodyFits(w, p, ROOM);

/** How far a point is from the piece of a line between two others. */
function offLine(p: XZ, a: XZ, b: XZ): number {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const k = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p.x - a.x - dx * k, p.z - a.z - dz * k);
}

let fogs: readonly FogWall[] | null = null;
/** A way out of where a horror is fought: its court's gate, or a door of its room; and the way that goes, outward. */
export interface WayOut {
  at: XZ;
  out: XZ; // one metre long
  gate: boolean;
}

export function waysOut(spawn: string): readonly WayOut[] {
  const s = worldLayout().spawns.find((x) => x.id === spawn);
  if (!s?.arena) return [];
  const mid = s.arena;
  const way = (at: XZ, yaw: number, gate: boolean): WayOut => {
    const k = Math.sin(yaw) * (at.x - mid.x) + Math.cos(yaw) * (at.z - mid.z) < 0 ? -1 : 1;
    return { at: { x: at.x, z: at.z }, out: { x: Math.sin(yaw) * k, z: Math.cos(yaw) * k }, gate };
  };
  const room = dungeonRoomAt(mid.x, mid.z);
  if (room) return room.layout.doors.filter((d) => d.a === room.room || d.b === room.room).map((d) => way(d, yawOfDir(d.side), false));
  fogs ??= gatePlan(worldLayout()).fogs;
  const own = fogs.filter((f) => f.spawns.includes(spawn)).map((f) => way(f, f.yaw, true));
  return own.length ? own : worldLayout().arenas.filter((a) => far(a, mid) < 1 && a.house).map((a) => way(a.house!.gate, yawOf(a.house!.gate.x - mid.x, a.house!.gate.z - mid.z), true));
}

/** What lies or stands about there that he is not to be before: signs, gates, and whatever is taken up or read. */
function keepsOff(mid: XZ): { at: XZ; m: number }[] {
  const near = <T extends XZ>(all: readonly T[], m: number): { at: XZ; m: number }[] => all.filter((p) => far(p, mid) < 40).map((at) => ({ at, m }));
  const w = worldLayout();
  return [
    ...near(w.signs, CLEAR.sign),
    ...near(w.signs.map((s) => s.rest), CLEAR.thing),
    ...near(w.gates, CLEAR.portal),
    ...near(w.tomes.map((x) => x.at), CLEAR.thing),
    { at: mid, m: CLEAR.lamp },
  ];
}

const known = new Map<string, readonly HisSpot[]>();

/**
 * Where he can stand when the horror of that spawn has fallen, the best first: some nine metres from the middle, to the side of the way out and not in it, so that whoever turns to go
 * has him in the corner of an eye. He looks at the middle, where it fell.
 */
export function fallSpots(w: CollisionWorld, spawn: string): readonly HisSpot[] {
  const was = known.get(spawn);
  if (was) return was;
  const s = worldLayout().spawns.find((x) => x.id === spawn);
  const mid = s?.arena;
  if (!mid) return [];
  const ways = waysOut(spawn);
  const off = keepsOff(mid);
  const all: (HisSpot & { off: number; side: number })[] = [];
  for (let d: number = FROM.least; d <= Math.min(FROM.most, Math.max(mid.radius + 1.5, FROM.arena)); d += FROM.steps) {
    for (let i = 0; i < ROUND; i++) {
      const a = (i / ROUND) * Math.PI * 2;
      const p = { x: mid.x + Math.sin(a) * d, z: mid.z + Math.cos(a) * d };
      if (mid.gap && mid.gap(p) > -ROOM) continue;
      if (ways.some((x) => far(x.at, p) < (x.gate ? CLEAR.gate : CLEAR.door) || offLine(p, mid, x.at) < CLEAR.way)) continue;
      if (off.some((x) => far(x.at, p) < x.m)) continue;
      const beside = ways.length ? Math.min(...ways.map((x) => Math.abs(Math.abs(turnBetween(mid, x.at, p)) - 0.85))) : 1; // (some fifty degrees beside the way out is where he likes it)
      all.push({ ...p, yaw: yawOf(mid.x - p.x, mid.z - p.z), off: Math.abs(d - FROM.arena) * 0.35 + beside * 1.2, side: Math.floor((i / ROUND) * SIDES) });
    }
  }
  all.sort((a, b) => a.off - b.off);
  const taken = new Array<number>(SIDES).fill(0); // (some on every side, so that wherever one looks there is one behind one's back; and no more are measured than that)
  const open: HisSpot[] = [];
  const from = ways.map((x) => x.at);
  for (const p of all) {
    if (taken[p.side]! >= EACH || !holds(w, p) || !reachable(w, mid, from, p)) continue;
    taken[p.side]!++;
    open.push({ x: p.x, z: p.z, yaw: p.yaw });
  }
  known.set(spawn, open);
  return open;
}

/** Whether one can come up to him: straight from the middle, from a few paces beside it, or from the way in. */
function reachable(w: CollisionWorld, mid: XZ, ways: readonly XZ[], p: XZ): boolean {
  const from: XZ[] = [mid, ...ways.map((x) => ({ x: x.x + (mid.x - x.x) * 0.3, z: x.z + (mid.z - x.z) * 0.3 }))];
  for (let k = 0; k < 8; k++) from.push({ x: mid.x + Math.sin((k * Math.PI) / 4) * 3, z: mid.z + Math.cos((k * Math.PI) / 4) * 3 });
  return from.some((a) => bodyFits(w, a, 0.4) && walksTo(w, a, p));
}

/** The angle at `o` between the ways to `a` and to `b`, -pi to pi. */
function turnBetween(o: XZ, a: XZ, b: XZ): number {
  const t = yawOf(b.x - o.x, b.z - o.z) - yawOf(a.x - o.x, a.z - o.z);
  return Math.atan2(Math.sin(t), Math.cos(t));
}

// --- the hill ---------------------------------------------------------------------------------------------------------------------------------

let hill: HisSpot | null | undefined;
/** By the white stone on Meadow Hill, where the book lies: beside it, and the fire before him. */
export function hillSpot(w: CollisionWorld): HisSpot | null {
  if (hill !== undefined) return hill;
  const [stone, wants] = [placeSpot(HIS_HILL.poi, HIS_HILL.stone), placeSpot(HIS_HILL.poi, HIS_HILL.stands)];
  if (!stone || !wants) return (hill = null);
  let best: (HisSpot & { off: number }) | null = null;
  for (let d = 0; d <= 2.4; d += 0.2) {
    for (let i = 0; i < (d ? 24 : 1); i++) {
      const a = (i / 24) * Math.PI * 2;
      const p = { x: wants.x + Math.sin(a) * d, z: wants.z + Math.cos(a) * d };
      if (far(p, stone) > 2.9 || !bodyFits(w, p, 0.5) || !dry(w, p) || (best && best.off <= d)) continue;
      best = { ...p, yaw: yawOf(stone.x - p.x, stone.z - p.z), off: d };
    }
  }
  return (hill = best && { x: best.x, z: best.z, yaw: best.yaw });
}

/** Where the book lies, for whoever looks at it or points to it. */
export const hillBook = (): XZ | null => placeSpot(HIS_HILL.poi, HIS_HILL.stone) ?? null;

// --- the corners ------------------------------------------------------------------------------------------------------------------------------

const angles = new Map<string, Corner | null>();

/**
 * In a land the one angle with a line too many in it: where a house's wing stands out from its side wall, in a town, as near as can be to one of the land's signs, and with room
 * enough to step in and for somebody to stand behind whoever has. Null where there is none.
 */
export function cornerIn(w: CollisionWorld, land: string): Corner | null {
  let c = angles.get(land);
  if (c === undefined) angles.set(land, (c = cornerOf(w, land)));
  return c;
}

function cornerOf(w: CollisionWorld, land: string): Corner | null {
  const region = REGIONS.find((r) => r.id === land);
  if (!region) return null;
  const plan = regionPlan(region);
  const signs = worldLayout().signs.filter((s) => s.region === land);
  const off = [...worldLayout().signs, ...worldLayout().gates];
  let best: { c: Corner; score: number } | null = null;
  for (const p of [...plan.props.values()].flat()) {
    if (p.kind !== 'house' || p.shutIn) continue;
    const wing = houseAddons(p).wing;
    if (!wing) continue;
    const [half] = houseHalf(p);
    const in_ = houseFrame(p);
    const z = wing.z0 + wing.wwd;
    const at = in_(wing.side * half, z);
    const yaw = p.yaw + (wing.side * Math.PI) / 4;
    const out = (m: number): XZ => ({ x: at.x + Math.sin(yaw) * m, z: at.z + Math.cos(yaw) * m });
    if (p.d - z < 1.1) continue; // (the wall goes on past it for a pace at least: else it is hardly an angle)
    if ([0.75, 1.2, 2, 3, 4].some((m) => !bodyFits(w, out(m), m < 1 ? 0.42 : 0.5)) || ![2.6, 3.6].some((m) => holds(w, out(m)))) continue;
    if (!walksTo(w, out(5), out(0.8)) || !dry(w, out(1))) continue;
    if (off.some((s) => far(s, at) < 11) || plan.shutIns.some((s) => far(s.step, at) < 7) || plan.pois.some((s) => far(s, at) < s.r + 4)) continue;
    if (plan.people.some((s) => far(s, at) < 9) || plan.traders.some((s) => far(s, at) < 9)) continue;
    const way = nearestRoad(plan.roads, at.x, at.z);
    const road = way ? far(way, at) : 99;
    const score = Math.min(...signs.map((s) => far(s, at))) + road * 1.5;
    if (!best || score < best.score) best = { c: { ...at, yaw, region: land, y: w.ground(out(0.8).x, out(0.8).z) }, score };
  }
  return best?.c ?? null;
}

/** Forgets what has been measured (the world editor, a test that moves something). */
export function forgetHisPlaces(): void {
  known.clear();
  hill = undefined;
  angles.clear();
  fogs = null;
}

/** The land a point lies in. */
export const landAt = (p: XZ): string | undefined => realmAt(p.x, p.z)?.id;

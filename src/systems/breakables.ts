/**
 * What breaks, and that it stays broken (docs/IMPACT.md §5; the things: world/breakables.ts, what each takes: data/breakables.ts). A blow
 * short of breaking a thing starts its boards, and is remembered with the way it came; one that breaks it takes its solids out of the
 * world, brings down what stood on it, and leaves what was in it for whoever is near (breakLoot.ts). The picture and the sound hear of
 * both (`Cracked`, `Broke`). What strikes a thing is breakBlows.ts's. Broken things are kept in the save until a new journey: a rest, a
 * death or a journey back does not mend them. Pure: no Three.js.
 */

import { clamp, type V3 } from '../core/geom';
import { BREAKS } from '../data/breakables';
import { breakablesIn, breakDef, type Breakable } from '../world/breakables';
import { chunkContent, type ChunkContent } from '../world/chunks';
import { colliderBounds, sameCollider, toBoxFrame, type Collider, type OrientedBoxCollider } from '../world/colliders';
import { propColliders, worldColliders } from '../world/props';
import { chunkOf } from '../world/worldMap';
import { leaveInside } from './breakLoot';
import type { Game } from './components';

/** A thing's hurts short of breaking it: how much of what it takes it has had, and where the last blow came from. */
export interface Started {
  hurt: number; // in light blows (data/breakables.ts `takes`)
  yaw: number; // the way the blow went, radians
  y: number; // how high it landed, metres over the thing's foot
}

/** What has been broken and started in this journey, by the things' keys. */
export interface BreakState {
  broken: Set<string>;
  started: Map<string, Started>;
}

export const newBreaks = (): BreakState => ({ broken: new Set(), started: new Map() });

export const isBroken = (g: Pick<Game, 'overworld'>, key: string): boolean => !!g.overworld?.breaks.broken.has(key);

/** A blow that reaches a thing. */
export interface Strike {
  hurt: number; // in light blows
  at: V3; // where it lands
  dir: V3; // which way it goes (a unit vector)
  push: number; // newton-seconds behind it
}

/** The nearest point of a thing to `p`. */
export function nearestOn(b: Breakable, p: V3): V3 {
  const q = toBoxFrame({ x: b.x, z: b.z, yaw: b.yaw } as OrientedBoxCollider, p.x, p.z);
  let [x, z] = [clamp(q.x, -b.hx, b.hx), clamp(q.z, -b.hz, b.hz)];
  if (b.round) {
    const d = Math.hypot(q.x, q.z);
    const k = d > b.hx ? b.hx / d : 1;
    [x, z] = [q.x * k, q.z * k];
  }
  const [s, c] = [Math.sin(b.yaw), Math.cos(b.yaw)];
  return { x: b.x + x * c + z * s, y: clamp(p.y, b.y, b.y + b.h), z: b.z - x * s + z * c };
}

/** Metres from `p` to a thing's edge on the level. */
export function gapTo(b: Breakable, p: { x: number; z: number }): number {
  const n = nearestOn(b, { x: p.x, y: b.y, z: p.z });
  return Math.hypot(n.x - p.x, n.z - p.z);
}

/** The world's own solids of a thing: the very objects the bodies are pushed out of. */
export function solidsOf(b: Breakable): Collider[] {
  if (!b.prop) return [];
  const mine = [...propColliders(b.prop), ...worldColliders(b.prop)];
  const out = new Set<Collider>();
  for (const m of mine) {
    const r = colliderBounds(m);
    for (let cx = chunkOf(r.x0); cx <= chunkOf(r.x1); cx++) for (let cz = chunkOf(r.z0); cz <= chunkOf(r.z1); cz++) {
      for (const c of chunkContent(cx, cz).colliders) if (sameCollider(c, m)) out.add(c);
    }
  }
  return [...out];
}

/** Strikes a thing. True if that broke it. */
export function strikeThing(g: Game, b: Breakable, s: Strike): boolean {
  const ow = g.overworld;
  if (!ow || ow.breaks.broken.has(b.key)) return false;
  const def = breakDef(b);
  const had = ow.breaks.started.get(b.key)?.hurt ?? 0;
  const hurt = had + s.hurt;
  const force = clamp(s.push / BREAKS.most, 0, 1);
  if (hurt < def.takes - 1e-6) {
    ow.breaks.started.set(b.key, { hurt, yaw: Math.atan2(s.dir.x, s.dir.z), y: clamp(s.at.y - b.y, 0, b.h) });
    g.events.emit('Cracked', { prop: b.key, form: b.form, matter: def.stuff, at: { ...s.at }, dir: { ...s.dir }, force });
    return false;
  }
  breakThing(g, b, s, force);
  return true;
}

/** What is left standing of the broken, by the games they are of. */
const LEFT = new WeakMap<Game, Map<string, Collider>>();

/** Takes a broken thing's solids out of the world, but for what was never of it (the stones a cross stood in). */
function takeOut(g: Game, b: Breakable): void {
  for (const c of solidsOf(b)) g.world.off.add(c);
  const { leaves } = breakDef(b);
  if (!leaves) return;
  let left = LEFT.get(g);
  if (!left) LEFT.set(g, (left = new Map()));
  let mound = left.get(b.key);
  if (!mound) left.set(b.key, (mound = { kind: 'cylinder', x: b.x, z: b.z, radius: Math.min(b.hx, b.hz), y0: b.y, y1: b.y + b.h * leaves }));
  if (!g.world.colliders.includes(mound)) g.world.colliders.push(mound);
}

function breakThing(g: Game, b: Breakable, s: Pick<Strike, 'at' | 'dir'>, force: number): void {
  const { broken, started } = g.overworld!.breaks;
  broken.add(b.key);
  started.delete(b.key);
  takeOut(g, b);
  const loot = leaveInside(g, b);
  g.events.emit('Broke', { prop: b.key, form: b.form, matter: breakDef(b).stuff, at: { ...s.at }, dir: { ...s.dir }, force, loot });
  // What stood on it comes down with it, and breaks as it lands.
  for (const up of breakablesIn(chunkOf(b.x), chunkOf(b.z))) {
    if (up.on?.includes(b) && !broken.has(up.key)) breakThing(g, up, { at: { x: up.x, y: up.y, z: up.z }, dir: { x: 0, y: -1, z: 0 } }, 0);
  }
}

/** The lots of the world already gone over for this game's broken things: a chunk made anew (chunks.ts forgets the far ones) holds new solids. */
const SWEPT = new WeakMap<Game, WeakSet<ChunkContent>>();

/** Takes the solids of what is broken out of the chunks about (x, z), as they come. */
export function clearBroken(g: Game, x: number, z: number): void {
  const broken = g.overworld?.breaks.broken;
  if (!broken?.size) return;
  let swept = SWEPT.get(g);
  if (!swept) SWEPT.set(g, (swept = new WeakSet()));
  const [cx, cz] = [chunkOf(x), chunkOf(z)];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const content = chunkContent(cx + i, cz + j);
    if (swept.has(content)) continue;
    swept.add(content);
    for (const b of breakablesIn(cx + i, cz + j)) if (broken.has(b.key)) takeOut(g, b);
  }
}

/** What a save holds of it. */
export interface KeptBreaks {
  broken: string[];
  started: [key: string, hurt: number, yaw: number, y: number][];
}

const cents = (v: number): number => Math.round(v * 100) / 100;

export const breaksKept = (s: BreakState): KeptBreaks => ({
  broken: [...s.broken],
  started: [...s.started].map(([key, c]) => [key, cents(c.hurt), cents(c.yaw), cents(c.y)]),
});

/** What a save said of it, mended: what is not as it should be is left out. An older save says nothing, and all stands whole. */
export function parseBreaks(x: unknown): KeptBreaks {
  const m = (typeof x === 'object' && x !== null ? x : {}) as { broken?: unknown; started?: unknown };
  const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  return {
    broken: Array.isArray(m.broken) ? m.broken.filter((k): k is string => typeof k === 'string') : [],
    started: Array.isArray(m.started) ? m.started.filter((e): e is [string, number, number, number] => Array.isArray(e) && typeof e[0] === 'string' && num(e[1]) && e[1] > 0 && num(e[2]) && num(e[3])) : [],
  };
}

/** Puts what a save kept in force, the solids about (x, z) with it. */
export function restoreBreaks(g: Game, kept: unknown, x: number, z: number): void {
  const { broken, started } = parseBreaks(kept);
  g.overworld!.breaks = { broken: new Set(broken), started: new Map(started.map(([key, hurt, yaw, y]) => [key, { hurt, yaw, y }])) };
  SWEPT.delete(g);
  clearBroken(g, x, z);
}

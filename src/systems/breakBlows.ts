/**
 * What reaches the things that can be broken (docs/IMPACT.md §5): his blows and shots, a foe's heavy blow, a charging body, his own roll
 * through what is light, a bolt, a burst, burning oil. A blow is swept over a thing exactly as it is over a body, but by itself and after the
 * bodies have been struck (`breakSystem` runs once every blow of the step has landed): a thing never takes a blow from a foe, slows no
 * blade and turns no aim. What a body runs through gives way before it moves (`bargeSystem`), so it is not stopped by it. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { BREAKS } from '../data/breakables';
import { foePush, PUSH, type WeaponPush } from '../data/impact';
import type { HitDef } from '../data/moves';
import { SALTS } from '../data/salts';
import { breakDef, breakablesNear, type Breakable } from '../world/breakables';
import { raycast, type Collider } from '../world/colliders';
import { inWindow, moveDef } from './actions';
import { clearBroken, gapTo, isBroken, nearestOn, solidsOf, strikeThing } from './breakables';
import { hitCentre } from './combat';
import { isAbsent, type Actor, type Game } from './components';
import { defOf } from './creatures';
import { hostId, pilotOf } from './seats';
import { stepAt } from './travel';

/** What a move has already struck, as `Actor.hits` is for bodies. */
interface Swing { move: string; frame: number; struck: Set<string> }

interface Struck { from: V3; to: V3 }
interface Burst { at: V3; radius: number; hurt: number; push: number; dir?: V3 }

interface Pending {
  swings: WeakMap<Actor, Swing>;
  shots: Struck[];
  bursts: Burst[];
}

const PENDING = new WeakMap<Game, Pending>();
const pendingOf = (g: Game): Pending => {
  let p = PENDING.get(g);
  if (!p) PENDING.set(g, (p = { swings: new WeakMap(), shots: [], bursts: [] }));
  return p;
};

const unit = (x: number, y: number, z: number): V3 => {
  const d = Math.hypot(x, y, z) || 1;
  return { x: x / d, y: y / d, z: z / d };
};

/** Hears what flies and bursts; it is laid to the things about in the step's own turn. Call once per game with an open world. */
export function registerBreaks(g: Game): void {
  const p = pendingOf(g);
  g.events.on('Shot', ({ shooter, from, to }) => {
    if (g.overworld && !g.ecs.c.phantom.has(shooter)) p.shots.push({ from: { ...from }, to: { ...to } });
  });
  const blast = ({ at, radius }: { at: V3; radius: number }): void => {
    if (g.overworld) p.bursts.push({ at: { ...at }, radius, hurt: BREAKS.blast, push: 40 });
  };
  g.events.on('BoltLanded', ({ bolt, at, vel, on, radius, conjured }) => {
    if (!g.overworld || conjured) return;
    const salt = bolt === undefined ? undefined : g.ecs.c.bolt.get(bolt)?.salt;
    const burst = salt && SALTS[salt].burst;
    if (burst) blast({ at, radius: burst.radius }); // (a salt that goes up all at once, on a body as on the ground: saltedFire.ts flareUp)
    else if (on !== 'body') p.bursts.push({ at: { ...at }, radius: radius + 0.15, hurt: BREAKS.bolt, push: 8, dir: unit(vel.x, vel.y, vel.z) });
  });
  g.events.on('Erupted', (e) => {
    if (!g.ecs.c.phantom.has(e.by)) blast(e); // (what is not there breaks nothing)
  });
  g.events.on('StrikeLanded', blast);
  g.events.on('TrapSprung', ({ kind, at }) => {
    if (kind === 'crusher') blast({ at, radius: 1 });
  });
}

/** Whether something solid, not the thing itself, stands between a swinger and it. */
function behindWall(g: Game, from: V3, b: Breakable, at: V3): boolean {
  const own = new Set<Collider>(solidsOf(b));
  const d = Math.hypot(at.x - from.x, at.z - from.z);
  if (d < 0.05) return false;
  return raycast(g.world, from, at, (c) => !own.has(c)) < 1 - 0.12 / d;
}

/** The shares of the way from his hand to the blow's own middle at which it is felt for: the whole blade cuts, not its point alone. */
const ALONG = [0.35, 0.6, 0.8, 1] as const;

/** Where a blow's sweep in this step (`s0` to `s1`) meets a thing, or null. What stands low is struck down at, and what stands tall is struck where the blade is. */
export function bladeMeets(b: Breakable, feet: V3, hit: Pick<HitDef, 'radius'>, s0: V3, s1: V3): V3 | null {
  if (b.y > feet.y + 2.4 || b.y + b.h < feet.y - 0.6) return null;
  for (const u of ALONG) for (const v of [1, 0.5, 0]) {
    const [x, z] = [s0.x + (s1.x - s0.x) * v, s0.z + (s1.z - s0.z) * v];
    const p = { x: feet.x + (x - feet.x) * u, y: s1.y, z: feet.z + (z - feet.z) * u };
    if (gapTo(b, p) <= hit.radius * (0.4 + 0.6 * u)) return nearestOn(b, p);
  }
  return null;
}

/** Whether a foe's blow is one that breaks things: a heavy one, of a body with the weight for it. `lesser`: it is one of the rank and file. */
export const breaksThings = (hit: Pick<HitDef, 'poise' | 'hitstop'>, body: { height: number }, lesser: boolean): boolean =>
  body.height >= BREAKS.tall && (hit.poise >= BREAKS.heavy[lesser ? 'lesser' : 'poise'] || hit.hitstop >= BREAKS.heavy.hitstop);

/** What a blow does to a thing: how much, and with what push; null for one that passes it by (a foe's light blow). */
function weightOf(g: Game, id: Entity, a: Actor, hit: HitDef): { hurt: number; push: number } | null {
  const hand = pilotOf(g, id);
  if (hand) {
    const heavy = a.move!.startsWith('heavy') ? 1 : 0;
    const weapon = (hand.weapon in PUSH ? hand.weapon : 'cane') as WeaponPush;
    return { hurt: BREAKS.hurt[weapon][heavy], push: PUSH[weapon][heavy] };
  }
  const b = g.ecs.c.body.get(id);
  if (!b || !breaksThings(hit, b, defOf(g, id)?.tier === 'lesser')) return null;
  return { hurt: BREAKS.foe, push: foePush(b.radius, true) };
}

function swings(g: Game, p: Pending): void {
  const { actor, transform, phantom } = g.ecs.c;
  for (const [id, a] of actor) {
    const hit = moveDef(a)?.hit;
    if (a.frozen) continue;
    if (!hit || isAbsent(g, id) || phantom.has(id) || !inWindow(hit.window, a.frame)) {
      p.swings.delete(a); // (that blow is over, or was broken off: the same one again is another)
      continue;
    }
    const w = weightOf(g, id, a, hit);
    if (!w) continue;
    const tr = transform.get(id)!;
    let s = p.swings.get(a);
    if (!s || s.move !== a.move || a.frame < s.frame) p.swings.set(a, (s = { move: a.move!, frame: a.frame, struck: new Set() }));
    s.frame = a.frame;
    const n = hit.window[1] - hit.window[0];
    const k = a.frame - hit.window[0];
    const [s0, s1] = [hitCentre(tr.pos, tr.yaw, hit, k / n), hitCentre(tr.pos, tr.yaw, hit, (k + 1) / n)];
    for (const b of breakablesNear(tr.pos.x, tr.pos.z, hit.reach + hit.radius)) {
      if (s.struck.has(b.key) || isBroken(g, b.key)) continue;
      const at = bladeMeets(b, tr.pos, hit, s0, s1);
      if (!at) continue;
      const from = { x: tr.pos.x, y: Math.min(tr.pos.y + 1.2, Math.max(tr.pos.y + 0.5, at.y)), z: tr.pos.z };
      if (behindWall(g, from, b, at)) continue;
      s.struck.add(b.key);
      const [ax, az] = [Math.sin(tr.yaw), Math.cos(tr.yaw)];
      const across = Math.hypot(s1.x - s0.x, s1.z - s0.z) || 1;
      const arc = Math.min(1, Math.abs(hit.arc[1] - hit.arc[0]) / 90); // (a sweep carries it along; a thrust and a blow from above drive it on)
      strikeThing(g, b, { ...w, at, dir: unit(ax + ((s1.x - s0.x) / across) * arc, b.h < 1 && !arc ? -0.6 : -0.15, az + ((s1.z - s0.z) / across) * arc) });
    }
  }
}

/** Metres from the segment `from` → `to` to a thing's edge, felt for along it, and where. */
function crossed(b: Breakable, from: V3, to: V3): V3 | null {
  const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  const len = Math.hypot(d.x, d.y, d.z) || 1;
  const along = Math.max(0, Math.min(len, ((b.x - from.x) * d.x + (b.z - from.z) * d.z) / Math.max(1e-6, Math.hypot(d.x, d.z)) * (len / Math.max(1e-6, Math.hypot(d.x, d.z)))));
  const reach = Math.hypot(b.hx, b.hz) + 0.1;
  for (let s = Math.max(0, along - reach); s <= Math.min(len + 0.12, along + reach); s += 0.04) {
    const q = { x: from.x + (d.x / len) * s, y: from.y + (d.y / len) * s, z: from.z + (d.z / len) * s };
    if (q.y > b.y - 0.03 && q.y < b.y + b.h + 0.03 && gapTo(b, q) <= 0.03) return q;
  }
  return null;
}

function shots(g: Game, p: Pending): void {
  for (const { from, to } of p.shots) {
    const [mx, mz] = [(from.x + to.x) / 2, (from.z + to.z) / 2];
    const len = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    for (const b of breakablesNear(mx, mz, len / 2 + 0.2)) {
      if (isBroken(g, b.key)) continue;
      const at = crossed(b, from, to);
      if (at) strikeThing(g, b, { hurt: BREAKS.hurt.revolver[0], at, dir: unit(to.x - from.x, to.y - from.y, to.z - from.z), push: PUSH.revolver[0] });
    }
  }
  p.shots.length = 0;
}

function bursts(g: Game, p: Pending): void {
  for (const { at, radius, hurt, push, dir } of p.bursts) {
    for (const b of breakablesNear(at.x, at.z, radius)) {
      if (isBroken(g, b.key) || gapTo(b, at) > radius || at.y > b.y + b.h + 0.6 + radius * 0.3 || at.y < b.y - 1) continue;
      const on = nearestOn(b, at);
      strikeThing(g, b, { hurt, push, at: on, dir: dir ?? unit(b.x - at.x, 0.35, b.z - at.z) });
    }
  }
  p.bursts.length = 0;
}

function fires(g: Game): void {
  for (const [id, h] of g.ecs.c.hazard) {
    if (!h.fire || h.next !== h.tick || h.enemyScale === 0) continue; // (the step its flames bite: hazards.ts; a phantom's burn nothing)
    const at = g.ecs.c.transform.get(id)!.pos;
    for (const b of breakablesNear(at.x, at.z, h.radius)) {
      if (isBroken(g, b.key) || breakDef(b).stuff !== 'wood' || gapTo(b, at) > h.radius || Math.abs(b.y - at.y) > 1.2) continue;
      strikeThing(g, b, { hurt: BREAKS.fire, push: 0, at: { ...nearestOn(b, at), y: b.y + 0.1 }, dir: unit(b.x - at.x, -0.5, b.z - at.z) });
    }
  }
}

/** One step, after every blow, bolt and burst of it: what they do to the things about. */
export function breakSystem(g: Game): void {
  if (!g.overworld) return;
  const me = g.ecs.c.transform.get(hostId(g))?.pos;
  if (me) clearBroken(g, me.x, me.z);
  const p = pendingOf(g);
  swings(g, p);
  if (p.shots.length) shots(g, p);
  if (p.bursts.length) bursts(g, p);
  if (g.ecs.c.hazard.size) fires(g);
}

/** One step, before the bodies move: what a rolling man or a charging foe goes through gives way. */
export function bargeSystem(g: Game): void {
  if (!g.overworld) return;
  const { actor, transform, body, phantom } = g.ecs.c;
  for (const [id, a] of actor) {
    const mo = moveDef(a)?.motion;
    if (!mo || a.frozen || mo.dir === 'back' || phantom.has(id) || isAbsent(g, id)) continue;
    const step = stepAt(mo, a.frame);
    if (step <= 0) continue;
    const [tr, b] = [transform.get(id)!, body.get(id)];
    if (!b || b.fixed) continue;
    const mine = !!pilotOf(g, id);
    const rolls = mine && a.move === 'roll';
    if (!rolls && (mine || step * 60 < BREAKS.charge || b.radius < BREAKS.broad)) continue;
    const dir = mo.dir === 'input' ? { x: a.dir.x, y: 0, z: a.dir.z } : { x: Math.sin(tr.yaw), y: 0, z: Math.cos(tr.yaw) };
    const reach = b.radius + step + (rolls ? BREAKS.roll : 0.05);
    for (const t of breakablesNear(tr.pos.x, tr.pos.z, reach)) {
      if (isBroken(g, t.key) || (rolls && !breakDef(t).light)) continue;
      if (t.y > tr.pos.y + b.height || t.y + t.h < tr.pos.y - 0.4 || gapTo(t, tr.pos) > reach) continue;
      const at = nearestOn(t, { ...tr.pos, y: tr.pos.y + Math.min(b.height * 0.4, 0.8) });
      if ((at.x - tr.pos.x) * dir.x + (at.z - tr.pos.z) * dir.z < -0.05) continue; // (it is behind them)
      strikeThing(g, t, { hurt: breakDef(t).takes, at, dir: unit(dir.x, rolls ? -0.1 : 0.1, dir.z), push: rolls ? 24 : foePush(b.radius, true) });
    }
  }
}

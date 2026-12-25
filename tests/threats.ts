/**
 * What is about to harm the investigator where they stand, and how many frames off it is (docs/REBALANCE.md; the three players of
 * personas.ts read it as a person reads a fight). A blow counts while it could still reach: a swing within its reach and its lunge, a beam
 * as it comes round to them, a bolt as it closes, marked ground they stand on, a ring as its front arrives. Pure reading of the game.
 */

import type { Entity } from '../src/core/ecs';
import { distXZ } from '../src/core/geom';
import type { MoveDef } from '../src/data/moves';
import { SIM } from '../src/data/tuning';
import { moveDef } from '../src/systems/actions';
import type { Game } from '../src/systems/components';

export interface Threat {
  key: string; // the same from its first sight to its landing
  in: number; // frames until it lands
  since: number; // frames since it could first be seen
  flies?: boolean; // a bolt, or one about to be loosed: a step to the side may be enough
  runs?: boolean; // a broad, slow wave: it is rolled into, for one who rolls along it is in it longer than a roll lasts
  from?: -1 | 1; // a swing that goes across: the side it comes from, as one who faces its maker sees it (1: their right)
  drawn?: number; // frames its wind-up is drawn out by (systems/heldBlows.ts)
}

const DEG = 180 / Math.PI;
const BODY = 0.35; // the investigator's own half width
const SAME = 6; // frames two sightings of one blow may differ by
const FORESEEN = 45; // frames before a blow ends at which the one it runs into is looked for
const LONG = 16; // frames a wave takes to pass over a body, past which it is rolled into: a quicker one is over before the roll is, and to roll into it is to be at its horror's feet as the next one leaves
const NEAR = 1.2; // metres past a blow's own reach within which a person still minds it
const MUZZLE = 0.3; // metres before a body a volley leaves that names no place on it (systems/projectiles.ts)
const wrap = (deg: number): number => ((((deg + 180) % 360) + 360) % 360) - 180;

/** The frame of a sweep at which its beam (or the first of its arms) touches a body `wide` degrees to either side of `bearing`, degrees off its horror's facing. */
function beamAt(s: Pick<NonNullable<MoveDef['sweep']>, 'arc' | 'window' | 'arms'>, bearing: number, wide: number): number {
  const arms = s.arms ?? 1;
  const [from, to] = s.arc;
  const turn = to - from;
  let first = Infinity;
  for (let i = 0; i < arms; i++) {
    const start = from + (360 / arms) * i;
    if (Math.abs(wrap(bearing - start)) <= wide) return s.window[0]; // it begins on them
    const off = (turn >= 0 ? (((bearing - start) % 360) + 360) % 360 : (((start - bearing) % 360) + 360) % 360) - wide;
    if (off <= Math.abs(turn)) first = Math.min(first, off / Math.abs(turn));
  }
  return s.window[0] + first * (s.window[1] - s.window[0]);
}

/** Whether a swing goes round slowly enough that it reaches one side long after the other. */
const passes = (h: NonNullable<MoveDef['hit']>): boolean => Math.abs(h.arc[1] - h.arc[0]) >= 120 && h.window[1] - h.window[0] >= 14;

/** The side a blow that goes across comes from, to one who faces its maker (its maker's right is their left). */
function sideOf(m: MoveDef): Threat['from'] {
  const arc = m.hit?.arc ?? m.sweep?.arc;
  return !arc || arc[0] === arc[1] ? undefined : arc[0] > arc[1] ? -1 : 1;
}

/** Whether a horror is throwing bolts every way: a place to be further from. */
export const showers = (g: Game, foe: Entity): boolean => {
  const a = g.ecs.c.actor.get(foe);
  const b = a && moveDef(a)?.barrage;
  return !!b && a.frame > 14 && a.frame < b.window[1];
};

/**
 * The frame a volley thrown at the investigator, `off` metres from its thrower's middle, reaches them, by the bolt of its fan that passes nearest;
 * Infinity where they all pass wide. It flies from the part that looses it: a flute held out before a body is at the face of whoever stands close.
 */
function boltAt(v: NonNullable<MoveDef['volley']>, radius: number, off: number): number {
  if (v.lob) return Infinity; // it comes down where they stood: they see it fall
  const out = v.at || v.reach ? (v.at?.[2] ?? 0) + (v.reach?.[2] ?? 0) : radius + MUZZLE;
  const flight = Math.hypot(off - out, (v.at?.[0] ?? 0) + (v.reach?.[0] ?? 0));
  const nearest = v.count % 2 ? 0 : v.spread / Math.max(1, v.count - 1) / 2;
  if (Math.sin(nearest / DEG) * flight > v.radius + BODY) return Infinity;
  return v.frame + Math.max(0, (flight - v.radius - BODY) / v.speed) * SIM.hz;
}

/** What has been seen coming in each game, by whose it is and the frame it is loosed (a volley, a wave) or begins (a swing): what is thought of one before it is there holds for it once it is. */
const known = new WeakMap<Game, { what: string; at: number }[]>();
const seenBolts = new WeakMap<Game, Map<Entity, string>>();

function begunKey(g: Game, what: string, at: number): string {
  const all = known.get(g) ?? [];
  known.set(g, all);
  let v = all.find((x) => x.what === what && Math.abs(x.at - at) <= SAME);
  if (!v) all.push((v = { what, at }));
  return `${v.what}@${v.at}`;
}
const volleyKey = (g: Game, owner: Entity, at: number): string => begunKey(g, `volley:${owner}`, at);

/** Whether a wave `width` metres thick, `perFrame` metres on each frame, is so long in passing that it must be rolled into. */
const broad = (width: number, perFrame: number): boolean => (width + BODY * 2) / perFrame > LONG;

/** The blows of the bodies that fight the investigator, each while it winds up. */
function blows(g: Game, out: Threat[]): void {
  const c = g.ecs.c;
  const me = c.transform.get(g.player.id)!.pos;
  for (const [e, who] of c.combatant) {
    if (who.faction !== 'enemy' || c.phantom.has(e) || (c.health.get(e)?.hp ?? 0) <= 0) continue;
    const a = c.actor.get(e);
    const d = a && moveDef(a);
    const tr = c.transform.get(e);
    if (!a?.move || !d || !tr) continue;
    const off = distXZ(me, tr.pos);
    const gap = off - (c.body.get(e)?.radius ?? 0.5);
    const lunge = d.motion && a.frame < d.motion.window[1] ? d.motion.distance : 0;
    const bearing = wrap((Math.atan2(me.x - tr.pos.x, me.z - tr.pos.z) - tr.yaw) * -DEG);
    const wide = (radius: number): number => Math.asin(Math.min(1, (radius + BODY) / Math.max(off, 0.1))) * DEG;
    const swung = (m: MoveDef): number => {
      const hit = m.hit && gap < m.hit.reach + m.hit.radius + lunge + NEAR ? (passes(m.hit) ? beamAt(m.hit, bearing, wide(m.hit.radius)) : m.hit.window[0]) : Infinity;
      return m.sweep && gap < m.sweep.length ? Math.min(hit, beamAt(m.sweep, bearing, wide(m.sweep.width))) : hit;
    };
    let lands = swung(d);
    if (d.shot && a.frame <= d.shot.frame) lands = Math.min(lands, d.shot.frame);
    const h = a.held;
    const drawn = h ? h.ticks - (h.until - h.from) : 0;
    const waited = !h || a.frame < h.from ? 0 : h.at < h.ticks ? h.from + h.at - a.frame : drawn; // steps gone that its frames do not tell
    if (lands >= a.frame && lands < Infinity) out.push({ key: begunKey(g, `${e}:${a.move}`, g.frame - a.frame - waited), in: lands - a.frame + drawn - waited, since: a.frame + waited, drawn, from: sideOf(d) });
    const next = d.then ? a.moves[d.then] : undefined; // (a blow that runs into another: whoever has seen the pair knows the second is coming, before it has begun)
    const left = d.frames - a.frame + drawn - waited;
    const follows = next && left <= FORESEEN ? swung(next) : Infinity;
    if (follows < Infinity) out.push({ key: begunKey(g, `${e}:${d.then}`, g.frame + left), in: left + follows, since: FORESEEN - left, from: sideOf(next!) });
    if (d.wave && a.frame <= d.wave.frame && gap < d.wave.reach) out.push({ key: volleyKey(g, e, g.frame + d.wave.frame - a.frame), in: d.wave.frame - a.frame + (Math.max(0, gap - BODY) / d.wave.speed) * SIM.hz, since: a.frame, runs: broad(d.wave.width, d.wave.speed / SIM.hz) });
    const bolt = d.volley && a.frame <= d.volley.frame ? boltAt(d.volley, off - gap, off) : Infinity;
    if (bolt < Infinity) out.push({ key: volleyKey(g, e, g.frame + d.volley!.frame - a.frame), in: bolt - a.frame, since: a.frame, flies: true });
  }
}

/** What flies, what has been laid on the ground, and what runs along it. */
function loosed(g: Game, out: Threat[]): void {
  const c = g.ecs.c;
  const me = c.transform.get(g.player.id)!.pos;
  const loose = seenBolts.get(g) ?? new Map<Entity, string>();
  seenBolts.set(g, loose);
  for (const [e, b] of c.bolt) {
    if (b.faction !== 'enemy') continue;
    if (!loose.has(e)) loose.set(e, volleyKey(g, b.owner, g.frame));
    const at = c.transform.get(e)!.pos;
    const speed2 = b.vel.x ** 2 + b.vel.z ** 2;
    if (!speed2) continue;
    const t = ((me.x - at.x) * b.vel.x + (me.z - at.z) * b.vel.z) / speed2;
    if (t >= 0 && t < 1 && Math.hypot(at.x + b.vel.x * t - me.x, at.z + b.vel.z * t - me.z) < b.radius + 0.65) out.push({ key: loose.get(e)!, in: Math.max(0, t * SIM.hz - ((b.radius + BODY) / Math.sqrt(speed2)) * SIM.hz), since: 30, flies: true });
  }
  for (const [e, m] of c.mark) if (m.faction === 'enemy' && distXZ(me, c.transform.get(e)!.pos) < m.radius + 0.4) out.push({ key: `mark:${e}`, in: m.delay, since: m.total - m.delay });
  for (const [e, w] of c.wave) {
    if (!loose.has(e)) loose.set(e, volleyKey(g, w.owner, g.frame));
    if (w.faction !== 'enemy' || w.struck.includes(g.player.id)) continue;
    const at = c.transform.get(e)!.pos;
    const [rx, rz] = [me.x - at.x, me.z - at.z];
    const along = w.lane ? rx * w.lane.dx + rz * w.lane.dz : Math.hypot(rx, rz);
    if (w.lane && Math.abs(rx * w.lane.dz - rz * w.lane.dx) > w.lane.half + 0.4) continue;
    if (along > w.r && along < w.reach) out.push({ key: loose.get(e)!, in: (along - 0.4 - w.r) / w.speed, since: 30, runs: broad(w.width, w.speed) });
  }
}

/** Everything about to land on the investigator, the soonest first. */
export function threats(g: Game): Threat[] {
  const out: Threat[] = [];
  blows(g, out);
  loosed(g, out);
  return out.sort((a, b) => a.in - b.in);
}

/** Frames before `foe` can land anything it has not begun yet: what is left of its move, the wait after it (which runs only between moves), and the least it winds up for. */
export function quietFor(g: Game, foe: Entity, leastWindup = 28, leastLink = 18): number {
  const c = g.ecs.c;
  const a = c.actor.get(foe);
  const d = a && moveDef(a);
  const wait = c.brain.get(foe)?.cooldown ?? 0;
  if (!a?.move || !d) return wait + leastWindup;
  return d.frames - a.frame + (d.then ? leastLink : wait + leastWindup);
}

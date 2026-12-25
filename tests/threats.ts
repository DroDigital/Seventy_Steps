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
}

const DEG = 180 / Math.PI;
const NEAR = 1.2; // metres past a blow's own reach within which a person still minds it
const wrap = (deg: number): number => ((((deg + 180) % 360) + 360) % 360) - 180;

/** The frame of a sweep at which its beam (or the first of its arms) comes round to `bearing`, degrees off its horror's facing. */
function beamAt(s: NonNullable<MoveDef['sweep']>, bearing: number): number {
  const arms = s.arms ?? 1;
  const [from, to] = s.arc;
  let first = Infinity;
  for (let i = 0; i < arms; i++) {
    const start = from + (360 / arms) * i;
    const turn = to - from;
    const off = turn >= 0 ? (((bearing - start) % 360) + 360) % 360 : -((((start - bearing) % 360) + 360) % 360);
    const share = turn === 0 ? 0 : off / turn;
    if (share <= 1) first = Math.min(first, share);
  }
  return first === Infinity ? Infinity : s.window[0] + first * (s.window[1] - s.window[0]);
}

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
    const gap = distXZ(me, tr.pos) - (c.body.get(e)?.radius ?? 0.5);
    const lunge = d.motion && a.frame < d.motion.window[1] ? d.motion.distance : 0;
    let lands = Infinity;
    if (d.hit && gap < d.hit.reach + d.hit.radius + lunge + NEAR) lands = d.hit.window[0];
    if (d.sweep && gap < d.sweep.length) lands = Math.min(lands, beamAt(d.sweep, wrap((Math.atan2(me.x - tr.pos.x, me.z - tr.pos.z) - tr.yaw) * -DEG)));
    if (lands >= a.frame && lands < Infinity) out.push({ key: `${e}:${a.move}:${g.frame - a.frame}`, in: lands - a.frame, since: a.frame });
  }
}

/** What flies, what has been laid on the ground, and what runs along it. */
function loosed(g: Game, out: Threat[]): void {
  const c = g.ecs.c;
  const me = c.transform.get(g.player.id)!.pos;
  for (const [e, b] of c.bolt) {
    if (b.faction !== 'enemy') continue;
    const at = c.transform.get(e)!.pos;
    const speed2 = b.vel.x ** 2 + b.vel.z ** 2;
    if (!speed2) continue;
    const t = ((me.x - at.x) * b.vel.x + (me.z - at.z) * b.vel.z) / speed2;
    if (t >= 0 && t < 1 && Math.hypot(at.x + b.vel.x * t - me.x, at.z + b.vel.z * t - me.z) < b.radius + 0.65) out.push({ key: `bolt:${e}`, in: Math.max(0, t * SIM.hz - 4), since: 30 });
  }
  for (const [e, m] of c.mark) if (m.faction === 'enemy' && distXZ(me, c.transform.get(e)!.pos) < m.radius + 0.4) out.push({ key: `mark:${e}`, in: m.delay, since: m.total - m.delay });
  for (const [e, w] of c.wave) {
    if (w.faction !== 'enemy' || w.struck.includes(g.player.id)) continue;
    const at = c.transform.get(e)!.pos;
    const [rx, rz] = [me.x - at.x, me.z - at.z];
    const along = w.lane ? rx * w.lane.dx + rz * w.lane.dz : Math.hypot(rx, rz);
    if (w.lane && Math.abs(rx * w.lane.dz - rz * w.lane.dx) > w.lane.half + 0.4) continue;
    if (along > w.r && along < w.reach) out.push({ key: `wave:${e}`, in: (along - 0.4 - w.r) / w.speed, since: 30 });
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

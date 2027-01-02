/**
 * The blows heard (2026-12-28; docs/IMPACT.md §6): each `Hit` read for what struck, what it met, how hard and where on the body, laid by
 * audio/blows.ts; several struck in one swing thinned to what the ear can tell apart; a guard, a parry and a broken guard by the arm that
 * held; and a swing that found nothing but a wall. The blows that land on the investigator are struckAudio.ts's. Until the recordings are
 * there it says so (`hit` is false) and the older cue plays. Read-only on the simulation.
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import { ARM_VOICE, BLOW_MIX, MATTER_VOICE, WALL_MIX, type Striker } from '../../data/blowSounds';
import { flightOf } from '../../data/gunSounds';
import { matterOf } from '../../data/impact';
import { moveDef } from '../../systems/actions';
import type { Game, GameEvents, HitOutcome } from '../../systems/components';
import { asSeat, isPilot, pilotOf } from '../../systems/seats';
import { raycast } from '../../world/colliders';
import { createBlowReader } from '../models/modelBlows';
import { blowLayers, crowded, guardLayers, nextTurn, partAt, STRUCK, turned, type Blow, type Part } from './blows';
import { landedBlow, type Landed } from './impact';
import type { ImpactEar } from './impactEar';
import { surfaceAtPoint } from './struckSurface';

export interface BlowAudio {
  /** A blow has landed: true when it is heard here, false when the older cue is to be. */
  hit(e: GameEvents['Hit']): boolean;
  update(): void;
}

const GUARDED: readonly HitOutcome[] = ['blocked', 'parried', 'guardBreak'];

/** What struck: the arm in the hand that struck, the revolver if it was fired, or something else. */
export function strikerOf(g: Game, attacker: Entity): Striker {
  const p = pilotOf(g, attacker);
  const a = g.ecs.c.actor.get(attacker);
  if (!p || !a) return 'other';
  const def = moveDef(a);
  if (def?.shot) return 'revolver';
  return def?.hit ? (p.weapon as Striker) : 'other';
}

export function createBlowAudio(g: Game, ear: ImpactEar): BlowAudio {
  const reader = createBlowReader(g);
  const c = g.ecs.c;
  let swing: { by: Entity; frame: number; n: number } | null = null; // the last swing that landed, and how many it has struck
  let whiff: { frame: number; at: V3; yaw: number; reach: number } | null = null; // his swing, its window open and nothing met yet
  let turns: number[] = []; // the last two ways a blow fell
  let answered = -1e9; // the last frame something of his was met: a body, a guard, a thing that broke

  const matterFor = (id: Entity): Blow['matter'] => matterOf(c.fight.get(id)?.id ?? c.dread.get(id)?.id ?? '');
  const centre = (id: Entity): V3 | null => {
    const p = c.transform.get(id)?.pos;
    return p ? { x: p.x, y: p.y + (c.body.get(id)?.aimHeight ?? 1), z: p.z } : null;
  };
  /** The part a blow found, and where it is heard: its own path's middle, no further out than the body's side. */
  const found = (e: GameEvents['Hit']): { part: Part; at: V3 | null } => {
    const mid = centre(e.target);
    const points = reader.read(e.attacker, e.target, e.outcome, e.damage, e.limb)?.points;
    const tr = c.transform.get(e.target);
    const body = c.body.get(e.target);
    if (!mid || !points || !tr || !body) return { part: 'trunk', at: mid };
    let y = 0;
    for (let i = 1; i < points.length; i += 3) y += points[i]!;
    y /= points.length / 3;
    return { part: partAt(y - tr.pos.y, body.height), at: { ...mid, y } };
  };
  /** How many of this swing's were struck before this one. */
  const nth = (by: Entity): number => {
    if (swing && swing.by === by && g.frame - swing.frame <= BLOW_MIX.swing * 60) return ++swing.n;
    swing = { by, frame: g.frame, n: 0 };
    return 0;
  };
  const landedBy = (e: GameEvents['Hit']): Landed => {
    const mine = isPilot(g, e.attacker) ? asSeat(g, e.attacker, () => landedBlow(g, e)) : null;
    if (mine) return mine;
    const size = c.body.get(e.target)?.radius ?? 0.5;
    return { outcome: e.outcome, damage: e.damage, heavy: false, chop: false, size, great: c.fight.has(e.target) };
  };
  g.events.on('Cracked', () => void (answered = g.frame));
  g.events.on('Broke', () => void (answered = g.frame));
  g.events.on('Swung', ({ entity, at, yaw }) => {
    if (entity !== g.player.id) return;
    const a = c.actor.get(entity);
    const hit = a && moveDef(a)?.hit;
    if (hit) whiff = { frame: g.frame, at: { ...at }, yaw, reach: hit.reach + hit.radius * 0.7 };
  });

  /** His swing met no body: if a wall stood in its way, it is heard on that. */
  function wall(): void {
    if (!whiff || g.frame - whiff.frame < WALL_MIX.after) return;
    const w = whiff;
    whiff = null;
    if (g.frame - answered < WALL_MIX.quiet + WALL_MIX.after) return;
    const from = { x: w.at.x, y: w.at.y + WALL_MIX.height, z: w.at.z };
    const to = { x: from.x + Math.sin(w.yaw) * w.reach, y: from.y, z: from.z + Math.cos(w.yaw) * w.reach };
    const share = raycast(g.world, from, to);
    if (share >= 1) return;
    const at = { x: from.x + (to.x - from.x) * share, y: from.y, z: from.z + (to.z - from.z) * share };
    if (at.y - g.world.ground(at.x, at.z) < WALL_MIX.low) return; // (a bank of earth)
    const arm = ARM_VOICE[g.player.weapon as Striker];
    const timber = surfaceAtPoint(g, at) === 'wood';
    ear.lay([{ set: timber ? arm.timber : arm.wall, gain: WALL_MIX.gain, pitch: 1, delay: 0, carry: 'crack' }, { set: 'blowBody', gain: WALL_MIX.gain * arm.body * 0.5, pitch: timber ? 1.05 : 1.2, delay: 0.002, carry: 'body' }], at);
  }

  return {
    hit(e) {
      if (e.lingering || e.outcome === 'dodged') return false;
      if (isPilot(g, e.attacker)) answered = g.frame;
      const held = GUARDED.includes(e.outcome);
      const holder = pilotOf(g, e.target);
      if (holder) {
        if (!held || !ear.ready('guardWood')) return false; // (what lands on him is struckAudio.ts's)
        const size = c.body.get(e.attacker)?.radius ?? 0.5;
        const by = c.actor.get(e.attacker);
        const heavy = ((by && moveDef(by)?.hit?.guard) ?? 0) >= 30;
        ear.lay(guardLayers(e.outcome, ARM_VOICE[holder.weapon as Striker].guard, Math.min(1, 0.35 + 0.45 * size + (heavy ? 0.25 : 0)), size), centre(e.target));
        return true;
      }
      const striker = e.limb ? 'limb' : strikerOf(g, e.attacker);
      const { part, at } = found(e);
      if (!at || !ear.ready(ARM_VOICE[striker].strike)) return false;
      const from = c.transform.get(e.attacker)?.pos;
      const late = striker === 'revolver' && from ? flightOf(Math.hypot(at.x - from.x, at.z - from.z)) : 0;
      const matter = matterFor(e.target);
      const landed = landedBy(e);
      if (held) { // a foe that holds or turns his blow: the arm rings on what it is made of
        ear.lay([...guardLayers(e.outcome, ARM_VOICE[striker].guard, 0.6, landed.size), { set: MATTER_VOICE[matter].crushes, gain: 0.4, pitch: 0.95, delay: 0.004, carry: 'matter' }], at, { delay: late });
        return true;
      }
      if (!STRUCK.includes(e.outcome)) return false;
      const turn = nextTurn(turns, Math.random);
      turns = [turn, ...turns].slice(0, 2);
      const layers = turned(blowLayers({ ...landed, striker, matter, part, silver: e.silver }), matter, turn);
      const n = nth(e.attacker);
      const gain = e.attacker === g.player.id ? 1 : isPilot(g, e.attacker) ? BLOW_MIX.mate : BLOW_MIX.others;
      ear.lay(crowded(layers, n, MATTER_VOICE[matter].last), at, { gain, delay: late });
      return true;
    },
    update: wall,
  };
}

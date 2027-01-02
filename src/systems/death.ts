/**
 * Death and the Echo loop (spec §3B). The player drops their Echoes where they fell and respawns at
 * the last Elder Sign; enemies reset (in the open world, slain bosses are gone for good and killed
 * foes return: overworld.ts); touching the drop recovers it. Only one drop exists: dying again before
 * recovering it loses the old one. Kills pay the foe's bounty.
 */

import { broughtHome, isFetched, wakesAtHome } from './broughtHome';
import { candleFor } from './candles';
import { careRise } from './care';
import { signPlace } from './checkpoints';
import { echoesKept } from './keepsakes';
import { bountyOf } from './relics';
import type { Entity } from '../core/ecs';
import { distXZ, type V3 } from '../core/geom';
import type { Place } from '../data/arena';
import { PLAYER } from '../data/tuning';
import { resetAim, resetBoom } from './camera';
import type { Game, GameEvents } from './components';
import { createBuffer } from './inputBuffer';
import { setLock } from './lockOn';
import { spawnDrop } from './spawn';
import { dismissMount } from './mounts';
import { isCompanion } from './seats';

function echoes(g: Game, change: GameEvents['Echoes']['change'], amount: number, on?: 'foe'): void {
  g.events.emit('Echoes', { change, amount, total: g.player.echoes, ...(on && { on }) });
}

function dropEchoes(g: Game, at: V3): void {
  for (const id of g.ecs.query('drop')) {
    echoes(g, 'lost', g.ecs.c.drop.get(id)!.amount);
    g.ecs.despawn(id);
  }
  const kept = Math.floor(g.player.echoes * echoesKept(g)); // (a keepsake keeps a share in the purse: data/keepsakes.ts `kept`)
  const amount = g.player.echoes - kept;
  g.player.echoes = kept;
  if (amount <= 0) return;
  spawnDrop(g, amount, at);
  echoes(g, 'dropped', amount);
}

/** What a foe is worth is paid: for its fall, or (the Guide's) for standing aside. */
export function bounty(g: Game, entity: Entity): void {
  const worth = g.ecs.c.combatant.get(entity)?.bounty ?? 0;
  if (worth <= 0) return;
  const earned = bountyOf(g, worth);
  g.player.echoes += earned;
  echoes(g, 'earned', earned, 'foe');
}

/** Subscribes the Echo rules to deaths. Call once per game. */
export function registerDeath(g: Game): void {
  g.events.on('Died', ({ entity, killer, at }) => {
    if (entity === g.player.id) return broughtHome(g, at) ? undefined : dropEchoes(g, at); // (brought home with all that is on him: broughtHome.ts, 2027-01-02)
    if (killer === g.player.id) bounty(g, entity);
  });
}

/** Puts an entity back at `at`, whole: full health, poise and stamina, no move. */
export function restore(g: Game, id: Entity, at: Place): void {
  if (id === g.player.id) {
    dismissMount(g);
    g.player.falling = null; // up from a fall (falls.ts)
    resetBoom(g.camera);
  }
  const { transform, health, poise, stamina, actor, mover, dead } = g.ecs.c;
  const tr = transform.get(id)!;
  tr.pos = { x: at.x, y: g.world.ground(at.x, at.z), z: at.z };
  tr.prev = { ...tr.pos };
  tr.yaw = at.yaw;
  tr.prevYaw = at.yaw;
  const h = health.get(id);
  if (h) [h.hp, h.calm] = [h.max, 0];
  const po = poise.get(id);
  if (po) [po.value, po.calm] = [po.max, 0];
  const st = stamina.get(id);
  if (st) [st.value, st.delay] = [st.max, 0];
  const a = actor.get(id);
  if (a) Object.assign(a, { move: null, frame: 0, hitstop: 0, frozen: false, last: null, idle: 0, guard: false });
  a?.hits.clear();
  const m = mover.get(id);
  if (m) Object.assign(m, { vx: 0, vz: 0, face: at.yaw });
  dead.delete(id);
}

/** Every enemy with a home goes back to it, whole and calm (on death, and on resting at an Elder Sign). */
export function resetFoes(g: Game): void {
  for (const [id, home] of g.ecs.c.home) {
    restore(g, id, home);
    const br = g.ecs.c.brain.get(id);
    if (br) Object.assign(br, { state: 'idle', target: null, lost: 0, cooldown: 0, aware: 0, last: null, searching: 0, fallBack: 0, detour: 0, stuck: 0 });
  }
}

/** Respawn at the lit candle that reaches where they fell (before a horror's fog), else at the last Elder Sign; the foes reset. */
function respawn(g: Game, candle: Place | null): void {
  const p = g.player;
  p.rising = null;
  const at = candle ?? p.checkpoint;
  restore(g, p.id, at);
  resetFoes(g);
  Object.assign(p, { buffer: createBuffer(), dodgeHeld: -1, sprinting: false, runLatched: false, blockRaised: false });
  setLock(g, null);
  const sign = g.overworld ? signPlace(g.overworld.sign) : undefined;
  p.kneeling = !candle && sign && distXZ(sign, p.checkpoint) < 8 ? { x: sign.x, z: sign.z } : null; // up from the stone on one knee, as after fast travel (round 31)
  resetAim(g.camera, at.yaw);
  g.events.emit('Respawned', { entity: p.id });
  wakesAtHome(g);
}

/** The choice made: rise at the candle that reaches the fall (or beside whoever is in their care, at the last halt: care.ts), or at the last Elder Sign. */
export function riseAt(g: Game, where: 'candle' | 'sign'): void {
  const c = g.player.rising;
  if (c) respawn(g, where === 'candle' ? c : null);
}

export function deathSystem(g: Game): void {
  const { actor, dead, transform, drop } = g.ecs.c;
  for (const [id, a] of actor) {
    if (a.move !== 'death' || dead.has(id) || a.frame < a.moves.death.frames - 1 || isCompanion(g, id)) continue; // (a companion struck down lies where it fell: coop.ts)
    if (id === g.player.id) {
      const beside = careRise(g); // with somebody in their care, first of all: beside them
      const candle: Game['player']['rising'] = beside ? { ...beside, wall: '', care: g.care!.id } : isFetched(g) ? null : candleFor(g, transform.get(id)!.pos);
      if (!candle || !g.player.ask) respawn(g, candle);
      else if (!g.player.rising) { // a lit candle reaches the fall, and a screen is there to ask: they choose where to rise
        g.player.rising = candle;
        g.events.emit('RiseChoice', { candle, wall: candle.wall, ...(candle.care && { care: candle.care }) });
      }
    } else dead.set(id, true);
  }
  if (actor.get(g.player.id)!.move === 'death') return;
  const pp = transform.get(g.player.id)!.pos;
  for (const [id, d] of drop) {
    if (distXZ(transform.get(id)!.pos, pp) > PLAYER.pickupRadius) continue;
    g.player.echoes += d.amount;
    echoes(g, 'recovered', d.amount);
    g.ecs.despawn(id);
  }
}

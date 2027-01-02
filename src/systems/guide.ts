/**
 * 'Umr at-Tawil, once he has yielded (2026-12-29; docs/OUTSIDENESS.md 9.3): the Guide and Guardian of the Gate. When his strength fails he stops,
 * in the world once and for good: his fight, its veil and his servants are let go of, he stands where he stopped and can be spoken with like
 * anybody (npcs.ts, answers.ts; his words: data/strangers.ts, data/asks/umr_at_tawil.ts). Whoever will go through shows him the turnings of
 * the silver key. He hears nine of them and opens the Gate, and E at the Gate goes through it with him: one of the three endings. With fewer he
 * says how many he has heard and sends one back the way one came. Asked to, he stands aside, and that counts as his fall (`standAside`), with
 * all that a fall pays and opens; and whoever would rather strike him down can do that too, once. Either way he stands in his ring again
 * after the next rest, for as long as the world lasts, and will still hear whoever comes with the nine, so that nothing a player has done can
 * take this way out from them. A save in which he had been slain before any of this has him standing as well.
 *
 * The Gate is open until the investigator dies, rests or loads: he opens it again to whoever asks. In the arena and the bestiary, where there is
 * no world to go on in, he only yields, and is struck down (signatures/umr.ts). Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, yawOf } from '../core/geom';
import { t } from '../core/i18n';
import { COME_AGAIN, HEARD, NOT_THE_NINTH, READY, SIGNED_HAND } from '../data/asks/umr_at_tawil';
import { GATE_AHEAD, GATE_REACH, gatePoint, GUIDE } from '../data/finale';
import { GUIDE_YIELDED } from '../data/outsideKeys';
import { resolveCapsule } from '../world/colliders';
import { callOff } from './actions';
import type { Brain, Fight, Game, Mover, Transform } from './components';
import { bounty } from './death';
import { endGame, ended, GUIDE_SPAWN, parted, UMR } from './endings';
import { setLock } from './lockOn';
import { felled } from './overworld';
import { needs } from './roads';
import type { FightAction } from './signatures';

/** The Guide as he stands in the world now, while he is there and up; undefined where he is not, or lies struck down. */
export function guideOf(g: Game): { e: Entity; f: Fight } | undefined {
  const e = g.overworld?.alive.get(GUIDE_SPAWN);
  const f = e === undefined ? undefined : g.ecs.c.fight.get(e);
  return e === undefined || !f || g.ecs.c.dead.has(e) || (g.ecs.c.health.get(e)?.hp ?? 0) <= 0 ? undefined : { e, f };
}

/** His strength has failed: he stops, for good, and can be spoken with. Said once; from here on everything about him goes by `parted` (endings.ts). */
export function yielded(g: Game, e: Entity): void {
  const told = g.overworld?.told;
  if (!told || told.has(GUIDE_YIELDED)) return;
  told.add(GUIDE_YIELDED);
  g.ecs.c.npc.set(e, UMR);
  const a = g.ecs.c.actor.get(e);
  if (a?.move && a.move !== 'death') callOff(a); // no blow of his is struck to its end
  if (g.lock.target === e) setLock(g, null); // and the eye is let go of him: whoever still means to strike has to mean it
  g.events.emit('Notice', { text: t('sig.umrOffer'), must: true, mark: 'gate' }); // (the scene of his stopping has the screen as it is said: it waits until it can be read)
}

/** Whether this spawn stands in the world though it was slain: he does. */
export const standsAgain = (spawn: string): boolean => !__DEMO__ && spawn === GUIDE_SPAWN;

/** He has just been brought into the world (population.ts): parted from, he can be spoken with at once, and stands as he stood when he stopped, the sphere let go of and lit. */
export function guideRises(g: Game, e: Entity, roster: string): void {
  if (!parted(g, roster)) return;
  const f = g.ecs.c.fight.get(e);
  if (!f) return;
  g.ecs.c.npc.set(e, UMR);
  f.phase = f.script.phases.length - 1;
}

/** What he does instead of hunting (brain.ts): he stands where he is, turned to whoever speaks with him or has come into his ring, or to the Gate while it is open; and what he was wounded he stays, until he has fallen or stood aside. */
export function keepsHisPeace(g: Game, e: Entity, br: Brain, m: Mover, tr: Transform): void {
  const f = g.ecs.c.fight.get(e)!;
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  br.target = null;
  br.state = 'idle';
  if (f.sig.gate === 1 && f.sig.up !== 1 && !g.sheltered) gateRises(g); // (whoever does not hear him out does not wait for it)
  if (f.sig.up === 1) m.face = yawOf(f.sig.gx! - tr.pos.x, f.sig.gz! - tr.pos.z);
  else if (g.player.listening === e || distXZ(me, tr.pos) < GUIDE.heeds) m.face = yawOf(me.x - tr.pos.x, me.z - tr.pos.z);
  const h = g.ecs.c.health.get(e);
  if (h && h.hp > 0 && !g.overworld?.slain.has(GUIDE_SPAWN)) h.hp = Math.min(h.hp, h.max * GUIDE.left); // (a rest does not make him whole: he has yielded)
}

// --- the turnings, and the Gate -------------------------------------------------------------------------------------------------------------

/** Whether he has heard all nine, and the Gate is still to come: he says the Key will be found in one's hand, and there it is, until he says that the Gate is ready. */
export const gateWaits = (g: Game): boolean => {
  const sig = __DEMO__ ? undefined : guideOf(g)?.f.sig;
  return sig?.gate === 1 && sig.up !== 1;
};

/** Whether the Gate is open: from the moment he has heard the nine, though it comes up out of the floor only as he says so (`gateRises`). */
export const gateStands = (g: Game): boolean => guideOf(g)?.f.sig.gate === 1;

/** Whether he can be shown the turnings now: he is there, the Gate is still shut, and the dream has not ended. */
export const canShow = (g: Game): boolean => !__DEMO__ && !ended(g) && !!guideOf(g) && !gateStands(g);

/** What he says to the turnings he has been shown, and whether he opens the Gate for them. */
export function showTurnings(g: Game): { lines: readonly string[]; opens: boolean } {
  if (__DEMO__) return { lines: [], opens: false }; // (it has no Guide, and holds none of his words)
  const wants = needs(g, 'silver_key');
  if (wants.some((n) => n.kind === 'hand')) return { lines: [SIGNED_HAND], opens: false };
  for (const n of wants) if (n.kind === 'turnings') return { lines: [HEARD[n.have]!, COME_AGAIN], opens: false };
  return wants.length ? { lines: NOT_THE_NINTH, opens: false } : { lines: READY, opens: true };
}

/** Where the Gate opens: ahead of the Guide, along `yaw` (away from the investigator), if one can walk there without crossing a wall or leaving the ring; else the nearest direction and distance at which one can. */
export function reachableGate(g: Game, f: Fight, guide: { x: number; z: number }, yaw: number): { x: number; z: number } {
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const body = g.ecs.c.body.get(g.player.id);
  const radius = body?.radius ?? 0.4;
  const height = body?.height ?? 1.8;
  const clear = (at: { x: number; z: number }): boolean => {
    const distance = distXZ(me, at);
    const steps = Math.max(1, Math.ceil(distance / 0.2));
    for (let i = 1; i <= steps; i++) {
      const x = me.x + (at.x - me.x) * i / steps;
      const z = me.z + (at.z - me.z) * i / steps;
      if (Math.hypot(x - f.arena.x, z - f.arena.z) > f.arena.radius - radius) return false;
      const pos = { x, y: g.world.ground(x, z), z };
      resolveCapsule(g.world, pos, radius, height);
      if (Math.hypot(pos.x - x, pos.z - z) > 0.01) return false;
    }
    return true;
  };
  // Prefer the Guide's original direction and distance, then turn toward open ground.
  const turns = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, 3 * Math.PI / 4, -3 * Math.PI / 4, Math.PI];
  for (const distance of [GATE_AHEAD, 6, 3]) {
    for (const turn of turns) {
      const direction = yaw + turn;
      const at = distance === GATE_AHEAD ? gatePoint(guide, direction) : { x: guide.x + Math.sin(direction) * distance, z: guide.z + Math.cos(direction) * distance };
      if (clear(at)) return at;
    }
  }
  // Even a crowded corner must not lock the ending: the current position is already reachable.
  return { x: me.x, z: me.z };
}

/** He has heard all nine: where the Gate will stand is settled, and nothing takes it back but a death, a rest or a load. */
export function openGate(g: Game): void {
  const him = guideOf(g);
  if (!him) return;
  const tr = g.ecs.c.transform.get(him.e)!;
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const at = reachableGate(g, him.f, tr.pos, yawOf(tr.pos.x - me.x, tr.pos.z - me.z));
  Object.assign(him.f.sig, { gate: 1, gx: at.x, gz: at.z });
}

/** "Now the Ultimate Gate is ready for your trial": he turns from the investigator to where it stands, and it comes. Once. */
function gateRises(g: Game): void {
  const sig = guideOf(g)?.f.sig;
  if (sig?.gate !== 1 || sig.up === 1) return;
  sig.up = 1;
  g.events.emit('ArchOpened', { x: sig.gx!, z: sig.gz! });
}

/** What E does at the open Gate: the investigator goes through with him, if the hand is still his own. */
export function gateAction(g: Game): FightAction | null {
  if (__DEMO__) return null;
  const sig = guideOf(g)?.f.sig;
  if (sig?.gate !== 1 || sig.up !== 1 || g.sheltered || ended(g)) return null; // (not in the middle of a talk)
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  if (Math.hypot(me.x - sig.gx!, me.z - sig.gz!) > GATE_REACH || needs(g, 'silver_key').length) return null;
  return { label: t('act.gate'), run: () => endGame(g, 'silver_key') };
}

// --- aside -----------------------------------------------------------------------------------------------------------------------------------

/** He stands aside: his fall, with everything that a fall brings (Echoes, stones, relic, seal, the way on), and nobody is dead. False where he has fallen or stood aside before. */
export function standAside(g: Game): boolean {
  const him = guideOf(g);
  if (!him || g.overworld!.slain.has(GUIDE_SPAWN)) return false;
  bounty(g, him.e);
  felled(g, him.e, true);
  return true;
}

/** Subscribes what his being struck down leaves otherwise than another horror's: the body is no longer spoken with, and after the next rest he stands again. Call once per game, after the world's rules. */
export function registerGuide(g: Game): void {
  if (__DEMO__) return;
  g.events.on('LineUp', ({ npc, text }) => {
    if (npc === UMR && text === READY.at(-1)) gateRises(g);
  });
  g.events.on('Died', ({ entity }) => {
    if (g.ecs.c.origin.get(entity) !== GUIDE_SPAWN) return;
    g.ecs.c.npc.delete(entity);
    g.overworld?.killed.add(GUIDE_SPAWN); // (`slain` no longer keeps him out: this does, until the rest)
  });
}

/**
 * The reality hooks that play tricks on the investigator (spec §3E); the world's are in reality.ts.
 * - decoys: false copies of the boss hunt beside it. They look and fight like it, but their blows
 *   touch only the mind, and struck they vanish (the hallucination rules, hallucinations.ts). They are gone when it takes hold of
 *   the investigator: that hand is no illusion.
 * - time_skip: moments go missing: the boss is suddenly elsewhere, its blow already falling.
 * - control_swap: the Great Race's body-theft. For a few breaths the investigator's body is not
 *   their own: it walks to the nearest foe and swings, guard down (playerControl.ts asks `possessed`).
 * Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { yawOf } from '../core/geom';
import { emptyInput, type InputFrame } from '../core/input';
import { ATTACKS, attackRange } from '../data/attacks';
import type { MoveDef } from '../data/moves';
import type { RealityHook } from '../data/schema';
import { BOSS, REALITY } from '../data/tuning';
import { startMove } from './actions';
import { targetsOf } from './combat';
import type { Actor, Fight, Game } from './components';
import { creatureOf, spawnCreature } from './creatures';
import { takesHold } from './grabTurns';
import { heldBy } from './grapple';
import { groundNear } from './specials';
import { allowed, remember } from './attackChoice';
import { dismissDoubles } from './variantSwap';
import { planGap } from '../world/storeys';

export type HookStep = (g: Game, fights: readonly [Entity, Fight][]) => void;

const between = (g: Game, [lo, hi]: readonly [number, number]): number => lo + Math.floor(g.rng() * (hi - lo + 1));

/** The frame a move's blow (or effect) lands on; null for a move with none. */
export const strikeFrame = (m: MoveDef | undefined): number | null =>
  m?.hit?.window[0] ?? m?.volley?.frame ?? m?.shot?.frame ?? m?.pool?.frame ?? m?.marks?.frame ?? m?.wave?.frame ?? m?.cloud?.frame ?? m?.sweep?.window[0] ?? m?.barrage?.window[0] ?? m?.effect?.window[0] ?? null;

function decoy(g: Game, e: Entity, f: Fight): void {
  const k = creatureOf(g, e);
  if (!k) return;
  const c = g.ecs.c;
  const r = c.body.get(e)?.radius ?? 1;
  const p = groundNear(g, c.transform.get(e)!.pos, [2 * r + 1, 2 * r + 4], r, f.arena);
  const pp = c.transform.get(g.player.id)!.pos;
  const d = spawnCreature(g, k.id, { ...p, yaw: yawOf(pp.x - p.x, pp.z - p.z) }, k.variant);
  if (d === undefined) return;
  c.phantom.set(d, { life: REALITY.decoyLife, decoy: true });
  for (const store of [c.dread, c.home, c.fight, c.swap]) store.delete(d); // no dread, no home, no fight of its own
  c.combatant.get(d)!.bounty = 0;
  c.minion.set(d, e);
  f.minions.push(d);
  const br = c.brain.get(d);
  if (br) Object.assign(br, { state: 'engage', target: g.player.id });
}

const decoys: HookStep = (g, fights) => {
  if (g.cutscene) return; // its arrival is its own: none stands beside it before it has come (2026-12-23, the Polyp Swarm: "there is nothing there to whistle")
  for (const [e, f] of fights) {
    if (heldBy(g, e)) { // what has hold of the investigator is the true one, and they know it: no double stands before that, or is believed for a while after (2027-01-02)
      dismissDoubles(g, f);
      f.decoyIn = Math.max(f.decoyIn, REALITY.decoyEvery[0]);
      continue;
    }
    if (--f.decoyIn > 0) continue;
    f.decoyIn = between(g, REALITY.decoyEvery);
    if (f.minions.filter((m) => g.ecs.c.phantom.get(m)?.decoy).length < REALITY.decoys) decoy(g, e, f);
  }
};

const REACTIONS = new Set(['stagger', 'guardBreak', 'parried', 'death']);
/** What a skip never lands a horror in: a summons, or a step elsewhere (its own step, whatever it is called). */
const SKIPS_PAST: ReadonlySet<string> = new Set(['summon', 'teleport']);

/**
 * Whether a skip now would take from the investigator an opening: the boss is recovering from a blow, or reeling, or the pause it keeps
 * after one has longer to run than the skip's lead. Free to skip are its wind-up, its blow and the last frames of its pause, where it was
 * about to strike anyway (round 83: of 84 skips measured, 7 cut a recovery and 26 more the pause after a blow).
 */
function costsAnOpening(g: Game, e: Entity, a: Actor): boolean {
  if (a.move === null) return (g.ecs.c.brain.get(e)?.cooldown ?? 0) > REALITY.skipLead;
  const def = a.moves[a.move];
  const over = def?.open ?? def?.effect?.window[1] ?? def?.sanity?.window[1]; // where its blow, its roar or its gaze is done
  return REACTIONS.has(a.move) || (over !== undefined && a.frame >= over);
}

/** The boss is elsewhere all at once, a few frames from one of its blows. False when it was not: that would cost an opening, and the skip waits. */
function skipAhead(g: Game, e: Entity, f: Fight): boolean {
  const c = g.ecs.c;
  const a = c.actor.get(e)!;
  if (costsAnOpening(g, e, a)) return false;
  const br = c.brain.get(e);
  const s = { recent: br?.recent ?? [], usedAt: br?.usedAt ?? {}, now: g.frame, hidden: false, healing: false };
  const fit = (rested: boolean) => f.script.phases[f.phase].attacks.filter((x) => !SKIPS_PAST.has(ATTACKS[x.id].effect ?? '') && !takesHold(x.id) && strikeFrame(a.moves[x.id]) !== null && allowed(x.id, s, rested)); // the same `once` and rest rules as a chosen blow (round 107); a summons or a step of its own is no blow to skip to (2026-11-24: by what it does, every horror's step its own), nor a grab (2027-01-02: nobody is seized out of a blow they did not see begin, and grabs are few: grabTurns.ts)
  let options = fit(true);
  if (!options.length) options = fit(false); // every one resting: the rest gives way, never the `once`
  let roll = g.rng() * options.reduce((s, x) => s + x.weight, 0);
  const pick = options.find((x) => (roll -= x.weight) < 0);
  if (!pick) return true;
  const body = c.body.get(e)!;
  const [lo, hi] = attackRange(pick.id, body.reach ?? body.height);
  const d = Math.min(12, Math.max(body.radius + 1, (lo + hi) / 2));
  const pp = c.transform.get(g.player.id)!.pos;
  const p = groundNear(g, pp, [d, d], body.radius, f.arena);
  const tr = c.transform.get(e)!;
  tr.pos = { x: p.x, y: g.world.ground(p.x, p.z, p.y), z: p.z };
  tr.prev = { ...tr.pos };
  tr.yaw = tr.prevYaw = yawOf(pp.x - p.x, pp.z - p.z);
  startMove(a, pick.id);
  a.frame = Math.max(0, strikeFrame(a.moves[pick.id])! - REALITY.skipLead);
  if (br) Object.assign(br, remember(br.recent, br.usedAt, pick.id, g.frame));
  if (br) br.cooldown = Math.max(br.cooldown, BOSS.gap[0]); // and the pause after the blow is the ordinary one: a skipped blow was followed at once by the next (round 83)
  g.events.emit('TimeSkipped', { entity: e });
  return true;
}

const timeSkip: HookStep = (g, fights) => {
  const r = g.reality;
  if (!fights.length) return void (r.skipIn = REALITY.skipEvery[0]);
  if (g.cutscene) return; // (no moment goes missing out of a scene)
  if (--r.skipIn > 0) return;
  r.skipIn = between(g, REALITY.skipEvery);
  for (const [e, f] of fights) if (!skipAhead(g, e, f)) r.skipIn = REALITY.skipRetry;
};

const bodyTheft: HookStep = (g, fights) => {
  const r = g.reality;
  if (g.cutscene) return; // (the body is the scene's)
  if (r.stolen > 0) r.stolen--;
  if (!fights.length || g.ecs.c.actor.get(g.player.id)!.move === 'death') {
    r.swapIn = REALITY.swapFirst;
    if (!fights.length) r.stolen = 0;
    return;
  }
  if (r.stolen > 0 || --r.swapIn > 0) return;
  r.swapIn = between(g, REALITY.swapEvery);
  r.stolen = REALITY.swapFrames;
  g.events.emit('BodyStolen', { frames: REALITY.swapFrames });
};

export const REALITY_TRICKS = { decoys, time_skip: timeSkip, control_swap: bodyTheft } satisfies Partial<Record<RealityHook, HookStep>>;

/** What the thief does with a stolen body: walks it to the nearest foe and swings. The eyes stay the investigator's. */
export function possessed(g: Game, real: InputFrame): InputFrame {
  const input = { ...emptyInput(), lookX: real.lookX, lookY: real.lookY };
  const c = g.ecs.c;
  const me = c.transform.get(g.player.id)!.pos;
  let best: Entity | null = null;
  let bestD = Infinity;
  for (const t of targetsOf(g, g.player.id)) {
    const d = planGap(g.world, c.transform.get(t)!.pos, me) - (c.body.get(t)?.radius ?? 0);
    if (d < bestD) [best, bestD] = [t, d];
  }
  if (best === null) return input;
  if (bestD <= REALITY.swapReach) {
    input.pressed.light = g.frame % 30 === 0;
    return input;
  }
  const tp = c.transform.get(best)!.pos;
  const d = yawOf(tp.x - me.x, tp.z - me.z) - g.camera.yaw;
  [input.moveX, input.moveY] = [-Math.sin(d), Math.cos(d)];
  return input;
}

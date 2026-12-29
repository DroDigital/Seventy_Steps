/**
 * Boss fights (spec §3E). A creature with a boss script fights by it. The fight begins when it turns
 * on the investigator; each time its health falls below the next phase's `hpBelow` that phase begins:
 * its weighted attacks replace the last ones, its summons rise (unless it calls them itself with a
 * summon attack), its arena change happens, and its reality hooks hold while it lasts (reality.ts).
 * A signature mechanic runs beside it where the spec gives one (signatures.ts). The investigator's
 * death resets the fight (and, as it does every foe, the boss's health); the boss giving up the
 * chase resets the fight but keeps its wounds, so the next fight takes up the phase they bring. The
 * boss's death ends it. Its summons, decoys and props go with it either way.
 * A change of phase may be shown in a scene (render/cinemaDirector.ts, 2026-12-25), under which the world runs on: the boss is `staged` for it,
 * its signature waits, and no other change begins before the scene is over. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { assetAt } from '../data/modelAssets';
import { BOSS } from '../data/tuning';
import { applyChange, clearProps, removeProp } from './arenaChanges';
import { callOff, startMove } from './actions';
import { holdInVeil } from './bossArena';
import type { Actor, ArenaCircle, Fight, Game } from './components';
import { defOf } from './creatures';
import { parted } from './endings';
import { phaseAt, phaseBrain } from './fightPhase';
import { SIGNATURES } from './signatures';
import { summon } from './specials';
import { clearStrikes } from './strikes';
import { syncVariant } from './variantSwap';
import { learnFrom } from './attackChoice';

/** Fights under way: engaged, with their boss alive. */
export const engagedFights = (g: Game): [Entity, Fight][] =>
  [...g.ecs.c.fight].filter(([e, f]) => f.engaged && !g.ecs.c.dead.has(e) && (g.ecs.c.health.get(e)?.hp ?? 0) > 0);

/** Where the boss holds its fight (its arena site or dungeon room). */
export function setArena(g: Game, e: Entity, arena: ArenaCircle): void {
  const f = g.ecs.c.fight.get(e);
  if (f) f.arena = { ...arena };
}

/** The boss's brain for its current phase, with whatever its signature lends it; and the body it is struck as, where its phase names one of its own (data/modelAssets.ts). */
export function refreshBrain(g: Game, e: Entity, f: Fight): void {
  f.form = g.ecs.c.model.get(e) ?? '';
  const def = defOf(g, e);
  const body = g.ecs.c.body.get(e);
  const br = g.ecs.c.brain.get(e);
  if (def?.model && body) body.hurt = assetAt(def, f.phase);
  if (def && body && br) br.def = phaseBrain(def, f.phase, body.reach ?? body.height, SIGNATURES[f.id]?.extra?.(g, e, f), f.script);
}

/** The blow it is in is broken off where it stands, and it is up out of its stoop: its change takes the whole of its body (data/schema.ts `breaksOff`). */
function breakOff(g: Game, a: Actor | undefined, f: Fight): void {
  if (a?.move && a.move !== 'death') callOff(a);
  f.stoopUntil = g.frame;
}

/** The summons its phase brings come, once it has let them (data/schema.ts `calls`). */
function answerCall(g: Game, e: Entity, f: Fight): void {
  if (!f.coming || f.frames < f.coming.at) return;
  for (const id of f.coming.who) summon(g, e, id);
  f.coming = undefined;
}

/** Its change is being shown (`BossPhase` put a scene on): the blow it was in is called off, unless that is the change itself, and it stands free of its stoop. */
function staged(g: Game, a: Actor | undefined, f: Fight): void {
  if (a?.move !== f.stood?.opening.move) breakOff(g, a, f);
}

/** While a scene has the investigator the boss's brain waits (brain.ts), but its pause runs down, so that a change that `settles` is not waited out a second time after it; short of the breath it takes before a first blow. */
function restsThrough(g: Game, e: Entity): void {
  const br = g.ecs.c.brain.get(e);
  if (br) br.cooldown = Math.max(BOSS.wake, br.cooldown - 1);
}

function enterPhase(g: Game, e: Entity, f: Fight, i: number): void {
  f.phase = i;
  f.phasedAt = f.frames;
  const was = g.ecs.c.model.get(e);
  syncVariant(g, e);
  refreshBrain(g, e, f);
  const opening = f.script.phases[i].opening;
  const a = g.ecs.c.actor.get(e);
  if (opening && a && g.ecs.c.model.get(e) !== was) {
    startMove(a, opening.move); // (2026-12-19) the phase changed its body: the new one is held in its own first move (the Mi-Go unfolding out of the gown)
    const { pos, yaw } = g.ecs.c.transform.get(e)!;
    f.stood = { x: pos.x, z: pos.z, yaw, frames: f.frames, opening };
  }
  const po = g.ecs.c.poise.get(e);
  if (po && i > 0) po.value = po.max; // a new phase shrugs off the stagger
  const ph = f.script.phases[i];
  const br = g.ecs.c.brain.get(e);
  if (br && ph.settles) br.cooldown = Math.max(br.cooldown, ph.settles); // (2026-12-22) its change is seen before it strikes again
  if (ph.breaksOff) breakOff(g, a, f);
  if (ph.arenaChange && !f.changes.has(ph.arenaChange)) {
    f.changes.add(ph.arenaChange);
    applyChange(g, e, f, ph.arenaChange);
  }
  if (ph.summons && !ph.attacks.some((a) => a.id === 'summon')) {
    f.coming = { at: f.frames + (ph.calls ?? 0), who: ph.summons };
    answerCall(g, e, f);
  }
  g.events.emit('BossPhase', { entity: e, phase: i });
  if (g.cutscene && i > 0) staged(g, a, f);
}

function engage(g: Game, e: Entity, f: Fight): void {
  Object.assign(f, { engaged: true, frames: 0, sig: {}, veiled: false });
  const br = g.ecs.c.brain.get(e);
  if (br) br.cooldown = Math.max(br.cooldown, BOSS.wake); // it gathers itself before its first blow (round 60)
  g.events.emit('BossEngaged', { entity: e, name: g.ecs.c.combatant.get(e)?.name ?? f.id });
  SIGNATURES[f.id]?.engage?.(g, e, f);
  enterPhase(g, e, f, 0);
}

/** Its summons, decoys and props go. */
function clearArena(g: Game, f: Fight): void {
  for (const m of f.minions) g.ecs.despawn(m);
  f.minions = [];
  clearProps(g, f);
  f.changes.clear();
}

/** Back to before the fight began (the Guide, once he has yielded: to how he stood when he stopped, for good: guide.ts). Its health is not the reset's business: only death and resting restore it (death.ts). */
export function resetFight(g: Game, e: Entity, f: Fight): void {
  if (f.engaged) SIGNATURES[f.id]?.reset?.(g, e, f);
  clearArena(g, f);
  Object.assign(f, { engaged: false, frames: 0, phase: parted(g, f.id) ? f.script.phases.length - 1 : 0, phasedAt: undefined, stood: undefined, coming: undefined, sig: {}, veiled: false, pressed: 0, dose: undefined, drunk: undefined });
  syncVariant(g, e);
  refreshBrain(g, e, f);
  const h = g.ecs.c.health.get(e);
  if (h) h.ward = undefined;
  const br = g.ecs.c.brain.get(e);
  if (br) Object.assign(br, { recent: undefined, usedAt: undefined, learnt: undefined }); // a retry is met fresh (round 107)
}

function endFight(g: Game, e: Entity, f: Fight): void {
  SIGNATURES[f.id]?.end?.(g, e, f);
  clearArena(g, f);
  f.engaged = false;
  f.veiled = false; // the fog lifts
}

/** Summons and props whose summoner or boss is gone go too; dead summons are cleared away. */
function sweep(g: Game): void {
  const c = g.ecs.c;
  for (const [m, by] of c.minion) if (c.dead.has(m) || !c.transform.has(by)) g.ecs.despawn(m);
  for (const [p, prop] of c.prop) if (!c.fight.has(prop.owner)) removeProp(g, p);
}

export function fightSystem(g: Game): void {
  sweep(g);
  const c = g.ecs.c;
  for (const [e, f] of c.fight) {
    const h = c.health.get(e);
    if (c.dead.has(e) || !h || h.hp <= 0) continue;
    const hunting = c.brain.get(e)?.state === 'engage';
    if (f.engaged && !hunting) {
      resetFight(g, e, f); // it gave up the chase
      continue;
    }
    if (!hunting) continue;
    if (!f.engaged) engage(g, e, f); // and its first step runs on through: its signature holds from the start
    f.frames++;
    h.ward = undefined; // the signature and the hooks set it afresh each step
    if (c.model.get(e) !== f.form) refreshBrain(g, e, f); // it changed form (a variant swap)
    f.minions = f.minions.filter((m) => c.transform.has(m));
    const at = phaseAt(f.script, h.hp / h.max);
    for (let i = f.phase + 1; i <= at && !g.cutscene; i++) enterPhase(g, e, f, i); // (two crossed by one blow: each has its scene, one after the other)
    answerCall(g, e, f);
    if (g.cutscene) restsThrough(g, e);
    else SIGNATURES[f.id]?.step?.(g, e, f);
    if (f.engaged && c.actor.get(g.player.id)?.move !== 'death') holdInVeil(g, f);
  }
}

/** A boss's death ends its fight and takes any joining bosses with it; the investigator's resets them all. (A developer showcase boss takes showcase joiners with it, and a real one real joiners: the two never mix.) */
export function registerFights(g: Game): void {
  g.events.on('Died', ({ entity, killer }) => {
    const c = g.ecs.c;
    const f = c.fight.get(entity);
    if (f?.engaged) endFight(g, entity, f);
    if (!f) return;
    const showcase = !!c.combatant.get(entity)?.showcase;
    for (const [e, joining] of c.fight) {
      if (!!c.combatant.get(e)?.showcase !== showcase || joining.script.joins?.with !== f.id) continue;
      const [h, a, tr] = [c.health.get(e), c.actor.get(e), c.transform.get(e)];
      if (!h || h.hp <= 0 || !a || !tr || c.dead.has(e)) continue;
      h.hp = 0;
      startMove(a, 'death');
      g.events.emit('Died', { entity: e, killer, at: { ...tr.pos } });
    }
  });
  g.events.on('Hit', ({ attacker, target, outcome, lingering }) => { // it learns, within this fight, which of its blows find the investigator (round 107)
    const br = g.ecs.c.brain.get(attacker);
    const move = br?.recent?.[0];
    // Only a hit of the blow it is still in: a bolt that lands after the horror has begun another blow is not that blow's, so it is not learnt (Codex)
    if (!br || !move || g.ecs.c.actor.get(attacker)?.move !== move || lingering || target !== g.player.id || !g.ecs.c.fight.get(attacker)?.engaged) return;
    br.learnt = learnFrom(br.learnt, move, outcome);
  });
  g.events.on('Respawned', () => {
    for (const [e, f] of g.ecs.c.fight) resetFight(g, e, f);
    for (const m of [...g.ecs.c.minion.keys()]) g.ecs.despawn(m);
    clearStrikes(g);
  });
}

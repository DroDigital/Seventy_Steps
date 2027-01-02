/**
 * Melee combat (spec §3B): each active frame a hitbox sphere sweeps its slice of the attack arc
 * (a capsule) against the hurt capsules of hostile bodies. Resolution order: i-frames, parry,
 * block / guard break, damage (riposte bonus, and a backstab's), interrupt, poise / stagger (none again within a
 * staggered investigator's respite); then hitstop (2–4
 * frames on attacker and victim) and events. A blow comes down to a body too short for it. The sanity band scales the investigator's blows both
 * ways; a hallucination's blows carry no damage (their sanity cost is hallucinations.ts); a boss's
 * ward (its hooks and signature) scales what it takes, and the investigator's reinforced weapon what they
 * deal (arms.ts). Grabs pass a guard; wind shoves.
 */

import { brittle, load } from './afflictions';
import { oilOn } from './bladeOils';
import { edgeWound } from './edgeWounds';
import { kindWeight } from './affinity';
import type { Entity } from '../core/ecs';
import { segSegDist2, wrapAngle, yawOf, type V3 } from '../core/geom';
import type { Carried } from '../data/afflictions';
import type { HitDef } from '../data/moves';
import type { DamageType } from '../data/schema';
import { STANCE } from '../data/bossStance';
import { BOSS, COMBAT, IMPACT, KEEN, STAMINA } from '../data/tuning';
import { kindsOf } from '../data/weapons';
import { inWindow, moveDef, startMove } from './actions';
import { isAbsent, type Actor, type Game, type Health, type HitOutcome, type Poise, type Stamina } from './components';
import { edge } from './arms';
import { countBlow } from './bossAnswers';
import { recovering, wearStance, type Bearing } from './bossStance';
import { foeDamage } from './cycles';
import { keenBlow } from './keen';
import { might } from './levels';
import { baredWeight } from './lanternLight';
import { givenShare, spentShare, takenShare } from './measure';
import { relicScale } from './relics';
import { damageScale } from './sanity';
import { absorb } from './stamina';
import { refreshStoops, zoneGap } from './hurt';
import { liesLow, partsGap, partsTop } from './hurtParts';
import { beyondReach, live, targetsOf } from './targets';
import { asSeat, coopTakes, creditOf, isPilot, pilotOf } from './seats';
import { escaping, ward } from './escape';
import { NERVE } from '../data/foeNerve';
import { firstShare, heldBy, mayHold, seize, shareOf } from './grapple';
import { awaitsIntroduction } from './npcIntroduction';
import { strikeAt } from './stance';
import { walled } from './walled';

/** What a blow carries into resolution; melee hits and revolver shots both fit. */
export interface Blow {
  enemyScale?: number; // captured by persistent enemy attacks, including the faction when their caster is gone
  damage: number;
  edge?: number; // what the weapon's reinforcement, or the revolver's own levels, has given `damage`: one struck with a weapon of the investigator's, or shot (measure.ts)
  poise: number;
  guard: number; // stamina damage when blocked
  hitstop: number;
  parryable: boolean;
  interrupts: boolean; // breaks a foe's wind-up (the revolver)
  unblockable?: boolean; // a grab, or a pool: no guard stops it
  held?: boolean; // a later hurt of the hold its target is in (grapple.ts): the same blow still
  lingering?: boolean; // a pool's or the void's tick: it hurts, but it is no blow on the mind, and it takes no opening
  light?: boolean; // the lantern's light, petrol burning in it (lantern.ts): what it falls on smoulders, and is not drawn as struck (render/searFx.ts)
  critical?: boolean; // a precise heavy attack into an unguarded back earns the riposte bonus
  keen?: boolean; // a critical strike, by chance: its weight is in `damage` and `poise` already (keen.ts)
  silver?: boolean; // a silver round in what silver hurts: its weight is in them too (revolver.ts)
  ranged?: boolean; // a shot: it never ripostes, the opening a parry or a shot makes is the hand's to take (round 60)
  thrown?: boolean; // a flask, what goes up of it, a bolt: nor does it (2026-12-26)
  carries?: Carried; // the affliction it loads where it lands (afflictions.ts)
  wound?: Carried; // ...and what the weapon's own edge opens beside it (edgeWounds.ts)
  kinds?: readonly DamageType[]; // what sort of blow the investigator's is: one creature is weak to it, another turns it (affinity.ts)
  credit?: Entity; // who is owed for a kill when the blow itself comes from no combatant (a dungeon trap)
  move?: string; // which of its striker's blows it is, where that need not be the one they are at now (a bolt under way, a mark, a wave, a pool; the void: deathNotes.ts)
}

export interface Defender {
  actor: Actor;
  health: Health;
  poise: Poise;
  stamina?: Stamina;
  riposte?: number; // what a riposte weighs on it (COMBAT.riposte unless said: a boss's is BOSS.riposte)
  stance?: Bearing; // a horror's: its poise is a stance (bossStance.ts), and how this blow bears on it
  set?: boolean; // its own blow is all but struck, and this one is too light to take it out of its hands (data/foeNerve.ts)
}

/**
 * Resolves one blow and applies it to the defender's components.
 * `frontal`: the attacker is inside the defender's guard arc (block and parry need it).
 */
export function resolveHit(d: Defender, blow: Blow, frontal: boolean): { outcome: HitOutcome; damage: number } {
  const def = moveDef(d.actor);
  const f = d.actor.frame;
  if (inWindow(def?.iframes, f)) return { outcome: 'dodged', damage: 0 };
  if (!blow.ranged && inWindow(def?.aloft, f)) return { outcome: 'dodged', damage: 0 }; // (2026-12-04) in the air: a blade passes beneath it
  if (blow.parryable && frontal && inWindow(def?.parry, f)) return { outcome: 'parried', damage: 0 };
  let damage = blow.damage;
  let broken = false;
  if (frontal && d.actor.guard && !blow.unblockable) {
    const cost = blow.guard * STAMINA.guardCost;
    const available = Math.max(0, d.stamina?.value ?? 0);
    if (!d.stamina || !absorb(d.stamina, cost)) return { outcome: 'blocked', damage: 0 };
    startMove(d.actor, 'guardBreak');
    broken = true;
    // Only the funded share is absorbed: a nearly empty bar cannot erase a whole boss blow.
    damage *= cost > 0 ? Math.max(0, 1 - available / cost) : 1;
  }
  const byHand = !blow.ranged && !blow.thrown && !blow.lingering;
  const riposte = byHand && (d.actor.move === 'parried' || !!blow.critical);
  damage *= !riposte ? 1 : d.poise.broken ? STANCE.critical : d.riposte ?? COMBAT.riposte;
  if (riposte) d.poise.broken = false;
  d.health.hp = Math.max(d.health.immortal ? 1 : d.health.floor ?? 0, d.health.hp - damage);
  d.health.calm = 0;
  if (d.health.hp <= 0) {
    startMove(d.actor, 'death');
    return { outcome: 'kill', damage };
  }
  if (broken) return { outcome: 'guardBreak', damage }; // keep the break's full opening, even for a blow that would stagger
  if (riposte) {
    startMove(d.actor, 'stagger');
    return { outcome: 'riposte', damage };
  }
  if (blow.interrupts && inWindow(def?.interrupt, f)) {
    startMove(d.actor, 'parried');
    return { outcome: 'interrupted', damage };
  }
  if (!blow.light) d.poise.calm = 0; // (the lantern's light burns, but bears down on nobody: under it a stance is whole again as soon as without)
  if ((d.poise.grace ?? 0) > 0) return { outcome: 'hit', damage }; // just staggered: it hurts, but it does not hold them down
  if (d.stance) {
    if (!wearStance(d.poise, blow.poise, d.stance)) return { outcome: 'hit', damage };
    d.poise.broken = true;
    startMove(d.actor, 'parried'); // held open for one critical blow
    return { outcome: 'stagger', damage };
  }
  d.poise.value -= blow.poise;
  if (d.set) d.poise.value = Math.max(d.poise.value, 1); // (the next one after its own has fallen breaks it)
  if (d.poise.value > 0) return { outcome: 'hit', damage };
  d.poise.value = d.poise.max;
  d.poise.grace = d.poise.respite;
  startMove(d.actor, 'stagger');
  return { outcome: 'stagger', damage };
}

/** True when `from` lies inside the guard arc of a body at `pos` facing `yaw`. */
export function isFrontal(pos: V3, yaw: number, from: V3): boolean {
  const off = wrapAngle(yawOf(from.x - pos.x, from.z - pos.z) - yaw);
  return Math.abs(off) <= (COMBAT.guardArcDeg * Math.PI) / 360;
}

/**
 * A backstab requires a heavy attack squarely into the back of a foe no bigger than a man and a
 * half, not a boss, not already reeling. Ordinary light attacks never earn the bonus by circling.
 */
export function backstab(g: Game, attacker: Entity, target: Entity): boolean {
  const c = g.ecs.c;
  if (!isPilot(g, attacker) || !c.actor.get(attacker)?.move?.startsWith('heavy') || c.fight.has(target) || (c.body.get(target)?.height ?? 99) > COMBAT.backstab.height) return false;
  const move = c.actor.get(target)?.move;
  if (move === 'stagger' || move === 'death' || move === 'parried') return false;
  const [at, from] = [c.transform.get(target)!, c.transform.get(attacker)!.pos];
  const off = Math.abs(wrapAngle(yawOf(from.x - at.pos.x, from.z - at.pos.z) - at.yaw));
  return off >= Math.PI - (COMBAT.backstab.arcDeg * Math.PI) / 360;
}

/** Hitbox centre at progress `p` (0..1) through the active window. */
export function hitCentre(pos: V3, yaw: number, hit: HitDef, p: number): V3 {
  const a = yaw - ((hit.arc[0] + (hit.arc[1] - hit.arc[0]) * p) * Math.PI) / 180;
  return { x: pos.x + Math.sin(a) * hit.reach, y: pos.y + hit.height, z: pos.z + Math.cos(a) * hit.reach };
}

export { hostiles, targetsOf } from './targets';

/**
 * Distance² from a segment to a body's hurt capsule, and the capsule radius. A wide body's capsule
 * stands on a flat foot (COMBAT.foot): its lower cap was centred a radius up, so a colossus was a
 * sphere touching the ground at a point, a few metres across at the height of a blade, while its
 * body kept the investigator a whole radius away (round 24: nothing that size could be struck). A colossus
 * has zones instead (hurt.ts), and `reach` (the blow's own radius) says which it touches; `damage` is the share of the blow the place takes.
 * A creature whose model has a baked hurt shape is struck only where its parts are, in the pose its move gives it (hurtParts.ts, 2026-12-07):
 * its capsule and its zones are then for moving and for the lock alone.
 */
export function capsuleGap2(g: Game, target: Entity, a: V3, b: V3, reach = 0): { gap2: number; radius: number; edge: number; damage: number } {
  const p = g.ecs.c.transform.get(target)!.pos;
  const { radius, height } = g.ecs.c.body.get(target)!;
  const parts = partsGap(g, target, a, b, reach);
  if (parts !== null) return { gap2: parts * parts, radius: 0, edge: radius, damage: 1 };
  const zone = zoneGap(g, target, a, b, reach); // a colossus is struck where its legs, body and head are (hurt.ts; round 24)
  if (zone) return { gap2: zone.gap2, radius: 0, edge: radius, damage: zone.damage };
  const bottom = { x: p.x, y: p.y + Math.min(radius, COMBAT.foot), z: p.z };
  const top = { x: p.x, y: p.y + height - radius, z: p.z };
  return { gap2: segSegDist2(a, b, bottom, top), radius, edge: radius, damage: 1 };
}

/** Whether he faces the part of it that is nearest to him: a guard held up against the leg of a colossus he stands under holds, whichever way its middle lies over his head. */
function facesPart(g: Game, attacker: Entity, target: Entity, { pos, yaw }: { pos: V3; yaw: number }): boolean {
  if (!isPilot(g, target) || !g.ecs.c.body.get(attacker)) return false;
  const part = strikeAt(g, attacker, pos, target, true);
  return !!part && isFrontal(pos, yaw, { x: part.x, y: pos.y, z: part.z });
}

/**
 * Applies a blow from `attacker` to `target`: resolution, parry recoil, hitstop, events. `from` is
 * where it comes from, for the guard arc (a bolt or a pool; else the attacker, who may be gone).
 */
/** Whether a creature is in the last frames of a wind-up, which are its own (data/foeNerve.ts), or its blow is falling. */
function setOn(a: Actor, id: string | undefined): boolean {
  const hit = moveDef(a)?.hit;
  const nerve = (id && NERVE[id]) || 0;
  return !!hit && nerve > 0 && a.frame >= hit.window[0] - nerve && a.frame < hit.window[1];
}

export function strike(g: Game, attacker: Entity, target: Entity, blow: Blow, from?: V3): HitOutcome {
  if (g.cutscene && g.ecs.c.fight.get(target)?.engaged) return 'dodged'; // a horror whose fight is held by a scene is not worn down, or killed, behind it (2026-12-25)
  if (beyondReach(g, target) || awaitsIntroduction(g, target)) return 'dodged'; // (a body over an edge is out of reach of every source, a ground strike's included: round 54)
  if (blow.lingering && (pilotOf(g, target)?.mended ?? 0) > 0) return 'dodged'; // the Reagent holds: a pool's or the void's tick does nothing
  const foe = blow.lingering || blow.enemyScale !== undefined || g.ecs.c.combatant.get(attacker)?.faction === 'enemy';
  if (foe && !blow.held && pilotOf(g, target)?.held) return 'dodged'; // (2026-12-29) in something's hold: nobody else's blow finds them there (grapple.ts)
  if (foe && !blow.held && escaping(g, target)) return 'dodged'; // (2026-12-04) staggered by a foe's blow, and the breath after: no true combos (escape.ts)
  const { actor, health, poise, stamina, transform } = g.ecs.c;
  const aa = actor.get(attacker);
  const ta = actor.get(target)!;
  const tt = transform.get(target)!;
  const frontal = isFrontal(tt.pos, tt.yaw, from ?? transform.get(attacker)?.pos ?? tt.pos) || (!from && facesPart(g, attacker, target, tt));
  const h = health.get(target)!;
  const fight = g.ecs.c.fight.get(target);
  const heavy = !blow.ranged && !!aa?.move?.startsWith('heavy');
  const defender: Defender = { actor: ta, health: h, poise: poise.get(target)!, stamina: stamina.get(target), ...(fight && { riposte: BOSS.riposte, stance: { heavy, recovery: recovering(ta) } }), set: !heavy && !fight && isPilot(g, attacker) && !blow.ranged && !blow.thrown && setOn(ta, g.ecs.c.dread.get(target)?.id) };
  const kin = isPilot(g, attacker) ? kindWeight(g, target, blow.kinds) : 1;
  const felt = g.ecs.c.phantom.has(attacker) || blow.enemyScale === 0
    ? { ...blow, damage: 0, poise: 0, guard: 0 }
    : { ...blow, damage: Math.round(blow.damage * asSeat(g, attacker, () => damageScale(g, attacker, target) * relicScale(g, attacker, target) * might(g, attacker) * (isPilot(g, attacker) ? givenShare(g, target, blow.edge, blow.ranged) : 1)) * (blow.enemyScale ?? foeDamage(g, attacker)) * (h.ward ?? 1) * (foe ? 1 : baredWeight(g, target)) * coopTakes(g, target) * kin * brittle(g, target) * (foe && isPilot(g, target) ? asSeat(g, target, () => takenShare(g)) : 1)) }; // (a companion's blow weighs as the investigator's would: seats.ts; with one standing, the foes take less: coop)
  if (isPilot(g, target) && foe) {
    felt.damage = Math.min(felt.damage, Math.floor(h.max * BOSS.blowMost));
    felt.guard *= asSeat(g, target, () => spentShare(g));
  }
  if (fight && g.frame - (fight.interruptedAt ?? -Infinity) < BOSS.rearm) felt.interrupts = false; // a horror's wind-up broken is not broken again at once
  const { outcome, damage } = resolveHit(defender, felt, frontal);
  if (outcome === 'interrupted' && fight) fight.interruptedAt = g.frame;
  if (fight && isPilot(g, attacker) && !blow.ranged && !blow.lingering && (outcome === 'hit' || outcome === 'guardBreak')) countBlow(g, target);
  if (outcome === 'parried' && aa) startMove(aa, 'parried');
  if (outcome !== 'dodged' && blow.hitstop > 0) {
    const stop = blow.hitstop + (isPilot(g, attacker) && (outcome === 'kill' || outcome === 'riposte') ? IMPACT.finisher : 0) + (blow.keen && damage > 0 ? KEEN.hitstop : 0); // the moment a finishing blow lands hangs (round 20), and a critical strike
    if (aa && !from) aa.hitstop = stop;
    ta.hitstop = stop;
  }
  if (isPilot(g, target) && foe && (outcome === 'stagger' || outcome === 'riposte')) ward(g, target, ta.hitstop); // their hands taken: what follows passes them by (escape.ts)
  g.events.emit('Hit', { attacker, target, outcome, damage, ...(blow.lingering && { lingering: true }), ...(blow.held && { held: true }), ...(blow.wound && damage > 0 && { wound: true }), ...(blow.light && { light: true }), ...(blow.move && { move: blow.move }), ...(damage > 0 && { ...(blow.keen && { keen: true }), ...(blow.silver && { silver: true }), ...(kin !== 1 && { bite: kin > 1 ? 'weak' as const : 'turned' as const }) }) });
  if (outcome === 'kill') g.events.emit('Died', { entity: target, killer: creditOf(g, blow.credit ?? attacker), at: { ...tt.pos } }); // (a companion's or trap's kill is the host's: seats.ts)
  else if (felt.enemyScale !== 0 && LANDS.has(outcome) && !g.ecs.c.phantom.has(attacker)) {
    for (const what of [blow.carries, blow.wound]) if (what) load(g, target, blow.credit ?? attacker, what, 1, blow.lingering); // (each to its own gauge: several may fill, and hold, at once)
    if (h.hp <= 0) return 'kill'; // what it carried was the death of them (2027-01-02: whoever struck was told of a mere hit, and a grab took hold of the dead)
  }
  return outcome;
}

/** What of a blow has touched the body, so that what it carries is in the wound. */
const LANDS: ReadonlySet<HitOutcome> = new Set<HitOutcome>(['hit', 'stagger', 'riposte', 'interrupted', 'guardBreak']);

const SHOVE_FRAMES = 12;
const KNEE = COMBAT.knee;

/** Pushes a body `metres` straight away from `from`, over a few frames (movement.ts moves it). */
export function shove(g: Game, target: Entity, from: V3, metres: number): void {
  if (beyondReach(g, target) || awaitsIntroduction(g, target)) return;
  const p = g.ecs.c.transform.get(target)?.pos;
  if (!p || g.ecs.c.body.get(target)?.fixed) return;
  const [dx, dz] = [p.x - from.x, p.z - from.z];
  const d = Math.hypot(dx, dz) || 1;
  g.ecs.c.shove.set(target, { x: (dx / d) * (metres / SHOVE_FRAMES), z: (dz / d) * (metres / SHOVE_FRAMES), frames: SHOVE_FRAMES });
}

/**
 * A blow swung over a short body comes down to it (playtest round 7: a cane's slash at chest height
 * passed over the Zoogs, the Cat from Saturn and Brown Jenkin): the sweep drops to just under the
 * target's top, never below the attacker's knee.
 */
export function aimAt(g: Game, target: Entity, feet: number, s: V3): V3 {
  const top = (partsTop(g, target) ?? g.ecs.c.transform.get(target)!.pos.y + g.ecs.c.body.get(target)!.height) - 0.1; // (the top of its body as it is posed, where its parts are known)
  return s.y > top ? { ...s, y: Math.max(feet + KNEE, top) } : s;
}

/**
 * How near `t` a blow swung from `from` comes as its middle goes from `s0` to `s1`: the tip's own sweep, and for a long limb, a
 * thrust's whole line or a body struck only where its parts are (hurtParts.ts) the whole blade, from the hand out (a small body
 * stands inside the arc the tip draws). A blow that would pass over a body that lies low is brought down to the knee; so is one that passes over what of a horror lies before
 * him on the ground (2027-01-01: its ropes, its tail and its hem hold his feet off it now, solid.ts, and he stood at them and struck the air over them).
 */
export function bladeGap(g: Game, t: Entity, from: V3, hit: HitDef, s0: V3, s1: V3): ReturnType<typeof capsuleGap2> {
  const tip = capsuleGap2(g, t, aimAt(g, t, from.y, s0), aimAt(g, t, from.y, s1), hit.radius);
  if (!(hit.reach > COMBAT.limb || hit.thrust || partsTop(g, t) !== null)) return tip;
  const hand = { x: from.x, y: s1.y, z: from.z };
  const swept = capsuleGap2(g, t, aimAt(g, t, from.y, hand), aimAt(g, t, from.y, s1), hit.radius);
  const best = swept.gap2 < tip.gap2 ? swept : tip;
  if (best.gap2 <= (hit.radius + best.radius) ** 2 || !(liesLow(g, t) || g.ecs.c.body.get(t)?.solid)) return best;
  const knee = from.y + KNEE;
  return capsuleGap2(g, t, { ...hand, y: knee }, { ...s1, y: knee }, hit.radius);
}

export function meleeSystem(g: Game): void {
  const { actor, transform } = g.ecs.c;
  refreshStoops(g);
  for (const [id, a] of actor) {
    const hit = moveDef(a)?.hit;
    if (!hit || a.frozen || isAbsent(g, id) || !inWindow(hit.window, a.frame)) continue;
    const tr = transform.get(id)!;
    const n = hit.window[1] - hit.window[0];
    const k = a.frame - hit.window[0];
    if (heldBy(g, id)) continue; // (its hands are full: whoever stands beside the one it holds is neither struck nor taken, however often it worries back through its blow)
    if (k === 0) g.events.emit('Swung', { entity: id, at: { ...tr.pos }, yaw: tr.yaw });
    const s0 = hitCentre(tr.pos, tr.yaw, hit, k / n);
    const s1 = hitCentre(tr.pos, tr.yaw, hit, (k + 1) / n);
    for (const t of live(g, targetsOf(g, id))) {
      if (a.hits.has(t)) continue;
      const best = bladeGap(g, t, tr.pos, hit, s0, s1);
      if (best.gap2 > (hit.radius + best.radius) ** 2 || walled(g, id, t, s1.y)) continue; // (a wall stops the blow: it is tried again next frame, from where the swinger then stands)
      a.hits.add(t);
      const crit = backstab(g, id, t);
      const sharp = asSeat(g, id, () => edge(g, id));
      const keen = keenBlow(g, id, t); // a critical strike, by the weapon's own chance
      const kinds = asSeat(g, id, () => (isPilot(g, id) ? kindsOf(g.player.weapon, a.moves[a.move ?? '']) : undefined));
      const wound = asSeat(g, id, () => (isPilot(g, id) ? edgeWound(g, t, g.player.weapon, a.move ?? '', keen > 1 || crit) : undefined)); // what its edge opens, by chance
      const oil = asSeat(g, id, () => (isPilot(g, id) ? oilOn(g, a.moves[a.move ?? ''], keen > 1) : undefined)); // (and what is on the blade)
      const takes = mayHold(g, id, t); // a grab takes hold of them, and hurts them by its shares (grapple.ts)
      const blow: Blow = { ...hit, ...(kinds && { kinds }), ...(oil && { carries: oil }), ...(wound && { wound }), damage: hit.damage * sharp * best.damage * keen, poise: hit.poise * keen, edge: sharp, parryable: !hit.unblockable, interrupts: false, ...(crit && { critical: true }), ...(keen > 1 && { keen: true }) };
      const outcome = strike(g, id, t, takes ? shareOf(blow, firstShare(g, id)) : blow);
      if (takes && LANDS.has(outcome)) {
        seize(g, id, t);
        break;
      }
      if (hit.push && outcome !== 'dodged' && outcome !== 'parried') shove(g, t, tr.pos, hit.push);
      if (a.move === 'parried') break; // recoiled off a parry
    }
  }
}

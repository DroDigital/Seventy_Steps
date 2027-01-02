/**
 * Bleeding, poison, burning, freezing and delirium, on either side (2026-12-29; data/afflictions.ts, docs/AFFLICTIONS.md §2). A blow that
 * lands and carries one fills its gauge (`load`, called by combat.ts, and by a cry or a stare as it is heard: sanity.ts); full, it takes hold, and the
 * gauge is empty: something at once, and something for as long as it lasts, until it is cured or has run its course. One that is left alone runs off.
 * While one holds its gauge does not fill again, but for bleeding's (AILING.again). What a gauge holds (`fullOf`) is the body's own.
 *
 * On the investigator (a companion too) a burn is rolled out or put out in water, bleeding is closed and poison burned out by a dose of Reagent
 * (reagent.ts), delirium steadied by Laudanum (sanity.ts), and the cold driven off by any flame. Those who fight beside them are not afflicted:
 * they are the dream's own. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { AFFLICTION_IDS, AILING, GRIT, HARDENS, ON_FOES, ON_HIM, REMEDY, TEMPER, type AfflictionId, type Carried, type Stature } from '../data/afflictions';
import { DIFFICULTIES } from '../data/tuning';
import { startMove } from './actions';
import { temperOf } from './affinity';
import { isAbsent, isHorror, isSheltered, type Game } from './components';
import { loseSanity } from './sanity';
import { asSeat, creditOf, isPilot, pilotOf } from './seats';
import { inRain, inWater } from './wet';

/** One that has taken hold. */
export interface Holding {
  left: number; // frames of it left...
  total: number; // ...of this many
  by: Entity; // whose blow brought it on, and who is owed for a death by it
  beat: number; // frames to its next hurt
  due: number; // health it has yet to take of what its last beats came to, under a whole point
  strength: number; // what it does, against the common measure (TEMPER, the difficulty)
}

/** What a body carries of the five (the `ail` store): an entry only while there is something to tell. */
export interface Ailment {
  load: Partial<Record<AfflictionId, number>>; // 0 to what its gauge holds (fullOf)
  touched: Partial<Record<AfflictionId, number>>; // the frame of the last touch
  soaked: Partial<Record<AfflictionId, number>>; // ...and of the last from what lies on the ground or hangs in the air
  held: Partial<Record<AfflictionId, Holding>>;
  times: Partial<Record<AfflictionId, number>>; // how often each has held it (a foe hardens)
}

const SOAKED = 15; // frames within which two pools or two banks of the same thing load as one

/** Whether `kind` holds `id` now. */
export const holds = (g: Pick<Game, 'ecs'>, id: Entity, kind: AfflictionId): boolean => (g.ecs.c.ail.get(id)?.held[kind]?.left ?? 0) > 0;

export function statureOf(g: Game, id: Entity): Stature {
  if (isHorror(g, id)) return 'horror';
  return g.ecs.c.dread.get(id)?.tier === 'greater' ? 'greater' : 'lesser';
}

/** What `id`'s gauge of `kind` holds: at that much it takes hold. */
export function fullOf(g: Game, id: Entity, kind: AfflictionId): number {
  const pilot = pilotOf(g, id);
  if (pilot) {
    const by = GRIT.of[kind];
    const own = by === 'resolve' ? asSeat(g, id, () => g.mind.upgrades.resolve) : pilot.levels[by];
    return AILING.full + own * GRIT.own[by] + GRIT.any * (pilot.levels.vigour + pilot.levels.endurance + pilot.levels.might);
  }
  const steps = HARDENS[statureOf(g, id)];
  return AILING.full * steps[Math.min(steps.length - 1, g.ecs.c.ail.get(id)?.times[kind] ?? 0)];
}

/** Whether `id` can be afflicted at all: whoever is at the controls, and every foe that is a body. */
function sufferer(g: Game, id: Entity): boolean {
  const c = g.ecs.c;
  if (!c.health.has(id) || c.phantom.has(id) || c.dead.has(id) || (c.health.get(id)!.hp ?? 0) <= 0) return false;
  return isPilot(g, id) || c.combatant.get(id)?.faction === 'enemy';
}

/**
 * Loads what a touch carries on `id`; true when it takes hold by it. `weight`: the share of it that reached them (a cry behind a wall).
 * `soaks`: from what lies on the ground or hangs in the air, where two that overlap are not twice as bad.
 */
export function load(g: Game, id: Entity, by: Entity, what: Carried, weight = 1, soaks = false): boolean {
  if (what.load <= 0 || weight <= 0 || !sufferer(g, id)) return false;
  const pilot = pilotOf(g, id);
  if (pilot && (g.cutscene || isSheltered(g))) return false;
  if (what.kind === 'delirium' && pilot && pilot.steady > 0) return false; // Laudanum holds the mind
  if (holds(g, id, what.kind) && !AILING.again.includes(what.kind)) return false;
  if (what.kind === 'burn' && inWater(g, id)) return false;
  const temper = pilot ? 'plain' : temperOf(g, id, what.kind);
  if (temper === 'immune') return false;
  const { ail } = g.ecs.c;
  let a = ail.get(id);
  if (!a) ail.set(id, (a = { load: {}, touched: {}, soaked: {}, held: {}, times: {} }));
  if (soaks) {
    if (g.frame - (a.soaked[what.kind] ?? -Infinity) < SOAKED) return false; // (a blow between two of a pool's ticks costs the pool nothing)
    a.soaked[what.kind] = g.frame;
  }
  a.touched[what.kind] = g.frame;
  a.load[what.kind] = (a.load[what.kind] ?? 0) + what.load * weight * TEMPER[temper].load;
  if (a.load[what.kind]! < fullOf(g, id, what.kind)) return false;
  takeHold(g, id, by, what.kind, a, TEMPER[temper].effect);
  return true;
}

function takeHold(g: Game, id: Entity, by: Entity, kind: AfflictionId, a: Ailment, effect: number): void {
  const pilot = isPilot(g, id);
  const answer = AILING.answers[kind];
  if (answer) {
    if (a.held[answer]) end(g, id, answer, 'answered'); // fire and frost put each other out
    delete a.load[answer];
  }
  delete a.load[kind];
  if (!pilot) a.times[kind] = (a.times[kind] ?? 0) + 1;
  const frames = pilot ? ON_HIM[kind].frames : ON_FOES[kind].frames;
  const strength = effect * (pilot ? DIFFICULTIES[pilotOf(g, id)!.difficulty].foe : 1);
  a.held[kind] = { left: frames, total: frames, by, beat: AILING.beat, due: 0, strength };
  g.events.emit('Afflicted', { entity: id, by, kind });
  const max = g.ecs.c.health.get(id)!.max;
  if (pilot) {
    if (kind === 'delirium') asSeat(g, id, () => loseSanity(g, ON_HIM.delirium.mind * strength));
    hurt(g, id, by, kind, max * ON_HIM[kind].atOnce * strength);
    return;
  }
  const stature = statureOf(g, id);
  if (kind === 'delirium') return reel(g, id);
  if ((kind === 'burn' || kind === 'bleed') && stature !== 'horror') flinch(g, id);
  const atOnce = ON_FOES[kind].atOnce;
  if (atOnce) hurt(g, id, by, kind, max * atOnce[stature] * strength);
}

/** Out of its mind for a breath: an ordinary foe stands open to a critical blow; a horror's stance loses a third, and breaks if that was the last of it. */
function reel(g: Game, id: Entity): void {
  const { actor, poise, fight } = g.ecs.c;
  const [act, po] = [actor.get(id), poise.get(id)];
  if (!act || !po || act.move === 'death' || act.move === 'parried') return;
  if (fight.has(id)) {
    po.calm = 0;
    po.value -= po.max * ON_FOES.delirium.stance;
    if (po.value > 0) return;
    po.value = po.max;
    po.broken = true;
  }
  startMove(act, 'parried');
}

function flinch(g: Game, id: Entity): void {
  const act = g.ecs.c.actor.get(id);
  if (act && act.move !== 'death' && act.move !== 'parried' && act.moves.stagger) startMove(act, 'stagger');
}

/** Takes `amount` of health that is no blow: nothing guards against it, and nothing flinches at it. A death by it is owed to whoever brought it on. */
function hurt(g: Game, id: Entity, by: Entity, kind: AfflictionId, amount: number): void {
  const h = g.ecs.c.health.get(id)!;
  const act = g.ecs.c.actor.get(id);
  const damage = Math.round(amount * (h.ward ?? 1));
  if (damage <= 0 || h.hp <= 0) return;
  h.hp = Math.max(h.immortal ? 1 : h.floor ?? 0, h.hp - damage);
  h.calm = 0;
  g.events.emit('Ailed', { entity: id, by, kind, damage });
  if (h.hp > 0) return;
  if (act) startMove(act, 'death');
  g.events.emit('Hit', { attacker: by, target: id, outcome: 'kill', damage: 0, lingering: true });
  g.events.emit('Died', { entity: id, killer: creditOf(g, by), at: { ...g.ecs.c.transform.get(id)!.pos } });
}

function end(g: Game, id: Entity, kind: AfflictionId, how: 'cured' | 'answered' | 'over'): void {
  const a = g.ecs.c.ail.get(id);
  if (!a?.held[kind]) return;
  delete a.held[kind];
  g.events.emit('AfflictionEnded', { entity: id, kind, how });
}

/** Cures `id` of `kind`, and of what had begun to load; true when it held them. */
export function cure(g: Game, id: Entity, kind: AfflictionId): boolean {
  const a = g.ecs.c.ail.get(id);
  if (!a) return false;
  delete a.load[kind];
  const held = !!a.held[kind];
  end(g, id, kind, 'cured');
  return held;
}

/** `id` is rid of all that `remedy` cures. */
export function remedied(g: Game, id: Entity, remedy: (typeof REMEDY)[AfflictionId]): void {
  for (const kind of AFFLICTION_IDS) if (REMEDY[kind] === remedy) cure(g, id, kind);
}

/** Nothing of any of them is left on `id` (risen, rested, reset). */
export function clearAilments(g: Pick<Game, 'ecs'>, id: Entity): void {
  g.ecs.c.ail.delete(id);
}

/** The share of its pace `id` keeps: the cold's. */
export function paceOf(g: Game, id: Entity): number {
  if (!holds(g, id, 'frost')) return 1;
  if (isPilot(g, id)) return ON_HIM.frost.pace;
  return statureOf(g, id) === 'horror' ? 1 : ON_FOES.frost.pace;
}

/** The share of their breath one at the controls regains: the cold's. */
export const breathInFrost = (g: Game, id: Entity): number => (isPilot(g, id) && holds(g, id, 'frost') ? ON_HIM.frost.breath : 1);

/** What every blow into a foe that is freezing weighs. */
export function brittle(g: Game, id: Entity): number {
  if (isPilot(g, id) || !holds(g, id, 'frost')) return 1;
  return 1 + (ON_FOES.frost.taken[statureOf(g, id)] - 1) * (g.ecs.c.ail.get(id)!.held.frost!.strength);
}

/** Whether a flame is near enough to `id` to drive the cold off: burning oil underfoot or beside them, or a lamp, a torch or a fire they stand by. */
function warmed(g: Game, id: Entity): boolean {
  const p = g.ecs.c.transform.get(id)!.pos;
  for (const [e, h] of g.ecs.c.hazard) {
    if (!h.fire) continue;
    const at = g.ecs.c.transform.get(e)!.pos;
    if (Math.hypot(at.x - p.x, at.z - p.z) < h.radius + WARMTH && Math.abs(at.y - p.y) < 2) return true;
  }
  return (g.lit?.(p) ?? 0) >= HEARTH;
}
const WARMTH = 1.5; // metres from the edge of burning oil
const HEARTH = 0.7; // how lit the ground must be by a fire or a lamp (0..1): within a step or two of it

/** What wears one off the investigator before its time: a roll in the dirt, the rain and the water for a burn, a flame for the cold. */
function ease(g: Game, id: Entity, kind: AfflictionId, h: Holding): void {
  if (kind === 'burn') {
    const act = g.ecs.c.actor.get(id)!;
    if (act.move === 'roll' && act.frame === 1 && !act.frozen) {
      h.left = Math.floor(h.left * ON_HIM.burn.roll);
      if (h.left < ON_HIM.burn.out) h.left = 0;
    }
    if (inRain(g, id)) h.left -= ON_HIM.burn.rain - 1;
  } else if (kind === 'frost' && warmed(g, id)) h.left = 0;
}

/** One step of one that holds: its beat of hurt, what eases it, and its end. */
function run(g: Game, id: Entity, kind: AfflictionId, h: Holding, dt: number): void {
  const pilot = pilotOf(g, id);
  const health = g.ecs.c.health.get(id)!;
  h.left--;
  if (pilot) {
    ease(g, id, kind, h);
    if (kind === 'delirium') asSeat(g, id, () => loseSanity(g, ON_HIM.delirium.mindSecond * h.strength * dt));
  }
  if (kind === 'burn' && inWater(g, id)) h.left = 0;
  if (h.left > 0 && --h.beat <= 0) {
    h.beat = AILING.beat;
    const share = pilot ? hisShare(g, id, kind) : foeShare(g, id, kind);
    if (share > 0 && !(pilot && pilot.mended > 0)) { // (a dose of Reagent holds the body: no lingering hurt does it harm)
      h.due += health.max * share * h.strength * (AILING.beat / AILING.second);
      const whole = Math.floor(h.due);
      h.due -= whole;
      hurt(g, id, h.by, kind, whole);
    }
  }
  if (h.left <= 0 && health.hp > 0) end(g, id, kind, 'over');
}

/** Of the investigator's health, what `kind` takes a second now. */
function hisShare(g: Game, id: Entity, kind: AfflictionId): number {
  const act = g.ecs.c.actor.get(id)!;
  const hurried = kind === 'bleed' && (pilotOf(g, id)!.sprinting || act.move === 'roll' || act.move === 'backstep');
  return ON_HIM[kind].second * (hurried ? ON_HIM.bleed.hurried : 1);
}

/** Of a foe's health, what `kind` takes a second. */
function foeShare(g: Game, id: Entity, kind: AfflictionId): number {
  const def = ON_FOES[kind];
  return def.over ? def.over[statureOf(g, id)] / (def.frames / AILING.second) : 0;
}

export function afflictionSystem(g: Game, dt: number): void {
  if (g.cutscene) return;
  const { ail, health } = g.ecs.c;
  for (const [id, a] of ail) {
    if ((health.get(id)?.hp ?? 0) <= 0) {
      ail.delete(id);
      continue;
    }
    if (isAbsent(g, id) || (isPilot(g, id) && isSheltered(g))) continue;
    let left = false;
    for (const kind of AFFLICTION_IDS) {
      const h = a.held[kind];
      if (h) run(g, id, kind, h, dt);
      if ((health.get(id)?.hp ?? 0) <= 0) break;
      const was = a.load[kind];
      if (was && g.frame - (a.touched[kind] ?? 0) > AILING.calm) {
        a.load[kind] = was - AILING.fade * dt;
        if (a.load[kind]! <= 0) delete a.load[kind];
      }
      left ||= !!a.held[kind] || !!a.load[kind] || !!a.times[kind];
    }
    if (!left) ail.delete(id);
  }
}

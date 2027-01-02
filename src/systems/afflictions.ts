/**
 * Bleeding, poison, burning, freezing and delirium, on either side (2026-12-29; data/afflictions.ts, docs/AFFLICTIONS.md §2). A blow that
 * lands and carries one fills its gauge (`load`, called by combat.ts, and by a cry or a stare as it is heard: sanity.ts); full, it takes hold, and the
 * gauge is empty: something at once, and something for as long as it lasts, until it is cured or has run its course. One that is left alone runs off.
 * While one holds its gauge does not fill again, but for bleeding's (AILING.again). What a gauge holds (`fullOf`) is the body's own.
 *
 * What one that holds does wanes with what is left of it (`forceOf`), and so does what is seen of it (render/ailShown.ts). On the investigator (a companion too) every roll takes a piece of a fire off them; a dose of Reagent ends
 * all but delirium (reagent.ts), which Laudanum steadies (sanity.ts). The place has its say in them, on either side (data/afflictions.ts `EASES`, 2027-01-02): nothing catches fire in rain or in water, and what burns is put
 * out there; a flame drives the cold off, and the cold of a place fills their gauge by itself (cold.ts). Those who fight beside them are not afflicted: they are the dream's own. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { AFFLICTION_IDS, AILING, EASES, GRIT, HARDENS, ON_FOES, ON_HIM, REMEDY, TEMPER, WANES, type AfflictionId, type Carried, type Stature } from '../data/afflictions';
import { COLD } from '../data/placeAfflictions';
import { DIFFICULTIES } from '../data/tuning';
import { groundAt } from '../world/groundKind';
import { startMove } from './actions';
import { temperOf } from './affinity';
import { coldOn, warmthAt } from './cold';
import { isAbsent, isHorror, isSheltered, type Game } from './components';
import { loseSanity } from './sanity';
import { asSeat, creditOf, isPilot, pilotOf, standingPilots } from './seats';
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

/** How strongly one that holds does what it does, and is seen to: 1 as it takes hold, 0 as it ends. */
export const forceOf = (kind: AfflictionId, h: Pick<Holding, 'left' | 'total'>): number => Math.min(1, Math.max(0, h.left / h.total)) ** WANES[kind];

/** The same against its mean over the whole course, which is what the tables tell of. */
const weightOf = (kind: AfflictionId, h: Holding): number => forceOf(kind, h) * (1 + WANES[kind]);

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
  if (what.kind === 'burn' && (inWater(g, id) || inRain(g, id))) { // what is wet does not catch, whatever burns about it
    g.events.emit('Doused', { entity: id, by });
    return false;
  }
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
  const more = what.load * weight * TEMPER[temper].load;
  a.load[what.kind] = (a.load[what.kind] ?? 0) + more;
  const other = AILING.answers[what.kind];
  if (other && a.load[other]) { // a touch of fire warms, and one of frost cools
    a.load[other] = a.load[other]! - more;
    if (a.load[other]! <= 0) delete a.load[other];
  }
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

/** How strongly the cold has hold of `id`, against its mean: 0 where it has not. */
function chill(g: Game, id: Entity): number {
  const h = g.ecs.c.ail.get(id)?.held.frost;
  return h && h.left > 0 ? weightOf('frost', h) : 0;
}

/** The share of its pace `id` keeps: the cold's. It comes back as they thaw. */
export function paceOf(g: Game, id: Entity): number {
  const cold = chill(g, id);
  if (cold <= 0) return 1;
  if (isPilot(g, id)) return 1 - (1 - ON_HIM.frost.pace) * cold;
  return statureOf(g, id) === 'horror' ? 1 : 1 - (1 - ON_FOES.frost.pace) * cold;
}

/** The share of their breath one at the controls regains: the cold's. */
export const breathInFrost = (g: Game, id: Entity): number => (isPilot(g, id) ? 1 - (1 - ON_HIM.frost.breath) * chill(g, id) : 1);

/** What every blow into a foe that is freezing weighs. */
export function brittle(g: Game, id: Entity): number {
  if (isPilot(g, id) || !holds(g, id, 'frost')) return 1;
  return 1 + (ON_FOES.frost.taken[statureOf(g, id)] - 1) * g.ecs.c.ail.get(id)!.held.frost!.strength * chill(g, id);
}

/** Whether `id` begins a roll in this step. */
function rolls(g: Game, id: Entity): boolean {
  const act = g.ecs.c.actor.get(id);
  return act?.move === 'roll' && act.frame === 1 && !act.frozen;
}

/** The share of a fire's whole course that a roll takes off it here: more where the ground smothers it. */
function smothered(g: Game, id: Entity): number {
  const p = g.ecs.c.transform.get(id)!.pos;
  return SMOTHERS.has(groundAt(g, p.x, p.y, p.z)) ? ON_HIM.burn.smothers : ON_HIM.burn.roll;
}
const SMOTHERS: ReadonlySet<string> = new Set(['snow', 'mud', 'sand', 'water']);

/** Frames in which a course of `total` is over where it would last `seconds` at the most, for each frame that it does. */
const sooner = (total: number, seconds: number): number => total / (seconds * AILING.second);

/** What ends one before its time: a roll in the dirt, rain or water for a fire, a flame for the cold, and to stand still for a wound. */
function ease(g: Game, id: Entity, kind: AfflictionId, h: Holding): void {
  if (kind === 'burn') {
    if (isPilot(g, id) && rolls(g, id)) {
      h.left -= h.total * smothered(g, id);
      if (h.left < h.total * ON_HIM.burn.out) h.left = 0;
    }
    if (inWater(g, id)) h.left -= sooner(h.total, EASES.water.held);
    else if (inRain(g, id)) h.left -= sooner(h.total, EASES.rain.held) * (g.overworld!.weather.amount);
  } else if (kind === 'frost') {
    if (looks(g, id)) h.left -= EASES.every * sooner(h.total, EASES.fire.held) * warmthAt(g, id);
  } else if (kind === 'bleed' && isPilot(g, id) && stands(g, id)) h.left -= EASES.still - 1;
}

/** Whether this is one of the steps in which it is looked how warm and how light it is about `id`. */
const looks = (g: Game, id: Entity): boolean => (g.frame + id) % EASES.every === 0;

/** Whether `id` stands still: on their feet, and about nothing. */
function stands(g: Game, id: Entity): boolean {
  const [m, act] = [g.ecs.c.mover.get(id), g.ecs.c.actor.get(id)];
  return !!m && Math.hypot(m.vx, m.vz) < STILL && !act?.move;
}
const STILL = 0.4; // m/s

/** What the gauge of `kind` loses in this step: a little, once it has been left alone for a while, and more where the place or a roll takes it off. */
function runsOff(g: Game, id: Entity, kind: AfflictionId, a: Ailment, dt: number): number {
  const alone = g.frame - (a.touched[kind] ?? 0) > AILING.calm ? AILING.fade * dt : 0;
  if (kind === 'burn') {
    const rolled = isPilot(g, id) && rolls(g, id) ? fullOf(g, id, kind) * smothered(g, id) : 0;
    return alone + rolled + (inWater(g, id) ? EASES.water.load * dt : inRain(g, id) ? EASES.rain.load * dt : 0);
  }
  if (kind === 'frost' && looks(g, id)) return alone + EASES.every * EASES.fire.load * dt * warmthAt(g, id);
  if (kind === 'delirium' && alone > 0 && looks(g, id)) {
    const lit = Math.min(1, Math.max(0, g.lit?.(g.ecs.c.transform.get(id)!.pos) ?? 0));
    return alone * (1 + EASES.every * (EASES.light - 1) * lit);
  }
  return alone;
}

const loaded = (g: Game, id: Entity, kind: AfflictionId): number => g.ecs.c.ail.get(id)?.load[kind] ?? 0;

/** The cold of the place they are in creeps into whoever is at the controls. */
function creep(g: Game): void {
  if (g.frame % COLD.every !== 0) return;
  for (const id of standingPilots(g)) {
    if (pilotOf(g, id)!.mended > 0 || holds(g, id, 'burn') || (id === g.player.id && g.player.falling)) continue;
    const cold = coldOn(g, id);
    if (cold <= 0 || warmthAt(g, id) > 0) continue;
    const full = fullOf(g, id, 'frost');
    const was = loaded(g, id, 'frost') / full;
    load(g, id, id, { kind: 'frost', load: (cold * COLD.every) / AILING.second });
    if (was < COLD.felt && loaded(g, id, 'frost') / full >= COLD.felt) g.events.emit('Chilled', { entity: id });
  }
}

/** One step of one that holds: its beat of hurt, what eases it, and its end. */
function run(g: Game, id: Entity, kind: AfflictionId, h: Holding, dt: number): void {
  const pilot = pilotOf(g, id);
  const health = g.ecs.c.health.get(id)!;
  h.left--;
  ease(g, id, kind, h);
  const weight = weightOf(kind, h);
  if (pilot && kind === 'delirium') asSeat(g, id, () => loseSanity(g, ON_HIM.delirium.mindSecond * h.strength * weight * dt));
  if (h.left > 0 && --h.beat <= 0) {
    h.beat = AILING.beat;
    const share = pilot ? hisShare(g, id, kind) : foeShare(g, id, kind);
    if (share > 0 && !(pilot && pilot.mended > 0)) { // (a dose of Reagent holds the body: no lingering hurt does it harm)
      h.due += health.max * share * h.strength * weight * (AILING.beat / AILING.second);
      const whole = Math.floor(h.due);
      h.due -= whole;
      hurt(g, id, h.by, kind, whole);
    }
  }
  if (h.left <= 0 && health.hp > 0) end(g, id, kind, 'over');
}

/** Of the investigator's health, what `kind` takes a second, in the mean. */
function hisShare(g: Game, id: Entity, kind: AfflictionId): number {
  const act = g.ecs.c.actor.get(id)!;
  const hurried = kind === 'bleed' && (pilotOf(g, id)!.sprinting || act.move === 'roll' || act.move === 'backstep');
  return ON_HIM[kind].second * (hurried ? ON_HIM.bleed.hurried : 1);
}

/** Of a foe's health, what `kind` takes a second, in the mean. */
function foeShare(g: Game, id: Entity, kind: AfflictionId): number {
  const def = ON_FOES[kind];
  return def.over ? def.over[statureOf(g, id)] / (def.frames / AILING.second) : 0;
}

export function afflictionSystem(g: Game, dt: number): void {
  if (g.cutscene) return;
  creep(g);
  const { ail, health } = g.ecs.c;
  for (const [id, a] of ail) {
    if ((health.get(id)?.hp ?? 0) <= 0) {
      ail.delete(id);
      continue;
    }
    if (isAbsent(g, id) || (isPilot(g, id) && isSheltered(g)) || (id === g.player.id && g.player.falling)) continue; // (a fall has its own end, at whose lip what he had is left: falls.ts)
    let left = false;
    for (const kind of AFFLICTION_IDS) {
      const h = a.held[kind];
      if (h) run(g, id, kind, h, dt);
      if ((health.get(id)?.hp ?? 0) <= 0) break;
      if (a.load[kind]) {
        a.load[kind]! -= runsOff(g, id, kind, a, dt);
        if (a.load[kind]! <= 0) delete a.load[kind];
      }
      left ||= !!a.held[kind] || !!a.load[kind] || !!a.times[kind];
    }
    if (!left) ail.delete(id);
  }
}

/**
 * The trouble of whoever is in the investigator's care, their minute, and the hand (2026-12-29; docs/IN_YOUR_CARE.md 2.3; data/care.ts): the half of it
 * that is the same for all seven. What makes it worse is each one's own (careNight.ts for Zadok Allen): their scene says `worsen` for a step more,
 * `troubled` at every step in which the cause is still there, and `beginMinute` once the last step has been left as it was.
 *
 * Nobody is lost but here, and only so: the minute ran out while he was there (`careInDanger`), and no hand had been held out for its two seconds.
 * It runs at half its pace while something has him occupied, and not at all while a hand is on them. A hand always suffices, and what was done of it
 * is kept when a blow breaks it off. Either of two at one screen may give it. Pure: no Three.js, and no dice.
 */

import type { Entity } from '../core/ecs';
import { distXZ, yawOf } from '../core/geom';
import type { InputFrame } from '../core/input';
import { story } from '../core/i18n';
import { CARE } from '../data/care';
import { CARE_HARD } from '../data/careFoes';
import { careOf } from '../data/careFolk';
import type { Care, LostHow } from '../data/careFolk/types';
import { SIM } from '../data/tuning';
import { careFar, careInDanger, careStill, endCare, wakeCare } from './care';
import { dropHand, holdHand } from './careBeat';
import { tellCare } from './careWords';
import { isAbsent, type CareState, type Game } from './components';
import type { CareChange } from './gameEvents';
import { standingPilots } from './seats';

interface Course {
  cause: number; // the frame at which what troubles them was last there
  eased: number; // seconds toward a step that goes again
  whole: number; // seconds this minute had
  heard: 0 | 1 | 2; // how often they have been heard in it
  helped: number; // the frame at which a hand, or a blow, last put it right
}

const courses = new WeakMap<CareState, Course>();
const courseOf = (care: CareState): Course => courses.get(care) ?? courses.set(care, { cause: -Infinity, eased: 0, whole: 0, heard: 0, helped: -Infinity }).get(care)!;

const tellAll = (g: Game, change: CareChange): void => {
  const care = g.care!;
  g.events.emit('Care', { id: care.id, change, at: { ...g.ecs.c.transform.get(care.e)!.pos } });
};

const defOf = (care: CareState): Care => careOf(care.id)!;

/** Whether there is something about them that a hand would mend. */
export const wantsHand = (care: CareState | undefined): care is CareState => !!care && !care.over && (care.trouble > 0 || care.minute !== null);

/** One step worse, and its sign is seen or heard. False where it cannot get worse by a step: it is their last one, their minute, a pause, or a hand is on them. */
export function worsen(g: Game): boolean {
  const care = g.care;
  if (!care || !careInDanger(g) || care.minute !== null || care.held) return false;
  const { trouble } = defOf(care);
  if (care.trouble >= trouble.steps) return false;
  care.trouble++;
  const course = courseOf(care);
  [course.cause, course.eased] = [g.frame, 0];
  tellCare(g, defOf(care), trouble.signs[care.trouble - 1]!, true);
  tellAll(g, 'trouble');
  return true;
}

/** What troubles them is still there at this step: nothing of it goes again by itself. */
export function troubled(g: Game): void {
  if (g.care) courseOf(g.care).cause = g.frame;
}

/** It has come to that. The first time on a stretch it is a whole minute, then three quarters, then half of one. */
export function beginMinute(g: Game): void {
  const care = g.care;
  if (!care || care.over || care.minute !== null) return;
  const whole = [CARE.minute, CARE.minuteAgain][care.spent] ?? CARE.minuteLeast;
  Object.assign(care, { minute: whole, spent: care.spent + 1, hand: 0, trouble: defOf(care).trouble.steps });
  Object.assign(courseOf(care), { whole, heard: 0, cause: g.frame, eased: 0 });
  dropHand(g);
  tellAll(g, 'minute');
}

/** How much of their minute is left, 1 to 0; null when it is not that. */
export function minuteLeft(g: Game): number | null {
  const care = g.care;
  if (!care || care.over || care.minute === null) return null;
  return Math.max(0, care.minute / (courseOf(care).whole || CARE.minute));
}

/** All is well with them again: a hand has been held out, or whoever had hold of them has let go. */
export function mend(g: Game): void {
  const care = g.care;
  if (!wantsHand(care)) return;
  Object.assign(care, { trouble: 0, minute: null, hand: 0 });
  delete care.drawn;
  const course = courseOf(care);
  [course.helped, course.eased] = [g.frame, 0];
  dropHand(g);
  if (defOf(care).says.held) tellCare(g, defOf(care), 'held', true);
  tellAll(g, 'held');
}

/** The frame at which it was last put right. */
export const mendedAt = (g: Game): number => (g.care ? courseOf(g.care).helped : -Infinity);

/** Whether something is after either of the two at the screen, close by: they have their hands full. */
export function occupied(g: Game): boolean {
  const c = g.ecs.c;
  const pilots = standingPilots(g);
  for (const [id, br] of c.brain) {
    if (br.state !== 'engage' || br.target === null || !pilots.includes(br.target) || isAbsent(g, id)) continue;
    if (distXZ(c.transform.get(id)!.pos, c.transform.get(br.target)!.pos) <= CARE_HARD.fights) return true;
  }
  return false;
}

/** What he did in their last minute. */
function howOf(g: Game, care: CareState): LostHow {
  if (care.hand >= CARE_HARD.tried) return 'tried';
  return careFar(g) > CARE_HARD.away ? 'away' : 'near';
}

/** One step of it (care's own step, careScenes.ts). */
export function careTroubleStep(g: Game, dt: number): void {
  const care = g.care;
  if (!wantsHand(care) || !careInDanger(g) || care.held) return;
  const def = defOf(care);
  const course = courseOf(care);
  if (care.minute === null) {
    if (course.cause >= g.frame - 2) return;
    course.eased += dt;
    if (course.eased < def.trouble.eases) return;
    course.eased = 0;
    care.trouble--;
    if (care.trouble === 0) care.hand = 0;
    return;
  }
  care.minute -= dt * (occupied(g) ? CARE.pressed : 1);
  care.how = howOf(g, care);
  const left = care.minute / course.whole;
  const heard = left <= CARE_HARD.late ? 2 : left <= CARE_HARD.half ? 1 : 0;
  if (heard > course.heard) {
    course.heard = heard;
    tellCare(g, def, heard === 1 ? def.trouble.minute.half : def.trouble.minute.late, true);
    tellAll(g, heard === 1 ? 'half' : 'late');
  }
  if (care.minute <= 0) endCare(g, 'lost', care.how);
}

// --- the hand ----------------------------------------------------------------------------------------------------------------------------------

/** Whether `by` could hold out a hand to them now: near enough, on his feet and with nothing else in it. */
export function canReach(g: Game, by: Entity): boolean {
  const care = g.care;
  if (!wantsHand(care)) return false;
  const still = careStill(g);
  if (still !== null && still !== 'asleep') return false;
  const c = g.ecs.c;
  const [a, me, them] = [c.actor.get(by), c.transform.get(by)?.pos, c.transform.get(care.e)?.pos];
  if (!a || !me || !them || a.move !== null || (c.health.get(by)?.hp ?? 0) <= 0) return false;
  return distXZ(me, them) <= CARE.handReach && Math.abs(me.y - them.y) <= 2;
}

/** Whether a hand can be held out now by one of the two who play, or is: the press says so (ui/prompts.ts). */
export const handOut = (g: Game): boolean => !!g.care && !g.care.over && standingPilots(g).some((id) => canReach(g, id) || g.care!.held?.by === id);

/** What the press says, while a hand is offered: 'Take his arm'. */
export function handWords(g: Game): string | null {
  const care = g.care;
  if (!wantsHand(care)) return null;
  const def = defOf(care);
  return story(def.reads[def.trouble.hand] ?? '');
}

/** The button is held beside them by one of the two: he goes down to them, and holds on. The button is spent on that (no sign, door or thing behind takes it). Returns the input the rest of the step reads. */
export function careHandStep(g: Game, input: InputFrame): InputFrame {
  const care = g.care;
  if (!care) return input;
  const host = g.coop?.host ?? g.player;
  const mate = g.coop?.seat;
  const one = input.held.interact && canReach(g, host.id) ? host : mate && g.coop!.input.held.interact && standingPilots(g).includes(mate.id) && canReach(g, mate.id) ? mate : null;
  if (!one) {
    dropHand(g);
    return input;
  }
  if (care.asleep) wakeCare(g); // (a hand wakes it as a word does)
  const kind = care.minute !== null || defOf(care).mode === 'stays' ? 'hand' : 'arm'; // (whoever is on his feet still is taken by the arm)
  const [me, at, mover] = [g.ecs.c.transform.get(one.id)!.pos, g.ecs.c.transform.get(care.e)!.pos, g.ecs.c.mover.get(one.id)];
  if (mover) { // he turns to them, and comes near enough that the hand lies on them (he kneels by himself: render/careHand.ts)
    const d = distXZ(me, at);
    const pace = d > (kind === 'hand' ? CARE_HARD.kneels : CARE_HARD.takes) + 0.04 ? CARE_HARD.nearer / d : 0;
    Object.assign(mover, { vx: (at.x - me.x) * pace, vz: (at.z - me.z) * pace, face: yawOf(at.x - me.x, at.z - me.z) });
  }
  holdHand(g, one.id, kind);
  care.hand += 1 / SIM.hz;
  if (care.hand >= CARE.hand) mend(g);
  return one === host ? { ...input, pressed: { ...input.pressed, interact: false }, held: { ...input.held, interact: false } } : input;
}


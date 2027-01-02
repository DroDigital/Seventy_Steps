/**
 * What the two roads give and what they take, in one place (2027-01-02; docs/OUTSIDENESS.md 7.2, 8.2): the Tall Man's (`taint`, data/outside.ts) and the one that is counted in those he
 * stood by (`favour`, data/standing.ts). Whatever asks how an Elder Sign mends, who hears him, what a trader wants or what a blow weighs asks it here, and every answer takes both roads in
 * one line, so that nobody can build the one without the other. The numbers are those two tables' and stand nowhere else. On neither road every one of these is the number that changes
 * nothing, and without a land to walk in (the arena, the bestiary) nobody is on either (tests/nobodysMan.test.ts holds both).
 *
 * It is the host who is on a road, and nobody beside him at the screen: a companion strikes, is struck and is seen as anybody is.
 * What has a course of its own is in files of its own: what lies hidden (lowNote.ts), the edge of his light (edgeOfLight.ts), who is brought home (broughtHome.ts), what is put by for him
 * (putBy.ts) and who waits by a road (waitsForHim.ts). Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { ATTACKS } from '../data/attacks';
import { WOUNDS } from '../data/outside';
import { SANITY, SIM } from '../data/tuning';
import type { Game } from './components';
import { taint } from './outsideness';
import { hostId } from './seats';
import { favour } from './standing';

/** (Whoever asks with less than the whole game in hand has its land in it, or is on no road.) */
type Asked = Pick<Game, 'overworld'>;
const kept = (g: Asked): Game => g as Game;

// --- I ----------------------------------------------------------------------------------------------------------------------------------------

/** How much of the mind an Elder Sign mends, of 100: a little less for whoever has told nobody, until he does. */
export const restMends = (g: Asked): number => SANITY.max * Math.min(taint(g, 'rest'), favour(kept(g), 'rest'));

/** Metres within which what lies hidden gives its low note: none for whoever has told the truth and is among people again. */
export const noteReach = (g: Asked): number => (favour(kept(g), 'knack') ? taint(g, 'knack') : 0);

// --- II ---------------------------------------------------------------------------------------------------------------------------------------

/** How much farther he is heard. */
export const heardFarther = (g: Game): number => (g.player.id === hostId(g) ? taint(g, 'heard') : 1);

/** ...and seen, in the dark and by his own light: whoever asks has seen to both. */
export const seenFarther = (g: Game, who: Entity): number => (who === hostId(g) ? favour(g, 'seen') : 1);

// --- III --------------------------------------------------------------------------------------------------------------------------------------

/** How much faster, or slower, lamplight mends the mind. */
export const lampMends = (g: Asked): number => taint(g, 'lamp') * favour(kept(g), 'lamp');

/** How much more of the mind what horrifies takes. */
export const horrifies = (g: Asked): number => favour(kept(g), 'dread');

interface Firm {
  spent: boolean; // he has stood one blow of this fight already
  quiet: number; // frames since he was last in one
}
const firm = new WeakMap<Game, Firm>();
const firmOf = (g: Game): Firm => firm.get(g) ?? (firm.set(g, { spent: false, quiet: 0 }), firm.get(g)!);

/** What a foe's blow leaves of his poise: the first of a fight that would take him off his feet does not, and the next has less to do. */
export function standsFirm(g: Game, target: Entity, blow: number): number {
  if (target !== hostId(g) || !taint(g, 'steady')) return blow;
  const has = g.ecs.c.poise.get(target);
  const f = firmOf(g);
  if (!has || f.spent || blow < has.value || (has.grace ?? 0) > 0) return blow;
  f.spent = true;
  f.quiet = 0;
  return Math.max(0, has.value - 1);
}

// --- IV ---------------------------------------------------------------------------------------------------------------------------------------

/** What traders ask of him. */
export const askedOf = (g: Asked): number => taint(g, 'prices') * favour(kept(g), 'prices');

/** What a dose of the Reagent does, taken with `hp` of `max`: it was made for a body of our sort. */
export const doseHelps = (g: Game, hp: number, max: number): number => (g.player.id === hostId(g) && hp > max * WOUNDS.half ? taint(g, 'dose') : 1);

// --- V ----------------------------------------------------------------------------------------------------------------------------------------

/** Whether a creature's blow is of fire: one of its own that says so, or any that is drawn as flame. */
export function ofFire(move: string | null | undefined): boolean {
  const a = move ? ATTACKS[move as keyof typeof ATTACKS] : undefined;
  return !!a && (!!a.fire || a.marks?.look === 'flame');
}

/** What a blow of his weighs (not what a limb of his does of itself, nor what the lantern burns), and what one weighs that he takes. */
export function weighs(g: Game, attacker: Entity, target: Entity, blow: { limb?: true; light?: boolean; fire?: boolean; move?: string }): number {
  const me = hostId(g);
  const his = attacker === me && target !== me && !blow.limb && !blow.light && !(g.coop?.host ?? g.player).helm; // (nor what the ship does that he steers)
  const gives = his ? taint(g, 'force') : 1;
  if (target !== me) return gives;
  const fire = blow.fire || ofFire(blow.move ?? g.ecs.c.actor.get(attacker)?.move) ? taint(g, 'fire') : 1;
  return gives * taint(g, 'hurt') * fire;
}

/** Whether a blow of his from behind has the weight of one: whoever clears his throat first has given that away. */
export const fromBehind = (g: Game, attacker: Entity): boolean => attacker !== hostId(g) || !favour(g, 'throat');

// --- each step --------------------------------------------------------------------------------------------------------------------------------

/** Wounds close of themselves, up to so much of the whole and no further, once nothing has hunted him for a while. `calm`: no fight is near. */
function close(g: Game, calm: () => boolean, dt: number): void {
  const most = taint(g, 'mends');
  const h = g.ecs.c.health.get(hostId(g));
  if (!most || !h || h.hp <= 0 || h.hp >= h.max * most || g.cutscene || !calm()) return;
  h.hp = Math.min(h.max * most, h.hp + h.max * WOUNDS.rate * dt);
}

/** What has to be seen to in each step (vitals.ts, with the breath and the poise): `calm` is asked only where there is something to be seen to. */
export function roadsInBody(g: Game, calm: () => boolean, dt: number): void {
  if (!g.overworld) return;
  close(g, calm, dt);
  const f = firm.get(g);
  if (!f?.spent) return;
  f.quiet = calm() ? f.quiet + 1 : 0;
  if (f.quiet >= WOUNDS.fight * SIM.hz) f.spent = false;
}

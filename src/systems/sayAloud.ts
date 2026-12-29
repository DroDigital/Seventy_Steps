/**
 * What is said aloud where somebody stood, when there is nobody to say it to (2026-12-29; docs/OUTSIDENESS.md 3.3: "If they are gone or will not
 * open, it can be said aloud where they stood"; docs/IN_YOUR_CARE.md 3.3). It takes back a deed as a word with them would: the line in the book is
 * struck through, and it weighs nothing. It is had for every deed that was somebody's hurt, whoever it was, for as long as they are nowhere to be
 * found in a land one can go to; and for a loss, or a giving up, wherever nobody had sent one, or whoever had is gone, or has no ear for it.
 *
 * It is one press at the spot, and an act of the body like any other of the hand's (laying.ts): he goes down on one knee where they stood, and
 * says the line that stands in the book, and no more; to one of the lost, the words that are written for them (data/careFolk/ `back.true`: nobody is there
 * for whom a kinder one would be kind). Beside it, at the same places, is what one of the lost has left behind, to be taken up and brought to
 * whoever had sent one (data/asks/careBack.ts). Pure: no Three.js.
 */

import { distXZ, type XZ } from '../core/geom';
import { asksOf } from '../data/asks';
import { CARES, careOf } from '../data/careFolk';
import type { CareId } from '../data/careFolk/types';
import { careOfDeed, DEEDS } from '../data/deeds';
import { ERRANDS } from '../data/errands';
import { npcDef } from '../data/npcs';
import { placePerson } from '../data/placePeople';
import { shutIn } from '../data/shutIns';
import { unmarked } from '../data/speech';
import { personSpots } from '../world/personAt';
import { isAway, isLost } from './careKept';
import { spotAt } from './careWalk';
import type { Game } from './components';
import { hasErrand, takeErrand } from './errands';
import { speakerPlace } from './npcs';
import { foundIn, landOpen } from './offers';
import { canTurn, isDone, isTurned, lineOf, toldNow, turn } from './outsideness';

/** Something to be said aloud, and where. */
export interface Aloud {
  deed: string;
  at: XZ;
}

/** What one of the lost has left, and where it lies. */
export interface Left {
  thing: string; // data/errands.ts
  at: XZ;
}

const APART = 1; // metres between two places of the same person that are two

/** The deeds done to somebody and not turned: worked out again only when something was told. */
const kept = new WeakMap<Game, { token: object; deeds: readonly string[] }>();
function hurts(g: Game): readonly string[] {
  const token = toldNow(g);
  const was = kept.get(g);
  if (was?.token === token) return was.deeds;
  const deeds = Object.keys(DEEDS).filter((id) => DEEDS[id]!.about !== undefined && isDone(g, id) && !isTurned(g, id));
  kept.set(g, { token, deeds });
  return deeds;
}

/** Where the lost were last, or what they left lies. */
function lostAt(id: CareId): XZ | null {
  const care = careOf(id);
  const at = care?.lost.at ?? care?.end;
  const spot = at && spotAt(at);
  return spot ? { x: spot.x, z: spot.z } : null;
}

/** Every place where somebody has stood: at their sign, at their door, or at whichever of their places. */
function stoodAt(who: string): XZ[] {
  const spots = placePerson(who) ? personSpots(who) : [speakerPlace(who)];
  const all = spots.flatMap((s) => (s ? [{ x: s.x, z: s.z }] : []));
  return all.filter((a, i) => all.findIndex((b) => distXZ(a, b) < APART) === i);
}

/** Whether somebody is nowhere to be found: lost, or gone away; and not only in a land that one cannot go to yet. */
function nowhere(g: Game, who: string): boolean {
  if (isAway(g, who)) return true;
  const place = placePerson(who);
  if (place) return landOpen(g, place.region) && foundIn(g, who) === null;
  return !shutIn(who) && !npcDef(who); // (the fifteen and those behind the doors are where they are)
}

/** Whether whoever had sent one after somebody lost could be told of it: they are there, and there are words for it. */
const canBeTold = (g: Game, about: string, deed: string): boolean => !nowhere(g, about) && !!asksOf(about)?.inquiries.some((q) => q.turn === deed);

/** All that can be said aloud now. */
export function aloudNow(g: Game): Aloud[] {
  return hurts(g).flatMap((deed): Aloud[] => {
    if (!canTurn(g, deed)) return [];
    const about = DEEDS[deed]!.about!;
    const care = careOfDeed(deed)?.id;
    if (!care) return nowhere(g, about) ? stoodAt(about).map((at) => ({ deed, at })) : [];
    if (about !== care && canBeTold(g, about, deed)) return [];
    const at = lostAt(care);
    return at ? [{ deed, at }] : stoodAt(care).map((x) => ({ deed, at: x }));
  });
}

/** What the lost have left for whoever had sent one, not taken up yet. */
export function leftNow(g: Game): Left[] {
  return CARES.flatMap((c): Left[] => {
    if (!c.sender || !isLost(g, c.id) || !ERRANDS[c.lost.leaves] || hasErrand(g, c.lost.leaves)) return [];
    const at = lostAt(c.id);
    return at ? [{ thing: c.lost.leaves, at }] : [];
  });
}

/** What he says there: to one of the lost whom nobody had sent him after, the true words that are written for them, and what is seen after it; of everything else the line that stands in the book, and no more. */
function aloudWords(g: Game, deed: string): { words: string; then?: string } {
  const of = careOfDeed(deed);
  const care = of && careOf(of.id);
  const back = care && !care.sender ? (of.how === 'gave' ? care.gave?.back : care.lost.back?.true) : undefined;
  return back ? { words: back.say, ...(back.then[0] && { then: unmarked(back.then[0]) }) } : { words: lineOf(g, deed) };
}

/** Says it. */
export function sayAloud(g: Game, x: Aloud): boolean {
  const said = aloudWords(g, x.deed);
  if (!turn(g, x.deed)) return false;
  g.events.emit('SaidAloud', { deed: x.deed, ...said, at: { x: x.at.x, y: g.world.ground(x.at.x, x.at.z), z: x.at.z } });
  return true;
}

/** Takes up what was left. */
export const takeLeft = (g: Game, x: Left): boolean => takeErrand(g, x.thing);

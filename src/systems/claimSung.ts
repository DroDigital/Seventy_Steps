/**
 * What is sung in the nights after (docs/OUTSIDENESS.md 4.6, 8.5; the thing itself: claim.ts). For each of the first four seals that break, the point in the southeast opens once more, as
 * soon as he stands under an open sky and is out of any fight, and a couplet is sung, whose words he understands now. For each of the first four steps that bring him nearer to the
 * tall man it is the first line alone, every time by fewer voices and from nearer by. Whoever is counted among those he stood by does not hear a couplet to its end: somebody makes a noise
 * through the second line (`hushSong`), and what is kept then is that line's silence, and who made it. Either way a page is written. Broken off by a fight or a door, it is sung another time.
 * The last couplet is never sung. The flutes of the Court have piped that tune all the time (data/courtPiping.ts); when he who sleeps there sleeps again they have stopped, and then, as soon as
 * it has been still about the investigator for a little while, one of them begins again, for him alone, and has the two lines that were wanting (`court`).
 * Once an ending has been told nothing is sung any more, whoever walks on in the dream: with the seal it has stopped, and the other two were his answer to it (2027-01-02).
 * What it looks like: render/claimNight.ts; what is heard: render/audio/claimVoice.ts. Pure: no Three.js.
 */

import { RHYME } from '../data/claimSong';
import { CLAIM_AGAIN, type ClaimAgain } from '../data/claimNights';
import { drownedKey, stepSungKey, sungAtKey, sungKey } from '../data/outsideKeys';
import { SIM } from '../data/tuning';
import { inDungeon } from '../world/terrain';
import { coveredAt } from '../world/openings';
import { COURT_LAND, NIGHT_LANDS } from './claimLands';
import { justCame } from './influenceState';
import { speechless } from './claimStill';
import type { Game } from './components';
import { courtOpen, ended } from './endings';
import { claimed, outsideStage } from './outsideness';
import { sealsBroken } from './sealCount';
import { hostId } from './seats';
import { fighting, inPlay } from './stirClock';
import { heardCouplet } from './sungPage';

/** It is being sung now. */
export interface Singing {
  what: ClaimAgain;
  n: number; // which couplet, or which step: 1 to 4; at the Court 5
  t: number; // seconds into it
  drowned: string | null; // whose noise is over it
}

export const SUNG_WHEN = {
  calm: 14, // seconds under an open sky, in no fight and with nobody talking, before one begins...
  apart: 150, // ...and since the last
  comes: 8, // seconds before it begins from which it can be heard to come: the crickets draw in about him (data/claimHush.ts `COMES`)
  looks: 30, // frames between two times it is asked
  couplets: 4, // the fifth is piped at the Court, and nowhere else...
  last: 5,
  still: 13, // ...once they have all been still there for so many seconds (what is heard as he sinks back lasts for ten of them: data/places/arenas.ts)
  steps: 4, // at the last stage there is nothing to hear any more
} as const;

interface Watch {
  calm: number;
  since: number; // seconds since the last was sung
  waits: boolean; // there is one to be sung, and nothing between it and him but these seconds
  sent: { what: ClaimAgain; n: number } | null; // one somebody has sent for (`singNow`)
}
const watches = new WeakMap<Game, Watch>();
const watchOf = (g: Game): Watch => watches.get(g) ?? (watches.set(g, { calm: 0, since: SUNG_WHEN.apart, waits: false, sent: null }), watches.get(g)!);

/** When the second line of a couplet begins, and when its last word is out (seconds). Whoever makes a noise makes it between the two. */
export const SECOND_LINE: readonly [number, number] = [CLAIM_AGAIN.seal.sings + 12 * CLAIM_AGAIN.seal.beat, CLAIM_AGAIN.seal.sings + 24 * CLAIM_AGAIN.seal.beat];

/** ...and of any of them: once that is out it has been heard, whatever comes then. */
export const lastWordOf = (what: ClaimAgain): number => CLAIM_AGAIN[what].sings + 12 * CLAIM_AGAIN[what].lines.length * CLAIM_AGAIN[what].beat;

/** Whether he is at the Court, and all of it is asleep. */
export const courtSleeps = (g: Game): boolean => courtOpen(g) && g.overworld?.region === COURT_LAND;
/** ...and the last two lines are wanting still to whoever has heard the others: until he has them nothing else makes music there (render/courtPiping.ts). */
export const wantsLast = (g: Game): boolean => courtSleeps(g) && claimed(g) && !ended(g) && !heardCouplet(g, SUNG_WHEN.last);

/** What is to be sung next, or null: a step's line first, then the couplets in their order; and at the Court the last. */
export function nextSong(g: Game): { what: ClaimAgain; n: number } | null {
  const ow = g.overworld;
  if (!ow || !claimed(g) || ended(g)) return null;
  if (courtSleeps(g)) return wantsLast(g) ? { what: 'court', n: SUNG_WHEN.last } : null;
  const stage = outsideStage(g);
  if (stage >= 1 && stage <= SUNG_WHEN.steps && !ow.told.has(stepSungKey(stage))) return { what: 'step', n: stage };
  const seals = Math.min(SUNG_WHEN.couplets, sealsBroken(g));
  for (let n = 1; n <= seals; n++) if (!heardCouplet(g, n)) return { what: 'seal', n };
  return null;
}

/** Whether he can hear one: there is a night sky over him (or he is at the Court, and it sleeps), and nobody and nothing that has him. */
function hears(g: Game): boolean {
  const { pos } = g.ecs.c.transform.get(hostId(g))!;
  const [sky, court] = [NIGHT_LANDS.includes(g.overworld!.region ?? ''), courtSleeps(g)];
  return (sky || court) && inPlay(g) && !g.sheltered && !inDungeon(pos.x, pos.z) && (court || !coveredAt(pos.x, pos.y + 1, pos.z)) && !fighting(g, pos);
}

/** It is over: what was heard of it is kept. `by`: whose noise was over it; null: it was broken off, and is sung another time. */
function end(g: Game, now: Singing, by: string | null, whole: boolean): void {
  const ow = g.overworld!;
  ow.singing = undefined;
  Object.assign(watchOf(g), { calm: 0, since: whole || by !== null ? 0 : SUNG_WHEN.apart - 45, waits: false });
  if (!whole && by === null) return;
  if (now.what === 'step') for (let n = 1; n <= now.n; n++) ow.told.add(stepSungKey(n)); // (two taken at once: the nearer one is heard)
  else {
    ow.told.add(by === null ? sungKey(now.n) : drownedKey(now.n, by));
    ow.told.add(sungAtKey(now.n, ow.region ?? ''));
  }
  g.events.emit('SungThrough', { what: now.what, n: now.n, by });
}

/** Seconds since anything was last sung. */
export const sungSince = (g: Game): number => (g.overworld?.singing ? 0 : watches.get(g)?.since ?? Infinity);

/** Every step. */
export function songSystem(g: Game): void {
  const ow = g.overworld;
  if (!ow) return;
  const now = ow.singing;
  if (now) {
    now.t += 1 / SIM.hz;
    if (now.drowned === null && now.t < lastWordOf(now.what) && !hears(g)) {
      g.events.emit('SungCut', { by: null });
      return end(g, now, null, false);
    }
    if (now.t >= CLAIM_AGAIN[now.what].seconds) end(g, now, now.drowned, now.drowned === null);
    return;
  }
  const w = watchOf(g);
  w.since = speechless(g) ? 0 : w.since + 1 / SIM.hz; // (after the night itself nothing is said, and nothing sung, for as long as between two songs)
  if (g.frame % SUNG_WHEN.looks !== 0) return;
  w.calm = hears(g) ? w.calm + SUNG_WHEN.looks / SIM.hz : 0;
  if (w.calm === 0) w.sent = null;
  const court = courtSleeps(g); // (there it has nothing to do with what was sung or said elsewhere, and there are no crickets to draw in)
  const next = w.calm > 0 && (court || !justCame(g)) ? w.sent ?? nextSong(g) : null; // (nor within the minute of a word in his head: influenceState.ts)
  w.waits = next !== null && !court;
  if (next && (court ? w.calm >= SUNG_WHEN.still : w.calm >= SUNG_WHEN.calm && w.since >= SUNG_WHEN.apart)) sing(g, next);
}

/** Seconds since the next one set out for him, or -1: it is not sung yet, and can be heard to come (render/claimQuiet.ts). */
export function songNears(g: Game): number {
  const w = watches.get(g);
  if (!w?.waits || g.overworld?.singing) return -1;
  const left = Math.max(SUNG_WHEN.calm - w.calm - (g.frame % SUNG_WHEN.looks) / SIM.hz, SUNG_WHEN.apart - w.since);
  return left > SUNG_WHEN.comes ? -1 : SUNG_WHEN.comes - Math.max(0, left);
}

function sing(g: Game, next: { what: ClaimAgain; n: number }): void {
  g.overworld!.singing = { ...next, t: 0, drowned: null };
  watchOf(g).sent = null;
  g.events.emit('Sung', { ...next, lines: next.what === 'step' ? [RHYME[0]![0]] : RHYME[next.n - 1]!, seconds: CLAIM_AGAIN[next.what].seconds });
}

/**
 * Somebody makes a noise over it (render/company, systems/company.ts): the voices go under it, and the sky closes. `by` says who, and stands in the margin of the page in place of the line
 * (data/claimPage.ts `DROWNED_BY`). False where nothing is being sung, or its last word is out already: then it was heard. Nobody makes a noise
 * at the Court.
 */
export function hushSong(g: Game, by: string): boolean {
  const now = g.overworld?.singing;
  if (!now || now.what === 'court' || now.drowned !== null || now.t >= lastWordOf(now.what)) return false;
  now.drowned = by;
  g.events.emit('SungCut', { by });
  return true;
}

/** One is sung now, for whoever builds or shows it (developerCommands.ts): the next that is due, or the one that is named; or (`soon`) it sets out now, and is heard to come first. False where there is no open sky over him. At the Court, once it sleeps, it is the last. */
export function singNow(g: Game, n = 0, soon = false): boolean {
  const ow = g.overworld;
  if (!ow || ow.singing || !hears(g)) return false;
  if (courtSleeps(g)) return sing(g, { what: 'court', n: SUNG_WHEN.last }), true;
  const one = n ? { what: 'seal' as const, n } : nextSong(g) ?? { what: 'seal' as const, n: 1 };
  if (soon) Object.assign(watchOf(g), { sent: one, waits: true, calm: SUNG_WHEN.calm - SUNG_WHEN.comes, since: SUNG_WHEN.apart });
  else sing(g, one);
  return true;
}

/** Seconds into the couplet that is being sung, or null: whoever makes a noise against it waits for its second line (`SECOND_LINE`). */
export const coupletAt = (g: Game): number | null => (g.overworld?.singing?.what === 'seal' && g.overworld.singing.drowned === null ? g.overworld.singing.t : null);

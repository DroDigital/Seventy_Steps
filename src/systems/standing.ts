/**
 * How far the investigator is on the other road (2027-01-02; docs/OUTSIDENESS.md 8): the one that is counted in people. A step is due by the names on the page *Those I stood by*
 * (roads.ts `namesStoodBy`) and the lands whose horror has fallen, and it is taken on at a rest, one at a rest, so that each has its own morning. From then on he has it for as long as what it
 * asks for is there: whoever wrongs one of those names may lose it on the spot, and the Tall Man's path pushes it back (data/standing.ts `most`); nothing of it is lost for good, for
 * it is there again as soon as the names are and the hand is free. What a step gives and takes is asked by `favour`, beside `taint` (outsideness.ts) and in the same line,
 * so that nobody can build the one without the other. Kept in what has been told (`outsideKeys.ts` `standingKey`), and worked out anew only when that changes. Pure: no Three.js.
 */

import { CONFIDED, standingKey } from '../data/outsideKeys';
import { mostAt, STANDING, STANDING_ROWS, type Standing, type StandingRow } from '../data/standing';
import type { Game } from './components';
import { ended } from './endings';
import { outsideStage } from './outsideness';
import { namesStoodBy, roadsNow } from './roads';
import { landsFallen } from './steps';

const STEPS: readonly Standing[] = [5, 4, 3, 2, 1];

interface Measure {
  due: Standing;
  now: Standing;
}
const measured = new WeakMap<object, Measure>();

function measure(g: Game): Measure {
  const token = roadsNow(g);
  const kept = measured.get(token);
  if (kept) return kept;
  const { told } = g.overworld!;
  const [names, lands, most] = [namesStoodBy(g).length, landsFallen(g).length, mostAt(outsideStage(g))];
  const due = STEPS.find((n) => n <= most && told.has(CONFIDED) && names >= STANDING.names[n]! && lands >= STANDING.lands[n]!) ?? 0;
  const taken = STEPS.find((n) => told.has(standingKey(n))) ?? 0;
  const now: Measure = { due, now: Math.min(due, taken) as Standing };
  measured.set(token, now);
  return now;
}

/** The step he stands on, 0 to 5. */
export const standingAt = (g: Game): Standing => (g.overworld ? measure(g).now : 0);

/** What that step gives or takes of one kind (data/standing.ts). */
export const favour = <K extends keyof StandingRow>(g: Game, k: K): StandingRow[K] => STANDING_ROWS[standingAt(g)][k];

/** The step that would be taken on at a rest now: the next one, if what it asks for is there; or null. */
export function standingDue(g: Game): Standing | null {
  if (!g.overworld || ended(g)) return null;
  const { due, now } = measure(g);
  return due > now ? ((now + 1) as Standing) : null;
}

/** Takes it on. At a rest (`registerStanding`), and by hand from the developer's console. */
export function takeOn(g: Game): Standing | null {
  const step = standingDue(g);
  if (!step) return null;
  const { told } = g.overworld!;
  const first = !told.has(standingKey(step));
  told.add(standingKey(step));
  g.events.emit('Stands', { step, first });
  return step;
}

/** At every rest the step that is due is taken on. */
export function registerStanding(g: Game): void {
  if (!g.overworld) return;
  g.events.on('Rested', () => void takeOn(g));
}

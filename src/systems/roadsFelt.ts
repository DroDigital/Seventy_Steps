/**
 * The first time in a life that one of the gifts or the prices of the two roads is felt (bothRoads.ts and the files it names), he says so in one line, low on the screen, and never again
 * (data/roadsFelt.ts; the words: data/lang/outside/ `felt.*`). Whoever gives or takes only says `feel`; here is when it is said: not in a fight, but when he has his breath back; and
 * no more than two of them in ten minutes, so that each is read for what it is. What has a page of its own (the Elder Sign's *What Has Come of It*) is found there in any case.
 * Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { feltKey, SAID, type Felt } from '../data/roadsFelt';
import { SIM } from '../data/tuning';
import type { Game } from './components';
import { hostId } from './seats';
import { fighting, inPlay } from './stirClock';

interface State {
  owed: Felt[]; // felt, and not yet said
  said: number[]; // seconds of play at which the last ones were
  clock: number; // seconds of play since the first
}
const states = new WeakMap<Game, State>();

/** It has been felt. */
export function feel(g: Game, id: Felt): void {
  if (!g.overworld || g.overworld.told.has(feltKey(id))) return;
  const s = states.get(g) ?? (states.set(g, { owed: [], said: [], clock: 0 }), states.get(g)!);
  if (!s.owed.includes(id)) s.owed.push(id);
}

/** Each step: what is owed is said, as soon as there is peace to read it in. */
export function saysFelt(g: Game): void {
  const s = states.get(g);
  if (!s || (!s.owed.length && !s.said.length) || !inPlay(g)) return;
  s.clock += 1 / SIM.hz;
  s.said = s.said.filter((at) => s.clock - at < SAID.within * 60);
  if (!s.owed.length || g.frame % 30 || s.said.length >= SAID.most || s.clock - (s.said.at(-1) ?? -Infinity) < SAID.apart) return;
  if (fighting(g, g.ecs.c.transform.get(hostId(g))!.pos)) return;
  const id = s.owed.shift()!;
  s.said.push(s.clock);
  g.overworld!.told.add(feltKey(id));
  g.events.emit('CareSeen', { words: t(`felt.${id}`) });
}

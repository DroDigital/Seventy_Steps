/**
 * The three ways out of the dream by hand, for whoever builds or shows them (2026-12-28; docs/OUTSIDENESS.md 9): the developer's console
 * (developerCommands.ts: `roads`, `road <ending>`, `open hand`). As the levers of the tall man's path (outsideLever.ts) it sets no number: it
 * writes what play could have come to, so that the Court, the Guide, the page and the lead see a journey that was made. Pure: no Three.js.
 */

import type { EndingId } from '../data/endings';
import { ENDING_IDS } from '../data/endings';
import { deedKey, stepStruck, stepTaken, turnedKey, turningKey } from '../data/outsideKeys';
import { QUESTS } from '../data/quests';
import { ROADS, THE_WORDS } from '../data/roads';
import { SPEAKERS } from '../data/speakers';
import { NINTH, TURNINGS } from '../data/turnings';
import type { Game } from './components';
import { claim, freeHand, remeasure, standBy } from './outsideness';
import { setStage } from './outsideLever';
import { isVoice, needs, turnings, voices, wrongsTo, type Need } from './roads';

/** A step taken back without a word, as if it had long been so; and nobody's names were read. */
function freed(g: Game): void {
  if (freeHand(g)) return;
  const { told } = g.overworld!;
  for (const n of [1, 2, 3]) if (told.delete(stepTaken(n))) told.add(stepStruck(n));
  told.delete(deedKey('names'));
  remeasure(g);
}

/** Does all that a way out wants, but for what is done where it ends: the names are read at the throne. */
export function makeReady(g: Game, id: EndingId): void {
  const ow = g.overworld;
  if (__DEMO__ || !ow) return;
  if (id === 'herald') {
    claim(g);
    setStage(g, 5);
    return;
  }
  freed(g);
  if (id === 'silver_key') {
    for (const x of TURNINGS) {
      if (turnings(g).length >= ROADS.turnings) break;
      ow.told.add(turningKey(x.from));
      remeasure(g);
    }
    ow.told.add(turningKey(NINTH.from));
  } else {
    if (THE_WORDS.quest) ow.quests.set(THE_WORDS.quest, QUESTS[THE_WORDS.quest]!.stages.length);
    for (const { id: who } of SPEAKERS) {
      if (voices(g).length >= ROADS.voices) break;
      for (const wrong of wrongsTo(g, who)) ow.told.add(turnedKey(wrong));
      remeasure(g);
      if (!isVoice(g, who)) standBy(g, who);
    }
  }
  remeasure(g);
}

const said = (n: Need): string => {
  switch (n.kind) {
    case 'voices': return `voices (${n.have} of ${n.of})`;
    case 'turnings': return `turnings (${n.have} of ${n.of})`;
    case 'hand': return `a free hand (step ${n.step} stands)`;
    case 'step': return `step ${n.n} (${n.lines} lines and ${n.lands} lands short)`;
    default: return n.kind;
  }
};

/** What each of them still wants, in a line. */
export const roadsStand = (g: Game): string => (__DEMO__ ? 'The demo has no way out.' : ENDING_IDS.map((id) => `${id}: ${needs(g, id).map(said).join(', ') || 'ready'}`).join('; '));

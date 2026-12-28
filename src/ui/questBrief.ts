/**
 * The quest tracker's words (ui/questTracker.ts): what the open stage of the quest being followed asks, in one short line, by the kind of
 * goal: whom to speak with, what to slay, which sign to find, what to read, what to fetch, how many of a hunt are down, how many seals have
 * fallen, where the dream's end is chosen, which act of a horror's discovery to do. Someone behind a door is a lit door until they have been
 * spoken with. The journal keeps the long note (data/quests.ts); this is what fits at the side of the screen. The interface's words are the
 * language chosen (data/lang `hud.track.*`); the names are the story's own, as the rest of the story's words are.
 */

import { grouped, story, t as tr } from '../core/i18n';
import { DISCOVERIES } from '../data/discoveriesAll';
import { ERRANDS } from '../data/errands';
import type { Goal } from '../data/quests';
import { getEntity } from '../data/registry';
import { shutIn } from '../data/shutIns';
import { speakerDef } from '../data/speakers';
import type { Game } from '../systems/components';
import { COURT_SIGN } from '../systems/endings';
import { huntCount } from '../systems/hunts';
import { sealsBroken } from '../systems/sealCount';
import { worldLayout } from '../world/placements';

const npcName = (id: string): string => story(speakerDef(id)?.name ?? id);
const kindName = (id: string): string => story(getEntity(id)?.name ?? id);
const signName = (id: string): string => story(worldLayout().signs.find((s) => s.id === id)?.name ?? id);
const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** The line a goal reads as. `n`: how many of what it counts are down (the seals, or a hunt's); `known`: whether the one it goes to has been spoken with (only a door without a name else). */
export function briefLine(goal: Goal, n = 0, known = true): string {
  switch (goal.kind) {
    case 'talk':
      return shutIn(goal.npc) && !known ? tr('hud.track.knock') : tr(shutIn(goal.npc) ? 'hud.track.door' : 'hud.track.talk', { name: npcName(goal.npc) });
    case 'give':
      return tr('hud.track.give', { name: npcName(goal.npc) });
    case 'slay':
      return tr('hud.track.slay', { name: kindName(goal.boss) });
    case 'hunt':
      return tr('hud.track.hunt', { name: kindName(goal.kinds[0]!), n: Math.min(n, goal.n), of: goal.n });
    case 'fetch':
      return tr('hud.track.fetch', { name: story(ERRANDS[goal.thing]?.name ?? goal.thing) });
    case 'reach':
      return tr('hud.track.reach', { name: signName(goal.sign) });
    case 'read':
      return tr('hud.track.read', { name: story(goal.doc) });
    case 'seals':
      return tr('hud.track.seals', { n: Math.min(n, goal.count), of: goal.count });
    case 'ending':
      return tr('hud.track.ending', { name: signName(COURT_SIGN) });
    case 'step': {
      const step = DISCOVERIES[goal.boss]?.steps[goal.i];
      if (step?.kind === 'offer') return upper(story(step.label)); // (the altar's own words: "lay your blood on the stone")
      return tr(step?.kind === 'rite' ? 'hud.track.rite' : step?.kind === 'vigil' ? 'hud.track.vigil' : 'hud.track.step');
    }
  }
}

/** The same as the game stands: what it counts counted, and whoever it goes to named only once met. `quest`: whose stage it is (a hunt is counted by its quest). */
export const goalLine = (g: Game, goal: Goal, quest?: string): string =>
  briefLine(goal, goal.kind === 'seals' ? sealsBroken(g) : goal.kind === 'hunt' && quest ? huntCount(g, quest) : 0, goal.kind !== 'talk' || !!g.overworld?.met.has(goal.npc));

/** How far, to read: metres to the nearest one under a hundred, to five under a kilometre, then in tenths of a kilometre. */
export function distanceWords(metres: number): string {
  if (metres < 100) return `${Math.round(metres)} m`;
  if (metres < 1000) return `${Math.round(metres / 5) * 5} m`;
  return `${grouped(metres / 1000, 1)} km`;
}

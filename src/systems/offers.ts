/**
 * What there is to do now on the Tall Man's path (2026-12-28; docs/OUTSIDENESS.md 3.2, 3.4, 9.4): the one list of it, for the tall man (what he
 * asks for), for the foot of the book (where there is still something to be had) and for the test that the herald's ending can be reached from
 * wherever one stands. Nothing stands in it that could not be done now, and doing one of it never needs another of it to be done first.
 *
 * In this order: the step that is due; his courtesy, in each land where a horror has fallen; his errands; the white stones; what people have
 * asked and can be answered his way; a thing one carries for somebody that can be set down the wrong way; and, at the foot of the throne, for
 * whoever has gone the whole way, the names, which weigh nothing. Before the thing in the sky has been seen there is none of it, and none once an ending has been told. Pure: no Three.js.
 */

import { ASKS } from '../data/asks';
import { careOfDeed, chalkDeed, courtesyDeed, DEEDS, HIS_ERRANDS, isChalk, NAMES, stoneDeed } from '../data/deeds';
import { npcDef } from '../data/npcs';
import { OUTSIDE } from '../data/outside';
import { stepTaken } from '../data/outsideKeys';
import { PLACE_PEOPLE, placePerson } from '../data/placePeople';
import { ERRANDS_STAND, STONES_STAND } from '../data/questsTallMan';
import { QUESTS } from '../data/quests';
import { SHUT_INS, shutIn } from '../data/shutIns';
import { personSpot } from '../world/personAt';
import { worldLayout } from '../world/placements';
import { realmAt } from '../world/worldMap';
import { caresFor, openQuestion, repliesOf } from './answers';
import { isAway } from './careKept';
import { descentOpen } from './checkpoints';
import type { Game } from './components';
import { stands } from './conditions';
import { DEMO } from './demo';
import { ended } from './endings';
import { claimed, isDone, isTurned, type Step } from './outsideness';
import { isDone as questDone } from './quests';
import { landsFallen, namesOpen, stepDue } from './steps';
import { courtesyOpen } from './tallManSays';

/** One thing that can be done now. */
export interface Offer {
  kind: 'step' | 'courtesy' | 'errand' | 'stone' | 'answer' | 'lay' | 'names';
  id: string; // the deed's name (data/deeds.ts); a step's key (data/outsideKeys.ts `stepTaken`)
  weight: number; // what the book gains by it, as it stands now
  n?: Step; // of a step: which
  who?: string; // to whom it is said or given; of a door: whose it is
  realm?: string; // the land it is done in, where it belongs to one
  quest?: string; // of a thing set down: the quest it is carried for
  spot?: string; // and where (data/quests.ts `LaySpot.id`)
}

/** The lands past the stair under the Sleeper's Sign: the one its foot stands in, and all that gates lead on to from there. */
let below: ReadonlySet<string> | null = null;
function belowTheStair(): ReadonlySet<string> {
  if (below) return below;
  const { dream, gates } = worldLayout();
  const lands = new Set(dream ? [realmAt(dream.x, dream.z)!.id] : []);
  for (const land of lands) { // (a set walked while it grows: each land found is looked on from in its turn)
    for (const gate of gates.filter((x) => realmAt(x.x, x.z)?.id === land)) {
      const twin = gates.find((x) => x.id === gate.to);
      const on = twin && realmAt(twin.x, twin.z)?.id;
      if (on) lands.add(on);
    }
  }
  return (below = lands);
}

/** Whether one can go to a land now: the free demo has two of them, and the way down the stair opens with Keziah Mason's fall (or a sign has been found there). */
export function landOpen(g: Game, land: string): boolean {
  if (g.demo && !DEMO.regions.has(land)) return false;
  return !belowTheStair().has(land) || descentOpen(g) || worldLayout().signs.some((s) => s.region === land && !!g.overworld?.discovered.has(s.id));
}

/** The land in which somebody can be spoken with now; null while they are nowhere, or out of reach. */
export function foundIn(g: Game, who: string): string | null {
  if (isAway(g, who)) return null;
  const waits = placePerson(who);
  if (waits && !personSpot(who, g)) return null;
  const sign = npcDef(who)?.sign;
  const land = waits?.region ?? shutIn(who)?.region ?? (sign && worldLayout().signs.find((s) => s.id === sign)?.region);
  return land && landOpen(g, land) ? land : null;
}

/** What has been asked and can be answered his way. */
function answers(g: Game): Offer[] {
  return [...new Set([...Object.keys(ASKS), ...PLACE_PEOPLE.map((p) => p.id)])].flatMap((who): Offer[] => {
    const realm = foundIn(g, who);
    const asked = realm ? openQuestion(g, who) : null;
    const his = asked && repliesOf(g, who, asked).find((r) => r.deed && !careOfDeed(r.deed)); // (nobody in one's care is ever named as something to be done)
    return realm && his ? [{ kind: 'answer', id: his.deed!, weight: 0, who, realm }] : [];
  });
}

/** What one carries for somebody and can set down where it should not be. */
function layings(g: Game): Offer[] {
  return [...(g.overworld?.quests ?? [])].flatMap(([quest, stage]): Offer[] => {
    const goal = QUESTS[quest]?.stages[stage]?.goal;
    if (goal?.kind !== 'lay') return [];
    return goal.at.flatMap((l): Offer[] => {
      if (!l.deed || !stands(g, l)) return [];
      const who = l.kind === 'with' ? l.npc : undefined;
      const open = who ? openQuestion(g, who) : null;
      if (open && !caresFor(open)) return []; // (one matter at a time: what they have asked comes first)
      const realm = who ? foundIn(g, who) : l.kind === 'door' ? l.region : DEEDS[l.deed]?.realm;
      if (realm === null || (realm && !landOpen(g, realm))) return [];
      return [{ kind: 'lay', id: l.deed, weight: 0, quest, spot: l.id, ...(who && { who }), ...(realm && { realm }) }];
    });
  });
}

const stones = !STONES_STAND ? [] : Object.keys(DEEDS).filter((id) => id.startsWith(stoneDeed('')));

/** All that can be done now. */
export function offered(g: Game): Offer[] {
  const told = g.overworld?.told;
  if (!told || !claimed(g) || ended(g)) return [];
  const deed = (kind: Offer['kind'], id: string, who?: string): Offer => ({ kind, id, weight: 0, ...(who && { who }), ...(DEEDS[id]?.realm && { realm: DEEDS[id].realm }) });
  const wiped = Object.keys(DEEDS).filter((id) => isChalk(id) && isDone(g, id) && !isTurned(g, id)).length;
  const doors = ERRANDS_STAND && wiped < OUTSIDE.chalks ? SHUT_INS.filter((s) => questDone(g, s.quest)) : [];
  const all: Offer[] = [
    ...landsFallen(g).filter((land) => courtesyOpen(g, land)).map((land) => deed('courtesy', courtesyDeed(land))),
    ...(ERRANDS_STAND ? HIS_ERRANDS : []).map((id) => deed('errand', id)),
    ...doors.map((s) => deed('errand', chalkDeed(s.id), s.id)),
    ...stones.map((id) => deed('stone', id)),
    ...answers(g),
    ...layings(g),
  ];
  const step = stepDue(g);
  const seen = new Set<string>();
  return [
    ...(step ? [{ kind: 'step', id: stepTaken(step), weight: OUTSIDE.weighs[step - 1]!, n: step } satisfies Offer] : []),
    ...all.flatMap((o): Offer[] => {
      const d = DEEDS[o.id]; // (what the demo has not, it does not offer)
      if (!d || seen.has(o.id) || isDone(g, o.id) || (o.realm && !landOpen(g, o.realm))) return [];
      seen.add(o.id);
      return [{ ...o, weight: d.weight }];
    }),
    ...(namesOpen(g) ? [{ kind: 'names', id: NAMES, weight: 0 } satisfies Offer] : []),
  ];
}

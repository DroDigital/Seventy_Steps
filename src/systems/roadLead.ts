/**
 * Where a road to an ending goes on (2026-12-28; docs/OUTSIDENESS.md 9.5): of all who could give what is wanting for it (roads.ts `ahead`), the ones
 * that can be come to now, each with its place, the shortest errand first; and the first of them as a lead for the map and the tracker, which stays
 * with whoever it has named while they are still wanted. What stands in the way of nobody's strength goes before what does. Pure: no Three.js.
 */

import { localeId, story, t } from '../core/i18n';
import { distXZ, type XZ } from '../core/geom';
import type { EndingId } from '../data/endings';
import { npcDef } from '../data/npcs';
import { poiDef } from '../data/pois';
import { QUESTS, type Goal } from '../data/quests';
import { getEntity } from '../data/registry';
import { getRegion, REGIONS } from '../data/regions';
import { ROAD_QUEST, ROADS, type NeedKind } from '../data/roads';
import { shutIn } from '../data/shutIns';
import { personSpot } from '../world/personAt';
import { worldLayout } from '../world/placements';
import { poiSite } from '../world/poiSites';
import type { Game } from './components';
import { COURT_SIGN, UMR } from './endings';
import { bossPlace, docPlace, npcAt, questPlace, signAt, type Lead } from './lead';
import { placeKey, wayTo } from './leadWay';
import { landOpen } from './offers';
import { stageOf, UNSTARTED } from './quests';
import { ahead, aheadId, followedRoad, needs, picked, roadNow, roadsNow, wordsHeard, type Ahead } from './roads';
import { leadText } from './roadWords';
import { landsFallen } from './steps';
import { horrorGrade, horrorStanding } from './threat';

/** One of those who could give what is wanting, and where. */
export interface Want extends Ahead {
  id: string; // what it is picked by on the page (roads.ts `aheadId`)
  at: XZ; // where one goes for it
  place: string; // what that is called, in the language chosen: where whoever has it is, not where their errand leads
}

/** Where the tall man is to be found, as a rule. */
const HILL = 'arkham_meadow_hill';

const me = (g: Game): XZ => g.ecs.c.transform.get(g.player.id)!.pos;

/** A land by the first of its two names, as one says it: Arkham, Providence. (Mu & R'lyeh is R'lyeh.) */
export function landName(region: string): string {
  const [first = '', second] = story(getRegion(region)?.name ?? region).split(/ (?:&|et|y) /);
  return second && first.length < 3 ? second : first;
}

/** What the place is called at which somebody is found: the sign they stand by, with its land where the name does not say it; the land of a lit door; the place where they wait. */
export function placeOf(who: string, g?: Game): string {
  const waits = personSpot(who, g) ?? personSpot(who);
  if (waits) return story(poiDef(waits.poi)?.name ?? '');
  const door = shutIn(who);
  if (door) return landName(door.region);
  const sign = worldLayout().signs.find((s) => s.id === npcDef(who)?.sign);
  if (!sign) return '';
  const [name, land] = [story(sign.name), landName(sign.region)];
  return name.includes(land.split(' ')[0]!) ? name : `${name}, ${land}`;
}

const signName = (id: string): string => story(worldLayout().signs.find((s) => s.id === id)?.name ?? '');

/** The land in which a horror should fall next, of those where none has: the nearest that is within one's strength, else the one that asks least. */
function landToFall(g: Game): { boss: string; region: string; at: XZ } | null {
  const fallen = new Set(landsFallen(g));
  let best: { boss: string; region: string; at: XZ; score: number } | null = null;
  for (const { id: region, bosses } of REGIONS) {
    if (fallen.has(region) || !landOpen(g, region)) continue;
    for (const boss of bosses) {
      const at = bossPlace(boss);
      if (!at || !wayTo(g, me(g), at)) continue;
      const score = horrorGrade(g, boss) === 'within' ? farFrom(g, at) : 1e9 + (horrorStanding(boss) ?? 0) * 1e7;
      if (!best || score < best.score) best = { boss, region, at, score };
    }
  }
  return best;
}

/** How far a place is, as one would count it: another realm's only after all of this one's. */
const farFrom = (g: Game, at: XZ): number => distXZ(at, me(g)) + (placeKey(at) === placeKey(me(g)) ? 0 : 1e6);

/** The nearest Elder Sign found. */
function nearSign(g: Game): { id: string; at: XZ } | null {
  const found = worldLayout().signs.filter((s) => g.overworld!.discovered.has(s.id));
  const [near] = found.sort((a, b) => farFrom(g, a) - farFrom(g, b));
  return near ? { id: near.id, at: { x: near.x, z: near.z } } : null;
}

/** Where a favour goes on that is under way; else whoever has it to ask. */
const favourAt = (g: Game, a: Ahead): XZ | null => (a.quest && a.how !== 'tell' && stageOf(g, a.quest) !== UNSTARTED ? questPlace(g, a.quest) : null) ?? npcAt(a.who!, g);

/** Where one of them is had; null where it could not be come to. */
function placed(g: Game, a: Ahead): Pick<Want, 'at' | 'place'> & { boss?: string } | null {
  const court = signAt(COURT_SIGN);
  if (a.who) {
    const at = favourAt(g, a);
    return at && { at, place: placeOf(a.who, g) };
  }
  switch (a.how) {
    case 'page': {
      const at = docPlace(a.doc!);
      const holds = worldLayout().dungeons.find((d) => d.layout.rooms.some((r) => r.def.tome?.name === a.doc));
      return at && holds ? { at, place: story(holds.layout.def.name) } : null;
    }
    case 'land': {
      const next = landToFall(g);
      return next && { at: next.at, place: landName(next.region), boss: next.boss };
    }
    case 'undo': {
      const near = a.step === 2 ? nearSign(g) : null;
      if (a.step === 2) return near && { at: near.at, place: signName(near.id) };
      if (a.step === 3) return court && { at: court, place: signName(COURT_SIGN) };
      break;
    }
    case 'names': return court && { at: court, place: signName(COURT_SIGN) };
  }
  const hill = poiSite(HILL);
  return hill ? { at: { x: hill.x, z: hill.z }, place: story(poiDef(HILL)?.name ?? '') } : null;
}

/** What comes before what on one road: the hand; the words before the last two voices, and voices before that, or while nobody is known who has the words; the others' turnings before the last. */
function rankOf(g: Game, id: EndingId): (need: NeedKind) => number {
  const voices = needs(g, id).find((n) => n.kind === 'voices');
  const wordsFirst = !voices || (wordsHeard(g) && voices.kind === 'voices' && voices.of - voices.have <= ROADS.lastVoices);
  const order: readonly NeedKind[] = wordsFirst ? ['hand', 'words', 'voices'] : ['hand', 'voices', 'words'];
  return (need) => (order.includes(need) ? order.indexOf(need) : need === 'ninth' ? 9 : 5);
}

interface Kept {
  now: object;
  frame: number;
  tongue: string;
  list: readonly Want[];
}
const kept = new WeakMap<object, Map<EndingId, Kept>>();
const EVERY = 30; // steps for which the order of them is left as it is, whoever comes nearer meanwhile

/** All who could give what is wanting on a road and can be come to from here, the one to go to first at the head. */
export function roadWants(g: Game, id: EndingId): readonly Want[] {
  const ow = g.overworld;
  if (!ow) return [];
  const by = kept.get(ow) ?? kept.set(ow, new Map()).get(ow)!;
  const was = by.get(id);
  const now = roadsNow(g);
  if (was && was.now === now && was.tongue === localeId() && g.frame >= was.frame && g.frame - was.frame < EVERY) return was.list;
  const rank = rankOf(g, id);
  const far = new Map<Want, number>();
  const all = ahead(g, id).flatMap((a): Want[] => {
    const where = placed(g, a);
    if (!where || !wayTo(g, me(g), where.at)) return [];
    const want: Want = { ...a, ...where, id: aheadId(a) };
    far.set(want, farFrom(g, where.at));
    return [want];
  });
  const tooMuch = (w: Want): number => (w.boss && horrorGrade(g, w.boss) !== 'within' ? 1 + (horrorStanding(w.boss) ?? 0) : 0);
  all.sort((a, b) => rank(a.need) - rank(b.need) || tooMuch(a) - tooMuch(b) || a.cost - b.cost || far.get(a)! - far.get(b)!);
  by.set(id, { now, frame: g.frame, tongue: localeId(), list: all });
  return all;
}

/** Whom each road's lead has named last. */
const named = new WeakMap<object, Map<EndingId, string>>();

/** The one the map leads to: whoever was picked on the page; else whoever it has named already, while they are wanted and nobody is wanted nearer in the land one stands in; else the first. */
function nextOf(g: Game, id: EndingId): Want | undefined {
  const all = roadWants(g, id);
  const chosen = followedRoad(g) === id ? all.find((w) => w.id === picked(g)) : undefined;
  if (chosen) return chosen;
  const names = named.get(g.overworld!) ?? named.set(g.overworld!, new Map()).get(g.overworld!)!;
  const [best] = all;
  const before = all.find((w) => w.id === names.get(id) && w.need === best?.need);
  const here = (w: Want): boolean => placeKey(w.at) === placeKey(me(g));
  const next = before && (here(before) || !here(best!)) ? before : best;
  if (next) names.set(id, next.id);
  return next;
}

/** What is asked there, for the tracker's short line. */
function goalOf(g: Game, id: EndingId, w: Want): { goal: Goal; quest?: string } {
  const open = w.quest && w.how !== 'tell' ? QUESTS[w.quest]?.stages[stageOf(g, w.quest)]?.goal : undefined;
  if (open) return { goal: open, quest: w.quest };
  if (w.who) return { goal: { kind: 'talk', npc: w.who } };
  if (w.doc) return { goal: { kind: 'read', doc: w.doc } };
  if (w.how === 'land' && w.boss) return { goal: { kind: 'slay', boss: w.boss } };
  return { goal: { kind: 'road', id, place: w.place } };
}

/** What a road is called where it leads: by its quest; the third has none. */
export const roadTitle = (id: EndingId): string => QUESTS[ROAD_QUEST[id] ?? '']?.title ?? t('ways.herald');

/** Where a road goes that wants nothing any more: to the Guide, or to the Court. */
export function endLead(g: Game, id: EndingId): Lead {
  const guide = id === 'silver_key';
  const place = guide ? bossPlace(UMR) : signAt(COURT_SIGN);
  return {
    text: t(guide ? 'ways.wholeKey' : id === 'seal' ? 'ways.wholeSeal' : 'ways.wholeHerald'),
    at: place && wayTo(g, me(g), place),
    title: roadTitle(id),
    goal: guide ? { kind: 'road', id, place: story(getEntity(UMR)?.name ?? '') } : { kind: 'ending' },
    road: id,
  };
}

/** Where a road to an ending goes on: to the nearest who can meet what comes first of it; to its end once nothing is wanting. Of the road that stands first, if none is named (roads.ts `roadNow`). */
export function roadLead(g: Game, id: EndingId = roadNow(g)): Lead {
  if (!needs(g, id).length) return endLead(g, id);
  const next = nextOf(g, id);
  const title = roadTitle(id);
  if (!next) return { text: story(QUESTS[ROAD_QUEST[id] ?? '']?.stages[0]?.note ?? title), at: null, title, goal: { kind: 'road', id }, road: id }; // (nobody can be come to: a test holds that it does not happen)
  return { text: leadText(g, id, next), at: wayTo(g, me(g), next.at), title, ...goalOf(g, id, next), road: id };
}

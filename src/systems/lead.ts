/**
 * Where the story leads (playtest round 4): the open stage of the main line — whom to speak with,
 * what to slay, where to go — or, before a main quest begins, who will ask it of the investigator;
 * and where that is. The journal says it, and the map and minimap mark it, so a new investigator
 * always has somewhere to go; a goal in another realm is marked where the way to it begins (round
 * 17, leadWay.ts). A side quest followed from the journal leads in its place. 2026-12-28: a thing that can be set down in one of several
 * places leads to the nearest of those that stand open, and the map shows them all (`layPlaces`). The ways out of the dream lead from roadLead.ts.
 * Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { distXZ, type XZ } from '../core/geom';
import { ARENA_WAYS } from '../data/arenaWaysAll';
import { DISCOVERIES } from '../data/discoveriesAll';
import type { EndingId } from '../data/endings';
import { ERRANDS } from '../data/errands';
import { careOf } from '../data/careFolk';
import type { CareId } from '../data/careFolk/types';
import { NPCS } from '../data/npcs';
import { getEntity } from '../data/registry';
import { getRegion } from '../data/regions';
import { speakerDef } from '../data/speakers';
import { poiDef } from '../data/pois';
import { QUESTS, type Goal, type LaySpot, type QuestStage } from '../data/quests';
import { THE_WORDS } from '../data/roads';
import { shutIn } from '../data/shutIns';
import { courtPoint } from '../world/arenaWay';
import { stepPlace } from '../world/discoveryPlan';
import { layDoor } from '../world/layDoors';
import { worldLayout } from '../world/placements';
import { poiSite } from '../world/poiSites';
import { careOpen } from './careKept';
import { careLead } from './care';
import { spotAt as careSpot } from './careWalk';
import type { Game } from './components';
import { stands } from './conditions';
import { untoldLead } from './confide';
import { demoAllows } from './demo';
import { huntPlace } from './hunts';
import { calledNow, noted } from './known';
import { speakerPlace } from './npcs';
import { placeKey, wayTo } from './leadWay';
import { isDone, isRoad, stageOf, UNSTARTED } from './quests';
import { SEAL_REGIONS, sealBroken, sealsBroken } from './sealCount';
import { COURT_SIGN, courtOpen, ended } from './endings';
import { endLead, placeOf, roadLead } from './roadLead';
import { followedRoad, needs, openEndings } from './roads';
import { horrorGrade, horrorStanding } from './threat';
import { spotAt, spotsLeft } from './visits';
import { wayRuns } from './ways';

export interface Lead {
  text: string; // what to do, in a line
  at: XZ | null; // where, when it has a place
  title: string; // the quest's, in the journal
  goal: Goal; // what is asked, for the HUD's short line of it (ui/questBrief.ts)
  boss?: string; // the horror it goes to where the goal names none: the next of the seals'
  quest?: string; // the quest whose stage it is, once it is begun (a hunt's count is kept by it: hunts.ts)
  road?: EndingId; // the road to an ending it goes along (roadLead.ts)
}

// (the places below are roadLead.ts's too)
/** Beside someone, or on the step before the door of one who is shut in. One who waits at one place after another is where they are now (2026-12-28), or where they first stood if they are nowhere. */
export const npcAt = (id: string, g?: Game): XZ | null => {
  const at = speakerPlace(id, g) ?? speakerPlace(id);
  return at ? { x: at.x, z: at.z } : null;
};

export const signAt = (id: string): XZ | null => {
  const s = worldLayout().signs.find((x) => x.id === id);
  return s ? { x: s.x, z: s.z } : null;
};

/** Where a thing to be fetched lies (world/poiPlan.ts). */
const errandPlace = (thing: string): XZ | null => poiSite(ERRANDS[thing]?.poi ?? '')?.errand ?? null;

/** Where a thing may be set down: at a spot, on the step before a house's door, or with somebody. */
function layPlace(thing: string, l: LaySpot, g?: Game): XZ | null {
  if (l.kind === 'with') return npcAt(l.npc, g);
  if (l.kind === 'spot') return spotAt(l);
  const step = layDoor(l.region, thing, l.id)?.step;
  return step ? { x: step.x, z: step.z } : null;
}

/** One of the places a thing can be set down at now. */
export interface LayPlace {
  id: string; // the spot's, in the quest
  kind: LaySpot['kind'];
  name: string; // whose door it is, what place, or who takes it: in the language chosen
  at: XZ;
}

/** What it is called to whoever has not been there: a door by its house, a place by its own name, somebody by theirs, if it has been told. */
function layName(g: Game, l: LaySpot): string {
  if (l.kind === 'door') return story(l.name);
  if (l.kind === 'spot') return story(poiDef(l.poi)?.name ?? '');
  if (shutIn(l.npc) && !g.overworld!.met.has(l.npc)) return noted(g, speakerDef(l.npc)!.name) ? story(speakerDef(l.npc)!.name) : t('mark.door'); // (whose lamp it is, the journal may have said)
  return calledNow(g, l.npc) ?? story(speakerDef(l.npc)?.name ?? l.npc);
}

/** How far `at` is from the investigator, as they would count it: another realm's only after all of this one's. */
const farFrom = (g: Game, at: XZ): number => distXZ(at, me(g)) + (placeKey(at) === placeKey(me(g)) ? 0 : 1e6);

/** All the places the thing of a goal can be set down at as the world stands, the nearest first: which of them it is to be is the investigator's to say, and the map shows every one. */
export function layPlaces(g: Game, goal: Extract<Goal, { kind: 'lay' }>): LayPlace[] {
  const open = goal.at.filter((l) => stands(g, l, l.kind === 'with' ? l.npc : undefined)).flatMap((l) => {
    const at = layPlace(goal.thing, l, g);
    return at && demoAllows(g, at) ? [{ id: l.id, kind: l.kind, name: layName(g, l), at }] : [];
  });
  const once = open.filter((x, i) => open.findIndex((y) => y.at.x === x.at.x && y.at.z === x.at.z) === i); // (somebody may take it in more ways than one: they are one place)
  return once.sort((a, b) => farFrom(g, a.at) - farFrom(g, b.at));
}

/** Of the spots a quest sends one to, the one to go to now: the first of those left where they have an order, else the nearest. */
export function visitPlace(g: Game, quest: string, goal: Extract<Goal, { kind: 'visit' }>): (XZ & { poi: string }) | null {
  const left = spotsLeft(g, quest, goal).flatMap((s) => [spotAt(s)].flatMap((at) => (at ? [{ ...at, poi: s.poi }] : [])));
  return left.sort((a, b) => farFrom(g, a) - farFrom(g, b))[0] ?? null;
}

/** The line for the stretch that whoever is in one's care has before them: to what light, and what for (data/careFolk/types.ts `CareHalt.lead`). None while one has to go back to them. */
export function careLine(g: Game, who: CareId): string | undefined {
  const line = careOpen(g) === who ? careLead(g)?.line : undefined;
  return line === undefined ? undefined : (careOf(who)?.reads[line] ?? line);
}

/** Where one goes for somebody in one's care: to them, until they are in it; then to the next halt, or the end (care.ts). */
function carePlace(who: CareId, g?: Game): XZ | null {
  const first = careOf(who)?.halts[0].at;
  const ahead = g && careOpen(g) === who ? careLead(g) : null;
  const at = ahead ?? npcAt(who, g) ?? (first ? careSpot(first) : undefined);
  return at ? { x: at.x, z: at.z } : null;
}

/** Where a goal is met: with the game, as it stands now. */
export function goalPlace(goal: Goal, g?: Game): XZ | null {
  if (goal.kind === 'talk' || goal.kind === 'give' || goal.kind === 'answer') return npcAt(goal.npc, g);
  if (goal.kind === 'care') return carePlace(goal.who, g);
  if (goal.kind === 'reach') return signAt(goal.sign);
  if (goal.kind === 'seals' || goal.kind === 'road') return null; // they have no one place (sealLead; roadLead.ts)
  if (goal.kind === 'hunt') return null; // nor has a hunt: it goes to the nearest of them left standing (stageLead)
  if (goal.kind === 'fetch') return errandPlace(goal.thing);
  if (goal.kind === 'ending') return signAt(COURT_SIGN); // the choice is made at the Court's Elder Sign
  if (goal.kind === 'read') return docPlace(goal.doc);
  if (goal.kind === 'step') return stepGoalPlace(goal.boss, goal.i);
  if (goal.kind === 'visit') return spotAt(goal.spots[0]!); // (as the game stands it is the nearest of those left: visitPlace)
  if (goal.kind === 'lay') return (g && layPlaces(g, goal)[0]?.at) ?? layPlace(goal.thing, goal.at[0]!, g);
  return bossPlace(goal.boss);
}

/** Where an act of a horror's discovery is done: its vigil's mark, its altar, or the court where its rite's lights stand (the gate, when it has no place of its own). */
function stepGoalPlace(boss: string, i: number): XZ | null {
  const a = worldLayout().arenas.find((x) => x.bosses[0] === boss);
  const step = DISCOVERIES[boss]?.steps[i];
  if (!a?.house || !step) return null;
  const light = ARENA_WAYS[boss]?.rite?.at[0];
  const at = stepPlace(a, step) ?? courtPoint(a.house, light?.d ?? 20, light?.side ?? 0);
  return { x: at.x, z: at.z };
}

/** Where a tome or note lies: where it is set in the open, or the room of the dungeon that holds it. */
export function docPlace(name: string): XZ | null {
  const w = worldLayout();
  const open = w.tomes.find((t) => t.name === name);
  if (open) return { x: open.at.x, z: open.at.z };
  for (const d of w.dungeons) {
    const room = d.layout.rooms.find((r) => r.def.tome?.name === name);
    if (room) return { x: room.x, z: room.z };
  }
  return null;
}

/** Where a boss is met: its arena, or where it stands. */
export function bossPlace(boss: string): XZ | null {
  const s = worldLayout().spawns.find((x) => x.id === `boss:${boss}`);
  return s ? { x: s.arena?.x ?? s.at.x, z: s.arena?.z ?? s.at.z } : null;
}

/** Where the open stage of `quest` is met, as it lies and not by the way there: null where it has no one place, or the quest is not under way. */
export function questPlace(g: Game, quest: string): XZ | null {
  const goal = QUESTS[quest]?.stages[stageOf(g, quest)]?.goal;
  if (!goal) return null;
  if (goal.kind === 'hunt') return huntPlace(g, goal);
  const spot = goal.kind === 'visit' ? visitPlace(g, quest, goal) : null;
  return spot ? { x: spot.x, z: spot.z } : goalPlace(goal, g);
}

const me = (g: Game): XZ => g.ecs.c.transform.get(g.player.id)!.pos;

/**
 * The seals' goal: how many have fallen, and which horror to go for next. 2026-11-28: it was the nearest in metres, whatever it asked;
 * now it is the nearest among those within the investigator's strength (their own realm's first) or, when none is, the one that asks
 * least (systems/threat.ts), and the line names it and its realm.
 */
function sealLead(g: Game, count: number, note: string): Omit<Lead, 'title'> {
  const [from, here] = [me(g), placeKey(me(g))];
  let best: { at: XZ; boss: string; region: string; score: number } | null = null;
  for (const r of SEAL_REGIONS) {
    if (sealBroken(g, r.id)) continue;
    for (const b of r.bosses) {
      const p = bossPlace(b);
      if (!p) continue;
      const far = distXZ(p, from) + (placeKey(p) === here ? 0 : 1e6); // another realm's only once this one has none
      const score = horrorGrade(g, b) === 'within' ? far : 1e9 + (horrorStanding(b) ?? 0) * 1e7 + far; // what asks more than they have: the least of it first
      if (!best || score < best.score) best = { at: p, boss: b, region: r.id, score };
    }
  }
  const fallen = t('lead.fallen', { n: Math.min(count, sealsBroken(g)), of: count });
  const next = best ? ` ${t('lead.sealNext', { name: story(getEntity(best.boss)?.name ?? best.boss), realm: story(getRegion(best.region)?.name ?? best.region) })}` : '';
  return { text: `${story(note)} ${fallen}${next}${best ? doctorFirst(g, best.region) : ''}`, at: best && wayTo(g, from, best.at), goal: { kind: 'seals', count }, ...(best && { boss: best.boss }) };
}

/** Who has the words that shut a gate, in the same breath: where the horror to go for next is of his city and he has not been met, or his own is down and he has not been told. */
function doctorFirst(g: Game, region: string): string {
  const { who, quest } = THE_WORDS;
  if (__DEMO__ || isDone(g, quest)) return '';
  const goal = QUESTS[quest]?.stages[0]?.goal;
  const down = goal?.kind === 'slay' && g.overworld!.slain.has(`boss:${goal.boss}`);
  if (!down && (region !== 'providence' || g.overworld!.met.has(who))) return '';
  return ` ${t(down ? 'ways.toldNot' : 'lead.doctor', { name: t('ways.willett'), place: placeOf(who, g) })}`;
}

/** What the journal says of a quest's open stage, as things stand with whoever asked for it. */
export const noteOf = (g: Game, s: QuestStage): string => s.instead?.find((x) => stands(g, x))?.note ?? s.note;

/** The lead a quest's open stage gives: what to do, and where. */
function stageLead(g: Game, id: string, stage: number): Lead {
  const q = QUESTS[id];
  const goal = q.stages[stage].goal;
  if (goal.kind === 'seals') return { ...sealLead(g, goal.count, noteOf(g, q.stages[stage])), title: q.title, quest: id };
  if (!__DEMO__ && goal.kind === 'ending') return { ...endLead(g, endNow(g)), text: story(noteOf(g, q.stages[stage])), title: q.title, quest: id };
  const rite = goal.kind === 'step' && DISCOVERIES[goal.boss]?.steps[goal.i]?.kind === 'rite';
  const run = rite && wayRuns(g).find((r) => r.plan.boss === goal.boss);
  const light = run && run.lights.find((l) => !l.lit && l.rank === run.progress);
  const at = light ? { x: light.x, z: light.z } : questPlace(g, id);
  const text = story((goal.kind === 'care' && careLine(g, goal.who)) || noteOf(g, q.stages[stage])) + (rite ? ` ${t('lead.rite')}` : '');
  return { text, at: at && wayTo(g, me(g), at), title: q.title, goal, quest: id };
}

/**
 * The main quests the line may be at, in their order, each with its stage (`UNSTARTED`: not yet asked of the investigator). Round 70: a quest
 * the investigator has gone past (a later one begun or done: Keziah put down before Gilman was asked, the stair taken before the Sleepers
 * were) is not among them; it waits for whoever has it to give, marked over their head, and the line goes on to where the investigator is.
 */
export function mainSteps(g: Game): { id: string; stage: number }[] {
  const main = Object.entries(QUESTS).filter(([, q]) => q.main);
  return main
    .filter(([id, q], i) => !isDone(g, id) && !(q.after && !isDone(g, q.after)) && !main.slice(i + 1).some(([later]) => stageOf(g, later) !== UNSTARTED))
    .map(([id]) => ({ id, stage: stageOf(g, id) }));
}

/** The stage of the main line's last quest that Azathoth closes. */
const AZATHOTH = __DEMO__ ? 0 : QUESTS.silver_key?.stages.findIndex((s) => s.goal.kind === 'slay' && s.goal.boss === 'azathoth') ?? 0;

/** Of the ways out that want nothing any more, the one to go to: the one followed, else the first of them. */
function endNow(g: Game): EndingId {
  const [open, own] = [openEndings(g), followedRoad(g)];
  return own && open.includes(own) ? own : open[0] ?? 'seal';
}

/**
 * The main line's next step, or null once the dream has ended (or out of the open world): the first of `mainSteps` under way, or that someone can ask.
 * 2026-12-28: once Azathoth slumbers and no way out has all it wants, the line goes on along the nearest of them (roadLead.ts).
 */
export function mainLead(g: Game): Lead | null {
  if (!g.overworld || ended(g)) return null;
  if (!__DEMO__ && courtOpen(g) && stageOf(g, 'silver_key') > AZATHOTH && !openEndings(g).length) return roadLead(g);
  for (const { id, stage } of mainSteps(g)) {
    const q = QUESTS[id];
    if (stage !== UNSTARTED) return stageLead(g, id, stage);
    const giver = NPCS.find((n) => n.topics.some((t) => t.starts === id));
    if (!giver) continue;
    const signName = worldLayout().signs.find((s) => s.id === giver.sign)?.name;
    const sign = signName ? story(signName) : t('lead.anySign');
    const place = npcAt(giver.id);
    return { text: t('lead.speak', { name: story(giver.name), sign }), at: place && wayTo(g, me(g), place), title: q.title, goal: { kind: 'talk', npc: giver.id } };
  }
  return null;
}

/** How many things are under way, as the journal lists them: the quests begun and not done, and the story's next step while no quest of its own is open. */
export function underway(g: Game): number {
  const open = Object.keys(QUESTS).filter((id) => !isRoad(id) && stageOf(g, id) !== UNSTARTED && !isDone(g, id));
  return open.length + (!open.some((id) => QUESTS[id].main) && mainLead(g) ? 1 : 0);
}

/** The step of the side quest being followed (quests.ts `track`), or null when none is, or it is done. */
export function trackedLead(g: Game): Lead | null {
  const id = g.overworld?.tracked;
  if (!id || !QUESTS[id] || stageOf(g, id) === UNSTARTED || isDone(g, id)) return null;
  return stageLead(g, id, stageOf(g, id));
}

/** The road that is followed from the journal, or was named to Randolph Carter. One that has all it wants leads to its end as soon as that can be come to: the main line does until then. */
function followedLead(g: Game): Lead | null {
  if (__DEMO__) return null;
  const id = followedRoad(g);
  if (!id || (!needs(g, id).length && id !== 'silver_key' && !courtOpen(g))) return null;
  return roadLead(g, id);
}

/** Where the minimap and the map lead: the side quest followed, else the one thing he has told nobody, if that is (confide.ts), else the road, else the main line. */
export const currentLead = (g: Game): Lead | null => trackedLead(g) ?? untoldLead(g) ?? followedLead(g) ?? mainLead(g);

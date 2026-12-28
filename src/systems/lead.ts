/**
 * Where the story leads (playtest round 4): the open stage of the main line — whom to speak with,
 * what to slay, where to go — or, before a main quest begins, who will ask it of the investigator;
 * and where that is. The journal says it, and the map and minimap mark it, so a new investigator
 * always has somewhere to go; a goal in another realm is marked where the way to it begins (round
 * 17, leadWay.ts). A side quest followed from the journal leads in its place. Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { distXZ, type XZ } from '../core/geom';
import { ARENA_WAYS } from '../data/arenaWaysAll';
import { DISCOVERIES } from '../data/discoveriesAll';
import { ERRANDS } from '../data/errands';
import { NPCS } from '../data/npcs';
import { getEntity } from '../data/registry';
import { getRegion } from '../data/regions';
import { QUESTS, type Goal } from '../data/quests';
import { courtPoint } from '../world/arenaWay';
import { stepPlace } from '../world/discoveryPlan';
import { worldLayout } from '../world/placements';
import { poiSite } from '../world/poiSites';
import type { Game } from './components';
import { huntPlace } from './hunts';
import { speakerPlace } from './npcs';
import { placeKey, wayTo } from './leadWay';
import { isDone, stageOf, UNSTARTED } from './quests';
import { SEAL_REGIONS, sealBroken, sealsBroken } from './sealCount';
import { COURT_SIGN, ended } from './endings';
import { horrorGrade, horrorStanding } from './threat';
import { wayRuns } from './ways';

export interface Lead {
  text: string; // what to do, in a line
  at: XZ | null; // where, when it has a place
  title: string; // the quest's, in the journal
  goal: Goal; // what is asked, for the HUD's short line of it (ui/questBrief.ts)
  boss?: string; // the horror it goes to where the goal names none: the next of the seals'
  quest?: string; // the quest whose stage it is, once it is begun (a hunt's count is kept by it: hunts.ts)
}

/** Beside someone, or on the step before the door of one who is shut in. */
const npcAt = (id: string): XZ | null => {
  const at = speakerPlace(id);
  return at ? { x: at.x, z: at.z } : null;
};

const signAt = (id: string): XZ | null => {
  const s = worldLayout().signs.find((x) => x.id === id);
  return s ? { x: s.x, z: s.z } : null;
};

/** Where a thing to be fetched lies (world/poiPlan.ts). */
const errandPlace = (thing: string): XZ | null => poiSite(ERRANDS[thing]?.poi ?? '')?.errand ?? null;

/** Where a goal is met. */
export function goalPlace(goal: Goal): XZ | null {
  if (goal.kind === 'talk' || goal.kind === 'give') return npcAt(goal.npc);
  if (goal.kind === 'reach') return signAt(goal.sign);
  if (goal.kind === 'seals') return null; // it has no one place (sealLead)
  if (goal.kind === 'hunt') return null; // nor has a hunt: it goes to the nearest of them left standing (stageLead)
  if (goal.kind === 'fetch') return errandPlace(goal.thing);
  if (goal.kind === 'ending') return signAt(COURT_SIGN); // the choice is made at the Court's Elder Sign
  if (goal.kind === 'read') return docPlace(goal.doc);
  if (goal.kind === 'step') return stepGoalPlace(goal.boss, goal.i);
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
function docPlace(name: string): XZ | null {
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
function bossPlace(boss: string): XZ | null {
  const s = worldLayout().spawns.find((x) => x.id === `boss:${boss}`);
  return s ? { x: s.arena?.x ?? s.at.x, z: s.arena?.z ?? s.at.z } : null;
}

/** Where the open stage of `quest` is met, as it lies and not by the way there: null where it has no one place, or the quest is not under way. */
export function questPlace(g: Game, quest: string): XZ | null {
  const goal = QUESTS[quest]?.stages[stageOf(g, quest)]?.goal;
  return !goal ? null : goal.kind === 'hunt' ? huntPlace(g, goal) : goalPlace(goal);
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
  return { text: `${story(note)} ${fallen}${next}`, at: best && wayTo(g, from, best.at), goal: { kind: 'seals', count }, ...(best && { boss: best.boss }) };
}

/** The lead a quest's open stage gives: what to do, and where. */
function stageLead(g: Game, id: string, stage: number): Lead {
  const q = QUESTS[id];
  const goal = q.stages[stage].goal;
  if (goal.kind === 'seals') return { ...sealLead(g, goal.count, q.stages[stage].note), title: q.title, quest: id };
  const rite = goal.kind === 'step' && DISCOVERIES[goal.boss]?.steps[goal.i]?.kind === 'rite';
  const run = rite && wayRuns(g).find((r) => r.plan.boss === goal.boss);
  const light = run && run.lights.find((l) => !l.lit && l.rank === run.progress);
  const at = light ? { x: light.x, z: light.z } : goal.kind === 'hunt' ? huntPlace(g, goal) : goalPlace(goal);
  const text = story(q.stages[stage].note) + (rite ? ` ${t('lead.rite')}` : '');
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

/** The main line's next step, or null once the dream has ended (or out of the open world): the first of `mainSteps` under way, or that someone can ask. */
export function mainLead(g: Game): Lead | null {
  if (!g.overworld || ended(g)) return null;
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
  const open = Object.keys(QUESTS).filter((id) => stageOf(g, id) !== UNSTARTED && !isDone(g, id));
  return open.length + (!open.some((id) => QUESTS[id].main) && mainLead(g) ? 1 : 0);
}

/** The step of the side quest being followed (quests.ts `track`), or null when none is, or it is done. */
export function trackedLead(g: Game): Lead | null {
  const id = g.overworld?.tracked;
  if (!id || !QUESTS[id] || stageOf(g, id) === UNSTARTED || isDone(g, id)) return null;
  return stageLead(g, id, stageOf(g, id));
}

/** Where the minimap and the map lead: the side quest followed, else the main line. */
export const currentLead = (g: Game): Lead | null => trackedLead(g) ?? mainLead(g);

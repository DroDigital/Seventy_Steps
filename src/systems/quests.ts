/**
 * Quests (playtest round 1): each quest's stage, kept in the overworld and saved. A quest begins
 * when someone asks it of the investigator (npcs.ts), or by itself once the one before it is done
 * (`auto`, round 12); its stage's goal is checked as it can be met — a talk or a gift when the
 * investigator speaks with someone, a boss slain, an Elder Sign found, a page read, the waking world's seals
 * broken or the dream's ending told every half second — and the last stage's pays its reward. Pure: no Three.js.
 */

import { stepKey } from '../data/discoveries';
import { QUESTS, type Goal } from '../data/quests';
import type { Game } from './components';
import { changeInsight } from './insight';
import { addVial } from './reagent';
import { giveStones, takeUp } from './arms';
import { sealsBroken } from './sealCount';

export const UNSTARTED = -1;

/** A quest's stage: UNSTARTED, the index of the open stage, or its stage count once done. */
export const stageOf = (g: Game, id: string): number => g.overworld?.quests.get(id) ?? UNSTARTED;
export const isDone = (g: Game, id: string): boolean => stageOf(g, id) >= (QUESTS[id]?.stages.length ?? Infinity);

/** Whether a side quest is under way and can be followed (the main line leads by itself). */
export const canTrack = (g: Game, id: string): boolean => Object.hasOwn(QUESTS, id) && !QUESTS[id].main && stageOf(g, id) !== UNSTARTED && !isDone(g, id);

/** Follows a side quest: the minimap and the map lead to it in place of the main line. Again, it is let go. False when it cannot be followed. */
export function track(g: Game, id: string): boolean {
  const ow = g.overworld;
  if (!ow) return false;
  if (ow.tracked === id) {
    ow.tracked = null;
    return true;
  }
  if (!canTrack(g, id)) return false;
  ow.tracked = id;
  return true;
}

/** Begins a quest (if it may begin): its first stage opens. */
export function startQuest(g: Game, id: string): boolean {
  const q = QUESTS[id];
  if (!q || !g.overworld || stageOf(g, id) !== UNSTARTED || (q.after && !isDone(g, q.after))) return false;
  g.overworld.quests.set(id, 0);
  g.events.emit('QuestChanged', { id, title: q.title, stage: 0, done: false });
  return true;
}

/**
 * Closes the open stage: the next opens, or the quest is done and pays. `to`: the stage that opens, when the world has passed over
 * some (settle); `paid`: the closed stage's gift is given (it is not for a stage the world passed over).
 */
function advance(g: Game, id: string, to = stageOf(g, id) + 1, paid = true): void {
  const q = QUESTS[id];
  const stage = stageOf(g, id);
  g.overworld!.quests.set(id, to);
  const gift = paid ? q.stages[stage].gift : undefined;
  if (gift?.echoes) {
    g.player.echoes += gift.echoes;
    g.events.emit('Echoes', { change: 'earned', amount: gift.echoes, total: g.player.echoes });
  }
  if (gift?.insight) changeInsight(g, gift.insight, 'quest', q.title);
  const done = to >= q.stages.length;
  if (done) {
    if (g.overworld!.tracked === id) g.overworld!.tracked = null; // done: there is nothing more to follow
    const r = q.reward;
    if (r.echoes) {
      g.player.echoes += r.echoes;
      g.events.emit('Echoes', { change: 'earned', amount: r.echoes, total: g.player.echoes });
    }
    if (r.insight) changeInsight(g, r.insight, 'quest', q.title);
    if (r.vial) addVial(g);
    if (r.stones) giveStones(g, r.stones);
    if (r.weapon) takeUp(g, r.weapon, q.title);
  }
  g.events.emit('QuestChanged', { id, title: q.title, stage: to, done });
}

/**
 * A lenient quest takes the world as it finds it: a later stage whose goal is already met by the world (a boss slain, a sign found, a
 * page read) closes with every stage before it, all at once. When the last stage is met the quest is over, and what its stages
 * give is not given. Short of that a stage with a gift is not passed over: it waits for its own goal (a word with someone), so what it
 * gives is not lost, and the stages after it that are met close as soon as it does. With `lenient: 'last'`, only the final goal can
 * skip earlier stages: a discovery's horror already slain closes it, but a later page or rite does not hide an unfinished gate requirement.
 * A stage marked `optional` is never the one that closes the stages before it, whatever the leniency: its own goal closes it alone (2026-12-08:
 * the Crawling Chaos's stage, which may be met before the horrors whose stages stand before his).
 */
function settle(g: Game, id: string): void {
  const q = QUESTS[id];
  const open = stageOf(g, id);
  let last = -1;
  q.stages.forEach((s, k) => {
    if (q.lenient === 'last' && k !== q.stages.length - 1) return;
    if (s.optional) return; // an optional stage's goal closes itself alone: it never closes the stages before it
    if (k > open && s.goal.kind !== 'talk' && s.goal.kind !== 'give' && met(g, s.goal)) last = k;
  });
  if (last < 0) return;
  let to = last + 1;
  if (last < q.stages.length - 1) {
    const gifted = q.stages.findIndex((s, k) => k >= open && k <= last && s.gift);
    if (gifted >= 0) to = Math.min(to, gifted);
  }
  if (to > open) advance(g, id, to, false);
}

/** The open goals of every quest under way. */
function* openGoals(g: Game): Generator<[string, Goal]> {
  for (const [id, stage] of g.overworld?.quests ?? []) {
    const goal = QUESTS[id]?.stages[stage]?.goal;
    if (goal) yield [id, goal];
  }
}

/** Speaking with `npc`: talks with them close their stages, and gifts they ask for are handed over. */
export function talked(g: Game, npc: string): void {
  for (const [id, goal] of [...openGoals(g)]) {
    if (goal.kind === 'talk' && goal.npc === npc) advance(g, id);
    if (goal.kind === 'give' && goal.npc === npc && g.player.laudanum > 0) {
      g.player.laudanum--;
      advance(g, id);
    }
  }
}

/** Whether a goal met by the world's state (not by a word with someone) is met now. */
function met(g: Game, goal: Goal): boolean {
  const ow = g.overworld!;
  if (goal.kind === 'slay') return ow.slain.has(`boss:${goal.boss}`);
  if (goal.kind === 'reach') return ow.discovered.has(goal.sign);
  if (goal.kind === 'read') return ow.read.has(goal.doc);
  if (goal.kind === 'step') return ow.told.has(stepKey(goal.boss, goal.i));
  if (goal.kind === 'ending') return !!ow.ending;
  return goal.kind === 'seals' && sealsBroken(g) >= goal.count;
}

/** Every half second: quests that begin by themselves begin, and bosses slain, Elder Signs found and seals broken close the stages waiting on them. */
export function questSystem(g: Game): void {
  if (!g.overworld || g.frame % 30 !== 0) return;
  // Repair journals saved by the patch that let a later page/rite skip an unfinished gate requirement.
  for (const [id, stage] of g.overworld.quests) {
    const q = QUESTS[id];
    if (q?.lenient !== 'last' || met(g, q.stages[q.stages.length - 1]!.goal)) continue;
    const first = q.stages.findIndex((s) => !met(g, s.goal));
    if (first < 0 || first >= stage) continue;
    g.overworld.quests.set(id, first);
    g.events.emit('QuestChanged', { id, title: q.title, stage: first, done: false });
  }
  for (const [id, goal] of [...openGoals(g)]) {
    if (met(g, goal)) advance(g, id);
    if (QUESTS[id].lenient) settle(g, id);
  }
  for (const [id, q] of Object.entries(QUESTS)) if (q.auto && stageOf(g, id) === UNSTARTED) startQuest(g, id); // (startQuest waits on `after`)
}

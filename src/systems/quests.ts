/**
 * Quests (playtest round 1): each quest's stage, kept in the overworld and saved. A quest begins
 * when someone asks it of the investigator (npcs.ts), or by itself once the one before it is done
 * (`auto`, round 12); its stage's goal is checked as it can be met — a talk or a gift when the
 * investigator speaks with someone, a boss slain, an Elder Sign found, a page read, the waking world's seals
 * broken or the dream's ending told every half second — and the last stage's pays its reward. 2026-12-27: a hunt is counted as its
 * creatures fall (hunts.ts), a thing asked for is taken up where it lies (insight.ts), and a chain goes on as each of its links is
 * done: the next begins, and the map leads to the nearest of them that stands open. 2026-12-28: those who wait at the places of interest
 * (data/placePeople/) have a quest each, whose first stage is the word with them: whoever sends one begins it, whoever finds them first begins
 * it there, and nobody is sent back to somebody they have spoken with. Its later stages wait for an answer (answers.ts), for a thing to be set
 * down (laying.ts) or for spots to be stood at, which are looked at here every half second (visits.ts). Pure: no Three.js.
 */

import { stepKey } from '../data/discoveries';
import { errandName } from '../data/errands';
import { laidKey, replyKey, visitKey } from '../data/outsideKeys';
import { isPlaceFolk, PLACE_QUESTS } from '../data/placePeople';
import { careOf } from '../data/careFolk';
import type { CareId } from '../data/careFolk/types';
import { QUESTS, type Goal, type QuestDef, type QuestStage } from '../data/quests';
import { SHUT_INS } from '../data/shutIns';
import { openQuestion } from './answers';
import { careAsked, careOver, isAway, isGiven, isGone, isKept, isLost } from './careKept';
import type { Game } from './components';
import { DEMO } from './demo';
import { huntCount } from './hunts';
import { give } from './questGifts';
import { leaveRoad, roadsSystem } from './roads';
import { sealsBroken } from './sealCount';
import { visitSystem } from './visits';

export const UNSTARTED = -1;

/** A quest's stage: UNSTARTED, the index of the open stage, or its stage count once done. */
export const stageOf = (g: Game, id: string): number => g.overworld?.quests.get(id) ?? UNSTARTED;
export const isDone = (g: Game, id: string): boolean => stageOf(g, id) >= (QUESTS[id]?.stages.length ?? Infinity);

/** Whether a quest is one of the two that carry a road to an ending (data/roads.ts): begun, kept and ended by roads.ts, followed on the page Ways Out, and shown nowhere else. */
export const isRoad = (id: string): boolean => QUESTS[id]?.stages[0]?.goal.kind === 'road';

/** Whether a side quest is under way and can be followed (the main line leads by itself). */
export const canTrack = (g: Game, id: string): boolean => Object.hasOwn(QUESTS, id) && !QUESTS[id].main && !isRoad(id) && stageOf(g, id) !== UNSTARTED && !isDone(g, id);

/** Follows a side quest: the minimap and the map lead to it in place of the main line. Again, it is let go. False when it cannot be followed. */
export function track(g: Game, id: string): boolean {
  const ow = g.overworld;
  if (!ow) return false;
  if (ow.tracked === id) {
    ow.tracked = null;
    return true;
  }
  if (!canTrack(g, id)) return false;
  leaveRoad(g); // (one thing is followed at a time)
  ow.tracked = id;
  return true;
}

/** Whether the open stage of `id` ends with somebody lost, or given up: nothing is given for it, and nothing of the quest is left to do. */
const lostCare = (g: Game, id: string): boolean => {
  const goal = QUESTS[id]?.stages[stageOf(g, id)]?.goal;
  return goal?.kind === 'care' && careOver(g, goal.who) && !isKept(g, goal.who);
};

/** The journal's line for a quest that is over: of somebody who was in the investigator's care, by what became of them. */
export function closingLine(g: Game, id: string): string {
  const q = QUESTS[id];
  const who = q.stages.flatMap((s) => (s.goal.kind === 'care' ? [s.goal.who] : []))[0];
  if (who && isGiven(g, who)) return q.gaveDone ?? q.lostDone ?? q.done;
  return who && isLost(g, who) ? (q.lostDone ?? q.done) : q.done;
}
/** Whether it ended with somebody lost, or given up: it is over like any other, and no laurel stands beside it. */
export const endedInLoss = (g: Game, id: string): boolean => QUESTS[id].stages.some((s) => s.goal.kind === 'care' && isGone(g, s.goal.who));

/** Begins a quest (if it may begin): its first stage opens. */
export function startQuest(g: Game, id: string): boolean {
  const q = QUESTS[id];
  if (!q || !g.overworld || stageOf(g, id) !== UNSTARTED || (q.after && !isDone(g, q.after))) return false;
  g.overworld.quests.set(id, 0);
  g.events.emit('QuestChanged', { id, title: q.title, stage: 0, done: false });
  return true;
}

/**
 * Closes the open stage: the next opens, or the quest is done and pays, and its chain goes on. `to`: the stage that opens, when the world has
 * passed over some (settle); `paid`: the closed stage's gift is given (it is not for a stage the world passed over).
 */
function advance(g: Game, id: string, to = stageOf(g, id) + 1, paid = true): void {
  const ow = g.overworld!;
  const q = QUESTS[id];
  const stage = stageOf(g, id);
  const lost = lostCare(g, id);
  if (lost) [to, paid] = [q.stages.length, false]; // (a loss pays nothing, and there is nothing to go on to; what comes after the quest comes all the same)
  ow.quests.set(id, to);
  ow.hunted.delete(id); // (a hunt's count is its stage's own)
  if (paid) give(g, q.stages[stage].gift ?? {}, q.title);
  const done = to >= q.stages.length;
  const followed = done && ow.tracked === id;
  if (followed) ow.tracked = null; // done: there is nothing more to follow
  if (done && !lost) give(g, q.reward, q.title);
  g.events.emit('QuestChanged', { id, title: q.title, stage: to, done, ...(lost && { lost }) });
  if (!done) return;
  beginNext(g, id);
  if (followed) ow.tracked = firstOpen(g, id) ?? (Object.hasOwn(PLACE_QUESTS, id) ? doorOpen(g) : null); // (2026-12-27: whoever followed one link of a chain is led on along it; and whoever turned aside from it to somebody at a place, back to it)
}

/** Whether the world has already seen to all that `id` was for before anyone asked it: every horror it names is down. */
function forestalled(g: Game, id: string): boolean {
  const horrors = QUESTS[id].stages.filter((s) => s.goal.kind === 'slay');
  return horrors.length > 0 && horrors.every((s) => met(g, id, s.goal));
}

/** Whether a link's door can be come to: the free demo keeps all but two realms shut (demo.ts), and its chain ends where they do. */
const inReach = (g: Game, id: string): boolean => !g.demo || SHUT_INS.some((s) => s.quest === id && DEMO.regions.has(s.region));

/**
 * The chain goes on from `id`, which is done: the first link after it that is neither done nor forestalled begins. One under way already
 * (its door knocked at before the chain came to it) is not passed over: nothing farther along is begun until it is done.
 */
function beginNext(g: Game, id: string): void {
  let k = QUESTS[id].next;
  while (k && (isDone(g, k) || (stageOf(g, k) === UNSTARTED && forestalled(g, k)))) k = QUESTS[k].next;
  if (k && inReach(g, k)) startQuest(g, k);
}

/** The link before each in its chain. */
const BEFORE: ReadonlyMap<string, string> = new Map(Object.entries(QUESTS).flatMap(([id, q]) => (q.next ? [[q.next, id]] : [])));

/** The first link of `id`'s chain that is under way, from the chain's beginning: nobody is led past work left open nearer to them for a door farther along. */
function firstOpen(g: Game, id: string): string | null {
  let k: string | undefined = id;
  while (BEFORE.has(k)) k = BEFORE.get(k)!;
  while (k && !canTrack(g, k)) k = QUESTS[k].next;
  return k ?? null;
}

/** The first favour of the people behind the lit doors that is under way. */
const doorOpen = (g: Game): string | null => SHUT_INS.find((s) => canTrack(g, s.quest))?.quest ?? null;

/** Whether what is followed is only a door that the chain has led on to by itself, and nobody behind it has been spoken with yet: no choice of the player's is lost with it. */
function unasked(g: Game): boolean {
  const ow = g.overworld!;
  const door = SHUT_INS.find((s) => s.quest === ow.tracked);
  return !!door && stageOf(g, door.quest) === 0 && !ow.met.has(door.id);
}

/**
 * With nothing else followed, the map leads to what has just been asked (2026-12-27, asked for: "clear direction"): what was asked last is what one
 * goes to do. Somebody at a place (2026-12-28) is asked after, or come upon, of one's own will, which goes before a door the chain only points on to.
 */
function follow(g: Game, id: string): void {
  if (!canTrack(g, id)) return;
  if (g.overworld!.tracked === null || (Object.hasOwn(PLACE_QUESTS, id) && unasked(g))) g.overworld!.tracked = id;
}

/**
 * Whether the word with `npc` leaves the open stage of `id` as it is: an answer to what they are asking now is that word itself (`settled`), and
 * whoever leaves the list without one has settled nothing (2026-12-28). A question that is a stage of its own (a goal `answer`) is no such thing:
 * the word before it has been had, and nobody hears twice how they are come upon.
 */
const owed = (g: Game, id: string, npc: string): boolean =>
  !!openQuestion(g, npc)?.replies.some((r) => r.closes === id || r.passes === id) || (nextCare(g, id)?.who === npc && !careAsked(g, nextCare(g, id)!.who)); // (nor is a word with somebody who has yet to be taken into one's care: it is had with the answer that does that)

/** The care that the stage after the open one of `id` waits for. */
function nextCare(g: Game, id: string): { who: CareId } | null {
  const next = QUESTS[id].stages[stageOf(g, id) + 1]?.goal;
  return next?.kind === 'care' ? next : null;
}

/**
 * Someone has asked quest `id` of the investigator (npcs.ts): it begins, and if its first stage is a word with the same person, the word has
 * just been had. So has the word with somebody at a place who was spoken with before anybody sent one to them.
 */
export function asked(g: Game, id: string, npc: string): void {
  if (!startQuest(g, id)) return;
  const first = QUESTS[id].stages[0]!.goal;
  if (first.kind === 'talk' && (first.npc === npc || (isPlaceFolk(first.npc) && g.overworld!.met.has(first.npc))) && !owed(g, id, first.npc)) advance(g, id);
  follow(g, id);
}

/** Whether the open stage is only the word that a thing was fetched or a hunt done: the work was done, and its pay is owed whatever has fallen since. */
function earned(q: QuestDef, open: number): boolean {
  const before = q.stages[open - 1]?.goal.kind;
  return q.stages[open]!.goal.kind === 'talk' && (before === 'fetch' || before === 'hunt');
}

/**
 * A lenient quest takes the world as it finds it: a later stage whose goal is already met by the world (a boss slain, a sign found, a
 * page read) closes with every stage before it, all at once. When the last stage is met the quest is over, and what its stages
 * give is not given, but the pay for work already done (`earned`). Short of that a stage with a gift is not passed over: it waits for its
 * own goal (a word with someone), so what it gives is not lost, and the stages after it that are met close as soon as it does. A stage
 * marked `waits` is not passed over even then: the knock at a lit door, so that whoever is behind it is heard, and the first of two horrors.
 * With `lenient: 'last'`, only the final goal can skip earlier stages: a discovery's horror already slain closes it, but a later page or rite
 * does not hide an unfinished gate requirement. A stage marked `optional` is never the one that closes the stages before it, whatever the
 * leniency: its own goal closes it alone (2026-12-08: the Crawling Chaos's stage, which may be met before the horrors whose stages stand before his).
 */
function settle(g: Game, id: string): void {
  const q = QUESTS[id];
  const open = stageOf(g, id);
  let last = -1;
  q.stages.forEach((s, k) => {
    if (q.lenient === 'last' && k !== q.stages.length - 1) return;
    if (s.optional) return; // an optional stage's goal closes itself alone: it never closes the stages before it
    if (k > open && s.goal.kind !== 'talk' && s.goal.kind !== 'give' && s.goal.kind !== 'hunt' && met(g, id, s.goal)) last = k;
  });
  if (last < 0) return;
  const holds = (s: QuestStage): boolean => !!s.waits || (last < q.stages.length - 1 && !!s.gift);
  const held = q.stages.findIndex((s, k) => k >= open && k <= last && holds(s));
  const to = held < 0 ? last + 1 : held;
  if (to > open) advance(g, id, to, earned(q, open));
}

/** The open goals of every quest under way. */
function* openGoals(g: Game): Generator<[string, Goal]> {
  for (const [id, stage] of g.overworld?.quests ?? []) {
    const goal = QUESTS[id]?.stages[stage]?.goal;
    if (goal) yield [id, goal];
  }
}

/**
 * Whether the open stage waits for somebody who is not there to be waited for any more (2026-12-29; docs/IN_YOUR_CARE.md 6.3): lost out of the
 * investigator's care, or given up. No quest hangs on them: the stage is passed over, without what it would have given. Of the quests there are only
 * those of Nathaniel Peaslee (`low_ceilings`, `archives`) name one of the seven, and his care begins when both are done; so this is for a journal
 * that comes to it by another way, and for the quests still to come.
 */
const gone = (g: Game, goal: Goal): boolean =>
  ((goal.kind === 'talk' || goal.kind === 'give') && isAway(g, goal.npc)) || (goal.kind === 'answer' && isGone(g, goal.npc));

/** The one whose word, or whose question, the stage after the open one of `id` waits for. */
function nextWith(g: Game, id: string): { npc: string; asks: boolean } | null {
  const next = QUESTS[id].stages[stageOf(g, id) + 1]?.goal;
  return next?.kind === 'talk' || next?.kind === 'answer' ? { npc: next.npc, asks: next.kind === 'answer' } : null;
}

/** A word with `npc` begins (npcs.ts `talk`): what the world has met already, and what they are to be told of, is known from its first line, and not half a second into it. */
export function caughtUp(g: Game, npc: string): void {
  for (const [id, goal] of [...openGoals(g)]) if (nextWith(g, id)?.npc === npc && met(g, id, goal)) advance(g, id);
}

/** Speaking with `npc`: talks with them close their stages, and gifts they ask for are handed over. `leaves`: the quest this was not the word for (data/npcs.ts). */
export function talked(g: Game, npc: string, leaves?: string): void {
  for (const [id, goal] of [...openGoals(g)]) {
    if (id === leaves) continue;
    if (goal.kind === 'talk' && goal.npc === npc && !owed(g, id, npc)) {
      const asking = stageOf(g, id) === 0 && !QUESTS[id].auto; // sent to them for it by the link before (what began by itself, nobody has asked)
      advance(g, id);
      if (asking) follow(g, id);
    }
    if (goal.kind === 'give' && goal.npc === npc && g.player.laudanum > 0) {
      g.player.laudanum--;
      advance(g, id);
    }
  }
}

/** Whether anything told begins so (an answer to a question: whichever it was). */
const toldOf = (told: ReadonlySet<string>, begins: string): boolean => [...told].some((k) => k.startsWith(begins));

/** An answer was given to `npc` (answers.ts): the stages waiting for one close at once, so that what can be said next is asked of the quest as it stands. */
export function answered(g: Game, npc: string): void {
  for (const [id, goal] of [...openGoals(g)]) if (goal.kind === 'answer' && goal.npc === npc && met(g, id, goal)) advance(g, id);
}

/** An answer has settled the word with `npc` that the open stage of `id` waits for (answers.ts; data/asks/types.ts `Reply.closes`, `passes`): it closes and pays its gift, or is over without it (`paid` false). */
export function settled(g: Game, id: string, npc: string, paid: boolean): void {
  const goal = QUESTS[id]?.stages[stageOf(g, id)]?.goal;
  if (goal?.kind === 'talk' && goal.npc === npc) advance(g, id, stageOf(g, id) + 1, paid);
}

/** Somebody was taken into the investigator's care (careLedger.ts): the quest that has it for its goal is under way, and at that stage, whether or not anybody had sent one. */
export function cared(g: Game, who: CareId): void {
  const id = careOf(who)?.quest;
  if (!id || !Object.hasOwn(QUESTS, id)) return;
  startQuest(g, id);
  const at = QUESTS[id].stages.findIndex((s) => s.goal.kind === 'care' && s.goal.who === who);
  if (at > stageOf(g, id)) advance(g, id, at, false);
  follow(g, id);
}

/** ...and it has ended, one way or another: the stage closes at once, and the quest goes on, or is over. */
export function careEnded(g: Game, who: CareId): void {
  for (const [id, goal] of [...openGoals(g)]) if (goal.kind === 'care' && goal.who === who && met(g, id, goal)) advance(g, id);
}

/** A thing carried for somebody was set down, wherever it was (answers.ts, laying.ts): the stage that was waiting for it closes at once. */
export function laid(g: Game, thing: string): void {
  for (const [id, goal] of [...openGoals(g)]) if (goal.kind === 'lay' && goal.thing === thing && met(g, id, goal)) advance(g, id);
}

/** A spot of `id` was stood at, or what was to be done there was done (laying.ts): the last of them closes the stage at once. */
export function visited(g: Game, id: string): void {
  const goal = QUESTS[id]?.stages[stageOf(g, id)]?.goal;
  if (goal?.kind === 'visit' && met(g, id, goal)) advance(g, id);
}

/** Whether a goal met by the world's state (not by a word with someone) is met now; `id`: the quest it is of, whose hunt is counted. */
function met(g: Game, id: string, goal: Goal): boolean {
  const ow = g.overworld!;
  if (goal.kind === 'hunt') return huntCount(g, id) >= goal.n;
  if (goal.kind === 'fetch') return ow.read.has(errandName(goal.thing));
  if (goal.kind === 'slay') return ow.slain.has(`boss:${goal.boss}`);
  if (goal.kind === 'reach') return ow.discovered.has(goal.sign);
  if (goal.kind === 'read') return ow.read.has(goal.doc);
  if (goal.kind === 'step') return ow.told.has(stepKey(goal.boss, goal.i));
  if (goal.kind === 'care') return careOver(g, goal.who);
  if (goal.kind === 'ending') return !!ow.ending;
  if (goal.kind === 'answer') return toldOf(ow.told, replyKey(goal.npc, goal.question, ''));
  if (goal.kind === 'visit') return goal.spots.every((s) => ow.told.has(visitKey(id, s.id)));
  if (goal.kind === 'lay') return goal.at.some((l) => ow.told.has(laidKey(goal.thing, l.id)));
  return goal.kind === 'seals' && sealsBroken(g) >= goal.count; // (a road is met, and lost again, by roads.ts alone)
}

/** Every half second: spots stood at, bosses slain, Elder Signs found and seals broken close the stages waiting on them, and quests that begin by themselves, or come next in a chain, begin. */
export function questSystem(g: Game): void {
  if (!g.overworld || g.frame % 30 !== 0) return;
  // Repair journals saved by the patch that let a later page/rite skip an unfinished gate requirement.
  for (const [id, stage] of g.overworld.quests) {
    const q = QUESTS[id];
    if (q?.lenient !== 'last' || met(g, id, q.stages[q.stages.length - 1]!.goal)) continue;
    const first = q.stages.findIndex((s) => !met(g, id, s.goal));
    if (first < 0 || first >= stage) continue;
    g.overworld.quests.set(id, first);
    g.events.emit('QuestChanged', { id, title: q.title, stage: first, done: false });
  }
  const speaker = g.sheltered && g.player.listening !== null ? g.ecs.c.npc.get(g.player.listening) : undefined; // (while a talk is open)
  for (const [id, goal] of [...openGoals(g)]) {
    if (goal.kind === 'visit') visitSystem(g, id, goal);
    const next = nextWith(g, id);
    const waits = !!speaker && !!next?.asks && next.npc === speaker; // (they have only now asked for what is in one's pocket: what comes of it is the next word with them, and is not put as a question before it was handed over)
    if (gone(g, goal)) advance(g, id, stageOf(g, id) + 1, earned(QUESTS[id], stageOf(g, id)));
    else if (!waits && met(g, id, goal)) advance(g, id);
    if (QUESTS[id].lenient) settle(g, id);
  }
  for (const [id, q] of Object.entries(QUESTS)) {
    if (q.auto && stageOf(g, id) === UNSTARTED) startQuest(g, id); // (startQuest waits on `after`)
    if (q.next && isDone(g, id)) beginNext(g, id); // (a save from the demo, whose chain ends in Arkham, goes on from there)
  }
  roadsSystem(g);
}

/**
 * What the investigator can ask and answer (2026-12-28; docs/OUTSIDENESS.md 5): `openAsks` says which rows stand below somebody's last line
 * now, and `answer` is the only place where one is taken. A talk itself is untouched (npcs.ts `talk`): bots, tests and whoever leaves the
 * list alone play the game as it was. What they say of their own accord is in remarks.ts.
 *
 * A question that asks one of the three steps (`Reply.step`: the tall man's alone) stands open only while that step is due (steps.ts). A yes
 * takes it. A no is kept, and he leaves it at that until he has it put again (`askAgain`). What is wanting for a way out of the dream is said
 * after what they say to it (`tells`, `leads`: roads.ts). Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { asksOf } from '../data/asks';
import type { HandedPage, Inquiry, Question, Reply } from '../data/asks/types';
import { LEAN } from '../data/outside';
import { askedKey, handedKey, laidKey, markedKey, replyKey, tokenKey } from '../data/outsideKeys';
import { leadsOf } from '../data/placePeople';
import { QUESTS, type LayWith } from '../data/quests';
import { speakerDef } from '../data/speakers';
import type { Game } from './components';
import { stands } from './conditions';
import { wordWith } from './meetings';
import { canTurn, deed, outsideStage, remeasure, signed, standBy, takeStep, turn } from './outsideness';
import { give } from './questGifts';
import { answered, asked, isDone, laid, settled } from './quests';
import { carterSays, takeRoad, withheld } from './roads';
import { setSanity } from './sanity';
import { stepDue } from './steps';

/** One line of the list. `held`: it is taken by holding (an answer, or a thing given out of the hand: both are remembered); the rest by a tap. */
export interface Row {
  kind: 'ask' | 'reply' | 'lay' | 'trade' | 'leave';
  id: string; // within its kind and this person (a thing given: `thing.spot`)
  say: string; // the investigator's words, in English (`story()` shows them); the leaving and the trading row's are the screen's own, shown as they are
  asked: boolean; // put to them before: it stands dimmed, at the foot
  held: boolean;
  hold: number; // for how many seconds (0: a tap)
}

export interface Open {
  question: Question | null; // what they have asked, which stands open: its `asks` are said before the list
  rows: readonly Row[];
  leans: { id: string; after: number } | null; // the reply the light goes to by itself, a row at a time, once no hand has been on the list for so many seconds (0: it stands there from the first)
}

/** What they say or do to it, and what they hand over. */
export interface Answer {
  lines: readonly string[];
  page?: HandedPage;
}

const MOST = 3; // inquiries at a time
const NONE: Open = { question: null, rows: [], leans: null };

/** Whether the investigator has what an answer costs. */
function affords(g: Game, r: Reply): boolean {
  const { echoes = 0, laudanum = 0, doses = 0 } = r.costs ?? {};
  const p = g.player;
  return p.echoes >= echoes && p.laudanum >= laudanum && p.reagent >= doses;
}

/** The answers that can be given to `who` now: their conditions hold, and what they cost is there. */
export const repliesOf = (g: Game, who: string, q: Question): Reply[] => q.replies.filter((r) => stands(g, r, who) && affords(g, r));

/** The step of the path a question asks for, if it asks one. */
const stepAsked = (q: Question): Reply['step'] => q.replies.find((r) => r.step)?.step;

/** What they have asked and is not answered yet: the first that stands, and to which there is something to say. */
export function openQuestion(g: Game, who: string): Question | null {
  const told = g.overworld?.told;
  if (!told) return null;
  const done = (q: Question): boolean => q.replies.some((r) => told.has(replyKey(who, q.id, r.id)) && (!r.step || signed(g, r.step))); // (a step undone since then can be asked for again)
  const due = (q: Question): boolean => !stepAsked(q) || stepAsked(q) === stepDue(g);
  return asksOf(who)?.questions.find((q) => stands(g, q, who) && due(q) && !done(q) && repliesOf(g, who, q).length > 0) ?? null;
}

/** Forgets the no that a step was answered with, so that it can be asked for once more: at another meeting, and not at the same (systems/tallMan.ts). */
export function askAgain(g: Game, who: string): void {
  const told = g.overworld?.told;
  if (!told) return;
  for (const q of asksOf(who)?.questions ?? []) if (stepAsked(q)) for (const r of q.replies) told.delete(replyKey(who, q.id, r.id));
  remeasure(g);
}

/** For how many seconds an answer is held (docs/OUTSIDENESS.md 5.1 and 6.3): one of his comes easily once one has the name, and the others do not; but what a step asks is asked fairly, whoever one is by then. */
function holdOf(r: Reply, his: Reply | undefined, stage: number): number {
  if (r.step === 3) return LEAN.throne;
  if (!his || stage < 4) return LEAN.hold;
  const pull = stage === 5 ? LEAN.last : LEAN.name;
  return r === his ? pull.his : pull.other;
}

/** Whether an inquiry can be put now. One that takes a deed back stands while the deed does, and is gone with it; and nobody tells what they know of a key to one who has wronged them. */
const canAsk = (g: Game, who: string, q: Inquiry): boolean => stands(g, q, who) && !withheld(g, who, q) && (q.turn ? canTurn(g, q.turn) : !(q.once && g.overworld!.told.has(askedKey(who, q.id))));

/** The rows by which `who` sends one to somebody at a place, or can be asked the way there again, for as long as that is not over. */
const sending = (g: Game, who: string): ReadonlySet<Inquiry> => new Set(leadsOf(who).filter((p) => !isDone(g, p.quest)).flatMap((p) => p.leads.filter((l) => l.by === who).flatMap((l) => l.asks)));

/**
 * The inquiries that stand now: what takes a deed back, then those not put yet (the head of the list first), then those put before; three at most.
 * The last place of the three is kept for whoever they send one to, where that would else have gone under what they only know: a question put once
 * goes to the foot, and the way there has to be had twice.
 */
function inquiries(g: Game, who: string): Row[] {
  const all = (asksOf(who)?.inquiries ?? []).filter((q) => canAsk(g, who, q));
  const isAsked = (q: Inquiry): boolean => !q.turn && g.overworld!.told.has(askedKey(who, q.id));
  const back = all.filter((q) => q.turn);
  const fresh = all.filter((q) => !q.turn && !isAsked(q)).sort((a, b) => Number(!!b.first) - Number(!!a.first));
  const old = all.filter(isAsked);
  const list = [...back, ...fresh, ...old];
  const three = list.slice(0, MOST);
  const sends = sending(g, who);
  const way = list.find((q) => sends.has(q));
  if (way && !three.includes(way)) three[MOST - 1] = way;
  return three.map((q) => ({ kind: 'ask', id: q.id, say: q.say, asked: isAsked(q), held: !!q.turn, hold: q.turn ? LEAN.hold : 0 }));
}

/** A thing carried for somebody that can be given to `who` now (data/quests.ts `LayWith`): of every quest whose open stage is to set it down. */
function givings(g: Game, who: string): { thing: string; at: LayWith & { id: string; deed?: string } }[] {
  return [...(g.overworld?.quests ?? [])].flatMap(([id, stage]) => {
    const goal = QUESTS[id]?.stages[stage]?.goal;
    if (goal?.kind !== 'lay') return [];
    return goal.at.flatMap((l) => (l.kind === 'with' && l.npc === who && stands(g, l, who) ? [{ thing: goal.thing, at: l }] : []));
  });
}

/** What can be said to `who` now. No rows at all: there is nothing to ask of them, and the talk ends with its last line. */
export function openAsks(g: Game, who: string): Open {
  if (!g.overworld) return NONE;
  const given = givings(g, who).map((x): Row => ({ kind: 'lay', id: `${x.thing}.${x.at.id}`, say: x.at.say, asked: false, held: true, hold: LEAN.hold }));
  if (!asksOf(who) && !given.length) return NONE;
  const question = openQuestion(g, who);
  if (question) {
    const open = repliesOf(g, who, question);
    const stage = outsideStage(g);
    const his = open.find((r) => r.deed);
    const replies = open.map((r): Row => ({ kind: 'reply', id: r.id, say: r.say, asked: false, held: true, hold: holdOf(r, his, stage) }));
    const leans = his && stage >= LEAN.from ? { id: his.id, after: stage >= LEAN.starts ? 0 : LEAN.after } : null;
    return { question, leans, rows: [...replies, { kind: 'leave', id: 'leave', say: question.leave ?? t('talk.rather'), asked: false, held: false, hold: 0 }] }; // (one matter at a time: what one carries for them can be given when this is answered)
  }
  const inquired = inquiries(g, who);
  if (!given.length && !inquired.length) return NONE; // (nothing of theirs stands now: the talk ends as it always has, and a trader's wares follow it)
  const shop = speakerDef(who)?.shop;
  const trade: Row[] = shop ? [{ kind: 'trade', id: 'trade', say: t('talk.forSale'), asked: false, held: false, hold: 0 }] : [];
  const back = inquired.filter((r) => r.held); // (what is told of one's own accord stands above everything else)
  return { question: null, leans: null, rows: [...back, ...given, ...inquired.filter((r) => !r.held), ...trade, { kind: 'leave', id: 'leave', say: t('talk.goodNight'), asked: false, held: false, hold: 0 }] };
}

/** What an answer costs is given. */
function pay(g: Game, costs: NonNullable<Reply['costs']>): void {
  const { echoes = 0, laudanum = 0, doses = 0, mind = 0 } = costs;
  const p = g.player;
  p.echoes -= echoes;
  p.laudanum -= laudanum;
  p.reagent -= doses;
  if (echoes) g.events.emit('Echoes', { change: 'spent', amount: echoes, total: p.echoes });
  if (mind) setSanity(g, Math.max(Math.min(1, g.mind.sanity), g.mind.sanity - mind)); // (never the last of it)
}

/** Takes a row: the key is kept, what it does is done, and what they say to it is given back. Leaving and trading are the talk's own (ui/dialogue.ts). */
export function answer(g: Game, who: string, row: Row): Answer {
  const told = g.overworld?.told;
  if (!told) return { lines: [] };
  if (row.kind === 'lay') {
    const x = givings(g, who).find((y) => `${y.thing}.${y.at.id}` === row.id);
    if (!x) return { lines: [] };
    told.add(laidKey(x.thing, x.at.id));
    if (x.at.deed) deed(g, x.at.deed);
    laid(g, x.thing);
    wordWith(g, who);
    g.events.emit('Laid', { thing: x.thing, spot: x.at.id, at: { ...g.ecs.c.transform.get(g.player.id)!.pos } });
    return { lines: x.at.then };
  }
  const asks = asksOf(who);
  if (!asks) return { lines: [] };
  if (row.kind === 'ask') {
    const q = asks.inquiries.find((x) => x.id === row.id && canAsk(g, who, x));
    if (!q) return { lines: [] };
    told.add(askedKey(who, q.id));
    if (q.keeps) told.add(q.keeps);
    if (q.page) told.add(handedKey(who, q.page.title));
    if (q.marks) told.add(markedKey(q.marks));
    if (q.turn) turn(g, q.turn);
    if (q.stood) standBy(g, who);
    if (q.gives) give(g, q.gives, speakerDef(who)?.name ?? '');
    if (q.turn) wordWith(g, who);
    if (q.starts) asked(g, q.starts, who);
    g.events.emit('Answered', { who, id: q.id, kind: 'ask' });
    return { lines: q.tells ? [...q.then, ...carterSays(g)] : q.then, ...(q.page && { page: q.page }) };
  }
  const question = row.kind === 'reply' ? openQuestion(g, who) : null;
  const r = question && repliesOf(g, who, question).find((x) => x.id === row.id);
  if (!question || !r) return { lines: [] };
  if (r.costs) pay(g, r.costs);
  told.add(replyKey(who, question.id, r.id));
  if (r.keeps) told.add(r.keeps);
  if (r.page) told.add(handedKey(who, r.page.title));
  if (r.deed) deed(g, r.deed);
  if (r.turn) turn(g, r.turn);
  if (r.step) takeStep(g, r.step);
  if (r.stood || r.token) standBy(g, who);
  if (r.token) told.add(tokenKey(who));
  if (r.gives) give(g, r.gives, speakerDef(who)?.name ?? '');
  if (r.starts) asked(g, r.starts, who);
  if (r.closes) settled(g, r.closes, who, true);
  if (r.passes) settled(g, r.passes, who, false);
  if (r.leads) takeRoad(g, r.leads);
  answered(g, who);
  wordWith(g, who);
  g.events.emit('Answered', { who, id: `${question.id}.${r.id}`, kind: 'reply', ...(r.deed && { deed: r.deed }) });
  return { lines: r.leads ? [...r.then, ...carterSays(g, r.leads)] : r.then, ...(r.page && { page: r.page }) };
}

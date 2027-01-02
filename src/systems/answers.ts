/**
 * What the investigator can ask and answer (2026-12-28; docs/OUTSIDENESS.md 5): `openAsks` says which rows stand below somebody's last line
 * now, and `answer` is the only place where one is taken. A talk itself is untouched (npcs.ts `talk`): bots, tests and whoever leaves the
 * list alone play the game as it was. What they say of their own accord is in remarks.ts.
 *
 * A question that asks one of the three steps (`Reply.step`: the tall man's alone) stands open only while that step is due (steps.ts). A yes
 * takes it. A no is kept, and he leaves it at that until he has it put again (`askAgain`). What is wanting for a way out of the dream is said
 * after what they say to it (`tells`, `leads`: roads.ts). To ask something back (`Reply.asking`) is no answer: it is a tap like any inquiry,
 * nothing is decided by it, and the question goes on standing. Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { asksOf } from '../data/asks';
import { refused } from '../data/asks/tallManSteps';
import type { HandedPage, Inquiry, Question, Reply } from '../data/asks/types';
import { careOf } from '../data/careFolk';
import type { CareId } from '../data/careFolk/types';
import { LEAN } from '../data/outside';
import { askedKey, handedKey, laidKey, lineKey, markedKey, replyKey, tokenKey } from '../data/outsideKeys';
import { leadsOf } from '../data/placePeople';
import { QUESTS, type LayWith } from '../data/quests';
import { speakerDef } from '../data/speakers';
import { careAsked, careOpen, careOver, isGone } from './careKept';
import { beginCare, giveUp } from './care';
import type { Game } from './components';
import { atCourt, courtAnswered, courtAsks } from './courtTalk';
import { ofTheGone, stands } from './conditions';
import { endGame } from './endings';
import { ended } from './endings';
import { askBack, justAskedBack, sameMeeting, wordWith } from './meetings';
import { canTurn, deed, keepGood, outsideStage, remeasure, signed, standBy, takeStep, turn } from './outsideness';
import { goBy } from './fairCopy';
import { canShow, openGate, showTurnings, standAside } from './guide';
import { give } from './questGifts';
import { answered, asked, isDone, laid, settled } from './quests';
import { carterSays, needs, takeRoad, withheld } from './roads';
import { setSanity } from './sanity';
import { stepDue } from './steps';
import { hisAnswer, stepAnswered, stepJustAnswered } from './tallManSays';

/** One line of the list. `held`: it is taken by holding (an answer, or a thing given out of the hand: both are remembered); the rest by a tap. */
export interface Row {
  kind: 'ask' | 'reply' | 'lay' | 'trade' | 'leave';
  id: string; // within its kind and this person (a thing given: `thing.spot`)
  say: string; // the investigator's words, in English (`story()` shows them); the leaving and the trading row's are the screen's own, shown as they are
  asked: boolean; // put to them before: it stands dimmed, at the foot
  held: boolean;
  hold: number; // for how many seconds (0: a tap)
  shows?: Reply['shows']; // what is seen and heard while it is held (ui/heldWords.ts, render/audio/heldAudio.ts)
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
  over?: true; // and the talk is over with it: there is something to go and do now
  eased?: true; // it was well said, and has taken something off the page (data/good.ts)
}

const MOST = 3; // inquiries at a time
const NONE: Open = { question: null, rows: [], leans: null };

/** Whether the investigator has what an answer costs. */
function affords(g: Game, r: Reply): boolean {
  const { echoes = 0, laudanum = 0, doses = 0 } = r.costs ?? {};
  const p = g.player;
  return p.echoes >= echoes && p.laudanum >= laudanum && p.reagent >= doses;
}

/** Whether somebody could be taken into one's care now: one at a time, and nobody once an ending has been told (careLedger.ts). */
const mayCare = (g: Game, r: Reply): boolean => (!r.yields || careOpen(g) === r.yields) && (!r.cares || (!careOpen(g) && !careOver(g, r.cares) && !ended(g)));

/** What a row says its lines by, in the save and at a meeting. */
const rowOf = (kind: 'ask' | 'reply', id: string): string => `${kind}.${id}`;

/** How many of a row's lines have been said, where it says them one at a time. */
const saidOf = (g: Game, who: string, row: string, lines: readonly string[]): number => lines.filter((_, n) => g.overworld!.told.has(lineKey(who, row, n))).length;

/** What is said to a row now: all of it, or, where it says one line at a time, the next; and after the last of them that one again (an inquiry), or the first (a reply). */
function linesOf(g: Game, who: string, kind: 'ask' | 'reply', x: Inquiry | Reply): readonly string[] {
  if (!x.inTurn) return x.then;
  const told = g.overworld!.told;
  const row = rowOf(kind, x.id);
  let n = saidOf(g, who, row, x.then);
  if (n >= x.then.length && kind === 'ask') return x.then.slice(-1);
  if (n >= x.then.length) {
    for (let k = 0; k < x.then.length; k++) told.delete(lineKey(who, row, k));
    n = 0;
  }
  told.add(lineKey(who, row, n));
  return x.then.slice(n, n + 1);
}

/** What was asked back of somebody at a meeting is known by this. */
const backOf = (who: string, q: Question, r: Reply): string => `${who}.${q.id}.${r.id}`;

/** Whether it can be asked back now: once a meeting, and where they have a new line for it each time, for as long as they have one. */
const mayAskBack = (g: Game, who: string, q: Question, r: Reply): boolean => !r.asking || (!justAskedBack(g, backOf(who, q, r)) && !(r.inTurn && saidOf(g, who, rowOf('reply', r.id), r.then) >= r.then.length));

/** The answers that can be given to `who` now: their conditions hold, and what they cost is there. */
export const repliesOf = (g: Game, who: string, q: Question): Reply[] => q.replies.filter((r) => stands(g, r, who) && affords(g, r) && mayCare(g, r) && mayAskBack(g, who, q, r) && !(r.ends && needs(g, r.ends).length) && (!r.opens || canShow(g))); // (and nothing is wanting for the end that it brings; and a Gate that stands open is not asked for)

/** Whom a question would bring into the investigator's care, if it is such a one: it stands open beside everything else, for as long as one likes, and is no matter that has to be settled first. */
export const caresFor = (q: Question | null): CareId | undefined => q?.replies.find((r) => r.cares)?.cares;

/**
 * A step that was refused and of which the investigator has spoken himself (`Inquiry.reopens`): the question that asks for it stands again for as long as that talk lasts, and for that only. What was
 * refused stays refused until it is taken: whoever goes without an answer is not asked by him the next time.
 */
const reopened = new WeakMap<Game, string>();
/** A talk begins: what was opened again in the last one is shut. */
export const talkBegins = (g: Game): void => void reopened.delete(g);

/** The step of the path a question asks for, if it asks one. */
const stepAsked = (q: Question): Reply['step'] => q.replies.find((r) => r.step)?.step;

/** What they have asked and is not answered yet, one after the other: each that stands, and to which there is something to say. */
export function openQuestions(g: Game, who: string): readonly Question[] {
  const told = g.overworld?.told;
  if (!told) return [];
  const done = (q: Question): boolean => {
    const care = caresFor(q);
    if (!care) return settledBy(q);
    if (careAsked(g, care) || !q.replies.some((r) => r.cares && mayCare(g, r))) return true; // (it was said, and nothing takes it back; or somebody else needs him now)
    return settledBy(q) && sameMeeting(g, who); // (whatever else was answered: it is asked again the next time)
  };
  const settledBy = (q: Question): boolean => !q.anew && q.replies.some((r) => told.has(replyKey(who, q.id, r.id)) && (!r.step || signed(g, r.step))); // (a step undone since then can be asked for again)
  const again = reopened.get(g);
  const due = (q: Question): boolean => !stepAsked(q) || (stepAsked(q) === stepDue(g) && !stepJustAnswered(g)); // (never two at one meeting)
  return asksOf(who)?.questions.filter((q) => (!atCourt(who) || courtAsks(g, q.id)) && (q.id === again || stands(g, q, who)) && due(q) && (q.id === again || !done(q)) && repliesOf(g, who, q).some((r) => !r.asking)) ?? []; // (to ask something back is no answer)
}

/** The first of them: one matter at a time. */
export const openQuestion = (g: Game, who: string): Question | null => openQuestions(g, who)[0] ?? null;

/** What somebody says while somebody else is in the investigator's care, where they would else have asked him to take them into it (data/careFolk/types.ts `waits`). */
export function careWaits(g: Game, who: string): readonly string[] {
  const other = careOpen(g);
  const care = asksOf(who)?.questions.filter((q) => stands(g, q, who)).map(caresFor).find((id) => id && id !== other && !careOver(g, id));
  return other && care ? (careOf(care)?.waits ?? []) : [];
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
  if (r.asking) return 0; // (nothing is decided by it: a tap, like any inquiry)
  if (r.held) return r.held;
  if (r.step === 3) return LEAN.throne;
  if (!his || stage < 4) return LEAN.hold;
  const pull = stage === 5 ? LEAN.last : LEAN.name;
  return r === his ? pull.his : pull.other;
}

/** Whether an inquiry is about somebody it sends one to, who was lost since or given up, and was not written for that: nobody is sent after them, or asked for the way to them, any more. */
const sendsToGone = (g: Game, who: string, q: Inquiry): boolean => leadsOf(who).some((p) => isGone(g, p.id) && !ofTheGone(q, p.id) && p.leads.some((l) => l.by === who && l.asks.includes(q)));

/** Whether the step a question asks for is the one that is due. */
const stepOpen = (g: Game, who: string, id: string): boolean => asksOf(who)!.questions.some((q) => q.id === id && stepAsked(q) === stepDue(g));

/** Whether an inquiry can be put now. One that takes a deed back stands while the deed does, and is gone with it; and nobody tells what they know of a key to one who has wronged them. */
const canAsk = (g: Game, who: string, q: Inquiry): boolean => stands(g, q, who) && !sendsToGone(g, who, q) && !withheld(g, who, q) && !(q.reopens && (stepJustAnswered(g) || !stepOpen(g, who, q.reopens))) && (q.turn ? canTurn(g, q.turn) : !(q.once && g.overworld!.told.has(askedKey(who, q.id))));

/** The rows by which `who` sends one to somebody at a place, or can be asked the way there again, for as long as that is not over. */
const sending = (g: Game, who: string): ReadonlySet<Inquiry> => new Set(leadsOf(who).filter((p) => !isDone(g, p.quest)).flatMap((p) => p.leads.filter((l) => l.by === who).flatMap((l) => l.asks)));

/**
 * The inquiries that stand now: what takes a deed back, then those not put yet (the head of the list first), then those put before; three at most.
 * The last place of the three is kept for whoever they send one to, where that would else have gone under what they only know: a question put once
 * goes to the foot, and the way there has to be had twice.
 */
function inquiries(g: Game, who: string): Row[] {
  const all = (asksOf(who)?.inquiries ?? []).filter((q) => canAsk(g, who, q));
  const isAsked = (q: Inquiry): boolean => !q.turn && !q.held && !q.reopens && g.overworld!.told.has(askedKey(who, q.id));
  const back = all.filter((q) => q.turn || q.held);
  const fresh = all.filter((q) => !q.turn && !q.held && !isAsked(q)).sort((a, b) => Number(!!b.first) - Number(!!a.first));
  const old = all.filter(isAsked);
  const list = [...back, ...fresh, ...old];
  const three = list.slice(0, MOST);
  const sends = sending(g, who);
  const way = list.find((q) => sends.has(q));
  if (way && !three.includes(way)) three[MOST - 1] = way;
  return three.map((q) => ({ kind: 'ask', id: q.id, say: q.say, asked: isAsked(q), held: !!q.turn || !!q.held, hold: q.turn || q.held ? LEAN.hold : 0 }));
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
  const care = !!caresFor(question);
  if (question) {
    const open = repliesOf(g, who, question);
    const stage = outsideStage(g);
    const his = open.find((r) => r.deed);
    const replies = open.map((r): Row => ({ kind: 'reply', id: r.id, say: r.say, asked: false, held: !r.asking, hold: holdOf(r, his, stage), ...(r.shows && { shows: r.shows }) }));
    const leans = his && stage >= LEAN.from ? { id: his.id, after: stage >= LEAN.starts ? 0 : LEAN.after } : null;
    const besides = care ? inquiries(g, who) : []; // (what can be asked of them, and told them, stands beside a question that may stand open for ever)
    return { question, leans, rows: [...besides.filter((r) => r.held), ...replies, ...(care ? given : []), ...besides.filter((r) => !r.held), { kind: 'leave', id: 'leave', say: question.leave ?? t('talk.rather'), asked: false, held: false, hold: 0 }] }; // (one matter at a time: what one carries for them can be given when this is answered)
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
    const eased = keepGood(g, laidKey(x.thing, x.at.id), true) > 0;
    if (x.at.deed) deed(g, x.at.deed);
    laid(g, x.thing);
    wordWith(g, who);
    g.events.emit('Laid', { thing: x.thing, spot: x.at.id, at: { ...g.ecs.c.transform.get(g.player.id)!.pos } });
    return { lines: x.at.then, ...(eased && { eased }) };
  }
  const asks = asksOf(who);
  if (!asks) return { lines: [] };
  if (row.kind === 'ask') {
    const q = asks.inquiries.find((x) => x.id === row.id && canAsk(g, who, x));
    if (!q) return { lines: [] };
    const eased = keepGood(g, askedKey(who, q.id), true) > 0;
    if (q.book) goBy(g, q.book);
    if (q.reopens) reopened.set(g, q.reopens);
    if (q.keeps) told.add(q.keeps);
    if (q.page) told.add(handedKey(who, q.page.title));
    if (q.marks) told.add(markedKey(q.marks));
    if (q.turn) turn(g, q.turn);
    if (q.stood) standBy(g, who);
    if (q.gives) give(g, q.gives, speakerDef(who)?.name ?? '');
    if (q.turn) wordWith(g, who);
    if (q.starts) asked(g, q.starts, who);
    g.events.emit('Answered', { who, id: q.id, kind: 'ask' });
    const then = linesOf(g, who, 'ask', q);
    return { lines: q.tells ? [...then, ...carterSays(g)] : then, ...(q.page && { page: q.page }), ...(eased && { eased }) };
  }
  const question = row.kind === 'reply' ? openQuestion(g, who) : null;
  const r = question && repliesOf(g, who, question).find((x) => x.id === row.id);
  if (!question || !r) return { lines: [] };
  if (r.asking) {
    askBack(g, backOf(who, question, r));
    g.events.emit('Answered', { who, id: `${question.id}.${r.id}`, kind: 'ask' });
    return { lines: linesOf(g, who, 'reply', r), ...(r.page && { page: r.page }) };
  }
  if (r.ends) {
    endGame(g, r.ends); // (the talk is closed by it, and the scene has the screen: ui/dialogue.ts)
    return { lines: [] };
  }
  if (r.costs) pay(g, r.costs);
  let eased = !question.anew && keepGood(g, replyKey(who, question.id, r.id), true) > 0; // (and if it was the good one of them, the page is the lighter for it at once)
  if (r.keeps) eased = keepGood(g, r.keeps, true) > 0 || eased; // (his courtesy turned down is a good thing: data/good.ts)
  if (r.page) told.add(handedKey(who, r.page.title));
  if (r.cares) beginCare(g, r.cares);
  if (r.yields) giveUp(g, r.yields);
  else if (r.deed) deed(g, r.deed); // (somebody given up is a deed of its own: careLedger.ts)
  if (r.turn) turn(g, r.turn);
  if (r.step) {
    takeStep(g, r.step);
    told.delete(refused(r.step)); // (and undone, it can be asked for once more: no earlier no of his stands in the way of it)
    for (const x of question.replies) if (!x.step) told.delete(replyKey(who, question.id, x.id));
  }
  if (stepAsked(question)) stepAnswered(g);
  if (atCourt(who)) courtAnswered(g, r.id);
  talkBegins(g);
  if (r.book) goBy(g, r.book);
  if (r.stood || r.token) standBy(g, who);
  if (r.token) told.add(tokenKey(who));
  if (r.gives) give(g, r.gives, speakerDef(who)?.name ?? '');
  if (r.starts) asked(g, r.starts, who);
  if (r.closes) settled(g, r.closes, who, true);
  if (r.passes) settled(g, r.passes, who, false);
  if (r.leads) takeRoad(g, r.leads);
  answered(g, who);
  wordWith(g, who);
  const then = [...linesOf(g, who, 'reply', r), ...hisAnswer(g, who, question.id, r.id)];
  g.events.emit('Answered', { who, id: `${question.id}.${r.id}`, kind: 'reply', ...(r.deed && { deed: r.deed }) });
  if (r.opens) { // (the Guide: systems/guide.ts)
    const heard = showTurnings(g);
    if (heard.opens) openGate(g);
    return { lines: [...then, ...heard.lines], ...(heard.opens && { over: true }) };
  }
  if (r.aside) return { lines: standAside(g) ? then : [], over: true };
  return { lines: r.leads ? [...then, ...carterSays(g, r.leads)] : then, ...(r.page && { page: r.page }), ...(eased && { eased }) };
}

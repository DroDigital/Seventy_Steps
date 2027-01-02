/**
 * The three roads to the three endings (2026-12-28; docs/OUTSIDENESS.md 9): what is still wanting for each, who counts as a voice, which turnings
 * of the key are known, who could give what is wanting and what that takes, and which road is followed. Asked by the Court, the Guide, the
 * sign, the journal, the talks and the lead; where the nearest of it lies is roadLead.ts's to say, and in what words roadWords.ts's. All of it is read from what is saved, so that whatever was done before anybody asked counts, and a voice that is lost is told
 * like one that is won. What is asked for in every frame is worked out once, and again when something of it has changed. Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { asksOf } from '../data/asks';
import type { Inquiry, Question } from '../data/asks/types';
import { DEEDS } from '../data/deeds';
import type { EndingId } from '../data/endings';
import { npcDef } from '../data/npcs';
import { OUTSIDE, WEIGHT } from '../data/outside';
import { CLAIM, heardKey, HE_SPOKE, ledKey, pickedKey, replyKey, roadKey, ROADS_TOLD, stoodKey, turnedKey, turningKey, voiceKey, wholeKey } from '../data/outsideKeys';
import { placePerson } from '../data/placePeople';
import { QUESTS } from '../data/quests';
import { REGIONS } from '../data/regions';
import { CARTER, CARTER_SAYS, ERRANDS_OF, MAIN_FAVOUR, ROAD_IDS, ROAD_QUEST, ROADS, ROADS_ASKED, SAME_VOICE, SOLD, THE_WORDS, type NeedKind } from '../data/roads';
import { shutIn } from '../data/shutIns';
import { SPEAKERS } from '../data/speakers';
import { NINTH, TURNINGS, type Turning } from '../data/turnings';
import { worldLayout } from '../world/placements';
import { caresFor, openQuestion, openQuestions, repliesOf } from './answers';
import { isGone } from './careKept';
import type { Game } from './components';
import { stands } from './conditions';
import { copyDue } from './fairCopy';
import { COURT_SIGN, courtOpen, ended } from './endings';
import { foundIn } from './offers';
import { byHisCopy, canTurn, claimed, freeHand, heraldOpen, isDone as deedDone, isTurned, namesRead, outsideness, remeasure, signed, toldNow, type Step } from './outsideness';
import { isDone, stageOf, UNSTARTED } from './quests';
import { landsFallen, wanting } from './steps';
import { PASSAGES } from './veil';

/** One thing that is wanting. */
export type Need =
  | { kind: 'words' } // Dr. Willett's favour done, or the leaf from Charles Ward
  | { kind: 'voices'; have: number; of: number }
  | { kind: 'turnings'; have: number; of: number } // of the eight that others know
  | { kind: 'ninth' } // Carter's
  | { kind: 'hand'; step: Step } // a step on his path stands: the last one taken, for where it is undone hangs on it
  | { kind: 'sky' } // nothing has claimed him yet
  | { kind: 'step'; n: Step; lines: number; lands: number } // (neither: it is due, and he will want to see the page)
  | { kind: 'names' };

type Told = Pick<Game, 'overworld'>;

// --- what is known, worked out once ---------------------------------------------------------------------------------------------------------

interface Known {
  token: object; // of what has been told (outsideness.ts `toldNow`)
  count: string; // of what else it is read from
  names: readonly string[];
  standing: readonly string[];
  turnings: readonly Turning[];
  ahead: Map<EndingId, { at: number; list: readonly Ahead[] }>;
}
const kept = new WeakMap<object, Known>();

/** As the world stands: worked out anew only when something was told, a quest went on, a page was read, a horror fell or somebody was met. */
function known(g: Game): Known {
  const ow = g.overworld!;
  let stages = 0;
  for (const n of ow.quests.values()) stages += n + 1;
  const [token, count] = [toldNow(g), `${ow.quests.size}|${stages}|${ow.read.size}|${ow.slain.size}|${ow.met.size}|${g.mind.insight}`];
  const was = kept.get(ow);
  if (was && was.token === token && was.count === count) return was;
  const names = whoIsNamed(g);
  const now: Known = { token, count, names, standing: whoStands(g, names), turnings: whichTurnings(g), ahead: new Map() };
  kept.set(ow, now);
  return now;
}

/** Another object as soon as anything of all this has changed: for whoever keeps what was worked out from it (roadLead.ts). */
export const roadsNow = (g: Game): object => known(g);

// --- voices -----------------------------------------------------------------------------------------------------------------------------------

/** Whose voice somebody's is: their own, but for two who are one man. */
export const voiceOf = (who: string): string => SAME_VOICE[who] ?? who;

/** The favours somebody has to ask, by their quests, the first of them first: a side quest that is thanked for, begun by them or theirs by their door or their place. What the main road asks is nobody's favour, but for one (data/roads.ts `MAIN_FAVOUR`). */
export function favoursOf(who: string): readonly string[] {
  const kept = favours.get(who);
  if (kept) return kept;
  const npc = npcDef(who);
  const begun = (npc?.topics ?? []).flatMap((x) => (x.starts && !QUESTS[x.starts]?.main ? [x.starts] : []));
  const all = [MAIN_FAVOUR[who], shutIn(who)?.quest, placePerson(who)?.quest, npc?.thanks?.quest, ...begun];
  const theirs = [...new Set(all.filter((id): id is string => !!id && Object.hasOwn(QUESTS, id)))];
  favours.set(who, theirs);
  return theirs;
}
const favours = new Map<string, readonly string[]>(); // (it is asked of everybody at once, each time anything has changed)
/** The first of them. */
export const favourOf = (who: string): string | undefined => favoursOf(who)[0];

/** The land somebody is of, by its place in the order of the lands. */
let lands: ReadonlyMap<string, number> | null = null;
function landRank(who: string): number {
  lands ??= new Map(
    SPEAKERS.map((s) => {
      const sign = npcDef(s.id)?.sign;
      const land = shutIn(s.id)?.region ?? placePerson(s.id)?.region ?? worldLayout().signs.find((x) => x.id === sign)?.region;
      const at = REGIONS.findIndex((r) => r.id === land);
      return [s.id, at < 0 ? REGIONS.length : at];
    }),
  );
  return lands.get(who) ?? REGIONS.length;
}

/** The deeds that can be done to somebody, or before their eyes, by whose voice is lost with them. */
let about: ReadonlyMap<string, readonly string[]> | null = null;
function deedsTo(who: string): readonly string[] {
  if (!about) {
    const by = new Map<string, string[]>();
    for (const [id, d] of Object.entries(DEEDS)) {
      if (d.about) by.set(voiceOf(d.about), [...(by.get(voiceOf(d.about)) ?? []), id]);
    }
    about = by;
  }
  return about.get(voiceOf(who)) ?? [];
}

/** What was done to somebody and has not been put right. */
export const wrongsTo = (g: Told, who: string): readonly string[] => deedsTo(who).filter((id) => deedDone(g, id) && !isTurned(g, id));
export const wronged = (g: Told, who: string): boolean => wrongsTo(g, who).length > 0;

/** Each once, in the order in which it was done: whoever he stood by, with a word or with the hand, and whoever he put everything right with again. Less whoever is gone, and whom he has wronged since. */
function whoIsNamed(g: Game): string[] {
  const seen = new Set<string>();
  return [...g.overworld!.told].flatMap((key) => {
    const who = key.startsWith(STOOD) ? key.slice(STOOD.length) : key.startsWith(TURNED) ? DEEDS[key.slice(TURNED.length)]?.about : undefined;
    if (!who || seen.has(voiceOf(who)) || isGone(g, who) || wronged(g, who)) return [];
    seen.add(voiceOf(who));
    return [who];
  });
}
const STOOD = stoodKey('');
const TURNED = turnedKey('');

/** The names on the page *Those I stood by* (docs/OUTSIDENESS.md 8.1; counted in standing.ts). A favour alone brings nobody onto it. */
export const namesStoodBy = (g: Game): readonly string[] => (g.overworld ? known(g).names : []);

/** Whether somebody was of use to: one of those names, or a favour of theirs done to its end. (Whether something was done to them besides is `wronged`.) */
const served = (g: Game, who: string, named: ReadonlySet<string>): boolean => named.has(voiceOf(who)) || favoursOf(who).some((id) => isDone(g, id));

function whoStands(g: Game, names: readonly string[]): string[] {
  const named = new Set(names.map(voiceOf));
  const everybody = [...SPEAKERS.map((s) => s.id), ...names.filter((id) => !SPEAKERS.some((s) => s.id === id))];
  const seen = new Set<string>();
  return everybody
    .filter((id) => {
      if (isGone(g, id) || seen.has(voiceOf(id)) || !served(g, id, named) || wronged(g, id)) return false; // (whoever was lost notices nobody's going, whatever one had done for them before)
      seen.add(voiceOf(id));
      return true;
    })
    .sort((a, b) => landRank(a) - landRank(b));
}

/** Who would notice if he did not wake, by the order of the lands: everybody he stood by or has put things right with, and everybody whose favour is done, less those he has wronged and not put it right with. */
export const standing = (g: Game): readonly string[] => (g.overworld ? known(g).standing : []);

/** Whether somebody is one of them. */
export const isVoice = (g: Game, who: string): boolean => standing(g).some((id) => voiceOf(id) === voiceOf(who));

/** Those who would call him back: the same, and nobody once their names have been read at the throne (docs/OUTSIDENESS.md 9.4). */
export const voices = (g: Game): readonly string[] => (namesRead(g) ? [] : standing(g));

/** The same, those he did most for first: whoever he stood by with a word and with the hand, then by the length of what was done for them. For the key at the Court, which shows seven of them. */
export function dearest(g: Game): readonly string[] {
  const named = new Set(namesStoodBy(g).map(voiceOf));
  const much = (id: string): number => favoursOf(id).filter((q) => isDone(g, q)).reduce((n, q) => n + QUESTS[q]!.stages.length, 0) + (named.has(voiceOf(id)) ? 2 : 0);
  return [...voices(g)].sort((a, b) => much(b) - much(a)); // (at a tie, the order of the lands)
}

// --- the words and the turnings -------------------------------------------------------------------------------------------------------------

/** The words for a gate: Dr. Willett gives them for Curwen's fall, and the same half stands on the leaf that Charles Ward gives. */
export const wordsKnown = (g: Game): boolean => isDone(g, THE_WORDS.quest) || !!g.overworld?.told.has(replyKey(...THE_WORDS.leaf));

/** Whether he knows who has them: he has met the doctor, or Carter has named him, or the last hall is behind him and the need is at hand. */
export const wordsHeard = (g: Game): boolean => {
  const ow = g.overworld;
  return !!ow && (ow.met.has(THE_WORDS.who) || stageOf(g, THE_WORDS.quest) !== UNSTARTED || ow.told.has(heardKey(CARTER, 'words')) || courtOpen(g));
};

function whichTurnings(g: Game): Turning[] {
  if (__DEMO__) return [];
  const { told, read } = g.overworld!;
  const order = [...told].flatMap((k) => (k.startsWith(turningKey('')) ? [k.slice(turningKey('').length)] : []));
  const has = TURNINGS.filter((x) => told.has(turningKey(x.from)) || (x.doc !== undefined && read.has(x.doc)));
  return has.sort((a, b) => order.indexOf(a.from) - order.indexOf(b.from)); // (a page read before anybody spoke of a key has no place in the order, and stands first)
}

/** The turnings he knows of those that others have, in the order he was told them. */
export const turnings = (g: Game): readonly Turning[] => (g.overworld ? known(g).turnings : []);
/** The last of the nine is Randolph Carter's to give. */
export const ninthKnown = (g: Told): boolean => !__DEMO__ && !!g.overworld?.told.has(turningKey(NINTH.from));

/** The row on somebody's list by which they tell what they know of the key. */
export const turningRow = (who: string): Inquiry | undefined => asksOf(who)?.inquiries.find((q) => q.keeps === turningKey(who));

/** Whether an inquiry of `who` is kept back from one who has wronged them: what they know of the key (docs/OUTSIDENESS.md 9.3). What was sold to him is no wrong. */
export const withheld = (g: Told, who: string, q: Inquiry): boolean => !q.turn && !!q.keeps?.startsWith(turningKey('')) && wrongsTo(g, who).some((id) => !SOLD.includes(id));

// --- what is wanting ------------------------------------------------------------------------------------------------------------------------

/** What is still wanting for an ending, what comes first of it first; none of it: it can be had where it is had. */
export function needs(g: Game, id: EndingId): Need[] {
  if (__DEMO__ || !g.overworld) return [{ kind: 'sky' }]; // (there is no way out of the demo's two lands)
  const hand: Need[] = freeHand(g) ? [] : [{ kind: 'hand', step: signed(g, 3) ? 3 : signed(g, 2) ? 2 : 1 }];
  if (id === 'seal') {
    const have = voices(g).length;
    return [...hand, ...(wordsKnown(g) ? [] : [{ kind: 'words' } as const]), ...(have < ROADS.voices ? [{ kind: 'voices', have, of: ROADS.voices } as const] : [])];
  }
  if (id === 'silver_key') {
    const have = Math.min(ROADS.turnings, turnings(g).length);
    return [...hand, ...(have < ROADS.turnings ? [{ kind: 'turnings', have, of: ROADS.turnings } as const] : []), ...(ninthKnown(g) ? [] : [{ kind: 'ninth' } as const])];
  }
  if (!claimed(g)) return [{ kind: 'sky' }];
  const next = wanting(g);
  if (next) return [{ kind: 'step', n: next.step, lines: next.lines, lands: next.lands }];
  if (!heraldOpen(g)) return [{ kind: 'step', n: 3, lines: Math.ceil((OUTSIDE.herald - outsideness(g)) / WEIGHT.silence), lands: 0 }];
  return standing(g).length && !namesRead(g) ? [{ kind: 'names' }] : [];
}

/** The endings that can be had now, wherever they are had: none once one of them has been told. */
export const openEndings = (g: Game): EndingId[] => (ended(g) ? [] : ROAD_IDS.filter((id) => !needs(g, id).length));

/** The endings that can be had at this Elder Sign: at the Court's, once Azathoth slumbers, those of its two that want nothing any more (2026-12-28: both stood there for whoever came, and the ending was picked), and none once the dream has ended. */
export const courtEndings = (g: Game, sign: string): EndingId[] => (!__DEMO__ && sign === COURT_SIGN && courtOpen(g) ? openEndings(g).filter((id) => id !== 'silver_key') : []);

/** Whether he has been told how to go on after the last hall and nothing of it is ready: what the tracker says under the main step, from Carter's first talk on. */
export const noWayYet = (g: Game): boolean => !__DEMO__ && !!g.overworld?.met.has(CARTER) && !ended(g) && !openEndings(g).length;

// --- who could give it ----------------------------------------------------------------------------------------------------------------------

/**
 * How something wanting is had. With somebody: `tell` them that it is over; go on with what was promised them (`promised`); hear what is on
 * their mind (`ask`); answer what they have asked (`answer`); put something right with them (`right`); ask what they know of a key (`key`).
 * And: read a `page`; the `words`, which are a favour of their own; the last piece of the key (`ninth`); a step undone (`undo`); go up to
 * the tall man (`hill`), or go by his fair copy of the page (`copy`); something to fall in a land where nothing has (`land`); the `names`.
 */
export type How = 'tell' | 'promised' | 'ask' | 'answer' | 'right' | 'key' | 'page' | 'words' | 'ninth' | 'undo' | 'hill' | 'copy' | 'land' | 'names';
export interface Ahead {
  need: NeedKind;
  how: How;
  cost: number; // in errands (data/roads.ts `ERRANDS_OF`)
  who?: string; // with whom
  quest?: string; // the favour that goes with it
  boss?: string; // the horror of that favour, while it still stands
  deed?: string; // what is to be put right
  doc?: string; // the page
  step?: Step; // the step to be undone
}
/** What one of them is kept by, when it is picked on the page. */
export const aheadId = (a: Ahead): string => a.doc ?? a.who ?? a.how;

/** The first horror still up that a quest asks for, from its open stage on. */
const stillUp = (g: Game, quest: string): string | undefined => {
  const from = Math.max(0, stageOf(g, quest));
  return QUESTS[quest]!.stages.flatMap((s, i) => (i >= from && s.goal.kind === 'slay' && !g.overworld!.slain.has(`boss:${s.goal.boss}`) ? [s.goal.boss] : []))[0];
};

/** Whether nothing is left of a quest but the word that it is over: every horror of it is down, or its last stage is open and is a word with them. */
function over(g: Game, quest: string): boolean {
  const { stages } = QUESTS[quest]!;
  if (stages.some((s) => s.goal.kind === 'slay')) return !stillUp(g, quest);
  const [at, open] = [stageOf(g, quest), stages[stageOf(g, quest)]?.goal.kind];
  return at > 0 && at === stages.length - 1 && open === 'talk';
}

/** Something of theirs that is not done yet, as an errand. */
function favour(g: Game, who: string): Ahead | null {
  const quest = favoursOf(who).find((id) => !isDone(g, id) && !(QUESTS[id]!.after && !isDone(g, QUESTS[id]!.after!)));
  if (!quest) return null;
  const [done, begun] = [over(g, quest), stageOf(g, quest) !== UNSTARTED];
  const met = !!g.overworld!.met.has(who);
  const how: How = !met ? 'ask' : done ? 'tell' : begun ? 'promised' : 'ask';
  const boss = stillUp(g, quest);
  return { need: 'voices', how, cost: done ? ERRANDS_OF.fallen : ERRANDS_OF.favour, who, quest, ...(boss && { boss }) };
}

/** Whether a deed can be told of now, to whoever it was done to, and how that stands with them afterwards. */
function wayBack(g: Game, who: string, deed: string): boolean {
  if (!canTurn(g, deed)) return false;
  for (const id of [who, ...Object.keys(SAME_VOICE).filter((k) => SAME_VOICE[k] === voiceOf(who)), voiceOf(who)]) {
    if (asksOf(id)?.inquiries.some((q) => q.turn === deed && stands(g, q, id)) || openQuestion(g, id)?.replies.some((r) => r.turn === deed)) return true;
  }
  return false;
}

/** Whether what somebody has asked can be answered so that one has stood by them. */
const canStandBy = (g: Game, who: string, q: Question | null): boolean => !!q && repliesOf(g, who, q).some((r) => r.stood || r.token);

/** What it takes for somebody to be a voice: null where they are one, or could not be one now. */
function toVoice(g: Game, who: string): Ahead | null {
  if (isVoice(g, who) || isGone(g, who)) return null;
  const wrongs = wrongsTo(g, who);
  if (wrongs.length) { // (whoever has had it all put right stands by him, and asks nothing more for it: 2027-01-02)
    return wrongs.every((id) => wayBack(g, who, id)) ? { need: 'voices', how: 'right', cost: wrongs.length * ERRANDS_OF.talk, who, deed: wrongs[0]! } : null;
  }
  if (canStandBy(g, who, openQuestion(g, who))) return { need: 'voices', how: g.overworld!.met.has(who) ? 'answer' : 'ask', cost: ERRANDS_OF.talk, who };
  return favour(g, who);
}

/** Is a page beyond a door he could not see now? (Nobody is sent to one: insight can be spent.) */
const behindVeil = (g: Game, doc: string): boolean => PASSAGES.some((p) => p.need > g.mind.insight && p.prizes.includes(doc));

/** What it takes to have a turning that is not known yet: null where it is, or where it is not to be had now. */
function toTurning(g: Game, x: Turning): Ahead | null {
  if (x.doc) return x.hidden || behindVeil(g, x.doc) ? null : { need: 'turnings', how: 'page', cost: ERRANDS_OF.talk, doc: x.doc };
  const who = x.from;
  if (isGone(g, who)) return null;
  const row = turningRow(who);
  if (!row || !stands(g, { ...row, helped: undefined, again: undefined, just: undefined }, who)) return null; // (what goes by the meeting comes with the next, and being of use to them is an errand)
  if (withheld(g, who, row) || (row.helped && !isVoice(g, who))) {
    const first = toVoice(g, who);
    const asked = first?.how === 'right' ? openQuestions(g, who).filter((q) => !caresFor(q)).length : 0; // (what they have asked still stands when the wrong is put right)
    return first && { ...first, need: 'turnings', cost: first.cost + (1 + asked) * ERRANDS_OF.talk };
  }
  const open = openQuestions(g, who);
  if (open[0] && !caresFor(open[0])) return { need: 'turnings', how: g.overworld!.met.has(who) ? 'answer' : 'key', cost: (1 + open.filter((q) => !caresFor(q)).length) * ERRANDS_OF.talk, who }; // (one matter at a time: what they have asked comes first)
  return { need: 'turnings', how: 'key', cost: ERRANDS_OF.talk, who };
}

function toNinth(g: Game): Ahead {
  const [who, need] = [NINTH.from, 'ninth' as const];
  const [wrong] = wrongsTo(g, who);
  if (wrong) return { need, how: 'right', cost: (2 + openQuestions(g, who).filter((q) => !caresFor(q)).length) * ERRANDS_OF.talk, who, deed: wrong }; // (and what he has asked comes before it)
  if (g.overworld!.met.has(who) && openQuestion(g, who)) return { need, how: 'answer', cost: 2 * ERRANDS_OF.talk, who };
  return { need, how: 'ninth', cost: ERRANDS_OF.talk, who };
}

function toWords(g: Game): Ahead {
  const { who, quest } = THE_WORDS;
  const boss = stillUp(g, quest);
  return { need: 'words', how: 'words', cost: boss ? ERRANDS_OF.favour : ERRANDS_OF.fallen, who, quest, ...(boss && { boss }) };
}

function lookAhead(g: Game, id: EndingId): Ahead[] {
  return needs(g, id).flatMap((n): Ahead[] => {
    switch (n.kind) {
      case 'words': return [toWords(g)];
      case 'voices': {
        const seen = new Set<string>();
        return SPEAKERS.flatMap((s) => {
          if (seen.has(voiceOf(s.id)) || !foundIn(g, s.id)) return [];
          const a = toVoice(g, s.id);
          if (!a) return [];
          seen.add(voiceOf(s.id));
          return [a];
        });
      }
      case 'turnings': {
        const have = new Set(turnings(g));
        return TURNINGS.flatMap((x) => (have.has(x) || (!x.doc && !foundIn(g, x.from)) ? [] : toTurning(g, x) ?? []));
      }
      case 'ninth': return [toNinth(g)];
      case 'hand': return [{ need: 'hand', how: 'undo', cost: ERRANDS_OF.undo * n.step, step: n.step }];
      case 'sky': return [{ need: 'sky', how: 'hill', cost: ERRANDS_OF.sky }];
      case 'step': return [copyDue(g) ? { need: 'step', how: 'copy', cost: ERRANDS_OF.talk } : n.lands ? { need: 'step', how: 'land', cost: ERRANDS_OF.land } : { need: 'step', how: 'hill', cost: n.lines ? ERRANDS_OF.line : ERRANDS_OF.step }];
      case 'names': return [{ need: 'names', how: 'names', cost: ERRANDS_OF.talk }];
    }
  });
}

const STALE = 60; // steps after which it is looked for again, for what goes by the meeting with somebody or by what he carries

/** All who could give what is wanting for an ending now and can be come to, and what that takes: in no order. Which of them is nearest is roadLead.ts's. */
export function ahead(g: Game, id: EndingId): readonly Ahead[] {
  if (__DEMO__ || !g.overworld || ended(g)) return [];
  const { ahead: all } = known(g);
  const was = all.get(id);
  if (was && g.frame >= was.at && g.frame - was.at < STALE) return was.list;
  const list = lookAhead(g, id);
  all.set(id, { at: g.frame, list });
  return list;
}

// --- which of them ---------------------------------------------------------------------------------------------------------------------------

/** All that lies on the tall man's way from here: every step still to come, its lines and its lands. */
function hisWay(g: Game): number {
  const copy = copyDue(g); // (what is still to be had would not do any more, unless one goes by his copy of the page)
  let weight = copy ? byHisCopy(g) : outsideness(g);
  let fallen = landsFallen(g).length;
  let cost = (claimed(g) ? 0 : ERRANDS_OF.sky) + (copy ? ERRANDS_OF.talk : 0);
  const lines = (to: number): number => Math.max(0, Math.ceil((to - weight) / WEIGHT.silence)) * ERRANDS_OF.line;
  for (const n of [1, 2, 3] as const) {
    if (signed(g, n)) continue;
    const [asks, wants] = [OUTSIDE.asks[n - 1]!, OUTSIDE.lands[n - 1]!];
    cost += lines(asks) + Math.max(0, wants - fallen) * ERRANDS_OF.land + ERRANDS_OF.step;
    weight = Math.max(weight, asks) + OUTSIDE.weighs[n - 1]!;
    fallen = Math.max(fallen, wants);
  }
  return cost + lines(OUTSIDE.herald) + (standing(g).length && !namesRead(g) ? ERRANDS_OF.talk : 0);
}

/** How far off an ending is, in errands: the shortest there are for whatever is wanting of each kind. */
export function errandsTo(g: Game, id: EndingId): number {
  if (id === 'herald') return hisWay(g);
  const all = ahead(g, id);
  return needs(g, id).reduce((sum, n) => {
    const costs = all.filter((a) => a.need === n.kind).map((a) => a.cost).sort((a, b) => a - b);
    const lacking = n.kind === 'voices' || n.kind === 'turnings' ? n.of - n.have : 1;
    for (let i = 0; i < lacking; i++) sum += costs[i] ?? ERRANDS_OF.favour + ERRANDS_OF.talk; // (somebody who is not in sight yet)
    return sum;
  }, 0);
}

/** The roads he has heard of: two from Kuranes, or by themselves once Kadath is done; and the third from the tall man himself, or once the sky has looked at him. */
export function heardOf(g: Game): EndingId[] {
  const told = g.overworld?.told;
  if (!told) return [];
  return ROAD_IDS.filter((id) => (id === 'herald' ? told.has(HE_SPOKE) || told.has(CLAIM) : stageOf(g, ROAD_QUEST[id]!) !== UNSTARTED));
}

const keyed = (g: Told, key: (id: string) => string): EndingId | null => ROAD_IDS.find((id) => g.overworld?.told.has(key(id))) ?? null;
/** The road he follows himself, from the journal or by what he said to Carter; the map leads along it. */
export const followedRoad = (g: Told): EndingId | null => (g.overworld?.ending ? null : keyed(g, roadKey));
/** Whom or what on it he has picked on the page. */
export const picked = (g: Told): string | null => [...(g.overworld?.told ?? [])].find((k) => k.startsWith(pickedKey('')))?.slice(pickedKey('').length) ?? null;

/** A road that cannot be gone on with as things are: a step on his path stands, and it is not his. */
const shut = (g: Told, id: EndingId): boolean => id !== 'herald' && !freeHand(g);

/** The one that wants least, of those he has heard of. */
export const nearestRoad = (g: Game): EndingId => {
  const heard = heardOf(g);
  const all = heard.length ? heard : ROAD_IDS.filter((id) => id !== 'herald');
  return all.map((id) => ({ id, far: errandsTo(g, id) })).reduce((a, b) => (b.far < a.far ? b : a)).id;
};

/** The road that stands first: the one followed; else one that is whole; else the one the main line has taken, which stays; else the nearest. */
export const roadNow = (g: Game): EndingId => {
  const led = keyed(g, ledKey);
  return followedRoad(g) ?? openEndings(g)[0] ?? (led && !shut(g, led) ? led : nearestRoad(g));
};

/** Forgets every key made by one of these. */
function forget(g: Game, ...makers: ((x: string) => string)[]): void {
  const told = g.overworld!.told;
  for (const k of [...told]) if (makers.some((m) => k.startsWith(m('')))) told.delete(k);
}

/** Takes a road, and somebody or something on it if one was picked: the map leads along it in place of the main line and of any side quest. False where there is none to take. */
export function takeRoad(g: Game, id: EndingId, what?: string): boolean {
  const ow = g.overworld;
  if (!ow || ended(g) || !ROAD_IDS.includes(id)) return false;
  forget(g, roadKey, pickedKey, ledKey);
  ow.tracked = null;
  ow.told.add(roadKey(id));
  if (what !== undefined) ow.told.add(pickedKey(what));
  remeasure(g);
  return true;
}

/** The same from the journal, where what is followed is let go of by picking it again. */
export function followRoad(g: Game, id: EndingId, what?: string): boolean {
  if (followedRoad(g) !== id || picked(g) !== (what ?? null)) return takeRoad(g, id, what);
  leaveRoad(g);
  return true;
}

/** Lets go of the road that is followed: the main line leads again. */
export function leaveRoad(g: Game): void {
  if (!g.overworld) return;
  forget(g, roadKey, pickedKey);
  remeasure(g);
}

// --- what is said of it ---------------------------------------------------------------------------------------------------------------------

/** Which road Randolph Carter speaks of to whoever asks him the way: the tall man's only where one has taken it oneself. */
function carterMeans(g: Game): EndingId {
  const id = roadNow(g);
  if (id !== 'herald' || followedRoad(g) === id) return id;
  return ROAD_IDS.filter((x) => x !== 'herald').map((x) => ({ x, far: errandsTo(g, x) })).reduce((a, b) => (b.far < a.far ? b : a)).x;
}

/**
 * What Randolph Carter says is wanting for a road, as performed: one sentence for what comes first of it, and that the Court will keep. He sends
 * nobody off for the last turning, which is his own to give, nor for what the tall man is owed. That he has named the doctor is remembered.
 */
export function carterSays(g: Game, id: EndingId = carterMeans(g)): readonly string[] {
  if (__DEMO__ || !g.overworld || ended(g)) return [];
  const first = needs(g, id)[0]?.kind;
  if (!first) return [CARTER_SAYS.whole];
  if (first === 'words') g.overworld.told.add(heardKey(CARTER, 'words'));
  if (first === 'ninth') return [CARTER_SAYS.ninth];
  if (first === 'sky' || first === 'step' || first === 'names') return [CARTER_SAYS.third];
  return [CARTER_SAYS[first], CARTER_SAYS.after];
}

// --- as it goes on --------------------------------------------------------------------------------------------------------------------------

/** What was seen of them half a second ago: nothing is said of what stood so when the game was loaded. */
interface Seen {
  voices: number;
  turns: number; // of the nine, as many as he could say
  free: boolean;
}
const seen = new WeakMap<object, Seen>();

/** A number as it stands in a sentence: written out, up to nine. */
export const inWords = (n: number): string => (n >= 0 && n <= 9 ? t(`num.${n as 0}`) : String(n));

/** Every sentence of a line with its first letter large, whatever a number written into it began with. */
export const sentences = (text: string): string => text.replace(/(^|[.!?] )(\p{Ll})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());

const say = (g: Game, text: string): void => g.events.emit('Notice', { text: sentences(text), must: true });

/** Both quests begin with either answer to what Kuranes asks, or by themselves once what comes after him is behind one; and each stands as its road does: a voice lost opens it again. Nothing is made of it on the screen but the one line. */
function begin(g: Game): boolean {
  const { told, quests } = g.overworld!;
  const { who, question, late } = ROADS_ASKED;
  const heard = Object.values(ROAD_QUEST).some((q) => quests.has(q));
  if (!heard && !isDone(g, late) && ![...told].some((k) => k.startsWith(replyKey(who, question, '')))) return false;
  for (const id of ROAD_IDS) {
    const quest = ROAD_QUEST[id];
    if (!quest) continue;
    const at = needs(g, id).length ? 0 : QUESTS[quest]!.stages.length;
    if (quests.get(quest) !== at) quests.set(quest, at);
  }
  return true;
}

/** Each voice up to the seven is told of once, and the losing of one only where there are too few with it. */
function tellVoices(g: Game, was: Seen, n: number): void {
  const { told } = g.overworld!;
  const of = ROADS.voices;
  const best = Math.max(0, ...[...told].flatMap((k) => (k.startsWith(voiceKey('')) ? [Number(k.slice(voiceKey('').length))] : [])));
  if (n > best && best < of) {
    told.add(voiceKey(Math.min(n, of)));
    say(g, t('road.voice', { n: inWords(Math.min(n, of)), of: inWords(of) }));
  } else if (n < was.voices && n < of) say(g, t('road.voiceLost', { n: inWords(n), of: inWords(of) }));
}

/** How many of the nine he could say, the last among them. */
const turnsKnown = (g: Game): number => Math.min(ROADS.turnings, turnings(g).length) + Number(ninthKnown(g));

/** Each turning of the key as it is told him: without it nothing says that what an old man has just told of a key was one of the nine. The last of what is wanting is said by `tellWhole`. */
function tellTurns(g: Game, was: Seen, n: number): void {
  const of = ROADS.turnings + 1;
  if (n > was.turns && n < of) say(g, t('road.turning', { n: inWords(n), of: inWords(of) }));
}

/** The first word of it: that there is more than one way out, and where it is written. Whoever comes to it with Azathoth asleep already hears it at the first rest (`registerRoads`). */
function tellFirst(g: Game, key: 'road.told' | 'road.old'): void {
  const { told } = g.overworld!;
  const n = standing(g).length;
  told.add(ROADS_TOLD);
  if (n) told.add(voiceKey(Math.min(n, ROADS.voices)));
  say(g, t(key));
  if (n > ROADS.voices) say(g, t('road.enough'));
  else if (n === ROADS.voices) say(g, t('road.voice', { n: inWords(n), of: inWords(n) }));
}

/** Which of them have all they want: said once of each, and again only if it was lost in between. */
function tellWhole(g: Game): void {
  const { told } = g.overworld!;
  const open = openEndings(g);
  for (const id of ROAD_IDS) {
    if (!open.includes(id)) {
      if (told.delete(wholeKey(id))) remeasure(g);
    } else if (!told.has(wholeKey(id))) {
      told.add(wholeKey(id));
      say(g, t(`road.whole.${id}`));
    }
  }
}

/** The road the main line leads along, once the last hall is behind one and nothing is ready, is kept to: until it has all it wants, or is shut by a step, or another is followed. */
function keepTo(g: Game): void {
  const { told } = g.overworld!;
  const led = keyed(g, ledKey);
  if (led && (openEndings(g).length || shut(g, led))) {
    forget(g, ledKey);
    remeasure(g);
  } else if (!led && courtOpen(g) && !followedRoad(g) && !openEndings(g).length) told.add(ledKey(nearestRoad(g)));
}

/** Every half second (quests.ts `questSystem`): the two quests, and what is said of a voice more or less, of a hand that is one's own again, of a road that wants nothing any more. */
export function roadsSystem(g: Game): void {
  const ow = g.overworld;
  if (__DEMO__ || g.demo || !ow || ended(g)) return;
  const heard = begin(g);
  const now: Seen = { voices: standing(g).length, turns: turnsKnown(g), free: freeHand(g) };
  const was = seen.get(ow);
  seen.set(ow, now);
  if (heard && !ow.told.has(ROADS_TOLD)) {
    if (courtOpen(g)) return; // (at the first rest: `registerRoads`)
    tellFirst(g, 'road.told');
  } else if (heard && was) {
    tellVoices(g, was, now.voices);
    tellTurns(g, was, now.turns);
  }
  if (was && now.free && !was.free) say(g, t('road.free'));
  tellWhole(g);
  keepTo(g);
}

/** Listens for what is not seen by looking every half second. */
export function registerRoads(g: Game): void {
  if (__DEMO__) return;
  g.events.on('Rested', () => {
    if (g.overworld && !ended(g) && courtOpen(g) && !g.overworld.told.has(ROADS_TOLD)) tellFirst(g, 'road.old');
  });
  g.events.on('Read', ({ name }) => { // (so that it keeps its place among those one is told)
    const page = TURNINGS.find((x) => x.doc === name);
    if (page) g.overworld?.told.add(turningKey(page.from));
  });
  /** Whoever undoes a step, or opens the hand at the throne, goes the tall man's way no more. */
  const turnBack = (): void => {
    if (!g.overworld) return;
    if (followedRoad(g) === 'herald') forget(g, roadKey, pickedKey);
    if (keyed(g, ledKey) === 'herald') forget(g, ledKey);
    remeasure(g);
  };
  g.events.on('Unsigned', turnBack);
  g.events.on('HandOpened', turnBack);
}

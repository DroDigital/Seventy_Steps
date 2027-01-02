/**
 * The page *Ways Out* of the journal, in words (2026-12-28; docs/OUTSIDENESS.md 9.5): what is wanting for each way out of the dream, as the
 * investigator would write it down in his own hand. It is written and not counted: names, places and short sentences, no figure and no ending's
 * name, and nothing on it judges. The road that stands first is written at length, the others in two or three lines; at most three wants to a road.
 * A name (or, where there is none, a place) can be picked, and the map leads there. How it is drawn is ui/waysOut.ts's. Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { DEEDS } from '../data/deeds';
import type { EndingId } from '../data/endings';
import { declinedKey, GUIDE_YIELDED, KEY_TRIED, replyKey } from '../data/outsideKeys';
import { ROAD_IDS, ROADS, ROADS_ASKED, TWO_IN_ONE } from '../data/roads';
import { shutIn } from '../data/shutIns';
import { speakerDef } from '../data/speakers';
import { NINTH, type Turning } from '../data/turnings';
import type { Game } from './components';
import { ended } from './endings';
import { calledNow, noted } from './known';
import { isDone, lineOf, signed } from './outsideness';
import { roadWants, type Want } from './roadLead';
import { heardOf, inWords, needs, ninthKnown, roadNow, sentences, turnings, voices, wordsHeard, wordsKnown, type Need } from './roads';

/** A run of words of one line. */
export interface Bit {
  text: string;
  pick?: string; // it can be picked, and the map leads there (roads.ts `followRoad`)
  small?: true; // the place beside a name
}
export interface Line {
  bits: readonly Bit[];
  kind: 'plain' | 'names' | 'turn' | 'whole'; // a sentence; those who would notice; a turning, as it was told; a road that has all it wants
}
export interface Part {
  id: EndingId;
  heading: string;
  lines: readonly Line[];
}
export interface WaysOut {
  head: readonly Line[]; // before the first of them
  parts: readonly Part[];
}

// --- names and places in a line --------------------------------------------------------------------------------------------------------------

const [NAME, PLACE] = ['\u0001', '\u0002']; // they stand around a name and a place while a line is put together, and are never shown
type Vars = Readonly<Record<string, string>>;
type LineKey = Extract<Parameters<typeof t>[0], `ways.${string}` | `road.${string}`>;

/** A line with its name and its place told apart: the name can be picked, or the place where there is no name. */
function bitsOf(text: string, pick?: string): Bit[] {
  const hasName = text.includes(NAME);
  return text.split(/(\u0001[^\u0001]*\u0001|\u0002[^\u0002]*\u0002)/).flatMap((run): Bit[] => {
    if (!run) return [];
    if (run[0] === NAME) return [{ text: run.slice(1, -1), ...(pick !== undefined && { pick }) }];
    if (run[0] === PLACE) return [{ text: run.slice(1, -1), ...(hasName ? { small: true as const } : pick !== undefined && { pick }) }];
    return [{ text: run }];
  });
}
const plain = (text: string): string => text.replace(/[\u0001\u0002]/g, '');
const say = (key: LineKey, vars?: Vars, kind: Line['kind'] = 'plain'): Line => ({ kind, bits: bitsOf(sentences(t(key, vars))) });

// --- what is wanting, in a sentence ---------------------------------------------------------------------------------------------------------

/** What somebody is called now; null for whoever is only a lamp by a door. */
function called(g: Game, who: string): string | null {
  const name = speakerDef(who)?.name ?? who;
  if (shutIn(who) && !g.overworld!.met.has(who) && !noted(g, name)) return null;
  return calledNow(g, who) ?? story(name);
}

const stepLines = (g: Game, id: EndingId): Extract<Need, { kind: 'step' }> | undefined => needs(g, id).find((n) => n.kind === 'step');

/** How many lines of his book are written and stand. */
const written = (g: Game): number => Object.keys(DEEDS).filter((id) => isDone(g, id)).length;

/** The sentence for one of them. */
function sentence(g: Game, id: EndingId, w: Want): string {
  const name = w.who ? called(g, w.who) : null;
  const vars: Vars = { name: `${NAME}${name ?? ''}${NAME}`, place: `${PLACE}${w.place}${PLACE}` };
  const line = (key: LineKey, more?: Vars): string => sentences(t(key, { ...vars, ...more }));
  if (w.who && !name) return line('ways.door');
  const two = !!w.who && TWO_IN_ONE.includes(w.who);
  switch (w.how) {
    case 'tell': return line('ways.toldNot');
    case 'promised': return line('ways.waits');
    case 'ask': return line(w.need === 'turnings' ? 'ways.mindFirst' : 'ways.mind');
    case 'answer': return line(w.need === 'ninth' ? 'ways.ninthAsked' : two ? 'ways.askedTwo' : 'ways.asked');
    case 'right': return line('ways.right', { line: story(lineOf(g, w.deed!)) });
    case 'key': return line(two ? 'ways.nearTwo' : 'ways.near');
    case 'page': return line('ways.page');
    case 'words': return line(w.boss ? 'ways.words' : 'ways.wordsDown', { name: `${NAME}${t('ways.willett')}${NAME}` });
    case 'ninth': return line('ways.ninth');
    case 'undo': return line(w.step === 3 ? 'ways.undo3' : w.step === 2 ? 'ways.undo2' : 'ways.undo1');
    case 'land': return line('ways.lands');
    case 'names': return line('ways.names');
    case 'copy': return line('ways.copy');
    case 'hill': {
      const step = stepLines(g, id);
      if (!step) return line('ways.hill');
      if (!step.lines) return line('ways.full');
      const n = written(g);
      const lines = !n ? '' : n === 1 ? line('ways.linesOne') : n < 10 ? line('ways.lines', { n: inWords(n) }) : line('ways.linesMany');
      const room = step.lines < 10 ? line('ways.room', { m: inWords(step.lines) }) : line('ways.roomMany');
      return lines ? `${lines} ${room}` : line('ways.linesNone');
    }
  }
}

/** The same where a lead says it (the map, the pause, the sign): what it is for, and then the sentence itself. */
export function leadText(g: Game, id: EndingId, w: Want): string {
  const need = needs(g, id).find((n) => n.kind === w.need);
  const own = plain(sentence(g, id, w));
  if (need?.kind === 'voices') return `${t('lead.voices', { n: inWords(need.have), of: inWords(need.of) })} ${own}`;
  if (need?.kind === 'turnings') return `${t('lead.turnings', { n: inWords(need.have) })} ${own}`;
  return need?.kind === 'hand' ? `${t('ways.notThis')} ${own}` : own;
}

// --- the page -------------------------------------------------------------------------------------------------------------------------------

const MOST = 3; // wants to a road, where it is written at length

const wantLine = (g: Game, id: EndingId, w: Want): Line => ({ kind: 'plain', bits: bitsOf(sentence(g, id, w), w.id) });

/** A hand that is his: neither of the two will have it; and, on the first of them, where that is undone. */
function shutLines(g: Game, id: EndingId, first: boolean): Line[] {
  const undo = roadWants(g, id).find((w) => w.need === 'hand');
  return [say('ways.notThis'), ...(first && undo ? [wantLine(g, id, undo)] : [])];
}

/** To wake: who would notice, who else might, and the words for a gate. */
function sealLines(g: Game, long: boolean): Line[] {
  const [who, all] = [voices(g), roadWants(g, 'seal')];
  const asked = [...g.overworld!.told].some((k) => k.startsWith(replyKey(ROADS_ASKED.who, ROADS_ASKED.question, '')));
  const lacking = ROADS.voices - who.length;
  const more = all.filter((w) => w.need === 'voices').slice(0, lacking > 0 ? (long ? MOST : 1) : 0);
  const words = all.find((w) => w.need === 'words');
  const named = wordsHeard(g) || lacking <= 0; // (with seven to hear him, the lead goes to the doctor and names him: the page says no less)
  return [
    ...(long || !who.length ? [say(asked ? 'ways.kuranes' : 'ways.seven')] : []),
    ...(lacking < 0 ? [say('road.enough')] : []),
    ...(who.length ? [{ kind: 'names', bits: [{ text: `${who.map((id) => story(speakerDef(id)?.name ?? id)).join('. ')}.` }] } satisfies Line] : []),
    ...(lacking > 0 && who.length ? [say('ways.more', { n: inWords(lacking) })] : []),
    ...more.map((w) => wantLine(g, 'seal', w)),
    ...(wordsKnown(g) ? [say('ways.wordsHave')] : !named || !words ? [say('ways.noWords')] : [wantLine(g, 'seal', words)]),
  ];
}

const turnLine = (x: Turning): Line => ({ kind: 'turn', bits: [{ text: `${story(x.line)} ` }, { text: `${story(x.source ?? speakerDef(x.from)?.name ?? '')}.`, small: true }] });

/** To go through: what he has been told of the key, who else was near a gate, and the last of the nine. */
function keyLines(g: Game, long: boolean): Line[] {
  const [has, all] = [turnings(g), roadWants(g, 'silver_key')];
  const [told, besides] = [has.slice(0, ROADS.turnings), has.slice(ROADS.turnings)];
  const n = told.length + Number(ninthKnown(g));
  const ninth = all.find((w) => w.need === 'ninth');
  const others = all.filter((w) => w.need === 'turnings');
  const list = [...told.map(turnLine), ...(ninthKnown(g) ? [turnLine(NINTH)] : [])];
  return [
    ...(long || !n ? [say('ways.key')] : []),
    ...(!n ? [say('ways.keyNone')] : long ? [say(n === 1 ? 'ways.keyOne' : 'ways.keySome', { n: inWords(n) }), ...list] : [say('ways.keyCount', { n: inWords(n) })]),
    ...others.slice(0, long ? MOST : 1).map((w) => wantLine(g, 'silver_key', w)),
    ...(ninth && (long || !others.length) ? [wantLine(g, 'silver_key', ninth)] : []),
    ...(long && besides.length ? [say('ways.besides'), ...besides.map(turnLine)] : []),
    ...(g.overworld!.told.has(GUIDE_YIELDED) ? [say('ways.guide')] : []),
  ];
}

/** To go with him: what he is waiting for, and what it would cost. */
function hisLines(g: Game): Line[] {
  const [next] = roadWants(g, 'herald');
  const refused = [...g.overworld!.told].some((k) => k.startsWith(declinedKey('')));
  return [...(next ? [wantLine(g, 'herald', next)] : []), ...(refused && !signed(g, 1) ? [say('ways.hillNo')] : []), ...(signed(g, 1) ? [] : [say('ways.if')])];
}

const WHOLE = { seal: 'ways.wholeSeal', silver_key: 'ways.wholeKey', herald: 'ways.wholeHerald' } as const;

/** The page as it stands: every road he has heard of, the one that stands first at the head and at length. Null before he has heard of any, and once an ending has been told. */
export function waysOut(g: Game, first?: EndingId): WaysOut | null {
  if (__DEMO__) return null;
  const heard = g.overworld && !ended(g) ? heardOf(g) : [];
  if (!heard.length) return null;
  const now = first && heard.includes(first) ? first : roadNow(g);
  const order = [...heard].sort((a, b) => Number(b === now) - Number(a === now) || ROAD_IDS.indexOf(a) - ROAD_IDS.indexOf(b));
  let shut = 0;
  const parts = order.map((id): Part => {
    const all = needs(g, id);
    const heading = t(`ways.${id}`);
    if (!all.length) return { id, heading, lines: [say(WHOLE[id], undefined, 'whole')] };
    if (all[0]!.kind === 'hand') return { id, heading, lines: shutLines(g, id, !shut++) };
    const long = id === order[0];
    return { id, heading, lines: id === 'seal' ? sealLines(g, long) : id === 'silver_key' ? keyLines(g, long) : hisLines(g) };
  });
  const tried = g.overworld!.told.has(KEY_TRIED) && !order.some((id) => !needs(g, id).length);
  return { head: tried ? [say('ways.court')] : [], parts };
}

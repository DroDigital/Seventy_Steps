/**
 * Every line of the tall man, of what he sends one to do, of the white stones, of the voice and of what is a little wrong, as they are shown: what
 * tests/storyText.ts holds the translations to (src/data/lang/story/talks/tall_man*.ts and story/outside/). His quests and his things are read
 * here and not with everybody else's, as those of the people at the places are, so that all he says stands together.
 */

import { ALL_HIS_ERRANDS, TALL_MAN } from '../src/data/asks/tall_man';
import { TALL_MAN_CORNER } from '../src/data/asks/tall_man_corner';
import { TALL_MAN_COURT } from '../src/data/asks/tall_man_court';
import { TALL_MAN_HERE } from '../src/data/asks/tall_man_here';
import type { Asks } from '../src/data/asks/types';
import { BARGAINS, BUYS_SAID, STONE_SPENT } from '../src/data/bargains';
import { KEEP } from '../src/data/demoContent';
import { DOCUMENTS } from '../src/data/documents';
import { ERRAND_WORDS, HIS_THINGS, LETTER_PAGE, TALL_MAN_QUESTS } from '../src/data/questsTallMan';
import { SLEEPWALKS } from '../src/data/sleepwalks';
import { shown, unmarked } from '../src/data/speech';
import * as HIM from '../src/data/tallMan';
import { type Echo, TALL_MAN_ECHOES } from '../src/data/tallManEchoes';
import { WHISPERS } from '../src/data/whispers';
import { A_FRIENDS_LINE, SEEN_THROUGH, WRONG_LETTERS, WRONG_LINES, WRONG_MARK, WRONG_PAGES, WRONG_REPLIES } from '../src/data/wrongs';

const said = (ls: readonly string[]): string[] => ls.map((l) => shown(unmarked(l)));

/** What can be asked of him, by where he stands: one man, and four speakers. In the demo, those of them that it has. */
export const HIS_ASKS: Readonly<Record<string, Asks>> = Object.fromEntries(
  Object.entries({ tall_man: { ...TALL_MAN, inquiries: [...TALL_MAN.inquiries, ...ALL_HIS_ERRANDS] }, tall_man_here: TALL_MAN_HERE, tall_man_corner: TALL_MAN_CORNER, tall_man_court: TALL_MAN_COURT }).filter(([id]) => !__DEMO__ || (KEEP.strangers as readonly string[]).includes(id)),
);

/** What he says of his own accord, and what is seen at the steps (data/tallMan.ts). */
const words = (): string[] => [
  HIM.FIRST_WORD,
  ...Object.values(HIM.COURTESIES).map((c) => c.thanks),
  HIM.WHERE_HE_IS,
  ...Object.values(HIM.KINDNESSES).flat(),
  ...HIM.EVENING,
  ...HIM.STRUCK,
  HIM.SENT_FOR[1],
  ...HIM.STEP_SEEN.oath,
  HIM.UNDOING.leaf.about,
  HIM.UNDOING.leaf.press,
  ...HIM.UNDOING.leaf.seen,
  HIM.BLACK_MAN_SIGNED.arrive,
  HIM.BLACK_MAN_SIGNED.fall,
  HIM.BLACK_MAN_SIGNED.epitaph,
  ...Object.values(HIM.NOTED_SINCE).map((n) => n.line),
  ...(__DEMO__ ? [] : [HIM.SENT_FOR[2], HIM.SENT_FOR[3], ...HIM.AT_THE_CORNER, HIM.STILL_HUMAN, ...HIM.STEP_SEEN.name, HIM.UNDOING.name.press, ...HIM.UNDOING.name.seen]),
];

const errands = (): string[] => [
  ...Object.values(TALL_MAN_QUESTS).flatMap((q) => [
    q.title,
    ...q.stages.flatMap((s) => [
      s.note,
      ...(s.goal.kind === 'lay' ? s.goal.at.flatMap((x) => (x.kind === 'with' ? [x.say, ...x.then] : x.kind === 'door' ? [x.name, x.press ?? '', x.seen ?? ''] : [])) : []),
    ]),
    q.done,
  ]),
  ...Object.values(HIS_THINGS).flatMap((e) => [e.name, e.found]),
  LETTER_PAGE.title,
  ...(__DEMO__ ? Object.entries(ERRAND_WORDS).filter(([k]) => !['broken', 'take', 'taken'].includes(k)).map(([, l]) => l) : Object.values(ERRAND_WORDS)),
];

const echo = (e: Echo): string[] => [e.line, ...(e.or ? echo(e.or) : [])];

/** A paper as it is read, once, with one sentence of it another: the whole paragraph, since that is what is looked up (core/i18n.ts `story`). */
const pages = (): string[] => WRONG_PAGES.flatMap((w) => DOCUMENTS[w.paper]!.text.filter((p) => p.includes(w.is)).map((p) => p.replace(w.is, w.seems)));

const stones = (): string[] => (__DEMO__ ? [] : [...Object.values(BARGAINS).flatMap((b) => [b.press, b.asks, b.laid, b.comes]), ...Object.values(BUYS_SAID), STONE_SPENT]);

const once = (ls: readonly string[]): string[] => [...new Set(said(ls).filter((l) => l !== ''))];
/** The parts of the domain `outside` that are his (data/lang/story/outside/index.ts). */
export const hisParts = (): [string, string[]][] => [
  ['his_words', once(words())],
  ['his_errands', once(errands())],
  ['his_echoes', once(Object.values(TALL_MAN_ECHOES).flatMap(echo))],
  ['stones_far', once(stones())],
  ['voice', [...new Set([...WHISPERS.map((w) => w.say), ...SLEEPWALKS.flatMap((s) => [unmarked(s.seen), s.thinks])])]], // (as it stands: one of them is a verse of two lines)
  ['wrongs', [...new Set([...pages(), ...WRONG_LINES.map((w) => w.seems), A_FRIENDS_LINE.says, ...WRONG_LETTERS.map((w) => w.seems), ...WRONG_REPLIES.flatMap((w) => [w.reply.say, ...said(w.reply.then)]), WRONG_MARK, ...Object.values(SEEN_THROUGH)])]],
];

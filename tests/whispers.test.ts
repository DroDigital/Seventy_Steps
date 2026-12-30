/**
 * The words of the voice, and of what is a little wrong (data/whispers.ts, wrongs.ts, sleepwalks.ts; docs/THE_VOICE.md): what a test can hold of the
 * rules they keep. That each line is so when it is said, and would pass for one's own, no test can say.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ASKS } from '../src/data/asks';
import { TALL_MAN } from '../src/data/asks/tall_man';
import { TALL_MAN_CORNER } from '../src/data/asks/tall_man_corner';
import { TALL_MAN_COURT } from '../src/data/asks/tall_man_court';
import type { Asks, Cond, Ids } from '../src/data/asks/types';
import { DEEDS } from '../src/data/deeds';
import { DOCUMENTS } from '../src/data/documents';
import { getDungeon } from '../src/data/dungeons';
import { ERRANDS } from '../src/data/errands';
import { keepKey } from '../src/data/keepsakes';
import { NPCS, npcDef } from '../src/data/npcs';
import { waiting } from '../src/data/placeFolk';
import { poiDef, POIS } from '../src/data/pois';
import { HIS_THINGS } from '../src/data/questsTallMan';
import { getRegion } from '../src/data/regions';
import { ROSTER_IDS } from '../src/data/roster';
import { shutIn } from '../src/data/shutIns';
import { SLEEPWALKS } from '../src/data/sleepwalks';
import { mannerOf, plain, shown, unmarked, wordsOf } from '../src/data/speech';
import { HIS_WORDS } from '../src/data/tallMan';
import { type About, type Moment, type MomentDef, MOMENTS, OPENING, type Whisper, WHISPERS } from '../src/data/whispers';
import { A_FRIENDS_LINE, SEEN_THROUGH, WRONG_AT_MOST, WRONG_BY_STAGE, WRONG_LETTERS, WRONG_LINES, WRONG_MARK, WRONG_PAGES, WRONG_REPLIES } from '../src/data/wrongs';

const moment = (w: Whisper): MomentDef => MOMENTS[w.when];
const list = (ids: Ids | undefined): readonly string[] => (ids === undefined ? [] : typeof ids === 'string' ? [ids] : ids);
const somebody = (id: string): boolean => !!npcDef(id) || !!shutIn(id) || !!waiting(id);

/** Is there such a one, of each kind that a moment can be about? */
const THERE: Readonly<Record<About, (id: string) => boolean>> = {
  person: (id) => !!npcDef(id) || !!waiting(id),
  door: (id) => !!shutIn(id),
  speaker: somebody,
  place: (id) => !!poiDef(id),
  land: (id) => !!getRegion(id),
  house: (id) => !!getDungeon(id),
  horror: (id) => ROSTER_IDS.includes(id),
  thing: (id) => id in ERRANDS || id in HIS_THINGS,
};

/** Every key that a condition of these files waits for is one that something can write: of a kind that ends in an id, the id is looked up. */
const KEYS: Readonly<Record<string, (rest: string) => boolean>> = {
  claim: (rest) => rest === '' || rest === 'away' || rest === 'told',
  deed: (id) => id in DEEDS,
  turned: (id) => id in DEEDS,
  step: (n) => ['1', '2', '3'].includes(n),
  struck: (n) => ['1', '2', '3'].includes(n),
  whisper: (id) => WHISPERS.some((w) => w.id === id),
  poi: (id) => !!poiDef(id),
  keep: (id) => POIS.some((p) => p.keep === id),
  asked: (id) => ASKS[id.split('.')[0]!]?.inquiries.some((q) => q.id === id.split('.')[1]) ?? false,
  reply: (id) => ASKS[id.split('.')[0]!]?.questions.some((q) => q.id === id.split('.')[1] && q.replies.some((r) => r.id === id.split('.')[2])) ?? false,
};
const known = (key: string): boolean => {
  const [, kind, rest] = /^([a-z]+)[:.]?(.*)$/.exec(key)!;
  return KEYS[kind!]?.(rest!) ?? false;
};
const holds = (c: Cond | undefined, of: string): void => {
  for (const id of [...list(c?.slain), ...list(c?.alive)]) expect(ROSTER_IDS, of).toContain(id);
  for (const id of [...list(c?.met), ...list(c?.unmet)]) expect(somebody(id), `${of}: ${id}`).toBe(true);
  for (const key of [...list(c?.told), ...list(c?.untold)]) expect(known(key), `${of}: ${key}`).toBe(true);
};

/** Every line that stands on its own, without anybody's mouth: his and the investigator's. */
const LOW: readonly [string, string][] = [
  ...WHISPERS.map((w): [string, string] => [w.id, w.say]),
  ...WRONG_LINES.map((w): [string, string] => [w.id, w.seems]),
  ...WRONG_LETTERS.map((w): [string, string] => [w.id, w.seems]),
  ...WRONG_PAGES.map((w): [string, string] => [w.id, w.seems]),
  ...SLEEPWALKS.flatMap((s): [string, string][] => [[`sleepwalk ${s.stage}`, s.thinks], [`sleepwalk ${s.stage}`, unmarked(s.seen)]]),
  ...Object.entries(SEEN_THROUGH),
  [A_FRIENDS_LINE.id, A_FRIENDS_LINE.says],
  ['mark', WRONG_MARK],
];

describe('the voice', () => {
  it('has each line once, and each its moment', () => {
    expect(new Set(WHISPERS.map((w) => w.id)).size).toBe(WHISPERS.length);
    expect(new Set(WHISPERS.map((w) => wordsOf(w.say))).size).toBe(WHISPERS.length);
    for (const w of WHISPERS) {
      const m = moment(w);
      expect(m, w.id).toBeDefined();
      if (!m.about) expect(w.of, `${w.id}: ${w.when} is about nothing`).toBeUndefined();
      else if (!m.any) expect(list(w.of).length, `${w.id}: ${w.when} is about a ${m.about}`).toBeGreaterThan(0);
      for (const id of list(w.of)) expect(THERE[m.about!](id), `${w.id}: ${id}`).toBe(true);
      holds(w.cond, w.id);
      if (w.band === 'margin') expect(w.when, w.id).toBe('note_written');
      if (w.when === 'note_written') expect(w.band, w.id).toBe('margin');
    }
  });

  it('has no moment that no line waits for, and says of each in one sentence when it stands', () => {
    const used = new Set(WHISPERS.map((w) => w.when));
    if (!__DEMO__) expect((Object.keys(MOMENTS) as Moment[]).filter((m) => !used.has(m))).toEqual([]);
    for (const [id, m] of Object.entries(MOMENTS)) expect(m.is, id).toMatch(/^[A-Z][^\n]+\.$/);
  });

  it('opens with three that pass for a thought of his own', () => {
    expect(OPENING.length).toBe(3);
    for (const id of OPENING) {
      const w = WHISPERS.find((x) => x.id === id)!;
      expect(w.stage, id).toBe(1);
      expect(w.first, id).toBe(true);
      expect(w.cond, id).toBeUndefined();
      expect(w.of, id).toBeUndefined();
    }
  });

  it('is told by the pronoun: "I", then "you", then "you" and "I", then "we", and "I" again', () => {
    const says = (w: Whisper, re: RegExp): boolean => re.test(w.say);
    const [I, YOU, WE] = [/\b(I|my|me|mine)\b/, /\b(you|your|yours)\b/i, /\b(we|us|our|ours)\b/i];
    for (const w of WHISPERS) {
      if (w.stage !== 4) expect(says(w, WE), `${w.id}: we`).toBe(false);
      if (w.stage === 1 || w.stage === 4) expect(says(w, YOU), `${w.id}: you`).toBe(false);
      if ((w.stage === 2 && w.id !== 'behind_wall') || w.stage === 4) expect(says(w, I), `${w.id}: I`).toBe(false); // (once, before the Oath, he slips)
    }
  });

  it('threatens nothing, never raises its voice, and keeps it short', () => {
    for (const w of WHISPERS) {
      expect(w.say, w.id).not.toMatch(/!|;|:|—|–|\.\.\./);
      expect(w.say, w.id).not.toMatch(/\b(must|power|dark(?:ness)?|destiny|evil|blood|master|soul|god|gods|kill|die|death|hurry up|obey|kneel|child(?:ren)?)\b/i);
      expect(w.say.length, w.id).toBeLessThanOrEqual(130);
    }
  });

  it('has a good third for one place or one person', () => {
    if (!__DEMO__) expect(WHISPERS.filter((w) => w.of).length * 3).toBeGreaterThanOrEqual(WHISPERS.length);
  });

  it('says nothing that the tall man says', () => {
    const his = (a: Asks): readonly string[] => [
      ...a.inquiries.flatMap((q) => q.then),
      ...a.questions.flatMap((q) => [...q.asks, ...q.replies.flatMap((r) => r.then)]),
      ...(a.remarks ?? []).flatMap((r) => r.lines),
    ];
    const said = new Set([...HIS_WORDS, ...[TALL_MAN, TALL_MAN_CORNER, TALL_MAN_COURT].flatMap(his)].flatMap((l) => plain(l).split(/(?<=[.?])\s+/)).map(wordsOf));
    for (const w of WHISPERS.filter((x) => x.id !== 'rain')) { // (he does say, of a priest with one candle, that it looks like rain)
      expect(said.has(wordsOf(w.say)), w.id).toBe(false);
    }
  });

  it('has every line, and every moment, on its sheet, as it stands', () => {
    const sheet = readFileSync('docs/THE_VOICE.md', 'utf8');
    for (const w of WHISPERS) expect(sheet.includes(`*${w.say.replace('\n', ' / ')}*`), `${w.id} on docs/THE_VOICE.md`).toBe(true);
    for (const m of Object.values(MOMENTS)) expect(sheet.includes(m.is), m.is).toBe(true);
  });

  it('has one line after each of the three steps for whoever wants him to speak only when he must', () => {
    if (!__DEMO__) expect(WHISPERS.filter((w) => w.must).map((w) => w.stage)).toEqual([3, 4, 5]);
  });
});

describe('what is a little wrong', () => {
  it('is twenty-one things at the most, however one counts', () => {
    const sum = (o: Readonly<Record<string, number>>): number => Object.values(o).reduce((a, b) => a + b, 0);
    expect(sum(WRONG_AT_MOST)).toBe(21);
    expect(sum(WRONG_BY_STAGE)).toBe(21);
    if (!__DEMO__) for (const [channel, all] of [['page', WRONG_PAGES], ['journal', WRONG_LINES], ['rumor', WRONG_LETTERS], ['reply', WRONG_REPLIES]] as const) expect(all.length, channel).toBeGreaterThanOrEqual(WRONG_AT_MOST[channel]);
  });

  it('changes one sentence of a paper, which stands in it once', () => {
    for (const w of WRONG_PAGES) {
      const text = DOCUMENTS[w.paper]?.text.join('\n') ?? '';
      expect(text.split(w.is).length, w.id).toBe(2);
      expect(w.seems, w.id).not.toBe(w.is);
    }
  });

  it('sends a letter only about what lies there', () => {
    for (const w of WRONG_LETTERS) {
      const p = poiDef(w.place);
      expect(p?.keep, w.id).toBeDefined();
      expect(w.cond?.untold, w.id).toBe(keepKey(p!.keep!));
    }
  });

  it('puts a row in his mouth that does nothing at all, and has one line said to it', () => {
    for (const w of WRONG_REPLIES) {
      expect(NPCS.some((n) => n.id === w.who) && w.who in ASKS, w.id).toBe(true);
      expect(Object.keys(w.reply).sort(), w.id).toEqual(['id', 'say', 'then']);
      expect(w.reply.say, w.id).toMatch(/^.{4,75}[.?]$/);
      expect(w.reply.then.length, w.id).toBe(1);
      expect((w.reply.then[0]!.match(/\[[^\]]+\]/g) ?? []).length, w.id).toBeGreaterThan(0);
      expect(shown(w.reply.then[0]!).length, w.id).toBeLessThan(280);
      expect(ASKS[w.who]!.inquiries.some((q) => wordsOf(q.say) === wordsOf(w.reply.say)), `${w.id}: can be asked of them already`).toBe(false);
      holds(w.cond, w.id);
    }
    for (const w of [...WRONG_PAGES, ...WRONG_LINES, ...WRONG_LETTERS]) holds(w.cond, w.id);
    holds(A_FRIENDS_LINE.cond, A_FRIENDS_LINE.id);
  });

  it('has each of them once', () => {
    const ids = [...WRONG_PAGES, ...WRONG_LINES, ...WRONG_LETTERS, ...WRONG_REPLIES, A_FRIENDS_LINE].map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('the nights he walks in his sleep', () => {
  it('are one at each of the stages after the first, and what is seen of them nobody says', () => {
    if (!__DEMO__) expect(SLEEPWALKS.map((s) => s.stage)).toEqual([2, 3, 4]);
    for (const s of SLEEPWALKS) {
      expect(mannerOf(s.seen), `${s.stage}`).toBe('seen');
      expect(mannerOf(s.thinks), `${s.stage}`).toBe('said');
    }
  });
});

describe('the words of all of them', () => {
  it('are written as his notebook is: no contractions, straight quotes, no hour of the day but the one that struck', () => {
    for (const [id, line] of LOW) {
      expect(line, id).not.toMatch(/\b\w+n't\b|\b(?:I'm|I've|I'd|I'll|it's|that's|there's|you're|you've|you'll|we're|we've|we'll|he's|she's|let's)\b/i);
      expect(line, id).not.toMatch(/[“”‘’]/);
      expect(line, id).not.toMatch(/\b(?:morning|noon|today|sir|madam|young man)\b/i);
      expect(line, id).toMatch(/[.?]$/);
    }
  });
});

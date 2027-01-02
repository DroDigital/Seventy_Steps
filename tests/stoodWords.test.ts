/**
 * Whoever the investigator can stand by, and what is written of it on the page *Those I stood by* (src/data/stoodWords.ts; docs/OUTSIDENESS.md 8.1): every
 * way onto it there is has a line of its own, so that nobody stands on it with a bare name, and no line waits for a way that there is not. Whoever adds an
 * answer that stands by somebody, a person who can be lost or a wrong that can be put right adds their line.
 */

import { describe, expect, it } from 'vitest';
import { asksOf } from '../src/data/asks';
import { careOf } from '../src/data/careFolk';
import { CARE_IDS } from '../src/data/careFolk/types';
import { careOfDeed, DEEDS } from '../src/data/deeds';
import { askedKey, CLAIM, CONFIDED, keptKey, replyKey, standingKey, STOOD_TOLD } from '../src/data/outsideKeys';
import { SPEAKERS } from '../src/data/speakers';
import { STANDING } from '../src/data/standing';
import { STOOD_WORDS, stoodWords } from '../src/data/stoodWords';
import type { Game } from '../src/systems/components';
import { followsUntold, followUntold, toldNothing, untoldLead } from '../src/systems/confide';
import { createWorldGame } from '../src/systems/game';
import { currentLead } from '../src/systems/lead';
import { deed, isTurned, openHand, remeasure, standBy, takeStep, turn } from '../src/systems/outsideness';
import { startQuest, track } from '../src/systems/quests';
import { followedRoad, followRoad, namesStoodBy, voiceOf } from '../src/systems/roads';
import { parseSave, snapshot } from '../src/systems/save';
import { aloudNow, sayAloud } from '../src/systems/sayAloud';
import { NAMED, stoodPage } from '../src/systems/stoodPage';
import { record } from './worldHelpers';

const inquiriesOf = (id: string) => asksOf(id)?.inquiries ?? [];
const repliesOf = (id: string) => (asksOf(id)?.questions ?? []).flatMap((q) => q.replies.map((r) => ({ q, r })));

/** Every key by which somebody is stood by: an answer, what was gone back for and said, and that they came through whole. (A wrong that is put right has a line of its own: below.) */
function waysOn(): { who: string; key: string; as?: string }[] {
  return [
    ...SPEAKERS.flatMap(({ id }) => [
      ...repliesOf(id).flatMap(({ q, r }) => (r.stood || r.token ? [{ who: id, key: replyKey(id, q.id, r.id), ...(r.keeps && { as: r.keeps }) }] : [])), // (`as`: what it is kept as besides, where the same was asked in two places)
      ...inquiriesOf(id).flatMap((q) => (q.stood && (!q.turn || q.turn === 'nothing_seen') ? [{ who: id, key: askedKey(id, q.id) }] : [])),
    ]),
    ...CARE_IDS.flatMap((id) => (careOf(id) ? [{ who: id, key: keptKey(id) }] : [])),
  ];
}

/** Every wrong that is somebody's and can be put right, to their face or aloud where they stood. */
function rights(): { who: string; id: string }[] {
  const said = new Set(SPEAKERS.flatMap(({ id }) => [...inquiriesOf(id).flatMap((q) => q.turn ?? []), ...repliesOf(id).flatMap(({ r }) => r.turn ?? [])]));
  const aloud = (id: string): boolean => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:keziah_mason');
    return deed(g, id) && aloudNow(g).some((x) => x.deed === id && sayAloud(g, x)) && isTurned(g, id);
  };
  const never = (id: string): boolean => !!careOfDeed(id) && !careOf(careOfDeed(id)!.id); // (nobody can be lost before there is a quest in which he has them)
  return Object.entries(DEEDS).flatMap(([id, d]) => (d.about && !never(id) && (said.has(id) || aloud(id)) ? [{ who: d.about, id }] : []));
}

const write = (g: Game, ...keys: string[]): void => {
  for (const k of keys) g.overworld!.told.add(k);
  remeasure(g);
};
const loaded = (g: Game): Game => createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });

describe('whoever can be stood by', () => {
  it('has a line for every way there is onto the page', () => {
    const missing = waysOn().filter(({ who, key, as }) => !stoodWords(who).did?.some(([k]) => k === key || k === as));
    expect(missing.map(({ who, key }) => `${who}: ${key}`), 'somebody would stand on it with a bare name: write what it was (src/data/stoodWords.ts)').toEqual([]);
  });

  it('has one more for every wrong that can be put right', () => {
    const missing = rights().filter(({ who, id }) => !stoodWords(who).right?.[id] && !stoodWords(voiceOf(who)).right?.[id]);
    // (whoever was lost out of his care or given up is gone, and comes back onto no page: what is said of them afterwards is another's)
    const back = missing.filter(({ who, id }) => !(careOfDeed(id) && careOfDeed(id)!.id === who));
    expect(back.map(({ who, id }) => `${who}: ${id}`)).toEqual([]);
  });

  it('and no line waits for a way that there is not', () => {
    const on = new Set(waysOn().map(({ who, key }) => `${who}: ${key}`));
    const back = new Set(rights().map(({ who, id }) => `${who}: ${id}`));
    const planned = (key: string): boolean => CARE_IDS.some((id) => !careOf(id) && key === keptKey(id)); // (their quest is not built yet: the line is here for the day it is)
    const left = Object.entries(STOOD_WORDS).flatMap(([who, w]) => [
      ...(w.did ?? []).filter(([key]) => !on.has(`${who}: ${key}`) && !planned(key)).map(([key]) => `${who}: ${key}`),
      ...Object.keys(w.right ?? {}).filter((id) => !back.has(`${who}: ${id}`)).map((id) => `${who}: ${id}`),
    ]);
    expect(left).toEqual([]);
  });

  it('each line is somebody\'s own, and a mark is nobody else\'s', () => {
    const lines = Object.entries(STOOD_WORDS).flatMap(([who, w]) => [...new Set([...(w.did ?? []).map(([, l]) => l), ...Object.values(w.right ?? {})])].map((l) => [l, who] as const));
    expect(lines.map(([l]) => l).filter((l, i, all) => all.indexOf(l) !== i)).toEqual([]);
    const marks = Object.values(STOOD_WORDS).map((w) => w.mark);
    expect(marks.filter((m, i) => marks.indexOf(m) !== i)).toEqual([]);
  });
});

describe('the page of them', () => {
  it('is not there before there is anybody on it, and says each once, in the order in which it was done', () => {
    const g = createWorldGame();
    expect(stoodPage(g)).toBeNull();
    write(g, replyKey('gilman', 'sleep', 'sit_up'));
    standBy(g, 'gilman');
    write(g, replyKey('morgan', 'pale', 'told'));
    standBy(g, 'morgan');
    const page = stoodPage(g)!;
    expect(page.lines.map((l) => l.who)).toEqual(['gilman', 'morgan']);
    expect(page.lines.every((l) => l.text.length === 1 && !l.struck)).toBe(true);
    expect(page.step, 'he has told nobody: there is no step').toBeUndefined();
    expect(stoodPage(loaded(g))).toEqual(page);
  });

  it('strikes through whoever he wronged since, without a word, and they stand again once it is put right', () => {
    const g = createWorldGame();
    write(g, replyKey('elwood', 'leaf', 'here'));
    standBy(g, 'elwood');
    deed(g, 'chalk_elwood');
    const [struck] = stoodPage(g)!.lines;
    expect(struck).toMatchObject({ who: 'elwood', struck: true });
    expect(struck!.text).toHaveLength(1);
    turn(g, 'chalk_elwood');
    const [again] = stoodPage(g)!.lines;
    expect(again).toMatchObject({ who: 'elwood', struck: false });
    expect(again!.text, 'and what it was that he went back for').toHaveLength(2);
  });

  it('everybody who can come onto it stands there with a name and a line', () => {
    for (const { who, key, as = key } of waysOn()) {
      const g = createWorldGame();
      write(g, key, as);
      standBy(g, who);
      const page = stoodPage(g);
      if (!page) continue; // (nobody is on it who is gone)
      expect(page.lines, who).toHaveLength(1);
      expect([page.lines[0]!.name.length > 1, page.lines[0]!.name === who, page.lines[0]!.text.length], who).toEqual([true, false, 1]);
    }
    for (const { who, id } of rights()) {
      const g = createWorldGame();
      deed(g, id);
      turn(g, id);
      for (const l of stoodPage(g)?.lines ?? []) expect(l.text.length, `${who}: ${id}`).toBeGreaterThan(0);
    }
  });

  it('has the step at its foot in the tale\'s words, and nothing of one that is not there yet', () => {
    const g = createWorldGame();
    write(g, CLAIM);
    standBy(g, 'gilman');
    write(g, CONFIDED, standingKey(1));
    expect(stoodPage(g)!.step).toBe('Simply and Gravely');
    expect(stoodPage(g)!.foot).toHaveLength(2);
    expect(stoodPage(g)!.foot.join(' ')).not.toMatch(/road|step|path/i);
  });

  it('says in one line that the other road holds it down', () => {
    const g = createWorldGame();
    for (const who of ['gilman', 'morgan', 'peaslee', 'comte', 'herrero']) standBy(g, who);
    write(g, CLAIM, CONFIDED, standingKey(1));
    g.overworld!.slain.add('boss:keziah_mason');
    const free = stoodPage(g)!.foot.length;
    openHand(g); // (nothing to open: the page is as it was)
    expect(stoodPage(g)!.foot).toHaveLength(free);
    for (const id of ['cold_doctor', 'kept_leaf', 'amulet_kept', 'a_rat', 'at_rest', 'courtesy_hub', 'courtesy_arkham', 'chalk_operator', 'chalk_robber']) deed(g, id);
    takeStep(g, 1);
    expect(STANDING.most[3]).toBe(1);
    expect(stoodPage(g)!.foot).toHaveLength(namesStoodBy(g).length >= STANDING.names[2] ? free + 1 : free);
  });
});

describe('the one thing he has told nobody', () => {
  const quiet = (): Game => {
    const g = createWorldGame();
    write(g, CLAIM, replyKey('morgan', 'pale', 'nothing'));
    g.overworld!.met.add('morgan');
    deed(g, 'nothing_seen');
    write(g, replyKey('gilman', 'sleep', 'sit_up'));
    standBy(g, 'gilman');
    return g;
  };

  it('stands at the foot with whom he told that it was nothing, and can be followed', () => {
    const g = quiet();
    const page = stoodPage(g)!;
    expect(page.untold).toMatchObject({ led: false });
    expect(page.untold!.text.split(NAMED)).toHaveLength(3);
    const before = currentLead(g);
    followUntold(g);
    expect(followsUntold(g)).toBe(true);
    expect(currentLead(g)?.goal).toEqual({ kind: 'talk', npc: 'morgan' });
    expect(followsUntold(loaded(g)), 'kept').toBe(true);
    followUntold(g);
    expect(currentLead(g), 'and let go of again').toEqual(before);
  });

  it('lets go as soon as anything else is followed, or it has been said', () => {
    const g = quiet();
    startQuest(g, 'cold_room');
    followUntold(g);
    track(g, 'cold_room');
    expect(followsUntold(g)).toBe(false);
    followUntold(g);
    followRoad(g, 'seal');
    expect([followsUntold(g), followedRoad(g)]).toEqual([false, 'seal']);
    followUntold(g);
    expect([followsUntold(g), followedRoad(g)]).toEqual([true, null]);
    write(g, CONFIDED);
    expect([toldNothing(g), untoldLead(g), stoodPage(g)!.untold]).toEqual([null, null, undefined]);
  });
});

describe('what is said of it, once', () => {
  it('that there is such a page, with the first name, and never again', () => {
    const g = createWorldGame();
    const said = record(g, 'Notice');
    standBy(g, 'gilman');
    standBy(g, 'morgan');
    expect(said.filter((n) => /notebook/.test(n.text))).toHaveLength(1);
    expect(g.overworld!.told.has(STOOD_TOLD)).toBe(true);
  });

  it('nothing to a journey that had its names before there was such a page', () => {
    const g = createWorldGame();
    write(g, 'stood:gilman', 'stood:morgan');
    const said = record(g, 'Notice');
    standBy(g, 'comte');
    expect(said).toEqual([]);
  });

  it('and each step\'s first morning has its line', () => {
    const g = createWorldGame();
    write(g, CLAIM, CONFIDED, replyKey('morgan', 'pale', 'told'), STOOD_TOLD);
    const said = record(g, 'Notice');
    g.events.emit('Stands', { step: 1, first: true });
    g.events.emit('Stands', { step: 1, first: false });
    expect(said).toHaveLength(1);
    expect(said[0]!.text).toMatch(/Morgan/);
  });
});

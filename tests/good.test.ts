/**
 * What is well done lowers how far along the Tall Man's path one is, and the state goes back with it (2026-12-29, the author: "making good decisions
 * should also lower the state of corruption accordingly"; data/good.ts, systems/outsideness.ts, book.ts, byHand.ts, fairCopy.ts; docs/OUTSIDENESS.md
 * 3): every question with a deed in it has its good answer; the reckoning, held against another one written here from the rule alone, over some
 * thousands of lives; a step that lets go, one at a rest; the ways back with one's own hands; the fair copy; and that the third way out can be come
 * to from wherever one stands (that the other two can is in tests/roads.test.ts).
 */

import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setLocale, t } from '../src/core/i18n';
import { ASKS } from '../src/data/asks';
import { CARE_IDS } from '../src/data/careFolk/types';
import { chalkDeed, courtesyDeed, DEEDS, isChalk, NAMES } from '../src/data/deeds';
import { goodOf } from '../src/data/good';
import { LANGS } from '../src/data/lang';
import { BY_HAND, GOOD, OUTSIDE, WEIGHT } from '../src/data/outside';
import { byHandKey, declinedKey, deedKey, HIS_COPY, keptKey, NAME_HURTS, NORTH, PALED, replyKey, slippedKey, stepStruck, stepTaken } from '../src/data/outsideKeys';
import { PLACE_PEOPLE } from '../src/data/placePeople';
import { HIS_WORK } from '../src/data/questsTallMan';
import { COURTESIES } from '../src/data/tallMan';
import { SIM } from '../src/data/tuning';
import { pageSeen } from '../src/systems/book';
import { burnLeaf, canSayName, northLine, northSystem, sayName } from '../src/systems/byHand';
import { bookFoot, bookPage, palingLine, signBook } from '../src/systems/bookWords';
import type { Game } from '../src/systems/components';
import { endGame } from '../src/systems/endings';
import { byHis, copyDue, goBy, stillToBeHad } from '../src/systems/fairCopy';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';
import { offered } from '../src/systems/offers';
import { claim, deed, freeHand, heldBy, heraldOpen, isTurned, keepGood, lastStep, namesRead, openHand, outsideness, outsideStage, pageLines, remeasure, signed, stoodBy, takeStep, turn } from '../src/systems/outsideness';
import { setStage } from '../src/systems/outsideLever';
import { voices } from '../src/systems/roads';
import { parseSave, snapshot } from '../src/systems/save';
import { stepDue } from '../src/systems/steps';
import { inkOfWords } from '../src/ui/bookPage';
import { CSS } from '../src/ui/menuCss';
import { worldLayout } from '../src/world/placements';
import { byLand, CHOICES, liveOn, newLife, type Leg, type Manner } from './goodLives';
import { goodTable } from './goodTable';
import { record } from './worldHelpers';

const HORRORS = worldLayout().spawns.filter((s) => s.id.startsWith('boss:')).map((s) => s.id);
const begun = (): Game => {
  const g = createWorldGame();
  claim(g);
  return g;
};
/** With every land's horror down but the last: whatever is asked for in lands is there. */
const far = (): Game => {
  const g = begun();
  for (const s of worldLayout().signs) g.overworld!.discovered.add(s.id);
  for (const id of HORRORS) if (id !== 'boss:azathoth') g.overworld!.slain.add(id);
  for (const c of Object.values(COURTESIES)) if (c.of) g.overworld!.met.add(c.of); // (he asks about somebody only once one has met them; they are all still to be met)
  return g;
};
const loaded = (g: Game): Game => createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
const rest = (g: Game): void => g.events.emit('Rested', { sign: 'x', name: 'x' });
/** A good thing of so much, that nobody's data has. */
const goods = CHOICES.flatMap((c) => c.ways.filter((w) => w.side === 'good').map((w) => ({ c, w })));
/** Does good things, one after another, until the page weighs less than so much. */
function doGoodBelow(g: Game, weight: number): number {
  let n = 0;
  for (const { w } of goods) {
    if (outsideness(g) < weight) return n;
    const was = outsideness(g);
    w.do(g);
    if (outsideness(g) < was) n++;
  }
  expect(outsideness(g), 'there is enough good to be done').toBeLessThan(weight);
  return n;
}

const was = { ...HIS_WORK };
beforeAll(() => void Object.assign(HIS_WORK, { errands: true, stones: true })); // (as if all that he has to give could be done already: 2027-01-02)
afterAll(() => void Object.assign(HIS_WORK, was));

describe('what is well done', () => {
  it('has a good answer beside every one that is a deed, or somebody who can be told the truth of it later', () => {
    const without = CHOICES.filter((c) => c.ways.some((w) => w.side === 'his') && !c.ways.some((w) => w.side === 'good')).map((c) => c.id);
    expect(without).toEqual([]);
  });

  it('takes off exactly what the wrong beside it adds (2027-01-02, for the parity of both ways: until then 2 / 3 / 5, a little less)', () => {
    expect(GOOD).toEqual({ silence: 3, wrong: 5, betrayal: 8, kept: 5, declined: 3 });
    expect([WEIGHT.silence, WEIGHT.wrong, WEIGHT.betrayal]).toEqual([3, 5, 8]);
    for (const { c, w } of goods) {
      const g = begun();
      setStage(g, 5);
      const was = outsideness(g);
      w.do(g);
      expect([3, 5, 8], `${c.id}.${w.id}`).toContain(was - outsideness(g));
    }
  });

  it('beside a deed is worth what that deed weighs, each good answer of them; and the smallest where nobody offered a wrong one', () => {
    for (const c of CHOICES.filter((x) => !x.id.startsWith('care:'))) {
      const weights = c.ways.flatMap((w) => {
        const g = begun();
        w.do(g);
        return w.side === 'his' && outsideness(g) ? [outsideness(g)] : [];
      });
      const off = c.ways.filter((x) => x.side === 'good').map((w) => {
        const g = begun();
        setStage(g, 5);
        const was = outsideness(g);
        w.do(g);
        return was - outsideness(g);
      });
      // (until 2027-01-02 the lesser of two good answers was worth less than the better: it would have been the longer way back)
      for (const x of off) expect(weights.length ? weights : [GOOD.silence], c.id).toContain(x);
    }
  });

  it('is nothing before there is anything on the page, is not saved up, and cannot be done twice', () => {
    const g = begun();
    const told = record(g, 'Eased');
    expect(keepGood(g, keptKey('zadok'))).toBe(0);
    expect([outsideness(g), told]).toEqual([0, []]);
    deed(g, 'a_rat');
    expect(outsideness(g), 'what was done before does not help').toBe(WEIGHT.silence);
    expect(keepGood(g, keptKey('zadok')), 'the same again').toBe(0);
    expect(keepGood(g, keptKey('surveyor'))).toBe(3);
    expect(outsideness(g)).toBe(0);
    expect(told).toEqual([{ key: keptKey('surveyor'), by: 3, stage: 1, before: 1 }]);
    deed(g, 'cold_doctor');
    expect(outsideness(g)).toBe(DEEDS.cold_doctor!.weight);
  });

  it('is no death, no favour, and no step refused', () => {
    for (const key of ['stood:gilman', 'met:zadok', 'step:1', 'turned:a_rat', 'nonsense', 'toString', '__proto__']) expect(goodOf(key), key).toBe(0);
    for (const id of CARE_IDS) expect(goodOf(keptKey(id))).toBe(GOOD.kept);
    for (const [id, d] of Object.entries(DEEDS)) if (d.realm && id === courtesyDeed(d.realm)) expect(goodOf(declinedKey(d.realm)), id).toBe(GOOD.declined);
  });

  it('pales the last lines first, and never what he signed; and he is told of it each time', () => {
    const g = far();
    for (const id of ['a_rat', 'left_gilman', 'cold_doctor']) deed(g, id);
    takeStep(g, 1);
    const said = record(g, 'Notice');
    keepGood(g, keptKey('zadok'));
    expect(pageLines(g).map((l) => [l.deed ?? l.step, l.left])).toEqual([['a_rat', 3], ['left_gilman', 5], ['cold_doctor', DEEDS.cold_doctor!.weight - 5], [1, OUTSIDE.weighs[0]]]);
    keepGood(g, keptKey('surveyor'));
    expect(pageLines(g).reduce((n, l) => n + l.left, 0)).toBe(outsideness(g));
    expect(said.filter((n) => n.text === t('talk.paled'))).toHaveLength(2);
    expect(g.overworld!.told.has(PALED)).toBe(true);
    const page = bookPage(g)!;
    expect(page.lines.map((l) => l.struck)).toEqual([false, false, false, false]);
    expect(page.lines[2]!.ink).toBeLessThan(1);
    expect(page.lines[3]).toMatchObject({ step: true, ink: 1 });
  });

  it('says beside a pale line since when it is pale, and by whom; and shows what has changed since the page was last held open, once', () => {
    const g = far();
    for (const id of ['left_gilman', 'candle_kept']) deed(g, id);
    expect(bookPage(g)!.lines.some((l) => l.was), 'what is written is there, and nothing has changed').toBe(false);
    keepGood(g, replyKey('herrero', 'bottle', 'pour_away'), true);
    expect(palingLine(g), 'the line itself is seen going, in the talk').toMatchObject({ ink: 0, was: { ink: 1 } });
    keepGood(g, replyKey('gilman', 'pale', 'told'), true);
    keepGood(g, keptKey('zadok'));
    const [first, last] = bookPage(g)!.lines;
    expect(last).toMatchObject({ ink: 0, was: { ink: 1, struck: false } });
    expect(last!.note, 'five for five: the whole of it (2027-01-02)').toBe('Señora Herrero had my answer. This\u00a0went\u00a0pale.');
    expect(first!.note).toBe('Walter Gilman had my answer. Zadok Allen came through. This\u00a0went\u00a0pale.');
    pageSeen(g);
    expect(bookPage(g)!.lines.some((l) => l.was)).toBe(false);
    turn(g, 'left_gilman');
    expect(bookPage(g)!.lines[0]).toMatchObject({ struck: true, was: { struck: false } });
  });

  it('the ink goes from the end of a line, and some of it is seen to have gone however little it was', () => {
    const words = 'I said that it was quiet now'.split(' ');
    expect(inkOfWords(words, 1).every((x) => x === 1)).toBe(true);
    expect(inkOfWords(words, 0).every((x) => x === 0)).toBe(true);
    for (const left of [0.95, 0.75, 0.4, 0.1]) {
      const ink = inkOfWords(words, left);
      expect(ink.at(-1)).toBeLessThan(0.5);
      for (const [i, x] of ink.entries()) if (i) expect(x, `${left}: word ${i}`).toBeLessThanOrEqual(ink[i - 1]!);
    }
  });

  it('a colour of the page is never kept in a property the menus have registered as a number (2027-01-02: so no line had ever been seen to go pale)', () => {
    const numbers = [...CSS.matchAll(/@property (--[\w-]+)\{syntax:'<number>'/g)].map((m) => m[1]!);
    expect(numbers.length).toBeGreaterThan(0);
    for (const name of numbers) expect(CSS, name).not.toMatch(new RegExp(`color:var\\(${name}[,)]`));
  });

  it.skipIf(__DEMO__)('all that is well done stands on the page that says so, and nothing else (docs/OUTSIDENESS.md 3.6)', () => {
    const page = readFileSync('docs/OUTSIDENESS.md', 'utf8').split('### 3.6')[1]!.split('\n## ')[0]!;
    expect(page.split('\n').filter((l) => l.startsWith('| ')).slice(1), 'what has to stand there').toEqual(goodTable());
  });

  it('a question put back never uses up what was asked: it can still be answered well', () => {
    const people = [...Object.entries(ASKS), ...PLACE_PEOPLE.map((p) => [p.id, p.asks] as const)];
    const spent = people.flatMap(([who, a]) => a.questions.filter((q) => q.replies.some((r) => r.deed)).flatMap((q) => q.replies.filter((r) => /\?$/.test(r.say) && !r.asking && !r.deed && !r.good).map((r) => `${who}.${q.id}.${r.id}`)));
    expect(spent).toEqual([]);
  });

  it('a page holds sixty and no more: the oldest lines fade by themselves, and the newest weigh what they say', () => {
    const g = begun();
    const ids = Object.keys(DEEDS).filter((id) => id !== NAMES && !isChalk(id));
    for (const id of ids) {
      const was = outsideness(g);
      if (!deed(g, id)) continue;
      expect(pageLines(g).at(-1), id).toMatchObject({ deed: id, left: DEEDS[id]!.weight });
      expect(outsideness(g), id).toBe(Math.min(OUTSIDE.page, was + DEEDS[id]!.weight));
    }
    const lines = pageLines(g);
    const first = lines.findIndex((l) => l.left === l.weight);
    expect(first).toBeGreaterThan(10);
    expect(lines.slice(0, first).filter((l) => !l.old), 'what is pale is old').toEqual([]);
    expect(lines.slice(0, first - 1).every((l) => !l.left), 'and one line at most is half of it').toBe(true);
    expect(lines.every((l) => !l.by), 'nobody paled it').toBe(true);
    const page = bookPage(g)!.lines;
    expect(page.flatMap((l, i) => (l.until ? [[i, l.until]] : [])), 'it is said once, at the last of them').toEqual([[lines.filter((l) => l.old).length - 1, t('book.old')]]);
    expect(OUTSIDE.page + OUTSIDE.weighs.reduce((a, b) => a + b, 0), 'and the herald is in reach of a full one').toBeGreaterThan(OUTSIDE.herald);
    keepGood(g, keptKey('zadok'));
    expect(outsideness(g), 'from the fullest page one good thing is felt at once').toBe(OUTSIDE.page - GOOD.kept);
  });

  it('a deed that is put right takes off what it weighed, wherever that stands by now: out of its own line first, and then out of the last ones', () => {
    const g = begun();
    deed(g, 'cold_doctor');
    deed(g, 'left_gilman');
    keepGood(g, keptKey('zadok'));
    const [doctor, gilman] = [DEEDS.cold_doctor!.weight, DEEDS.left_gilman!.weight];
    expect(outsideness(g)).toBe(doctor + gilman - GOOD.kept);
    turn(g, 'left_gilman');
    expect(outsideness(g), 'what had paled it is not lost').toBe(Math.max(0, doctor - GOOD.kept));
    const full = begun(); // ...and one so old that nothing is left of it takes as much off the page as a new one
    const ids = Object.keys(DEEDS).filter((id) => id !== NAMES && !isChalk(id)).filter((id) => deed(full, id));
    const [old] = ids;
    expect(pageLines(full)[0]).toMatchObject({ deed: old, left: 0 });
    turn(full, old!);
    expect(outsideness(full)).toBe(OUTSIDE.page - DEEDS[old!]!.weight);
    expect(pageLines(full)[0]).toMatchObject({ struck: true });
    expect(bookPage(full)!.lines.at(-1)!.note, 'and the line it went out of says so').toContain(t('book.since.righted'));
  });

  it('a door past the third weighs nothing, and has its place once one of the three has been drawn again', () => {
    const g = begun();
    const doors = Object.keys(DEEDS).filter(isChalk);
    for (const id of doors.slice(0, 4)) deed(g, id);
    const one = DEEDS[doors[0]!]!.weight;
    expect(outsideness(g)).toBe(3 * one);
    turn(g, doors[0]!);
    expect(outsideness(g)).toBe(2 * one);
    deed(g, doors[4]!);
    expect(outsideness(g)).toBe(3 * one);
  });
});

// ---- the same rule, written once more, from the document alone ------------------------------------------------------------------------------
function reckon(told: readonly string[]): { sum: number; steps: number } {
  const copy = told.indexOf(HIS_COPY);
  let page: { id: string; weighs: number; left: number }[] = [];
  const doors = new Set<string>();
  const held = (): number => page.reduce((n, l) => n + l.left, 0);
  told.forEach((k, i) => {
    let off = i > copy ? goodOf(k) : 0;
    if (k.startsWith('deed:')) {
      const id = k.slice(5);
      const weighs = isChalk(id) && doors.size >= 3 ? 0 : DEEDS[id]!.weight;
      if (isChalk(id) && weighs) doors.add(id);
      page.push({ id, weighs, left: weighs });
      // (2027-01-02: a page holds sixty, and the oldest give up what is too much)
      for (const l of page) while (held() > 60 && l.left > 0) l.left--;
    } else if (k.startsWith('turned:') && i > copy) {
      const line = page.find((l) => l.id === k.slice(7))!;
      off = line.weighs - line.left; // (...so what is put right takes off what it weighed, and not only what is left in its own line)
      doors.delete(line.id);
      page = page.map((l) => (l === line ? { ...l, left: 0 } : l));
    }
    for (const l of [...page].reverse()) while (off > 0 && l.left > 0) [l.left, off] = [l.left - 1, off - 1];
  });
  let steps = 0;
  while (steps < 3 && told.includes(stepTaken(steps + 1))) steps++;
  return { sum: held() + [6, 10, 15].slice(0, steps).reduce((a, b) => a + b, 0), steps };
}

/** Goes on his road from where a life stands, doing nothing but what there is to do for him, and going by his copy when he says that he has one. */
function toTheHerald(g: Game): number {
  let copies = 0;
  for (let i = 0; !heraldOpen(g); i++) {
    expect(i, 'it comes to an end').toBeLessThan(200);
    const due = stepDue(g);
    if (due) {
      expect(takeStep(g, due)).toBe(true);
      continue;
    }
    const was = outsideness(g);
    const next = offered(g).find((o) => o.weight > 0 && (o.kind === 'courtesy' || o.kind === 'errand' || o.kind === 'stone' || o.kind === 'answer' || o.kind === 'lay'));
    if (copyDue(g)) {
      expect(goBy(g, 'his')).toBe(true);
      copies++;
      expect(outsideness(g), 'his copy is the heavier').toBeGreaterThan(was);
      expect(copyDue(g), 'and once is enough, as long as nothing good is done').toBe(false);
    } else {
      expect(next, `there is something left to be done for him at ${was}`).toBeDefined();
      expect(deed(g, next!.id), next!.id).toBe(true);
      expect(outsideness(g)).toBeGreaterThanOrEqual(was);
    }
  }
  return copies;
}

describe('some thousands of lives', () => {
  const one = far(); // (one world for all of them: a life is what is kept in `told`)
  const fresh = (): Game => {
    one.overworld!.told.clear();
    remeasure(one);
    claim(one);
    return one;
  };

  it('are reckoned as the rule says, whatever comes after what; a step lets go only at a rest, one at a rest, and only what the page does not hold', () => {
    let let_go = 0;
    let highest = 0;
    let back = 0;
    for (let seed = 1; seed <= 3000; seed++) {
      const g = fresh();
      const l = newLife(g, seed);
      let was = outsideStage(g);
      let steps = lastStep(g) ?? 0;
      let held = heldBy(g);
      liveOn(l, 45, (what, before) => {
        const told = [...g.overworld!.told];
        const now = reckon(told);
        const where = `life ${seed}, ${what}`;
        expect(outsideness(g), where).toBe(now.sum);
        expect(outsideness(g), where).toBeGreaterThanOrEqual(0);
        const stage = outsideStage(g);
        expect(stage, where).toBe(now.steps ? now.steps + 2 : now.sum >= OUTSIDE.shadow ? 2 : 1);
        if (what === 'rest') {
          const loose = steps > 0 && held! < 0;
          expect(lastStep(g) ?? 0, where).toBe(loose ? steps - 1 : steps);
          if (loose) {
            let_go++;
            expect(g.overworld!.told.has(slippedKey(steps)) && g.overworld!.told.has(stepStruck(steps)), where).toBe(true);
          } else expect(outsideness(g), where).toBe(before);
        } else if (/^(step|leaf|name|copy)/.test(what)) expect(Math.abs((lastStep(g) ?? 0) - steps), where).toBeLessThanOrEqual(1);
        else expect(lastStep(g) ?? 0, `${where}: no step goes by day`).toBe(steps);
        if (stage < was) back++;
        [was, steps, held] = [stage, lastStep(g) ?? 0, heldBy(g)];
        highest = Math.max(highest, stage);
      });
    }
    expect(highest).toBe(5);
    expect(let_go, 'enough of them let go').toBeGreaterThan(150);
    expect(back).toBeGreaterThan(1000);
  }, 600000);

  it('in the middle of any of them a save goes on just the same', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const g = far();
      const l = newLife(g, seed);
      liveOn(l, 40);
      const h = loaded(g);
      expect([outsideness(h), outsideStage(h), heldBy(h), byHis(h), copyDue(h)], `life ${seed}`).toEqual([outsideness(g), outsideStage(g), heldBy(g), byHis(g), copyDue(g)]);
      expect(pageLines(h)).toEqual(pageLines(g));
      const m = { g: h, roll: newLife(h, 1000 + seed).roll, left: [...l.left] };
      l.roll = newLife(g, 1000 + seed).roll;
      liveOn(l, 25);
      liveOn(m, 25);
      expect([outsideness(h), outsideStage(h)], `life ${seed}, gone on with`).toEqual([outsideness(g), outsideStage(g)]);
    }
  }, 300000);

  it('from wherever one of them stands his road can still be gone to its end, and he keeps no copy for whoever does not need one', () => {
    let copied = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const g = far();
      liveOn(newLife(g, seed), 20 + (seed % 5) * 40);
      if (!copyDue(g)) expect(outsideness(g) + stillToBeHad(g) >= OUTSIDE.herald || outsideness(g) >= OUTSIDE.herald, `life ${seed}: no copy, and it can be done`).toBe(true);
      copied += toTheHerald(g);
    }
    expect(copied, 'some needed it').toBeGreaterThan(0);
  }, 600000);

  it('and from the worst: all of it done, all of it put right, and every good thing there is done after it', () => {
    const g = far();
    for (const id of Object.keys(DEEDS)) if (id !== NAMES) deed(g, id);
    for (const n of [1, 2, 3] as const) takeStep(g, n);
    for (const id of Object.keys(DEEDS)) turn(g, id);
    for (const { w } of goods) w.do(g);
    for (let i = 0; i < 4; i++) rest(g);
    expect([outsideness(g), outsideStage(g), freeHand(g)]).toEqual([0, 1, true]);
    expect(copyDue(g)).toBe(true);
    expect(toTheHerald(g)).toBe(1);
  });
});

describe('three lives, from the first night to the last (docs/OUTSIDENESS.md 12)', () => {
  const lives = (manner: Manner, more?: Parameters<typeof byLand>[2]): Leg[] => byLand(begun(), manner, more);
  const lived = (manner: Manner, more?: Parameters<typeof byLand>[2]): number[] => lives(manner, more).map((l) => l.stage);

  it('whoever does what is right, beside all he is offered, is what he was; whoever does everything his way is at the throne before half the lands are gone through', () => {
    expect(new Set(lived(() => 'good'))).toEqual(new Set([1]));
    const his = lived(() => 'his', { signs: true });
    expect(his.indexOf(3)).toBe(1);
    expect(his.indexOf(5)).toBeLessThan(his.length / 3);
    expect(his.at(-1)).toBe(5);
  });

  it('half of each is a thinner page, and leads there only for whoever signs; and whoever turns round half way is a man again before the Court', () => {
    const half: Manner = (i) => (i % 2 ? 'good' : 'his');
    const signs = lives(half, { signs: true });
    const his = lives(() => 'his', { signs: true });
    for (const [i, leg] of signs.entries()) {
      expect(leg.stage, leg.land).toBeLessThanOrEqual(his[i]!.stage);
      expect(leg.sum, leg.land).toBeLessThan(his[i]!.sum * 0.75); // (2027-01-02: under half of it, until a page was full at sixty: his goes no higher than 91 now)
    }
    expect(Math.max(...lived(half))).toBe(2);
    const turns = lived((_, land) => (land < 5 ? 'his' : 'good'), { signs: true, right: (land) => (land < 5 ? 0 : 4) });
    expect(Math.max(...turns)).toBe(5);
    expect(turns.at(-1)).toBeLessThanOrEqual(2);
  });
});

describe('what the page holds', () => {
  it('lets go in the dark of the next rest, one at a rest; he is told before, by day and on the page', () => {
    const g = far();
    setStage(g, 5);
    expect([lastStep(g), heldBy(g)! >= 0]).toEqual([3, true]);
    const said = record(g, 'Notice');
    const gone = record(g, 'Unsigned');
    const n = doGoodBelow(g, OUTSIDE.asks[2]!);
    expect(n).toBeGreaterThan(1);
    expect(outsideStage(g), 'not by day').toBe(5);
    expect(said.map((x) => x.text)).toContain(t('book.loose3'));
    expect(bookFoot(g)[0]).toBe(t('book.loose3'));
    rest(g);
    expect([outsideStage(g), signed(g, 3), namesRead(g)]).toEqual([4, false, false]);
    expect(gone).toEqual([{ n: 3, stage: 4, before: 5, slipped: true }]);
    expect(signBook(g).lines[0]).toBe(t('book.slip3'));
    expect(bookPage(g)!.lines.find((l) => l.step && l.struck)).toMatchObject({ note: t('book.slipped') });
    doGoodBelow(g, 17); // (the first two steps weigh sixteen themselves)
    rest(g);
    expect(outsideStage(g), 'one at a rest').toBe(3);
    expect(signBook(g).lines[1], 'and of the next it is said that it will').toBe(t('book.loose1'));
    rest(g);
    rest(g);
    expect([outsideStage(g), freeHand(g), outsideness(g) < OUTSIDE.shadow]).toEqual([1, true, true]);
    expect(gone.map((x) => x.n)).toEqual([3, 2, 1]);
  });

  it('the shadow goes at once, for it is no step', () => {
    const g = begun();
    for (const id of ['a_rat', 'left_gilman']) deed(g, id);
    expect(outsideStage(g)).toBe(2);
    keepGood(g, keptKey('zadok'));
    expect(outsideness(g)).toBeLessThan(OUTSIDE.shadow);
    expect(outsideStage(g)).toBe(1);
  });

  it('says how much holds it, and never a figure', () => {
    for (const lang of LANGS.keys()) {
      setLocale(lang);
      for (let seed = 1; seed <= 60; seed++) {
        const g = far();
        liveOn(newLife(g, seed), 50, () => {
          const page = bookPage(g);
          for (const line of [...bookFoot(g), ...signBook(g).lines, ...(page?.foot ?? [])]) {
            expect(line, `${lang}, life ${seed}`).toMatch(/^[^{}\d%\u0001\u0002]+$/);
            expect(line, 'no key is left bare').not.toMatch(/^[a-z]+\.[a-z]/);
          }
          if (lastStep(g)) expect(bookFoot(g).length).toBeGreaterThan(0);
        });
      }
    }
    setLocale(0);
  }, 300000);

  it('a step that let go can be taken again, once the page is full again', () => {
    const g = far();
    setStage(g, 3);
    doGoodBelow(g, OUTSIDE.asks[0]!);
    rest(g);
    expect(lastStep(g)).toBeNull();
    while (stepDue(g) !== 1) expect(deed(g, offered(g).find((o) => o.weight > 0 && o.kind !== 'names')!.id)).toBe(true);
    expect(takeStep(g, 1)).toBe(true);
    expect([g.overworld!.told.has(slippedKey(1)), g.overworld!.told.has(stepStruck(1))]).toEqual([false, false]);
  });

  it('nothing lets go once an ending has been told', () => {
    const g = far();
    setStage(g, 4);
    doGoodBelow(g, 20);
    endGame(g, 'seal');
    rest(g);
    expect(outsideStage(g)).toBe(4);
  });
});

describe('with his own hands', () => {
  it('burns the leaf, says his own name, and has not his hand back so at the third', () => {
    const g = far();
    setStage(g, 5);
    expect([burnLeaf(g), canSayName(g), sayName(g)]).toEqual([false, false, false]);
    setStage(g, 4);
    expect(burnLeaf(g), 'the name comes first').toBe(false);
    expect(sayName(g)).toBe(true);
    expect([outsideStage(g), g.overworld!.told.has(NAME_HURTS), g.overworld!.told.has(byHandKey(2))]).toEqual([3, true, true]);
    const whole = (x: Game): number => x.ecs.c.health.get(x.player.id)!.max;
    const other = far(); // (one who has not said it, to compare with: a horror's death may give health of its own)
    setStage(other, 3);
    expect(whole(g)).toBe(Math.round(whole(other) * BY_HAND.hurt));
    for (const x of [g, other]) x.events.emit('Vanquished', { entity: spawnCreature(x, 'ghoul', { x: 0, z: 0, yaw: 0 })!, name: 'x' });
    expect([g.overworld!.told.has(NAME_HURTS), whole(g)]).toEqual([false, whole(other)]);
    expect(burnLeaf(g)).toBe(true);
    expect(freeHand(g)).toBe(true);
  });

  /** Walks him, or lets him stand, for so many seconds. */
  const go = (g: Game, seconds: number, x: number, z: number): void => {
    const at = g.ecs.c.transform.get(g.player.id)!;
    Object.assign(at.pos, home); // (each walk begins on the same open ground)
    for (let i = 0; i < seconds * SIM.hz; i++) {
      at.prev = { ...at.pos };
      at.pos.x += x / SIM.hz;
      at.pos.z += z / SIM.hz;
      northSystem(g);
    }
  };
  let home = { x: 0, z: 0 };
  it('walks north for half a minute, after he has stood until he was turned: the smallest line that was nobody\'s hurt, once between two rests', () => {
    const g = begun();
    deed(g, 'left_gilman');
    const { x, z } = g.ecs.c.transform.get(g.player.id)!.pos;
    home = { x, z };
    const stones = Object.keys(DEEDS).filter((id) => id.startsWith('stone_')).slice(0, 2);
    for (const id of stones) deed(g, id);
    go(g, 40, 0, 2);
    expect(stones.some((id) => isTurned(g, id)), 'merely walking about does nothing').toBe(false);
    go(g, BY_HAND.stood + 1, 0, 0);
    go(g, BY_HAND.north + 1, 2, 0);
    expect(stones.some((id) => isTurned(g, id)), 'east is not north').toBe(false);
    go(g, BY_HAND.stood + 1, 0, 0);
    go(g, BY_HAND.north / 2, 0, 2);
    expect(stones.some((id) => isTurned(g, id)), 'half of it is not enough').toBe(false);
    go(g, BY_HAND.north / 2 + 1, 0, 2);
    expect(stones.map((id) => isTurned(g, id))).toEqual([false, true]);
    expect(isTurned(g, 'left_gilman')).toBe(false);
    go(g, BY_HAND.stood + 1, 0, 0);
    go(g, BY_HAND.north + 1, 0, 2);
    expect(isTurned(g, stones[0]!), 'once between two rests').toBe(false);
    rest(g);
    expect(g.overworld!.told.has(NORTH)).toBe(false);
    go(g, BY_HAND.stood + 1, 0, 0);
    go(g, BY_HAND.north + 1, 0, 2);
    expect(isTurned(g, stones[0]!)).toBe(true);
    expect(northLine(g), 'what was done to somebody is told to them').toBeNull();
  });
});

describe('his fair copy', () => {
  it('is not spoken of while there is enough to be had; gone by, nothing good up to then counts, and what comes after does', () => {
    const g = far();
    for (const id of Object.keys(DEEDS)) if (id !== NAMES) deed(g, id);
    expect(copyDue(g)).toBe(false);
    for (const id of Object.keys(DEEDS)) turn(g, id);
    const all = [...goods];
    for (const { w } of all.splice(3)) w.do(g);
    expect(copyDue(g)).toBe(true);
    const [heard, stood] = [voices(g).length, stoodBy(g).length];
    expect(goBy(g, 'mine'), 'one goes by that already').toBe(false);
    expect(goBy(g, 'his')).toBe(true);
    const by = outsideness(g);
    expect(by, 'a full page (until 2027-01-02, when a page was never full, it was more than the herald asks): with the three steps it is enough for him').toBe(OUTSIDE.page);
    expect([voices(g).length, stoodBy(g).length], 'whoever stood by him stands by him').toEqual([heard, stood]);
    all[0]!.w.do(g);
    expect(outsideness(g), 'what is done after it counts').toBeLessThan(by);
    expect(bookPage(g)!.head).toBe(t('book.copy'));
    expect(goBy(g, 'mine')).toBe(true);
    expect(outsideness(g)).toBe(0);
  });

  it('is no reason for a step to be taken: he goes by the day it was made', () => {
    const g = far();
    setStage(g, 5);
    doGoodBelow(g, 32); // (the three steps weigh thirty-one themselves)
    goBy(g, 'his');
    rest(g);
    expect(outsideStage(g), 'the page holds again').toBe(5);
    goBy(g, 'mine');
    for (const n of [4, 3, 1]) {
      rest(g);
      expect(outsideStage(g)).toBe(n);
    }
  });
});

describe('the Throne', () => {
  it('is not undone by a word; one is a man again without the Court, by what one does', () => {
    const g = far();
    for (const id of Object.keys(DEEDS).filter((x) => x !== NAMES && x !== chalkDeed('gilman'))) {
      if (outsideness(g) >= 39) break;
      deed(g, id);
    }
    for (const n of [1, 2, 3] as const) takeStep(g, n);
    expect([heraldOpen(g), openHand(g)]).toEqual([outsideness(g) >= 70, false]);
    let things = 0;
    const each: number[] = [];
    for (const { w } of goods) {
      const was = outsideness(g);
      if (outsideStage(g) === 1) break;
      w.do(g);
      if (outsideness(g) === was) continue;
      things++;
      rest(g);
      each.push(outsideStage(g));
    }
    expect(outsideStage(g)).toBe(1);
    expect(each[0], 'not for one good thing').toBe(5);
    expect(things).toBeGreaterThan(6);
    expect(things).toBeLessThan(30);
  });

  it('and the names are had back with it', () => {
    const g = far();
    setStage(g, 5);
    g.overworld!.told.add(deedKey(NAMES));
    doGoodBelow(g, OUTSIDE.asks[2]!);
    rest(g);
    expect(namesRead(g)).toBe(false);
  });
});


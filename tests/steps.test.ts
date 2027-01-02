/**
 * When a step is due and what there is to do for it (systems/steps.ts, offers.ts; docs/OUTSIDENESS.md 3, 9.4): the lands, the page, the foot of
 * the throne; the one list of what can be done now; and that the herald's ending can be reached from an empty save and from one that has
 * refused everything, by asking at each turn for nothing but what that list says.
 */

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ASKS } from '../src/data/asks';
import type { Asks, Reply } from '../src/data/asks/types';
import { courtesyDeed, DEEDS, isChalk, NAMES } from '../src/data/deeds';
import { OUTSIDE, WEIGHT } from '../src/data/outside';
import { courtesyKey, declinedKey, laidKey, replyKey, stepTaken } from '../src/data/outsideKeys';
import { PLACE_PEOPLE } from '../src/data/placePeople';
import type { PlacePerson } from '../src/data/placePeople/types';
import { QUESTS, type QuestDef } from '../src/data/quests';
import { HIS_WORK } from '../src/data/questsTallMan';
import { SHUT_INS } from '../src/data/shutIns';
import { answer, openAsks } from '../src/systems/answers';
import type { Game } from '../src/systems/components';
import { endGame } from '../src/systems/endings';
import { createWorldGame } from '../src/systems/game';
import { foundIn, landOpen, offered, type Offer } from '../src/systems/offers';
import { claim, claimed, deed, freeHand, heraldOpen, isDone, namesRead, openHand, outsideness, outsideStage, pageLines, standBy, takeStep, turn, undoStep } from '../src/systems/outsideness';
import { setStage } from '../src/systems/outsideLever';
import { standing, voices } from '../src/systems/roads';
import { parseSave, snapshot } from '../src/systems/save';
import { landsFallen, namesOpen, nextStep, readNames, stepDue, wanting } from '../src/systems/steps';
import { worldLayout } from '../src/world/placements';
import { record } from './worldHelpers';

const begun = (options: Parameters<typeof createWorldGame>[0] = {}): Game => {
  const g = createWorldGame(options);
  claim(g);
  return g;
};
const fell = (g: Game, ...ids: string[]): void => ids.forEach((id) => void g.overworld!.slain.add(`boss:${id}`));
const loaded = (g: Game): Game => createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
/** One horror of each land, by its land, in the order in which the lands lie. */
const HORRORS = worldLayout().spawns.filter((s) => s.id.startsWith('boss:'));
const kinds = (g: Game, kind: Offer['kind']): string[] => offered(g).filter((o) => o.kind === kind).map((o) => o.id);

// ---- people made up for it, who take the places of some the game has -----------------------------------------------------------------------
const table = ASKS as Record<string, Asks>;
const before = { ...table };
const invent = (who: string, asks: Partial<Asks>): void => void (table[who] = { inquiries: [], questions: [], ...asks });
const reply = (id: string, more: Partial<Reply> = {}): Reply => ({ id, say: `I say ${id}.`, then: [`They hear ${id}.`], ...more });
const his = (deedId: string, more = {}): Partial<Asks> => ({ questions: [{ id: 'q', asks: ['Well?'], replies: [reply('his', { deed: deedId }), reply('true', { stood: true })], ...more }] });
const added: string[] = [];
const quest = (id: string, q: QuestDef): void => {
  (QUESTS as Record<string, QuestDef>)[id] = q;
  added.push(id);
};
const people = PLACE_PEOPLE as PlacePerson[];
const count = people.length;
afterEach(() => {
  for (const who of Object.keys(table)) if (!(who in before)) delete table[who];
  Object.assign(table, before);
  for (const id of added.splice(0)) delete (QUESTS as Record<string, QuestDef>)[id];
  people.length = count;
});

// (2027-01-02: what he has to give, his errands and the white stones, is asked for only once it can be done in play. These are the rules of his whole road, with all of it there;
// what holds until then is at the foot of this file and in tallMan.test.ts.)
const was = { ...HIS_WORK };
beforeAll(() => void Object.assign(HIS_WORK, { errands: true, stones: true }));
afterAll(() => void Object.assign(HIS_WORK, was));

describe('when a step is due', () => {
  it('counts the lands in which a horror has fallen, the university among them, each once', () => {
    const g = begun();
    expect(landsFallen(g)).toEqual([]);
    fell(g, 'black_man', 'the_hound', 'dr_munoz', 'not_a_horror');
    g.overworld!.slain.add('arkham:3');
    expect(landsFallen(g)).toEqual(['arkham', 'hub']);
  });

  it('is when the page is full and the lands are enough, and not before the thing in the sky', () => {
    const g = createWorldGame();
    for (const id of ['at_rest', 'cold_doctor']) deed(g, id);
    fell(g, 'black_man');
    expect([outsideness(g), stepDue(g)]).toEqual([13, null]);
    claim(g);
    expect(stepDue(g)).toBe(1);
    g.overworld!.slain.clear();
    expect([stepDue(g), wanting(g)]).toEqual([null, { step: 1, weight: 0, lines: 0, lands: 1 }]);
  });

  it('each asks for its own weight and its own lands, in order; undone, it is due again', () => {
    const g = begun();
    const due: (number | null)[] = [];
    const some = ['black_man', 'dr_munoz', 'joseph_curwen', 'yig'];
    const deeds = Object.keys(DEEDS).filter((id) => id !== NAMES && !isChalk(id));
    for (const [i, n] of ([1, 2, 3] as const).entries()) {
      fell(g, ...some);
      while (stepDue(g) === null) {
        expect(outsideness(g)).toBeLessThan(OUTSIDE.asks[i]!);
        expect(deed(g, deeds.shift()!)).toBe(true);
      }
      expect(outsideness(g)).toBeGreaterThanOrEqual(OUTSIDE.asks[i]!);
      g.overworld!.slain.clear();
      fell(g, ...some.slice(0, OUTSIDE.lands[i]! - 1));
      expect(stepDue(g), `${n}: a land is wanting`).toBeNull();
      expect(wanting(g)).toMatchObject({ step: n, weight: 0, lands: 1 });
      fell(g, some[OUTSIDE.lands[i]! - 1]!);
      due.push(stepDue(g));
      expect(takeStep(g, n)).toBe(true);
      expect(stepDue(g), 'the next is not due with the one before it').toBeNull();
    }
    expect(due).toEqual([1, 2, 3]);
    expect([nextStep(g), wanting(g), heraldOpen(g)]).toEqual([null, null, true]);
    const h = begun();
    fell(h, 'black_man', 'dr_munoz');
    for (const id of ['at_rest', 'instrument']) deed(h, id);
    takeStep(h, 1);
    undoStep(h);
    expect(stepDue(h)).toBe(1);
  });

  it('says how much is wanting, in lines of the lightest kind', () => {
    const g = begun();
    expect(wanting(g)).toEqual({ step: 1, weight: 12, lines: 4, lands: 1 });
    deed(g, 'left_gilman');
    expect(wanting(g)).toMatchObject({ weight: 7, lines: 3 });
    turn(g, 'left_gilman');
    expect(wanting(g)).toMatchObject({ weight: 12, lines: 4 });
    for (const id of ['at_rest', 'instrument']) deed(g, id);
    takeStep(g, 1);
    expect(wanting(g)).toEqual({ step: 2, weight: OUTSIDE.asks[1] - 22, lines: 3, lands: 2 });
    expect(WEIGHT.silence, 'the lightest').toBe(Math.min(...Object.values(WEIGHT)));
    endGame(g, 'seal');
    expect([nextStep(g), wanting(g), stepDue(g)]).toEqual([null, null, null]);
  });

  it('is the first of them alone in the free demo', () => {
    const g = begun({ demo: true });
    fell(g, 'black_man', 'dr_munoz');
    for (const id of ['at_rest', 'cold_doctor', 'kept_leaf', 'left_gilman', 'amulet_kept']) deed(g, id);
    expect(stepDue(g)).toBe(1);
    takeStep(g, 1);
    expect([nextStep(g), wanting(g), stepDue(g)]).toEqual([null, null, null]);
  });
});

// (2026-12-28: they were all three steps at once and weighed whatever was lacking, so that the herald's ending was open to anybody who had done nothing. The
// author: "the player can't just simply choose an ending". They are the last thing one has now, asked of whoever has gone the whole way: docs/OUTSIDENESS.md 9.4.)
describe('the names, read at the foot of the throne', () => {
  /** At the throne with Azathoth down, at a stage, and with one person who would notice, or none. */
  const court = (stage: 0 | 1 | 2 | 3 | 4 | 5, somebody = true): Game => {
    const g = createWorldGame();
    setStage(g, stage);
    if (somebody) standBy(g, 'wilmarth');
    fell(g, 'azathoth');
    return g;
  };

  it('are asked of whoever has gone the whole way and still has somebody who would notice, once Azathoth slumbers', () => {
    expect([0, 1, 2, 3, 4, 5].map((n) => namesOpen(court(n as 0)))).toEqual([false, false, false, false, false, true]);
    expect([0, 1, 2, 3, 4].map((n) => readNames(court(n as 0))), 'they are no way there').toEqual([false, false, false, false, false]);
    expect(namesOpen(court(5, false)), 'nobody is left to name').toBe(false);
    const early = court(5);
    early.overworld!.slain.clear();
    expect([namesOpen(early), readNames(early)]).toEqual([false, false]);
    const g = court(5);
    endGame(g, 'seal');
    expect([namesOpen(g), readNames(g)]).toEqual([false, false]);
  });

  it('weigh nothing and take no step; once they are read nobody would call, and that is kept', () => {
    const g = court(5);
    const had = outsideness(g);
    const heard = [record(g, 'Deed'), record(g, 'Signed')];
    expect(offered(g).at(-1)).toEqual({ kind: 'names', id: NAMES, weight: 0 });
    expect(standing(g)).toEqual(['wilmarth']);
    expect(readNames(g)).toBe(true);
    expect(heard).toEqual([[{ id: NAMES, weight: 0, stage: 5, before: 5 }], []]);
    expect([outsideness(g), namesRead(g), voices(g), standing(g)]).toEqual([had, true, [], ['wilmarth']]);
    expect([readNames(g), undoStep(g), turn(g, NAMES), namesOpen(g)]).toEqual([false, null, false, false]);
    expect([outsideness(loaded(g)), namesRead(loaded(g))]).toEqual([had, true]);
  });

  it('are had back with the hand, which can be opened there and nowhere else: every step is struck, and the way is as open as it was', () => {
    for (const read of [false, true]) {
      const g = court(5);
      if (read) readNames(g);
      const deeds = Object.keys(DEEDS).filter((id) => id !== NAMES && isDone(g, id));
      const heard = record(g, 'HandOpened');
      expect([freeHand(g), undoStep(g)], 'the third is undone nowhere else').toEqual([false, null]);
      expect(openHand(g)).toBe(true);
      expect(heard).toEqual([{ stage: 2 }]);
      expect([freeHand(g), namesRead(g), heraldOpen(g), outsideStage(g)]).toEqual([true, false, false, 2]);
      expect(voices(g)).toEqual(['wilmarth']);
      expect(deeds.every((id) => isDone(g, id)), 'what was done stays in the book').toBe(true);
      expect(openHand(g)).toBe(false);
      expect([freeHand(loaded(g)), outsideStage(loaded(g))]).toEqual([true, 2]);
      expect(takeStep(g, 1), 'he can be signed for again').toBe(true);
    }
    for (const n of [1, 2, 3, 4] as const) expect(openHand(court(n)), `at stage ${n}`).toBe(false);
    const early = court(5);
    early.overworld!.slain.clear();
    expect(openHand(early), 'before Azathoth slumbers').toBe(false);
    const late = court(5);
    endGame(late, 'herald');
    expect(openHand(late), 'after an ending').toBe(false);
  });
});

describe('what can be done now', () => {
  it('is nothing before the thing in the sky, and nothing after an ending', () => {
    const g = createWorldGame();
    fell(g, 'black_man');
    expect(offered(g)).toEqual([]);
    claim(g);
    expect(offered(g).map((o) => o.kind)).toEqual(['courtesy', 'errand', 'errand', 'stone', 'stone']);
    endGame(g, 'silver_key');
    expect(offered(g)).toEqual([]);
  });

  it('has his courtesy in a land once a horror has fallen there, until it is answered or refused', () => {
    const g = begun();
    expect(kinds(g, 'courtesy')).toEqual([]);
    fell(g, 'black_man', 'dr_munoz', 'nyarlathotep');
    expect(offered(g).filter((o) => o.kind === 'courtesy')).toEqual([
      { kind: 'courtesy', id: 'courtesy_arkham', weight: 3, realm: 'arkham' },
      { kind: 'courtesy', id: 'courtesy_hub', weight: 3, realm: 'hub' },
    ]);
    deed(g, 'courtesy_hub');
    g.overworld!.told.add(declinedKey('arkham'));
    expect(kinds(g, 'courtesy')).toEqual([]);
  });

  it('has the errands from the first, a door once its people have been helped, and no fourth door', () => {
    const g = begun();
    expect(kinds(g, 'errand')).toEqual(['at_rest', 'instrument']);
    for (const s of SHUT_INS) g.overworld!.quests.set(s.quest, QUESTS[s.quest]!.stages.length);
    fell(g, 'keziah_mason');
    const doors = kinds(g, 'errand').filter(isChalk);
    expect([...doors].sort()).toEqual(Object.keys(DEEDS).filter(isChalk).sort());
    expect(offered(g).find((o) => o.id === 'chalk_elwood')).toEqual({ kind: 'errand', id: 'chalk_elwood', weight: 5, who: 'elwood', realm: 'arkham' });
    for (const id of doors.slice(0, 3)) deed(g, id);
    expect(kinds(g, 'errand').filter(isChalk)).toEqual([]);
    turn(g, doors[0]!);
    expect(kinds(g, 'errand').filter(isChalk), 'one was drawn again').toEqual(doors.slice(3));
  });

  it('has a stone where one can go: those in the dream only by the stair', () => {
    const g = begun();
    const waking = kinds(g, 'stone');
    expect([landOpen(g, 'dreamlands'), landOpen(g, 'black_wood'), landOpen(g, 'arkham')]).toEqual([false, false, true]);
    fell(g, 'keziah_mason');
    expect(landOpen(g, 'black_wood')).toBe(true);
    const all = kinds(g, 'stone');
    expect(all).toHaveLength(5);
    expect(all.length).toBeGreaterThan(waking.length);
    deed(g, 'stone_nug');
    expect(kinds(g, 'stone')).toHaveLength(4);
    const h = begun();
    h.overworld!.discovered.add(worldLayout().signs.find((s) => s.region === 'black_wood')!.id);
    expect(kinds(h, 'stone'), 'or by a sign that is lit there').toContain('stone_shub_niggurath');
  });

  it('never goes past the lands of the free demo there', () => {
    const g = begun({ demo: true });
    fell(g, 'keziah_mason', 'dr_munoz');
    for (const s of SHUT_INS) g.overworld!.quests.set(s.quest, QUESTS[s.quest]!.stages.length);
    for (const o of offered(g)) expect(['hub', 'arkham', undefined], o.id).toContain(o.realm);
    expect(kinds(g, 'stone')).toEqual([]);
  });

  it('has an answer while its question stands, its person can be spoken with, and it is his that can be given', () => {
    const g = begun();
    invent('gilman', his('left_gilman'));
    invent('kuranes', his('the_clerk'));
    invent('morgan', his('a_rat', { slain: 'dr_munoz' }));
    invent('nobody', his('cold_doctor'));
    expect(offered(g).filter((o) => o.kind === 'answer'), 'the stair is shut; the question is not asked yet; nobody is nowhere').toEqual([{ kind: 'answer', id: 'left_gilman', weight: 5, who: 'gilman', realm: foundIn(g, 'gilman') }]);
    fell(g, 'keziah_mason', 'dr_munoz');
    expect(kinds(g, 'answer').sort()).toEqual(['a_rat', 'left_gilman', 'the_clerk']);
    const row = openAsks(g, 'gilman').rows.find((r) => r.id === 'true')!;
    answer(g, 'gilman', row);
    expect(kinds(g, 'answer').sort(), 'answered the other way').toEqual(['a_rat', 'the_clerk']);
  });

  it('has it not while something before it is still asked, nor where it cannot be paid for, nor twice', () => {
    const g = begun();
    invent('gilman', { questions: [{ id: 'first', asks: ['One?'], replies: [reply('yes'), reply('no')] }, his('left_gilman').questions![0]!] });
    invent('morgan', { questions: [{ id: 'q', asks: ['Well?'], replies: [reply('his', { deed: 'a_rat', costs: { echoes: 40 } }), reply('a'), reply('b')] }] });
    g.player.echoes = 39;
    expect(kinds(g, 'answer')).toEqual([]);
    answer(g, 'gilman', openAsks(g, 'gilman').rows[0]!);
    expect(kinds(g, 'answer')).toEqual(['left_gilman']);
    g.player.echoes = 40;
    expect(kinds(g, 'answer').sort()).toEqual(['a_rat', 'left_gilman']);
    deed(g, 'a_rat');
    expect(kinds(g, 'answer')).toEqual(['left_gilman']);
  });

  it('knows somebody who waits at a place only while they stand there', () => {
    const g = begun();
    const ed = PLACE_PEOPLE.find((p) => p.id === 'ed');
    expect(foundIn(g, 'ed')).toBe(ed!.region);
    // (they are gone from every one of their spots: none of its conditions holds)
    const gone = ed!.at.flatMap((s) => [s.untold ?? []].flat());
    for (const key of gone) g.overworld!.told.add(key);
    if (gone.length) expect(foundIn(g, 'ed')).toBeNull();
    expect(foundIn(g, 'nobody')).toBeNull();
  });

  it('has a thing one carries that can be laid down the wrong way, while it is carried and while that place will take it', () => {
    const goal = (at: object[]) => ({ goal: { kind: 'lay', thing: 'last_letter', at }, note: 'I have it.' }) as unknown as QuestDef['stages'][number];
    quest('made_up', {
      title: 'Made Up', done: 'Done.', reward: {},
      stages: [goal([
        { kind: 'spot', id: 'grave', poi: 'arkham_doorstep', press: 'Lay it down', seen: 'It lies there.' },
        { kind: 'spot', id: 'stone', poi: 'arkham_doorstep', press: 'Lay it down', seen: 'It lies there.', deed: 'at_rest' },
        { kind: 'with', id: 'friend', npc: 'elwood', say: 'Here.', then: ['Oh.'], deed: 'kept_leaf' },
        { kind: 'with', id: 'far', npc: 'kuranes', say: 'Here.', then: ['Oh.'], deed: 'the_clerk' },
        { kind: 'door', id: 'late', region: 'arkham', at: [0, 0], press: 'Knock', seen: 'Steps.', slain: 'black_man', deed: 'cold_doctor' },
      ])],
    } as unknown as QuestDef);
    const g = begun();
    expect(kinds(g, 'lay')).toEqual([]);
    g.overworld!.quests.set('made_up', 0);
    expect(offered(g).filter((o) => o.kind === 'lay')).toEqual([{ kind: 'lay', id: 'kept_leaf', weight: 8, quest: 'made_up', spot: 'friend', who: 'elwood', realm: 'arkham' }]);
    expect(kinds(g, 'errand'), 'a thing there are two ways to is named once').toContain('at_rest');
    fell(g, 'black_man', 'keziah_mason');
    expect(kinds(g, 'lay'), 'Kuranes asks what he has to ask first (data/asks/kuranes.ts)').toEqual(['kept_leaf', 'cold_doctor']);
    g.overworld!.told.add(replyKey('kuranes', 'wake', 'somebody'));
    expect(kinds(g, 'lay')).toEqual(['kept_leaf', 'the_clerk', 'cold_doctor']);
    invent('elwood', { questions: [{ id: 'q', asks: ['Well?'], replies: [reply('yes'), reply('no')] }] });
    expect(kinds(g, 'lay'), 'what he has asked comes first').toEqual(['the_clerk', 'cold_doctor']);
    g.overworld!.quests.set('made_up', 1);
    expect(kinds(g, 'lay')).toEqual([]);
  });

  it('has the step that is due at its head', () => { // (and the names at its foot: above)
    const g = begun();
    for (const id of ['at_rest', 'cold_doctor']) deed(g, id);
    fell(g, 'black_man');
    expect(offered(g)[0]).toEqual({ kind: 'step', id: stepTaken(1), weight: 6, n: 1 });
    takeStep(g, 1);
    expect(kinds(g, 'step')).toEqual([]);
  });

  it('weighs what it offers as the book will: what it says is what the new line weighs, and the page is heavier by that until it is full', () => { // (2027-01-02: a page holds sixty, and then the oldest lines give up what the newest brings)
    const steps = (g: Game): number => pageLines(g).reduce((all, l) => all + (l.step && !l.struck ? l.weight : 0), 0);
    const g = begun();
    fell(g, ...HORRORS.map((s) => s.id.slice(5)).filter((id) => id !== 'azathoth'));
    for (const o of offered(g)) {
      const had = outsideness(g);
      if (o.kind === 'step') expect(takeStep(g, o.n!)).toBe(true);
      else expect(deed(g, o.id), o.id).toBe(true);
      expect(pageLines(g).at(-1), o.id).toMatchObject({ weight: o.weight, left: o.weight });
      expect(outsideness(g), o.id).toBe(Math.min(had + o.weight, OUTSIDE.page + steps(g)));
    }
  });
});

// ---- the reach of it --------------------------------------------------------------------------------------------------------------------------

/** Does one thing of the list, by the way the game has for it. */
function take(g: Game, o: Offer): void {
  if (o.kind === 'step') expect(takeStep(g, o.n!), o.id).toBe(true);
  else if (o.kind === 'answer') {
    const asks = [...Object.entries(ASKS), ...PLACE_PEOPLE.map((p) => [p.id, p.asks] as const)].find(([id]) => id === o.who)![1];
    const said = new Set(asks.questions.flatMap((q) => q.replies).filter((r) => r.deed === o.id).map((r) => r.id));
    const row = openAsks(g, o.who!).rows.find((r) => r.kind === 'reply' && said.has(r.id));
    expect(row, `${o.who} is to be answered: ${o.id}`).toBeDefined();
    answer(g, o.who!, row!);
  } else {
    expect(deed(g, o.id), o.id).toBe(true);
    if (o.kind === 'courtesy') g.overworld!.told.add(courtesyKey(o.realm!));
    if (o.kind === 'lay') g.overworld!.told.add(laidKey('', o.spot!));
  }
}

/** Plays the path from where a game stands, taking of what is offered whatever `wants` (all of it, else), and putting down the next horror whenever nothing is left. What it took, in order. */
function walk(g: Game, wants: (o: Offer) => boolean = () => true, horrors = HORRORS.map((s) => s.id.slice(5))): string[] {
  const took: string[] = [];
  const still = [...horrors];
  while (!heraldOpen(g)) {
    const next = offered(g).find(wants);
    if (next) {
      take(g, next);
      expect(pageLines(g).at(-1)!.left, `${next.id} counts`).toBeGreaterThan(0); // (on a full page an older line gives up as much: 2027-01-02)
      took.push(next.id);
    } else if (still.length) fell(g, still.shift()!);
    else break;
  }
  return took;
}

/** Whoever has said no to everything that can be refused: his courtesy everywhere, what people asked, and what was to be set down. */
const refused = (g: Game): void => {
  for (const id of Object.keys(DEEDS)) if (id.startsWith(courtesyDeed(''))) g.overworld!.told.add(declinedKey(id.slice(courtesyDeed('').length)));
};
const refusing = (o: Offer): boolean => o.kind !== 'answer' && o.kind !== 'lay' && o.kind !== 'courtesy';
const helped = (g: Game, doors = SHUT_INS.length): void => {
  for (const s of SHUT_INS.slice(0, doors)) g.overworld!.quests.set(s.quest, QUESTS[s.quest]!.stages.length);
};

describe("the herald's ending can be reached", () => {
  it('from an empty save, long before the Court', () => {
    const g = begun();
    helped(g);
    const took = walk(g);
    expect([heraldOpen(g), outsideStage(g)]).toEqual([true, 5]);
    expect(took).not.toContain(NAMES);
    expect(took.filter((id) => id.startsWith('step:'))).toEqual([1, 2, 3].map(stepTaken));
    expect(landsFallen(g).length).toBeLessThanOrEqual(6);
  });

  it('from one that has refused everything, by what is always open alone: the steps, his errands and the stones', () => {
    const g = begun();
    refused(g);
    helped(g);
    const took = walk(g, refusing);
    expect(heraldOpen(g)).toBe(true);
    expect(took.every((id) => /^(step:|chalk_|stone_)|^(at_rest|instrument)$/.test(id)), took.join(' ')).toBe(true);
  });

  it('with every horror down before the first of it is done', () => {
    const g = begun();
    refused(g);
    helped(g, 3);
    fell(g, ...HORRORS.map((s) => s.id.slice(5)).filter((id) => id !== 'azathoth'));
    walk(g, refusing, []);
    expect(heraldOpen(g)).toBe(true);
  });

  it('and not at the foot of the throne by one who has done nothing: the names are no shorter way (2026-12-28)', () => {
    const g = begun();
    helped(g);
    expect(walk(g, (o) => o.kind === 'names')).toEqual([]);
    expect([heraldOpen(g), namesOpen(g)]).toEqual([false, false]);
  });

  it('by one who turned back from all of it, once', () => {
    const g = begun();
    helped(g);
    setStage(g, 4);
    while (undoStep(g));
    for (const id of Object.keys(DEEDS)) turn(g, id);
    expect([outsideStage(g), outsideness(g)]).toEqual([1, 0]);
    walk(g);
    expect(heraldOpen(g)).toBe(true);
  });

  it('and not without it: no horror, no quest and no death brings one a step nearer', () => {
    const g = begun();
    helped(g);
    expect(walk(g, () => false)).toEqual([]);
    expect([heraldOpen(g), outsideness(g), claimed(g)]).toEqual([false, 0, true]);
    expect(Object.keys(DEEDS).some((id) => isDone(g, id))).toBe(false);
  });
});

describe('what cannot be done yet', () => {
  it('is not said to be there: no errand, no door and no stone, until whoever builds them says so', () => {
    const g = begun();
    fell(g, 'black_man', 'dr_munoz');
    for (const errands of [false, true]) {
      for (const stones of [false, true]) {
        Object.assign(HIS_WORK, { errands, stones });
        expect([kinds(g, 'errand').length > 0, kinds(g, 'stone').length > 0]).toEqual([errands, stones]);
      }
    }
  });
});

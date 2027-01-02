/**
 * What can be asked and answered (systems/answers.ts, conditions.ts; docs/OUTSIDENESS.md 5): which rows stand below somebody's last line, how
 * they are taken, and all that taking one does. Played on people made up for it, who take the places of some of those the game has, and on Ed,
 * who is whole (data/placePeople/ed.ts).
 */

import { afterEach, describe, expect, it } from 'vitest';
import { ASKS } from '../src/data/asks';
import type { Asks, Cond, Reply } from '../src/data/asks/types';
import { LEAN } from '../src/data/outside';
import { askedKey, deedKey, handedKey, heardKey, laidKey, markedKey, replyKey, stepTaken, stoodKey, tokenKey, turnedKey } from '../src/data/outsideKeys';
import { QUESTS } from '../src/data/quests';
import { answer, askAgain, openAsks, openQuestion, type Row } from '../src/systems/answers';
import type { Game } from '../src/systems/components';
import { stands } from '../src/systems/conditions';
import { endGame } from '../src/systems/endings';
import { createWorldGame } from '../src/systems/game';
import { talk } from '../src/systems/npcs';
import { claim, deed, isDone, isTurned, outsideStage, stoodBy, undoStep } from '../src/systems/outsideness';
import { setStage } from '../src/systems/outsideLever';
import { isDone as questDone, stageOf } from '../src/systems/quests';
import { trackedLead } from '../src/systems/lead';
import { sameMeeting } from '../src/systems/meetings';
import { remarkNow } from '../src/systems/remarks';
import { parseSave, snapshot } from '../src/systems/save';
import { stepDue } from '../src/systems/steps';
import { record, run } from './worldHelpers';

/** The stage at which one is to bring the leaf back to him. */
const BACK = QUESTS.black_book!.stages.map((s) => s.goal.kind).lastIndexOf('talk');
const table = ASKS as Record<string, Asks>;
const before = { ...table };
/** Gives somebody a list for the length of a test. */
const invent = (who: string, asks: Partial<Asks>): void => void (table[who] = { inquiries: [], questions: [], ...asks });
afterEach(() => {
  for (const who of Object.keys(table)) if (!(who in before)) delete table[who];
  Object.assign(table, before);
});

const reply = (id: string, more: Partial<Reply> = {}): Reply => ({ id, say: `I say ${id}.`, then: [`They hear ${id}.`], ...more });
const ids = (g: Game, who: string): string[] => openAsks(g, who).rows.map((r) => `${r.kind}:${r.id}`);
const rowOf = (g: Game, who: string, id: string): Row => {
  const row = openAsks(g, who).rows.find((r) => r.id === id);
  expect(row, `${who}: ${id} stands`).toBeDefined();
  return row!;
};
const take = (g: Game, who: string, id: string) => answer(g, who, rowOf(g, who, id));

describe('conditions', () => {
  it('hold when every field of them does', () => {
    const g = createWorldGame();
    const ow = g.overworld!;
    const now = (c: Cond): boolean => stands(g, c);
    expect(now({})).toBe(true);
    expect([now({ slain: 'black_man' }), now({ alive: ['black_man', 'dr_munoz'] })]).toEqual([false, true]);
    ow.slain.add('boss:black_man');
    expect([now({ slain: 'black_man' }), now({ slain: ['black_man', 'dr_munoz'] }), now({ alive: ['black_man', 'dr_munoz'] }), now({ alive: 'dr_munoz' })]).toEqual([true, false, false, true]);
    expect([now({ told: 'x' }), now({ untold: 'x' })]).toEqual([false, true]);
    ow.told.add('x');
    expect([now({ told: 'x' }), now({ told: ['x', 'y'] }), now({ untold: ['y', 'x'] })]).toEqual([true, false, false]);
    expect([now({ met: 'gilman' }), now({ unmet: 'gilman' })]).toEqual([false, true]);
    ow.met.add('gilman');
    expect([now({ met: 'gilman' }), now({ unmet: ['gilman', 'morgan'] })]).toEqual([true, false]);
    g.player.laudanum = 0;
    expect(now({ has: 'laudanum' })).toBe(false);
    g.player.laudanum = 1;
    expect(now({ has: 'laudanum' })).toBe(true);
    const quest = 'light_on_the_board';
    expect([now({ when: [{ quest, at: 'unstarted' }] }), now({ when: [{ quest, at: 'done' }] })]).toEqual([true, false]);
    ow.quests.set(quest, 1);
    expect([now({ when: [{ quest, at: 1 }] }), now({ when: [{ quest, at: 0 }] }), now({ when: [{ quest, at: 'unstarted' }] })]).toEqual([true, false, false]);
    ow.quests.set(quest, QUESTS[quest]!.stages.length);
    expect(now({ when: [{ quest, at: 'done' }] })).toBe(true);
    expect([now({ claimed: false }), now({ claimed: true }), now({ from: 1 }), now({ upto: 0 })]).toEqual([true, false, false, true]);
    setStage(g, 3);
    expect([now({ claimed: true }), now({ from: 3 }), now({ from: 4 }), now({ upto: 2 }), now({ from: 2, upto: 3 })]).toEqual([true, true, false, false, true]);
  });
});

describe('a condition on what was done', () => {
  it('asks that a deed does not stand: that it was never done, or has been taken back', () => {
    const g = createWorldGame();
    const { told } = g.overworld!;
    const now = (): boolean => stands(g, { undone: ['left_gilman', 'nothing_seen'] });
    expect(now()).toBe(true);
    told.add(deedKey('left_gilman'));
    expect(now()).toBe(false);
    told.add(turnedKey('left_gilman'));
    expect(now()).toBe(true);
    told.add(deedKey('nothing_seen'));
    expect(now()).toBe(false);
  });
});

describe('what can be asked', () => {
  const four: Asks['inquiries'] = ['a', 'b', 'c', 'd'].map((id) => ({ id, say: `What of ${id}?`, then: [`This of ${id}.`] }));

  it('is nothing where nobody has written anything, and the talk ends as it always did', () => {
    const g = createWorldGame();
    invent('gilman', {});
    invent('morgan', { inquiries: [{ id: 'later', say: 'And now?', then: ['Now.'], from: 5 }] });
    for (const who of ['gilman', 'morgan', 'nobody_at_all']) expect(openAsks(g, who), who).toEqual({ question: null, rows: [], leans: null });
  });

  it('is three at most, in their order; what was put before goes to the foot, dimmed; the row that leaves is last', () => {
    const g = createWorldGame();
    invent('gilman', { inquiries: four });
    expect(ids(g, 'gilman')).toEqual(['ask:a', 'ask:b', 'ask:c', 'leave:leave']);
    const heard = record(g, 'Answered');
    expect(take(g, 'gilman', 'a')).toEqual({ lines: ['This of a.'] });
    expect(heard).toEqual([{ who: 'gilman', id: 'a', kind: 'ask' }]);
    expect(g.overworld!.told.has(askedKey('gilman', 'a'))).toBe(true);
    expect(ids(g, 'gilman')).toEqual(['ask:b', 'ask:c', 'ask:d', 'leave:leave']);
    take(g, 'gilman', 'c');
    expect(openAsks(g, 'gilman').rows.map((r) => [r.id, r.asked])).toEqual([['b', false], ['d', false], ['a', true], ['leave', false]]);
    expect(take(g, 'gilman', 'a'), 'as often as one likes').toEqual({ lines: ['This of a.'] });
    expect(openAsks(g, 'gilman').rows.every((r) => !r.held && r.hold === 0), 'all of them by a tap').toBe(true);
  });

  it('has the one that stands first at the head, and what is asked once is gone', () => {
    const g = createWorldGame();
    invent('gilman', { inquiries: [four[0]!, { ...four[1]!, once: true }, { ...four[2]!, first: true }] });
    expect(ids(g, 'gilman')).toEqual(['ask:c', 'ask:a', 'ask:b', 'leave:leave']);
    take(g, 'gilman', 'b');
    expect(ids(g, 'gilman')).toEqual(['ask:c', 'ask:a', 'leave:leave']);
    expect(answer(g, 'gilman', { kind: 'ask', id: 'nothing_of_the_kind', say: '', asked: false, held: false, hold: 0 })).toEqual({ lines: [] });
  });

  it('can hand over a page, put a place on the map and begin a quest', () => {
    const g = createWorldGame();
    const page = { title: 'A Page of Mine', text: ['It is short.'] };
    invent('operator', { inquiries: [{ id: 'it', say: 'Well?', then: ['Here.'], page, marks: 'arkham_doorstep', starts: 'three_and_two' }] });
    expect(take(g, 'operator', 'it')).toEqual({ lines: ['Here.'], page });
    expect(g.overworld!.told.has(handedKey('operator', page.title))).toBe(true);
    expect(g.overworld!.told.has(markedKey('arkham_doorstep'))).toBe(true);
    expect(stageOf(g, 'three_and_two')).toBe(0);
  });

  it('with a merchant has the wares above the leaving, and only where there is something else to say', () => {
    const g = createWorldGame();
    invent('morgan', { inquiries: [{ ...four[0]!, untold: 'enough' }] });
    expect(ids(g, 'morgan')).toEqual(['ask:a', 'trade:trade', 'leave:leave']);
    expect(answer(g, 'morgan', rowOf(g, 'morgan', 'trade')), 'the talk opens the wares itself').toEqual({ lines: [] });
    g.overworld!.told.add('enough');
    expect(ids(g, 'morgan')).toEqual([]);
  });
});

describe('a deed taken back of one\'s own accord', () => {
  const back: Partial<Asks> = {
    inquiries: [
      { id: 'a', say: 'A?', then: ['A.'], first: true },
      { id: 'b', say: 'B?', then: ['B.'] },
      { id: 'c', say: 'C?', then: ['C.'] },
      { id: 'own_up', say: 'I told you there was nothing. That was not true.', then: ['So.'], turn: 'left_gilman', stood: true, keeps: 'heard:gilman.truth', gives: { echoes: 30 } },
    ],
  };

  it('stands above everything else while the deed stands, is held like an answer, and is gone with it', () => {
    const g = createWorldGame();
    claim(g);
    invent('gilman', back);
    expect(ids(g, 'gilman')).toEqual(['ask:a', 'ask:b', 'ask:c', 'leave:leave']);
    deed(g, 'left_gilman');
    expect(openAsks(g, 'gilman').rows.map((r) => [r.id, r.held, r.hold])).toEqual([['own_up', true, LEAN.hold], ['a', false, 0], ['b', false, 0], ['leave', false, 0]]);
    const row = rowOf(g, 'gilman', 'own_up');
    const [echoes, turned] = [g.player.echoes, record(g, 'Turned')];
    expect(answer(g, 'gilman', row)).toEqual({ lines: ['So.'] });
    expect([isTurned(g, 'left_gilman'), stoodBy(g), g.player.echoes - echoes, g.overworld!.told.has('heard:gilman.truth')]).toEqual([true, ['gilman'], 30, true]);
    expect(turned).toHaveLength(1);
    expect(ids(g, 'gilman')).toEqual(['ask:a', 'ask:b', 'ask:c', 'leave:leave']);
    expect(answer(g, 'gilman', row), 'and is not had twice').toEqual({ lines: [] });
    expect(g.player.echoes - echoes).toBe(30);
  });

  it('is to be had at the last stage as well: it is by what is put right and well done that one comes back from there (2026-12-29)', () => {
    const g = createWorldGame();
    setStage(g, 5);
    deed(g, 'left_gilman');
    invent('gilman', back);
    expect(ids(g, 'gilman')).toContain('ask:own_up');
  });
});

describe('what they say of their own accord', () => {
  const remarks: Asks['remarks'] = [
    { id: 'arm', lines: ['You keep that arm still.'], from: 3 },
    { id: 'came_of_it', lines: ['I did sleep.'], told: replyKey('gilman', 'q', 'yes') },
    { id: 'thing', lines: ['Take it.'], told: stoodKey('gilman'), token: true, page: { title: 'How It Is Used', text: ['Sparingly.'] } },
  ];
  const known = (): Game => {
    const g = createWorldGame();
    g.overworld!.met.add('gilman');
    invent('gilman', { questions: [{ id: 'q', asks: ['Well?'], replies: [reply('yes', { stood: true }), reply('no')] }], remarks });
    return g;
  };

  it('is said once, the first that holds, and never the first time one meets them', () => {
    const g = known();
    expect(remarkNow(g, 'gilman')).toBeNull();
    setStage(g, 3);
    g.overworld!.met.delete('gilman');
    expect(remarkNow(g, 'gilman'), 'not known yet').toBeNull();
    g.overworld!.met.add('gilman');
    expect(remarkNow(g, 'gilman')?.id).toBe('arm');
    expect(g.overworld!.told.has(heardKey('gilman', 'arm'))).toBe(true);
    expect(remarkNow(g, 'gilman')).toBeNull();
    expect(remarkNow(g, 'morgan'), 'nor of one who has nothing of the kind').toBeNull();
  });

  it('never speaks of what was done at the same meeting, and is one at a meeting: a rest, a journey or a while makes another', () => {
    const g = known();
    take(g, 'gilman', 'yes');
    expect([sameMeeting(g, 'gilman'), sameMeeting(g, 'morgan'), remarkNow(g, 'gilman')]).toEqual([true, false, null]);
    g.events.emit('Rested', { sign: 'x', name: 'X' });
    expect(remarkNow(g, 'gilman')?.id).toBe('came_of_it');
    expect(remarkNow(g, 'gilman'), 'the other waits').toBeNull();
    g.overworld!.tally.frames += 89 * 60;
    expect(sameMeeting(g, 'gilman')).toBe(true);
    g.overworld!.tally.frames += 60;
    run(g, 1);
    expect(remarkNow(g, 'gilman')?.lines).toEqual(['Take it.']);
    expect([tokenKey('gilman'), handedKey('gilman', 'How It Is Used')].every((k) => g.overworld!.told.has(k))).toBe(true);
  });

  it('is kept: after a load it is not said again, and what waited is said', () => {
    const g = known();
    take(g, 'gilman', 'yes');
    const again = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    expect(remarkNow(again, 'gilman')?.id).toBe('came_of_it');
    expect(remarkNow(createWorldGame({ save: parseSave(JSON.stringify(snapshot(again)))! }), 'gilman')?.id).toBe('thing');
  });
});

describe('what they ask, and what is answered', () => {
  const question = (replies: Reply[], more = {}) => ({ id: 'q', asks: ['Well?'], replies, ...more });

  it('puts the inquiries out of the way until it is answered, and leaving is no answer', () => {
    const g = createWorldGame();
    invent('gilman', { inquiries: [{ id: 'a', say: 'What?', then: ['That.'] }], questions: [question([reply('stay'), reply('go')], { leave: 'Not now.' })] });
    const open = openAsks(g, 'gilman');
    expect(open.question!.asks).toEqual(['Well?']);
    expect(open.rows.map((r) => [r.kind, r.id, r.say, r.held, r.hold])).toEqual([
      ['reply', 'stay', 'I say stay.', true, LEAN.hold],
      ['reply', 'go', 'I say go.', true, LEAN.hold],
      ['leave', 'leave', 'Not now.', false, 0],
    ]);
    answer(g, 'gilman', open.rows[2]!);
    expect(openQuestion(g, 'gilman')).not.toBeNull();
    expect(take(g, 'gilman', 'go')).toEqual({ lines: ['They hear go.'] });
    expect(g.overworld!.told.has(replyKey('gilman', 'q', 'go'))).toBe(true);
    expect(ids(g, 'gilman')).toEqual(['ask:a', 'leave:leave']);
    expect(answer(g, 'gilman', open.rows[0]!), 'it is answered').toEqual({ lines: [] });
    expect(g.overworld!.told.has(replyKey('gilman', 'q', 'stay'))).toBe(false);
  });

  it('asks one matter at a time, the first that stands; one to which nothing can be said does not stand in the way', () => {
    const g = createWorldGame();
    invent('gilman', {
      questions: [
        { id: 'far', asks: ['Far?'], from: 4, replies: [reply('yes'), reply('no')] },
        { id: 'dumb', asks: ['Dumb?'], replies: [reply('yes', { slain: 'black_man' }), reply('no', { slain: 'black_man' })] },
        { id: 'one', asks: ['One?'], replies: [reply('yes'), reply('no'), reply('perhaps', { slain: 'black_man' })] },
        { id: 'two', asks: ['Two?'], replies: [reply('yes'), reply('no')] },
      ],
    });
    expect(openQuestion(g, 'gilman')!.id).toBe('one');
    expect(ids(g, 'gilman')).toEqual(['reply:yes', 'reply:no', 'leave:leave']);
    take(g, 'gilman', 'yes');
    expect(openQuestion(g, 'gilman')!.id).toBe('two');
    take(g, 'gilman', 'no');
    expect(openAsks(g, 'gilman').rows).toEqual([]);
    g.overworld!.slain.add('boss:black_man');
    expect(openQuestion(g, 'gilman')!.id).toBe('dumb');
  });

  it('does what the answer does: a deed, a deed turned, one stood by, a gift, a page, a quest', () => {
    const g = createWorldGame();
    claim(g);
    const page = { title: 'A Note', text: ['Thank you.'] };
    invent('gilman', {
      questions: [
        question([reply('sleep', { deed: 'left_gilman' }), reply('stay', { stood: true })]),
        { id: 'again', asks: ['You came back?'], told: replyKey('gilman', 'q', 'sleep'), replies: [reply('sorry', { turn: 'left_gilman', stood: true, keeps: 'heard:gilman.sorry', gives: { echoes: 50 }, page, starts: 'three_and_two' }), reply('nothing')] },
      ],
    });
    const heard = record(g, 'Answered');
    take(g, 'gilman', 'sleep');
    expect(isDone(g, 'left_gilman')).toBe(true);
    expect(stoodBy(g)).toEqual([]);
    const echoes = g.player.echoes;
    expect(take(g, 'gilman', 'sorry')).toEqual({ lines: ['They hear sorry.'], page });
    expect([isTurned(g, 'left_gilman'), stoodBy(g), g.player.echoes, stageOf(g, 'three_and_two')]).toEqual([true, ['gilman'], echoes + 50, 0]);
    expect(g.overworld!.told.has('heard:gilman.sorry')).toBe(true);
    expect(heard).toEqual([{ who: 'gilman', id: 'q.sleep', kind: 'reply', deed: 'left_gilman' }, { who: 'gilman', id: 'again.sorry', kind: 'reply' }]);
  });

  it('can be asked something back, by a tap, once a meeting: nothing is kept of it, and it goes on waiting', () => {
    const g = createWorldGame();
    const back = reply('back', { asking: true });
    invent('gilman', { questions: [{ id: 'leaf', asks: ['Have you it?'], replies: [reply('here'), reply('not_there'), back] }] });
    const [heard, before] = [record(g, 'Answered'), new Set(g.overworld!.told)];
    expect(ids(g, 'gilman')).toEqual(['reply:here', 'reply:not_there', 'reply:back', 'leave:leave']);
    expect([rowOf(g, 'gilman', 'back').held, rowOf(g, 'gilman', 'back').hold, rowOf(g, 'gilman', 'here').held]).toEqual([false, 0, true]);
    expect(take(g, 'gilman', 'back')).toEqual({ lines: ['They hear back.'] });
    expect(heard, 'and nobody has decided anything').toEqual([{ who: 'gilman', id: 'leaf.back', kind: 'ask' }]);
    expect(g.overworld!.told).toEqual(before);
    expect(sameMeeting(g, 'gilman'), 'nor said a word that matters').toBe(false);
    expect(ids(g, 'gilman'), 'once a meeting').toEqual(['reply:here', 'reply:not_there', 'leave:leave']);
    g.events.emit('Rested', { sign: 'arkham_streets', name: 'Arkham Streets' });
    expect(ids(g, 'gilman'), 'and at the next again').toEqual(['reply:here', 'reply:not_there', 'reply:back', 'leave:leave']);
    take(g, 'gilman', 'here');
    expect(openQuestion(g, 'gilman')).toBeNull();
  });

  it('is no question any more where there is nothing left but to ask back', () => {
    const g = createWorldGame();
    invent('gilman', { questions: [{ id: 'leaf', asks: ['Have you it?'], replies: [reply('here', { told: 'it' }), reply('back', { asking: true })] }] });
    expect(openQuestion(g, 'gilman')).toBeNull();
    g.overworld!.told.add('it');
    expect(ids(g, 'gilman')).toEqual(['reply:here', 'reply:back', 'leave:leave']);
  });

  it('says a line at a time where it was written so: each list its own, kept in the save; what is asked back never the same twice, an answer from the first again, an inquiry its last from then on', () => {
    let g = createWorldGame();
    const [who, no] = [['One.', 'Two.', 'Three.'], ['Quite.', 'Right.']];
    invent('gilman', {
      inquiries: [{ id: 'who', say: 'And you?', then: ['A.', 'B.'], inTurn: true, untold: 'asked' }],
      questions: ['here', 'there'].map((id) => ({ id, asks: [], told: id, untold: `${id}.over`, replies: [reply('yes'), reply('no', { inTurn: true, then: no, keeps: `${id}.over` }), reply('who', { asking: true, inTurn: true, then: who })] })),
    });
    const rest = (): void => g.events.emit('Rested', { sign: 'arkham_streets', name: 'Arkham Streets' });
    const says = (id: string): readonly string[] => take(g, 'gilman', id).lines;
    expect([says('who'), says('who'), says('who')], 'the inquiry').toEqual([['A.'], ['B.'], ['B.']]);
    g.overworld!.told.add('here');
    expect(says('who')).toEqual(['One.']);
    expect(says('no')).toEqual(['Quite.']);
    g.overworld!.told.add('there');
    expect(says('who'), 'the same list, at another of their questions').toEqual(['Two.']);
    expect(ids(g, 'gilman')).not.toContain('reply:who');
    g = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    expect(says('who'), 'after a load').toEqual(['Three.']);
    rest();
    expect(ids(g, 'gilman'), 'and that was the last of them').toEqual(['reply:yes', 'reply:no', 'leave:leave']);
    expect(says('no')).toEqual(['Right.']);
    for (const id of ['here', 'there']) for (const key of [`${id}.over`, replyKey('gilman', id, 'no')]) g.overworld!.told.delete(key);
    expect(says('no'), 'an answer goes round').toEqual(['Quite.']);
  });

  it('leaves the favour open that waits for the thing itself, whatever is asked back about it', () => {
    for (const [who, quest, back, here] of [['elwood', 'black_book', 'tell_him', 'here'], ['robber', 'jade_hound', 'what_is_it', 'here'], ['merluzzo', 'last_candle', 'who_was_he', 'here']] as const) {
      const g = createWorldGame();
      setStage(g, 2);
      g.overworld!.quests.set(quest, 2);
      expect(take(g, who, back).lines, who).toHaveLength(1);
      expect(stageOf(g, quest), `${who}: it still waits`).toBe(2);
      g.events.emit('Rested', { sign: 'arkham_streets', name: 'Arkham Streets' });
      expect(ids(g, who), who).toEqual(expect.arrayContaining([`reply:${here}`, `reply:${back}`]));
      take(g, who, here);
      expect(stageOf(g, quest), `${who}: and has it`).toBe(3);
    }
  });

  it('offers an answer only where what it costs is there, and takes that', () => {
    const g = createWorldGame();
    invent('gilman', { questions: [question([reply('pay', { costs: { echoes: 100, laudanum: 1, doses: 2, mind: 10 } }), reply('keep')])] });
    const p = g.player;
    Object.assign(p, { echoes: 99, laudanum: 1, reagent: 2 });
    expect(ids(g, 'gilman')).toEqual(['reply:keep', 'leave:leave']);
    p.echoes = 130;
    p.laudanum = 0;
    expect(ids(g, 'gilman')).toEqual(['reply:keep', 'leave:leave']);
    p.laudanum = 1;
    p.reagent = 1;
    expect(ids(g, 'gilman')).toEqual(['reply:keep', 'leave:leave']);
    p.reagent = 2;
    const row = rowOf(g, 'gilman', 'pay');
    p.echoes = 0;
    expect(answer(g, 'gilman', row), 'the list is older than the purse').toEqual({ lines: [] });
    expect([p.laudanum, p.reagent, g.overworld!.told.has(replyKey('gilman', 'q', 'pay'))]).toEqual([1, 2, false]);
    p.echoes = 130;
    g.mind.sanity = 60;
    const spent = record(g, 'Echoes');
    take(g, 'gilman', 'pay');
    expect([p.echoes, p.laudanum, p.reagent, g.mind.sanity]).toEqual([30, 0, 0, 50]);
    expect(spent).toEqual([{ change: 'spent', amount: 100, total: 30 }]);
  });

  it('never takes the last of a mind', () => {
    const g = createWorldGame();
    invent('gilman', { questions: [question([reply('pay', { costs: { mind: 30 } }), reply('keep')])] });
    g.mind.sanity = 12;
    take(g, 'gilman', 'pay');
    expect(g.mind.sanity).toBe(1);
  });

  it('is all kept in the save', () => {
    const g = createWorldGame();
    invent('gilman', { inquiries: [{ id: 'a', say: 'What?', then: ['That.'] }], questions: [question([reply('stay'), reply('go')])] });
    take(g, 'gilman', 'go');
    take(g, 'gilman', 'a');
    const again = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    expect(openAsks(again, 'gilman')).toEqual(openAsks(g, 'gilman'));
    expect(openAsks(again, 'gilman').rows[0]).toMatchObject({ id: 'a', asked: true });
  });
});

describe('what pulls (docs/OUTSIDENESS.md 6.3)', () => {
  const his = { questions: [{ id: 'q', asks: ['Well?'], replies: [reply('true'), reply('his', { deed: 'left_gilman' }), reply('else')] }] };
  const at = (stage: 0 | 1 | 2 | 3 | 4 | 5, asks: Partial<Asks> = his) => {
    const g = createWorldGame();
    setStage(g, stage);
    g.overworld!.told.delete('deed:left_gilman');
    invent('gilman', asks);
    const open = openAsks(g, 'gilman');
    return { leans: open.leans, holds: open.rows.map((r) => r.hold) };
  };

  it('every answer is held alike until the name; from then on his comes easily, and at the last the others hardly', () => {
    const same = [LEAN.hold, LEAN.hold, LEAN.hold, 0];
    expect([0, 1, 2, 3].map((n) => at(n as 0).holds)).toEqual([same, same, same, same]);
    expect(at(4).holds).toEqual([1.2, 0.4, 1.2, 0]);
    expect(at(5).holds).toEqual([3, 0.4, 3, 0]);
  });

  it('the light leans to his from the shadow on, after a while; from the Mark on it starts there', () => {
    expect([0, 1].map((n) => at(n as 0).leans)).toEqual([null, null]);
    expect(at(2).leans).toEqual({ id: 'his', after: 3 });
    expect([3, 4, 5].map((n) => at(n as 3).leans)).toEqual([0, 1, 2].map(() => ({ id: 'his', after: 0 })));
  });

  it('where none of them is his, nothing pulls', () => {
    const fair = { questions: [{ id: 'q', asks: ['Well?'], replies: [reply('yes'), reply('no')] }] };
    expect(at(5, fair)).toEqual({ leans: null, holds: [LEAN.hold, LEAN.hold, 0] });
  });
});

describe('an answer to the word a quest waits for', () => {
  const thing: Partial<Asks> = {
    questions: [{
      id: 'leaf', asks: ['Have you got it?'], when: [{ quest: 'black_book', at: BACK }],
      replies: [reply('here', { closes: 'black_book', stood: true }), reply('gone', { passes: 'black_book', deed: 'kept_leaf' })],
    }],
  };
  /** One comes back to him with it. */
  const come = (): Game => {
    const g = createWorldGame();
    g.overworld!.met.add('elwood');
    g.overworld!.quests.set('black_book', BACK);
    invent('elwood', thing);
    talk(g, 'elwood');
    return g;
  };

  it('leaves the stage open while it is not given, and closes it with its gift, or without', () => {
    for (const [id, paid] of [['here', true], ['gone', false]] as const) {
      const g = come();
      expect(stageOf(g, 'black_book'), 'the word alone does not settle it').toBe(BACK);
      const echoes = g.player.echoes;
      take(g, 'elwood', id);
      expect(stageOf(g, 'black_book'), id).toBeGreaterThan(BACK);
      const gift = QUESTS.black_book!.stages[BACK]!.gift;
      const last = BACK === QUESTS.black_book!.stages.length - 1 ? (QUESTS.black_book!.reward.echoes ?? 0) : 0;
      expect(g.player.echoes - echoes, id).toBe((paid ? (gift?.echoes ?? 0) : 0) + last);
      talk(g, 'elwood');
      expect(isDone(g, 'kept_leaf')).toBe(!paid);
    }
  });
});

describe('what the journal says after a lie', () => {
  it('is what is so: of the great candle, that it is in the bag, and once it has been given after all, that it burns', () => {
    const g = createWorldGame();
    const ow = g.overworld!;
    setStage(g, 2);
    ow.quests.set('last_candle', 2);
    ow.tracked = 'last_candle';
    take(g, 'merluzzo', 'not_there');
    expect(stageOf(g, 'last_candle')).toBe(3);
    expect(trackedLead(g)?.text).toMatch(/It is in my bag/);
    ow.told.add(turnedKey('candle_kept'));
    expect(trackedLead(g)?.text).toMatch(/is in his window/);
  });
});

describe('in a talk (systems/npcs.ts)', () => {
  it('what they say of their own accord goes before what is on their mind, and what they say instead takes its place', () => {
    const g = createWorldGame();
    invent('gilman', { remarks: [{ id: 'noticed', lines: ['You look tired.'], page: { title: 'A Slip of Paper', text: ['Sleep.'] } }], instead: [{ told: 'something', lines: ['It is all different now.'] }] });
    const talks = record(g, 'Talked');
    talk(g, 'gilman');
    talk(g, 'gilman');
    for (const t of talks) expect(t.lines, 'not at the first meeting, however often one asks').not.toContain('You look tired.');
    g.events.emit('Rested', { sign: 'arkham_streets', name: '' });
    talk(g, 'gilman');
    expect(talks[2]!.lines[0]).toBe('You look tired.');
    expect(talks[2]!.page?.title).toBe('A Slip of Paper');
    expect(talks[2]!.lines.length).toBeGreaterThan(1);
    g.overworld!.told.add('something');
    talk(g, 'gilman');
    expect(talks[3]!.lines).toEqual(['It is all different now.']);
  });
});

describe('a step that is asked for', () => {
  const oath: Partial<Asks> = {
    questions: [
      { id: 'oath', asks: ['I believe I kept your page.'], replies: [reply('sign', { step: 1 }), reply('not_yet')] },
      { id: 'throne', asks: ['Will you go with me?'], replies: [reply('yes', { step: 3 }), reply('no')] },
      { id: 'small_talk', asks: ['And how do you sleep?'], replies: [reply('well'), reply('badly')] },
    ],
  };
  const full = (g: Game): void => {
    claim(g);
    for (const id of ['at_rest', 'cold_doctor']) deed(g, id);
    g.overworld!.slain.add('boss:black_man');
  };

  it('stands open only while it is due, and a yes takes it', () => {
    const g = createWorldGame();
    invent('peaslee', oath);
    expect(openQuestion(g, 'peaslee')!.id).toBe('small_talk');
    full(g);
    expect(stepDue(g)).toBe(1);
    expect(openQuestion(g, 'peaslee')!.id).toBe('oath');
    const signed = record(g, 'Signed');
    take(g, 'peaslee', 'sign');
    expect(signed).toEqual([{ n: 1, stage: 3, before: 2 }]);
    expect(g.overworld!.told.has(stepTaken(1))).toBe(true);
    expect(openQuestion(g, 'peaslee')!.id).toBe('small_talk');
  });

  it('is left at a no until he has it asked again; and one that was undone can be asked for once more', () => {
    const g = createWorldGame();
    invent('peaslee', oath);
    full(g);
    take(g, 'peaslee', 'not_yet');
    expect(outsideStage(g)).toBe(2);
    expect(openQuestion(g, 'peaslee')!.id).toBe('small_talk');
    g.events.emit('Travelled', { via: 'sign', to: 'hub_quad', name: '' }); // (another night: no step is asked for twice at one meeting)
    askAgain(g, 'peaslee');
    expect(openQuestion(g, 'peaslee')!.id).toBe('oath');
    take(g, 'peaslee', 'sign');
    undoStep(g);
    expect(stepDue(g)).toBe(1);
    expect(openQuestion(g, 'peaslee')!.id, 'never twice at one meeting (2027-01-02)').toBe('small_talk');
    g.events.emit('Travelled', { via: 'sign', to: 'hub_quad', name: '' }); // (it is undone somewhere else: he comes back)
    expect(openQuestion(g, 'peaslee')!.id, 'the yes that was taken back does not close it').toBe('oath');
  });

  it('is asked fairly at the last: a yes held for a second and a half, and nothing leans', () => {
    const g = createWorldGame();
    invent('peaslee', oath);
    setStage(g, 4);
    for (const id of ['stone_yog_sothoth', 'stone_ancient_ones', 'cold_doctor']) deed(g, id);
    for (const id of ['black_man', 'dr_munoz', 'joseph_curwen', 'yig']) g.overworld!.slain.add(`boss:${id}`);
    expect(stepDue(g)).toBe(3);
    const open = openAsks(g, 'peaslee');
    expect(open.question!.id).toBe('throne');
    expect([open.leans, open.rows.map((r) => r.hold)]).toEqual([null, [LEAN.throne, LEAN.hold, 0]]);
  });

  it('is not asked once an ending has been told', () => {
    const g = createWorldGame();
    invent('peaslee', oath);
    full(g);
    endGame(g, 'silver_key');
    expect(openQuestion(g, 'peaslee')!.id).toBe('small_talk');
  });
});

describe('Ed, whom the night operator sends one to', () => {
  const sent = (): Game => {
    const g = createWorldGame();
    g.overworld!.quests.set('light_on_the_board', QUESTS.light_on_the_board!.stages.length);
    return g;
  };

  it('is asked after at the exchange, once her own favour is done; asking begins it and marks the place', () => {
    const g = createWorldGame();
    expect(openAsks(g, 'operator').rows.some((r) => r.id === 'high_street')).toBe(false);
    const h = sent();
    expect(take(h, 'operator', 'high_street').lines.length).toBeGreaterThan(1);
    expect(stageOf(h, 'three_and_two')).toBe(0);
    expect(h.overworld!.told.has(markedKey('arkham_doorstep'))).toBe(true);
    expect(openAsks(h, 'operator').rows.map((r) => r.id)).toContain('high_street_go');
  });

  it('keeps its place on her list whatever else she can be asked, before it is begun and while it is under way; over, it gives it up', () => {
    const g = sent();
    invent('operator', { inquiries: ['a', 'b', 'c', 'd'].map((id) => ({ id, say: `What of ${id}?`, then: [`This of ${id}.`], first: true })) });
    expect(ids(g, 'operator')).toEqual(['ask:high_street', 'ask:a', 'ask:b', 'leave:leave']);
    take(g, 'operator', 'high_street');
    expect(ids(g, 'operator')).toEqual(['ask:a', 'ask:b', 'ask:high_street_go', 'leave:leave']);
    take(g, 'operator', 'high_street_go');
    expect(openAsks(g, 'operator').rows.map((r) => [r.id, r.asked]), 'the way there can be had twice').toEqual([['a', false], ['b', false], ['high_street_go', true], ['leave', false]]);
    g.overworld!.quests.set('three_and_two', QUESTS.three_and_two!.stages.length);
    expect(ids(g, 'operator')).toEqual(['ask:a', 'ask:b', 'ask:c', 'leave:leave']);
  });

  it('gives a letter, which can be given out of the hand to the one it is about: a held line, kept, and the quest is done', () => {
    const g = sent();
    talk(g, 'ed');
    expect(stageOf(g, 'three_and_two')).toBe(1);
    const row = rowOf(g, 'derby', 'last_letter.derby');
    expect(row).toMatchObject({ kind: 'lay', held: true, hold: LEAN.hold, asked: false });
    const down = record(g, 'Laid');
    const said = answer(g, 'derby', row);
    expect(said.lines.length).toBeGreaterThan(2);
    expect(down).toMatchObject([{ thing: 'last_letter', spot: 'derby' }]);
    expect(g.overworld!.told.has(laidKey('last_letter', 'derby'))).toBe(true);
    expect(questDone(g, 'three_and_two')).toBe(true);
    expect(answer(g, 'derby', row), 'it is given').toEqual({ lines: [] });
    expect(openAsks(g, 'derby').rows.some((r) => r.kind === 'lay')).toBe(false);
  });

  it('is given in other words to one for whom it is over', () => {
    const g = sent();
    talk(g, 'ed');
    g.overworld!.slain.add('boss:ephraim_waite');
    expect(openAsks(g, 'derby').rows.filter((r) => r.kind === 'lay').map((r) => r.id)).toEqual(['last_letter.derby_after']);
  });
});

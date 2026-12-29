/**
 * The course of a talk that has a list (ui/dialogue.ts; docs/OUTSIDENESS.md 5.1): their lines, what they ask, what can be said, what they say to
 * it, a page handed over, and the list again; the lines nobody speaks; and that nobody ever answers by accident. Played on Ed, who is whole
 * (data/placePeople/ed.ts), and on people made up for it.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ASKS } from '../src/data/asks';
import type { Asks, Reply } from '../src/data/asks/types';
import { replyKey } from '../src/data/outsideKeys';
import { seen, sheet } from '../src/data/speech';
import type { Game } from '../src/systems/components';
import { createWorldGame } from '../src/systems/game';
import { talk } from '../src/systems/npcs';
import { setStage as setPath } from '../src/systems/outsideLever';
import { stageOf } from '../src/systems/quests';
import { RUN } from '../src/systems/runSetting';
import { createDialogue, notePaper, type Dialogue, type TalkHands } from '../src/ui/dialogue';
import { clearStage, down, type Fake, padWith, run, send, setStage, stage, tap, up, type FakeScreen } from './talkStage';
import { record } from './worldHelpers';

vi.mock('../src/ui/menuKit', async () => (await import('./talkStage')).kit);

const table = ASKS as Record<string, Asks>;
const before = { ...table };
const invent = (who: string, asks: Partial<Asks>): void => void (table[who] = { inquiries: [], questions: [], ...asks });
const reply = (id: string, more: Partial<Reply> = {}): Reply => ({ id, say: `I say ${id}.`, then: [`They hear ${id}.`], ...more });

beforeEach(() => {
  notePaper.screen = null;
  setStage();
});
afterEach(() => {
  RUN.latch = false;
  for (const who of Object.keys(table)) if (!(who in before)) delete table[who];
  Object.assign(table, before);
  clearStage();
});

interface Talk {
  g: Game;
  d: Dialogue;
  said: { speaker: string; text: string }[];
}
function begin(hands: TalkHands = {}): Talk {
  const g = createWorldGame();
  const d = createDialogue(g, hands);
  return { g, d, said: record(g, 'Said') };
}
/** Somebody speaks who has nothing but what the test gives them. */
const speak = (g: Game, more: object = {}): void => g.events.emit('Talked', { npc: 'someone', name: 'Somebody', title: 'Of nowhere', lines: ['Good evening.'], ...more });
const screen = (): FakeScreen => stage.screens[0];
const line = (): Fake => screen().panel.all('talk-line')[0];
const spoken = (): string => line()?.children.map((c) => c.textContent).join(' ') ?? '';
const rows = (): string[] => screen().panel.all('say').map((l) => l.all('mine')[0].textContent);
const lit = (): string => rows()[screen().panel.all('say').findIndex((l) => l.classList.contains('on'))];
const move = (words: string): void => {
  for (let k = 0; lit() !== words && k < 8; k++) (down('ArrowUp'), up('ArrowUp'));
  expect(lit()).toBe(words);
};
/** Goes on with E until a list stands. */
const toList = (): void => {
  for (let k = 0; !rows().length && k < 20; k++) (tap('KeyE', 40), run(40));
  expect(rows().length).toBeGreaterThan(0);
  run(450);
};
const hold = (code = 'KeyE', ms = 620): void => {
  down(code);
  run(ms);
  up(code);
};

describe('a talk', () => {
  it('with nobody who has anything to ask or answer ends as it always has', () => {
    const { g, d } = begin();
    speak(g, { lines: ['One.', 'Two.'] });
    run(5000);
    expect([spoken(), rows()]).toEqual(['One.', []]);
    tap('KeyE');
    expect([spoken(), rows()]).toEqual(['Two.', []]);
    tap('KeyE');
    expect(d.open).toBe(false);
  });

  it('calls one whose name nobody has told what one sees of them, until they say it (2026-12-28: the plate had their name before they had)', () => {
    const plate = (): string => screen().panel.all('talk-name')[0].textContent;
    const { g, d } = begin();
    d.meets({ kind: 'npc', id: 'ed', name: 'a figure on the step', unnamed: true });
    talk(g, 'ed');
    const names: string[] = [];
    for (let k = 0; !rows().length && k < 20; k++) {
      const [who, what] = [plate(), spoken() || (screen().panel.all('written')[0]?.children.map((c) => c.textContent).join(' ') ?? '')];
      names.push(who);
      if (/\bEd\b/.test(what)) expect(who).toBe('Ed');
      (tap('KeyE', 40), run(40));
    }
    expect(names[0]).toBe('A figure on the step');
    expect(names.slice(names.indexOf('Ed')).every((n) => n === 'Ed')).toBe(true);
    screen().page!.back!();
    d.meets({ kind: 'npc', id: 'ed', name: 'Ed' });
    talk(g, 'ed');
    expect(plate()).toBe('Ed');
  });

  it('is followed by what can be said, below their last line: at once on E, and by itself a breath after the last word', () => {
    invent('someone', { inquiries: [{ id: 'a', say: 'What is that?', then: ['Nothing.'] }] });
    const { g, d } = begin();
    speak(g);
    run(1200);
    expect(rows()).toEqual([]);
    run(1800);
    expect(rows()).toEqual(['What is that?', 'Good night.']);
    expect(spoken()).toBe('Good evening.');
    expect(lit()).toBe('Good night.');
    screen().page!.back!();
    expect(d.open).toBe(false);
    speak(g);
    run(60);
    tap('KeyE');
    expect(rows()).toHaveLength(2);
  });

  it('goes on after a question asked: its lines, and the list again, the question dimmed', () => {
    invent('someone', { inquiries: [{ id: 'a', say: 'What is that?', then: ['Nothing.', 'Nothing at all.'] }, { id: 'b', say: 'And that?', then: ['A lamp.'] }] });
    const { g, d, said } = begin();
    speak(g);
    toList();
    move('What is that?');
    tap('KeyE');
    expect([spoken(), rows()]).toEqual(['Nothing.', []]);
    tap('KeyE');
    expect(spoken()).toBe('Nothing at all.');
    toList();
    expect(rows()).toEqual(['And that?', 'What is that?', 'Good night.']);
    expect(screen().panel.all('spent')).toHaveLength(1);
    expect(lit()).toBe('Good night.');
    tap('KeyE');
    expect(d.open).toBe(false);
    expect(said.map((s) => s.text)).toEqual(['Good evening.', 'Nothing.', 'Nothing at all.']);
  });

  it('that asks something says it after its other lines, once, and an answer is held', () => {
    invent('someone', { questions: [{ id: 'q', asks: ['[softly] Did you SEE him?'], replies: [reply('yes'), reply('no')] }] });
    const { g, d, said } = begin();
    speak(g);
    expect(screen().panel.words).toContain('1 / 2');
    tap('KeyE');
    expect(spoken()).toBe('Did you see him?');
    toList();
    expect(rows()).toEqual(['I say yes.', 'I say no.', 'I would rather not say.']);
    move('I say no.');
    tap('KeyE');
    run(100);
    expect(g.overworld!.told.has(replyKey('someone', 'q', 'no'))).toBe(false);
    hold();
    expect(g.overworld!.told.has(replyKey('someone', 'q', 'no'))).toBe(true);
    expect(spoken()).toBe('They hear no.');
    run(8000);
    tap('KeyE');
    expect(d.open).toBe(false); // nothing more stands: it ends
    expect(said.map((s) => s.text)).toEqual(['Good evening.', 'Did you see him?', 'They hear no.']);
  });

  it('left unanswered leaves the question open, and it is asked again another time', () => {
    invent('someone', { questions: [{ id: 'q', asks: ['Well?'], replies: [reply('yes'), reply('no')] }] });
    const { g, d } = begin();
    for (let k = 0; k < 2; k++) {
      speak(g);
      toList();
      tap('KeyE');
      expect(d.open).toBe(false);
    }
    expect([...g.overworld!.told].filter((x) => x.includes('someone'))).toEqual([]);
  });

  it('the first answer of a journey that is remembered is written down, with the sound of a pen, and no other', () => {
    invent('someone', { inquiries: [{ id: 'a', say: 'What?', then: ['That.'] }], questions: [{ id: 'q', asks: ['Well?'], replies: [reply('yes')] }, { id: 'r', asks: ['And?'], replies: [reply('yes')] }] });
    const pen = vi.fn();
    const { g } = begin({ pen });
    speak(g);
    toList();
    move('I say yes.');
    hold();
    expect(pen).toHaveBeenCalledTimes(1);
    expect(screen().panel.all('talk-note').map((x) => x.textContent)).toEqual(['It is written down.']);
    tap('KeyE');
    expect(spoken()).toBe('And?');
    toList();
    move('I say yes.');
    hold();
    expect(pen).toHaveBeenCalledTimes(1);
    expect(screen().panel.all('talk-note')).toEqual([]);
  });
});

describe('nobody answers by accident', () => {
  it('forty presses of E, one upon the other, end every talk and choose nothing', () => {
    invent('someone', { inquiries: [{ id: 'a', say: 'What?', then: ['That.'] }], questions: [{ id: 'q', asks: ['Well?', 'Well now?'], replies: [reply('yes'), reply('no')] }] });
    for (const [on, off] of [[30, 30], [60, 90], [120, 40], [15, 200]]) {
      const { g, d } = begin();
      const answered = record(g, 'Answered');
      speak(g, { lines: ['One.', 'Two.', 'Three.'] });
      let presses = 0;
      while (d.open && presses < 40) {
        tap('KeyE', on);
        run(off);
        presses++;
      }
      expect([d.open, answered], `${on} ms down, ${off} ms up`).toEqual([false, []]);
      stage.screens = [];
      stage.up = [];
    }
  });

  it('nor does a key kept down from the first line on', () => {
    invent('someone', { questions: [{ id: 'q', asks: ['Well?'], replies: [reply('yes'), reply('no')] }] });
    const { g, d } = begin();
    speak(g, { lines: ['One.'] });
    down('KeyE');
    for (let k = 0; k < 200; k++) (run(32), down('KeyE', true));
    expect([d.open, rows()]).toEqual([true, ['I say yes.', 'I say no.', 'I would rather not say.']]);
    up('KeyE');
    run(50);
    expect(d.open).toBe(true);
  });

  it('a blow, Esc or B in the middle of a hold ends the talk, and what was half said is not said', () => {
    invent('someone', { questions: [{ id: 'q', asks: ['Well?'], replies: [reply('yes'), reply('no')] }] });
    for (const end of ['blow', 'back']) {
      const { g, d } = begin();
      speak(g);
      toList();
      move('I say no.');
      down('KeyE');
      run(400);
      if (end === 'blow') g.events.emit('Hit', { attacker: 999, target: g.player.id, damage: 1, outcome: 'hit' });
      else screen().page!.back!();
      expect(d.open).toBe(false);
      run(1000);
      up('KeyE');
      expect(g.overworld!.told.has(replyKey('someone', 'q', 'no')), end).toBe(false);
      stage.screens = [];
      stage.up = [];
    }
  });

  it('the light goes to his answer by itself once one is far enough along, a hand on it stops it, and it takes nothing', () => {
    invent('someone', { questions: [{ id: 'q', asks: ['Well?'], replies: [reply('his', { deed: 'her_mail' }), reply('no')] }] });
    const { g } = begin();
    const answered = record(g, 'Answered');
    setPath(g, 2);
    speak(g);
    toList();
    expect(lit()).toBe('I would rather not say.');
    run(6000);
    expect(lit()).toBe('I say his.');
    down('ArrowDown');
    up('ArrowDown');
    expect(lit()).toBe('I say no.');
    run(1000);
    expect(lit()).toBe('I say no.');
    run(30_000);
    expect([lit(), answered]).toEqual(['I say his.', []]);
  });
});

describe('at a trader', () => {
  const wares = { npc: 'someone', shop: 'morgan' };
  it('without a list, the wares follow the last line; with one, the light rests on asking for them', () => {
    const { g, d } = begin();
    const trades = record(g, 'Trade');
    speak(g, wares);
    tap('KeyE');
    expect([d.open, trades.length]).toEqual([false, 1]);
  });
  it('where they have asked something, whoever would rather not say goes on to the wares', () => {
    invent('someone', { questions: [{ id: 'q', asks: ['Well?'], replies: [reply('yes')] }] });
    const { g, d } = begin();
    const trades = record(g, 'Trade');
    speak(g, wares);
    toList();
    tap('KeyE');
    expect([d.open, trades.length]).toEqual([false, 1]);
  });
  it('E, E, E ends at the wares, and Good night does not', () => {
    invent('morgan', { inquiries: [{ id: 'a', say: 'What is that?', then: ['A lamp.'] }] });
    const { g, d } = begin();
    const trades = record(g, 'Trade');
    talk(g, 'morgan');
    toList();
    expect([rows().at(-2), lit()]).toEqual(['What have you for sale?', 'What have you for sale?']);
    tap('KeyE');
    expect([d.open, trades.length]).toEqual([false, 1]);
    talk(g, 'morgan');
    toList();
    down('ArrowDown');
    up('ArrowDown');
    tap('KeyE');
    expect([d.open, trades.length]).toEqual([false, 1]);
  });
});

describe('lines nobody speaks', () => {
  it('what is seen, and a sheet held up, ask for no voice; a voice still speaking is cut off by them', () => {
    const { g, said } = begin();
    const silenced = record(g, 'Silenced');
    speak(g, { lines: ['Look.', seen('It holds something out.'), sheet('He came DOWN. I heard him.')] });
    tap('KeyE');
    expect(silenced).toHaveLength(1);
    expect([spoken(), line().className]).toEqual(['It holds something out.', 'talk-line seen']);
    expect(screen().panel.all('mute')).toHaveLength(2); // whoever is there does not say it: their name stands back
    run(200);
    tap('KeyE');
    const leaf = screen().panel.all('talk-sheet')[0];
    expect(leaf.words).toBe('He came down. I heard him.');
    expect(leaf.children[0].children.filter((w) => w.tag === 'u').map((w) => w.textContent)).toEqual(['down.']); // underlined, and not in capitals
    expect(said.map((s) => s.text)).toEqual(['Look.']);
    expect(silenced).toHaveLength(1);
  });
});

describe('Ed', () => {
  it('holds up his sheets, hands over his letter in his own hand, and can be asked what he can be asked', () => {
    const { g, d, said } = begin();
    g.overworld!.quests.set('light_on_the_board', 99);
    talk(g, 'ed');
    expect(said).toEqual([]);
    for (let k = 0; screen().open && !notePaper.screen?.open && k < 20; k++) (run(300), tap('KeyE'));
    const paper = notePaper.screen as unknown as FakeScreen;
    expect(paper.panel.words).toContain('A Letter to Dan');
    expect(paper.panel.all('by-hand')[0].css).toContain('La Belle Aurore');
    expect(d.reading).toBe(true);
    expect(stageOf(g, 'three_and_two')).toBe(1);
    tap('KeyE');
    expect(d.reading).toBe(false);
    expect(rows()).toHaveLength(4);
    run(450);
    expect(lit()).toBe('Good night.');
    expect(said).toEqual([]);
    tap('KeyE');
    expect(d.open).toBe(false);
  });
});

describe('a letter longer than its page', () => {
  it('is read on by the key that puts it away, to its end, and only then put away', () => {
    const { g, d } = begin();
    g.overworld!.quests.set('light_on_the_board', 99);
    talk(g, 'ed');
    for (let k = 0; screen().open && !notePaper.screen?.open && k < 20; k++) (run(300), tap('KeyE'));
    const paper = notePaper.screen as unknown as FakeScreen;
    const leaf = Object.assign(paper.panel.all('by-hand')[0], { scrollTop: 0, clientHeight: 400, scrollHeight: 1000, scrollBy: ({ top }: { top: number }) => void (leaf.scrollTop = Math.min(600, leaf.scrollTop + top)) }) as Fake & { scrollTop: number };
    tap('KeyE');
    expect([d.reading, leaf.scrollTop]).toEqual([true, 320]);
    tap('KeyE');
    expect([d.reading, leaf.scrollTop]).toEqual([true, 600]);
    tap('KeyE');
    expect(d.reading).toBe(false);
  });
});

describe('with a pad', () => {
  it('A goes on, and the A that opened the list takes nothing from it', () => {
    invent('someone', { questions: [{ id: 'q', asks: [], replies: [reply('yes'), reply('no')] }] });
    const { g, d } = begin();
    speak(g);
    run(100);
    stage.pad = padWith('a');
    screen().acts[0](); // (the menus press the button the light is on)
    run(2000);
    expect([d.open, rows().length]).toEqual([true, 3]);
    stage.pad = padWith();
    run(50);
    stage.pad = padWith('a');
    run(50);
    expect(d.open).toBe(false);
  });
});

describe('the mouse caught by the game', () => {
  it('goes on with a click and leaves with a click, and the game hears none of them', () => {
    stage.caught = true;
    const { g, d } = begin();
    speak(g, { lines: ['One.', 'Two.'] });
    for (let k = 0; k < 2; k++) {
      expect(send('mousedown', { button: 0 }).stopped).toBe(true);
      run(50);
      expect(send('mouseup', { button: 0 }).stopped).toBe(true);
    }
    expect(d.open).toBe(false);
    expect(send('mousedown', { button: 0 }).stopped).toBe(false);
  });
});

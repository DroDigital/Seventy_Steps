/**
 * The list of what can be said, as it is drawn and as hands take it (ui/replies.ts): the keys, the mouse while the game has it and while it has
 * not, the wheel, the pad, the companion's stick, and all that must count for nothing. The machine alone is in holdToTake.test.ts.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setPadSwap } from '../src/core/padMap';
import { CSS } from '../src/ui/menuCss';
import { createReplies, type Replies, type RepliesHost, type ReplyRow } from '../src/ui/replies';
import { clearStage, Fake, padWith, send, setStage, stage } from './talkStage';

vi.mock('../src/ui/menuKit', async () => (await import('./talkStage')).kit);

beforeEach(setStage);
afterEach(clearStage);

const TAP: ReplyRow = { say: 'What of the horror?', asked: false, hold: 0 };
const ASKED: ReplyRow = { say: 'And the door?', asked: true, hold: 0 };
const YES: ReplyRow = { say: 'Yes.', asked: false, hold: 0.5 };
const NO: ReplyRow = { say: 'No.', asked: false, hold: 3, trembles: true };
const LEAVE: ReplyRow = { say: 'Good night.', asked: false, hold: 0 };

interface Set {
  list: Replies;
  taken: number[];
  panel: Fake;
  shaken: (number | null)[];
}
function open(rows: readonly ReplyRow[], host: Partial<RepliesHost> = {}, lean: Parameters<Replies['open']>[1]['lean'] = null): Set {
  const [taken, shaken] = [[] as number[], [] as (number | null)[]];
  const list = createReplies({ take: (k) => void taken.push(k), latch: () => false, words: () => ({ hold: 'hold', again: 'once more' }), tremble: (s) => void shaken.push(s), ...host });
  const panel = new Fake('div');
  list.attend(true);
  list.open(rows, { rest: rows.length - 1, lean });
  list.draw(panel as unknown as HTMLElement);
  return { list, taken, panel, shaken };
}
const lines = (s: Set): Fake[] => s.panel.all('say');
const lit = (s: Set): number => lines(s).findIndex((l) => l.classList.contains('on'));
const ink = (s: Set, k: number): number => Number(lines(s)[k].style.getPropertyValue('--ink') || 0);
const run = (s: Set, ms: number): void => {
  for (let left = ms; left > 0; left -= 16) {
    vi.advanceTimersByTime(Math.min(16, left));
    s.list.frame(performance.now(), stage.pad);
  }
};
const key = (s: Set, code: string, more: object = {}): boolean => s.list.keys({ code, repeat: false, shiftKey: false, preventDefault() {}, ...more } as KeyboardEvent);

describe('the lines as they are drawn', () => {
  it('stand in their order, his words and no quotation, those asked before dimmed, the light on the last', () => {
    const s = open([TAP, ASKED, LEAVE]);
    expect(lines(s).map((l) => l.all('mine')[0].textContent)).toEqual([TAP.say, ASKED.say, LEAVE.say]);
    expect(lines(s).map((l) => l.classList.contains('spent'))).toEqual([false, true, false]);
    expect(lit(s)).toBe(2);
    expect(stage.focused).toBe(lines(s)[2]);
  });
  it("wears no look another page's rules dress: a line asked before stood broken under the rule for what a page asks (2026-12-28)", () => {
    const s = open([TAP, ASKED, YES, NO, LEAVE]);
    lines(s)[1].classList.add('told');
    const drawn = (f: Fake): string[] => [...f.className.split(' ').filter(Boolean), ...f.children.filter((c) => c.tag !== 'kbd').flatMap(drawn)]; // (a key is drawn as every key is)
    const looks = new Set(drawn(s.panel));
    expect([...looks]).toEqual(expect.arrayContaining(['say', 'spent', 'by', 'mine', 'tapped', 'told']));
    const selectors = [...CSS.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1]!.split(','));
    const others = selectors.filter((sel) => !/\.(?:say|sayings|talk-[\w-]+)(?![\w-])/.test(sel));
    const dressed = others.filter((sel) => {
      const worn = [...sel.replace(/:(?:not|has)\([^)]*\)/g, '').matchAll(/\.([\w-]+)/g)].map((m) => m[1]!);
      return worn.length > 0 && worn.every((c) => looks.has(c));
    });
    expect(dressed).toEqual([]);
  });
  it('nothing about an answer says which is which: two that are held are drawn alike, whatever they are', () => {
    const s = open([YES, NO, LEAVE]);
    const [yes, no, leave] = lines(s);
    expect(yes.className).toBe(no.className);
    expect(yes.css.replace(/--k:\d/, '')).toBe(no.css.replace(/--k:\d/, ''));
    expect(yes.className).toBe(leave.className.replace(' on', ''));
  });
  it('drawn again, the light stays where it was, and what is held is held on', () => {
    const s = open([YES, LEAVE]);
    run(s, 420);
    key(s, 'ArrowUp');
    key(s, 'KeyE');
    run(s, 200);
    s.panel = new Fake('div');
    s.list.draw(s.panel as unknown as HTMLElement);
    expect(lit(s)).toBe(0);
    expect(ink(s, 0)).toBeGreaterThan(0.2);
    run(s, 400);
    expect(s.taken).toEqual([0]);
  });
});

describe('keys', () => {
  it('a tap takes a question; an answer is taken when its ink has run, and not by a tap, which says so', () => {
    const s = open([YES, TAP, LEAVE]);
    run(s, 420);
    key(s, 'KeyW');
    expect(lit(s)).toBe(1);
    key(s, 'KeyW');
    key(s, 'KeyE');
    run(s, 90);
    send('keyup', { code: 'KeyE' });
    run(s, 40);
    expect(s.taken).toEqual([]);
    expect(lines(s)[0].classList.contains('told')).toBe(true);
    run(s, 2000);
    expect(lines(s)[0].classList.contains('told')).toBe(false);
    key(s, 'KeyE');
    run(s, 250);
    expect([ink(s, 0) > 0.3, s.taken]).toEqual([true, []]);
    run(s, 300);
    expect(s.taken).toEqual([0]);
  });
  it('Enter, Space and the digits: a digit tapped moves the light, and held it takes', () => {
    for (const code of ['Enter', 'NumpadEnter', 'Space']) {
      const s = open([TAP, LEAVE]);
      run(s, 420);
      key(s, code);
      run(s, 20);
      send('keyup', { code });
      expect(s.taken, code).toEqual([1]);
      s.list.attend(false);
    }
    const s = open([TAP, YES, LEAVE]);
    run(s, 420);
    key(s, 'Digit1');
    run(s, 60);
    send('keyup', { code: 'Digit1' });
    expect([lit(s), s.taken]).toEqual([0, []]);
    key(s, 'Digit1');
    run(s, 700);
    expect(s.taken).toEqual([0]);
  });
  it('a key that repeats is no press, and one down since the line before must be let go first', () => {
    const [taken] = [[] as number[]];
    const list = createReplies({ take: (k) => void taken.push(k), latch: () => false, words: () => ({ hold: '', again: '' }) });
    const s: Set = { list, taken, panel: new Fake('div'), shaken: [] };
    list.attend(true);
    expect(key(s, 'KeyE')).toBe(false); // somebody speaks: the key is theirs, and kept in mind
    list.open([TAP, LEAVE], { rest: 1 });
    list.draw(s.panel as unknown as HTMLElement);
    run(s, 600);
    key(s, 'KeyE', { repeat: true });
    run(s, 600);
    send('keyup', { code: 'KeyE' });
    run(s, 40);
    expect(taken).toEqual([]);
    key(s, 'KeyE');
    run(s, 30);
    send('keyup', { code: 'KeyE' });
    expect(taken).toEqual([1]);
  });
  it('a window that is left lets go of everything', () => {
    const s = open([YES, LEAVE]);
    run(s, 420);
    key(s, 'ArrowUp');
    key(s, 'KeyE');
    run(s, 300);
    send('blur');
    run(s, 1000);
    expect([s.taken, ink(s, 0)]).toEqual([[], 0]);
  });
  it('a list drawn anew under the hand, as the other device is picked up, lets go of nothing (2026-12-28: the line that lost the focus was taken for the window)', () => {
    const s = open([YES, LEAVE]);
    run(s, 420);
    key(s, 'ArrowUp');
    key(s, 'KeyE');
    run(s, 200);
    s.list.draw(s.panel as unknown as HTMLElement);
    send('blur', { target: { closest: () => null } });
    run(s, 400);
    expect(s.taken).toEqual([0]);
  });
});

describe('the mouse', () => {
  it('while the game has it: the button is heard on the window and taken as it goes up, and the game hears neither', () => {
    stage.caught = true;
    const s = open([TAP, LEAVE]);
    run(s, 420);
    const pressed = send('mousedown', { button: 0 });
    expect([pressed.stopped, s.taken]).toEqual([true, []]);
    run(s, 40);
    expect(s.taken).toEqual([]);
    expect(send('mouseup', { button: 0 }).stopped).toBe(true);
    expect(s.taken).toEqual([1]);
    expect(send('mousedown', { button: 2 }).stopped).toBe(true); // (nor is the other button a blow)
  });
  it('while the game has not: it is left alone but on a line, which is taken where the button is let go on it', () => {
    const s = open([TAP, LEAVE]);
    run(s, 420);
    expect(send('mousedown', { button: 0 }).stopped).toBe(false);
    send('mouseup', { button: 0, target: s.panel });
    expect(s.taken).toEqual([]);
    const [first] = lines(s);
    const press = (): void => first.heard.mousedown[0]({ button: 0, preventDefault() {} } as never);
    press();
    expect(lit(s)).toBe(0);
    send('mouseup', { button: 0, target: s.panel }); // dragged off it
    expect(s.taken).toEqual([]);
    press();
    send('mouseup', { button: 0, target: first });
    expect(s.taken).toEqual([0]);
  });
  it('the wheel moves the light while the game has the mouse, and else belongs to the page', () => {
    const s = open([TAP, ASKED, LEAVE]);
    expect(send('wheel', { deltaY: -100, deltaMode: 0 }).stopped).toBe(false);
    expect(lit(s)).toBe(2);
    stage.caught = true;
    expect(send('wheel', { deltaY: -100, deltaMode: 0 }).stopped).toBe(true);
    expect(lit(s)).toBe(1);
    send('wheel', { deltaY: -12, deltaMode: 0 });
    send('wheel', { deltaY: -12, deltaMode: 0 });
    expect(lit(s)).toBe(1); // (two fingers creep: not a line yet)
    send('wheel', { deltaY: -20, deltaMode: 0 });
    expect(lit(s)).toBe(0);
  });
  it('no list stands: the button goes on with what is said, as it goes up', () => {
    stage.caught = true;
    let on = 0;
    const list = createReplies({ take: () => undefined, latch: () => false, words: () => ({ hold: '', again: '' }), onward: () => void on++ });
    list.attend(true);
    send('mousedown', { button: 0 });
    expect(on).toBe(0);
    send('mouseup', { button: 0 });
    expect(on).toBe(1);
    list.attend(false);
    expect(send('mousedown', { button: 0 }).stopped).toBe(false); // nobody speaks: the game's again
    expect(stage.listeners).toEqual([]);
  });
});

describe('the pad', () => {
  afterEach(() => setPadSwap(false));
  it('A held from before counts for nothing until it has been let go', () => {
    const s = open([TAP, LEAVE]);
    stage.pad = padWith('a');
    run(s, 1500);
    expect(s.taken).toEqual([]);
    stage.pad = padWith();
    run(s, 40);
    stage.pad = padWith('a');
    run(s, 40);
    expect(s.taken).toEqual([1]);
  });
  it('shakes under the hardest reply, more and more, and is still the moment it is let go', () => {
    const s = open([YES, NO, LEAVE]);
    run(s, 420);
    s.list.move(-1);
    stage.pad = padWith('a');
    run(s, 1600);
    const up = s.shaken.filter((x): x is number => x !== null);
    expect(up.length).toBeGreaterThan(20);
    expect(up.at(-1)!).toBeGreaterThan(up[0]);
    stage.pad = padWith();
    run(s, 40);
    expect(s.shaken.at(-1)).toBeNull();
    s.list.move(-1);
    s.shaken.length = 0;
    stage.pad = padWith('a');
    run(s, 300);
    expect(s.shaken).toEqual([]); // (and under no other)
  });
  it('the list closed in the middle of a hold takes nothing, then or later', () => {
    const s = open([YES, NO, LEAVE]);
    run(s, 420);
    s.list.move(-1);
    stage.pad = padWith('a');
    run(s, 2500);
    s.list.close();
    expect(s.shaken.at(-1)).toBeNull();
    run(s, 3000);
    expect(s.taken).toEqual([]);
  });
});

describe('others at it', () => {
  it("the companion's stick moves the light, a line and then line by line, and takes nothing", () => {
    let way: -1 | 0 | 1 = 0;
    const s = open([TAP, ASKED, YES, LEAVE], { other: () => way });
    run(s, 100);
    way = -1;
    run(s, 100);
    expect(lit(s)).toBe(2);
    run(s, 320);
    expect(lit(s)).toBe(1);
    way = 0;
    run(s, 2000);
    expect([lit(s), s.taken]).toEqual([1, []]);
  });
  it('whoever cannot hold presses twice', () => {
    const s = open([YES, LEAVE], { latch: () => true });
    run(s, 420);
    key(s, 'ArrowUp');
    key(s, 'KeyE');
    run(s, 60);
    send('keyup', { code: 'KeyE' });
    run(s, 1200);
    expect([s.taken, ink(s, 0)]).toEqual([[], 1]);
    expect(lines(s)[0].className).toMatch(/told.*again|again.*told/);
    key(s, 'KeyE');
    run(s, 30);
    send('keyup', { code: 'KeyE' });
    run(s, 30);
    expect(s.taken).toEqual([0]);
  });
});

/**
 * What the investigator can say, below what was said to him (2026-12-28; docs/OUTSIDENESS.md 5.1): a short list of lines in his own words, and
 * the hands that take them. It knows no game: it is given lines and says which was taken (ui/dialogue.ts leads the talk; ui/holdToTake.ts is the
 * machine of the light and the press).
 *
 * How it looks: no box, no wheel, no line of keys at its foot. The lines stand in the slanted type everything stands in that he only thinks or
 * sees; the menus' one light lies under the line that would be taken, and the key that takes it stands before it. An answer that is held is a
 * line whose ink runs: it darkens in from the left with the hold, and let go too early it draws back, with the one small word *hold*.
 *
 * Hands: the wheel, W and S, the arrows, the D-pad and the stick move the light; the key that talks, the left button, Enter, Space and A take;
 * the digits move it, and held they take. While the mouse is caught by the game its button and its wheel are taken here, on the window, before
 * the game hears them; what it takes it takes as the button goes up, so that no click falls through into a blow.
 */

import { keyLayout } from '../core/bindings';
import { deviceInUse } from '../core/device';
import { PAD_BUTTON } from '../core/padMap';
import type { PadReading } from '../core/pads';
import { captionSize } from './captions';
import { glyph } from './glyphs';
import { createHoldToTake, type Lean } from './holdToTake';
import { el } from './menuKit';
import { reducedMotion } from './menuFx';
import { menuSound } from './menuSounds';

export interface ReplyRow {
  say: string; // the words, in the language chosen
  asked: boolean; // said before: dimmed
  hold: number; // the seconds it is held (0: a tap)
  ink?: string; // another colour than the others have
  trembles?: boolean; // the hardest reply there is: the hand shakes under it
}

export interface RepliesHost {
  /** The line taken. The list is over. */
  take(row: number): void;
  /** Whoever plays presses twice instead of holding. */
  latch(): boolean;
  /** The words shown beside a line that was only tapped: that it is held, or pressed once more. */
  words(): { hold: string; again: string };
  /** The hand shakes, by how far the ink has run (0..1), or is still again (null). */
  tremble?(share: number | null): void;
  /** The ink of a line has run so far (0..1), once a frame; null: the hand is off it, or it was taken. */
  runs?(row: number, share: number | null): void;
  /** A second hand on the list, that may move the light and take nothing (the companion's stick): up, down or neither. */
  other?(): -1 | 0 | 1;
  /** The caught mouse's button, while no list stands: somebody is still speaking, and it goes on. */
  onward?(): void;
}

export interface Replies {
  /** From the first line of a talk to its end: the keys and buttons are heard, so that what is down when a list opens is known to be. */
  attend(on: boolean): void;
  open(rows: readonly ReplyRow[], o: { rest: number; lean?: Lean | null }): void;
  /** Over, and nothing half held is taken. */
  close(): void;
  /** Draws the lines (again, when the other device is picked up: what was held is held still). */
  draw(parent: HTMLElement): void;
  /** A key went down. Whether it was the list's. */
  keys(e: KeyboardEvent): boolean;
  /** The light `by` lines on: the pad's D-pad and stick (the menus' own repeat). */
  move(by: number): void;
  /** Once a frame, with the pad in hand if there is one. */
  frame(now: number, pad: PadReading | null): void;
  readonly live: boolean;
}

const REPEAT = [380, 130] as const; // ms: a held key or stick moves the light again after the first, then every second
const NOTCH = 40; // how far a wheel (or two fingers) turns for one line
const TOLD = 1700; // ms the small word stands
const TAKES = new Set(['Enter', 'NumpadEnter', 'Space']);
const PRESS = 'mouse';

const nowIs = (): number => performance.now();
const caught = (): boolean => typeof document !== 'undefined' && !!document.pointerLockElement;
const isDown = (b: { pressed: boolean; value: number } | undefined): boolean => !!b && (b.pressed || b.value > 0.5);

export function createReplies(host: RepliesHost): Replies {
  let rows: readonly ReplyRow[] = [];
  let lines: HTMLElement[] = []; // as drawn
  let fresh = false; // not drawn yet: the lines come in
  let told = { row: -1, until: 0 }; // the line beside which the small word stands
  let inked = -1; // the line whose ink was last drawn running
  let padDown = false;
  let turned = 0; // of the wheel, not yet a line
  let keyAt = 0; // when a held key may move the light again
  let stick = { way: 0, at: 0 }; // the companion's
  let shook = false;
  let swallowed = false; // a button of the caught mouse is down that the game has not heard

  const m = createHoldToTake({
    take(row) {
      settle();
      menuSound('choose');
      host.take(row);
    },
    spill(row) {
      told = { row, until: nowIs() + TOLD };
      menuSound('tick');
      mark();
    },
    moved(_row, byHand) {
      if (byHand) menuSound('move');
      told.row = -1;
      light();
      mark();
    },
    latch: () => host.latch(),
  });

  /** The hand is still, and no ink runs. */
  function settle(): void {
    if (shook) host.tremble?.(null);
    if (inked >= 0) host.runs?.(inked, null);
    shook = false;
    inked = -1;
  }
  /** The light (the menus' own: ui/menuKit.ts) goes under the chosen line. */
  function light(): void {
    lines.forEach((l, k) => {
      l.classList?.toggle('on', k === m.at);
      l.setAttribute?.('aria-selected', String(k === m.at));
    });
    lines[m.at]?.focus?.({ preventScroll: true });
  }
  /** The small word beside a line only tapped, or waited for to be pressed again. */
  function mark(): void {
    const waits = m.on >= 0 && host.latch() ? m.on : -1;
    lines.forEach((l, k) => {
      l.classList?.toggle('told', k === told.row || k === waits);
      l.classList?.toggle('again', host.latch());
    });
  }
  /** The ink as far as it has run, and the hand that shakes. */
  function ink(): void {
    const { on, share } = m;
    if (inked >= 0 && inked !== on) {
      const was = lines[inked];
      was?.classList?.remove('runs');
      was?.style?.setProperty?.('--ink', '0');
      if (was?.style) was.style.transform = '';
      if (shook) host.tremble?.(null);
      host.runs?.(inked, null);
      shook = false;
    }
    const began = inked !== on;
    inked = on;
    if (on < 0) return;
    const l = lines[on];
    if (began) {
      told.row = -1;
      mark();
    }
    l?.classList?.add('runs');
    l?.style?.setProperty?.('--ink', share.toFixed(3));
    host.runs?.(on, share);
    if (!rows[on]?.trembles) return;
    shook = true;
    host.tremble?.(share);
    if (l?.style && !reducedMotion()) l.style.transform = `translate(${((Math.random() - 0.5) * 1.6 * share).toFixed(2)}px,${((Math.random() - 0.5) * 1.1 * share).toFixed(2)}px)`;
  }

  const lineAt = (e: Event): number => lines.findIndex((l) => l.contains?.(e.target as Node));
  const release = (source: string, over = true): void => m.release(source, nowIs(), over);

  // Heard on the window, before the game: only while somebody speaks.
  const onUp = (e: KeyboardEvent): void => release(e.code);
  const onButton = (e: MouseEvent): void => {
    if (!caught()) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // a click while one speaks with somebody is no blow
    if (e.button !== 0) return;
    swallowed = true;
    m.press(PRESS, nowIs(), { onRelease: true });
  };
  const onButtonUp = (e: MouseEvent): void => {
    if (e.button !== 0) return;
    if (!swallowed) return release(PRESS, lineAt(e) === m.at);
    swallowed = false;
    e.preventDefault();
    e.stopImmediatePropagation();
    const spoke = !m.live;
    release(PRESS);
    if (spoke) host.onward?.();
  };
  const onWheel = (e: WheelEvent): void => {
    if (!caught() || !m.live) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    turned += e.deltaMode ? e.deltaY * NOTCH : e.deltaY;
    if (Math.abs(turned) < NOTCH) return;
    m.move(Math.sign(turned), nowIs());
    turned = 0;
  };
  const letGo = (): void => {
    m.drop();
    swallowed = false;
    padDown = false;
  };
  /** The window left; and not a line that loses the light, or is drawn anew as the other device is picked up: whoever holds then holds on. */
  const onBlur = (e: FocusEvent): void => void (!(e.target as Partial<Element> | null)?.closest && letGo());
  const onHidden = (): void => void (document.visibilityState === 'hidden' && letGo());
  let attends = false;

  return {
    get live() {
      return m.live;
    },
    attend(on) {
      if (on === attends) return;
      attends = on;
      if (on) letGo();
      if (typeof addEventListener !== 'function') return; // (a test without a window)
      const set = on ? addEventListener : removeEventListener;
      set('keyup', onUp as EventListener, true);
      set('mousedown', onButton as EventListener, true);
      set('mouseup', onButtonUp as EventListener, true);
      if (on) addEventListener('wheel', onWheel, { capture: true, passive: false });
      else removeEventListener('wheel', onWheel, true);
      set('blur', onBlur as EventListener, true);
      if (typeof document !== 'undefined') (on ? document.addEventListener : document.removeEventListener)?.call(document, 'visibilitychange', onHidden);
    },
    open(next, o) {
      rows = next;
      fresh = true;
      told = { row: -1, until: 0 };
      turned = 0;
      m.open({ holds: rows.map((r) => r.hold), rest: o.rest, lean: o.lean }, nowIs());
    },
    close() {
      m.close();
      settle();
      rows = [];
      lines = [];
    },
    draw(parent) {
      const list = Object.assign(el(parent, 'div', '', ''), { className: fresh ? 'sayings come' : 'sayings' });
      list.setAttribute?.('role', 'listbox');
      list.setAttribute?.('data-lit', '');
      const pad = deviceInUse() === 'pad';
      const words = host.words();
      lines = rows.map((r, k) => {
        const line = Object.assign(el(list, 'div', '', `--k:${k}`), { className: `say${r.asked ? ' spent' : ''}`, tabIndex: -1 });
        line.setAttribute?.('role', 'option');
        line.setAttribute?.('data-row', '');
        const key = Object.assign(el(line, 'span', ''), { className: 'by' });
        Object.assign(el(key, 'kbd', glyph('interact')), { className: pad ? 'pad' : '' });
        if (!pad && k < 6) el(key, 'i', String(k + 1));
        const say = Object.assign(el(line, 'span', r.say, `font-size:calc(${captionSize(18.5)} * var(--fit, 1))`), { className: 'mine' });
        say.setAttribute?.('data-say', say.textContent ?? '');
        if (r.ink) say.style.color = r.ink;
        const small = Object.assign(el(line, 'small', ''), { className: 'tapped' });
        Object.assign(el(small, 'b', words.hold), { className: 'once' });
        Object.assign(el(small, 'b', words.again), { className: 'more' });
        line.addEventListener?.('pointermove', (e: PointerEvent) => void ((e.movementX || e.movementY) && !caught() && m.to(k, nowIs()))); // (a list that comes up under a mouse at rest does not take its light there)
        line.addEventListener?.('mousedown', (e: MouseEvent) => {
          if (e.button !== 0 || caught()) return;
          e.preventDefault(); // (the light is the focus: a click does not take it away)
          m.to(k, nowIs());
          m.press(PRESS, nowIs(), { row: k, onRelease: true });
        });
        return line;
      });
      fresh = false;
      inked = -1;
      light();
      mark();
      ink();
    },
    keys(e) {
      const digit = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
      const up = e.code === 'ArrowUp' || e.code === keyLayout.forward || (e.code === 'Tab' && e.shiftKey);
      const takes = e.code === keyLayout.interact || TAKES.has(e.code);
      const now = nowIs();
      if (!m.live) { // somebody is speaking: only what is down is kept in mind
        if (takes || digit) m.press(e.code, now, { stale: true });
        return false;
      }
      if (takes || digit) {
        e.preventDefault();
        m.press(e.code, now, digit && !takes ? { row: Number(digit[1]) - 1, digit: true, stale: e.repeat } : { stale: e.repeat });
        return true;
      }
      if (!up && e.code !== 'ArrowDown' && e.code !== keyLayout.back && e.code !== 'Tab') return false;
      e.preventDefault();
      if (e.repeat && now < keyAt) return true;
      keyAt = now + REPEAT[e.repeat ? 1 : 0];
      m.move(up ? -1 : 1, now);
      return true;
    },
    move: (by) => m.move(by, nowIs()),
    frame(now, pad) {
      const a = isDown(pad?.buttons[PAD_BUTTON.a]);
      if (a !== padDown) {
        padDown = a;
        if (a) m.press('pad', now);
        else m.release('pad', now);
      }
      if (!m.live) return;
      const way = host.other?.() ?? 0;
      if (way !== stick.way || (way && now >= stick.at)) {
        if (way) m.move(way, now);
        stick = { way, at: now + REPEAT[way === stick.way ? 1 : 0] };
      }
      m.frame(now);
      if (!m.live) return; // (taken in this frame: what stands here now is no longer this list)
      ink();
      if (told.row >= 0 && now > told.until) {
        told.row = -1;
        mark();
      }
    },
  };
}

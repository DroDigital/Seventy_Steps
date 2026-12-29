/**
 * The pieces a menu page is made of (round 36, split from menuKit.ts; drawn anew on 2026-12-23, their look in ui/menuCss.ts): the head with the
 * page's name and what is carried, headings, choices, switches, steppers, sliders, tabs, the two columns of a list and its leaf, and a foot
 * with a hint and the way back. A page with a foot has its head and tabs pinned over a body that scrolls and the foot pinned under it
 * (round 38: a long list, 100 creatures or 53 tomes, pushed the foot and Back off the panel).
 */

import { t } from '../core/i18n';
import { ACCENT } from './menuCss';
import { reducedMotion } from './menuFx';
import { menuSound } from './menuSounds';
import { moreAt } from './scrollCue';
import { sentencesOf, typeset } from './typeset';
import type { Page } from './menuKit';

export { ACCENT, BAD, BRASS, BRIGHT, CSS, DIM, GOOD, INK, LILAC } from './menuCss';

export function el<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '', style = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.textContent = typeset(text);
  e.style.cssText = style;
  parent.append(e);
  return e;
}

/** An element of a class of the style sheet's, with its words. */
export function box<K extends keyof HTMLElementTagNameMap = 'div'>(parent: HTMLElement, className: string, text = '', tag: K = 'div' as K): HTMLElementTagNameMap[K] {
  const e = el(parent, tag, text);
  e.className = className;
  return e;
}

/** Keeps each sentence of the text already in `e` whole on a row, where the rows are wide enough for it (typeset.ts `sentencesOf`). */
export function bySentence(e: HTMLElement): void {
  const rows = sentencesOf(e.textContent ?? '').map((words) => {
    const span = document.createElement('span');
    span.style.display = 'inline-block';
    span.textContent = words;
    return span;
  });
  e.replaceChildren(...rows.flatMap((span, i) => (i ? [' ', span] : [span])));
}

/** A panel with no skin behind it (a screen that must stand on its own): the dark under its words, feathered away on every side (round 38: no edge and no box). */
export function frame(): string {
  return `padding:34px 46px 30px;background:radial-gradient(ellipse 50% 50% at 50% 50%,#08070cf5 0,#08070ce6 58%,#08070c80 82%,transparent)`;
}

const LESSER = new Set('a an and at by for from in of on or the to with der die das des dem den ein eine und von vom im zu am auf mit de la le les du des et à au aux en un une el los las del y por con'.split(' '));
/**
 * A title as it is set: capitals only where a word begins, since the titling face draws every other letter as a small capital (its great
 * capitals are engraved, and a word of them alone is all ornament). A name written with its own capitals is left as it is.
 */
export function titled(text: string): string {
  if (text !== text.toUpperCase()) return text;
  let first = true;
  return text.toLowerCase().replace(/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu, (word) => {
    const small = !first && LESSER.has(word);
    first = false;
    return small ? word : word[0]!.toUpperCase() + word.slice(1);
  });
}

export interface TitleLook {
  /** A smaller line over the name: what kind of page it is, or where. */
  kicker?: string;
  /** Its name on the middle, for a page of a few choices. */
  centre?: boolean;
  small?: boolean;
  /** No line under it. */
  plain?: boolean;
}

/** A page's head: its name in the titling face, over a line that thins away. What is carried is set at its right (menuChips' `resources`). */
export function title(parent: HTMLElement, text: string, look: TitleLook = {}): HTMLDivElement {
  const head = box(parent, `crown${look.centre ? ' centre' : ''}${look.small ? ' small' : ''}${look.plain ? ' plain' : ''}`);
  head.dataset.pin = ''; // stays put above a scrolling body (footer)
  const names = box(head, 'names');
  if (look.kicker) box(names, 'kicker', look.kicker);
  el(names, 'h1', titled(text));
  return head;
}

/** A page's section: its name and a line that runs on from it (an empty one is the line alone, before a closing button). */
export const heading = (parent: HTMLElement, text: string): HTMLDivElement => box(parent, 'head', text);

/** `sub`: a smaller line under the choice's name (what a saved slot holds, what a level would change). */
export function button(parent: HTMLElement, text: string, run: () => void, enabled = true, hint = '', sub = ''): HTMLButtonElement {
  const b = el(parent, 'button', text);
  if (sub) box(b, 'sub', sub, 'span');
  if (hint) b.dataset.hint = hint;
  b.disabled = !enabled;
  b.addEventListener('click', run);
  return b;
}

/** Puts a picture or a mark before a choice's words (which keep their lines beside it). */
export function pictured(b: HTMLElement, picture: HTMLElement): HTMLElement {
  const words = document.createElement('span');
  words.className = 'words';
  words.append(...b.childNodes);
  b.classList.add('pictured');
  b.append(picture, words);
  return words;
}

/** A row or more of pictures to choose among, each with its name under it: the arrows go among them by column and row. */
export function tiles(parent: HTMLElement, across = 4): HTMLDivElement {
  const grid = box(parent, 'tiles');
  grid.dataset.grid = '';
  if (across !== 4) grid.style.gridTemplateColumns = `repeat(${across},minmax(0,1fr))`;
  return grid;
}

/** One of them. */
export function tile(grid: HTMLElement, picture: HTMLElement, name: string, run: () => void): HTMLButtonElement {
  const b = box(grid, 'tile', '', 'button');
  b.append(picture);
  el(b, 'span', name);
  b.addEventListener('click', run);
  return b;
}

/** One of the interface's own marks (ui/signs.ts) before a choice's words. */
export function marked(b: HTMLElement, sign: string): HTMLElement {
  const m = document.createElement('span');
  m.className = 'mark';
  m.textContent = sign;
  return pictured(b, m);
}

/** An interactive action row: what it does, and at its right the value or the way it opens. */
export function actionButton(parent: HTMLElement, text: string, right: string, run: () => void, hint = ''): HTMLButtonElement {
  const b = button(parent, '', run, true, hint);
  b.classList.add('action');
  el(b, 'span', text);
  box(b, 'act-right', right, 'span');
  return b;
}

/** What Left and Right do on a choice that holds a value: menuKit sends it this, `detail` -1 or 1. */
export const STEP_EVENT = 'menu-step';

/**
 * A setting with a few named values, all of them in sight and the one chosen lit (off and on, or up to four): choosing it goes on to the
 * next, Left and Right step along it.
 */
export function choice(parent: HTMLElement, label: string, names: readonly string[], value: number, set: (v: number) => void, hint = ''): HTMLButtonElement {
  let at = value;
  const b = box(parent, 'toggle', '', 'button');
  b.dataset.step = '';
  if (hint) b.dataset.hint = hint;
  el(b, 'span', label);
  const seg = box(b, 'seg', '', 'span');
  const parts = names.map((n) => el(seg, 'i', n));
  const sync = (): void => {
    parts.forEach((p, i) => p.classList.toggle('on', i === at));
    if (names.length === 2) b.setAttribute('aria-pressed', String(at === 1));
  };
  sync();
  const to = (v: number): void => {
    if (v === at) return;
    at = v;
    sync();
    set(at);
  };
  b.addEventListener('click', (e) => {
    const hit = parts.indexOf(e.target as HTMLElement); // the mouse takes the word it is on
    to(names.length > 2 && hit >= 0 ? hit : (at + 1) % names.length);
  });
  b.addEventListener(STEP_EVENT, (e) => {
    const next = at + (e as CustomEvent<number>).detail;
    if (next < 0 || next >= names.length) return;
    menuSound('tick');
    to(next);
  });
  return b;
}

/** A switch: off and on, both in sight. */
export const toggle = (parent: HTMLElement, label: string, on: boolean, set: (v: number) => void, offLabel = t('val.off'), onLabel = t('val.on'), hint = ''): HTMLButtonElement =>
  choice(parent, label, [offLabel, onLabel], on ? 1 : 0, set, hint);

/**
 * A setting with more named values than can stand beside one another: the one chosen between two arrows, and a row of small lozenges under it
 * that says how many there are and which this is. Left and Right step along it; choosing it goes on to the next and round.
 */
export function stepper(parent: HTMLElement, label: string, names: readonly string[], value: number, set: (v: number) => void, hint = ''): HTMLButtonElement {
  let at = value;
  const b = box(parent, 'toggle', '', 'button');
  b.dataset.step = '';
  if (hint) b.dataset.hint = hint;
  el(b, 'span', label);
  const reel = box(b, 'reel', '', 'span');
  const [less, mid, more] = [box(reel, 'turn', '◂', 'i'), box(reel, 'now', '', 'span'), box(reel, 'turn', '▸', 'i')];
  const word = el(mid, 'b');
  const pips = box(mid, 'pips', '', 'span');
  const dots = names.map(() => el(pips, 'i'));
  const sync = (): void => {
    word.textContent = names[at] ?? '';
    dots.forEach((d, i) => d.classList.toggle('on', i === at));
    less.classList.toggle('end', at <= 0);
    more.classList.toggle('end', at >= names.length - 1);
  };
  sync();
  const to = (v: number, by: number): void => {
    if (v === at || v < 0 || v >= names.length) return;
    at = v;
    sync();
    if (!reducedMotion()) word.animate?.([{ opacity: 0, transform: `translateX(${by * 7}px)` }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'ease-out' });
    set(at);
  };
  b.addEventListener('click', (e) => {
    if (e.target === less) to(at - 1, -1);
    else if (e.target === more) to(at + 1, 1);
    else to((at + 1) % names.length, 1);
  });
  b.addEventListener(STEP_EVENT, (e) => {
    const by = (e as CustomEvent<number>).detail;
    if (at + by < 0 || at + by >= names.length) return;
    menuSound('tick');
    to(at + by, by);
  });
  return b;
}

/**
 * A choice that may not be taken now (round 38: a line that was disabled could not be reached, so what it was,
 * and why it could not be taken, could not be read): it stays a line to choose, dimmed, and choosing it says
 * `why` in the page's foot instead of doing anything. `hint` is what the foot says while it is the chosen line.
 */
export function option(parent: HTMLElement, text: string, run: () => void, ok: boolean, why: string, hint = '', sub = ''): HTMLButtonElement {
  const b = button(parent, text, () => {
    if (ok) return run();
    const line = b.closest('[data-menu]')?.querySelector<HTMLElement>('.hint');
    line?.replaceChildren(why);
    line?.classList?.add('refused');
  }, true, hint, sub);
  if (why) b.dataset.why = why;
  if (!ok) b.className = 'off';
  return b;
}

/** A labelled range slider showing its value through `show`, with a small mark at the default value where it is not an end. */
export function slider(parent: HTMLElement, label: string, [min, max, step, def]: readonly number[], value: number, set: (v: number) => void, show: (v: number) => string, hint = ''): HTMLInputElement {
  const row = el(parent, 'label');
  if (hint) row.dataset.hint = hint;
  el(row, 'span', label);
  const wrap = box(row, 'track-wrap', '', 'span');
  if (def !== undefined && def > min && def < max) box(wrap, 'def-tick', '', 'span').style.left = `${(((def - min) / (max - min || 1)) * 100).toFixed(1)}%`;
  const input = el(wrap, 'input');
  Object.assign(input, { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) });
  const out = el(row, 'span', show(value));
  const fill = (): void => void input.style.setProperty('--fill', `${((Number(input.value) - min) / (max - min || 1)) * 100}%`);
  fill();
  let ticked = 0;
  input.addEventListener('input', () => {
    fill();
    if (performance.now() - ticked > 55) [ticked] = [performance.now(), menuSound('tick')]; // a step of it, not every pixel of a drag
    set(Number(input.value));
    out.textContent = show(Number(input.value));
  });
  return input;
}

let tabbedAt = -1e9;
/** Whether a tab was chosen this moment (the page drawn now is its change, not another page). */
export const tabJustChanged = (): boolean => performance.now() - tabbedAt < 80;

const underWas = new WeakMap<HTMLElement, readonly [number, number]>(); // where the light under the open tab last stood, by panel: it glides on from there

/** A row of tabs under a page's name: the one open is lit; choosing another calls `pick`. Q and E, PageUp and PageDown and the bumpers step along them. */
export function tabs(parent: HTMLElement, names: readonly string[], open: number, pick: (i: number) => void, page: Page): HTMLElement {
  const go = (i: number): void => {
    tabbedAt = performance.now(); // the page drawn next comes in by its body only
    menuSound('tab');
    pick(i);
  };
  const row = box(parent, 'tabs');
  row.dataset.pin = '';
  names.forEach((n, i) => button(row, n, () => go(i)).classList.add('tab', ...(i === open ? ['on'] : [])));
  const under = box(row, 'under', '', 'i');
  const lay = (): void => {
    const on = row.querySelector<HTMLElement>('.on');
    if (!on?.offsetWidth) return;
    const now = [on.offsetLeft + 8, on.offsetWidth - 16] as const;
    const was = underWas.get(parent);
    if (was?.[0] === now[0] && was[1] === now[1] && under.style.width) return;
    Object.assign(under.style, { left: `${now[0]}px`, width: `${now[1]}px` });
    if (was && was[0] !== now[0] && !reducedMotion()) under.animate?.([{ left: `${was[0]}px`, width: `${was[1]}px` }, { left: `${now[0]}px`, width: `${now[1]}px` }], { duration: 260, easing: 'cubic-bezier(.16,.84,.3,1)' });
    underWas.set(parent, now);
  };
  new ResizeObserver(lay).observe(row); // (the page is drawn before its screen is shown, and its type may come in later)
  row.addEventListener('focusin', () => row.classList.add('focus'));
  row.addEventListener('focusout', () => row.classList.remove('focus'));
  page.tab = (by) => go((open + by + names.length) % names.length);
  queueMicrotask(() => { // the focus rests on the tab that is open, not the first
    lay();
    const on = row.querySelector<HTMLElement>('.on');
    if (on && (document.activeElement as HTMLElement | null)?.classList.contains('tab')) on.focus({ preventScroll: true });
  });
  return row;
}

export interface Columns {
  split: HTMLDivElement;
  /** The list at the left, which scrolls by itself. */
  list: HTMLDivElement;
}

/** The body of a page in two columns: its list at the left; what is chosen in it is shown at the right (signInspector's leaf, or a page's own). */
export function columns(parent: HTMLElement, share = ''): Columns {
  const split = box(parent, 'sanctuary-split');
  if (share) split.style.gridTemplateColumns = share;
  const list = box(split, 'scroll');
  fades(list);
  return { split, list };
}

/** The words of a body that scrolls fade toward an edge with more beyond it. What it returns looks again, once what the body holds has changed. */
export function fades(body: HTMLElement): () => void {
  const more = (): void => void (body.dataset.more = moreAt(body.scrollTop, body.clientHeight, body.scrollHeight));
  body.addEventListener('scroll', more, { passive: true });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(more).observe(body);
  return more;
}

/** A page's foot: a hint line (what the chosen line is: set by `data-hint`), and Back, which goes back when clicked (the keys have their own). A page with neither has no foot at all. Round 49: the line of keys that stood here ("↑ ↓ Choose · Enter Select · Esc Back") is gone: a player knows how to use a menu. `on`: what the way is called where it leads on and not back (the credits after an ending). */
export function footer(parent: HTMLElement, hint: string, back?: () => void, on = ''): void {
  const rest = [...parent.children].filter((c) => !c.hasAttribute('data-pin')); // all but the head and tabs scroll between them and the foot
  const columned = rest.find((c) => (c as HTMLElement).className?.split(' ').includes('sanctuary-split')) as HTMLElement | undefined;
  let body = columned; // a page in columns has a body already, and its list scrolls by itself
  if (!body) {
    body = box(parent, 'scroll');
    body.append(...rest);
    fades(body);
  }
  if (parent.dataset.body) [body.style.flex, parent.dataset.body] = [`1 1 ${parent.dataset.body}px`, '']; // a page with tabs keeps one height, whichever tab is open (it is a size to start from, not a least: a small window still shrinks it)
  const hasHint = Boolean(hint || body.querySelector('[data-hint]'));
  const hasWhy = Boolean(body.querySelector('[data-why]'));
  if (!hasHint && !hasWhy && !back) return; // nothing to say, and nowhere to go back to (the pause menu)
  const foot = box(parent, 'foot');
  const line = box(foot, hasHint ? 'hint' : hasWhy ? 'hint why-only' : 'hint short', hint);
  line.dataset.def = hint; // what it says when the chosen line has nothing of its own to say
  if (back) box(foot, on ? 'back on' : 'back', on || t('keys.back'), 'span').onclick = back; // the mouse's way back: a click on it (it is not a choice for the keys)
}

/** A mark of the menus' own drawn large and dim behind a page's words (a page with little on it). */
export function sigil(parent: HTMLElement, sign: string, size = 260): HTMLElement {
  return el(parent, 'div', sign, `position:absolute;right:4%;bottom:6%;font-size:${size}px;line-height:1;color:${ACCENT};opacity:.07;pointer-events:none`);
}

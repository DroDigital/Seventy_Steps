/**
 * The pieces a menu page is made of (round 36, split from menuKit.ts): the panels' style sheet and frame,
 * and the builders a page uses: lines of text, headings, titles, choices, sliders, tabs, and a foot
 * with a hint and the keys. A page with a foot has its title and tabs pinned over a body that scrolls
 * and the foot pinned under it (round 38: a long list, 100 creatures or 53 tomes, pushed the foot and
 * Back off the panel).
 */

import { t } from '../core/i18n';
import { SERIF } from './hudKit';
import { menuSound } from './menuSounds';
import { moreAt } from './scrollCue';

/** The menus' colours (round 38): ash for the print and the ground, and the haunt's eldritch purple for what is lit. */
export const INK = '#cbc7bd';
export const BRIGHT = '#ece9e2';
export const ACCENT = '#9078bd';
/** A gift and a price (round 52): what favours the investigator is green, what costs them red, wherever a number is shown (a relic's effects, a cost that cannot be met). */
export const GOOD = '#8fcf9d';
export const BAD = '#e27f70';
import type { Page } from './menuKit';

export const CSS = `
[data-menu]{transition:width .28s cubic-bezier(.16,.84,.3,1)}
[data-menu] button{position:relative;display:block;width:100%;margin:0;padding:8px 14px 8px 30px;text-align:left;font:15px ${SERIF};letter-spacing:.8px;color:${INK}c8;background:none;border:none;border-top:1px solid transparent;border-bottom:1px solid rgba(144,120,189,.06);cursor:pointer;transition:color .18s ease,background .2s ease,border-color .2s ease,transform .2s cubic-bezier(.16,.84,.3,1),letter-spacing .22s cubic-bezier(.16,.84,.3,1),text-shadow .2s ease}
[data-menu] button::before{content:'';position:absolute;left:12px;top:50%;width:5px;height:5px;margin-top:-3px;border:1px solid ${ACCENT};transform:rotate(45deg) scale(.3);opacity:0;transition:opacity .18s ease,transform .22s cubic-bezier(.16,.84,.3,1),box-shadow .2s ease,background .18s ease}
[data-menu] button[hidden]{display:none}
[data-menu] button:disabled{opacity:.48;cursor:default}
[data-menu] button .sub{display:block;margin-top:2px;font-size:12px;line-height:1.35;letter-spacing:.4px;opacity:.65}
[data-menu] button .chips{display:flex;flex-wrap:wrap;gap:0 12px;margin-top:2px;font-size:12px;line-height:1.35;letter-spacing:.4px;font-variant-numeric:lining-nums tabular-nums}
[data-menu] .chips .good{color:${GOOD}}
[data-menu] .chips .bad{color:${BAD}}
[data-menu] .chips .dim{opacity:.62}
[data-menu] button.priced{padding-right:116px}
[data-menu] button .cost{position:absolute;right:14px;top:50%;transform:translateY(-50%);min-width:46px;padding:2px 9px;border:1px solid ${ACCENT}70;background:#08070d99;text-align:center;font-size:12px;letter-spacing:.6px;color:${BRIGHT};font-variant-numeric:lining-nums tabular-nums;transition:border-color .18s,box-shadow .18s}
[data-menu] button:focus .cost,[data-menu] button:hover:not(:disabled) .cost{border-color:${ACCENT}cc;box-shadow:0 0 10px ${ACCENT}33}
[data-menu] button .cost.no{color:${BAD};border-color:${BAD}66}
[data-menu] button .cost.max{border-color:transparent;background:none;color:${INK};opacity:.5}
[data-menu] button.quiet{display:inline-block;width:auto;padding:2px 0;border-bottom-color:transparent;opacity:.55;text-shadow:0 0 6px #000,0 1px 2px #000}
[data-menu] button.quiet::before{display:none}
[data-menu] button.quiet:focus,[data-menu] button.quiet:hover:not(:disabled){outline:none;opacity:1;background:none;transform:none}
[data-menu] button:focus,[data-menu] button:hover:not(:disabled),[data-menu] label:focus-within,[data-menu] label:hover{outline:none;color:${BRIGHT};border-bottom-color:${ACCENT}3a;background:linear-gradient(90deg,transparent,${ACCENT}2e 14%,${ACCENT}10 62%,transparent);text-shadow:0 0 12px ${ACCENT}55}
[data-menu] button:focus:not(.tab):not(.quiet):not(.tag),[data-menu] button:hover:not(:disabled):not(.tab):not(.quiet):not(.tag){transform:translateX(3px)}
[data-menu] button:focus::before,[data-menu] button:hover:not(:disabled)::before{opacity:1;transform:rotate(45deg) scale(1);background:${ACCENT};box-shadow:0 0 9px ${ACCENT}}
[data-menu] button.tab{display:inline-block;width:auto;flex:0 1 auto;white-space:nowrap;margin:0 2px;padding:6px 12px;font-size:11px;letter-spacing:2.4px;text-transform:uppercase;color:${INK}88;background:none;border-top-color:transparent;border-bottom:2px solid transparent}
[data-menu] button[data-chip]::before{left:3px}
[data-menu] button.tab::before{display:none}
[data-menu] button.tab.on{color:${BRIGHT};border-bottom-color:${ACCENT};text-shadow:0 0 12px ${ACCENT}80;box-shadow:0 2px 10px -4px ${ACCENT}88}
[data-menu] button.tab:focus,[data-menu] button.tab:hover:not(:disabled){color:${BRIGHT};background:${ACCENT}18;transform:none}
[data-menu] button.tag{display:inline-block;width:auto;margin:1px 0;padding:4px 12px;border:1px solid ${ACCENT}55;text-align:center;background:#121017aa}
[data-menu] button.tag.primary{border-color:${ACCENT}cc;color:${BRIGHT};background:linear-gradient(180deg,${ACCENT}38,${ACCENT}1a);box-shadow:0 0 14px ${ACCENT}33}
[data-menu] button.tag::before{display:none}
[data-menu] button.action{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:7px 14px 7px 30px;margin:2px 0;border:1px solid ${ACCENT}2a;background:${ACCENT}0c}
[data-menu] button.action .act-right{font-size:12px;letter-spacing:1.2px;color:${ACCENT};opacity:.92;white-space:nowrap}
[data-menu] button.toggle{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:6px 14px 6px 30px}
[data-menu] button.toggle .seg{display:inline-flex;border:1px solid ${ACCENT}44;background:#09080ccc;font-size:11px;letter-spacing:1.6px;text-transform:uppercase;overflow:hidden}
[data-menu] button.toggle .seg i{font-style:normal;padding:2px 10px;color:${INK}77;transition:background .15s,color .15s}
[data-menu] button.toggle .seg i.on{background:${ACCENT}48;color:${BRIGHT};box-shadow:inset 0 0 0 1px ${ACCENT}88}
[data-menu] .pause button{display:block;width:fit-content;min-width:300px;margin:0 auto;padding:8px 48px;border-bottom-color:transparent;text-align:center}
[data-menu] .pause button::before{left:22px}
[data-menu] .pause button::after{content:'';position:absolute;right:22px;top:50%;width:5px;height:5px;margin-top:-3px;border:1px solid ${ACCENT};transform:rotate(45deg) scale(.3);opacity:0;transition:opacity .18s,transform .22s cubic-bezier(.16,.84,.3,1),box-shadow .2s}
[data-menu] .pause button:focus,[data-menu] .pause button:hover:not(:disabled){transform:none;letter-spacing:2px;text-shadow:0 0 14px ${ACCENT}c0;background:linear-gradient(90deg,transparent,${ACCENT}24 22%,${ACCENT}24 78%,transparent)}
[data-menu] .pause button:focus::before,[data-menu] .pause button:hover:not(:disabled)::before,[data-menu] .pause button:focus::after,[data-menu] .pause button:hover:not(:disabled)::after{opacity:1;transform:rotate(45deg) scale(1);background:${ACCENT};box-shadow:0 0 10px ${ACCENT}}
[data-menu] .pause-veil{display:grid;grid-template-columns:minmax(260px,340px) minmax(220px,1fr);gap:28px;align-items:center}
[data-menu] .pause-rail button{display:block;width:100%;min-width:0;margin:0;padding:8px 44px 8px 32px;border-bottom-color:transparent;text-align:left}
[data-menu] .pause-rail button::before{left:12px}
[data-menu] .pause-rail button::after{display:none}
[data-menu] .pause-rail button:focus,[data-menu] .pause-rail button:hover:not(:disabled){transform:translateX(6px);letter-spacing:1.8px;text-shadow:0 0 14px ${ACCENT}c0;background:linear-gradient(90deg,${ACCENT}2c,${ACCENT}0e 65%,transparent)}
[data-menu] .pause-rail button.exit,[data-menu] .pause button.exit{color:${INK}7d}
[data-menu] .pause-rail button.exit:focus,[data-menu] .pause-rail button.exit:hover:not(:disabled),[data-menu] .pause button.exit:focus,[data-menu] .pause button.exit:hover:not(:disabled){color:#efc1b7;text-shadow:0 0 14px #c0614fc0;background:linear-gradient(90deg,transparent,#b0554822 22%,#b055481c 78%,transparent)}
[data-menu] .pause-rail button.exit:focus,[data-menu] .pause-rail button.exit:hover:not(:disabled){background:linear-gradient(90deg,#b055482e,#b055480c 68%,transparent)}
[data-menu] .pause-rail button.exit::before,[data-menu] .pause button.exit::after,[data-menu] .pause button.exit::before{border-color:#c0614f}
[data-menu] .pause-rail button.exit:focus::before,[data-menu] .pause-rail button.exit:hover:not(:disabled)::before,[data-menu] .pause button.exit:focus::before,[data-menu] .pause button.exit:hover:not(:disabled)::before,[data-menu] .pause button.exit:focus::after,[data-menu] .pause button.exit:hover:not(:disabled)::after{background:#c0614f;box-shadow:0 0 9px #c0614f}
[data-menu] .pause-ledger{padding-left:26px;border-left:1px solid;border-image:linear-gradient(180deg,transparent,${ACCENT}33 20%,${ACCENT}33 80%,transparent) 1;text-align:right}
[data-menu] .sanctuary-split{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(220px,.88fr);gap:22px;align-items:start}
[data-menu] .sanctuary-inspector{position:sticky;top:2px;padding:6px 4px 6px 20px;border-left:1px solid;border-image:linear-gradient(180deg,transparent,${ACCENT}38 15%,${ACCENT}38 85%,transparent) 1}
[data-menu] .stat-bar{position:relative;height:6px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:4px;border:1px solid rgba(168,147,95,.28)}
[data-menu] .stat-bar i{position:absolute;top:0;bottom:0;left:0;display:block;transition:width .24s cubic-bezier(.16,.84,.3,1)}
[data-menu] .sanctuary-astrolabe{position:absolute;left:50%;top:18px;transform:translateX(-50%);pointer-events:none;opacity:.16;animation:menu-astro-spin 72s linear infinite}
@keyframes menu-astro-spin{from{transform:translateX(-50%) rotate(0deg)}to{transform:translateX(-50%) rotate(360deg)}}
@media (max-width:740px){[data-menu] .pause-veil{grid-template-columns:1fr}[data-menu] .pause-ledger{display:none}[data-menu] .sanctuary-split{grid-template-columns:1fr}[data-menu] .sanctuary-inspector{display:none}}
@media (prefers-reduced-motion:reduce){[data-menu] .sanctuary-astrolabe{animation:none}[data-menu] button{transition:none}}
[data-menu] label{display:flex;gap:12px;align-items:center;margin:0;padding:6px 14px;border-top:1px solid transparent;border-bottom:1px solid transparent;transition:background .15s,border-color .15s}
[data-menu] label>span:first-child{min-width:14ch;text-align:left}
[data-menu] label>span:last-child{min-width:7ch;text-align:right;opacity:.85}
[data-menu] .track-wrap{position:relative;flex:1;display:flex;align-items:center}
[data-menu] .track-wrap .def-tick{position:absolute;top:50%;width:1px;min-width:0;height:9px;margin-top:-4.5px;background:${INK}88;pointer-events:none}
[data-menu] input[type=range]{flex:1;-webkit-appearance:none;appearance:none;height:16px;background:transparent;cursor:pointer;position:relative;z-index:1}
[data-menu] input[type=range]::-webkit-slider-runnable-track{height:3px;background:linear-gradient(90deg,${ACCENT}bb var(--fill,50%),${INK}24 var(--fill,50%))}
[data-menu] input[type=range]::-moz-range-track{height:3px;background:${INK}24}
[data-menu] input[type=range]::-moz-range-progress{height:3px;background:${ACCENT}bb}
[data-menu] input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:9px;height:9px;margin-top:-3px;transform:rotate(45deg);background:#0e0c0b;border:1px solid ${ACCENT}}
[data-menu] input[type=range]::-moz-range-thumb{width:8px;height:8px;transform:rotate(45deg);border-radius:0;background:#0e0c0b;border:1px solid ${ACCENT}}
[data-menu] input[type=range]:focus{outline:none}
[data-menu] input[type=range]:focus::-webkit-slider-thumb{background:${ACCENT};box-shadow:0 0 8px ${ACCENT}}
[data-menu] input[type=range]:focus::-moz-range-thumb{background:${ACCENT};box-shadow:0 0 8px ${ACCENT}}
[data-menu]:has(>.scroll){display:flex;flex-direction:column;overflow:hidden}
[data-menu]:has(>.scroll)>:not(.scroll){flex:none}
[data-menu] .scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;margin:0 -10px;padding:0 10px;scrollbar-width:thin;scrollbar-color:${ACCENT}55 transparent}
[data-menu] .scroll::-webkit-scrollbar{width:6px}
[data-menu] .scroll::-webkit-scrollbar-thumb{background:${ACCENT}48}
[data-menu] .scroll[data-more=below]{-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),transparent);mask-image:linear-gradient(#000 calc(100% - 26px),transparent)}
[data-menu] .scroll[data-more=above]{-webkit-mask-image:linear-gradient(transparent,#000 26px);mask-image:linear-gradient(transparent,#000 26px)}
[data-menu] .scroll[data-more=both]{-webkit-mask-image:linear-gradient(transparent,#000 26px,#000 calc(100% - 26px),transparent);mask-image:linear-gradient(transparent,#000 26px,#000 calc(100% - 26px),transparent)}
[data-menu] .hint{min-height:2.9em;padding-bottom:4px;white-space:pre-line;font-size:13px;line-height:1.45;color:${INK}99}
[data-menu]{scrollbar-width:thin;scrollbar-color:${ACCENT}55 transparent}
[data-menu]::-webkit-scrollbar{width:6px}
[data-menu]::-webkit-scrollbar-thumb{background:${ACCENT}48}
[data-menu]::-webkit-scrollbar-track{background:transparent}`;

/**
 * A panel's look (round 35: round 32's gilt frames, brackets and glowing plaques read as a modern
 * game's menu, and too much of one colour): a leaf of an old field journal. A warm near-black
 * ground with a little light at its head, a single fine rule held inside the edge by a second, and
 * nothing else; its choices are plain lines of print, the one chosen marked by a small lozenge and
 * brightened. `alpha` (two hex digits) lets a dialogue's panel show the world through it.
 */
export function frame(alpha = ''): string {
  return `padding:22px 26px 16px;background:linear-gradient(180deg,#14110e${alpha},#0b0a09${alpha} 40%),#0b0a09${alpha};border:1px solid ${ACCENT}55;box-shadow:inset 0 0 0 4px #0b0a09${alpha},inset 0 0 0 5px ${ACCENT}2a,0 20px 60px #000d,inset 0 0 80px #000b`;
}

export function el<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '', style = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.textContent = text;
  e.style.cssText = style;
  parent.append(e);
  return e;
}

/** A page's section: small capitals in old brass over a hair rule (an empty one is the rule alone, before a closing button). */
export const heading = (parent: HTMLElement, text: string): HTMLDivElement => el(parent, 'div', text, `margin:16px 0 6px;padding-bottom:3px;letter-spacing:3px;font-size:11px;color:${ACCENT};border-bottom:1px solid;border-image:linear-gradient(90deg,transparent,${ACCENT}33 16%,${ACCENT}33 84%,transparent) 1`);

/** A page's title: its name in pale capitals and a hair rule with a small lozenge, no more. */
export function title(parent: HTMLElement, text: string): HTMLDivElement {
  const box = el(parent, 'div', '', 'margin:0 0 14px;text-align:center');
  box.dataset.pin = ''; // stays put above a scrolling body (footer)
  el(box, 'div', text, `padding-left:7px;font-size:17px;letter-spacing:7px;color:${BRIGHT}`); // (the padding is the letter-spacing, which trails the last letter: without it the words stand half of it left of the middle, the rule under them)
  const rule = el(box, 'div', '', 'display:flex;align-items:center;gap:8px;margin:8px 18px 0');
  el(rule, 'span', '', `flex:1;height:1px;background:linear-gradient(90deg,transparent,${ACCENT}77)`);
  el(rule, 'span', '', `width:5px;height:5px;transform:rotate(45deg);border:1px solid ${ACCENT}`);
  el(rule, 'span', '', `flex:1;height:1px;background:linear-gradient(270deg,transparent,${ACCENT}77)`);
  return box;
}

/** `sub`: a smaller line under the choice's name (what a saved slot holds, what a level would change). */
export function button(parent: HTMLElement, text: string, run: () => void, enabled = true, hint = '', sub = ''): HTMLButtonElement {
  const b = el(parent, 'button', text);
  if (sub) el(b, 'span', sub).className = 'sub';
  if (hint) b.dataset.hint = hint;
  b.disabled = !enabled;
  b.addEventListener('click', run);
  return b;
}

/** An interactive action row with clear affordance (subtle hairline + right value or chevron). */
export function actionButton(parent: HTMLElement, text: string, right: string, run: () => void, hint = ''): HTMLButtonElement {
  const b = button(parent, '', run, true, hint);
  b.classList.add('action');
  el(b, 'span', text);
  el(b, 'span', right).className = 'act-right';
  return b;
}

/** A segmented Off | On toggle button (replaces full-width sliders for binary settings). */
export function toggle(parent: HTMLElement, label: string, on: boolean, set: (v: number) => void, offLabel = t('val.off'), onLabel = t('val.on'), hint = ''): HTMLButtonElement {
  let state = on;
  const b = el(parent, 'button');
  b.className = 'toggle';
  b.dataset.toggle = '';
  if (hint) b.dataset.hint = hint;
  el(b, 'span', label);
  const seg = el(b, 'span');
  seg.className = 'seg';
  const a = el(seg, 'i', offLabel);
  const c = el(seg, 'i', onLabel);
  const sync = (): void => {
    a.classList.toggle('on', !state);
    c.classList.toggle('on', state);
    b.setAttribute('aria-pressed', String(state));
  };
  sync();
  const flip = (): void => {
    state = !state;
    sync();
    set(state ? 1 : 0);
  };
  b.addEventListener('click', flip);
  return b;
}

/**
 * A choice that may not be taken now (round 38: a line that was disabled could not be reached, so what it was,
 * and why it could not be taken, could not be read): it stays a line to choose, dimmed, and choosing it says
 * `why` in the page's foot instead of doing anything. `hint` is what the foot says while it is the chosen line.
 */
export function option(parent: HTMLElement, text: string, run: () => void, ok: boolean, why: string, hint = '', sub = ''): HTMLButtonElement {
  const b = button(parent, text, () => (ok ? run() : void (b.closest('[data-menu]')?.querySelector('.hint') as HTMLElement | null)?.replaceChildren(why)), true, hint, sub);
  if (!ok) b.style.opacity = '.65';
  return b;
}

/** A labelled range slider showing its value through `show`, with a subtle tick mark at the default value when present. */
export function slider(parent: HTMLElement, label: string, [min, max, step, def]: readonly number[], value: number, set: (v: number) => void, show: (v: number) => string, hint = ''): HTMLInputElement {
  const row = el(parent, 'label');
  if (hint) row.dataset.hint = hint;
  el(row, 'span', label);
  const wrap = el(row, 'span');
  wrap.className = 'track-wrap';
  if (def !== undefined && def > min && def < max) {
    const tick = el(wrap, 'span', '', `left:${(((def - min) / (max - min || 1)) * 100).toFixed(1)}%`);
    tick.className = 'def-tick';
  }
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

/** A row of tabs under a page's title: the one open is lit; choosing another calls `pick`. PageUp and PageDown (the bumpers) step along them. */
export function tabs(parent: HTMLElement, names: readonly string[], open: number, pick: (i: number) => void, page: Page): void {
  const go = (i: number): void => {
    tabbedAt = performance.now(); // the page drawn next comes in by its body only
    menuSound('tab');
    pick(i);
  };
  const row = el(parent, 'div', '', `display:flex;justify-content:center;flex-wrap:nowrap;margin:0 0 12px;border-bottom:1px solid;border-image:linear-gradient(90deg,transparent,${ACCENT}33 16%,${ACCENT}33 84%,transparent) 1`);
  row.dataset.pin = '';
  names.forEach((n, i) => button(row, n, () => go(i)).classList.add('tab', ...(i === open ? ['on'] : [])));
  page.tab = (by) => go((open + by + names.length) % names.length);
  queueMicrotask(() => { // the focus rests on the tab that is open, not the first
    const on = row.querySelector<HTMLElement>('.on');
    if (on && (document.activeElement as HTMLElement | null)?.classList.contains('tab')) on.focus({ preventScroll: true });
  });
}

/** A page's foot: a hint line (what the chosen line is: set by `data-hint`), and Back, which goes back when clicked (the keys have their own). A page with neither has no foot at all. Round 49: the line of keys that stood here ("↑ ↓ Choose · Enter Select · Esc Back") is gone: a player knows how to use a menu. */
export function footer(parent: HTMLElement, hint: string, back?: () => void): void {
  const rest = [...parent.children].filter((c) => !c.hasAttribute('data-pin')); // all but the title and tabs scroll between them and the foot
  const body = el(parent, 'div');
  body.className = 'scroll';
  body.append(...rest);
  const more = (): void => void (body.dataset.more = moreAt(body.scrollTop, body.clientHeight, body.scrollHeight)); // the words fade toward an edge with more beyond it
  body.addEventListener('scroll', more, { passive: true });
  new ResizeObserver(more).observe(body);
  if (parent.dataset.body) [body.style.flex, parent.dataset.body] = [`1 1 ${parent.dataset.body}px`, '']; // a page with tabs keeps one height, whichever tab is open (it is a size to start from, not a least: a small window still shrinks it)
  if (!hint && !back && !body.querySelector('[data-hint]')) return; // nothing to say, and nowhere to go back to (the pause menu)
  const line = el(parent, 'div', hint, `margin-top:12px;padding-top:8px;border-top:1px solid;border-image:linear-gradient(90deg,transparent,${ACCENT}33 16%,${ACCENT}33 84%,transparent) 1`);
  line.className = 'hint';
  line.dataset.def = hint; // what it says when the chosen line has nothing of its own to say
  if (!hint && !body.querySelector('[data-hint]')) [line.className, line.style.minHeight] = ['', '0']; // nothing to say (a list of tomes): no room kept for it
  if (!back) return;
  const row = el(parent, 'div', '', `display:flex;justify-content:center;gap:20px;white-space:nowrap;margin-top:8px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${INK}8c`);
  const s = el(row, 'span', t('keys.back'));
  [s.style.cursor, s.onclick] = ['pointer', back]; // the mouse's way back: a click on it (it is not a choice for the keys)
}

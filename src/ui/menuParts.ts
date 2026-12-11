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

/** The menus' three text roles (warm bone neutral ramp) plus one restrained eldritch accent. */
export const BRIGHT = '#ece9e2';
export const INK = '#cbc7bd';
export const MUTED = '#9e988c';
export const ACCENT = '#9078bd';
export const HAIRLINE = 'rgba(236,233,226,.11)';
/** A gift and a price (round 52): what favours the investigator is green, what costs them red. */
export const GOOD = '#8fcf9d';
export const BAD = '#e27f70';
export const EASE = 'cubic-bezier(0.22,1,0.36,1)';
import type { Page } from './menuKit';

export const CSS = `
[data-menu]{user-select:none;scrollbar-width:thin;scrollbar-color:rgba(236,233,226,.22) transparent}
[data-menu] p{user-select:text}
[data-menu] button{position:relative;display:block;width:100%;min-height:36px;margin:0;padding:8px 16px 8px 28px;text-align:left;font:400 15px/1.4 ${SERIF};letter-spacing:.01em;color:${INK};background:transparent;border:none;border-top:1px solid transparent;border-bottom:1px solid transparent;border-radius:4px;cursor:pointer;text-shadow:0 1px 2px rgba(0,0,0,.65);transition:color 140ms ${EASE},background-color 140ms ${EASE},border-color 140ms ${EASE},opacity 140ms ${EASE}}
[data-menu] button::before{content:'';position:absolute;left:12px;top:50%;width:5px;height:5px;margin-top:-3px;border:1px solid ${ACCENT};transform:rotate(45deg) scale(.4);opacity:0;transition:opacity 140ms ${EASE},transform 160ms ${EASE},background-color 140ms ${EASE}}
[data-menu] button[hidden]{display:none}
[data-menu] button:disabled{opacity:.48;cursor:default}
[data-menu] button .sub{display:block;margin-top:2px;font-size:13px;line-height:1.45;letter-spacing:0;color:${MUTED}}
[data-menu] button .chips{display:flex;flex-wrap:wrap;gap:0 12px;margin-top:4px;font-size:13px;line-height:1.4;letter-spacing:0;font-variant-numeric:lining-nums tabular-nums}
[data-menu] .chips .good{color:${GOOD}}
[data-menu] .chips .bad{color:${BAD}}
[data-menu] .chips .dim{color:${MUTED}}
[data-menu] button.priced{padding-right:120px}
[data-menu] button .cost{position:absolute;right:16px;top:50%;transform:translateY(-50%);min-width:44px;padding:2px 4px;border:none;border-bottom:1px solid ${HAIRLINE};background:none;text-align:right;font-size:13px;letter-spacing:.01em;color:${BRIGHT};font-variant-numeric:lining-nums tabular-nums;transition:border-color 140ms ${EASE},color 140ms ${EASE}}
[data-menu] button:focus .cost,[data-menu] button:hover:not(:disabled) .cost{border-bottom-color:${ACCENT};color:${BRIGHT}}
[data-menu] button .cost.no{color:${BAD};border-bottom-color:rgba(226,127,112,.45)}
[data-menu] button .cost.max{border-bottom-color:transparent;color:${MUTED}}
[data-menu] button.quiet{display:inline-block;width:auto;min-height:0;padding:4px 8px;color:${MUTED};text-shadow:0 1px 2px rgba(0,0,0,.75)}
[data-menu] button.quiet::before{display:none}
[data-menu] button.quiet:focus,[data-menu] button.quiet:hover:not(:disabled){outline:none;color:${BRIGHT};background:rgba(236,233,226,.06);border-color:transparent}
[data-menu] button.back-btn{display:inline-flex;align-items:center;justify-content:center;width:auto;min-height:32px;padding:4px 16px;font-size:13px;letter-spacing:.03em;color:${MUTED};border:1px solid transparent;border-radius:4px}
[data-menu] button.back-btn::before{display:none}
[data-menu] button.back-btn:hover,[data-menu] button.back-btn:focus-visible{color:${BRIGHT};background:rgba(236,233,226,.06);border-color:${HAIRLINE}}
[data-menu] button:focus,[data-menu] button:hover:not(:disabled),[data-menu] label:focus-within,[data-menu] label:hover{outline:none;color:${BRIGHT};background:rgba(236,233,226,.06);border-top-color:${HAIRLINE};border-bottom-color:${HAIRLINE}}
[data-menu] button:focus-visible,[data-menu] input[type=range]:focus-visible{outline:1px solid rgba(144,120,189,.55);outline-offset:-1px}
[data-menu] button:focus::before,[data-menu] button:hover:not(:disabled)::before{opacity:1;transform:rotate(45deg) scale(1);background:${ACCENT}}
[data-menu] button.tab{display:inline-flex;align-items:center;width:auto;min-height:36px;flex:0 1 auto;white-space:nowrap;margin:0 4px;padding:8px 12px;font-size:13px;letter-spacing:.02em;color:${MUTED};background:transparent;border:none;border-bottom:2px solid transparent;border-radius:0}
[data-menu] button[data-chip]::before{left:4px}
[data-menu] button.tab::before{display:none}
[data-menu] button.tab.on{color:${BRIGHT};border-bottom-color:${ACCENT}}
[data-menu] button.tab:focus,[data-menu] button.tab:hover:not(:disabled){color:${BRIGHT};background:rgba(236,233,226,.05);border-top-color:transparent}
[data-menu] button.tag{display:inline-flex;align-items:center;justify-content:center;width:auto;min-height:28px;margin:0;padding:4px 12px;font-size:13px;letter-spacing:.02em;border:1px solid rgba(236,233,226,.18);border-radius:4px;text-align:center;color:${INK};background:rgba(16,15,20,.82);box-shadow:inset 0 1px 0 rgba(255,255,255,.08);transition:color 140ms ${EASE},border-color 140ms ${EASE},background-color 140ms ${EASE}}
[data-menu] button.tag:focus,[data-menu] button.tag:hover:not(:disabled){border-color:rgba(236,233,226,.36);color:${BRIGHT};background:rgba(32,30,38,.92)}
[data-menu] button.tag.primary{border-color:${ACCENT};color:${BRIGHT};background:rgba(144,120,189,.18)}
[data-menu] button.tag::before{display:none}
[data-menu] button.action{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 16px 8px 28px}
[data-menu] button.action .act-right{font-size:13px;letter-spacing:.01em;color:${MUTED};white-space:nowrap;transition:color 140ms ${EASE}}
[data-menu] button.action:focus .act-right,[data-menu] button.action:hover:not(:disabled) .act-right{color:${BRIGHT}}
[data-menu] button.toggle{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 16px 8px 28px}
[data-menu] button.toggle .seg{display:inline-flex;gap:12px;font-size:13px;letter-spacing:.01em}
[data-menu] button.toggle .seg i{font-style:normal;padding:2px 2px;color:${MUTED};border-bottom:1.5px solid transparent;transition:border-color 140ms ${EASE},color 140ms ${EASE}}
[data-menu] button.toggle .seg i.on{color:${BRIGHT};border-bottom-color:${ACCENT}}
[data-menu] button .new-dot{display:inline-flex;align-items:center;gap:6px;margin-left:auto;font-size:12px;letter-spacing:.02em;color:${ACCENT}}
[data-menu] button .new-dot::before{content:'';width:4px;height:4px;border-radius:50%;background:${ACCENT}}
[data-menu] .pause button{display:block;width:fit-content;min-width:280px;margin:0 auto;padding:8px 40px;text-align:center}
[data-menu] .pause button::before{left:16px}
[data-menu] .pause button::after{content:'';position:absolute;right:16px;top:50%;width:5px;height:5px;margin-top:-3px;border:1px solid ${ACCENT};transform:rotate(45deg) scale(.4);opacity:0;transition:opacity 140ms ${EASE},transform 160ms ${EASE},background-color 140ms ${EASE}}
[data-menu] .pause button:focus,[data-menu] .pause button:hover:not(:disabled){background:rgba(236,233,226,.06);border-top-color:${HAIRLINE};border-bottom-color:${HAIRLINE}}
[data-menu] .pause button:focus::before,[data-menu] .pause button:hover:not(:disabled)::before,[data-menu] .pause button:focus::after,[data-menu] .pause button:hover:not(:disabled)::after{opacity:1;transform:rotate(45deg) scale(1);background:${ACCENT}}
[data-menu] .pause-stage{position:relative;display:flex;justify-content:space-between;align-items:center;box-sizing:border-box;width:100%;height:100%;padding:clamp(24px,4vh,48px) clamp(32px,6vw,96px);overflow:hidden}
[data-menu] .pause-left{width:min(320px,36vw);max-height:100%;display:flex;flex-direction:column;min-height:0}
[data-menu] .pause-rail{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding:4px 4px 16px 0;scrollbar-width:thin;scrollbar-color:rgba(236,233,226,.22) transparent}
[data-menu] .pause-rail button{display:flex;align-items:center;gap:12px;width:100%;min-width:0;min-height:36px;margin:0;padding:8px 16px 8px 28px;text-align:left;font-size:15px;letter-spacing:.01em;color:${INK}}
[data-menu] .pause-rail button.primary{font-size:18px;letter-spacing:.02em;color:${BRIGHT};padding-top:10px;padding-bottom:10px}
[data-menu] .pause-rail button.secondary{font-size:14px;color:${MUTED};padding-top:8px;padding-bottom:8px}
[data-menu] .pause-rail button::before{left:12px}
[data-menu] .pause-rail button::after{display:none}
[data-menu] .pause-rail button:focus,[data-menu] .pause-rail button:hover:not(:disabled){color:${BRIGHT};background:rgba(236,233,226,.06);border-top-color:${HAIRLINE};border-bottom-color:${HAIRLINE}}
[data-menu] .pause-rail button.exit,[data-menu] .pause button.exit{font-size:14px;color:${MUTED}}
[data-menu] .pause-rail button.exit:focus,[data-menu] .pause-rail button.exit:hover:not(:disabled),[data-menu] .pause button.exit:focus,[data-menu] .pause button.exit:hover:not(:disabled){color:#f0c4ba;background:rgba(226,127,112,.09);border-top-color:rgba(226,127,112,.22);border-bottom-color:rgba(226,127,112,.22)}
[data-menu] .pause-rail button.exit::before,[data-menu] .pause button.exit::after,[data-menu] .pause button.exit::before{border-color:${BAD}}
[data-menu] .pause-rail button.exit:focus::before,[data-menu] .pause-rail button.exit:hover:not(:disabled)::before,[data-menu] .pause button.exit:focus::before,[data-menu] .pause button.exit:hover:not(:disabled)::before,[data-menu] .pause button.exit:focus::after,[data-menu] .pause button.exit:hover:not(:disabled)::after{background:${BAD}}
[data-menu] .pause-ledger{width:min(312px,34vw);max-height:100%;overflow-y:auto;overflow-x:hidden;padding:4px 0 16px;text-align:right;scrollbar-width:thin;scrollbar-color:rgba(236,233,226,.22) transparent}
[data-menu] .sanctuary-split{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(220px,.88fr);gap:24px;align-items:start}
[data-menu] .sanctuary-inspector{position:sticky;top:4px;padding:8px 4px 8px 24px;border-left:1px solid ${HAIRLINE}}
[data-menu] .stat-bar{position:relative;height:4px;border-radius:2px;background:rgba(236,233,226,.09);overflow:hidden;margin-top:4px}
[data-menu] .stat-bar i{position:absolute;top:0;bottom:0;left:0;display:block;border-radius:2px;transition:width 180ms ${EASE}}
[data-menu] .sanctuary-astrolabe{position:absolute;left:0;right:0;top:16px;display:flex;justify-content:center;pointer-events:none;opacity:.12}
[data-menu] .sanctuary-astrolabe svg{display:block}
[data-menu] .sub-row-flex{display:flex;align-items:center;gap:8px}
[data-menu] .ach-row{padding:12px 16px;border-bottom:1px solid ${HAIRLINE}}
@media (max-width:740px){[data-menu] .pause-stage{justify-content:center}[data-menu] .pause-left{width:min(340px,88vw)}[data-menu] .pause-ledger{display:none}[data-menu] .sanctuary-split{grid-template-columns:1fr;gap:16px}[data-menu] .sanctuary-inspector{position:static;padding:12px 4px 4px;border-left:none;border-top:1px solid ${HAIRLINE}}}
@media (prefers-reduced-motion:reduce){[data-menu] button,[data-menu] label,[data-menu] .stat-bar i{transition:none}}
[data-menu] label{box-sizing:border-box;display:flex;gap:12px;align-items:center;min-height:36px;margin:0;padding:8px 16px 8px 28px;border-top:1px solid transparent;border-bottom:1px solid transparent;border-radius:4px;transition:background-color 140ms ${EASE},border-color 140ms ${EASE}}
[data-menu] label>span:first-child{min-width:14ch;text-align:left}
[data-menu] label>span:last-child{min-width:7ch;text-align:right;color:${BRIGHT};font-variant-numeric:lining-nums tabular-nums}
[data-menu] .track-wrap{position:relative;flex:1;display:flex;align-items:center}
[data-menu] .track-wrap .def-tick{position:absolute;top:50%;width:1px;min-width:0;height:8px;margin-top:-4px;background:rgba(236,233,226,.36);pointer-events:none}
[data-menu] input[type=range]{flex:1;-webkit-appearance:none;appearance:none;height:16px;background:transparent;cursor:pointer;position:relative;z-index:1}
[data-menu] input[type=range]::-webkit-slider-runnable-track{height:3px;border-radius:2px;background:linear-gradient(90deg,${ACCENT} var(--fill,50%),rgba(236,233,226,.16) var(--fill,50%))}
[data-menu] input[type=range]::-moz-range-track{height:3px;border-radius:2px;background:rgba(236,233,226,.16)}
[data-menu] input[type=range]::-moz-range-progress{height:3px;border-radius:2px;background:${ACCENT}}
[data-menu] input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:10px;height:10px;margin-top:-3.5px;transform:rotate(45deg);background:#121114;border:1.5px solid ${ACCENT}}
[data-menu] input[type=range]::-moz-range-thumb{width:8px;height:8px;transform:rotate(45deg);border-radius:0;background:#121114;border:1.5px solid ${ACCENT}}
[data-menu] input[type=range]:focus{outline:none}
[data-menu] input[type=range]:focus::-webkit-slider-thumb{background:${ACCENT}}
[data-menu] input[type=range]:focus::-moz-range-thumb{background:${ACCENT}}
[data-menu]:has(>.scroll){display:flex;flex-direction:column;overflow:hidden}
[data-menu]:has(>.scroll)>:not(.scroll){flex:none}
[data-menu] .scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;margin:0 -8px;padding:0 8px;scrollbar-width:thin;scrollbar-color:rgba(236,233,226,.22) transparent}
[data-menu] .scroll::-webkit-scrollbar{width:6px}
[data-menu] .scroll::-webkit-scrollbar-thumb{background:rgba(236,233,226,.22);border-radius:3px}
[data-menu] .scroll[data-more=below]{-webkit-mask-image:linear-gradient(#000 calc(100% - 32px),transparent);mask-image:linear-gradient(#000 calc(100% - 32px),transparent)}
[data-menu] .scroll[data-more=above]{-webkit-mask-image:linear-gradient(transparent,#000 32px);mask-image:linear-gradient(transparent,#000 32px)}
[data-menu] .scroll[data-more=both]{-webkit-mask-image:linear-gradient(transparent,#000 32px,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(transparent,#000 32px,#000 calc(100% - 32px),transparent)}
[data-menu] .hint{min-height:2.8em;padding-bottom:4px;white-space:pre-line;font-size:13px;line-height:1.5;color:${MUTED}}
[data-menu] .hint.why-only{min-height:1.5em;color:${BAD};text-align:center}
[data-menu] .hint.why-only:empty{min-height:0;padding-bottom:0}
[data-menu]::-webkit-scrollbar{width:6px}
[data-menu]::-webkit-scrollbar-thumb{background:rgba(236,233,226,.22);border-radius:3px}
[data-menu]::-webkit-scrollbar-track{background:transparent}`;

/**
 * A panel's look (round 35): a leaf of an old field journal. A warm near-black ground with a
 * single fine hairline held inside the edge by a second, and nothing else; its choices are plain
 * lines of print, the one chosen marked by a small lozenge and brightened. `alpha` (two hex digits)
 * lets a dialogue's panel show the world through it.
 */
export function frame(alpha = ''): string {
  return `padding:24px 24px 16px;background:#0e0d0c${alpha};border:1px solid ${HAIRLINE};border-radius:8px;box-shadow:0 20px 56px rgba(0,0,0,.78)`;
}

export function el<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '', style = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.textContent = text;
  e.style.cssText = style;
  parent.append(e);
  return e;
}

/** A page's section: quiet sentence-case label over a hairline rule (more space above than below). */
export const heading = (parent: HTMLElement, text: string): HTMLDivElement =>
  el(parent, 'div', text, `margin:20px 0 8px;padding-bottom:4px;letter-spacing:.03em;font-size:12.5px;color:${MUTED};border-bottom:1px solid ${HAIRLINE}`);

/** A page's title: clean heading and a fine hair rule with a small lozenge, no glow. */
export function title(parent: HTMLElement, text: string): HTMLDivElement {
  const box = el(parent, 'div', '', 'margin:0 0 16px;text-align:center');
  box.dataset.pin = ''; // stays put above a scrolling body (footer)
  el(box, 'div', text, `padding-left:.16em;font-size:20px;letter-spacing:.16em;color:${BRIGHT};text-shadow:0 1px 3px rgba(0,0,0,.7)`);
  const rule = el(box, 'div', '', 'display:flex;align-items:center;gap:8px;margin:8px 16px 0');
  el(rule, 'span', '', `flex:1;height:1px;background:linear-gradient(90deg,transparent,${HAIRLINE})`);
  el(rule, 'span', '', `width:5px;height:5px;transform:rotate(45deg);border:1px solid rgba(144,120,189,.65)`);
  el(rule, 'span', '', `flex:1;height:1px;background:linear-gradient(270deg,transparent,${HAIRLINE})`);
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

/** An interactive action row with right-aligned value or chevron, sharing exact list row height. */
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
 * A choice that may not be taken now (round 38): it stays a line to choose, dimmed, and choosing it says
 * `why` in the page's foot instead of doing anything. `hint` is what the foot says while it is the chosen line.
 */
export function option(parent: HTMLElement, text: string, run: () => void, ok: boolean, why: string, hint = '', sub = ''): HTMLButtonElement {
  const b = button(parent, text, () => (ok ? run() : void (b.closest('[data-menu]')?.querySelector('.hint') as HTMLElement | null)?.replaceChildren(why)), true, hint, sub);
  if (why) b.dataset.why = why;
  if (!ok) b.style.opacity = '.64';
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
  const row = el(parent, 'div', '', `display:flex;justify-content:center;flex-wrap:nowrap;margin:0 0 12px;border-bottom:1px solid ${HAIRLINE}`);
  row.dataset.pin = '';
  names.forEach((n, i) => button(row, n, () => go(i)).classList.add('tab', ...(i === open ? ['on'] : [])));
  page.tab = (by) => go((open + by + names.length) % names.length);
  queueMicrotask(() => { // the focus rests on the tab that is open, not the first
    const on = row.querySelector<HTMLElement>('.on');
    if (on && (document.activeElement as HTMLElement | null)?.classList.contains('tab')) on.focus({ preventScroll: true });
  });
}

/** A page's foot: a hint line (what the chosen line is: set by `data-hint`), and a real Back button for the mouse. */
export function footer(parent: HTMLElement, hint: string, back?: () => void): void {
  const rest = [...parent.children].filter((c) => !c.hasAttribute('data-pin')); // all but the title and tabs scroll between them and the foot
  const body = el(parent, 'div');
  body.className = 'scroll';
  body.append(...rest);
  const more = (): void => void (body.dataset.more = moreAt(body.scrollTop, body.clientHeight, body.scrollHeight)); // the words fade toward an edge with more beyond it
  body.addEventListener('scroll', more, { passive: true });
  new ResizeObserver(more).observe(body);
  if (parent.dataset.body) [body.style.flex, parent.dataset.body] = [`1 1 ${parent.dataset.body}px`, '']; // a page with tabs keeps one height, whichever tab is open
  const hasHint = Boolean(hint || body.querySelector('[data-hint]'));
  const hasWhy = Boolean(body.querySelector('[data-why]'));
  if (!hasHint && !hasWhy && !back) return; // nothing to say, and nowhere to go back to (the pause menu)
  const line = el(parent, 'div', hint, `margin-top:12px;padding-top:8px;border-top:1px solid ${HAIRLINE}`);
  line.className = hasHint ? 'hint' : hasWhy ? 'hint why-only' : '';
  line.dataset.def = hint; // what it says when the chosen line has nothing of its own to say
  if (!hasHint && !hasWhy) line.style.minHeight = '0'; // nothing to say (a list of tomes): no room kept for it
  if (!back) return;
  const row = el(parent, 'div', '', 'display:flex;justify-content:center;margin-top:8px');
  const b = el(row, 'button', t('keys.back'));
  b.type = 'button';
  b.tabIndex = -1; // mouse/pointer target; Esc / pad B handles keyboard/pad back
  b.className = 'back-btn';
  b.addEventListener('click', back);
}

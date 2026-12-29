/**
 * Menus (Phase 6): a screen is an overlay with one panel whose page can change. While any screen is
 * open the game hears no key presses. The arrow keys, or a pad's d-pad and left stick, move between
 * the page's buttons and sliders; Enter or Space (pad A) choose; left and right move a slider; Esc
 * (pad B) goes back. With no screen open, the pad's Start calls the `onPadStart` listeners and its
 * Select the `onPadSelect` ones. A page may hear keys and read the pad itself (the map).
 * Round 12: coming back to a page finds the focus where it was left; a page is drawn again when
 * the player picks up the other device, so it names that device's buttons; panels scale with the
 * UI scale (uiScale.ts). Round 17: a long page opens at its top, and scrolls on (the arrows past
 * its last choice, or the pad's right stick).
 */

import { useDevice, onDeviceChange } from '../core/device';
import { PAD_BUTTON, padSwapped } from '../core/padMap';
import { activePad, muteHeldPad, type PadReading } from '../core/pads';
import { SERIF } from './hudKit';
import { reducedMotion } from './menuFx';
import { menuSound } from './menuSounds';
import { CSS, frame, INK, STEP_EVENT, tabJustChanged } from './menuParts';
import { beside, type Way } from './menuSteps';
import { installCursor, menuCursor } from './cursor';
import { attachSkin, SKIN, type Skin } from './menuSkin';
import { typeset } from './typeset';
import { SCALED_LAYER } from './uiScale';

export interface Page {
  build(panel: HTMLElement): void;
  back?: () => void;
  backKeys?: readonly string[]; // keys besides Esc that go back
  keys?: (e: KeyboardEvent) => void; // hears every key pressed while it is open (the map pans and zooms)
  pad?: (pad: PadReading) => void; // reads the pad each frame while it is open
  frame?: (now: number, pad: PadReading | null) => void; // once a frame while it is on top, with the pad in hand if there is one (what is held in a talk: ui/replies.ts)
  moves?: (by: 1 | -1) => void; // it moves a light of its own: the arrows, the D-pad and the stick are handed to it, with the menus' repeat
  tab?: (by: 1 | -1) => void; // Q and E, PageUp and PageDown, or the pad's bumpers: the neighbouring tab
  focus?: number; // the choice the focus begins on when it is first opened (else the first)
  wide?: number; // the panel's most width in px (else 640, a page of a few choices)
  high?: number; // the panel's height in px, kept whatever it holds, so its pages and tabs never jump (else as tall as its words); a small window gives less
  atEnd?: boolean; // it is opened at its end, where its last lines are (else at its beginning)
  full?: boolean; // spans the full viewport (asymmetric editorial pause layout) with zero centered box
  redraw?: () => void; // set by the screen that shows it: draws it again, keeping the focus
}

export interface Screen {
  readonly open: boolean;
  readonly root: HTMLElement; // the whole screen, backdrop and all (the intro fades it out as it ends)
  show(page: Page): void;
  /** The skin's mist stirs and settles, as when a page changes (the intro stirs it between its cards). */
  stir(holdMs?: number): void;
  /** Sends a subtle luminous mist & mote shimmer outward (on level-up, reinforcement, or rest). */
  pulse(): void;
  /** Closes it: the mist rolls off and the words dissolve (unless `instant`, or the player asked for no motion). */
  close(instant?: boolean): void;
  /** Called once the screen has closed (round 29: the Elder Sign's menu lets the investigator rise). */
  onClose?: () => void;
}

interface Entry {
  panel: HTMLElement;
  page: Page;
  since: number; // when the screen opened: a back key in its first moments is the one that opened it
  redraw(): void; // draws its page again, keeping the focus
  tend(): void; // once a frame: the light under the chosen line goes after it
  veils: boolean; // the world is seen through its backdrop, softened
}

const GRACE_MS = 250;
const PAD = PAD_BUTTON;
const STICK = 0.6;
const REPEAT_MS = [380, 110] as const; // a held direction repeats after the first, then every second

const stack: Entry[] = [];
const padStart: (() => void)[] = [];
const padSelect: (() => void)[] = [];
let started = false;

export const menuOpen = (): boolean => stack.length > 0;
/** Whether the world is seen through an open screen's dark: it is softened behind it (2026-12-25: by the picture's last pass, render/present.ts; a filter over the whole window was blurred anew for each frame of the mist above it). */
export const menuVeils = (): boolean => stack.some((e) => e.veils);
const clearWatchers: (() => void)[] = [];
/** Draws the open menu again (a setting revealed behind it: ui/devReveal.ts). */
export const redrawMenu = (): void => stack.at(-1)?.redraw();
/** Once every menu has closed (and none opened in its place): the game is played again (round 39: the mouse is taken back). */
export const onMenusClear = (fn: () => void): void => void clearWatchers.push(fn);
export const onPadStart = (fn: () => void): void => void padStart.push(fn);
/** With no screen open, the pad's Select (Back) calls these (the map). */
export const onPadSelect = (fn: () => void): void => void padSelect.push(fn);
export { muteMenus, setMenuSound } from './menuSounds';

export const BODIES = '.scroll, .pause-rail';
/** What scrolls: the body the chosen line is in (a page in columns has more than one), else the page's first, else the whole panel. */
const scroller = (panel: HTMLElement): HTMLElement => (panel.contains(document.activeElement) ? document.activeElement!.closest<HTMLElement>(BODIES) : null) ?? panel.querySelector<HTMLElement>(BODIES) ?? panel;

/** What the arrows step through: the tab row is one stop (the open tab), the others reached by left and right, or by the mouse. */
const items = (panel: HTMLElement): HTMLElement[] => [...panel.querySelectorAll<HTMLElement>('button:not(:disabled), input')].filter((e) => !e.hidden && (!e.classList.contains('tab') || e.classList.contains('on')));

/** The choice that stands beside the chosen one, `way` from it, or null. */
function neighbour(panel: HTMLElement, way: Way, within: Element = panel): HTMLElement | null {
  const list = items(panel).filter((e) => within.contains(e));
  const at = list.indexOf(document.activeElement as HTMLElement);
  return at < 0 ? null : (list[beside(list.map((e) => e.getBoundingClientRect()), at, way)] ?? null);
}

function focusAt(panel: HTMLElement, i: number, preventScroll = false): void {
  const list = items(panel);
  if (list.length) list[Math.max(0, Math.min(list.length - 1, i))].focus({ preventScroll });
}

/**
 * The next choice up or down; but past the last choice that way, a long page scrolls on before it
 * wraps round (playtest round 17: a pad could not read what lay above Achievements' one button).
 */
function move(panel: HTMLElement, by: number): void {
  const grid = document.activeElement?.closest('[data-grid]'); // cards that stand in rows are walked by their columns, then on past them
  const next = grid && panel.contains(grid) ? neighbour(panel, by < 0 ? 'up' : 'down', grid) : null;
  if (next) return next.focus(), menuSound('move');
  const list = items(panel);
  const i = list.indexOf(document.activeElement as HTMLElement);
  const box = scroller(panel);
  const room = by < 0 ? box.scrollTop : box.scrollHeight - box.clientHeight - box.scrollTop;
  if ((!list.length || (i >= 0 && !list[i + by])) && room > 1) box.scrollBy({ top: by * box.clientHeight * 0.6, behavior: reducedMotion() ? 'auto' : 'smooth' }); // (a page of reading only, the achievements, is scrolled by the arrows)
  else if (list.length) list[i < 0 ? 0 : (i + by + list.length) % list.length].focus();
  else return;
  menuSound('move');
}

/** The light one on: the page's own, or the menus'. */
const step = (top: Entry, by: 1 | -1): void => (top.page.moves ? top.page.moves(by) : move(top.panel, by));

const LIFT = 8; // the most a part is lifted from where it comes to rest, as it comes in (px)
/**
 * What a panel that scrolls, and has no padding of its own, takes (round 49): a page comes in lifted, and a lift that runs
 * past the end of a panel that scrolls is overflow, so a scrollbar came in for the moment it lasted (on a Mac with a mouse,
 * on Windows) and the whole page shifted sideways to make room, and back. Padding at the end takes the lift in.
 */
export const LIFT_ROOM = `padding:${LIFT + 2}px 0`;

/**
 * How a page comes in when the screen is already open (round 38): the page that was there is lifted away (a copy of it
 * dissolves in place, blurring, while the mist stirs) and the new one rises gently out of
 * a little blur, each part a moment after the one above. Pages keep their horizontal position going in and back.
 * A tab changes only the body, in place. Under reduced motion, nothing moves.
 */
function bring(panel: HTMLElement, ghost: HTMLElement | null, tab: boolean): void {
  if (reducedMotion()) return void ghost?.remove();
  const ease = 'cubic-bezier(.16,.84,.3,1)';
  if (ghost) { // the words being left dissolve where they stand, into the mist: a blur and a thinning, a little lifted (round 45: they slid sideways)
    const base = ghost.style.transform === 'none' ? '' : ghost.style.transform;
    ghost.animate([{ opacity: 1, filter: 'blur(0)', transform: `${base} translateY(0)` }, { opacity: 0, filter: 'blur(8px)', transform: `${base} translateY(-5px)` }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => ghost.remove(), 290); // (not by the animation's end: a page changed again in between must not leave a copy behind)
  }
  const parts = tab ? [...panel.querySelectorAll<HTMLElement>(':scope > .scroll, :scope > .sanctuary-split')] : [...panel.children].filter((c): c is HTMLElement => c instanceof HTMLElement);
  parts.forEach((part, i) => {
    if (part.classList.contains('pause-stage')) return; // pauseMenu.ts reveals its own rail & ledger via staggerReveal without full-viewport blur hitch
    const endOpacity = parseFloat(getComputedStyle(part).opacity);
    const toOpacity = Number.isFinite(endOpacity) ? endOpacity : 1;
    part.animate(
      [{ opacity: 0, filter: 'blur(7px)', transform: `translateY(${tab ? LIFT : LIFT - 2}px)` }, { opacity: toOpacity, filter: 'blur(0)', transform: 'none' }],
      { duration: tab ? 180 : 360, delay: tab ? 0 : 95 + Math.min(i, 6) * 38, easing: ease, fill: 'backwards' }, // each part gathers a moment after the one above, as the old words are going
    );
  });
}

/** A still copy of the panel as it stands, laid over it (it cannot be pressed): the page that is being left. */
function leave(layer: HTMLElement, panel: HTMLElement): HTMLElement {
  const ghost = panel.cloneNode(true) as HTMLElement;
  ghost.dataset.ghost = ''; // (it keeps the menu's look: it is the same page, still)
  ghost.inert = true;
  ghost.style.pointerEvents = 'none';
  const size = getComputedStyle(panel);
  ghost.style.width = size.width;
  ghost.style.height = size.height;
  ghost.style.overflow = 'hidden';
  ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  layer.append(ghost);
  // Cloning does not keep the scroll positions: the fading words must stay where the player left them.
  const original = [panel, ...panel.querySelectorAll<HTMLElement>('*')];
  [ghost, ...ghost.querySelectorAll<HTMLElement>('*')].forEach((copy, i) => {
    copy.scrollLeft = original[i].scrollLeft;
    copy.scrollTop = original[i].scrollTop;
  });
  // Nor does it copy what is drawn on a canvas: the pictures go with the words.
  const drawn = panel.querySelectorAll('canvas');
  ghost.querySelectorAll('canvas').forEach((copy, i) => drawn[i]?.width && copy.getContext('2d')?.drawImage(drawn[i], 0, 0));
  // Freeze spinning astrolabe rings at their current rotation so the fading ghost does not snap back to 0deg.
  const astroSel = '.sanctuary-astrolabe .astro-spin, .sanctuary-astrolabe .astro-spin-rev';
  const srcAstro = panel.querySelectorAll<SVGElement>(astroSel);
  ghost.querySelectorAll<SVGElement>(astroSel).forEach((copy, i) => {
    if (srcAstro[i]) [copy.style.animation, copy.style.transform] = ['none', getComputedStyle(srcAstro[i]).transform];
  });
  return ghost;
}

/** The leaf at the right, where it is longer than it shows (a creature's page, large text), or null. */
function longLeaf(panel: HTMLElement): HTMLElement | null {
  const leaf = panel.querySelector<HTMLElement>('[data-reads]');
  return leaf && leaf.scrollHeight > leaf.clientHeight + 4 ? leaf : null;
}

/** The right stick turns the leaf at the right where that is longer than it shows (a page being read), else the list. */
function readOn(panel: HTMLElement, by: number): void {
  (longLeaf(panel) ?? scroller(panel)).scrollTop += by;
}

function back(top: Entry): void {
  if (performance.now() - top.since > GRACE_MS && top.page.back) {
    menuSound('back');
    top.page.back();
  }
}

/** Left and Right: the tab beside, a value's next, or the choice that stands there; with none there, a long leaf is read on, or back. Whether they did anything. */
function nudge(by: 1 | -1, top: Entry): boolean {
  const el = document.activeElement;
  if (!(el instanceof HTMLElement) || !top.panel.contains(el)) return false;
  if (el.classList.contains('tab')) return top.page.tab?.(by), true; // on the tab row, sideways changes the tab
  if (el.dataset.step !== undefined) return el.dispatchEvent(new CustomEvent(STEP_EVENT, { detail: by })), true;
  if (el instanceof HTMLInputElement && el.type === 'range') {
    if (by > 0) el.stepUp();
    else el.stepDown();
    return el.dispatchEvent(new Event('input', { bubbles: true })), true;
  }
  const next = neighbour(top.panel, by < 0 ? 'left' : 'right');
  if (!next) {
    const leaf = longLeaf(top.panel);
    leaf?.scrollBy({ top: by * leaf.clientHeight * 0.6, behavior: reducedMotion() ? 'auto' : 'smooth' });
    return Boolean(leaf);
  }
  next.focus();
  menuSound('move');
  return true;
}

/** The keys that step along a page's tabs: Q and E, as they turn the map's realms. */
const TAB_KEYS = new Map<string, 1 | -1>([['KeyQ', -1], ['PageUp', -1], ['KeyE', 1], ['PageDown', 1]]);

/** Keys: capture phase, so the game's own listeners never hear a key pressed in a menu. */
function onKey(e: KeyboardEvent): void {
  const top = stack.at(-1);
  if (!top) return;
  useDevice('keys');
  // A text field opts into native editing. It stops bubbling at the field, so the
  // game never hears the keys, while the browser can still handle input and IME.
  if (e.target instanceof HTMLInputElement && e.target.dataset.menuText !== undefined && e.code !== 'Escape' && !top.page.backKeys?.includes(e.code)) return;
  e.stopImmediatePropagation();
  const [page, stopped] = [top.page, e.defaultPrevented];
  page.keys?.(e);
  if (top.page !== page || (e.defaultPrevented && !stopped)) return; // (the page has taken the key itself: one it waited for, or one that turned it)
  if (e.code === 'Escape' || top.page.backKeys?.includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) back(top);
  } else if (page.tab && !e.repeat && TAB_KEYS.has(e.code) && (e.code.startsWith('Page') || !page.backKeys?.some((k) => TAB_KEYS.has(k)))) { // (never one of the two where the other leaves: E at an Elder Sign)
    e.preventDefault();
    page.tab(TAB_KEYS.get(e.code)!);
  } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    const on = document.activeElement;
    if (on instanceof HTMLInputElement) return; // (a slider takes the arrows itself, held or not)
    e.preventDefault();
    if (!e.repeat) nudge(e.code === 'ArrowLeft' ? -1 : 1, top);
  } else if (e.code === 'ArrowDown' || e.code === 'ArrowUp' || e.code === 'Tab') {
    e.preventDefault();
    step(top, e.code === 'ArrowUp' || (e.code === 'Tab' && e.shiftKey) ? -1 : 1);
  }
}

let prev = new Set<number>();
let swapWas = false; // whether A and B were exchanged at the last look (Settings › Controls)
let held = 0; // the direction held: -1 up, 1 down, 0 none
let repeatAt = 0;

function pollPad(now: number): void {
  const pad = activePad();
  const down = new Set<number>();
  pad?.buttons.forEach((b, i) => (b.pressed || b.value > 0.5) && down.add(i));
  const [lx, ly] = [pad?.axes[0] ?? 0, pad?.axes[1] ?? 0];
  if (padSwapped() !== swapWas) [swapWas, prev] = [padSwapped(), new Set(down)]; // the A that turned the exchange on or off is still held, and now reads as the other button: it is not a press of it
  const edge = (i: number): boolean => down.has(i) && !prev.has(i);
  if ([...down].some((i) => !prev.has(i)) || Math.abs(lx) > STICK || Math.abs(ly) > STICK) useDevice('pad');
  const top = stack.at(-1);
  top?.tend();
  if (top) {
    const dir = down.has(PAD.up) || ly < -STICK ? -1 : down.has(PAD.down) || ly > STICK ? 1 : 0;
    if (dir !== held || (dir && now >= repeatAt)) {
      if (dir) step(top, dir);
      repeatAt = now + REPEAT_MS[dir === held ? 1 : 0];
      held = dir;
    }
    const ry = pad?.axes[3] ?? 0; // the right stick scrolls a long page
    if (Math.abs(ry) > STICK) readOn(top.panel, ry * 14);
    if (edge(PAD.lb)) top.page.tab?.(-1);
    if (edge(PAD.rb)) top.page.tab?.(1);
    if (edge(PAD.left) || (lx < -STICK && !prev.has(-1))) nudge(-1, top);
    if (edge(PAD.right) || (lx > STICK && !prev.has(-2))) nudge(1, top);
    if (edge(PAD.a)) {
      const el = document.activeElement;
      if (el instanceof HTMLButtonElement && top.panel.contains(el)) el.click();
      else focusAt(top.panel, 0);
    }
    if (edge(PAD.b) || edge(PAD.start) || edge(PAD.select)) back(top);
    if (pad) top.page.pad?.(pad);
    if (stack.at(-1) === top) top.page.frame?.(now, pad); // (not of one that has just been left)
  } else if (edge(PAD.start)) for (const fn of padStart) fn();
  else if (edge(PAD.select)) for (const fn of padSelect) fn();
  if (lx < -STICK) down.add(-1); // stick sideways, latched like a button
  if (lx > STICK) down.add(-2);
  prev = down;
  requestAnimationFrame(pollPad);
}

interface Light {
  /** The chosen line's light goes to it (or out, where the line has its own). */
  follow(): void;
  /** The page has been drawn anew: the light stands where it stood, and goes on from there. */
  renew(): void;
  /** Once a frame while the screen is open: goes after a line that has moved of itself (a picture above it has come in, a font). */
  tend(): void;
}

/**
 * The light under the chosen line (2026-12-23): one light a panel, that glides from line to line in the body they are in, and stays where it was
 * when a page is drawn again. A tab, a card and a small button light themselves.
 */
function createLight(panel: HTMLElement): Light {
  const light = document.createElement('i');
  light.className = 'glide';
  let home: HTMLElement | null = null;
  let [under, stood]: [HTMLElement | null, string] = [null, '']; // the line it lies under, and where that stood
  const where = (e: HTMLElement): string => `${e.offsetTop},${e.offsetLeft},${e.offsetWidth},${e.offsetHeight}`;
  const lay = (): void => {
    const on = document.activeElement as HTMLElement | null;
    const line = on && panel.contains(on) ? (on.closest<HTMLElement>('[data-row]') ?? (on.matches('.tab,.tag,.quiet,.card,.tile,.rise') ? null : (on.closest<HTMLElement>('label') ?? (on.matches('button') ? on : null)))) : null;
    under = line;
    if (!line) return light.classList.remove('on');
    stood = where(line);
    const body = line.closest<HTMLElement>(`${BODIES}, .pause, [data-lit]`) ?? panel;
    const [a, b] = [line.getBoundingClientRect(), body.getBoundingClientRect()];
    const k = body.offsetWidth ? b.width / body.offsetWidth : 1; // the UI's scale: what is measured on the screen, in the layer's own pixels
    if (!a.width || !k) return light.classList.remove('on');
    const moved = home === body && light.parentElement === body && light.classList.contains('on');
    if (light.parentElement !== body) body.prepend(light);
    home = body;
    const { m41: aside, m42: down } = new DOMMatrixReadOnly(getComputedStyle(line).transform); // (a line leans out a little as it is chosen, or is still coming in: the light lies where it rests)
    if (!moved) light.style.transition = 'opacity .18s ease';
    light.style.transform = `translate(${((a.left - b.left) / k - aside + body.scrollLeft - body.clientLeft).toFixed(1)}px,${((a.top - b.top) / k - down + body.scrollTop - body.clientTop).toFixed(1)}px)`;
    light.style.width = `${(a.width / k).toFixed(1)}px`;
    light.style.height = `${(a.height / k).toFixed(1)}px`;
    light.className = `glide on${body.classList.contains('pause') || body.dataset.lit === 'mid' ? ' mid' : ''}${line.classList.contains('exit') ? ' ash' : ''}`;
    if (!moved) requestAnimationFrame(() => (light.style.transition = ''));
  };
  return {
    follow: lay,
    renew() {
      const was = light.style.cssText;
      lay();
      if (light.classList.contains('on') && was && !reducedMotion()) light.animate?.([{ opacity: 0.35 }, { opacity: 1 }], { duration: 160 });
    },
    tend: () => void (under?.isConnected && where(under) !== stood && lay()),
  };
}

function startOnce(): void {
  if (started) return;
  started = true;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  addEventListener('keydown', onKey, true);
  addEventListener('pointerdown', () => useDevice('keys'), true);
  installCursor();
  onDeviceChange(() => stack.at(-1)?.redraw()); // name the new device's buttons
  requestAnimationFrame(pollPad);
}

/** A screen at stacking level `z`; `panelCss` places and styles its panel. `keepLock`: the mouse stays captured while it is open (a talk, which is read and answered by key: round 31, so leaving one needs no click to look about again). `look`: another skin for a standard panel (a note's burnt paper). */
export function createScreen(z: number, backdrop = '#050508c8', panelCss?: string, scaled = true, keepLock = false, look?: Skin): Screen {
  const custom = panelCss !== undefined;
  const skin = look ?? (!custom && scaled ? SKIN : null); // the standard panel takes the menus' skin (menuSkin.ts); one with its own look does not
  const defaultWidth = scaled ? 'min(640px,92%)' : 'min(640px,92vw)';
  const veils = backdrop !== 'transparent' && !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(backdrop); // (an opaque backdrop hides the world, and there is nothing to soften)
  panelCss ??= `left:50%;top:50%;transform:translate(-50%,-50%);box-sizing:border-box;width:min(640px,92vw);max-height:${skin ? (skin.maxVh ?? 95) : 90}vh;overflow:auto;${skin ? `padding:${skin.pad}` : frame()}`;
  startOnce();
  const root = document.createElement('div');
  root.style.cssText = `position:fixed;inset:0;display:none;z-index:${z};background:${backdrop};font:400 16px/1.5 ${SERIF};font-synthesis:none;font-variant-numeric:lining-nums tabular-nums;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;font-kerning:normal;color:${INK}`;
  const layer = document.createElement('div'); // the panel's world, scaled with the UI (its vw and vh become shares of it)
  layer.style.cssText = `${scaled ? SCALED_LAYER : 'position:absolute;inset:0'};container:menu / size`; // (a panel is laid out by the room it has: ui/menuCss.ts)
  const panel = document.createElement('div');
  panel.style.cssText = `position:absolute;${scaled ? panelCss.replace(/(\d+)v[wh]/g, '$1%') : panelCss}`;
  panel.dataset.menu = '';
  layer.append(panel);
  const skinned = skin ? attachSkin(layer, panel, skin) : null;
  const light = createLight(panel);
  root.append(layer);
  document.body.append(root);
  let entry: Entry | null = null;
  const memory = new Map<Page, number>(); // where the focus was on each page left while the screen stays open
  const focused = (): number => items(panel).indexOf(document.activeElement as HTMLElement);
  // Keep mouse hover and keyboard focus unified on non-tab buttons so two items never light up at once.
  panel.addEventListener('pointerover', (e) => {
    const hit = (e.target as HTMLElement).closest?.<HTMLElement>('button:not(:disabled), input[type=range]');
    if (!hit || hit.classList.contains('tab') || document.activeElement === hit) return;
    if (panel.contains(hit)) hit.focus({ preventScroll: true });
  });
  // A choice that rebuilds the page keeps the focus where it was.
  panel.addEventListener('click', (e) => {
    const hit = (e.target as HTMLElement).closest?.('button, input');
    const i = items(panel).indexOf(hit as HTMLElement); // (a click on a choice's smaller line is a click on the choice)
    if (hit && !hit.classList.contains('tab') && hit.getAttribute('type') !== 'range') menuSound('choose'); // (a tab and a slider have their own: ui/menuParts.ts)
    queueMicrotask(() => entry && i >= 0 && !panel.contains(document.activeElement) && focusAt(panel, i));
  });
  new ResizeObserver(() => entry && light.follow()).observe(panel);
  panel.addEventListener('focusout', () => queueMicrotask(() => entry && light.follow()));
  panel.addEventListener('focusin', () => { // what the chosen line is, said in the page's hint
    light.follow();
    const out = panel.querySelector<HTMLElement>('.hint');
    out?.classList.remove('refused');
    const on = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-hint]');
    if (out) out.textContent = typeset(on ? (on.dataset.hint ?? '') : (out.dataset.def ?? ''));
  });
  /** The screen as it stands open: let the closing fade go (it ends, or the screen is opened again), and `hide` it. */
  const unfade = (hide: boolean): void => {
    root.inert = false;
    root.style.pointerEvents = '';
    root.style.transition = '';
    root.style.backgroundColor = backdrop;
    if (hide) {
      root.style.display = 'none';
      skinned?.close();
    }
  };
  const self: Screen = {
    get open() {
      return entry !== null;
    },
    root,
    stir: (holdMs) => skinned?.stir(holdMs),
    pulse: () => skinned?.pulse(),
    show(page) {
      const same = entry?.page === page;
      const fresh = !same && !memory.has(page); // a page first opened is read from its top
      const at = same ? focused() : (memory.get(page) ?? page.focus ?? 0);
      if (entry && !same) memory.set(entry.page, Math.max(0, focused()));
      page.redraw = () => void (entry?.page === page && self.show(page));
      const tabbed = tabJustChanged();
      const change = entry !== null && !same && !tabbed;
      const ghost = change ? leave(layer, panel) : null; // the page being left, to drift away over the new one
      if (!custom) {
        if (page.full) {
          panel.dataset.full = '';
          Object.assign(panel.style, { left: '0', top: '0', transform: 'none', width: '100%', height: '100%', maxHeight: 'none', padding: '0', overflow: 'hidden' });
        } else {
          delete panel.dataset.full;
          Object.assign(panel.style, {
            left: '50%',
            top: '50%',
            transform: 'translate(-50%,-50%)',
            width: page.wide ? `min(${page.wide}px,${scaled ? '96%' : '96vw'})` : defaultWidth,
            height: page.high ? `min(${page.high}px,${scaled ? '97%' : '97vh'})` : '',
            maxHeight: `${skin ? (skin.maxVh ?? 97) : 92}${scaled ? '%' : 'vh'}`,
            padding: skin ? skin.pad : '',
            overflow: 'auto',
          });
        }
      }
      panel.replaceChildren();
      page.build(panel);
      if (entry) skinned?.fit();
      if (entry) light.renew();
      if (entry && (!same || tabbed)) bring(panel, ghost, tabbed); // another page, or another tab: it comes in (round 38)
      if (change) skinned?.stir(); // (the mist drifts a little; it does not brighten)
      root.style.display = 'block';
      if (entry) entry.page = page;
      else {
        unfade(false);
        skinned?.open();
        menuSound('open');
        const redraw = (): void => void (entry && self.show(entry.page));
        stack.push((entry = { panel, page, since: performance.now(), redraw, tend: light.tend, veils }));
        menuCursor(true);
      }
      if (!keepLock) document.exitPointerLock?.();
      focusAt(panel, Math.max(0, at), fresh);
      if (fresh) scroller(panel).scrollTop = page.atEnd ? scroller(panel).scrollHeight : 0;
    },
    close(instant = false) {
      if (!entry) return;
      menuSound('close');
      memory.clear();
      stack.splice(stack.indexOf(entry), 1);
      entry = null;
      if (skinned && !instant && !reducedMotion()) { // it goes the way it came (round 45), over the game that is already let back in
        root.inert = true;
        root.style.pointerEvents = 'none';
        root.style.transition = 'background-color 560ms ease';
        root.style.backgroundColor = 'transparent';
        skinned.fade(() => unfade(true));
      } else unfade(true);
      if (!stack.length) {
        muteHeldPad(); // the B or A that closed it is not a dodge or a word
        menuCursor(false);
        queueMicrotask(() => stack.length === 0 && clearWatchers.forEach((fn) => fn())); // (a menu opened in the same breath, as the map is from the pause menu, is no return to the game)
      }
      (document.activeElement as HTMLElement | null)?.blur?.();
      self.onClose?.();
    },
  };
  return self;
}

export { ACCENT, actionButton, button, el, footer, frame, heading, option, slider, tabs, title, toggle } from './menuParts';

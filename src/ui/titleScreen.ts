/**
 * The main menu (Phase 6): the name and its lines in black water (2026-12-28: ui/deep.ts, docs/TITLE.md), Continue (when the slot in use holds a
 * save), New game (in a slot chosen, asking before one is overwritten), Load (round 12: three slots, each a card with the ground it was left on),
 * Settings and Credits. Nothing of it shows before all is ready (titleFlow.ts). Then, by itself or on the first key press, click or pad button
 * (what lets a browser play the title's theme), the seventy lights are thrown out of the sign to the letters, which take fire as they come, and the menu
 * gathers under them a line at a time (2026-11-27), close behind the name (2026-12-30; a press before that hurries it, and is not lost). What hangs in the
 * water is quiet behind the words; where it is an eye it looks at the pointer and the chosen line, whose light beats with its heart. A choice
 * begins the dream: the words drift up and are gone as we sink.
 */

import { slotParts, type SlotLine } from './titleSlots';
import { t } from '../core/i18n';
import type { Key } from '../data/lang';
import { DIFFICULTY_IDS, type DifficultyId } from '../data/tuning';
import { BONE, SERIF } from './hudKit';
import { SCALED_LAYER, uiScale } from './uiScale';
import { creditsPage } from './credits';
import { saveNow } from './autosave';
import type { Deep } from './deep';
import { desktop } from './desktop';
import { reducedMotion } from './menuFx';
import { watchPointer } from './pointerWatch';
import { button, createScreen, el, footer, LIFT_ROOM, title, type Page } from './menuKit';
import { box } from './menuParts';
import { glow } from '../render/deep/score';
import { wordmark } from './logo';
import { titlePulse } from './titlePulse';
import { SIGNS } from './signs';
import { listenForWake } from './titleWake';
import { EDITION } from '../data/edition';
import { settingsPage } from './menuPages';
import type { SettingId, Settings } from './settings';

export interface TitleOptions {
  deep: Deep; // the water it stands in
  slots(): (SlotLine | null)[]; // each slot's line, null when empty (titleSlots.ts)
  active: number; // the slot in use
  useSlot(slot: number): void;
  /** The night before the Court (nightOffer.ts): whether a slot has one to go back to, and that done; false where it could not be. */
  night: { offered(slot: number): boolean; back(slot: number): boolean };
  settings: Settings;
  change(id: SettingId, v: number): void;
  saveKeys?: () => void; // keeps the keyboard's layout when rebound
  /** Resolves when all is ready and the sign is whole: from then on a key press or a click opens the title. */
  stands: Promise<unknown>;
  /** Resolves when it may open without one (its theme sounds, or need not). */
  byItself: Promise<void>;
  /** The title opens: its first key press or click, or by itself. */
  open(): void;
  start(fresh: boolean, close: () => void, difficulty?: DifficultyId): void;
}

/** The menu's lines come in one after another as it opens (ms): the first after `first`, as the middle of the name is alight, each `each` later, over `rise`; or, hurried by a press, all of them in what is left within `hurried`. */
const LINES = { first: 1150, each: 75, rise: 620, hurried: 260 };
/** No line is taken before it can be read (ms after the opening): the key that opened the title, struck twice, is not a choice. */
const READABLE = LINES.first + LINES.rise * 0.35;
/** As the dream begins the words are left above us with all else, and are gone before the last of the light is: over so long (ms), and so far up (percent of the window's height). */
const LEAVES = { name: [900, 17], menu: [700, 9] } as const;

/**
 * How far down the middle of the name stands, in the room over a menu that begins `menuTop` from the top, `half` the name's height (2026-12-28,
 * asked for: it stood too high): a little under the middle of that room, nearer the menu than the window's edge, so that the two read as one
 * thing in the water; clear of the menu, and never out of the window.
 */
export const nameAt = (menuTop: number, half: number): number => Math.max(half + 8, Math.min(menuTop * 0.62, menuTop - half - 14));

export function showTitle(o: TitleOptions): void {
  const { deep } = o;
  const screen = createScreen(5, 'transparent', 'left:50%;top:66%;transform:translate(-50%,-50%);box-sizing:border-box;overflow-x:hidden;overflow-y:auto;' + LIFT_ROOM); // the menu stands in the lower half; the name has the upper (round 38)
  const panel = screen.root.querySelector<HTMLElement>('[data-menu]')!;
  const logo = wordmark(); // the name cut in stone (round 20), made once
  // The name: a layer of its own over the upper half, standing in the room over the menu (`settle`), so each page of the menu below can stand where it likes.
  const head = document.createElement('div');
  head.style.cssText = `position:fixed;inset:0;z-index:6;pointer-events:none;opacity:0;transition:opacity .9s ease-out;font:14px/1.45 ${SERIF};color:${BONE}`;
  const headLayer = el(head, 'div', '', SCALED_LAYER);
  const headBox = el(headLayer, 'div', '', 'position:absolute;left:0;right:0;top:29%;transform:translateY(-50%);text-align:center');
  headBox.append(logo.canvas);
  if (EDITION === 'demo') el(headBox, 'div', t('demo.tag'), `margin-top:6px;padding-left:9px;font-size:13px;letter-spacing:9px;color:${BONE}99`); // under the name, the demo says it is one (round 56)
  document.body.append(head);
  /** The name stands in the room over the menu, whatever lines that has (a saved game adds Continue and Load: `nameAt`); in a window too small for both at their size it is drawn smaller to fit (round 49). The water is told where both are. */
  let settled = false;
  let named = false; // the name shows over the page that is open
  const settle = (): void => {
    if (!panel.offsetHeight) return;
    const menuTop = panel.offsetTop - panel.offsetHeight / 2; // (the panel is centred on its top by a translate)
    const room = Math.max(48, menuTop - 24); // a margin above and below the name
    logo.canvas.style.maxWidth = `min(94%, ${(room * logo.canvas.width) / logo.canvas.height}px)`; // (its height follows its width)
    const half = headBox.offsetHeight / 2;
    const middle = nameAt(menuTop, half);
    headBox.style.top = `${middle}px`;
    if (!settled) [settled, headBox.style.transition] = [true, 'top .45s ease']; // (it glides as the page changes, but not as it first stands)
    const [k, { offsetLeft, offsetTop, offsetWidth, offsetHeight }] = [uiScale(), logo.canvas];
    deep.place(named ? new DOMRect(offsetLeft * k, (middle - half + offsetTop) * k, offsetWidth * k, offsetHeight * k) : null, panel.getBoundingClientRect()); // (where the name is gliding to, not where it is on its way)
    look(false);
  };
  /** What hangs in the water looks at the chosen line; a line newly chosen sends a ring out through it. */
  const look = (chosen: boolean): void => {
    const on = document.activeElement;
    if (!on || !panel.contains(on)) return;
    const line = on.getBoundingClientRect();
    deep.lean(line.left + line.width / 2, line.top + line.height / 2, chosen);
  };
  screen.root.addEventListener('focusin', () => look(true));
  const seen = new ResizeObserver(settle); // (the menu's own size changes with each page)
  for (const part of [headLayer, panel]) seen.observe(part);
  const showHead = (on: boolean): void => {
    named = on;
    head.style.opacity = on ? '1' : '0';
  };
  const unwatched = watchPointer((at) => deep.look(at));
  screen.onClose = () => {
    seen.disconnect();
    unwatched();
    head.remove();
  };
  /** The light under the chosen line beats with the heart behind it (ui/lightLook.ts reads `--beat`). */
  let beat = -1;
  const lives = (): void => {
    if (!panel.isConnected) return;
    const beats = titlePulse.beats();
    const now = reducedMotion() ? 0 : Math.round(glow(beats) * 40) / 40;
    if (now !== beat) panel.style.setProperty('--beat', String((beat = now)));
    requestAnimationFrame(lives);
  };
  /** Where a page stands and whether the name shows above it, set as the page is built. A page with a height of its own (the settings, the credits) takes the screen; the title's own lie under the name. */
  const placed = (page: Page, top: string, name: boolean): Page => {
    const build = page.build.bind(page);
    page.build = (p) => {
      Object.assign(p.style, { top, width: `min(${page.wide ?? 560}px,94%)`, height: page.high ? `min(${page.high}px,90%)` : '', maxHeight: page.high ? '90%' : '66%' });
      showHead(name);
      build(p);
    };
    return page;
  };
  /** The words are left above us as we sink, thinning into the water (where nothing is to move, they only thin). */
  const drift = (el: HTMLElement, [ms, up]: readonly [number, number]): void => {
    const [blur, far] = reducedMotion() ? [0, 0] : [9, up];
    const base = getComputedStyle(el).transform;
    const at = base === 'none' ? '' : base;
    el.animate(
      [{ opacity: getComputedStyle(el).opacity, filter: 'blur(0)', transform: `translateY(0) ${at}` }, { opacity: 0, filter: `blur(${blur}px)`, transform: `translateY(-${far}vh) ${at}` }],
      { duration: ms, easing: 'cubic-bezier(.5,.02,.75,.4)', fill: 'forwards' }, // (as fast as the water goes by: render/deep/moment.ts)
    );
  };
  let begun = false;
  const begin = (fresh: boolean, difficulty?: DifficultyId): void => {
    if (begun) return;
    begun = true;
    screen.root.inert = true;
    drift(panel, LEAVES.menu);
    if (named) drift(head, LEAVES.name);
    o.start(fresh, () => screen.close(true), difficulty);
  };
  let awake = false;
  let entering = true; // the menu's first coming, line by line (not when a page goes back to it)
  let readable = Infinity; // when a line may be taken (performance.now())
  const coming: Animation[] = []; // its lines on their way in, and the light under the first
  /** A press before the menu stands is not lost: what is left of its coming is gone in a moment. */
  const hurry = (): void => {
    for (const a of coming.splice(0)) {
      const left = Number(a.effect?.getComputedTiming().endTime ?? 0) - Number(a.currentTime ?? 0);
      if (left > LINES.hurried) a.updatePlaybackRate(left / LINES.hurried);
    }
    readable = Math.min(readable, performance.now() + LINES.hurried * 0.6);
  };
  /** The title opens: the menu is laid out at once, unseen, for the name stands by it, and the lights must know where the letters are. */
  const wake = (): void => {
    if (awake) return;
    awake = true;
    stopListening();
    o.open();
    const at = performance.now();
    readable = at + READABLE;
    const early = (e: Event): void => {
      if (performance.now() >= readable) return screen.root.removeEventListener('click', early, true);
      e.stopImmediatePropagation();
      e.preventDefault();
      hurry();
    };
    screen.root.addEventListener('click', early, true);
    screen.show(main);
    const light = panel.querySelector('.glide')?.animate([{ opacity: 0 }, {}], { duration: LINES.rise, delay: LINES.first, easing: 'ease-out', fill: 'backwards' }); // (the light under the first line comes in with it, not before)
    if (light) coming.push(light);
    settle();
    titlePulse.begin(at);
    lives();
    logo.play(at);
    deep.open(logo.spots(), at);
  };
  let stopListening = (): void => undefined;
  void o.stands.then(() => {
    if (!awake) stopListening = listenForWake(wake);
  });
  void o.byItself.then(wake);
  /** The menu's lines gather one after another, the first time it stands. */
  const gather = (menu: HTMLElement): void => {
    if (!entering) return;
    entering = false;
    const [blur, far] = reducedMotion() ? [0, 0] : [7, 7];
    [...menu.children].forEach((line, i) => coming.push((line as HTMLElement).animate(
      [{ opacity: 0, filter: `blur(${blur}px)`, transform: `translateY(${far}px)` }, { opacity: 1, filter: 'blur(0)', transform: 'none' }],
      { duration: LINES.rise, delay: LINES.first + i * LINES.each, easing: 'cubic-bezier(.2,.7,.25,1)', fill: 'backwards' },
    )));
  };
  const main: Page = placed({
    build(p) {
      const menu = el(p, 'div');
      menu.className = 'pause title-lines';
      const gap = (): void => void box(menu, 'gap'); // the groups are told apart by space
      const lines = o.slots();
      const here = lines[o.active - 1];
      if (here?.loads) button(menu, t('title.continue'), () => begin(false), true, '', here.line).classList.add('primary'); // with where that dream was left (round 38)
      button(menu, t('title.new'), () => screen.show(slotPage('new'))).dataset.titleNewGame = '';
      if (lines.some((l) => l?.loads)) button(menu, t('title.load'), () => screen.show(slotPage('load')));
      gap();
      button(menu, t('menu.settings'), () => screen.show(settingsHere())).classList.add('secondary');
      button(menu, t('menu.credits'), () => screen.show(placed(creditsPage(() => screen.show(main)), '50%', false))).classList.add('secondary');
      if (desktop) { // the desktop shell only (playtest round 12): the way out is dimmer, and light ash-red when chosen
        gap();
        button(menu, t('menu.quit'), () => (saveNow(), void desktop!.quit())).classList.add('exit');
      }
      gather(menu);
    },
  }, '66%', true);
  const settingsHere = (): Page => placed(settingsPage(o.settings, o.change, () => screen.show(main), o.saveKeys, 0), '50%', false);
  const into = (slot: number, fresh: boolean, difficulty?: DifficultyId): void => (o.useSlot(slot), begin(fresh, difficulty));
  /** How hard the dream is: chosen here, once, as a new one begins, and never after (round 38). */
  const difficultyPage = (slot: number): Page => {
    const back = (): void => screen.show(slotPage('new'));
    return placed({
      wide: 1000,
      focus: DIFFICULTY_IDS.indexOf('deep'), // the dream as made
      back,
      build(p) {
        title(p, t('title.deep'), { centre: true, small: true });
        const cards = box(p, 'cards depths');
        for (const id of DIFFICULTY_IDS) {
          const card = button(cards, '', () => into(slot, true, id));
          card.classList.add('card');
          box(card, 'mark', SIGNS[id], 'span');
          box(card, 'name', t(`diff.${id}.name` as Key), 'span');
          box(card, 'sub', t(`diff.${id}.note` as Key), 'span');
        }
        footer(p, t('title.deepNote'), back);
      },
    }, '66%', true);
  };
  /** What a slot holds, as a card: the ground it was left on, its place, how far it has come; an empty one the Elder Sign alone. */
  const card = (parent: HTMLElement, tag: 'button' | 'div', line: SlotLine | null, slot: number): HTMLElement => {
    const [name, held] = slotParts(t('title.slot', { n: slot, line: line?.line ?? t('title.empty') }), true);
    const [place, ...facts] = held.split('  ·  ');
    const c = box(parent, line ? 'card slot' : 'card slot empty', '', tag);
    const view = box(c, 'view', line?.view ? '' : SIGNS.elder, 'span');
    if (line?.view) view.style.backgroundImage = `url("${line.view}")`;
    box(c, 'kicker', name, 'span');
    box(c, 'name', line && !line.loads ? '' : place, 'span');
    box(c, 'sub', line && !line.loads ? held : facts.join('  ·  '), 'span');
    return c;
  };
  /** The slots: to load one, or to begin a new game in one (a full one is asked about first). */
  const slotPage = (to: 'new' | 'load'): Page => {
    const back = (): void => screen.show(main);
    return placed({
      wide: 1000,
      back,
      build(p) {
        title(p, t(to === 'new' ? 'title.newSlot' : 'title.loadSlot'), { centre: true, small: true });
        const cards = box(p, 'cards');
        o.slots().forEach((line, k) => {
          const slot = k + 1;
          const b = card(cards, 'button', line, slot) as HTMLButtonElement;
          b.disabled = to === 'load' && !line?.loads;
          b.onclick = () => (to === 'load' ? into(slot, false) : screen.show(line ? confirm(slot) : difficultyPage(slot)));
        });
        const nights = __DEMO__ || to === 'new' ? [] : o.slots().map((_, k) => k + 1).filter((slot) => o.night.offered(slot));
        if (nights.length) {
          const list = box(p, 'pause');
          for (const slot of nights) button(list, t('title.night', { slot }), () => screen.show(nightPage(slot)));
        }
        footer(p, '', back);
      },
    }, '66%', true);
  };
  /** A slot put back to the night before the Court, once asked: what it holds now is not kept. */
  const nightPage = (slot: number): Page => {
    const back = (): void => screen.show(slotPage('load'));
    let failed = false;
    const page: Page = placed({
      wide: 760,
      back,
      build(p) {
        title(p, t('end.nightTitle'), { centre: true, small: true });
        const both = box(p, 'anew');
        card(both, 'div', o.slots()[slot - 1] ?? null, slot);
        const ask = box(both, 'pause');
        box(ask, failed ? 'prose warn' : 'prose', t(failed ? 'end.nightStorage' : 'title.nightLine', { slot }));
        button(ask, t('title.no'), back);
        button(ask, t('end.nightButton'), () => {
          failed = !o.night.back(slot);
          if (failed) screen.show(page);
          else into(slot, false);
        }).classList.add('exit');
      },
    }, '66%', true);
    return page;
  };
  const confirm = (slot: number): Page => {
    const back = (): void => screen.show(slotPage('new'));
    return placed({
      wide: 760,
      back,
      build(p) {
        title(p, t('title.anew'), { centre: true, small: true });
        const both = box(p, 'anew');
        card(both, 'div', o.slots()[slot - 1] ?? null, slot);
        const ask = box(both, 'pause');
        box(ask, 'prose', t('title.anewNote', { slot }));
        button(ask, t('title.no'), back);
        button(ask, t('title.yes'), () => screen.show(difficultyPage(slot))).classList.add('exit');
      },
    }, '66%', true);
  };
}

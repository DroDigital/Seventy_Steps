/**
 * The main menu (Phase 6): the name and its lines over black, the veil's purple haunting the edges
 * (playtest round 8), then Continue (when the slot in use holds a save), New game (in a slot chosen,
 * asking before one is overwritten), Load (round 12: three slots, each a card with the ground it was left on), Settings and Credits.
 * It opens on the first key press, click or pad button (what lets a browser play the title's theme),
 * or by itself when the theme sounds without one (main.ts): nothing of it shows until then (the veil
 * says what it waits for), and then the dark draws back from the middle, the name takes fire and the
 * menu gathers out of the mist a line at a time (2026-11-27). Its choice starts the open world; the
 * title stays until the veil has covered it.
 */

import { slotParts, type SlotLine } from './titleSlots';
import { t } from '../core/i18n';
import type { Key } from '../data/lang';
import { DIFFICULTY_IDS, type DifficultyId } from '../data/tuning';
import { BONE, SERIF } from './hudKit';
import { SCALED_LAYER } from './uiScale';
import { creditsPage } from './credits';
import { saveNow } from './autosave';
import { desktop } from './desktop';
import { reducedMotion } from './menuFx';
import { button, createScreen, el, footer, LIFT_ROOM, title, type Page } from './menuKit';
import { box } from './menuParts';
import { wordmark } from './logo';
import { SIGNS } from './signs';
import { listenForWake } from './titleWake';
import { EDITION } from '../data/edition';
import { settingsPage } from './menuPages';
import type { SettingId, Settings } from './settings';

export interface TitleOptions {
  slots(): (SlotLine | null)[]; // each slot's line, null when empty (titleSlots.ts)
  active: number; // the slot in use
  useSlot(slot: number): void;
  /** The night before the Court (nightOffer.ts): whether a slot has one to go back to, and that done; false where it could not be. */
  night: { offered(slot: number): boolean; back(slot: number): boolean };
  settings: Settings;
  change(id: SettingId, v: number): void;
  saveKeys?: () => void; // keeps the keyboard's layout when rebound
  /** Resolves when the title may open without a key press or click (its theme sounds without one). */
  byItself: Promise<void>;
  /** The title opens: its first key press or click, or by itself. */
  open(): void;
  start(fresh: boolean, close: () => void, difficulty?: DifficultyId): void;
}

/** Seconds after waking before the menu gathers in: the dark has begun to draw back from the middle, where it stands. */
const REVEAL = 0.45;
/** Its lines come in one after another (ms): the first after `first`, each `each` later, over `rise`. */
const LINES = { first: 260, each: 85, rise: 720 };

/** Where the menu lies: under the veil, which uncovers its first page and covers it all as a choice begins the dream; and over it on every other page, whose words reach the edges it haunts. */
const [UNDER, OVER] = [5, 9];

export function showTitle(o: TitleOptions): void {
  const black = document.createElement('div'); // the title's ground, under the menu and what haunts the edges alike
  black.style.cssText = 'position:fixed;inset:0;z-index:4;background:#000';
  document.body.append(black);
  const screen = createScreen(UNDER, 'transparent', 'left:50%;top:66%;transform:translate(-50%,-50%);box-sizing:border-box;overflow-x:hidden;overflow-y:auto;' + LIFT_ROOM); // the menu stands in the lower half; the name has the upper (round 38)
  const logo = wordmark(); // the name cut in stone (round 20), made once
  // The name: a layer of its own over the upper half, standing midway between the top of the screen and the menu under it (`settle`), so each page of the menu below can stand where it likes.
  const head = document.createElement('div');
  head.style.cssText = `position:fixed;inset:0;z-index:6;pointer-events:none;opacity:0;transition:opacity .9s ease-out;font:14px/1.45 ${SERIF};color:${BONE}`;
  const headLayer = el(head, 'div', '', SCALED_LAYER);
  const headBox = el(headLayer, 'div', '', 'position:absolute;left:0;right:0;top:29%;transform:translateY(-50%);text-align:center');
  headBox.append(logo.canvas);
  if (EDITION === 'demo') el(headBox, 'div', t('demo.tag'), `margin-top:6px;padding-left:9px;font-size:13px;letter-spacing:9px;color:${BONE}99`); // under the name, the demo says it is one (round 56)
  document.body.append(head);
  /** The name stands midway between the top of the screen and the top of the menu, whatever lines the menu has (a saved game adds Continue and Load): clear of it, and centred in the room above it; in a window too small for both at their size it is drawn smaller to fit (round 49). */
  let settled = false;
  const settle = (): void => {
    const panel = screen.root.querySelector<HTMLElement>('[data-menu]');
    if (!panel || !panel.offsetHeight) return;
    const menuTop = panel.offsetTop - panel.offsetHeight / 2; // (the panel is centred on its top by a translate)
    const room = Math.max(48, menuTop - 24); // a margin above and below the name
    logo.canvas.style.maxWidth = `min(94%, ${(room * logo.canvas.width) / logo.canvas.height}px)`; // (its height follows its width)
    const half = headBox.offsetHeight / 2;
    headBox.style.top = `${Math.max(half + 8, menuTop / 2)}px`;
    if (!settled) [settled, headBox.style.transition] = [true, 'top .45s ease']; // (it glides as the page changes, but not as it first stands)
  };
  const seen = new ResizeObserver(settle); // (the menu's own size changes with each page, and from nothing as the screen is first shown)
  seen.observe(headLayer);
  for (const panel of screen.root.querySelectorAll('[data-menu]')) seen.observe(panel);
  const showHead = (on: boolean): void => void (head.style.opacity = on ? '1' : '0');
  screen.onClose = () => (head.remove(), black.remove());
  /** Where a page stands and whether the name shows above it, set as the page is built. A page with a height of its own (the settings, the credits) takes the screen, with room about it for what haunts the edges; the title's own lie under the name. */
  const placed = (page: Page, top: string, name: boolean): Page => {
    const build = page.build.bind(page);
    page.build = (p) => {
      Object.assign(p.style, { top, width: `min(${page.wide ?? 560}px,94%)`, height: page.high ? `min(${page.high}px,90%)` : '', maxHeight: page.high ? '90%' : '66%' });
      screen.root.style.zIndex = String(page === main ? UNDER : OVER);
      showHead(name);
      build(p);
    };
    return page;
  };
  let begun = false;
  const begin = (fresh: boolean, difficulty?: DifficultyId): void => {
    if (begun) return;
    begun = true;
    screen.root.style.zIndex = String(UNDER);
    o.start(fresh, () => screen.close(true), difficulty);
  };
  let awake = false;
  let entering = true; // the menu's first coming, line by line (not when a page goes back to it)
  const wake = (): void => {
    if (awake) return;
    awake = true;
    stopListening();
    o.open();
    logo.play(); // the letters take fire as the dark draws back
    setTimeout(() => screen.show(main), REVEAL * 1000); // the name and the menu come in together, settled in place before they show
  };
  const stopListening = listenForWake(wake);
  void o.byItself.then(wake);
  /** The menu's lines gather one after another, the first time it stands. */
  const gather = (menu: HTMLElement): void => {
    if (!entering || reducedMotion()) return;
    entering = false;
    [...menu.children].forEach((line, i) => (line as HTMLElement).animate(
      [{ opacity: 0, filter: 'blur(7px)', transform: 'translateY(7px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }],
      { duration: LINES.rise, delay: LINES.first + i * LINES.each, easing: 'cubic-bezier(.2,.7,.25,1)', fill: 'backwards' },
    ));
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

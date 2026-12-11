/**
 * The main menu (Phase 6): the name and its lines over black, the veil's purple haunting the edges
 * (playtest round 8), then Continue (when the slot in use holds a save), New game (in a slot chosen,
 * asking before one is overwritten), Load (round 12: three slots), Settings, Controls and Credits.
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
import { button, createScreen, el, heading, LIFT_ROOM, type Page } from './menuKit';
import { wordmark } from './logo';
import { listenForWake } from './titleWake';
import { EDITION } from '../data/edition';
import { settingsPage } from './menuPages';
import type { SettingId, Settings } from './settings';

export interface TitleOptions {
  slots(): (SlotLine | null)[]; // each slot's line, null when empty (titleSlots.ts)
  active: number; // the slot in use
  useSlot(slot: number): void;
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

export function showTitle(o: TitleOptions): void {
  const screen = createScreen(5, '#000', 'left:50%;top:66%;transform:translate(-50%,-50%);width:min(560px,94vw);max-height:60vh;overflow-x:hidden;overflow-y:auto;text-align:center;' + LIFT_ROOM); // the menu stands in the lower half; the name has the upper (round 38)
  const logo = wordmark(); // the name cut in stone (round 20), made once
  // The name: a layer of its own over the upper half, standing midway between the top of the screen and the menu under it (`settle`), so each page of the menu below can stand where it likes.
  const head = document.createElement('div');
  head.style.cssText = `position:fixed;inset:0;z-index:6;pointer-events:none;opacity:0;transition:opacity 180ms cubic-bezier(0.22,1,0.36,1);font:14px/1.45 ${SERIF};color:${BONE}`;
  const headLayer = el(head, 'div', '', SCALED_LAYER);
  const headBox = el(headLayer, 'div', '', 'position:absolute;left:0;right:0;top:29%;transform:translateY(-50%);text-align:center');
  headBox.append(logo.canvas);
  if (EDITION === 'demo') el(headBox, 'div', t('demo.tag'), `margin-top:8px;padding-left:8px;font-size:13px;letter-spacing:8px;color:${BONE}99`); // under the name, the demo says it is one (round 56)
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
    if (!settled) [settled, headBox.style.transition] = [true, 'top 280ms cubic-bezier(0.22,1,0.36,1)']; // (it glides as the page changes, but not as it first stands)
  };
  const seen = new ResizeObserver(settle); // (the menu's own size changes with each page, and from nothing as the screen is first shown)
  seen.observe(headLayer);
  for (const panel of screen.root.querySelectorAll('[data-menu]')) seen.observe(panel);
  const showHead = (on: boolean): void => {
    head.style.transition = on ? 'opacity 360ms cubic-bezier(0.22,1,0.36,1)' : 'opacity 100ms cubic-bezier(0.22,1,0.36,1)';
    head.style.opacity = on ? '1' : '0';
  };
  screen.onClose = () => head.remove();
  /** Where a page stands, and whether the name shows above it: set as the page is built. */
  const placed = (page: Page, top: string, name: boolean): Page => {
    const build = page.build.bind(page);
    page.build = (p) => {
      p.style.top = top;
      p.style.maxHeight = name ? '60%' : '88%';
      p.style.width = page.wide ? `min(${page.wide}px,94%)` : 'min(560px,94%)';
      p.style.textAlign = name ? 'center' : 'left';
      showHead(name);
      build(p);
    };
    return page;
  };
  let begun = false;
  const begin = (fresh: boolean, difficulty?: DifficultyId): void => {
    if (begun) return;
    begun = true;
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
    if (!entering || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    entering = false;
    [...menu.children].forEach((line, i) => (line as HTMLElement).animate(
      [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
      { duration: 420, delay: LINES.first + Math.min(i, 6) * 50, easing: 'cubic-bezier(0.22,1,0.36,1)', fill: 'backwards' },
    ));
  };
  const main: Page = placed({
    build(p) {
      const menu = el(p, 'div');
      menu.className = 'pause'; // centred lines, each on a plaque of its own, as the pause menu's (ui/menuParts.ts)
      const gap = (): void => void el(menu, 'div', '', 'height:16px'); // the groups are told apart by space
      const lines = o.slots();
      const here = lines[o.active - 1];
      if (here?.loads) {
        button(menu, t('title.continue'), () => begin(false));
        el(menu, 'div', here.line, 'margin:0 auto 8px;max-width:420px;font-size:13px;line-height:1.4;color:#9e988c;text-align:center'); // where that dream was left (round 38)
      }
      button(menu, t('title.new'), () => screen.show(slotPage('new'))).dataset.titleNewGame = '';
      if (lines.some((l) => l?.loads)) button(menu, t('title.load'), () => screen.show(slotPage('load')));
      gap();
      button(menu, t('menu.settings'), () => screen.show(settingsHere()));
      button(menu, t('menu.credits'), () => screen.show(placed(creditsPage(() => screen.show(main)), '50%', false)));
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
  const difficultyPage = (slot: number): Page => placed({
    focus: DIFFICULTY_IDS.indexOf('deep'), // the dream as made
    back: () => screen.show(slotPage('new')),
    build(p) {
      heading(p, t('title.deep'));
      const menu = el(p, 'div', '', 'width:420px;margin:0 auto;text-align:left');
      for (const id of DIFFICULTY_IDS) {
        button(menu, t(`diff.${id}.name` as Key), () => into(slot, true, id), true, t(`diff.${id}.note` as Key));
      }
      el(p, 'div', t('title.deepNote'), 'color:#9e988c;font-size:13px;line-height:1.5;margin:16px auto 0;max-width:420px');
      const note = el(p, 'div', t('diff.deep.note'), 'color:#cbc7bd;font-size:13px;line-height:1.5;margin:8px auto 0;max-width:420px;min-height:2.8em');
      note.className = 'hint';
      note.dataset.def = t('diff.deep.note');
      const back = button(menu, t('title.back'), () => screen.show(slotPage('new')));
      back.style.marginTop = '8px';
    },
  }, '66%', true);
  /** The slots: to load one, or to begin a new game in one (a full one is asked about first). */
  const slotPage = (to: 'new' | 'load'): Page => placed({
    back: () => screen.show(main),
    build(p) {
      heading(p, t(to === 'new' ? 'title.newSlot' : 'title.loadSlot'));
      const menu = el(p, 'div', '', 'width:420px;margin:0 auto;text-align:left'); // (wide enough that a slot's second line is one line)
      o.slots().forEach((line, k) => {
        const slot = k + 1;
        const [label, sub] = slotParts(t('title.slot', { n: slot, line: line?.line ?? t('title.empty') }), !!line);
        if (to === 'load') button(menu, label, () => into(slot, false), !!line?.loads, '', sub);
        else button(menu, label, () => (line ? screen.show(confirm(slot)) : screen.show(difficultyPage(slot))), true, '', sub);
      });
      button(menu, t('title.back'), () => screen.show(main));
    },
  }, '66%', true);
  const confirm = (slot: number): Page => placed({
    back: () => screen.show(slotPage('new')),
    build(p) {
      heading(p, t('title.anew'));
      el(p, 'div', t('title.anewNote', { slot }), 'color:#9e988c;font-size:14px;margin-bottom:16px');
      const menu = el(p, 'div', '', 'width:260px;margin:0 auto;text-align:left');
      button(menu, t('title.no'), () => screen.show(slotPage('new')));
      button(menu, t('title.yes'), () => screen.show(difficultyPage(slot)));
    },
  }, '66%', true);
}

/**
 * The pause menu (Phase 6; drawn anew on 2026-12-23): Esc, the pad's Start, or leaving the game (switching away)
 * opens it whenever no other menu is open. The world stands still while it is open (main.ts). It
 * offers Resume, the Map, the Journal, Arms, Settings (with the Controls) and a return to the title screen, and in
 * the desktop shell a way out to the desktop (playtest round 12), each line with its sign and how far that thing has come; at the right
 * stands the investigator (ui/pauseLedger.ts).
 */

import { t } from '../core/i18n';
import { keyLayout } from '../core/bindings';
import { lockJustAsked } from '../core/mouseLock';
import { creditsPage } from './credits';
import { staggerReveal } from './menuFx';
import { button, createScreen, footer, menuOpen, onPadStart, title, type Page } from './menuKit';
import { box, marked } from './menuParts';
import { saveNow } from './autosave';
import { desktop } from './desktop';
import { settingsPage } from './menuPages';
import type { SettingId, Settings } from './settings';
import { SIGNS, type SignName } from './signs';

/** What stands at the end of the menu's lines, in a word or a figure each; `news`: how many weapons, relics and keepsakes found have not been looked at (round 60). */
export interface PauseFacts {
  map?: string;
  journal?: string;
  achievements?: string;
  coop?: string;
  news?: number;
}

export interface PauseOptions {
  settings: Settings;
  change(id: SettingId, v: number): void;
  saveKeys?: () => void; // keeps the keyboard's layout when rebound
  resume(): void; // after closing: recapture the mouse
  map?: () => void; // opens the map (not in the arena)
  journal?: (back: () => void, show: (p: Page) => void) => Page; // the journal's page (not in the arena)
  arms?: (back: () => void, show: (p: Page) => void) => Page; // the weapons owned
  achievements?: (back: () => void) => Page; // the achievements, earned or not (round 12)
  coop?: (back: () => void) => Page; // local co-op: call a companion, or send one home (2026-11-30, ui/coopPage.ts)
  facts?: () => PauseFacts;
  dossier?: (stage: HTMLElement) => HTMLElement[]; // lays the investigator's figure and state at the right (ui/pauseLedger.ts), and returns them to come in after the lines; without it the menu is a list on the middle of the screen
  quit(): void;
  held?: () => boolean; // something has the screen (a cutscene, round 20): the pause menu keeps out of it
}

export interface PauseMenu {
  readonly open: boolean;
  openJournal(): void; // the journal at its own key: leaving it returns to the game, not to the pause menu
  pause(): void; // opens it, as Esc does (a companion's Start: ui/coopSession.ts)
}

const RESUME_MS = 1000; // how soon after the mouse was asked for (by any menu closing) a let-go is the browser's own Esc, not a pause
const FOCUS_MS = 150; // a brief window-focus change is not leaving the game

export function createPauseMenu(o: PauseOptions): PauseMenu {
  const screen = createScreen(6, '#05050699'); // airy obsidian veil letting the center 3D scene breathe gently
  let retriedAt = -1e9;
  let locked = document.pointerLockElement !== null;
  let focusTimer: ReturnType<typeof setTimeout> | undefined;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  const cancelFocusCheck = (): void => {
    clearTimeout(focusTimer);
    focusTimer = undefined;
  };
  const cancelRetry = (): void => {
    clearTimeout(retryTimer);
    retryTimer = undefined;
  };
  let onMain = false;
  screen.onClose = () => void (onMain = false);
  const openSub = (pg: Page): void => ((onMain = false), screen.show(pg));
  const resume = (): void => {
    onMain = false;
    cancelFocusCheck();
    cancelRetry();
    screen.close();
    o.resume();
  };
  const settingsHere = (): Page => settingsPage(o.settings, o.change, () => screen.show(main), o.saveKeys, 0);
  const main: Page = {
    back: resume,
    full: !!o.dossier,
    build(p) {
      const facts = o.facts?.() ?? {};
      const stage = o.dossier ? box(p, 'pause-stage') : p;
      const left = o.dossier ? box(stage, 'pause-left') : p;
      const head = title(left, t('pause.title'), o.dossier ? {} : { centre: true });
      const list = box(left, 'pause-rail');
      const rows: HTMLElement[] = [head];
      /** A line of the menu: its sign, its name, and what stands at its end. */
      const line = (sign: SignName | null, text: string, run: () => void, cls = '', side = ''): HTMLButtonElement => {
        const b = button(list, text, run);
        if (sign) marked(b, SIGNS[sign]);
        if (side) box(b, 'side', side, 'span');
        if (cls) b.classList.add(...cls.split(' '));
        rows.push(b);
        return b;
      };
      const gap = (): void => void box(list, 'gap');

      line(null, t('pause.resume'), resume, 'primary');
      gap();
      if (o.map) line('chart', t('pause.map'), () => [screen.close(true), o.map!()], '', facts.map);
      if (o.journal) line('book', t('pause.journal'), () => openSub(o.journal!(() => screen.show(main), openSub)), '', facts.journal);
      if (o.arms) {
        const b = line('blade', t('pause.arms'), () => openSub(o.arms!(() => screen.show(main), openSub)));
        if (facts.news) box(b, 'new-dot', `${facts.news} ${t('pause.new')}`, 'span');
      }
      if (o.achievements) line('laurel', t('pause.achievements'), () => openSub(o.achievements!(() => screen.show(main))), '', facts.achievements);
      if (o.coop) line('pair', t('pause.coop'), () => openSub(o.coop!(() => screen.show(main))), '', facts.coop);
      gap();
      line('cog', t('menu.settings'), () => openSub(settingsHere()), 'secondary');
      line('quill', t('menu.credits'), () => openSub(creditsPage(() => screen.show(main))), 'secondary');
      gap();
      line('door', t('pause.quitTitle'), () => (screen.close(), o.quit()), 'secondary exit'); // (the page goes, and the world behind it: ui/journeys.ts `leave`)
      if (desktop) line('door', t('pause.quitDesktop'), () => (saveNow(), void desktop!.quit()), 'secondary exit');

      const shown = o.dossier?.(stage) ?? [];
      if (!o.dossier) footer(p, '');
      const animate = !screen.open || !onMain;
      onMain = true;
      if (animate && o.dossier) staggerReveal([...rows, ...shown], screen.open ? 60 : 20, 24, 300);
    },
  };
  const pause = (): void => {
    cancelFocusCheck();
    cancelRetry();
    if (!menuOpen() && !o.held?.()) {
      onMain = false;
      screen.show(main);
    }
  };
  const openJournal = (): void => {
    if (menuOpen() || o.held?.() || !o.journal) return;
    document.exitPointerLock?.();
    openSub(o.journal(resume, openSub));
  };
  addEventListener('keydown', (e) => e.code === keyLayout.journal && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && openJournal());
  addEventListener('keydown', (e) => e.code === 'Escape' && !e.repeat && pause());
  document.addEventListener('pointerlockchange', () => {
    const wasLocked = locked;
    locked = document.pointerLockElement !== null;
    if (locked) cancelRetry();
    if (locked || !wasLocked || !document.hasFocus() || menuOpen() || o.held?.()) return;
    // Leaving a menu by Esc (this one, the Elder Sign's, a shop's) takes the mouse in the same key press the browser takes it back with (Esc lets a locked mouse go): the lock is let go at once. That is not the player leaving the game; the mouse is taken again a moment later, when the key has risen.
    if (lockJustAsked(RESUME_MS)) {
      if (performance.now() - retriedAt > 3000) { // once: if the browser keeps letting it go, it is the player's hand
        retriedAt = performance.now();
        retryTimer = setTimeout(() => {
          retryTimer = undefined;
          if (document.hasFocus() && document.visibilityState === 'visible' && document.pointerLockElement === null && !menuOpen() && !o.held?.()) o.resume();
        }, 150);
      }
      return;
    }
    pause();
  });
  addEventListener('blur', () => {
    cancelFocusCheck();
    cancelRetry();
    if (menuOpen() || o.held?.()) return;
    focusTimer = setTimeout(() => {
      focusTimer = undefined;
      if (!document.hasFocus() || document.visibilityState === 'hidden') pause();
    }, FOCUS_MS);
  });
  addEventListener('focus', cancelFocusCheck);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') pause();
    else if (document.hasFocus()) cancelFocusCheck();
  });
  onPadStart(pause);
  return {
    get open() {
      return screen.open;
    },
    openJournal,
    pause,
  };
}

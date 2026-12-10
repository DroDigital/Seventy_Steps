/**
 * The pause menu (Phase 6): Esc, the pad's Start, or leaving the game (switching away)
 * opens it whenever no other menu is open. The world stands still while it is open (main.ts). It
 * offers Resume, the Map, the Journal, Arms, Settings (with the Controls) and a return to the title screen, and in
 * the desktop shell a way out to the desktop (playtest round 12).
 */

import { t } from '../core/i18n';
import { keyLayout } from '../core/bindings';
import { lockJustAsked } from '../core/mouseLock';
import { creditsPage } from './credits';
import { price } from './menuChips';
import { staggerReveal } from './menuFx';
import { button, createScreen, el, footer, menuOpen, onPadStart, title, type Page } from './menuKit';
import { saveNow } from './autosave';
import { desktop } from './desktop';
import { settingsPage } from './menuPages';
import { renderPauseLedger, type PauseLedger } from './pauseLedger';
import type { SettingId, Settings } from './settings';

export interface PauseOptions {
  settings: Settings;
  change(id: SettingId, v: number): void;
  saveKeys?: () => void; // keeps the keyboard's layout when rebound
  resume(): void; // after closing: recapture the mouse
  map?: () => void; // opens the map (not in the arena)
  journal?: (back: () => void, show: (p: Page) => void) => Page; // the journal's page (not in the arena)
  arms?: (back: () => void, show: (p: Page) => void) => Page; // the weapons owned
  news?: () => number; // how many weapons and relics found have not been looked at: a mark on Arms (round 60)
  achievements?: (back: () => void) => Page; // the achievements, earned or not (round 12)
  coop?: (back: () => void) => Page; // local co-op: call a companion, or send one home (2026-11-30, ui/coopPage.ts)
  ledger?: () => PauseLedger | null; // investigator status shown beside the asymmetric Obsidian Veil rail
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
  const screen = createScreen(6, '#050506b8'); // translucent obsidian veil with gentle depth blur (menuKit.ts)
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
  const resume = (): void => {
    cancelFocusCheck();
    cancelRetry();
    screen.close();
    o.resume();
  };
  const settingsHere = (): Page => settingsPage(o.settings, o.change, () => screen.show(main), o.saveKeys, 0);
  const main: Page = {
    back: resume,
    get wide() {
      return o.ledger?.() ? 740 : undefined;
    },
    build(p) {
      const snap = o.ledger?.() ?? null;
      title(p, t('pause.title'));
      const host = snap ? el(p, 'div') : p;
      if (snap) host.className = 'pause-veil';
      const list = el(host, 'div');
      list.className = snap ? 'pause-rail' : 'pause'; // asymmetric left rail when the ledger is present; centred fallback otherwise
      const rows: HTMLElement[] = [];
      const add = (b: HTMLElement): HTMLElement => (rows.push(b), b);
      add(button(list, t('pause.resume'), resume));
      const gap = (): void => void el(list, 'div', '', 'height:12px'); // the groups are told apart by space, not by faint rules
      gap();
      if (o.map) add(button(list, t('pause.map'), () => [screen.close(true), o.map!()]));
      if (o.journal) add(button(list, t('pause.journal'), () => screen.show(o.journal!(() => screen.show(main), (pg) => screen.show(pg)))));
      if (o.arms) {
        const b = add(button(list, t('pause.arms'), () => screen.show(o.arms!(() => screen.show(main), (pg) => screen.show(pg)))));
        if (o.news?.()) price(b, `${o.news()} ${t('pause.new')}`); // a find not yet looked at
      }
      if (o.achievements) add(button(list, t('pause.achievements'), () => screen.show(o.achievements!(() => screen.show(main)))));
      if (o.coop) add(button(list, t('pause.coop'), () => screen.show(o.coop!(() => screen.show(main)))));
      gap();
      add(button(list, t('menu.settings'), () => screen.show(settingsHere())));
      add(button(list, t('menu.credits'), () => screen.show(creditsPage(() => screen.show(main)))));
      gap();
      const qTitle = add(button(list, t('pause.quitTitle'), o.quit));
      qTitle.classList.add('exit'); // the ways out are dimmer, and light ash-red when chosen
      if (desktop) {
        const qDesk = add(button(list, t('pause.quitDesktop'), () => (saveNow(), void desktop!.quit())));
        qDesk.classList.add('exit'); // the shell only: a browser tab is closed by its own hand
      }
      if (snap) {
        const ledgerEl = renderPauseLedger(host, snap);
        staggerReveal([...rows, ledgerEl], 40, 28, 340);
      } else staggerReveal(rows, 40, 28, 340);
      footer(p, ''); // (no foot: the lines are what they say, and a menu is used by the keys and the mouse without a word of how; round 49)
    },
  };
  const pause = (): void => {
    cancelFocusCheck();
    cancelRetry();
    if (!menuOpen() && !o.held?.()) screen.show(main);
  };
  const openJournal = (): void => {
    if (menuOpen() || o.held?.() || !o.journal) return;
    document.exitPointerLock?.();
    screen.show(o.journal(resume, (pg) => screen.show(pg)));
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

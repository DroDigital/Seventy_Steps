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
import { ACCENT, BRIGHT } from './menuParts';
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
  ledger?: () => PauseLedger | null; // investigator status shown on the right edge of the full-viewport pause split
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
    get full() {
      return !!o.ledger?.();
    },
    build(p) {
      const snap = o.ledger?.() ?? null;
      if (!snap) {
        onMain = true;
        // Centered fallback (arena or unit tests without ledger)
        title(p, t('pause.title'));
        const list = el(p, 'div');
        list.className = 'pause';
        button(list, t('pause.resume'), resume);
        const gap = (): void => void el(list, 'div', '', 'height:12px');
        gap();
        if (o.map) button(list, t('pause.map'), () => [screen.close(true), o.map!()]);
        if (o.journal) button(list, t('pause.journal'), () => openSub(o.journal!(() => screen.show(main), openSub)));
        if (o.arms) {
          const b = button(list, t('pause.arms'), () => openSub(o.arms!(() => screen.show(main), openSub)));
          if (o.news?.()) price(b, `${o.news()} ${t('pause.new')}`);
        }
        if (o.achievements) button(list, t('pause.achievements'), () => openSub(o.achievements!(() => screen.show(main))));
        if (o.coop) button(list, t('pause.coop'), () => openSub(o.coop!(() => screen.show(main))));
        gap();
        button(list, t('menu.settings'), () => openSub(settingsHere()));
        button(list, t('menu.credits'), () => openSub(creditsPage(() => screen.show(main))));
        gap();
        button(list, t('pause.quitTitle'), o.quit).classList.add('exit');
        if (desktop) button(list, t('pause.quitDesktop'), () => (saveNow(), void desktop!.quit())).classList.add('exit');
        footer(p, '');
        return;
      }

      // Full-viewport editorial split: left navigation column, open center 3D scene, right Investigator Dossier
      const stage = el(p, 'div');
      stage.className = 'pause-stage';
      const left = el(stage, 'div');
      left.className = 'pause-left';

      // Left-anchored title directly crowning the navigation rail
      const head = el(left, 'div', '', 'margin:0 0 22px 14px');
      el(head, 'div', t('pause.title'), `font-size:26px;letter-spacing:8px;color:${BRIGHT};-webkit-text-stroke:.32px currentColor;text-shadow:0 1px 4px #000c,0 0 22px ${ACCENT}44`);
      const rule = el(head, 'div', '', 'display:flex;align-items:center;gap:8px;margin-top:9px;width:214px');
      el(rule, 'span', '', `width:5px;height:5px;transform:rotate(45deg);border:1px solid ${ACCENT}`);
      el(rule, 'span', '', `flex:1;height:1px;background:linear-gradient(90deg,${ACCENT}88,transparent)`);

      const list = el(left, 'div');
      list.className = 'pause-rail';
      const rows: HTMLElement[] = [head];
      const add = (b: HTMLButtonElement, cls = ''): HTMLButtonElement => {
        if (cls) b.classList.add(cls);
        rows.push(b);
        return b;
      };

      add(button(list, t('pause.resume'), resume), 'primary');
      const gap = (h = 16): void => void el(list, 'div', '', `height:${h}px`);
      gap(18);
      if (o.map) add(button(list, t('pause.map'), () => [screen.close(true), o.map!()]));
      if (o.journal) add(button(list, t('pause.journal'), () => openSub(o.journal!(() => screen.show(main), openSub))));
      if (o.arms) {
        const b = add(button(list, t('pause.arms'), () => openSub(o.arms!(() => screen.show(main), openSub))));
        const n = o.news?.() ?? 0;
        if (n > 0) el(b, 'span', `${n} ${t('pause.new')}`).className = 'new-dot';
      }
      if (o.achievements) add(button(list, t('pause.achievements'), () => openSub(o.achievements!(() => screen.show(main)))));
      if (o.coop) add(button(list, t('pause.coop'), () => openSub(o.coop!(() => screen.show(main)))));
      gap(20);
      add(button(list, t('menu.settings'), () => openSub(settingsHere())), 'secondary');
      add(button(list, t('menu.credits'), () => openSub(creditsPage(() => screen.show(main)))), 'secondary');
      gap(22);
      add(button(list, t('pause.quitTitle'), o.quit), 'exit');
      if (desktop) add(button(list, t('pause.quitDesktop'), () => (saveNow(), void desktop!.quit())), 'exit');

      const ledgerEl = renderPauseLedger(stage, snap);
      const animate = !screen.open || !onMain;
      onMain = true;
      if (animate) staggerReveal([...rows, ledgerEl], screen.open ? 85 : 30, 26, 320);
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

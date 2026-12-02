/**
 * The desktop shell's bridge (desktop/preload.cjs), present only when the game runs in it: quitting
 * to the desktop, the window's fullscreen, and (round 12) saves kept as files. On the web it is absent,
 * and what needs it is not offered.
 */

import { GAME_PAGE } from '../data/links';

export interface Desktop {
  deck?: boolean; // on a Steam Deck (round 47): a first launch takes larger text
  edition?: 'full' | 'demo'; // the pack's edition (round 56: data/edition.ts reads it)
  rumble?(index: number, strong: number, weak: number, ms: number): void; // the natively read pad's motors (2026-11-03: core/rumble.ts)
  quit(): Promise<void>;
  setFullscreen(on: boolean): Promise<void>;
  isFullscreen(): Promise<boolean>;
  store?: { get(key: string): string | null; set(key: string, value: string): boolean; remove(key: string): boolean }; // files (round 12)
  writeLog?(report: string): Promise<string | null>; // a crash report kept in the logs folder (round 46); its path
  openLogs?(): Promise<void>; // the logs folder, shown
  graphics?(): Promise<{ name: string | null; next: string | null; auto?: boolean; report: string }>; // the renderer drawing, the next to try (null: none), whether a lost picture wakes with it by itself (2026-12-01: it never held here), the GPU's lines for a report (2026-11-30: desktop/graphics.js)
  graphicsLost?(): Promise<void>; // the picture was lost (or never began): the renderer is marked against this computer unless it has held here
  tryRenderer?(): Promise<boolean>; // the shell starts again with the next renderer
  graphicsHeld?(): Promise<void>; // the world has drawn a while: the renderer on trial is kept
  openPage?(): Promise<void>; // the game's page, in the player's browser (round 56)
  achieve?(id: string): Promise<boolean>; // an achievement earned, for Steam's (round 12)
  ownsAutomobileDlc?(): Promise<boolean>; // current Steam or itch entitlement; absent on web
  ownsChariotDlc?(): Promise<boolean>; // the spectral chariot's Steam entitlement
  importAutomobileDlc?(): Promise<'imported' | 'invalid' | 'error' | 'canceled'>; // opens the native file picker in the full itch build
}

export const desktop: Desktop | undefined = (globalThis as { desktop?: Desktop }).desktop;

/** The game's page (data/links.ts): in the shell, the player's browser; on the web, a new tab. */
export function openGamePage(): void {
  if (desktop?.openPage) void desktop.openPage();
  else window.open(GAME_PAGE, '_blank', 'noopener');
}

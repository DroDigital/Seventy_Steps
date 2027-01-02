/**
 * Autosave (spec §3D: save/load as localStorage JSON): every WORLD.saveSeconds while the
 * investigator lives, after resting, travelling and rising again from death, when the page is
 * hidden, and at once after what is remembered of one: an answer given, a deed done or turned
 * (`KEPT`). The night before the Court is kept beside it (save.ts `keepNight`). Where the browser refuses storage (a private window, a full quota) the game plays on unsaved.
 */

import { t } from '../core/i18n';
import { desktop } from './desktop';
import { WORLD } from '../data/tuning';
import type { Game } from '../systems/components';
import { NIGHT_KEPT } from '../data/outsideKeys';
import { COURT_SIGN } from '../systems/endings';
import { keepNight, saveGame, type SaveStore } from '../systems/save';

/** The page's localStorage, or null where it is unavailable. */
export function browserStore(): SaveStore | null {
  let local: Storage | null = null;
  try {
    local = window.localStorage ?? null;
  } catch {
    // No browser storage (a private window, or refused).
  }
  const readLocal = (key: string): string | null => {
    try {
      return local?.getItem(key) ?? null;
    } catch {
      return null; // A profile can expose localStorage while refusing its reads: the title still opens.
    }
  };
  const files = desktop?.store;
  if (!files) return local && { getItem: readLocal, setItem: (key, value) => local!.setItem(key, value), removeItem: (key) => local!.removeItem(key) };
  return { // the desktop shell keeps them as files (round 12); what the browser's storage held before is taken over on first reading
    getItem(key) {
      const got = files.get(key);
      if (got !== null || !local) return got;
      const old = readLocal(key);
      if (old !== null) {
        try {
          files.set(key, old);
        } catch {
          // The old value still works this session and stays in the browser for a later migration.
        }
      }
      return old;
    },
    setItem: (key, value) => files.set(key, value), // false when the shell could not write the file
    removeItem: (key) => {
      const removed = files.remove(key); // false when the shell could not remove the file
      local?.removeItem(key);
      return removed;
    },
  };
}

/** What one said and did is on the disk before anybody could close the page on it, and choose again (2026-12-28; docs/OUTSIDENESS.md 5.2). An inquiry is not among it: it can be put as often as one likes. */
const KEPT = ['Deed', 'Turned', 'Signed', 'Unsigned', 'Eased', 'Copied', 'HandOpened', 'StoodBy', 'Laid', 'Claimed'] as const;

let flush: (() => void) | null = null;
let halted = false;
let refused = false; // a save was refused and the player told; told again only after one that was written

/** Stops saving for good: a frame threw (main.ts), and what it left behind may not be sound. */
export function haltAutosave(): void {
  halted = true;
}

/** Does what puts another save in the place of this journey's, with nothing written over it: whatever is played on here, once it has been done, is kept nowhere (the page is about to be left). Where it could not be done, saving goes on as before. */
export function inPlaceOfSave(act: () => boolean): boolean {
  const was = halted;
  halted = true;
  const done = act();
  halted = done || was;
  return done;
}

/** Saves at once, if a game is being autosaved (before quitting to the desktop, before a crash screen). */
export function saveNow(): void {
  flush?.();
}

export function startAutosave(g: Game, store: SaveStore): void {
  const save = (): void => {
    if (halted || g.ecs.c.dead.has(g.player.id) || g.ecs.c.actor.get(g.player.id)?.move === 'death' || g.player.falling) return; // broken, or mid-death (a fall's included, which does not mark the investigator dead): the respawn saves
    try {
      if (saveGame(g, store) !== false) {
        refused = false;
        return;
      }
    } catch {
      // Storage refused: play on unsaved.
    }
    if (refused) return; // said once, until a save is written again
    refused = true;
    g.events.emit('Notice', { text: t('n.saveFailed'), mark: 'quill', must: true });
  };
  flush = save;
  g.events.on('Rested', save);
  g.events.on('Travelled', save);
  g.events.on('Respawned', save);
  g.events.on('Ending', save); // the ending is kept at once (round 55: it reached the disk on the next interval, and a kill before it put the investigator back at the Court with both endings offered)
  let due = false; // (one answer can be a deed, move a quest on and stand by somebody: that is one save, written when all of it is done)
  const soon = (): void => {
    if (due) return;
    due = true;
    queueMicrotask(() => {
      due = false;
      save();
    });
  };
  for (const kind of KEPT) g.events.on(kind, soon);
  if (!__DEMO__) {
    const night = (): void => { // the last hour in which every way out is still open: at the last sign, at every rest there, and when the Guide opens the Gate (docs/OUTSIDENESS.md 9.5)
      if (halted || g.ecs.c.dead.has(g.player.id)) return;
      const first = !g.overworld?.told.has(NIGHT_KEPT);
      if (keepNight(g, store) && first) g.events.emit('Notice', { text: t('n.night') });
    };
    g.events.on('Discovered', ({ sign }) => sign === COURT_SIGN && night());
    g.events.on('Rested', ({ sign }) => sign === COURT_SIGN && night());
    g.events.on('ArchOpened', night);
  }
  g.events.on('Answered', ({ kind }) => kind === 'reply' && soon());
  g.events.on('Care', ({ change }) => ['begun', 'halt', 'kept', 'lost', 'gave'].includes(change) && soon()); // somebody in one's care (systems/care.ts): a halt, and how it ended, in the moment it happens
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && save());
  setInterval(save, WORLD.saveSeconds * 1000);
}

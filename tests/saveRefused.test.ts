/**
 * A save the store refuses (the desktop shell's files: a full disk, a read-only data folder; the browser's storage
 * throws instead) is told, once, and the game plays on; said again only after a save that was written (2026-12-08:
 * a refused write used to pass for a saved one, and a run was lost with nothing said).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '../src/core/i18n';
import { createWorldGame } from '../src/systems/game';
import type { SaveStore } from '../src/systems/save';
import { saveNow, startAutosave } from '../src/ui/autosave';

afterEach(() => vi.unstubAllGlobals());

/** The page's own hooks, as endingSaved.test.ts stubs them: the saves under test are the ones asked for. */
function stubPage(): void {
  vi.stubGlobal('addEventListener', vi.fn());
  vi.stubGlobal('setInterval', vi.fn());
  vi.stubGlobal('document', { addEventListener: vi.fn(), visibilityState: 'visible' });
}

describe('a save the store refuses', () => {
  it('is said once while it keeps failing, and again only after one that was written', () => {
    stubPage();
    const g = createWorldGame();
    const said: string[] = [];
    g.events.on('Notice', ({ text }) => said.push(text));
    let refuse = true;
    const store: SaveStore = { getItem: () => null, setItem: () => (refuse ? false : undefined), removeItem: () => undefined };
    startAutosave(g, store);

    saveNow();
    expect(said).toEqual([t('n.saveFailed')]);
    saveNow();
    expect(said).toHaveLength(1); // not said again while it keeps failing

    refuse = false;
    saveNow(); // written: the next refusal is news again
    refuse = true;
    saveNow();
    expect(said).toEqual([t('n.saveFailed'), t('n.saveFailed')]);
  });

  it('is said when the store throws, as the browser\'s storage does on a full quota', () => {
    stubPage();
    const g = createWorldGame();
    const said: string[] = [];
    g.events.on('Notice', ({ text }) => said.push(text));
    let full = false;
    const store: SaveStore = {
      getItem: () => null,
      setItem: () => {
        if (full) throw new Error('QuotaExceededError');
      },
      removeItem: () => undefined,
    };
    startAutosave(g, store);
    saveNow(); // written: the refusal that follows is news (the flag is the module's, kept from the test before)
    full = true;
    saveNow();
    expect(said).toEqual([t('n.saveFailed')]);
  });
});

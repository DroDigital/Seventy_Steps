/**
 * The first of the game's code to run (2026-12-28: docs/TITLE.md): the page's own ground is on the screen already (index.html), and before the
 * game itself is loaded there is water in it, for whoever is on the way to the title. It also keeps a start that fails visible, even when the
 * game's module cannot load or begin.
 */
import { installCrashLog } from './ui/crashLog';
import { showCrash } from './ui/crashScreen';
import { deepMade, theDeep } from './ui/deep';
import { desktop } from './ui/desktop';
import { entryOf, flagged, NEW_GAME_FLAG, underWater } from './ui/entry';
import { loadFonts } from './ui/fonts';
import { loadSettings } from './ui/settings';

installCrashLog();
const deep = underWater(entryOf(new URLSearchParams(location.search), flagged(NEW_GAME_FLAG))) ? theDeep() : null;
/** What the player has set, read before what keeps it is made (ui/shell.ts): the water stands still from its first moment where nothing is to move (it knows of the system's own wish by itself). */
const kept = { getItem: (key: string): string | null => desktop?.store?.get(key) ?? localStorage.getItem(key) };
if (loadSettings(kept).reducedMotion > 0.5) deep?.calm(true);
/** Without the water, its ground goes as the game takes the screen (unless that has made its own of it: ui/veil.ts). */
const cleared = (): void => {
  if (!deepMade()) document.getElementById('deep')?.remove();
};
void loadFonts() // never rejects: a font that fails leaves the system serif in its place
  .then(() => {
    deep?.kindle(0.03);
    return import('./main');
  })
  .then(cleared, (error: unknown) => {
    console.error(error);
    cleared();
    deep?.end();
    showCrash('error', error instanceof Error ? error.message : String(error));
  });

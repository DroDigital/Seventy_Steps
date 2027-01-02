/**
 * What the page was opened for (2026-12-28; docs/TITLE.md): the title, the dream begun anew after an ending, the world at once (the developers'
 * flags), or one of the galleries. It is read twice: by boot.ts, which has the water on the screen before the game itself is loaded, and by
 * main.ts, which then does it. Small on purpose, for the first of the two waits for nothing.
 */

/** Left in the session's storage by an ending's "Begin anew" (ui/endingCard.ts), before it reloads the page. */
export const NEW_GAME_FLAG = 'lovecraft-souls-like/new-game';

export type Entry = 'mounts' | 'look' | 'bestiary' | 'world' | 'anew' | 'title';

/** `anew`: whether NEW_GAME_FLAG is set. The arena is not in the demo, and the editor's own flag is a development build's. */
export function entryOf(params: URLSearchParams, anew: boolean): Entry {
  if (params.has('mounts')) return 'mounts';
  if (params.has('look')) return 'look';
  if (params.has('bestiary')) return 'bestiary';
  if (!__DEMO__ && (params.has('arena') || params.has('spawn'))) return 'world';
  if (params.has('fresh') || (import.meta.env.DEV && params.has('edit'))) return 'world';
  return anew ? 'anew' : 'title';
}

/** Whether a one-time flag was left in session storage before a reload; `take` clears it. */
export function flagged(key: string, take = false): boolean {
  try {
    const set = sessionStorage.getItem(key) !== null;
    if (take) sessionStorage.removeItem(key);
    return set;
  } catch {
    return false;
  }
}

/** Whether the water is on the screen from the first moment. */
export const underWater = (entry: Entry): boolean => entry === 'title' || entry === 'anew';

/** What the journal's tabs share (2026-12-23). */

import { box } from './menuParts';

/** What a tab says that has nothing in it yet, in the middle of its page. */
export function empty(split: HTMLElement, words: string): void {
  split.style.gridTemplateColumns = 'minmax(0,1fr)';
  split.replaceChildren();
  box(split, 'nothing', words);
}

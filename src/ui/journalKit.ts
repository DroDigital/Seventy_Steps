/** What the journal's tabs share (2026-12-23). */

import { box } from './menuParts';
import { SIGNS, type SignName } from './signs';

/** What a tab says that has nothing in it yet, in the middle of its page, under the sign of what it will keep. */
export function empty(split: HTMLElement, sign: SignName, words: string): void {
  split.style.gridTemplateColumns = 'minmax(0,1fr)';
  split.replaceChildren();
  const bare = box(split, 'nothing');
  box(bare, 'to-come', SIGNS[sign]);
  box(bare, '', words);
}

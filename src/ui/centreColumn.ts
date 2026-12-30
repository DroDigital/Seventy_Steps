/**
 * The middle of the HUD (docs/HUD.md; 2026-12-29): one column, from the foot of the picture up, so that nothing falls on anything. The horrors' bars stand lowest, then what can be done here, then what is
 * said, then what builds up in the investigator, then what is overheard. Before it each had a height of its own, and a notice lay over a prompt, and a horror's status line under both.
 *
 * A slot opens to the height of what it holds and what stands over it makes way; the page lays it out, and only when something comes, goes or changes its words.
 */

import { el } from './hudKit';

export interface Slot {
  /** What is to be said goes in here. */
  readonly root: HTMLElement;
  show(on: boolean): void;
}

export interface CentreColumn {
  readonly root: HTMLElement;
  /** Another slot, under those there are. */
  slot(): Slot;
}

export function createCentreColumn(parent: HTMLElement): CentreColumn {
  const root = el('', '', parent);
  root.className = 'middle';
  return {
    root,
    slot() {
      const it = el('', '', root);
      it.className = 'slot';
      const inner = el('', '', it);
      inner.className = 'in';
      return { root: inner, show: (on) => void ((it.dataset.on === '1') !== on && (it.dataset.on = on ? '1' : '0')) };
    },
  };
}

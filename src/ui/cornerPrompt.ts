/** What a key does, small in a corner of a scene that is watched or read (the opening's cards: ui/intro.ts; the films: ui/filmPlayer.ts): the key's own face and a word, and a click does the same. */

import { deviceInUse } from '../core/device';
import { ACCENT, el } from './menuKit';
import { BRIGHT, INK } from './menuParts';

const KEY_CSS = `display:inline-flex;align-items:center;justify-content:center;min-width:24px;height:21px;padding:0 6px;box-sizing:border-box;border:1px solid ${ACCENT}70;border-radius:2px;background:rgba(10,8,16,.58);font-size:13px;letter-spacing:.4px;color:${BRIGHT}e8;text-shadow:0 1px 2px #000`;

export function cornerPrompt(parent: HTMLElement, key: string, label: string, onClick: () => void): { box: HTMLElement; text: HTMLElement } {
  const box = el(parent, 'div', '', `display:inline-flex;align-items:center;gap:9px;cursor:pointer;color:${INK}c2;transition:color .2s ease,opacity .2s ease`);
  el(box, 'span', key, KEY_CSS + (deviceInUse() === 'pad' ? ';border-radius:11px' : '')); // (a pad's buttons are round, as on every page)
  const text = el(box, 'span', label, 'font-size:13px;letter-spacing:2.4px;text-transform:uppercase;text-shadow:0 1px 3px #000c');
  box.addEventListener('pointerenter', () => void (box.style.color = BRIGHT));
  box.addEventListener('pointerleave', () => void (box.style.color = `${INK}c2`));
  box.addEventListener('click', onClick);
  return { box, text };
}

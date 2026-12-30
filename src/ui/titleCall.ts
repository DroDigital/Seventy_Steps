/**
 * The title's one call, "press any key" (2026-12-28; docs/TITLE.md): said only where a browser lets nothing sound until a key or a click (the
 * desktop game never says it). It is inked out of the dark under the finished sign, where the veil says its names, and breathes until it is
 * answered; then it thins away as the seventy leave.
 */

import { BONE, PERIOD } from './hudKit';
import { inkLetters, inkSeed, playIn } from './inkTitle';
import { reducedMotion } from './menuFx';

const BREATHES = { from: 2600, over: 1700, least: 0.42 }; // when it begins to breathe (ms), over how long, and how faint it grows
const GOES = 420; // ms

/** Says `text`; returns what takes it away again. */
export function callOut(text: string): () => void {
  const el = document.createElement('div');
  el.dataset.titleCall = '';
  el.style.cssText = `position:fixed;left:0;right:0;top:61%;z-index:6;pointer-events:none;text-align:center;font:calc(17px * var(--ui, 1)) ${PERIOD};letter-spacing:calc(6px * var(--ui, 1));color:${BONE}`;
  const said = document.createElement('span');
  said.style.paddingLeft = 'calc(6px * var(--ui, 1))'; // (the gap its spacing leaves after the last letter, before the first: it stands on the middle)
  el.append(said);
  document.body.append(el);
  if (reducedMotion()) {
    said.textContent = text;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });
  } else {
    playIn(inkLetters(said, text), inkSeed(text));
    said.animate([{ opacity: 1 }, { opacity: BREATHES.least }], { duration: BREATHES.over, delay: BREATHES.from, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
  }
  return () => {
    const last = getComputedStyle(said).opacity;
    for (const a of said.getAnimations()) a.cancel();
    said.animate([{ opacity: last, filter: 'blur(0)' }, { opacity: 0, filter: `blur(${reducedMotion() ? 0 : 5}px)` }], { duration: GOES, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => el.remove(), GOES + 40);
  };
}

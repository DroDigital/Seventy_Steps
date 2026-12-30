/**
 * The title's wordmark (playtest round 20): SEVENTY STEPS cut in stone under a small Elder Sign
 * (logoPlan.ts says when each part takes light, logoArt.ts draws it; round 38: the flight of treads
 * is gone). One canvas of coarse pixels, drawn at two screen pixels each, made once and kept: a page
 * of the title that is built again takes the same canvas, so the lighting is not played twice. It runs while it is on the page and the tab is showing.
 * 2026-12-28: its fire is brought by the seventy lights of the water behind it (ui/deep.ts), which are told where in each letter to go, and when. 2026-12-30: it stands in
 * front of a great heart that beats there, and each beat's light catches its edges as it goes by (ui/titlePulse.ts).
 */

import { LETTERS, letterOf, SEVENTY } from '../render/deep/seventy';
import type { Spot } from './deep';
import { buildLogoArt, type LogoArt } from './logoArt';
import { letterBehind, letterTime, LOGO } from './logoPlan';
import { reducedMotion } from './menuFx';
import { titlePulse } from './titlePulse';

export interface Logo {
  readonly canvas: HTMLCanvasElement;
  /** Cuts the letters, if they are not cut yet (a tenth of a second's work: ui/ready.ts has it done before the title opens). */
  cut(): void;
  /** Starts the lighting from its beginning: the title opened at `at` (performance.now()). */
  play(at?: number): void;
  /** Where on the page each of the seventy lights is to go as the canvas stands now, and when it is there (seconds after the opening): the letter takes fire as they come. */
  spots(): Spot[];
}

/** Seconds from the first of a letter's lights to the last: the most of them are there as it takes fire. */
const GATHERS = 0.12;

let made: Logo | null = null;

export function wordmark(): Logo {
  if (made) return made;
  const [w, h] = LOGO.size;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  canvas.style.cssText = `display:block;margin:0 auto 6px;width:${w * 2}px;max-width:94%;height:auto;aspect-ratio:${w}/${h};image-rendering:pixelated`;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Seventy Steps');
  const ctx = canvas.getContext('2d');
  let art: LogoArt | null = null;
  const image = ctx?.createImageData(w, h);
  let began = performance.now();
  let running = false;
  const frame = (now: number): void => {
    if (!canvas.isConnected) return void (running = false); // taken off the page: it stops until it is put back
    if (ctx && image && !document.hidden) {
      const beats = titlePulse.beats(now);
      cut().paint(image.data, Math.max(0, now - began) / 1000, (w, k) => (reducedMotion() ? 0 : letterBehind(w, k, beats)));
      ctx.putImageData(image, 0, 0);
    }
    requestAnimationFrame(frame);
  };
  const cut = (): LogoArt => (art ??= buildLogoArt());
  const run = (): void => {
    if (running) return;
    running = true;
    requestAnimationFrame(frame);
  };
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true }); // put back on a new page: it runs again
  made = {
    canvas,
    cut: () => void cut(),
    play(at = performance.now()) {
      began = at;
      run();
    },
    spots() {
      const box = canvas.getBoundingClientRect();
      const first = LOGO.words[0].text.length;
      const places = LETTERS.map((n, l) => (l < first ? cut().spots(0, l, n) : cut().spots(1, l - first, n)));
      const taken = LETTERS.map(() => 0);
      return Array.from({ length: SEVENTY }, (_, i) => {
        const l = letterOf(i);
        const n = taken[l]++;
        const [x, y] = places[l][n];
        const lit = l < first ? letterTime(0, l) : letterTime(1, l - first);
        return { x: box.left + ((x + 0.5) / w) * box.width, y: box.top + ((y + 0.5) / h) * box.height, at: lit + 0.04 - GATHERS * (n / (LETTERS[l] - 1)) };
      });
    },
  };
  return made;
}

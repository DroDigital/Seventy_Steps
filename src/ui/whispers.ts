/**
 * What is said low (round 34, 2026-12-29 out of ui/hud.ts): a line someone near says to themselves, and the name and the words of a secret found or come back to. It stands over everything else in the
 * middle column, in italics, comes in over half a second and goes over the last second and a half. Its size and the band behind it are the captions' (Settings › Accessibility).
 */

import { story, t } from '../core/i18n';
import { HEARD } from '../data/tuning';
import type { Game } from '../systems/components';
import { CAPTION_BAND } from './captions';
import type { CentreColumn } from './centreColumn';
import { el, setStyle } from './hudKit';

export interface Whispers {
  /** `seen`: nothing lies over the picture. */
  update(now: number, seen: boolean): void;
}

export function createWhispers(g: Game, column: CentreColumn): Whispers {
  const slot = column.slot();
  const it = el('', '', slot.root);
  it.className = 'heard';
  let at = -Infinity;
  const mutter = (name: string, text: string): void => {
    const band = document.createElement('span'); // (the band, where asked for, follows each wrapped line)
    band.style.cssText = CAPTION_BAND;
    const who = document.createElement('span');
    who.className = 'who';
    who.textContent = name;
    band.append(who, text);
    it.replaceChildren(band);
    at = performance.now();
  };
  g.events.on('Overheard', (e) => mutter(story(e.name), t('hud.quoted', { text: story(e.text) })));
  // A secret found, or come back to, is a quiet line low on the screen, not great words (they were long, and the place's own words came with them: asked in a later round)
  g.events.on('PoiFound', (e) => mutter(story(e.name), story(e.line)));
  g.events.on('PoiAgain', (e) => mutter(story(e.name), story(e.line)));
  return {
    update(now, seen) {
      const [age, left] = [now - at, HEARD.shown * 1000 - (now - at)];
      const shown = Math.min(1, Math.max(0, Math.min(age / 500, left / 1500)));
      slot.show(shown > 0 && seen);
      if (shown > 0) setStyle(it, 'opacity', shown.toFixed(2));
    },
  };
}

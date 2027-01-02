/**
 * What is said low (round 34, 2026-12-29 out of ui/hud.ts): a line someone near says to themselves, and the name and the words of a secret found or come back to. It stands over everything else in the
 * middle column, in italics, comes in over half a second and goes over the last second and a half. Its size and the band behind it are the captions' (Settings › Accessibility).
 *
 * In the same place stands what the investigator sees of what he has just done (2026-12-28; ui/seenLine.ts): where he set something down or did what he was sent to do, what he said aloud where somebody had
 * stood, and what is to be seen of whoever is in his care. That is read first: nobody is heard muttering over it, and what the same press has brought about (the errand done, its pay) is said after it.
 */

import { story, t } from '../core/i18n';
import { CRICKETS_AGAIN, CRICKETS_GO_ON, CRICKETS_STOP, WENT_ON } from '../data/cutscenesClaim';
import { HEARD } from '../data/tuning';
import type { Game } from '../systems/components';
import { laidWords } from '../systems/laying';
import { CAPTION_BAND } from './captions';
import type { CentreColumn } from './centreColumn';
import { el, setStyle } from './hudKit';
import { createNoticeClock } from './noticeFade';
import { createSeenLines } from './seenLine';

export interface Whispers {
  /** `held`: something lies over the picture, or a scene has it: nothing is read here now, and the time of what was seen stands still. */
  update(page: number, held: boolean): void;
  /** What was seen stands here, or waits to: nothing that must be read is said beside it. */
  readonly busy: boolean;
  /** Something is being read here: what was seen, or what somebody near said to themselves. */
  readonly reading: boolean;
  /** A death, a fall: what was seen goes, and is not seen again. */
  clear(): void;
}

/** What else is read in the middle of the screen, as far as this has to know of it. */
export interface Others {
  /** Nothing else is being read there, and it can be read. */
  free(): boolean;
  /** What must be read waits, from now until what was seen has been. */
  wait(): void;
}

export function createWhispers(g: Game, column: CentreColumn, others: Others = { free: () => true, wait: () => {} }): Whispers {
  const slot = column.slot();
  const it = el('', '', slot.root);
  it.className = 'heard';
  const clock = createNoticeClock(performance.now());
  const seen = createSeenLines();
  let at = -Infinity; // when somebody last said something low
  const write = (text: string, name = ''): void => {
    const band = document.createElement('span'); // (the band, where asked for, follows each wrapped line)
    band.style.cssText = CAPTION_BAND;
    if (name) {
      const who = document.createElement('span');
      who.className = 'who';
      who.textContent = name;
      band.append(who);
    }
    band.append(text);
    it.replaceChildren(band);
  };
  const mutter = (name: string, text: string): void => {
    if (seen.opacity(clock.now) > 0) return; // (it is longer than they are, and is said once)
    write(text, name);
    at = performance.now();
  };
  /** What was seen comes up once nothing else is being read, here or anywhere. */
  const next = (page: number): void => {
    const words = seen.step(clock.now, page - at >= HEARD.shown * 1000 && others.free());
    if (words) write(words);
  };
  const see = (...texts: string[]): void => {
    const said = texts.filter(Boolean);
    if (!said.length) return;
    for (const words of said) seen.say(words);
    next(performance.now());
    others.wait();
  };
  const told = (english: string | undefined): string => (english ? story(english) : '');

  g.events.on('Overheard', (e) => mutter(story(e.name), t('hud.quoted', { text: story(e.text) })));
  // A secret found, or come back to, is a quiet line low on the screen, not great words (they were long, and the place's own words came with them: asked in a later round)
  g.events.on('PoiFound', (e) => mutter(story(e.name), story(e.line)));
  g.events.on('PoiAgain', (e) => mutter(story(e.name), story(e.line)));
  g.events.on('Laid', (e) => see(told(laidWords(e.thing, e.spot))));
  g.events.on('Visited', (e) => see(told(e.seen)));
  g.events.on('CareSeen', (e) => see(told(e.words))); // (while somebody is in his care: systems/careWords.ts)
  // the one word before the thing in the night sky, and, for whoever looked away from it, the one after (docs/OUTSIDENESS.md 4.3); and where it went by without being seen, what he tells himself
  let stopped = false;
  g.events.on('Claiming', () => {
    see(story(stopped ? CRICKETS_AGAIN : CRICKETS_STOP));
    stopped = true;
  });
  g.events.on('ClaimBroken', (e) => see(e.passed ? story(CRICKETS_GO_ON) : ''));
  g.events.on('Claimed', (e) => {
    stopped = false; // (the next journey's crickets have not stopped before)
    see(e.away ? story(WENT_ON) : '');
  });
  g.events.on('SaidAloud', (e) => see(t('hud.quoted', { text: story(e.words) }), told(e.then))); // (he has no voice: his words are read, and then what comes of them)

  return {
    get busy() {
      return seen.busy;
    },
    get reading() {
      return seen.busy || performance.now() - at < HEARD.shown * 1000;
    },
    clear: () => seen.clear(),
    update(page, held) {
      clock.set(page, held);
      next(page);
      const [age, left] = [page - at, HEARD.shown * 1000 - (page - at)];
      const mutters = Math.min(1, Math.max(0, Math.min(age / 500, left / 1500)));
      const shown = Math.max(mutters, seen.opacity(clock.now));
      slot.show(shown > 0 && !held);
      if (shown > 0) setStyle(it, 'opacity', shown.toFixed(2));
    },
  };
}

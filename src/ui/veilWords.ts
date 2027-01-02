/**
 * What is said in the dark between two places (2026-12-28, asked: the loading screen brought up to the standard of the rest; docs/VEIL.md): the name of
 * where we are bound, under the sign, and a line to read under that. The name comes a letter at a time, each out of a violet light that sinks into
 * bone; the line a moment after it. Nothing that is said is snatched away: a line that could not be read in so short a dark stays on over the world
 * that comes, for as long as it wants to be read in, sinking out of the investigator's way; and in a long wait another comes in its place. All that moves here is an opacity or a shift,
 * which the browser goes on drawing while the page itself is busy making the world.
 */

import { INK, readSeconds, VEIL } from '../data/uiMood';
import { CAPTION_BAND, captionSize } from './captions';
import { BONE, el, PERIOD } from './hudKit';
import { inkDelays, inkLetters, inkSeed } from './inkTitle';
import { nameUnderVeil, nextLore } from './loreLine';
import { reducedMotion } from './menuFx';
import { HALO_SMALL } from './softShade';
import { sentencesOf, typeset } from './typeset';
import { hudScale, PICTURE_LAYER } from './uiScale';

export interface VeilWords {
  /** What is to be said from now on: a place's name, and the line under it (none given: the next of the lore lines); nothing at all without a name. `taught`: the line teaches, and each of its sentences stands whole on a row of its own where one row does not hold them all. */
  say(name: string, line?: string, taught?: boolean): void;
  /** Nothing of the world stands: they come out of the dark, so many seconds from now (nothing, where they are there already). It is the browser that waits: the page may be held up by then. */
  come(after?: number): void;
  /** The world comes: the name goes, and the line, unless it is still to be read. */
  go(): void;
  /** Whether something of the page's own stands over the world: a line that stayed on is not to be read through it. */
  hide(on: boolean): void;
  /** A line stayed on and stands over the world, low on the picture: what the HUD would say there waits for it (ui/hud.ts). */
  readonly stays: boolean;
}

const VIOLET = '#9b6bff';
const LIGHT = `0 0 .12em ${VIOLET},0 0 .45em #7a35e0,0 0 1em #6a0dad`;
const DUSK = '0 0 .7em #6a0dad88,0 .03em .1em #000,0 0 .3em #000b'; // what is left of that light behind the letters

/** How large a name of `n` letters is set (px at UI scale 1): the long ones smaller, so that every one is on one line. */
export const nameSize = (n: number): number => VEIL.name.size * Math.min(1, VEIL.name.fit / Math.max(1, n));

/** Seconds more that `line` wants to stand, once it has been there to be read for `seen`: none where that is as good as done. */
export const leftToRead = (line: string, seen: number): number => {
  const left = readSeconds(line) - seen;
  return line && left > VEIL.lingers ? left : 0;
};

/** Where the middle of a line `tall` px high comes to rest on a picture `height` px high, at UI scale `scale`: low, but never on the HUD's prompt, which a small window sets higher up for its size. */
export const restsAt = (height: number, tall: number, scale: number): number => Math.min(height * VEIL.stays.at, height - VEIL.stays.clear * scale - tall / 2);

/** `place` hears where the name and the line stand on the page, and that there are none (the water is quiet behind them: ui/deep.ts). */
export function createVeilWords(place: (name: DOMRect | null, line: DOMRect | null) => void): VeilWords {
  const root = el(`${PICTURE_LAYER};z-index:8;pointer-events:none;display:none;text-align:center;color:${BONE};font-family:${PERIOD};font-synthesis:none;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility`);
  root.dataset.veilWords = '';
  const column = el('position:absolute;left:0;right:0;top:61.5%;display:flex;flex-direction:column;align-items:center', '', root);
  const over = el(`position:relative;white-space:nowrap;line-height:1.2;letter-spacing:${VEIL.name.spacing}em;padding-left:${VEIL.name.spacing}em`, '', column); // (the gap its spacing leaves after the last letter, before the first: the name stands on the middle)
  const light = el(`position:absolute;inset:0;padding-left:inherit;color:${VIOLET};text-shadow:${LIGHT}`, '', over);
  light.setAttribute('aria-hidden', 'true');
  const letters = el(`position:relative;text-shadow:${DUSK}`, '', over);
  // (no wider than the HUD's own middle on a narrow picture, ui/hudCss.ts: it may stand on between the counts and the hints)
  const under = el(`max-width:min(600px,62%);margin-top:26px;font-style:italic;letter-spacing:.015em;line-height:1.5;font-size:${captionSize(17)};text-wrap:balance;text-shadow:${HALO_SMALL}`, '', column);
  const read = el(`display:inline;${CAPTION_BAND}`, '', under);
  document.body.append(root);

  let [name, line] = ['', '']; // what is to be said, or is
  let teaches = false; // the line is what a blow teaches
  let there = false; // they stand in the dark
  let since = 0; // when the line could first be read (performance.now())
  let moving: Animation[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const later = (seconds: number, fn: () => void): void => {
    clearTimeout(timer);
    timer = setTimeout(fn, seconds * 1000);
  };
  const clear = (): void => {
    clearTimeout(timer);
    for (const a of moving) a.cancel();
    moving = [];
  };
  const gone = (): void => {
    clear();
    root.style.display = 'none';
  };
  const placed = (): void => place(letters.getBoundingClientRect(), read.getBoundingClientRect());
  const fades = (what: HTMLElement, seconds: number): void => void moving.push(what.animate([{ opacity: Number(getComputedStyle(what).opacity) }, { opacity: 0 }], { duration: seconds * 1000, easing: 'ease-in', fill: 'both' }));
  /** The line, its quotes and apostrophes as its language prints them. */
  const write = (bySentence: boolean): void => {
    const rows = bySentence ? sentencesOf(typeset(line)) : [];
    read.style.cssText = rows.length > 1 ? 'display:inline-block' : `display:inline;${CAPTION_BAND}`;
    if (rows.length < 2) return void (read.textContent = typeset(line));
    read.replaceChildren();
    rows.forEach((words, i) => {
      if (i) read.append(' ');
      el(`display:inline;${CAPTION_BAND}`, words, el('display:inline-block', '', read));
    });
  };
  const set = (): void => {
    over.style.fontSize = `${nameSize([...name].length).toFixed(1)}px`;
    inkLetters(light, name);
    inkLetters(letters, name);
    write(teaches);
  };
  const lineComes = (delay: number): void => {
    const [from, to] = [reducedMotion() ? 'none' : 'translateY(5px)', 'none'];
    moving.push(under.animate([{ opacity: 0, transform: from }, { opacity: 0.9, transform: to }], { duration: VEIL.loreRise, delay, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' }));
    since = performance.now() + delay + VEIL.loreRise * 0.4;
    later((delay + VEIL.loreRise) / 1000 + readSeconds(line) + VEIL.rests, another);
  };
  /** The wait is long, and the line read: another comes in its place. */
  function another(): void {
    if (!there) return;
    const out = under.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 480, easing: 'ease-in', fill: 'both' });
    moving.push(out);
    later(0.56, () => {
      line = nextLore();
      write(false);
      placed();
      lineComes(0);
    });
  }

  const self: VeilWords = {
    say(text, own, taught = false) {
      const stands = root.style.display !== 'none';
      [name, line] = [text, text ? own ?? nextLore() : ''];
      teaches = taught && !!own;
      if (there) { // (in the dark already: these stand there from now on)
        gone();
        there = false;
        if (name) self.come();
        else place(null, null);
      } else if (stands) { // a line of the journey before, still to be read: it makes way
        clearTimeout(timer);
        fades(under, VEIL.out);
        later(VEIL.out + 0.05, gone);
      }
    },
    come(after = 0) {
      if (there) return;
      there = true;
      if (!name) return;
      clear();
      set();
      Object.assign(root.style, { display: 'block', visibility: 'visible' });
      nameUnderVeil(name);
      placed();
      const { span, letter, sink, glow } = VEIL.name;
      if (reducedMotion()) {
        for (const s of light.children) (s as HTMLElement).style.opacity = '0';
        moving = [over.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: after * 1000, easing: 'ease-out', fill: 'both' })];
      } else {
        const delays = inkDelays(letters.children.length, inkSeed(name), span, INK.jitter).map((s) => s + after);
        [...light.children].forEach((s, i) => moving.push(s.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2, easing: 'ease-in-out' }, { opacity: 0 }], { duration: glow * 1000, delay: delays[i]! * 1000, easing: 'ease-out', fill: 'both' })));
        [...letters.children].forEach((s, i) => moving.push(s.animate([{ opacity: 0, transform: `translateY(${sink}px)` }, { opacity: 1, transform: 'none' }], { duration: letter * 1000, delay: delays[i]! * 1000 + 90, easing: 'ease-out', fill: 'both' })));
        moving.push(over.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 1, fill: 'both' }));
      }
      lineComes(VEIL.loreDelay + after * 1000);
    },
    go() {
      if (!there) return;
      there = false;
      if (!name) return;
      clearTimeout(timer);
      place(null, null);
      fades(over, VEIL.out);
      const left = leftToRead(line, Math.max(0, performance.now() - since) / 1000);
      if (!left) {
        fades(under, VEIL.out);
        later(VEIL.out + 0.05, gone);
        return;
      }
      const [whole, stands] = [root.getBoundingClientRect(), read.getBoundingClientRect()];
      const scale = hudScale(); // (that of the layer they stand in)
      const down = Math.max(0, whole.top + restsAt(whole.height, stands.height, scale) - (stands.top + stands.height / 2)) / scale;
      if (reducedMotion()) { // (it is not to move: it goes, and is there)
        moving.push(under.animate([{ opacity: 0.9 }, { opacity: 0, offset: 0.4 }, { opacity: 0, transform: `translateY(${down}px)`, offset: 0.401 }, { opacity: 0.9, transform: `translateY(${down}px)` }], { duration: VEIL.stays.takes * 1000, fill: 'both' }));
      } else moving.push(under.animate([{ transform: 'none' }, { transform: `translateY(${down}px)` }], { duration: VEIL.stays.takes * 1000, easing: 'cubic-bezier(.45,0,.15,1)', fill: 'both' }));
      later(left, () => {
        fades(under, VEIL.lingers);
        later(VEIL.lingers + 0.05, gone);
      });
    },
    hide: (on) => void (root.style.visibility = on && !there ? 'hidden' : 'visible'),
    get stays() {
      return !there && root.style.display === 'block';
    },
  };
  return self;
}

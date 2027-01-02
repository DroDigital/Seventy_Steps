/**
 * The new game's opening (playtest round 1; round 39: short cards, a narrator, mist): a telegram and the
 * investigator's notebook, a card at a time out of the mist over black, each read aloud (data/intro.ts), before
 * they wake in the dream. A card's words gather out of ash (ui/ashFx.ts), the narrator reads them, and they blow
 * away as ash before the next comes back; the last goes, and then the mist itself. A card turns by itself when its reading is done;
 * E, Enter or Space (pad A) turns it sooner, Esc (pad B) skips to the end. With no recording to hear, a card waits
 * as long as it takes to read. One page throughout, its place never moving: the cards are its own to change (a
 * page change would drift the old words away over the new). The world waits until it is done (main.ts).
 * 2026-12-28: its mist rises over the dark water we have sunk through (ui/deep.ts), which moves until it is hidden (`up`). 2026-12-30: and it is there
 * again before the mist falls away (`goes`), which had faded to black, and then cut to it.
 * 2027-01-02: what he writes later is read in the same way, a page by itself, with the world going on behind it, half heard (`tell`; ui/readEntry.ts).
 */

import { story, t } from '../core/i18n';
import { INTRO, NARRATOR, introText, type IntroCard } from '../data/intro';
import { createSpeech } from '../render/audio/speech';
import type { AudioEngine } from '../render/audio/engine';
import { createAshCard, type AshCard } from './ashCard';
import { ACCENT, createScreen, el, muteMenus, type Page } from './menuKit';
import { BRIGHT, INK } from './menuParts';
import { introMist } from './skins/mist';
import { keyLayout } from '../core/bindings';
import { deviceInUse } from '../core/device';
import { PAD_BUTTON } from '../core/padMap';
import { glyph } from './glyphs';

export interface Intro {
  readonly open: boolean;
}

const BEFORE = 2.0; // seconds from a card's first grain returning to its voice: the words gather out of the ash first
const AFTER = 1.6; // and after the voice, the card is let rest
const READ = 0.34; // seconds a word takes to read, for a card with no voice
const LATE = 3; // a recording that has not begun this many seconds after it was asked for will not
const IN = 2400; // ms for a card's words to come back out of the ash
const OUT = 2200; // ms for them to blow away
const OVERLAP = 0.75; // the next card begins to gather when this much of the last one's blowing away is done: no mist alone between them
const OPEN = 1500; // ms for the mist to come over the dark there was before it
const CLOSE = 1800; // ms for the mist to fade from over the water after the last card (a skip: half of it)
const PAD_A = PAD_BUTTON.a;
const KEY_CSS = `display:inline-flex;align-items:center;justify-content:center;min-width:24px;height:21px;padding:0 6px;box-sizing:border-box;border:1px solid ${ACCENT}70;border-radius:2px;background:rgba(10,8,16,.58);font-size:13px;letter-spacing:.4px;color:${BRIGHT}e8;text-shadow:0 1px 2px #000`;

function cornerPrompt(parent: HTMLElement, key: string, label: string, onClick: () => void): { box: HTMLElement; text: HTMLElement } {
  const box = el(parent, 'div', '', `display:inline-flex;align-items:center;gap:9px;cursor:pointer;color:${INK}c2;transition:color .2s ease,opacity .2s ease`);
  el(box, 'span', key, KEY_CSS + (deviceInUse() === 'pad' ? ';border-radius:11px' : '')); // (a pad's buttons are round, as on every page)
  const text = el(box, 'span', label, 'font-size:13px;letter-spacing:2.4px;text-transform:uppercase;text-shadow:0 1px 3px #000c');
  box.addEventListener('pointerenter', () => void (box.style.color = BRIGHT));
  box.addEventListener('pointerleave', () => void (box.style.color = `${INK}c2`));
  box.addEventListener('click', onClick);
  return { box, text };
}

/** What is told on a page of its own: the cards, and what becomes of everything else meanwhile. */
export interface Telling {
  readonly cards: readonly IntroCard[];
  /** What the key that turns the last of them is called. */
  readonly last: string;
  /** Which ash it is made of: another number, another drift. */
  readonly seed?: number;
  readonly engine?: AudioEngine;
  /** How far the world that goes on behind it is let under while it is told, 0 to 1 (audio/deepBus.ts): none is heard behind the opening. */
  readonly under?: number;
  /** The mist lies over all there is, and nothing under it is seen... */
  up?(): void;
  /** ...it begins to fall away, and what is under it is... */
  goes?(): void;
  /** ...and it has. */
  done(): void;
}

/** The opening of a new game. */
export const showIntro = (done: () => void, engine?: AudioEngine, up?: () => void, goes?: () => void): Intro => tell({ cards: INTRO, last: t('intro.wake'), engine, up, goes, done });

export function tell({ cards, last: turned, seed = 1, engine, under = 0, up, goes, done }: Telling): Intro {
  muteMenus(true); // the opening has its theme and its narrator: the menus' sounds are not heard through it
  if (under) engine?.deep?.sink(under);
  const screen = createScreen(9, '#000', undefined, true, false, introMist);
  let i = 0;
  let over = false;
  let turning = false;
  let timer = 0;
  let stage: HTMLElement | null = null;
  let hint: HTMLElement | null = null;
  let row: HTMLElement | null = null;
  let cadence: HTMLElement | null = null;
  let pips: HTMLElement[] = [];
  let ash: AshCard | null = null; // the card on the stage, drawn on a canvas (ui/ashCard.ts)
  let padWas = false;
  let rest: (seconds: number) => void = () => undefined; // sets the card's turn, from when its voice begins
  const voice = engine ? createSpeech(engine, undefined, (_s, _t, buf, rate) => rest(buf.duration / rate)) : null;
  const later = (ms: number, fn: () => void): void => void (timer = window.setTimeout(fn, ms));

  /** The mist and all fade from over the water, and the world is let in. */
  const finish = (skipped: boolean): void => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    voice?.stop();
    if (under) engine?.deep?.sink(0);
    goes?.();
    const ms = skipped ? CLOSE / 2 : CLOSE;
    screen.root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => undefined).then(() => {
      screen.close(true);
      muteMenus(false);
      screen.root.getAnimations().forEach((a) => a.cancel());
      done();
    });
  };

  /** Marks the current card and the cards already read. */
  const syncPips = (): void => {
    pips.forEach((pip, k) => {
      const active = k === i;
      const donePip = k < i;
      pip.style.background = active ? `${ACCENT}80` : donePip ? `${ACCENT}38` : 'transparent';
      pip.style.borderColor = active ? `${ACCENT}99` : donePip ? `${ACCENT}55` : `${ACCENT}33`;
    });
  };

  /** Card `i`'s words on the stage (coming back out of the ash, or whole at once when the page is only drawn again). */
  function show(fade: boolean, keep = false): void {
    if (!stage || !hint) return;
    const c = cards[i]!;
    if (!keep) stage.replaceChildren();
    ash = createAshCard(stage, { heading: story(c.heading), body: story(introText(c)), telegram: !!c.telegram }, seed + i); // (the narrator reads the English: c.say)
    if (fade) void ash.form(IN);
    else ash.hold();
    hint.textContent = i < cards.length - 1 ? t('intro.goOn') : turned;
    syncPips();
  }

  /** Card `i`, its lines coming out of the mist one after another, and its reading after a breath. */
  function card(keep = false): void {
    if (!stage) return;
    const c = cards[i]!;
    show(true, keep);
    turning = false;
    rest = (seconds) => {
      clearTimeout(timer);
      later((seconds + AFTER) * 1000, turn);
    };
    const words = story(introText(c)).split(/\s+/).length; // (read by eye in the language shown)
    later(BEFORE * 1000, () => {
      voice?.say(NARRATOR, c.say);
      later(LATE * 1000, () => rest(Math.max(2, words * READ - LATE))); // no voice began: read it by eye
    });
  }

  /** The card's words blow away as ash; then the next comes back out of it, or the end. */
  function turn(): void {
    if (over || turning || !stage || !ash) return;
    turning = true;
    clearTimeout(timer);
    voice?.stop();
    const last = i === cards.length - 1;
    const fading = last && row && cadence ? [row, cadence].map((part) => part.animate(
      [{ opacity: getComputedStyle(part).opacity }, { opacity: 0 }],
      { duration: OUT, easing: 'ease-in', fill: 'forwards' },
    ).finished.catch(() => undefined)) : [];
    const old = ash;
    void Promise.all([old.dissolve(OUT), ...fading]).then(() => {
      if (over) return;
      if (last) return finish(false); // the words gone first, then the mist (the loading under it is not seen through the last of them)
      old.remove();
    });
    if (!last) later(OUT * OVERLAP, () => (i++, card(true))); // the old card's last grains drift on under the new
  }

  const page: Page = {
    back: () => (cards.length > 1 ? finish(true) : turn()),
    keys: (e) => void (e.type === 'keydown' && !e.repeat && (e.code === keyLayout.interact || e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && turn()),
    pad: (p) => {
      const down = !!p.buttons[PAD_A]?.pressed;
      if (down && !padWas) turn();
      padWas = down;
    },
    build(p) {
      const again = stage !== null; // drawn again (the player took up the other device: its buttons are named): the card stays where it is in its reading
      // A stage of one height for every card, so nothing moves as they change: the heading always where it was.
      p.style.overflow = 'visible'; // the panel's box must not cut the ash off: its edge was seen in the drift
      stage = el(p, 'div', '', 'height:13.5em;display:flex;flex-direction:column;justify-content:flex-start');
      // The cadence sits below the stage and keeps the card at its original position.
      const pipRow = el(p, 'div', '', 'position:absolute;left:0;right:0;margin-top:4px;display:flex;justify-content:center;gap:9px;pointer-events:none');
      pipRow.setAttribute('aria-hidden', 'true');
      cadence = pipRow;
      pips = cards.length < 2 ? [] : cards.map(() => el(pipRow, 'span', '', 'box-sizing:border-box;width:5px;height:5px;border:1px solid;transform:rotate(45deg);transition:background .45s ease,border-color .45s ease'));
      // the keys, in the screen's two lower corners (on the root, not the panel: the panel is the words' own)
      screen.root.querySelector('[data-keys]')?.remove();
      row = document.createElement('div');
      row.dataset.keys = '';
      row.style.cssText = 'position:absolute;left:32px;right:32px;bottom:24px;display:flex;justify-content:space-between;align-items:center;opacity:0;zoom:var(--ui,1)';
      screen.root.append(row);
      if (again) row.style.opacity = '0.78';
      else row.animate([{ opacity: 0 }, { opacity: 0.78 }], { duration: 2000, delay: 1400, fill: 'forwards' }); // what the keys do, faint, once the first words are out
      if (cards.length > 1) cornerPrompt(row, glyph('back'), t('intro.skip'), () => finish(true)); // (of one page alone nothing is left to be skipped: both keys turn it)
      else row.style.justifyContent = 'flex-end';
      hint = cornerPrompt(row, glyph('interact'), '', turn).text;
      if (!again) card();
      else if (!turning) show(false);
      else syncPips();
    },
  };
  screen.show(page);
  screen.root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: OPEN, easing: 'ease-in-out' }).finished.catch(() => undefined).then(() => void (over || up?.())); // (skipped before it was up: the water is seen again already)
  return {
    get open() {
      return screen.open;
    },
  };
}

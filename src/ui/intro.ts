/**
 * The new game's opening (playtest round 1; round 39: short cards, a narrator, mist): a telegram and the
 * investigator's notebook, a card at a time out of the mist over black, each read aloud (data/intro.ts), before
 * they wake in the dream. A card's words gather out of ash (ui/ashFx.ts), the narrator reads them, and they blow
 * away as ash before the next comes back; the last goes, and then the mist itself. A card turns by itself when its reading is done;
 * E, Enter or Space (pad A) turns it sooner, Esc (pad B) skips to the end. With no recording to hear, a card waits
 * as long as it takes to read. One page throughout, its place never moving: the cards are its own to change (a
 * page change would drift the old words away over the new). The world waits until it is done (main.ts).
 */

import { story, t } from '../core/i18n';
import { INTRO, NARRATOR, introText } from '../data/intro';
import { createSpeech } from '../render/audio/speech';
import type { AudioEngine } from '../render/audio/engine';
import { createAshCard, type AshCard } from './ashCard';
import { elderAstrolabeSvg } from './menuFx';
import { ACCENT, createScreen, el, muteMenus, type Page } from './menuKit';
import { BRIGHT, INK } from './menuParts';
import { introMist } from './skins/mist';
import { keyLayout } from '../core/bindings';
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
const CLOSE = 1800; // ms for the mist to fade to black after the last card (a skip: half of it)
const PAD_A = PAD_BUTTON.a;
const KEY_CSS = `display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:18px;padding:0 5px;border:1px solid ${ACCENT}70;border-radius:2px;background:rgba(10,8,16,.58);font-size:10.5px;letter-spacing:.6px;color:${BRIGHT}e8;text-shadow:0 1px 2px #000`;

function cornerPrompt(parent: HTMLElement, key: string, label: string, onClick: () => void): { box: HTMLElement; text: HTMLElement } {
  const box = el(parent, 'div', '', `display:inline-flex;align-items:center;gap:9px;cursor:pointer;color:${INK}c2;transition:color .2s ease,opacity .2s ease`);
  el(box, 'span', key, KEY_CSS);
  const text = el(box, 'span', label, 'font-size:11px;letter-spacing:2.4px;text-transform:uppercase;text-shadow:0 1px 3px #000c');
  box.addEventListener('pointerenter', () => void (box.style.color = BRIGHT));
  box.addEventListener('pointerleave', () => void (box.style.color = `${INK}c2`));
  box.addEventListener('click', onClick);
  return { box, text };
}

export function showIntro(done: () => void, engine?: AudioEngine): Intro {
  muteMenus(true); // the opening has its theme and its narrator: the menus' sounds are not heard through it
  const screen = createScreen(9, '#050408', undefined, true, false, introMist); // Obsidian Veil narration mist
  let i = 0;
  let over = false;
  let turning = false;
  let timer = 0;
  let stage: HTMLElement | null = null;
  let hint: HTMLElement | null = null;
  let row: HTMLElement | null = null;
  let pips: HTMLElement[] = [];
  let ash: AshCard | null = null; // the card on the stage, drawn on a canvas (ui/ashCard.ts)
  let padWas = false;
  let rest: (seconds: number) => void = () => undefined; // sets the card's turn, from when its voice begins
  const voice = engine ? createSpeech(engine, undefined, (_s, _t, buf, rate) => rest(buf.duration / rate)) : null;
  const later = (ms: number, fn: () => void): void => void (timer = window.setTimeout(fn, ms));

  /** The mist and all fade to black, and the world is let in. */
  const finish = (skipped: boolean): void => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    voice?.stop();
    const ms = skipped ? CLOSE / 2 : CLOSE;
    screen.root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => undefined).then(() => {
      screen.close(true);
      muteMenus(false);
      screen.root.getAnimations().forEach((a) => a.cancel());
      done();
    });
  };

  /** Syncs the subtle 5-diamond chapter cadence below the stage. */
  const syncPips = (): void => {
    pips.forEach((pip, k) => {
      const active = k === i;
      const donePip = k < i;
      pip.style.background = active ? ACCENT : donePip ? `${ACCENT}66` : 'transparent';
      pip.style.borderColor = active ? BRIGHT : donePip ? `${ACCENT}99` : `${ACCENT}44`;
      pip.style.boxShadow = active ? `0 0 8px ${ACCENT}aa` : 'none';
      pip.style.transform = `rotate(45deg) scale(${active ? 1.15 : 0.9})`;
    });
  };

  /** Card `i`'s words on the stage (coming back out of the ash, or whole at once when the page is only drawn again). */
  function show(fade: boolean, keep = false): void {
    if (!stage || !hint) return;
    const c = INTRO[i];
    if (!keep) stage.replaceChildren();
    ash = createAshCard(stage, { heading: story(c.heading), body: story(introText(c)), telegram: !!c.telegram }, i + 1); // (the narrator reads the English: c.say)
    if (fade) void ash.form(IN);
    else ash.hold();
    hint.textContent = i < INTRO.length - 1 ? t('intro.goOn') : t('intro.wake');
    syncPips();
  }

  /** Card `i`, its lines coming out of the mist one after another, and its reading after a breath. */
  function card(keep = false): void {
    if (!stage) return;
    const c = INTRO[i];
    show(true, keep);
    if (i > 0) screen.pulse?.();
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
    screen.stir(OUT);
    const last = i === INTRO.length - 1;
    const fading = last && row ? [row.animate([{ opacity: getComputedStyle(row).opacity }, { opacity: 0 }], { duration: OUT, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => undefined)] : [];
    const old = ash;
    void Promise.all([old.dissolve(OUT), ...fading]).then(() => {
      if (over) return;
      if (last) return finish(false); // the words gone first, then the mist (the loading under it is not seen through the last of them)
      old.remove();
    });
    if (!last) later(OUT * OVERLAP, () => (i++, card(true))); // the old card's last grains drift on under the new
  }

  const page: Page = {
    wide: 640,
    back: () => finish(true),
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
      const astro = el(p, 'div', '', 'top:50%;margin-top:-108px;opacity:.095');
      astro.className = 'sanctuary-astrolabe';
      astro.innerHTML = elderAstrolabeSvg(216);
      const topRule = el(p, 'div', '', 'display:flex;align-items:center;gap:10px;margin:0 12px 22px;opacity:.68');
      el(topRule, 'span', '', `flex:1;height:1px;background:linear-gradient(90deg,transparent,${ACCENT}66)`);
      el(topRule, 'span', '', `width:5px;height:5px;transform:rotate(45deg);border:1px solid ${ACCENT}aa`);
      el(topRule, 'span', '', `flex:1;height:1px;background:linear-gradient(270deg,transparent,${ACCENT}66)`);
      stage = el(p, 'div', '', 'height:10.5em;display:flex;flex-direction:column;justify-content:flex-start');
      const footRule = el(p, 'div', '', 'display:flex;align-items:center;justify-content:center;gap:14px;margin:14px 12px 0;opacity:.75');
      el(footRule, 'span', '', `flex:1;height:1px;background:linear-gradient(90deg,transparent,${ACCENT}44)`);
      const pipRow = el(footRule, 'div', '', 'display:inline-flex;align-items:center;gap:10px');
      pips = INTRO.map(() => el(pipRow, 'span', '', `width:4.5px;height:4.5px;border:1px solid ${ACCENT}44;transform:rotate(45deg);transition:background .45s ease,border-color .45s ease,box-shadow .45s ease,transform .45s ease`));
      el(footRule, 'span', '', `flex:1;height:1px;background:linear-gradient(270deg,transparent,${ACCENT}44)`);
      // the keys, in the screen's two lower corners (on the root, not the panel: the panel is the words' own)
      screen.root.querySelector('[data-keys]')?.remove();
      row = document.createElement('div');
      row.dataset.keys = '';
      row.style.cssText = 'position:absolute;left:32px;right:32px;bottom:24px;display:flex;justify-content:space-between;align-items:center;opacity:0';
      screen.root.append(row);
      if (again) row.style.opacity = '0.78';
      else row.animate([{ opacity: 0 }, { opacity: 0.78 }], { duration: 2000, delay: 1400, fill: 'forwards' }); // what the keys do, faint, once the first words are out
      cornerPrompt(row, glyph('back'), t('intro.skip'), () => finish(true));
      hint = cornerPrompt(row, glyph('interact'), '', turn).text;
      if (!again) card();
      else if (!turning) show(false);
      else syncPips();
    },
  };
  screen.show(page);
  return {
    get open() {
      return screen.open;
    },
  };
}

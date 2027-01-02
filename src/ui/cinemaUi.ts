/**
 * What a cutscene lays over the picture (playtest round 20): bars top and bottom that slide in, a
 * fade to a colour and back, a line said low on the screen, a horror's name with a line beneath it,
 * and the small hint that a key skips it. All of it sits under the menus (z 5, the pause menu's 6
 * above), and none of it takes a click. The scene's timing is cinema.ts's; each call here starts a
 * transition of the browser's own. A scene without bars has only the words, and in the corner the one
 * thing that can be done in it, with a line that fills while its key is held (2027-01-02).
 */

import { CAPTION_BAND, captionSize } from './captions';
import type { Tint } from '../data/cutscenes';
import { glyph } from './glyphs';
import { BONE, PERIOD } from './hudKit';
import { HALO, HALO_SMALL, softShade } from './softShade';

const COLOURS: Readonly<Record<Exclude<Tint, 'clear'>, string>> = {
  black: '#000',
  white: '#f4efe0',
  red: '#4a0606',
  violet: '#25093f',
  gold: '#e8cf8c',
  green: '#0d2a1c',
  cold: '#cfe3ee',
};
const BAR = 11.5; // % of the screen's height, each
const RISE = 1300; // ms a horror's name takes to come...
const GO = 1000; // ...and any words to go, once they have been up their time
const CUT = 280; // ms, and when they are cut short

export interface CinemaUi {
  /** The bars slide in (or out) over `seconds`. */
  bars(on: boolean, seconds?: number): void;
  /** A scene begins that has none. */
  open?(): void;
  /** The game is paused over the scene (or goes on): its words and its fades wait. */
  rest?(on: boolean): void;
  /** What a key held down does in it: the words, how far it has been held, and how plainly all that is to be seen (0: it is not there), each from 0 to 1. Every frame. */
  leave?(text: string, held: number, shown: number): void;
  /** The screen goes to `tint` (or, for clear, lifts) over `seconds`; a `seconds` of 0 is at once. */
  fade(tint: Tint, seconds: number): void;
  caption(text: string, hold: number): void;
  /** Pause or resume the current caption while an action holds the scene. */
  holdCaption?(on: boolean): void;
  title(name: string, line: string | undefined, hold: number): void;
  /** Shows or hides the skip hint. */
  hint(on: boolean): void;
  /** The act the scene is waiting on, or nothing. */
  ask?(text: string | null): void;
  /** The bars slide away over `seconds`, and the hint goes; the fade is left as it stands. The words stay the time they were given, over what follows, unless the scene was `cut` short. */
  clear(seconds?: number, cut?: boolean): void;
  /** The words go now, by a short fade: the scene is skipped, or is over and the investigator has fallen. */
  hush?(): void;
  /** Everything gone at once, the fade too. */
  wipe(): void;
}

const div = (css: string, parent: HTMLElement, text = ''): HTMLDivElement => {
  const d = document.createElement('div');
  d.style.cssText = css;
  d.textContent = text;
  parent.append(d);
  return d;
};

export function createCinemaUi(): CinemaUi {
  const root = div('position:fixed;inset:0;z-index:5;pointer-events:none;display:none;overflow:hidden', document.body);
  const veil = div('position:absolute;inset:0;background:#000;opacity:0', root);
  const bar = (edge: 'top' | 'bottom'): HTMLDivElement => div(`position:absolute;left:0;right:0;${edge}:0;height:${BAR}%;background:#000;transform:translateY(${edge === 'top' ? '-100%' : '100%'})`, root);
  const [top, bottom] = [bar('top'), bar('bottom')];
  const caption = div(`position:absolute;left:0;right:0;bottom:${BAR / 2}%;transform:translateY(50%);text-align:center;font:italic ${captionSize(22, true)}/1.5 ${PERIOD};letter-spacing:.06em;color:${BONE};text-shadow:0 0 10px #000,0 0 3px #000;opacity:0;padding:0 8vw`, root);
  const card = div(`position:absolute;left:0;right:0;bottom:${BAR + 3}%;display:flex;justify-content:center;text-align:center;opacity:0;padding:calc(14px * var(--ui, 1)) 0`, root);
  const words = div('position:relative;flex:none', card);
  const shade = softShade(words, 'calc(280px * var(--ui, 1))', 'calc(110px * var(--ui, 1))', 0.5);
  const name = div(`font-family:${PERIOD};font-size:calc(44px * var(--ui, 1));letter-spacing:.32em;color:#c9a45c;text-shadow:${HALO};white-space:nowrap`, words);
  const line = div(`font:italic calc(16px * var(--ui, 1))/1.5 ${PERIOD};letter-spacing:.12em;color:${BONE};opacity:.75;margin-top:calc(8px * var(--ui, 1));text-shadow:${HALO_SMALL};max-width:90vw`, words);
  const hint = div(`position:absolute;right:3vw;top:${BAR / 2 - 1}%;font:calc(11px * var(--ui, 1)) ${PERIOD};letter-spacing:.2em;color:${BONE};opacity:0`, root);
  const prompt = div(`position:absolute;left:0;right:0;top:${BAR + 3}%;text-align:center;font:calc(18px * var(--ui, 1)) ${PERIOD};letter-spacing:.16em;padding-left:.16em;color:#c9a45c;text-shadow:0 0 12px #000,0 0 3px #000;opacity:0`, root);
  const way = div(`position:absolute;right:3vw;top:${BAR / 2 - 1}%;opacity:0;text-align:right`, root);
  const wayWords = div(`font:calc(13px * var(--ui, 1)) ${PERIOD};letter-spacing:.2em;margin-right:-.2em;color:${BONE};text-shadow:${HALO_SMALL};white-space:nowrap`, way);
  const wayDone = div('height:max(1px, calc(1.5px * var(--ui, 1)));margin-top:calc(5px * var(--ui, 1));background:#c9a45c;box-shadow:0 0 3px #000;transform-origin:right;transform:scaleX(0)', way);
  let veilAnim: Animation | undefined;
  const resting: Animation[] = []; // what was under way when the game was paused over it
  let scene = 0; // which scene's bars these are: a scene begun since a clear keeps the layer

  const to = (node: HTMLElement, keyframes: Keyframe[], ms: number, easing = 'ease-out'): Animation => {
    const a = node.animate(keyframes, { duration: Math.max(1, ms), easing, fill: 'forwards' });
    const last = keyframes[keyframes.length - 1];
    a.onfinish = () => {
      Object.assign(node.style, last);
      a.cancel();
    };
    return a;
  };
  const shown = (node: HTMLElement, hold: number, rise: number): void => {
    node.getAnimations().forEach((a) => a.cancel());
    const all = rise + hold * 1000 + GO;
    node.animate([{ opacity: 0 }, { opacity: 1, offset: rise / all }, { opacity: 1, offset: (rise + hold * 1000) / all }, { opacity: 0 }], { duration: all, easing: 'ease-in-out', fill: 'forwards' });
  };
  /** Milliseconds until the last of the words has gone of itself. */
  const left = (): number => Math.max(0, ...[caption, card].flatMap((n) => n.getAnimations()).map((a) => Number(a.effect?.getComputedTiming().endTime ?? 0) - Number(a.currentTime ?? 0)));
  const cutWords = (): void => {
    for (const n of [caption, card]) {
      const now = Number(getComputedStyle(n).opacity) || 0;
      n.getAnimations().forEach((a) => a.cancel());
      n.style.opacity = '0';
      if (now > 0) to(n, [{ opacity: now }, { opacity: 0 }], CUT);
    }
  };
  const slide = (node: HTMLElement, edge: 'top' | 'bottom', on: boolean, seconds: number): void => {
    const [out, at] = [edge === 'top' ? '-100%' : '100%', 'translateY(0)'];
    const now = getComputedStyle(node).transform;
    to(node, [{ transform: now === 'none' ? (on ? `translateY(${out})` : at) : now }, { transform: on ? at : `translateY(${out})` }], seconds * 1000, 'ease-in-out');
  };

  const begins = (): void => {
    root.style.display = 'block';
    scene++;
    cutWords(); // (the last scene's, if they are still up)
  };

  return {
    open: begins,
    rest(on) {
      if (on === resting.length > 0) return;
      if (on) for (const a of root.getAnimations({ subtree: true })) a.playState === 'running' && (resting.push(a), a.pause());
      else for (const a of resting.splice(0)) a.playState === 'paused' && a.play(); // (only what was under way: one that has ended would begin anew)
    },
    leave(text, held, shown) {
      const words = shown > 0 ? `${glyph('interact')} · ${text}` : '';
      if (wayWords.textContent !== words) wayWords.textContent = words;
      way.style.opacity = String(Math.round(shown * 100) / 100);
      wayDone.style.transform = `scaleX(${held.toFixed(3)})`;
    },
    bars(on, seconds = 0.8) {
      root.style.display = 'block';
      if (on) begins();
      slide(top, 'top', on, seconds);
      slide(bottom, 'bottom', on, seconds);
    },
    fade(tint, seconds) {
      root.style.display = 'block';
      const from = Number(getComputedStyle(veil).opacity) || 0;
      veilAnim?.cancel();
      veil.style.opacity = String(from);
      if (tint !== 'clear') veil.style.background = COLOURS[tint];
      const goal = tint === 'clear' ? 0 : 1;
      if (seconds <= 0.02) veil.style.opacity = String(goal);
      else veilAnim = to(veil, [{ opacity: from }, { opacity: goal }], seconds * 1000, tint === 'clear' ? 'ease-out' : 'ease-in');
    },
    caption(text, hold) {
      const words = document.createElement('span'); // (the band, where asked for, follows each wrapped line)
      words.style.cssText = CAPTION_BAND;
      words.textContent = text;
      caption.replaceChildren(words);
      shown(caption, hold, 900);
    },
    holdCaption(on) {
      caption.getAnimations().forEach((a) => (on ? a.pause() : a.play()));
    },
    title(text, under, hold) {
      name.textContent = text;
      line.textContent = under ?? '';
      line.style.display = under ? 'block' : 'none';
      shade.getAnimations().forEach((a) => a.cancel());
      shade.style.opacity = '1';
      shown(card, hold, RISE);
      name.getAnimations().forEach((a) => a.cancel());
      name.animate([{ letterSpacing: '.26em', paddingLeft: '.26em' }, { letterSpacing: '.4em', paddingLeft: '.4em' }], { duration: RISE + hold * 1000 + GO, easing: 'linear', fill: 'forwards' });
    },
    hint(on) {
      hint.textContent = on ? `${glyph('back')} · skip` : '';
      hint.style.opacity = on ? '.45' : '0';
    },
    ask(text) {
      prompt.textContent = text ? `${glyph('interact')}  ${text}` : '';
      prompt.style.opacity = text ? '1' : '0';
    },
    clear(seconds = 0.8, cut = false) {
      prompt.style.opacity = way.style.opacity = '0';
      if (cut) cutWords();
      else to(shade, [{ opacity: 1 }, { opacity: 0 }], seconds * 1000); // the dark behind a name lifts with the bars: the ground it lies on is fought on now
      hint.style.opacity = '0';
      slide(top, 'top', false, seconds);
      slide(bottom, 'bottom', false, seconds);
      const mine = scene;
      setTimeout(() => void (mine === scene && Number(getComputedStyle(veil).opacity) < 0.01 && (root.style.display = 'none')), Math.max(seconds * 1000 + 700, left() + 100)); // the layer goes once its bars and its words have, unless another scene has taken it or a fade still shows
    },
    hush: cutWords,
    wipe() {
      for (const n of [caption, card, shade, veil, top, bottom]) n.getAnimations().forEach((a) => a.cancel());
      veilAnim = undefined;
      veil.style.opacity = caption.style.opacity = card.style.opacity = hint.style.opacity = prompt.style.opacity = way.style.opacity = '0';
      top.style.transform = 'translateY(-100%)';
      bottom.style.transform = 'translateY(100%)';
      root.style.display = 'none';
    },
  };
}

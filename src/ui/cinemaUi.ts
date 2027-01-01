/**
 * What a cutscene lays over the picture (playtest round 20): bars top and bottom that slide in, a
 * fade to a colour and back, a line said low on the screen, a horror's name with a line beneath it,
 * and the small hint that a key skips it. All of it sits under the menus (z 5, the pause menu's 6
 * above), and none of it takes a click. The scene's timing is cinema.ts's; each call here starts a
 * transition of the browser's own. A light that the screen has gone to may draw together again into
 * one point of it, what is behind it by then seen about it (2026-12-31: the moon that the opening ends in becomes the flame that the world comes out of).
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
const PART = 500; // ms a part of a sentence takes to come after the rest
/** A light that draws together: how large it is against the screen's longer side as it begins and as it ends, and ms that it burns on then, and takes to go out. */
const GATHERS = { from: 5.4, to: 0.03, stays: 140, goes: 420 } as const;

export interface CinemaUi {
  /** The bars slide in (or out) over `seconds`. */
  bars(on: boolean, seconds?: number): void;
  /** The screen goes to `tint` (or, for clear, lifts) over `seconds`; a `seconds` of 0 is at once. */
  fade(tint: Tint, seconds: number): void;
  /** The light that it has gone to draws together over `seconds` into a point at `at` (shares of the screen, from its top left), burns there a moment, and is out. */
  gather?(at: readonly [number, number], seconds: number): void;
  /** Words at the foot of the picture for `hold` seconds; of `parts` of them, each comes its own time after the first. */
  caption(text: string, hold: number, parts?: readonly { text: string; at: number }[]): void;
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
  const caption = div(`position:absolute;left:0;right:0;bottom:${BAR / 2}%;transform:translateY(50%);text-align:center;font:italic ${captionSize(22, true)}/1.5 ${PERIOD};letter-spacing:.06em;color:${BONE};text-shadow:0 0 10px #000,0 0 3px #000;opacity:0;padding:0 8vw;text-wrap:balance`, root); // (of two lines neither is a word left over)
  const card = div(`position:absolute;left:0;right:0;bottom:${BAR + 3}%;display:flex;justify-content:center;text-align:center;opacity:0;padding:calc(14px * var(--ui, 1)) 0`, root);
  const words = div('position:relative;flex:none', card);
  const shade = softShade(words, 'calc(280px * var(--ui, 1))', 'calc(110px * var(--ui, 1))', 0.5);
  const name = div(`font-family:${PERIOD};font-size:calc(44px * var(--ui, 1));letter-spacing:.32em;color:#c9a45c;text-shadow:${HALO};white-space:nowrap`, words);
  const line = div(`font:italic calc(16px * var(--ui, 1))/1.5 ${PERIOD};letter-spacing:.12em;color:${BONE};opacity:.75;margin-top:calc(8px * var(--ui, 1));text-shadow:${HALO_SMALL};max-width:90vw`, words);
  const hint = div(`position:absolute;right:3vw;top:${BAR / 2 - 1}%;font:calc(11px * var(--ui, 1)) ${PERIOD};letter-spacing:.2em;color:${BONE};opacity:0`, root);
  const prompt = div(`position:absolute;left:0;right:0;top:${BAR + 3}%;text-align:center;font:calc(18px * var(--ui, 1)) ${PERIOD};letter-spacing:.16em;padding-left:.16em;color:#c9a45c;text-shadow:0 0 12px #000,0 0 3px #000;opacity:0`, root);
  let veilAnim: Animation | undefined;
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
    node.getAnimations().forEach((a) => a.cancel()); // (one that was still on its way in would show again once this one is over, and leave its bar there)
    to(node, [{ transform: now === 'none' ? (on ? `translateY(${out})` : at) : now }, { transform: on ? at : `translateY(${out})` }], seconds * 1000, 'ease-in-out');
  };

  return {
    bars(on, seconds = 0.8) {
      root.style.display = 'block';
      if (on) {
        scene++;
        cutWords(); // (the last scene's, if they are still up)
      }
      slide(top, 'top', on, seconds);
      slide(bottom, 'bottom', on, seconds);
    },
    fade(tint, seconds) {
      root.style.display = 'block';
      const now = getComputedStyle(veil);
      const [from, was] = [Number(now.opacity) || 0, now.backgroundColor];
      veilAnim?.cancel();
      const [goal, colour] = tint === 'clear' ? [0, was] : [1, COLOURS[tint]];
      const first = { opacity: String(from), backgroundColor: from > 0 ? was : colour }; // (from one colour to another it goes through what lies between them)
      const last = { opacity: String(goal), backgroundColor: colour };
      Object.assign(veil.style, seconds <= 0.02 ? last : first);
      if (seconds > 0.02) veilAnim = to(veil, [first, last], seconds * 1000, tint === 'clear' ? 'ease-out' : 'ease-in');
    },
    gather([x, y], seconds) {
      const all = seconds * 1000 + GATHERS.stays + GATHERS.goes;
      const sphere = (light: string): HTMLDivElement => div(`position:absolute;left:${x * 100}%;top:${y * 100}%;width:100vmax;height:100vmax;margin:-50vmax 0 0 -50vmax;border-radius:50%;background:radial-gradient(closest-side,${light})`, root);
      const seen = getComputedStyle(veil).backgroundColor;
      // (as far off by every moment as it is by the one before, times as much: so a thing goes from us that goes at one pace. Its light warms on the way, from the moon's to a flame's.)
      const steps = Array.from({ length: 25 }, (_, i) => i / 24);
      const gone = steps.map((k) => ({ transform: `scale(${GATHERS.from * (GATHERS.to / GATHERS.from) ** (k * k * (3 - 2 * k))})`, offset: (k * seconds * 1000) / all }));
      const last = gone[gone.length - 1];
      const moon = sphere(`${seen} 0,${seen} 34%,rgb(196 184 255/.55) 47%,rgb(106 61 200/.22) 66%,transparent`);
      const flame = sphere('#fff3d6 0,#ffd28a 22%,rgb(255 168 74/.5) 42%,rgb(150 70 160/.18) 68%,transparent');
      const [to, out] = [{ duration: all, fill: 'forwards' } as const, GATHERS.goes / all];
      moon.animate(gone.concat({ ...last, offset: 1 }), to);
      flame.animate(gone.concat({ ...last, offset: 1 }), to);
      moon.animate([{ opacity: 1 }, { opacity: 1, offset: 0.4 * (1 - out) }, { opacity: 0, offset: 0.92 * (1 - out) }, { opacity: 0 }], to);
      flame.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 * (1 - out) }, { opacity: 1, offset: 0.86 * (1 - out) }, { opacity: 1, offset: 1 - out }, { opacity: 0 }], to).onfinish = () => [moon, flame].forEach((light) => light.remove());
      veilAnim?.cancel();
      veilAnim = undefined;
      veil.style.opacity = '0'; // (the sphere of it covers the screen as it begins)
    },
    caption(text, hold, parts = [{ text, at: 0 }]) {
      caption.replaceChildren(...parts.map((part, i) => {
        const words = document.createElement('span'); // (the band, where asked for, follows each wrapped line)
        words.style.cssText = CAPTION_BAND;
        if (i) words.style.paddingLeft = '0'; // (they stand as one sentence, and where it breaks does not change as the rest of it comes)
        if (i < parts.length - 1) words.style.paddingRight = '0';
        words.textContent = i ? ` ${part.text}` : part.text;
        if (part.at > 0) words.animate([{ opacity: 0 }, { opacity: 1 }], { duration: PART, delay: part.at * 1000, easing: 'ease-in-out', fill: 'both' });
        return words;
      }));
      shown(caption, hold, 900);
    },
    holdCaption(on) {
      for (const a of caption.getAnimations({ subtree: true })) {
        if (a.playState === 'finished') continue; // (one that is over would begin anew)
        if (on) a.pause();
        else a.play();
      }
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
      prompt.style.opacity = '0';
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
      veil.style.opacity = caption.style.opacity = card.style.opacity = hint.style.opacity = prompt.style.opacity = '0';
      top.style.transform = 'translateY(-100%)';
      bottom.style.transform = 'translateY(100%)';
      root.style.display = 'none';
    },
  };
}

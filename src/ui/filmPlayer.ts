/**
 * Shows a film (2026-12-25; data/film.ts, render/film): over a black that is there at once, its sets are made ready, and then its scenes run one
 * after another on the game's own canvas, each coming in over the end of the last where it says so, with the bars and the words of a cutscene
 * (ui/cinemaUi.ts), the narrator's voice where he has one, a loop beneath and the sounds of what happens. The world stands still meanwhile and none of it is drawn (main.ts). E, Enter or Space (pad A)
 * goes on to the next scene, Esc (pad B) to the end. When it is over the picture is left dark until `lift`.
 */

import { keyLayout } from '../core/bindings';
import { story, t } from '../core/i18n';
import { PAD_BUTTON } from '../core/padMap';
import { lengthOf, sentencesOf, type Film, type FilmBeat, type FilmScene } from '../data/film';
import { NARRATOR } from '../data/intro';
import type { SampleSetId } from '../data/samples';
import type { AudioEngine } from '../render/audio/engine';
import { createFilmBed } from '../render/audio/filmBed';
import { createSpeech } from '../render/audio/speech';
import { createFilmStage, type Ending, type FilmStage } from '../render/film/filmStage';
import { SETS } from '../render/film/sets';
import type { Pipeline } from '../render/pipeline';
import { createCinemaUi } from './cinemaUi';
import { cornerPrompt } from './cornerPrompt';
import { createFilmClock } from './filmClock';
import { glyph } from './glyphs';
import { BONE, PERIOD } from './hudKit';
import { createScreen, el, muteMenus, type Page } from './menuKit';
import { HALO_SMALL } from './softShade';

/** How a film went: seen to its end, skipped, or not to be drawn on this machine. */
export type Shown = 'seen' | 'skipped' | 'failed';

export interface FilmPlayer {
  /** A film is on: the world waits, and is not drawn. */
  readonly open: boolean;
  /** Makes a film's sets, compiles what draws them and fetches what is heard; `made` hears how much is done (0..1). */
  prepare(film: Film, made?: (share: number) => void): Promise<void>;
  /** Shows it. Resolves once it is over; the picture is dark by then, and stays so. */
  play(film: Film): Promise<Shown>;
  /** Draws the frame it is at. */
  draw(): void;
  /** Lets the dark it ended in go, over `seconds`: its bars stand until it has, so that a cutscene's own take over from them unseen. */
  lift(seconds?: number): void;
}

export interface FilmPlayerParts {
  pipeline: Pipeline;
  engine: AudioEngine;
  sample(set: SampleSetId, o: { gain?: number; pitch?: number }): void;
  /** Reduced motion: the lens keeps still but for its own moves. */
  calm(): boolean;
}

const LEAVE = 0.45; // seconds to black when a scene is passed over, and out of it again...
const END = 0.8; // ...and when the rest is
const KEYS_UP = 6000; // ms what the keys do stays shown, at the beginning and after any stir
const BEDS_WAIT = 1500; // ms the loops may keep a film waiting once its sets stand (they come only when sound has started)
const DATE = { at: 700, hold: 4200, fade: 1100 }; // ms
const SLOW = 1 / 32; // seconds a frame takes, on the whole, from which only one of two scenes that go over into each other is drawn anew

/** A scene in the language shown, its words cut into sentences. */
const told = (s: FilmScene): FilmScene & { lines: string[] } => {
  const text = s.text && story(s.text);
  return { ...s, text, date: s.date && story(s.date), lines: text ? sentencesOf(text) : [] };
};

export function createFilmPlayer({ pipeline, engine, sample, calm }: FilmPlayerParts): FilmPlayer {
  const ui = createCinemaUi();
  const screen = createScreen(9, 'transparent', 'inset:0;cursor:none');
  const bed = createFilmBed(engine);
  const voice = createSpeech(engine);
  const pace = createFilmClock();
  let held = false; // the voice waits for the film
  let stage: FilmStage | null = null;
  let ready: string | null = null; // the film whose sets stand
  let scenes: ReturnType<typeof told>[] = [];
  let [index, at, clock, last] = [0, 0, 0, 0];
  let done = new Set<unknown>(); // what this scene has said and sounded so far
  let ending: { scene: ReturnType<typeof told>; at: number; done: Set<unknown> } | null = null; // the one before it, until it is over
  let pacing = 0; // seconds a frame has taken of late
  let leaving: { to: number; left: number } | null = null;
  let rolling = false;
  let passed = false; // passed over before it began
  let over: ((shown: Shown) => void) | null = null;
  let date: HTMLElement | null = null;
  let row: HTMLElement | null = null;
  let hide = 0;
  let padWas = false;

  const wait = (on: boolean): void => {
    if (on === held) return;
    held = on;
    voice.hold(on || document.hidden);
  };

  const perform = (b: FilmBeat): void => {
    if ('sound' in b) sample(b.sound as SampleSetId, { gain: b.gain, pitch: b.pitch });
    else if ('bed' in b) bed.play(b.bed, b.gain ?? 0.4, b.secs ?? 1.2);
    else ui.fade(b.fade, b.secs);
  };

  /** Scene `i` begins: over the end of the one that is on (`across`), or by itself. */
  const begin = (i: number, across = false): void => {
    pace.clear();
    wait(false);
    ending = across ? { scene: scenes[index], at, done } : null;
    [index, at, leaving, done] = [i, 0, null, new Set()];
    const s = scenes[i];
    if (!s.beats?.some((b) => 'bed' in b)) bed.play(null, 0, 1);
    if (s.date && date) {
      date.textContent = s.date;
      date.getAnimations().forEach((a) => a.cancel());
      const all = DATE.hold + 2 * DATE.fade;
      date.animate([{ opacity: 0 }, { opacity: 0.85, offset: DATE.fade / all }, { opacity: 0.85, offset: 1 - DATE.fade / all }, { opacity: 0 }], { duration: all, delay: DATE.at, easing: 'ease-in-out' });
    }
  };

  const finish = (shown: Shown): void => {
    const tell = over;
    [over, rolling, leaving, ending] = [null, false, null, null];
    if (!tell) return;
    voice.stop();
    held = false;
    engine.setAside(false);
    bed.play(null, 0, 1.4);
    stage?.end();
    [stage, ready] = [null, null];
    clearTimeout(hide);
    ui.hush?.();
    document.removeEventListener('visibilitychange', seen);
    tell(shown); // (told before the screen goes: a card that follows is up before the mouse would be taken back)
    screen.close(true);
    muteMenus(false);
  };

  /** What a scene sounds and fades by `now`, that it has not yet. */
  const due = (s: FilmScene, now: number, had: Set<unknown>): void => {
    for (const b of s.beats ?? [])
      if (now >= b.at && !had.has(b)) {
        had.add(b);
        perform(b);
      }
  };

  /** Out of this scene, into `to` or, past the last, to the end. */
  const leave = (to: number): void => {
    if (!rolling) passed ||= to >= scenes.length;
    if (!rolling || (leaving && leaving.to >= to)) return;
    const secs = to >= scenes.length ? END : LEAVE;
    leaving = { to, left: secs };
    voice.stop();
    ui.hush?.();
    date?.getAnimations().forEach((a) => a.cancel());
    ui.fade('black', secs);
  };

  /** What the keys do is shown for a while. */
  const stir = (): void => {
    if (!row) return;
    row.style.opacity = '0.7';
    clearTimeout(hide);
    hide = window.setTimeout(() => row && (row.style.opacity = '0'), KEYS_UP);
  };
  const seen = (): void => {
    last = performance.now(); // (the time it was away is not the film's)
    voice.hold(document.hidden || held);
  }; // a window put away stops the frames, and so the film: its voice waits with it

  const page: Page = {
    back: () => leave(scenes.length),
    keys: (e) => {
      if (e.type !== 'keydown' || e.repeat) return;
      stir();
      if (e.code === keyLayout.interact || e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') leave(index + 1);
    },
    pad: (p) => {
      const down = !!p.buttons[PAD_BUTTON.a]?.pressed;
      if (down && !padWas) leave(index + 1);
      if (p.buttons.some((b) => b?.pressed)) stir();
      padWas = down;
    },
    build(p) {
      date = el(p, 'div', '', `position:absolute;left:5vw;bottom:calc(11.5% + 3vh);max-width:60vw;opacity:0;font:italic calc(17px * var(--ui, 1))/1.4 ${PERIOD};letter-spacing:.08em;color:${BONE};text-shadow:${HALO_SMALL};pointer-events:none`);
      row = el(p, 'div', '', 'position:absolute;left:3vw;right:3vw;top:0;height:11.5%;display:flex;justify-content:space-between;align-items:center;opacity:0;transition:opacity .9s ease;cursor:default');
      cornerPrompt(row, glyph('back'), t('intro.skip'), () => leave(scenes.length));
      cornerPrompt(row, glyph('interact'), t('intro.goOn'), () => leave(index + 1));
      p.addEventListener('pointermove', stir);
      if (rolling) stir();
    },
  };

  /** The scene this one comes in over, `dt` seconds on. */
  const under = (dt: number): Ending | null => {
    const join = scenes[index].into;
    if (!ending || !join || at >= join.secs) return (ending = null);
    ending.at += dt;
    if (!leaving) due(ending.scene, ending.at, ending.done);
    return { scene: ending.scene, t: Math.min(ending.at, lengthOf(ending.scene)), k: at / join.secs, join, still: pacing > SLOW };
  };

  const player: FilmPlayer = {
    get open() {
      return over !== null;
    },
    async prepare(film, made) {
      if (ready === film.id) return;
      stage?.end();
      stage = createFilmStage(pipeline, SETS);
      const beds = film.scenes.flatMap((s) => (s.beats ?? []).flatMap((b) => ('bed' in b && b.bed ? [b.bed] : [])));
      const heard = bed.load([...new Set(beds)]);
      voice.ahead(NARRATOR, film.scenes.flatMap((s) => (s.say ? [s.say] : [])));
      await stage.prepare(film, async (share) => made?.(share));
      await Promise.race([heard, new Promise((late) => setTimeout(late, BEDS_WAIT))]);
      ready = film.id;
    },
    play(film) {
      ui.bars(true, 0);
      ui.fade('black', 0);
      muteMenus(true);
      engine.setAside(true);
      scenes = film.scenes.map(told);
      passed = false;
      const shown = new Promise<Shown>((resolve) => (over = resolve));
      screen.show(page);
      document.addEventListener('visibilitychange', seen);
      const roll = (): void => {
        if (!over) return;
        if (passed) return finish('skipped');
        [rolling, clock, last, pacing] = [true, 0, performance.now(), 0];
        begin(0);
        stir();
      };
      player.prepare(film).then(roll, (error: unknown) => {
        console.error('film', film.id, error);
        finish('failed');
      });
      return shown;
    },
    draw() {
      if (!rolling || !stage) return;
      const now = performance.now();
      const dt = pace.step((now - last) / 1000, voice.speaking);
      wait(pace.waits);
      [last, clock] = [now, clock + dt];
      const s = scenes[index];
      const length = lengthOf(s);
      if (leaving) {
        leaving.left -= dt;
        if (leaving.left <= 0) {
          if (leaving.to >= scenes.length) return finish('skipped');
          begin(leaving.to);
          ui.fade('clear', LEAVE);
          return;
        }
      }
      at += dt;
      if (!leaving) {
        due(s, at, done);
        for (const w of s.words)
          if (at >= w.at && !done.has(w)) {
            done.add(w);
            ui.caption(s.lines.slice(w.from ?? 0, w.to ?? s.lines.length).join(' '), w.hold);
          }
        if (s.say && at >= (s.voice ?? 0) && !done.has(s.say)) {
          done.add(s.say);
          voice.say(NARRATOR, s.say); // (he reads the English)
        }
        const next = scenes[index + 1];
        if (at >= length - (next?.into?.secs ?? 0)) {
          if (!next) return finish('seen');
          begin(index + 1, !!next.into);
          return;
        }
      }
      pacing += (Math.min(dt, 0.25) - pacing) * 0.06;
      stage.draw(s, Math.min(at, length), clock, calm() ? 0 : 1, under(dt));
    },
    lift(seconds = 0) {
      const gone = (): void => void (over || ui.wipe());
      if (!seconds) return gone();
      ui.fade('clear', seconds);
      setTimeout(gone, seconds * 1000 + 100);
    },
  };
  return player;
}

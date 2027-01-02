/**
 * Shows a film (2026-12-25; data/film.ts, render/film): over a black that is there at once, its sets are made ready, and then its scenes run one
 * after another on the game's own canvas, each coming in over the end of the last where it says so, with the bars and the words of a cutscene
 * (ui/cinemaUi.ts), the narrator's voice where he has one, the sound of what happens (render/audio/filmTrack.ts) and the title's theme gone on beneath. The world stands still meanwhile and none of it is drawn (main.ts). E, Enter or Space (pad A)
 * goes on to the next scene, Esc (pad B) to the end. When it is over the picture is left dark until `lift`.
 * 2026-12-31: a new game's opening has no dark before it and after it, but the title's black water (`Water`: ui/veil.ts): its sets are made ready behind that, the seventy lights telling how far they are; those run back into
 * their flame, which is a light in the film's first picture; and the light that it ends in draws together into the root of the sign that they stand in again, the flame that the world then comes together about.
 */

import { keyLayout } from '../core/bindings';
import { story, t } from '../core/i18n';
import { PAD_BUTTON } from '../core/padMap';
import { lengthOf, partsOf, sentencesOf, shotAt, type Film, type FilmScene } from '../data/film';
import { NARRATOR } from '../data/intro';
import type { AudioEngine } from '../render/audio/engine';
import { createFilmTrack } from '../render/audio/filmTrack';
import type { Music } from '../render/audio/music';
import { createSpeech } from '../render/audio/speech';
import { FOOT } from '../render/deep/seventy';
import { bringFilm, createFilmStage, type Ending, type FilmStage } from '../render/film/filmStage';
import { SETS } from '../render/film/sets';
import type { Pipeline } from '../render/pipeline';
import { createCinemaUi } from './cinemaUi';
import { cornerPrompt } from './cornerPrompt';
import { createFilmClock } from './filmClock';
import { createFilmEase } from './filmEase';
import { glyph } from './glyphs';
import { BONE, PERIOD } from './hudKit';
import { createScreen, el, muteMenus, type Page } from './menuKit';
import { HALO_SMALL } from './softShade';

/** How a film went: seen to its end, skipped, or not to be drawn on this machine. */
export type Shown = 'seen' | 'skipped' | 'failed';

/** What lies there before a film and after it, where that is not the dark. */
export interface Water {
  /** So much of the film is made ready (0..1). */
  made(share: number): void;
  /** Resolves once it has shown that all of it is. */
  settled(): Promise<unknown>;
  /** The first picture stands, a light burning in it at `light` (shares of the picture, from its top left), and comes up over the water: nothing of that is left in so many `seconds`. */
  gives(light: readonly [number, number], seconds: number): void;
  /** The film is over: the water is there again, behind the light or the dark that it ended in. */
  takes(): void;
}

export interface FilmPlayer {
  /** A film is on: the world waits, and is not drawn. */
  readonly open: boolean;
  /** Sends for a film's files ahead of time, and for what is heard in it. */
  bring(film: Film): void;
  /** Makes a film's sets, compiles what draws them and fetches what is heard; `made` hears how much is done (0..1). */
  prepare(film: Film, made?: (share: number) => void): Promise<void>;
  /** Shows it. Resolves once it is over; the picture is dark by then, and stays so. `water`: it comes up out of that, and goes back into it; there is nothing to `lift` then, unless it could not be shown. */
  play(film: Film, water?: Water): Promise<Shown>;
  /** Draws the frame it is at. */
  draw(): void;
  /** Lets the dark it ended in go, over `seconds`: its bars stand until it has, so that a cutscene's own take over from them unseen. */
  lift(seconds?: number): void;
}

export interface FilmPlayerParts {
  pipeline: Pipeline;
  engine: AudioEngine;
  /** The title's theme, while it plays: it goes on under the opening. */
  theme(): Music | undefined;
  /** Reduced motion: the lens keeps still but for its own moves. */
  calm(): boolean;
}

const LEAVE = 0.45; // seconds to black when a scene is passed over, and out of it again...
const END = 0.8; // ...and when the rest is
const KEYS_UP = 6000; // ms what the keys do stays shown, at the beginning and after any stir
const NARRATED = 0.6; // how loud the narrator is against the game's own voices: a film's sound is heard beneath him
const SOUND_WAITS = 1500; // ms its sound may keep a film waiting once its sets stand (it comes only when sound has started)
const DATE = { at: 700, hold: 4200, fade: 1100 }; // ms
const UP = 1.9; // seconds in which its first picture comes up out of the water
const GATHERS = 1.7; // ...and in which the light that it ends in draws together there
const CLEARS = 0.9; // (the dark of one that was passed over goes sooner)
const THEME = { level: 0.95, tone: 20000 }; // the title's theme as the opening leaves it, for the way on into the world
const PASSED = Symbol('passed over'); // why the making ready of a film came to nothing, where nobody wants to see it any more

/** A scene in the language shown, its words cut into sentences. */
const told = (s: FilmScene): FilmScene & { lines: string[] } => {
  const text = s.text && story(s.text);
  return { ...s, text, date: s.date && story(s.date), lines: text ? sentencesOf(text) : [] };
};

export function createFilmPlayer({ pipeline, engine, theme, calm }: FilmPlayerParts): FilmPlayer {
  const ui = createCinemaUi();
  const screen = createScreen(9, 'transparent', 'inset:0;cursor:none');
  const track = createFilmTrack(engine);
  const voice = createSpeech(engine, undefined, undefined, NARRATED);
  const pace = createFilmClock();
  const ease = createFilmEase();
  let shot = -1; // of the scene that is on
  let held = false; // the voice and the sound wait for the film
  let stage: FilmStage | null = null;
  let ready: string | null = null; // the film whose sets stand
  let scenes: ReturnType<typeof told>[] = [];
  let [index, at, last] = [0, 0, 0];
  let done = new Set<unknown>(); // what this scene has said and sounded so far
  let ending: { scene: ReturnType<typeof told>; at: number; done: Set<unknown> } | null = null; // the one before it, until it is over
  let leaving: { to: number; left: number } | null = null;
  let rolling = false;
  let passed = false; // passed over before it began...
  let giveUp: () => void = () => undefined; // ...which nothing that is still being fetched or made may keep waiting
  let over: ((shown: Shown) => void) | null = null;
  let water: Water | null = null;
  let rises = false; // out of the water: that picture is still to come
  let date: HTMLElement | null = null;
  let row: HTMLElement | null = null;
  let hide = 0;
  let padWas = false;

  /** What runs on by a clock that is not the film's waits while the film does, or while nobody sees it: his voice, the sound, and the words on the screen. */
  const still = (on: boolean): void => {
    voice.hold(on);
    track.hold(on);
    ui.holdCaption?.(on);
    for (const a of date?.getAnimations() ?? []) {
      if (on && a.playState === 'running') a.pause();
      else if (!on && a.playState === 'paused') a.play();
    }
  };
  const wait = (on: boolean): void => {
    if (on === held) return;
    held = on;
    still(on || document.hidden);
  };

  /** Scene `i` begins: over the end of the one that is on (`across`), or by itself. */
  const begin = (i: number, across = false): void => {
    pace.clear();
    wait(false);
    ending = across ? { scene: scenes[index], at, done } : null;
    [index, at, leaving, done, shot] = [i, 0, null, new Set(), -1];
    const s = scenes[i];
    track.play(s.id, across);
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
    track.play(null, shown === 'seen');
    held = false;
    track.hold(false);
    engine.setAside(false);
    if (shown === 'skipped' && water) theme()?.lay(THEME.level, THEME.tone, CLEARS); // (as low as the scene had it, that is no music to go on into the world by)
    stage?.end();
    [stage, ready] = [null, null];
    clearTimeout(hide);
    ui.hush?.();
    document.removeEventListener('visibilitychange', seen);
    if (water && !rises) sinks(shown, tell);
    else tell(shown); // (told before the screen goes: a card that follows is up before the mouse would be taken back)
    [water, rises] = [null, false];
    screen.close(true);
    muteMenus(false);
  };

  /** Its first picture stands: it comes up over the water, and its time begins. */
  const rise = (): void => {
    rises = false;
    engine.setAside(true); // (the water was still to be heard)
    pipeline.renderer.domElement.animate([{ opacity: 0 }, { opacity: 1 }], { duration: UP * 1000, easing: 'ease-in-out' });
    ui.bars(true, UP);
    water!.gives(stage!.beacon() ?? [0.5, 0.42], UP);
    last = performance.now();
  };
  /** The water comes behind what it ended in, and that goes from over it: a light, into the sign's root; or the dark. */
  const sinks = (shown: Shown, tell: (shown: Shown) => void): void => {
    water!.takes();
    const seconds = shown === 'seen' ? GATHERS : CLEARS;
    ui.bars(false, seconds);
    if (shown === 'seen' && !calm()) ui.gather!([0.5, FOOT], seconds);
    else ui.fade('clear', seconds);
    setTimeout(() => tell(shown), seconds * 1000);
  };

  /** What a scene fades by `now`, and has the theme do, that it has not yet. */
  const due = (s: FilmScene, now: number, had: Set<unknown>): void => {
    for (const b of s.beats ?? [])
      if (now >= b.at && !had.has(b)) {
        had.add(b);
        ui.fade(b.fade, b.secs);
      }
    for (const m of s.score ?? [])
      if (now >= m.at && !had.has(m)) {
        had.add(m);
        theme()?.lay(m.level, m.tone, m.secs);
      }
  };

  /** Out of this scene, into `to` or, past the last, to the end. */
  const leave = (to: number): void => {
    if (!rolling && !passed && to >= scenes.length) {
      passed = true;
      water?.made(1); // (that it was heard is seen: the last of the lights come at once)
      giveUp();
    }
    if (!rolling || (leaving && leaving.to >= to)) return;
    const ends = scenes[index].beats?.at(-1);
    if (to >= scenes.length && index === scenes.length - 1 && ends && ends.fade !== 'clear' && done.has(ends)) return; // (it is on its way out already, into its own light or dark)
    const secs = to >= scenes.length ? END : LEAVE;
    leaving = { to, left: secs };
    voice.stop();
    track.play(null);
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
    still(document.hidden || held);
  }; // a window put away stops the frames, and so the film: its voice, its sound and its words wait with it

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

  /** What is heard in it is sent for: its scenes' sound, and what the narrator says. */
  const hear = (film: Film): Promise<unknown> => {
    voice.ahead(NARRATOR, film.scenes.flatMap((s) => (s.say ? [s.say] : [])));
    return track.load(film.scenes.map((s) => s.id));
  };

  /** The scene this one comes in over, `dt` seconds on. */
  const under = (dt: number): Ending | null => {
    const join = scenes[index].into;
    if (!ending || !join || at >= join.secs) return (ending = null);
    ending.at += dt;
    if (!leaving) due(ending.scene, ending.at, ending.done);
    return { scene: ending.scene, t: Math.min(ending.at, lengthOf(ending.scene)), k: at / join.secs, join, still: ease.slow }; // (as it was last drawn, where drawing both is too much)
  };

  const player: FilmPlayer = {
    get open() {
      return over !== null;
    },
    bring(film) {
      void bringFilm(film, SETS);
      void hear(film);
    },
    async prepare(film, made) {
      if (ready === film.id) return;
      stage?.end();
      const its = (stage = createFilmStage(pipeline, SETS));
      its.finely(ease.share); // (as the last one had to be drawn on this machine)
      const heard = hear(film);
      await its.prepare(film, async (share) => {
        if (its !== stage) throw PASSED; // (nobody waits for it any more)
        made?.(share);
      });
      await Promise.race([heard, new Promise((late) => setTimeout(late, SOUND_WAITS))]);
      if (its === stage) ready = film.id;
    },
    play(film, from) {
      water = from ?? null;
      [rises, passed] = [!!water, false];
      [index, at, padWas] = [0, 0, true]; // (what is pressed before it begins is not said of a scene of the last one)
      if (!water) {
        ui.bars(true, 0);
        ui.fade('black', 0);
        engine.setAside(true);
      }
      muteMenus(true);
      scenes = film.scenes.map(told);
      const shown = new Promise<Shown>((resolve) => (over = resolve));
      screen.show(page);
      document.addEventListener('visibilitychange', seen);
      const roll = (): void => {
        if (!over) return;
        [rolling, last] = [true, performance.now()];
        begin(0);
        stir();
        if (row) row.dataset.keys = ''; // (by which a tool that looks on finds that the keys pass it over now)
      };
      const unwanted = new Promise<never>((_, no) => (giveUp = () => void Promise.resolve(water?.settled()).then(() => no(PASSED))));
      Promise.race([player.prepare(film, water?.made).then(() => water?.settled()), unwanted]).then(roll, (error: unknown) => {
        if (error !== PASSED) console.error('film', film.id, error);
        finish(error === PASSED ? 'skipped' : 'failed');
      });
      return shown;
    },
    draw() {
      if (!rolling || !stage) return;
      const now = performance.now();
      const took = (now - last) / 1000;
      const dt = pace.step(took, voice.speaking);
      wait(pace.waits);
      last = now;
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
        track.follow(at);
        due(s, at, done);
        for (const w of s.words)
          if (at >= w.at && !done.has(w)) {
            done.add(w);
            const text = s.lines.slice(w.from ?? 0, w.to ?? s.lines.length).join(' ');
            ui.caption(text, w.hold, partsOf(text, w.on));
          }
        if (s.say && at >= (s.voice ?? 0) && !done.has(s.say)) {
          done.add(s.say);
          voice.say(NARRATOR, s.say, s.hush); // (he reads the English)
        }
        const next = scenes[index + 1];
        if (at >= length - (next?.into?.secs ?? 0)) {
          if (!next) return finish('seen');
          begin(index + 1, !!next.into);
          return;
        }
      }
      const before = under(dt);
      if (!before) ease.took(took);
      const { index: its } = shotAt(s, Math.min(at, length));
      if (its !== shot) {
        shot = its;
        if (!before && ease.cut()) stage.finely(ease.share); // (not where one scene goes over into another: there nothing is cut)
      }
      stage.draw(s, Math.min(at, length), calm() ? 0 : 1, before);
      if (rises) rise();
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

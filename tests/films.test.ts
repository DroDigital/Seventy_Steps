import { readdirSync, readFileSync } from 'node:fs';
import { demoShip } from '../tools/demo/assets';
import { afterEach, describe, expect, it } from 'vitest';
import { setLocale, story } from '../src/core/i18n';
import { LANGS } from '../src/data/lang';
import { ENDING_IDS, ENDINGS } from '../src/data/endings';
import { filmAt, filmLength, lengthOf, lensOf, markAt, partsOf, sentencesOf, shotAt, startsOf, swellAt, type FilmScene } from '../src/data/film';
import { FILMS } from '../src/data/films';
import { INTRO_FILM, READ_SECONDS, introRoom } from '../src/data/filmsIntro';
import { INTRO, NARRATOR } from '../src/data/intro';
import { clipOf } from '../src/data/speech';
import type { Lens } from '../src/data/film';

/** 2026-12-25: the opening and the endings are films (data/film.ts): their plans are held to the words, the recordings and the sounds there are. */

const SCENES = Object.values(FILMS).flatMap((f) => f.scenes);
const RATES = [44100, 48000, 32000];
/** Seconds of sound in an MP3 of MPEG 1 or 2, layer III, counted by its frames. */
function secondsOf(file: string): number {
  const b = readFileSync(file);
  let at = b.subarray(0, 3).toString() === 'ID3' ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0;
  let seconds = 0;
  while (at + 4 <= b.length) {
    if (b[at] !== 0xff || (b[at + 1] & 0xe0) !== 0xe0) {
      at++;
      continue;
    }
    const first = ((b[at + 1] >> 3) & 3) === 3;
    const kbps = (first ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[b[at + 2] >> 4];
    const rate = RATES[(b[at + 2] >> 2) & 3] / (first ? 1 : 2);
    const samples = first ? 1152 : 576;
    if (!kbps || !rate) break;
    seconds += samples / rate;
    at += Math.floor((samples / 8) * ((kbps * 1000) / rate)) + ((b[at + 2] >> 1) & 1);
  }
  return seconds;
}

describe('the films', () => {
  afterEach(() => setLocale(0));

  it('there is one for the opening and one for every ending', () => {
    expect(Object.keys(FILMS).sort()).toEqual(['intro', ...ENDING_IDS].sort());
  });

  it('every shot has a length, and what a scene says, sounds and does falls within it', () => {
    for (const s of SCENES) {
      const length = lengthOf(s);
      for (const shot of s.shots) expect(shot.dur, s.id).toBeGreaterThan(0.8);
      for (const w of s.words) expect(w.at + w.hold, `${s.id} words at ${w.at}`).toBeLessThanOrEqual(length + 0.5);
      for (const b of s.beats ?? []) expect(b.at, s.id).toBeLessThan(length);
      for (const [name, [from]] of Object.entries(s.marks ?? {})) expect(from, `${s.id} ${name}`).toBeLessThan(length);
    }
  });

  it('a scene the narrator reads outlasts his reading, as long as his recordings are', () => {
    INTRO.forEach((card, i) => expect(secondsOf(`public/voice/${clipOf(NARRATOR, card.say)}.mp3`), `card ${i + 1}`).toBeCloseTo(READ_SECONDS[i], 0));
    for (const room of introRoom()) expect(room).toBeGreaterThan(0);
  });

  it('every sentence is shown once, in order, in every language', () => {
    LANGS.forEach((lang, i) => {
      setLocale(i);
      for (const text of new Set(SCENES.map((s) => s.text!))) { // (one line may be told over two scenes)
        const count = sentencesOf(story(text)).length;
        let next = 0;
        for (const w of SCENES.filter((s) => s.text === text).flatMap((s) => s.words)) {
          expect(w.from ?? 0, `${lang.id} "${text}"`).toBe(next);
          next = w.to ?? count;
        }
        expect(next, `${lang.id} "${text}": ${count} sentences`).toBe(count);
      }
    });
  });

  it('a sentence that comes in parts has its parts in every language, each in its turn and while it is up', () => {
    LANGS.forEach((_, i) => {
      setLocale(i);
      for (const s of SCENES) for (const w of s.words.filter((its) => its.on)) {
        const text = sentencesOf(story(s.text!)).slice(w.from, w.to).join(' ');
        const parts = partsOf(text, w.on);
        expect(parts.map((part) => part.at), text).toEqual([0, ...w.on!.map(([, at]) => at)]);
        expect(parts.map((part) => part.text).join(' ')).toBe(text);
        for (const part of parts) expect(part.text.length, text).toBeGreaterThan(2);
        for (let n = 1; n < parts.length; n++) expect(parts[n].at - parts[n - 1].at, text).toBeGreaterThan(0.5);
        expect(parts.at(-1)!.at, text).toBeLessThan(w.hold - 1);
      }
    });
    setLocale(0);
  });

  it('an ending shows every one of its closing lines', () => {
    for (const id of ENDING_IDS) expect([...new Set(FILMS[id].scenes.map((s) => s.text))]).toEqual([...ENDINGS[id].lines]);
  });

  it('every scene has its own sound, as long as it is and a little longer', () => {
    for (const s of SCENES) {
      const secs = secondsOf(`public/audio/film/${s.id}.mp3`);
      expect(secs, s.id).toBeGreaterThan(lengthOf(s));
      expect(secs, s.id).toBeLessThan(lengthOf(s) + 4.5);
    }
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length); // (they are named for their scenes)
  });

  it('has the theme go on under all of the opening, low where the narrator speaks, and whole again as it ends', () => {
    for (const s of INTRO_FILM.scenes) {
      expect(s.score?.[0].at, s.id).toBe(0); // (a scene passed over to begins with the theme where it should be)
      for (const m of s.score ?? []) {
        expect(m.at, s.id).toBeLessThan(lengthOf(s));
        expect(m.level, s.id).toBeGreaterThan(0);
      }
    }
    const last = INTRO_FILM.scenes.at(-1)!;
    const spoken = last.voice! + READ_SECONDS.at(-1)!;
    for (const m of last.score!.filter((x) => x.at < spoken)) expect(m.level).toBeLessThan(0.5);
    expect(last.score!.at(-1)).toMatchObject({ tone: 20000 });
  });

  it('opens out of the dark and ends in it, or in the light the game begins from', () => {
    for (const f of Object.values(FILMS)) {
      const fades = (s: FilmScene): string[] => (s.beats ?? []).map((b) => b.fade);
      expect(fades(f.scenes[0]), f.id).toContain('clear');
      expect(fades(f.scenes[f.scenes.length - 1]).pop(), f.id).toBe(f.id === 'intro' ? 'white' : 'black');
    }
  });

  it('goes over from each scene into the next, with neither gone dark on the way', () => {
    for (const f of Object.values(FILMS))
      f.scenes.forEach((s, i) => {
        const fades = s.beats ?? [];
        const [first, last] = [i === 0, i === f.scenes.length - 1];
        if (!first) {
          expect(s.into, s.id).toBeDefined();
          expect(s.into!.secs, s.id).toBeLessThan(Math.min(lengthOf(s), lengthOf(f.scenes[i - 1])) / 2);
        }
        expect(fades.some((b) => b.fade === 'clear'), s.id).toBe(first);
        expect(fades.some((b) => b.at > lengthOf(s) / 2), s.id).toBe(last);
      });
  });

  it('has the lens go into something that is in the picture, and come back from something that is', () => {
    for (const { id, into } of SCENES) {
      if (!into) continue;
      for (const place of [into.at, into.to]) for (const x of place ?? []) expect(x > 0 && x < 1, id).toBe(true);
      expect((into.push ?? 0) >= 0 && (into.back ?? 0) >= 0, id).toBe(true);
      expect(!!into.round && !!into.glow, `${id}: the dark closes, or a light burns out, not both`).toBe(false);
      if (into.to) expect((into.push ?? 0) + (into.back ?? 0), `${id}: what is laid on something else is come nearer to`).toBeGreaterThan(0);
    }
  });

  it('sees the next scene first in a pane that stands before the lens, and goes to a place in it', () => {
    /** Where a place is in a lens's picture, shares from the lower left, and how far before the lens. */
    const seen = ({ eye, at, fov }: Lens, p: readonly number[]): [x: number, y: number, far: number] => {
      const off = p.map((x, i) => x - eye[i]);
      const along = at.map((x, i) => x - eye[i]);
      const [fx, fy, fz] = along.map((x) => x / Math.hypot(...along));
      const level = Math.hypot(fx, fz);
      const [right, up] = [[-fz / level, 0, fx / level], [(-fy * fx) / level, level, (-fy * fz) / level]];
      const [x, y, far] = [right, up, [fx, fy, fz]].map((way) => way.reduce((sum, w, i) => sum + w * off[i], 0));
      const half = far * Math.tan((fov * Math.PI) / 360);
      return [0.5 + (x / half) * (9 / 32), 0.5 + y / half / 2, far];
    };
    for (const { scenes } of Object.values(FILMS))
      scenes.forEach(({ id, into }, n) => {
        if (!into?.through) return;
        const ends = scenes[n - 1];
        for (const left of [into.secs, 0]) {
          const pane = into.through.map((p) => seen(lensOf(ends, lengthOf(ends) - left, 0), p));
          for (const [, , far] of pane) expect(far, `${id}: a corner behind the lens`).toBeGreaterThan(0.2);
          const sides = pane.map(([x, y], i) => {
            const [u, v] = pane[(i + 1) % pane.length];
            return Math.sign((u - x) * (into.at![1] - y) - (v - y) * (into.at![0] - x));
          });
          expect(new Set(sides).size, `${id}: the lens goes past the pane, ${left} s before the end`).toBe(1);
        }
      });
  });

  it('the narrator has done with one scene before he begins the next', () => {
    const starts = startsOf(INTRO_FILM);
    INTRO_FILM.scenes.forEach((s, i) => {
      if (i) expect(starts[i] + (s.voice ?? 0), s.id).toBeGreaterThan(starts[i - 1] + (INTRO_FILM.scenes[i - 1].voice ?? 0) + READ_SECONDS[i - 1] + 0.5);
    });
  });

  it('shows two scenes at once while the one comes in over the other, and one of them before and after', () => {
    const [starts, second] = [startsOf(INTRO_FILM), INTRO_FILM.scenes[1]];
    expect(filmAt(INTRO_FILM, starts[1] - 0.01)).toMatchObject({ scene: INTRO_FILM.scenes[0], ending: null });
    const during = filmAt(INTRO_FILM, starts[1] + second.into!.secs / 2);
    expect(during.scene).toBe(second);
    expect(during.ending).toMatchObject({ scene: INTRO_FILM.scenes[0], join: second.into });
    expect(during.ending!.k).toBeCloseTo(0.5, 5);
    expect(during.ending!.t).toBeCloseTo(lengthOf(INTRO_FILM.scenes[0]) - second.into!.secs / 2, 5);
    expect(filmAt(INTRO_FILM, starts[1] + second.into!.secs + 0.01).ending).toBeNull();
    expect(filmAt(INTRO_FILM, filmLength(INTRO_FILM) + 5).scene).toBe(INTRO_FILM.scenes.at(-1));
  });
});

describe('a shot and its lens (data/film.ts)', () => {
  const scene: FilmScene = {
    id: 'x', set: 'train', words: [], marks: { open: [1, 3], struck: [2, 2] },
    shots: [{ dur: 2, eye: [0, 1, 0], eyeTo: [0, 1, 4], at: [0, 1, 8], fov: 40, fovTo: 30 }, { dur: 3, eye: [5, 1, 0], at: [5, 1, 3], fov: 50, sharp: 1.5, light: 2 }],
  };

  it('cuts where one ends, and rests in the last', () => {
    expect(shotAt(scene, 1.99).index).toBe(0);
    expect(shotAt(scene, 2)).toMatchObject({ index: 1, k: 0 });
    expect(shotAt(scene, 99)).toMatchObject({ index: 1, k: 1 });
  });

  it('goes from its first place to its last, sharp at what it looks at unless told', () => {
    const [from, to] = [lensOf(scene, 0, 0), lensOf(scene, 1.9999, 0)];
    expect(from.eye[2]).toBeCloseTo(0, 2);
    expect(from.focus).toBeCloseTo(8, 2);
    expect(to.eye[2]).toBeCloseTo(4, 1);
    expect(to.fov).toBeCloseTo(30, 0);
    expect(lensOf(scene, 3, 0)).toMatchObject({ focus: 1.5, light: 2, open: 1 });
  });

  it('has its focus pulled, and sees a little less as that comes nearer, as a lens of glass does', () => {
    const pulls: FilmScene = { id: 'y', set: 'train', words: [], shots: [{ dur: 4, eye: [0, 1, 0], at: [0, 1, 8], fov: 40, sharp: 8, sharpTo: 1, pull: [1, 3] }] };
    const [before, on, after] = [0.5, 2, 3.5].map((t) => lensOf(pulls, t, 0));
    expect([before.focus, before.fov]).toEqual([8, 40]);
    expect(on.focus).toBeCloseTo(1.78, 2);
    expect(after.focus).toBeCloseTo(1, 5);
    expect(on.fov).toBeLessThan(40);
    expect(after.fov).toBeLessThan(on.fov);
    expect(after.fov).toBeGreaterThan(39);
  });

  const place = (t: number, z: number, roll: number, sharp = 4) => ({ t, eye: [0, 1, z] as const, at: [0, 1, z + 5] as const, fov: 40 + t, roll, sharp });
  const take: FilmScene = { id: 'z', set: 'train', words: [], shots: [{ dur: 6, eye: [0, 1, 0], at: [0, 1, 5], fov: 40, through: [place(0, 0, -80, 1), place(2, 1, -60), place(3, 3, 0), place(6, 9, 0)] }] };
  it('goes through several places in one take, with no corner at any, and is under way at the last', () => {
    for (const { t, eye, roll, sharp, fov } of take.shots[0].through!) {
      const lens = lensOf(take, Math.min(t, 5.99999), 1);
      expect(lens).toMatchObject({ focus: expect.closeTo(sharp, 2), fov: expect.closeTo(fov, 1) });
      expect(Math.abs(lens.eye[2] - eye[2]), `at ${t}`).toBeLessThan(t % 6 ? 0.1 : 0.02); // (it has weight: it sets off where it is told to, and passes the others within a hand's breadth)
      expect(Math.abs(lens.roll - roll), `at ${t}`).toBeLessThan(t % 6 ? 4 : 0.5);
    }
    const pace = (t: number): number => (lensOf(take, t + 0.01, 0).eye[2] - lensOf(take, t - 0.01, 0).eye[2]) / 0.02;
    expect(pace(0.02)).toBeLessThan(0.1);
    for (const t of [2, 3]) expect(Math.abs(pace(t + 0.03) - pace(t - 0.03)), `at ${t}`).toBeLessThan(0.15);
    expect(pace(5.98)).toBeGreaterThan(1.9);
    for (let t = 0.2; t < 5.8; t += 0.1) expect(Math.abs(pace(t + 0.1) - 2 * pace(t) + pace(t - 0.1)), `at ${t}`).toBeLessThan(0.12); // (nor is it pushed of a sudden)
    expect(lensOf(take, 1, 0).roll).toBeCloseTo(0, 5); // (nobody is turned over who has asked for less of that)
  });

  it('has a light swell from nothing to all there is', () => {
    const swells: FilmScene = { ...take, swell: { to: [0, 0.3, -1], at: 3, secs: 2 } };
    expect([0, 3, 4, 5, 6].map((t) => swellAt(swells, t))).toEqual([0, 0, 0.5, 1, 1]);
    expect(swellAt(take, 4)).toBe(0);
  });

  it('keeps still under reduced motion but for its own moves', () => {
    expect(lensOf(scene, 2.4, 0).eye).toEqual(lensOf(scene, 4.1, 0).eye);
    expect(lensOf(scene, 2.4, 1).eye).not.toEqual(lensOf(scene, 4.1, 1).eye);
  });

  it('tells how far a mark has gone', () => {
    expect([markAt(scene, 'open', 0.5), markAt(scene, 'open', 2), markAt(scene, 'open', 9)]).toEqual([0, 0.5, 1]);
    expect([markAt(scene, 'struck', 1.99), markAt(scene, 'struck', 2), markAt(scene, 'none', 5)]).toEqual([0, 1, 0]);
  });

  it('cuts a text into its sentences, and not at a shortened title or a pause within one', () => {
    expect(sentencesOf('Come at once. It is Dr. Armitage. He said... nothing at all!')).toEqual(['Come at once.', 'It is Dr. Armitage.', 'He said... nothing at all!']);
  });

  it('ships whole with the demo, whose opening it is: every picture, every thing and every body, each with its licence', () => {
    const shipped = demoShip('.', new Set()).files;
    const made = readdirSync('public/film').flatMap((f) => (f.includes('.') ? [f] : readdirSync(`public/film/${f}`).map((of) => `${f}/${of}`)));
    const endings = FILMS.seal.scenes.concat(FILMS.silver_key.scenes, FILMS.herald.scenes).map((s) => `laid/${s.id}.bin`);
    const strangers = made.filter((f) => f.startsWith('people/') && !shipped.includes(f.replace(/\.(jpg|tones\.bin)$/, '.s7m'))); // (whom only an ending shows)
    for (const f of made) if (endings.includes(f) || strangers.includes(f)) expect(shipped, f).not.toContain(`film/${f}`);
      else expect(shipped, f).toContain(`film/${f}`);
    for (const of of ['LICENSE-hand', 'LICENSE-materials', 'LICENSE-motion', 'props/LICENSE-props', 'views/LICENSE-views']) expect(shipped).toContain(`film/${of}.txt`);
  });
});

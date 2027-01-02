/**
 * What is heard of those he stood by as he goes about (2027-01-02; docs/OUTSIDENESS.md 8.3, 8.5): the small one's own voice, a thing it has knocked over, a dog beside itself behind a
 * fence, what he carries of somebody's that rings of itself, and, against the song in the sky, a prayer behind a lit door or one hymn and not all of it. The cats' recordings are those the
 * lanes of Ulthar have; the rest goes by a key of its own, `company:...`, which data/plannedSounds.ts puts a recording before (tools/company_sounds.py), and what is made here is heard only
 * until that has loaded. Hardly a word of what is prayed or sung can be made out: what a voice behind a door says is a voice behind a door. Render only.
 */

import type { V3 } from '../../core/geom';
import { noise, tone, type Layer, type Sound } from '../../data/sounds';
import type { GameAudio } from '../audio/gameAudio';

/** In, and out, and in: twenty-six times a second. */
export const PURR: Sound = [0, 1.15, 2.4, 3.55].flatMap((at, i): Layer[] => [
  tone('sawtooth', i % 2 ? 24 : 27, 1.25, 0.2, { at, to: i % 2 ? 23 : 28, attack: 0.3, filter: { type: 'lowpass', hz: i % 2 ? 190 : 260, q: 1.2 } }),
  noise('bandpass', i % 2 ? 240 : 340, 1.2, 0.035, { at, q: 1.4, attack: 0.35 }),
]);
const SPIT: Sound = [noise('highpass', 3200, 0.5, 0.3, { to: 2100, attack: 0.02 }), noise('bandpass', 1900, 0.62, 0.22, { at: 0.03, to: 1300, q: 0.8, attack: 0.05 }), noise('bandpass', 900, 0.07, 0.3, { q: 0.7 })];

const ring = (at: number, hz: number, dur: number, gain: number): Layer[] => [tone('sine', hz, dur, gain, { at }), tone('sine', hz * 2.76, dur * 0.6, gain * 0.5, { at }), tone('triangle', hz * 5.4, dur * 0.3, gain * 0.22, { at })];
/** What a place has that stands about to be knocked over, and how it goes: down, over, and round on its rim. */
export const CRASHES = {
  pail: [noise('bandpass', 1500, 0.09, 0.5, { q: 0.6 }), ...[0, 0.16, 0.37, 0.5, 0.6, 0.67, 0.72, 0.76].flatMap((at, i) => ring(at, 410 + 38 * (i % 3), 0.34 - 0.03 * i, 0.3 * 0.78 ** i)), noise('bandpass', 700, 0.8, 0.09, { at: 0.1, to: 420, q: 1.5 })],
  pot: [noise('lowpass', 700, 0.12, 0.5), noise('bandpass', 2400, 0.16, 0.45, { q: 0.9 }), ...[0.02, 0.07, 0.13, 0.21, 0.34, 0.52].map((at, i) => tone('triangle', 1500 + 430 * ((i * 7) % 5), 0.1, 0.16 * 0.85 ** i, { at })), noise('highpass', 2600, 0.3, 0.1, { at: 0.12 })],
  pan: [noise('bandpass', 2600, 0.06, 0.45, { q: 0.7 }), ...[0, 0.21, 0.36, 0.47, 0.55, 0.61, 0.66, 0.7, 0.74].flatMap((at, i) => ring(at, 690 + 22 * (i % 2), 0.5 - 0.04 * i, 0.27 * 0.82 ** i))],
} as const satisfies Readonly<Record<string, Sound>>;
export type Crash = keyof typeof CRASHES;

/** One bark, and how it ends. */
const bark = (at: number, hz: number, gain: number): Layer[] => [
  tone('sawtooth', hz, 0.13, gain, { at, to: hz * 0.58, attack: 0.012, filter: { type: 'bandpass', hz: 780, to: 520, q: 0.9 } }),
  noise('bandpass', 1050, 0.12, gain * 0.8, { at, to: 640, q: 0.8, attack: 0.01 }),
  noise('bandpass', 2300, 0.1, gain * 0.2, { at: at + 0.12, to: 1500, q: 0.9 }),
];
const DOG: readonly Sound[] = [[...bark(0, 420, 0.5), ...bark(0.21, 450, 0.46)], [...bark(0, 400, 0.5)], [...bark(0, 440, 0.46), ...bark(0.18, 470, 0.5), ...bark(0.37, 430, 0.4)], [tone('sawtooth', 520, 0.62, 0.12, { to: 760, attack: 0.1, vibrato: [7, 60], filter: { type: 'bandpass', hz: 1250, q: 1.6 } }), ...bark(0.66, 430, 0.5)]];

/** A voice behind a door: its tone, two of the hollows a mouth makes, and the door over all of it. */
const sung = (at: number, hz: number, dur: number, gain: number, mouth: number, shake = 26): Layer[] => [
  tone('sawtooth', hz, dur * 1.25, gain, { at, attack: 0.07, vibrato: [5.1, shake], filter: { type: 'bandpass', hz: mouth, q: 1.5 } }),
  tone('triangle', hz, dur * 1.2, gain * 0.9, { at, attack: 0.08, vibrato: [5.1, shake], filter: { type: 'lowpass', hz: 620, q: 0.7 } }),
];
const MOUTHS = [520, 430, 640, 380, 580] as const;

/** A prayer, said loud and fast and by heart: the fall of the voice at each clause, and the breath before the next. */
const PRAYER: Sound = [[0, 9, 0], [2.15, 12, 1], [4.75, 8, 0], [6.6, 14, 1]].flatMap(([from, n, low]): Layer[] =>
  Array.from({ length: n! }, (_, i) => {
    const last = i === n! - 1;
    const stress = i % 3 === 1 || last;
    const hz = (low ? 118 : 132) * (1 + 0.14 * Math.sin((i / n!) * Math.PI)) * (last ? 0.8 : stress ? 1.07 : 1);
    return sung(from! + i * 0.17 + (i > 4 ? 0.05 : 0), hz, last ? 0.34 : 0.13, stress ? 0.34 : 0.24, MOUTHS[(i * 3 + n!) % 5]!, 9);
  }).flat(),
);

/** "Abide with Me", to Monk's tune of 1861: two lines of it, and the third begun and not known. Semitones over the note it stands on, and beats. */
const EVENTIDE: readonly (readonly [number, number])[] = [
  [4, 2], [4, 1], [2, 1], [0, 2], [7, 2], [9, 1], [7, 1], [7, 1], [5, 1], [4, 3.4],
  [4, 2], [5, 1], [7, 1], [9, 2], [7, 2], [5, 1], [2, 1], [4, 1], [6, 1], [7, 3.6],
  [4, 2], [4, 1], [2, 1.6],
];
const HYMN: Sound = (() => {
  const out: Layer[] = [];
  let at = 0;
  EVENTIDE.forEach(([n, beats], i) => {
    const dur = beats * 0.43;
    out.push(...sung(at, 196 * 2 ** ((n + 0.18 * Math.sin(i * 2.3)) / 12), dur, 0.3, MOUTHS[i % 5]!, 34)); // (nobody's ear behind that door is a tuner's)
    at += dur + (beats > 3 ? 0.35 : 0);
  });
  return out;
})();

/** Joe Mazurewicz ("the prayers against the Crawling Chaos now turning to an inexplicably triumphant shriek"), and the landlady ("Mrs. Herrero crossed herself when she looked at him"). */
const IN_THEIR_OWN: ReadonlySet<string> = new Set(['mazurewicz', 'herrero']);

export interface CompanySound {
  /** Fetches the cats' voices, for when one is wanted a moment from now. */
  ready(at: V3): void;
  cat(what: 'mew' | 'purr' | 'spit', at: V3, size: number, gain?: number): void;
  /** A hundred of them, for so many seconds: more felt than heard. */
  purrs(seconds: number): void;
  crash(what: Crash, at: V3): void;
  dog(at: V3, n: number): void;
  /** `who`: whose door it is (data/shutIns.ts). Two of them have prayers of their own, in their own voice and their own tongue. */
  behindDoor(what: 'prayer' | 'hymn', at: V3, who: string | null): void;
  stirs(what: readonly string[], at: V3): void;
}

export function createCompanySound(audio: GameAudio): CompanySound {
  return {
    ready: (at) => audio.cry('meow', { ...at, y: at.y + 900 }, 0, 'cat'),
    cat(what, at, size, gain = 1) {
      const small = Math.min(1.9, 1.06 / Math.sqrt(Math.max(0.2, size))); // (the smaller the throat the higher)
      if (what === 'mew') {
        if (!audio.sampleAt('cat.call' as never, at, { gain: 0.9 * gain, pitch: small, range: 26 })) audio.cry('meow', at, 0.8 * gain, 'cat');
      } else if (what === 'purr') audio.recipe('company:purr', PURR, { at, gain: 0.8 * gain, range: 9, pitch: 1 / small ** 0.3, vary: 0.3 });
      else audio.recipe('company:spit', SPIT, { at, gain: 0.55 * gain, range: 24, pitch: small ** 0.5, vary: 0.4 });
    },
    purrs(seconds) {
      const many = [23.4, 25.1, 26.3, 27.7, 29.2].flatMap((hz, i): Layer[] => [
        tone('sawtooth', hz, seconds, 0.17, { at: i * 0.35, to: hz * 1.02, attack: seconds * 0.4, vibrato: [0.31 + i * 0.07, 40], filter: { type: 'lowpass', hz: 120 + 26 * i, to: 210 + 26 * i, q: 1 } }),
        tone('sine', hz * 2, seconds, 0.1, { at: i * 0.2, attack: seconds * 0.45, vibrato: [0.27 + i * 0.05, 30] }),
      ]);
      audio.recipe(seconds > 9 ? 'company:purrs:long' : 'company:purrs', [...many, noise('lowpass', 210, seconds, 0.05, { to: 320, attack: seconds * 0.5 })], { gain: 0.8, vary: 0 });
    },
    crash: (what, at) => void audio.recipe(`company:${what}`, CRASHES[what], { at, gain: 1, range: 60, vary: 0.3 }),
    dog: (at, n) => void audio.recipe('company:dog', DOG[n % DOG.length]!, { at, gain: 0.8, range: 46, vary: 0.5 }),
    behindDoor: (what, at, who) => void audio.recipe(what === 'prayer' && who && IN_THEIR_OWN.has(who) ? `company:prayer:${who}` : `company:${what}`, what === 'prayer' ? PRAYER : HYMN, { at, gain: 0.95, range: 170, vary: 0.05 }), // (the door may be 70 m off, AGAINST.door, and it is to be heard there over the night: 9 dB down, where a range of 95 would leave it 22 down)
    stirs: (_what, at) => void audio.recipe('company:stirs', [...ring(0, 1870, 0.5, 0.05), ...ring(0.19, 1790, 0.42, 0.035), ...ring(0.52, 1850, 0.5, 0.02)], { at, gain: 0.8, range: 7, vary: 0.4 }),
  };
}

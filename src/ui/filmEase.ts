/**
 * How finely a film is drawn on a machine that is not fast enough for it (2026-12-27): it plays at its right pace whatever a frame takes (ui/filmClock.ts), and by itself would do so in jerks. So when
 * frames have been long for a while the picture is drawn coarser, but only from the next cut on, where nobody can see it change, and a network brings most of it back (render/film/filmRebuild.ts).
 * It is not drawn finer again: what was too much once is so again. No DOM, no three.
 */

/** Of its lines, how many are drawn, from one step to the next. */
export const EASES = [1, 0.8, 0.64, 0.5] as const;
export const SLOW = 1 / 32; // seconds a frame takes, on the whole, that are too long
const ENOUGH = 40; // frames there must be since the last step to say so
const LATE = 0.06; // how much of the mean each frame is
const LONGEST = 0.25; // seconds: a window put away and come back is no slow machine

export interface FilmEase {
  /** The share of its lines that are drawn. */
  readonly share: number;
  /** Frames are too long as it is. */
  readonly slow: boolean;
  /** One took so many seconds. */
  took(seconds: number): void;
  /** The picture is cut here. True: it is drawn coarser from here on. */
  cut(): boolean;
}

export function createFilmEase(): FilmEase {
  let [mean, seen, step] = [0, 0, 0];
  return {
    get share() {
      return EASES[step];
    },
    get slow() {
      return mean > SLOW;
    },
    took(seconds) {
      mean += (Math.min(seconds, LONGEST) - mean) * LATE;
      seen++;
    },
    cut() {
      if (mean <= SLOW || seen < ENOUGH || step === EASES.length - 1) return false;
      [mean, seen, step] = [0, 0, step + 1];
      return true;
    },
  };
}

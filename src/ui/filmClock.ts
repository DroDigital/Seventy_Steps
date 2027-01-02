/**
 * A film's own time against the clock's (2026-12-26): a frame moves the film on by as long as it took, so that a slow machine sees it at its right pace
 * and hears the narrator over what he tells of. A stall is another matter: the film is held, not cut, and since a recording plays on of
 * itself, the voice is then made to wait as long as the film did. No DOM, no audio.
 */

export const STALL = 0.5; // the most seconds one frame moves a film on

export interface FilmClock {
  /** A frame that took `real` seconds: how far the film goes. `speaking`: a voice is over it. */
  step(real: number, speaking: boolean): number;
  /** The voice is to wait: the film is behind it. */
  readonly waits: boolean;
  /** Nothing is owed: another scene, another voice. */
  clear(): void;
}

export function createFilmClock(): FilmClock {
  let owed = 0; // seconds the voice went on while the film was held
  return {
    step(real, speaking) {
      const dt = Math.min(STALL, real);
      if (speaking && real > dt) owed += real - dt;
      else owed = Math.max(0, owed - dt);
      return dt;
    },
    get waits() {
      return owed > 0;
    },
    clear() {
      owed = 0;
    },
  };
}

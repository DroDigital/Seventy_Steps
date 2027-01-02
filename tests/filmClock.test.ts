import { describe, expect, it } from 'vitest';
import { createFilmClock, STALL } from '../src/ui/filmClock';

/** A film's time and its narrator's (ui/filmClock.ts): the voice plays on of itself, and the film has to be where he is. */

/** How far film and voice have come after frames of these lengths, the voice standing whenever it is told to wait. */
function run(frames: readonly number[]): { film: number; voice: number } {
  const clock = createFilmClock();
  let [film, voice] = [0, 0];
  for (const real of frames) {
    if (!clock.waits) voice += real;
    film += clock.step(real, true);
  }
  return { film, voice };
}

describe('a film’s clock', () => {
  it('keeps to the narrator at five frames a second as at sixty', () => {
    for (const fps of [60, 24, 5]) {
      const { film, voice } = run(Array.from({ length: fps * 12 }, () => 1 / fps));
      expect(film, `${fps}`).toBeCloseTo(12, 5);
      expect(voice, `${fps}`).toBeCloseTo(12, 5);
    }
  });

  it('holds the film over a stall, and has the voice wait for it', () => {
    const { film, voice } = run([...Array.from({ length: 60 }, () => 1 / 60), 2.5, ...Array.from({ length: 300 }, () => 1 / 60)]);
    expect(film).toBeCloseTo(6 + STALL, 5);
    expect(Math.abs(film - voice)).toBeLessThan(0.05);
  });

  it('owes nothing where nobody speaks, nor once a scene is over', () => {
    const clock = createFilmClock();
    clock.step(3, false);
    expect(clock.waits).toBe(false);
    clock.step(3, true);
    expect(clock.waits).toBe(true);
    clock.clear();
    expect(clock.waits).toBe(false);
  });
});

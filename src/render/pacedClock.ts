/**
 * A clock for what goes the quicker the more there is of something (2026-12-25): a gate's veil, that turns faster the nearer one is; a ghost horse's fire, that licks
 * faster at a gallop. Such a thing is not to be drawn at `time * pace`: the time is all the game has run, so the least change of the pace throws the thing on, or back, by that
 * much of an hour, and it is another picture every frame. (It cannot be seen in a game's first minute: look at it late.) This adds up what goes by at the pace of the moment.
 */

const LONGEST = 0.1; // seconds a step takes in at the most: what was not drawn for a while goes on from where it was

/** Goes on to `time` at `pace`, and says where the clock stands. It stands at 0 the first time. */
export type PacedClock = (time: number, pace: number) => number;

export function createPacedClock(): PacedClock {
  let [last, gone] = [NaN, 0];
  return (time, pace) => {
    if (!Number.isNaN(last)) gone += Math.min(LONGEST, Math.max(0, time - last)) * pace;
    last = time;
    return gone;
  };
}

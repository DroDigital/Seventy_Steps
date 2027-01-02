/**
 * When a journey has come to its end (2027-01-01): what hangs over a land, its sky, its far hills, its mist, its colours, stands there at once as it is
 * first seen, and is not eased in from the last land's. The leap may be seen a frame or more before the realm is another, for the realm is told in
 * a step of the game, and a fast display draws between two: so it is remembered until then. Pure.
 */

const WITHIN = 0.1; // seconds after a leap in which the realm's change belongs to it

/** Asked once a frame: whether this is a frame to take all at once. `leapt`: the lens has moved farther in one frame than anyone goes (SKY.jump). */
export type Arrival = (time: number, region: string | null, leapt: boolean) => boolean;

export function createArrival(): Arrival {
  let lastRegion: string | null | undefined; // (none before the first frame, which comes from nowhere: no journey is remembered of it)
  let leaptAt = -Infinity;
  return (time, region, leapt) => {
    const crossed = region !== lastRegion;
    if (leapt && lastRegion !== undefined) leaptAt = time;
    lastRegion = region;
    return leapt || (crossed && Math.abs(time - leaptAt) < WITHIN);
  };
}

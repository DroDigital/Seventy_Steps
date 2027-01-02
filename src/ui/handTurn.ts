/**
 * A thing on a page turned by hand (2026-12-31): it comes after the hand as something with a weight of its own does, a tenth of a second behind it, and settles where it was left. The mouse says
 * how far it has gone in uneven steps, several in one picture and none in the next: given to him as they came, they shook the investigator's coat on him. Pure: no page and no picture in it.
 */

/** 1/s: how closely it follows. It never swings past where the hand has it. */
export const FOLLOWS = 15;

/** Tells, picture by picture, how far a thing has turned (radians), where the hand has turned it `want` by `time` (seconds). Where no time goes by (reduced motion) it is there at once. */
export function handTurn(): (want: number, time: number) => number {
  let [at, speed, was] = [0, 0, -Infinity];
  return (want, time) => {
    const dt = time - was;
    was = time;
    if (!(dt > 0 && dt < 1)) {
      speed = 0;
      return (at = want);
    }
    const off = at - want, going = speed + FOLLOWS * off, left = Math.exp(-FOLLOWS * dt); // (solved, not stepped: the same at any rate of pictures)
    speed = (speed - FOLLOWS * going * dt) * left;
    return (at = want + (off + going * dt) * left);
  };
}

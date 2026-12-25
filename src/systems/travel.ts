/**
 * How a move carries its body over the ground (2026-12-22): a step gathers, drives and settles, where it went from standing to full speed in a frame and stopped as short. The distance
 * a move covers and the window it covers it in are its data's (`MoveDef.motion`), and so is its `ease`: the shares of the window spent coming up to speed and coming to rest.
 */

/** The share of its ground a move has covered `u` of the way through its window: a speed that climbs over the first `gather` of it, holds, and falls away over the last `settle`. */
export function covered(u: number, ease?: readonly [gather: number, settle: number]): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  if (!ease) return u;
  const [a, b] = ease;
  const top = 1 / (1 - (a + b) / 2);
  if (u < a) return (top * u * u) / (2 * a);
  if (u <= 1 - b) return top * (u - a / 2);
  return 1 - (top * (1 - u) * (1 - u)) / (2 * b);
}

/** The metres a move takes its body on its frame `frame`: the whole of them over its window are its distance. */
export function stepAt(motion: { window: readonly [number, number]; distance: number; ease?: readonly [number, number] }, frame: number): number {
  const [from, to] = motion.window;
  if (frame < from || frame >= to) return 0;
  const at = (f: number): number => covered((f - from) / (to - from), motion.ease);
  return motion.distance * (at(frame + 1) - at(frame));
}

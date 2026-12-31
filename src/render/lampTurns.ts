/**
 * Whose turn it is among the shader's lamps, and how far each has come in (2026-12-31, asked: "the volumetric light abruptly disappearing when traversing
 * the area"). There are more lights about than the shader has places for, and each frame the nearest have them, the farthest of those fading out before
 * the next in line. That is smooth for lights one walks toward and away from; but a light that a corner has hidden comes into line at once, wherever in it
 * it stands, and in the frame it did, all behind it lost a part of their strength and the last its place: a window's moon on the far wall went from bright to
 * nearly nothing between two pictures. So what the line gives a light is only what it goes toward, by and by; one that is still going out keeps its place till it is
 * out, and the next waits for it. Pure: no Three.js.
 */

/** Seconds a light takes to come in whole, and to go out, when its place in the line is given or taken at once. */
export const TURN = { comes: 0.5, goes: 0.6, jump: 8, same: 0.5 } as const; // `jump`: metres moved between two frames that are no walk: what is lit there is lit already; `same`: metres within which a new light of the same kind is the one that stood there

export interface Turning {
  readonly kind: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Waiting {
  /** The light itself: the same object from frame to frame, or another of its kind in its place. */
  readonly s: Turning;
  /** How much of its strength it has now (0..1): set by `take`. */
  w?: number;
}

export interface LampTurns {
  /** Gives each of `line` (in the order they are to be served) its share `w`, on its way to `aim`, and puts those that have any first, in the same order: never more than `places`. */
  take<T extends Waiting>(line: T[], aim: (n: T, i: number) => number, places: number, time: number, at: { x: number; y: number; z: number }): void;
}

export function createLampTurns(): LampTurns {
  let [had, has] = [new Map<Turning, number>(), new Map<Turning, number>()];
  let last = NaN;
  const was = { x: 0, y: 0, z: 0 };
  /**
   * What the light had last frame. A list of lights is told anew when only one of them has changed (the lit signs, as one more comes near: render/signViews.ts; a piece of the land built
   * again), and what stands where one of its kind stood goes on as that one did: else every sign about would go out and come in again.
   */
  const before = (s: Turning, line: readonly Waiting[]): number | undefined => {
    const own = had.get(s);
    if (own !== undefined) return own;
    for (const [o, w] of had) if (o.kind === s.kind && Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z) < TURN.same && !line.some((n) => n.s === o)) return w;
    return undefined;
  };
  return {
    take(line, aim, places, time, at) {
      const dt = time - last;
      const anew = !(dt >= 0) || Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z) > TURN.jump; // (the first frame, a journey, a clock set back)
      last = time;
      Object.assign(was, { x: at.x, y: at.y, z: at.z });
      has.clear();
      const goals = line.map(aim);
      let free = places;
      line.forEach((n, i) => {
        const old = anew ? undefined : before(n.s, line);
        if (!old) return;
        n.w = goals[i]! > old ? Math.min(goals[i]!, old + dt / TURN.comes) : Math.max(goals[i]!, old - dt / TURN.goes);
        if (n.w > 0) free--;
      });
      line.forEach((n, i) => {
        if (n.w !== undefined) return;
        n.w = goals[i]! > 0 && free > 0 ? (anew ? goals[i]! : Math.min(goals[i]!, Math.max(1e-4, dt / TURN.comes))) : 0;
        if (n.w > 0) free--;
      });
      for (const n of line) if (n.w! > 0) has.set(n.s, n.w!);
      [had, has] = [has, had];
      const waits = line.filter((n) => !n.w);
      if (!waits.length) return;
      const lit = line.filter((n) => n.w);
      lit.concat(waits).forEach((n, i) => { line[i] = n; });
    },
  };
}

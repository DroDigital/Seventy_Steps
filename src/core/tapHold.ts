/**
 * One button of a pad that is two acts (2026-12-28: the lantern's oils came when every button of the pad was taken; core/input.ts `PAD_HELD`): let go
 * soon, it was a tap, told as it rises; kept down past the count it is held, from then until it is let go, and its rise tells nothing more.
 */
export interface TapHold {
  /** One poll of the button: what it has turned out to be, if that is known. */
  step(down: boolean): 'tap' | 'held' | null;
  /** Forgets a press under way (a menu closed over it). */
  reset(): void;
}

export function createTapHold(frames: number): TapHold {
  let down = 0;
  return {
    step(on) {
      if (on) return ++down >= frames ? 'held' : null;
      const tapped = down > 0 && down < frames;
      down = 0;
      return tapped ? 'tap' : null;
    },
    reset() {
      down = 0;
    },
  };
}

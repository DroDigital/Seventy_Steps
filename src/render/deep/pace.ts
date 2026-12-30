/**
 * How often the deep is drawn (2026-12-30): on every frame of the screen, but for a machine that cannot keep up, which is let off every other one. It goes on being judged while it is: most such machines were
 * only busy (with the making of the game, in the dark before the menu), and have every frame again as soon as they are done with that. Where it is let off and the frames come no quicker for it, it was
 * never the water that they waited for: the screen itself has so many and no more, or something else holds them up, and nothing is won by drawing half of them. As the menu opens it is judged anew, whatever the
 * dark before it was like. A machine with no graphics card begins by being let off. Pure numbers (tests/deepPace.test.ts).
 */

/** The frames looked at before it is judged, or as many as come in so many ms, if there are enough of them; and, once it is let off, before it is seen whether that is of use. */
const JUDGED = 50;
const SECOND = 1000;
const SOON = 16;
/** ms from one frame to the next, on a screen of sixty a second; and so many times a screen's own, on the whole, is a machine that cannot keep up. */
const SIXTY = 1000 / 60;
const SLOW = 1.56;
/** Let off, its frames come in less than this share of the time they took: it was the water, and it is of use. */
const HELPS = 0.85;
/** Quick by now, it is tried with every frame again. Where it is slow once more within so many judgings of that, the next trial comes after so many times as long, up to so many judgings (a minute, about). */
const STEADY = 8;
const LATER = 4;
const LATEST = 64;
/** A longer gap (ms) is a tab put away, and says nothing of the machine; and a frame held up for longer than so many ms counts for no more than that: one of them is not a slow machine. */
const AWAY = 400;
const HELD_UP = 120;

export interface Pace {
  /** A frame comes round, `gap` ms after the last one: whether it is to be drawn. */
  frame(gap: number): boolean;
  /** It cannot keep up, and is let off every other one: what is drawn may be drawn a little plainer too. */
  readonly eased: boolean;
  /** What comes now is no longer what it was judged by: it begins again. */
  anew(): void;
}

/** `weak`: it is known not to keep up, and begins by being let off. */
export function createPace(weak = false): Pace {
  let own = SIXTY; // how the screen's own frames come, as far as is known
  let half = weak; // it is let off every other one...
  let odd = false; // ...and this is one of those
  let was = 0; // how they came before it was let off (0: that is seen to be of use)
  let [frames, spent] = [0, 0];
  let [waits, waited] = [1, 0]; // judgings before it is tried again, and those gone by
  let since = Infinity; // judgings since it was

  function judge(mean: number): void {
    if (mean < own) own = Math.max(SIXTY, mean);
    const slow = mean > own * SLOW;
    if (!half) {
      since++;
      if (!slow) return;
      [waits, waited] = [since <= STEADY ? Math.min(LATEST, waits * LATER) : 1, 0];
      [half, was] = [true, mean];
    } else if (mean > was * HELPS && was) [half, own] = [false, mean];
    else {
      was = 0;
      if (++waited >= waits && !slow) [half, since] = [false, 0];
    }
  }

  return {
    get eased() {
      return half;
    },
    anew() {
      [half, was, frames, spent] = [weak, 0, 0, 0];
      [waits, waited, since] = [1, 0, Infinity];
    },
    frame(gap) {
      if (gap < AWAY) {
        spent += Math.min(gap, HELD_UP);
        if (++frames >= (half && was ? SOON : JUDGED) || (spent >= SECOND && frames >= SOON)) {
          const mean = spent / frames;
          [frames, spent] = [0, 0];
          judge(mean);
        }
      }
      odd = !odd;
      return !half || odd;
    },
  };
}

import re, sys
def sub(path, pairs):
    s = open(path).read()
    for a, b in pairs:
        n = s.count(a)
        assert n == 1, (path, n, a[:90])
        s = s.replace(a, b)
    open(path, 'w').write(s)

sub('src/render/deep/seventy.ts', [
(""" * leave it and swim to the name, and each letter takes fire as its own arrive: five to each of the seven letters of SEVENTY, seven to each of the
 * five of STEPS. Every place of every light is a function of time, so any moment can be drawn. Pure: no canvas (tests/seventy.test.ts).
 */""",
""" * leave it and swim to the name, and each letter takes fire as its own arrive: five to each of the seven letters of SEVENTY, seven to each of the
 * five of STEPS. A dream begun, we have sunk past them all, and they come again, this time up out of the dark under us, as the world is made. Every
 * place of every light is a function of time, so any moment can be drawn. Pure: no canvas (tests/seventy.test.ts).
 */"""),
("""/**
 * Writes the lights at `t` seconds into `into` (x, y, how bright, how large; LIGHT_POINTS of them). `since`: for each, how many seconds ago it set out from
 * above (below 0: it has not). `w`, `h`: the picture's size. `calm`: nothing sways, falls or swims (reduced motion): they come and go where they are.
 */
export function lightsAt(into: Float32Array, t: number, since: ArrayLike<number>, w: number, h: number, swim: Swim | null, calm = false): void {
  into.fill(0);
  const [cx, cy] = [w / 2, h * SIGN_AT];
""",
"""/** How they come to their places: down with the snow, before the menu; or, once we have sunk, up from under us, out of a deeper dark and from farther off. */
interface Way {
  readonly far: readonly [number, number]; // from how far above (below 0: below), in pixels: the least, and as much more as the farthest
  readonly aside: number; // how far to the side
  readonly tail: number; // points behind it, and how far apart they are (of its way)
  readonly apart: number;
}
const DOWN: Way = { far: [24, 26], aside: 26, tail: 3, apart: 0.055 };
const UP: Way = { far: [-64, -96], aside: 74, tail: WAKE, apart: 0.02 };

/**
 * Writes the lights at `t` seconds into `into` (x, y, how bright, how large; LIGHT_POINTS of them). `since`: for each, how many seconds ago it set out
 * (below 0: it has not). `w`, `h`: the picture's size. `calm`: nothing sways, falls or swims (reduced motion): they come and go where they are.
 * `sunk`: how far we have sunk past where they hang (pixels). `below`: they come up from under us.
 */
export function lightsAt(into: Float32Array, t: number, since: ArrayLike<number>, w: number, h: number, swim: Swim | null, calm = false, sunk = 0, below = false): void {
  into.fill(0);
  const [cx, cy] = [w / 2, h * SIGN_AT - sunk];
  const way = below ? UP : DOWN;
"""),
("""      else { // it comes down with the snow, slower as it nears, and brighter
        const left = 1 - age / FALL;
        for (let n = 0; n < 3; n++) {
          const k = Math.min(1, left + n * 0.055);
          const [hx, hy] = home(t);
          put(n, hx + (r3 - 0.5) * 26 * k * k + 3 * Math.sin(k * 5 + i), hy - (24 + 26 * r4) * k * k, (0.07 + 0.42 * (1 - k)) * (1 - n * 0.3));
        }
      }""",
"""      else { // it comes with the snow, slower as it nears, and brighter
        const left = 1 - age / FALL;
        const [hx, hy] = home(t);
        for (let n = 0; n < way.tail; n++) {
          const k = Math.min(1, left + n * way.apart);
          put(n, hx + (r3 - 0.5) * way.aside * k * k + 3 * Math.sin(k * 5 + i), hy - (way.far[0] + way.far[1] * r4) * k * k, (0.07 + 0.42 * (1 - k)) * (1 - n / (way.tail + 0.34)));
        }
      }"""),
])

sub('src/render/deep/moment.ts', [
(""" * The water's clock (2026-12-28; docs/TITLE.md): what is seen at a moment, out of what has happened so far. The page says what happens (so much is
 * made ready, the menu opens, a line is chosen, a choice begins the dream); from then on all of it is time. Pure: no canvas, so a test can live
 * through a start in a blink (tests/deepMoment.test.ts), and a picture can be taken of any second.
 */""",
""" * The water's clock (2026-12-28; docs/TITLE.md): what is seen at a moment, out of what has happened so far. The page says what happens (so much is
 * made ready, the menu opens, a line is chosen, a choice begins the dream, so much of the world is made); from then on all of it is time. Pure: no
 * canvas, so a test can live through a start in a blink (tests/deepMoment.test.ts), and a picture can be taken of any second.
 */"""),
("""/** Seconds of sinking, once a choice is made; and how fast we go by the end of it (screens a second). */
export const SINKS = 1.7;
const FALLS = 3.6;
""",
"""/** Seconds of sinking, once a choice is made; and how fast we go by the end of it (screens a second). */
export const SINKS = 1.7;
const FALLS = 3.6;
/** Far down, where we wait for the world: how fast we drift on, how long the fall takes to ease into it (s), and how long the eye to see again (s). */
const DRIFTS = 0.045;
const EASES = 0.5;
const SEES = 1.3;
/**
 * The lights that come up out of the dark there: ever fewer as the wait goes on (this share of them, and in how many seconds the most of it), so that
 * something always comes; none is held back that the making has earned; and the last ones only once it is done, one so soon after another (s).
 */
const COMING = [0.86, 3] as const;
const RUSH = 0.008;
"""),
("""  /** So much of the game is made ready (0..1): as many of the seventy come down. */
  kindle(share: number): void;
  /** The menu opened `ago`""",
"""  /** So much of the game is made ready (0..1): as many of the seventy come down. Once all is `gone`: so much of the world, and they come up. */
  kindle(share: number): void;
  /** The menu opened `ago`"""),
("""  /** Whether every light has landed, and whether the water has gone dark for good. */
  readonly whole: boolean;
  readonly gone: boolean;""",
"""  /** Whether every light has landed; and whether we have sunk past all of it, into the dark where they come again. */
  readonly whole: boolean;
  readonly gone: boolean;"""),
("""  const draw = (): void => lightsAt(now.lights, now.t, since, w, h, swim, now.calm);
""",
"""  let left = 0; // how far we had sunk (screens) when the lights were last let go of: past where the first ones hung, not where the next do
  const gone = (): boolean => sinking >= SINKS;
  const draw = (): void => lightsAt(now.lights, now.t, since, w, h, swim, now.calm, gone() ? 0 : (now.sunk - left) * h, gone());
  /** We are past them all: they are let go of, to come again. */
  const release = (): void => {
    [share, sent, gap, swim, left] = [0, 0, 0, null, now.sunk];
    since.fill(-1);
  };
"""),
("""      const wanted = Math.floor(share * SEVENTY + 1e-6);
      while (sent < wanted && gap >= APART && !swim) { // no faster than they can be seen to come, and never all in one frame
        since[sent++] = 0;
        gap = Math.min(gap - APART, APART * 3);
      }
""",
"""      const down = sinking - SINKS; // seconds down there
      const wanted = Math.floor((down > 0 ? Math.max(share, COMING[0] * (1 - Math.exp(-down / COMING[1]))) : share) * SEVENTY + 1e-6);
      const apart = down > 0 && share >= 1 ? RUSH : APART;
      while (sent < wanted && gap >= apart && !swim) { // no faster than they can be seen to come, and never all in one frame
        since[sent++] = 0;
        gap = Math.min(gap - apart, apart * 3);
      }
"""),
("""      if (sinking >= 0) {
        sinking += dt;
        const k = clamp(sinking / SINKS);
        now.speed = now.calm ? 0 : FALLS * k * k;
        now.sunk += now.speed * dt;
        now.dusk = smooth(now.calm ? 0 : 0.34, 0.97, k);
        now.open *= 1 - smooth(0, 0.3, k); // (the words are going: there is nothing left to be quiet behind)
      }
""",
"""      if (sinking >= 0) {
        const was = gone();
        sinking += dt;
        const k = clamp(sinking / SINKS);
        const since_ = Math.max(0, sinking - SINKS);
        now.speed = now.calm ? 0 : was ? DRIFTS + (FALLS - DRIFTS) * Math.exp(-since_ / EASES) : FALLS * k * k;
        now.sunk += now.speed * dt;
        now.dusk = was ? 1 - smooth(0, SEES, since_) : smooth(now.calm ? 0 : 0.34, 0.97, k);
        now.open *= 1 - smooth(0, 0.3, k); // (the words are going: there is nothing left to be quiet behind)
        if (was) [now.rise, now.lit, now.face] = [0, 0, 0]; // (it hangs far above us)
        else if (gone()) release();
      }
"""),
("""    get gone() {
      return sinking >= SINKS;
    },""",
"""    get gone() {
      return gone();
    },"""),
])

import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:90])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)

sub('src/render/deep/between.ts', [
# --- header
("""/**
 * The water between two places (2026-12-28; docs/VEIL.md): what is seen behind the world as it comes apart, while the other place is made, and until
 * that has come together. It has a clock of its own, as the title has (moment.ts), and is told four things: that a journey begins and which way,
 * that nothing of the world stands any more, how much of the other one is made, and where the lantern hangs there. What looked in as the sky opened
 * draws back before the sign the seventy lights make; they leave the lantern's flame one by one, run up its strokes, and when all is made they run
 * back into it, and it goes to its place in the picture that comes. A gate that is walked into goes on before us and we through it; the way down
 * into the dream is a stair. Pure: no canvas (tests/deepBetween.test.ts).
 */

import { type Figure, GATE_PIXELS, gateFigure, onStair, onWay, type Point, STAIR, THE_SIGN } from './figures';
import { clamp, DRIFTS, eased, type Four, type Moment, SEES, smooth, still, type Three, toward, type Two } from './moment';
import { FALL, lightsAt, SEVENTY, SIGN_AT, sway, WAKE } from './seventy';
""","""/**
 * The water between two places (2026-12-28; docs/VEIL.md): what is seen behind the world as it comes apart, while the other place is made, and until
 * that has come together. It has a clock of its own, as the title has (moment.ts), and is told five things: that a journey begins and which way,
 * that the last of the world is going, that nothing of it stands any more, how much of the other one is made, and where the lantern hangs there. What
 * looked in as the sky opened draws back before the sign the seventy lights make; they leave the lantern's flame one by one, run up its strokes, and
 * when all is made they run back into it, and it goes to its place in the picture that comes. A gate that is walked into stands where it stood while
 * this side of it blows away, full of light; then it goes on before us with the land beyond in it, and we through it. The way down into the dream is
 * a stair. Pure: no canvas (tests/deepBetween.test.ts).
 */

import { type Figure, GATE_PIXELS, gateFigure, mostOf, onStair, onWay, type Point, STAIR, THE_SIGN } from './figures';
import { clamp, DRIFTS, eased, type Four, type Moment, SEES, smooth, still, type Three, toward, type Two } from './moment';
import { FALL, FOOT, lightsAt, SEVENTY, SIGN_AT, sway, THREAD, WAKE } from './seventy';
"""),
# --- constants
("""/** Once nothing stands: seconds the flame takes to the figure's root (and from where one fell), and when the first light leaves it. */
const GLIDE = 0.42;
const FROM_DEATH = 1.3;
const SETS_OUT = 0.14;
/** Seconds a light runs, at the least, and as much more for the farthest; and how far apart its wake is. */
const RUNS = [0.2, 0.26] as const;
const TAIL = 0.016;
""","""/** Once nothing stands: seconds the flame takes to the figure's root (and from where one fell: it is there before the place's name is). */
const GLIDE = 0.42;
const FROM_DEATH = 0.8;
/** Seconds a light runs, at the least, and as much more for the farthest; and how far apart its wake is. */
const RUNS = [0.17, 0.22] as const;
const TAIL = 0.016;
/** Once it stands: how bright it is; and the beat that goes up from the flame through all that stand, for as long as it lasts: how strong, how many figures a second, how far apart, and how long (of a figure). */
const STANDS = 0.84;
const BEAT = { strong: 0.62, pace: 0.55, apart: 2.1, long: 0.11 } as const;
/** Points of the thread between two lights of a gate's edge, which stand farther apart than the sign's. */
const EDGE = 4;
"""),
("""const COMING = [0.86, 3.4] as const;
const earned""","""const COMING = [[0.36, 0.7], [0.5, 4]] as const;
const earned"""),
(""" * They come ever fewer as the wait goes on (this share of them, and in how many seconds the most of it), so that something always comes; more where
 * the making is ahead of that""",""" * They come ever fewer as the wait goes on (these shares of them, and in how many seconds the most of each), so that something always comes; more where
 * the making is ahead of that"""),
("""/** The gate goes on before us as it is walked into, until it is this near (its size against its own), and nears as the far side is made; how large it is as we go through, and in how many seconds. */
const FAR = 0.56;
const NEAR = 1.06;
const THROUGH = [15, 0.62] as const;
""","""/** Once nothing else stands, the gate goes on before us from where it was walked into (from when, and until when), as small as this against the most that it has room for, and nears again as the far side is made; as it goes the light in it settles, and the land beyond is seen; how large it is as we go through, and in how many seconds. */
const RECEDES = [0.08, 1.05] as const;
const FAR = 0.62;
const SETTLES = [0.05, 0.8] as const;
const THROUGH = [16, 0.62] as const;
"""),
# --- interface
("""  /** The world begins to come apart (or we have sunk under the title: `from` its moment). */
  begin(b: Begun, from?: Moment): void;
""","""  /** The world begins to come apart (or we have sunk under the title: `from` its moment). */
  begin(b: Begun, from?: Moment): void;
  /** Where the gate that is walked into is seen by now, and how large a metre of it. */
  mouth(at: Two, metre: number): void;
  /** The last of the world is going: the first light may set out. */
  stir(): void;
"""),
# --- state
("""  let [c, s, o] = [0, -1, -1]; // seconds since it began, since nothing stands, since the other place comes
""","""  let [c, r, s, o] = [0, -1, -1, -1]; // seconds since it began, since the first light may set out, since nothing stands, since the other place comes
"""),
("""  let near = FAR;
  let down = 0;""","""  let mouth: { at: Point; size: number } = { at: { x: 0, y: 0 }, size: 1 }; // the gate, where it is walked into
  let near = 1; // ...and how large it is by now
  let down = 0;"""),
("""  const middle = (): Point => ({ x: w / 2, y: h * SIGN_AT });
  const large = (): number => (b.way === 'gate' ? near : 1);
  const root = (): Point => {
    const [m, r] = [middle(), figure.root];
    return b.way === 'dream' ? m : { x: m.x + r.x * large(), y: m.y + (r.y + 1.5) * large() };
  };
""","""  /** The figure's middle where it is drawn as large as this: its foot stands on the line that all of them have it on (the stair has none: we look down it). */
  const middle = (size = 1): Point => ({ x: w / 2, y: b.way === 'dream' ? h * SIGN_AT : h * FOOT - figure.root.y * size });
  const root = (): Point => {
    if (b.way === 'dream') return middle();
    if (b.way === 'gate') return { x: now.door[0] + figure.root.x * near, y: now.door[1] + (figure.root.y + 1.5) * near };
    return { x: w / 2 + figure.root.x, y: h * FOOT + 1.5 };
  };
  /** The beat, at a light so far along the figure. */
  const beat = (a: number): number => (now.calm || s < 0 ? 0 : BEAT.strong * Math.exp(-((((s * BEAT.pace) % BEAT.apart) - 0.2 - a) / BEAT.long) ** 2));
"""),
("""    if (b.way === 'gate') return { x: now.door[0] + p.x * near, y: now.door[1] + p.y * near };
    return { x: m.x + p.x + (now.calm ? 0 : sway(figure.along[i]! * k, now.t)), y: m.y + p.y };
  };
""","""    if (b.way === 'gate') return { x: now.door[0] + p.x * near, y: now.door[1] + p.y * near };
    return { x: m.x + p.x + (now.calm ? 0 : sway(figure.along[i]! * k, now.t)), y: m.y + p.y };
  };
  /** The thread between light \`i\` and the one before it on its stroke, \`strong\` once both stand. */
  const thread = (i: number, strong: number): void => {
    const [from_, points] = [figure.before[i]!, b.way === 'gate' ? EDGE : THREAD.points];
    if (b.way === 'dream' || from_ >= 1 || !(strong > 0)) return;
    for (let n = 1; n <= points; n++) {
      const p = along(i, 1 - ((1 - from_) * n) / (points + 1));
      put(i, n, p.x, p.y, strong * THREAD.bright);
    }
  };
""".replace('\\`','`')),
# --- lights
("""    lightsAt(now.lights, now.t, fell, w, h, null, now.calm, 0, b.way === 'title');
    for (let i = 0; i < SEVENTY; i++) {
      const age = since[i]!;
      if (age < 0 || !ran[i]) continue;
      const run = lasts(i);
      const glimmer = now.calm ? 0.72 : 0.7 + 0.1 * Math.sin(i * 2.4) + 0.12 * Math.sin(now.t * (1.3 + (i % 7) * 0.27) + i * 1.7);
      if (now.calm) {
        const p = along(i, 1);
        put(i, 0, p.x, p.y, clamp(age / run) * glimmer);
        continue;
      }
      if (age >= run) {
        const p = along(i, 1);
        put(i, 0, p.x, p.y, glimmer + 1.2 * Math.exp(-(age - run) * 3.2)); // it flares as it catches
        continue;
      }
""","""    lightsAt(now.lights, now.t, fell, w, h, null, now.calm, 0, b.way === 'title');
    for (let i = 0; i < SEVENTY; i++) {
      const age = since[i]!;
      if (age < 0) continue;
      const [run, a] = [lasts(i), b.way === 'dream' ? i / SEVENTY : figure.along[i]!];
      if (!ran[i]) {
        if (age > run) now.lights[i * WAKE * 4 + 2]! += beat(a) * clamp((age - run) * 2);
        continue;
      }
      const glimmer = now.calm ? STANDS : STANDS + 0.08 * Math.sin(i * 2.4) + 0.12 * Math.sin(now.t * (1.3 + (i % 7) * 0.27) + i * 1.7) + beat(a);
      if (now.calm) {
        const p = along(i, 1);
        put(i, 0, p.x, p.y, clamp(age / run) * glimmer);
        thread(i, clamp(age / run - 1) * glimmer);
        continue;
      }
      if (age >= run) {
        const p = along(i, 1);
        put(i, 0, p.x, p.y, glimmer + 1.2 * Math.exp(-(age - run) * 3.2)); // it flares as it catches
        thread(i, clamp((age - run) / 0.3) * glimmer);
        continue;
      }
"""),
("""      if (now.calm) {
        put(i, 0, x, y, bright * (1 - smooth(0, 0.3, o)));
        continue;
      }
      if (b.way === 'gate' || b.way === 'dream') { // (we go through the gate, or fall down the well: its lights go by)
        const p = along(i, 1);
        put(i, 0, p.x, p.y, (bright + flare) * (1 - smooth(0.24, 0.5, o)));
        continue;
      }
      const [starts, takes] = [BACK[0] + PULSE * a, BACK[1] + 0.05 * a];
""","""      if (now.calm) {
        put(i, 0, x, y, bright * (1 - smooth(0, 0.3, o)));
        if (ran[i]) thread(i, bright * (1 - smooth(0, 0.3, o)));
        continue;
      }
      if (b.way === 'gate' || b.way === 'dream') { // (we go through the gate, or fall down the well: its lights go by)
        const p = along(i, 1);
        put(i, 0, p.x, p.y, (bright + flare) * (1 - smooth(0.24, 0.5, o)));
        thread(i, bright * (1 - smooth(0.05, 0.3, o)));
        continue;
      }
      const [starts, takes] = [BACK[0] + PULSE * a, BACK[1] + 0.05 * a];
      if (ran[i] && o < starts) thread(i, bright * (1 - clamp(o / starts)));
"""),
# --- come
("""    gap += dt;
    const waited = s - (now.calm ? 0 : SETS_OUT);
    if (waited < 0 || o >= 0) return;
    const wanted = Math.floor(Math.max(earned(share), COMING[0] * (1 - Math.exp(-waited / COMING[1]))) * SEVENTY + 1e-6);
""","""    gap += dt;
    if (r < 0 || o >= 0) return;
    const wanted = Math.floor(Math.max(earned(share), COMING.reduce((sum, [most, within]) => sum + most * (1 - Math.exp(-r / within)), 0)) * SEVENTY + 1e-6);
"""),
# --- begin
("""      figure = how.gate ? gateFigure(how.gate.corners) : THE_SIGN;
      [c, s, o] = [0, -1, -1];
      [share, sent, gap, near, down, words] = [0, 0, 0, FAR, 0, false];
      since.fill(-1);
      now.lights.fill(0);
      flame = { x: how.flame[0], y: how.flame[1] };
""","""      figure = how.gate ? gateFigure(how.gate.corners) : THE_SIGN;
      [c, r, s, o] = [0, -1, -1, -1];
      [share, sent, gap, down, words] = [0, 0, 0, 0, false];
      since.fill(-1);
      now.lights.fill(0);
      flame = { x: how.flame[0], y: how.flame[1] };
      mouth = { at: flame, size: (how.gate?.metre ?? GATE_PIXELS) / GATE_PIXELS };
      near = mouth.size;
"""),
("""    shut: () => void (s = Math.max(s, 0)),
""","""    mouth: (at, metre) => void (mouth = { at: { x: at[0], y: at[1] }, size: Math.max(metre / GATE_PIXELS, 0.05) }),
    stir: () => void (r = Math.max(r, 0)),
    shut: () => void ([r, s] = [Math.max(r, 0), Math.max(s, 0)]),
"""),
("""      c += dt;
      if (s >= 0) s += dt;
""","""      c += dt;
      if (r >= 0) r += dt;
      if (s >= 0) s += dt;
"""),
# --- the gate
("""      // the gate: it stands where it was walked into, and goes on before us into the water; we come nearer as the far side is made, and through
      if (b.way === 'gate') {
        const [first, m] = [(b.gate?.metre ?? 0) / GATE_PIXELS || FAR, middle()];
        const k = now.calm ? 1 : smooth(0.35, 1.5, c);
        const wide = first * (FAR / first) ** k * (NEAR / FAR) ** out(part);
        near += (Math.max(wide, 0.05) - near) * (dt ? 1 - Math.exp(-dt * 9) : 1);
        const by = now.calm ? near : near * (THROUGH[0] / near) ** (clamp(ends / THROUGH[1]) ** 2.1);
        const at = between({ x: b.flame[0], y: b.flame[1] }, m, k);
        now.door = [at.x, at.y, by, smooth(0.1, 0.5, c) * (now.calm ? 1 - smooth(0, 0.5, ends) : 1)];
        if (o >= 0) near = by;
      } else now.door = [0, 0, 1, 0];
""","""      // the gate: it stands where it was walked into until nothing else does, and goes on before us into the water; we come nearer as the far side is made, and through
      if (b.way === 'gate') {
        const [most, k] = [mostOf(figure, h), now.calm ? 1 : smooth(RECEDES[0], RECEDES[1], waits)];
        if (o < 0) {
          const wide = mouth.size ** (1 - k) * (most * FAR) ** k * (1 / FAR) ** (k * out(part));
          near += (wide - near) * (dt && k > 0 ? 1 - Math.exp(-dt * 12) : 1);
          held_ = near;
        } else if (!now.calm) near = held_ * (THROUGH[0] / held_) ** (clamp(ends / THROUGH[1]) ** 2.1);
        const at = between(between(mouth.at, middle(near), k), { x: w / 2, y: h * SIGN_AT }, now.calm ? 0 : smooth(0, 0.5, ends) * k);
        now.door = [at.x, at.y, near, smooth(0.05, 0.3, c) * (now.calm ? 1 - smooth(0, 0.5, ends) : 1)];
        now.flare = now.calm ? 0 : 1 - smooth(SETTLES[0], SETTLES[1], waits);
      } else [now.door, now.flare] = [[0, 0, 1, 0], 0];
"""),
("""  let down = 0; // turns of the stair that we have sunk
""","""  let held_ = 1; // ...and was, as the far side began to come
  let down = 0; // turns of the stair that we have sunk
"""),
# --- the flame
("""      else if (b.way === 'title' || (now.calm && s >= 0)) flame = rests;
""","""      else if (b.way === 'title' || b.way === 'gate' || (now.calm && s >= 0)) flame = rests;
"""),
])

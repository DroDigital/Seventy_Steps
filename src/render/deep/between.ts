/**
 * The water between two places (2026-12-28; docs/VEIL.md): what is seen behind the world as it comes apart, while the other place is made, and until
 * that has come together. It has a clock of its own, as the title has (moment.ts), and is told five things: that a journey begins and which way,
 * that the last of the world is going, that nothing of it stands any more, how much of the other one is made, and where the lantern hangs there. What
 * looked in as the sky opened draws back before the sign the seventy lights make; they leave the lantern's flame one by one, run up its strokes, and
 * when all is made they run back into it, and it goes to its place in the picture that comes. A gate that is walked into stands where it stood while
 * this side of it blows away, full of light; then it goes on before us with the land beyond in it, and we through it. The way down into the dream is
 * a stair. Pure: no canvas (tests/deepBetween.test.ts).
 */

import { type Figure, GATE_PIXELS, gateFigure, mostOf, onStair, onWay, type Outline, type Point, STAIR, THE_SIGN } from './figures';
import { clamp, DRIFTS, eased, type Four, type Moment, SEES, smooth, still, type Three, toward, type Two } from './moment';
import { FALL, FOOT, lightsAt, SEVENTY, SIGN_AT, sway, THREAD, WAKE } from './seventy';

/** Which way: across the land, through a gate, into death, down into the dream; or on, once we have sunk under the title. */
export type Way = 'travel' | 'gate' | 'death' | 'dream' | 'title';

export interface Begun {
  readonly way: Way;
  /** Where the sky opens: aside from the picture's middle (shares of its width and height, y up). */
  readonly eye: Two;
  /** Where the lantern's flame is, or a gate's middle (the picture's pixels, from its top left). */
  readonly flame: Two;
  /** The gate that is walked into: the corners of its opening (metres), how large a metre of it is seen (the picture's pixels) and how wide against its own width, and the seconds the walk into it takes. */
  readonly gate?: { readonly corners: Outline; readonly metre: number; readonly wide: number; readonly walk: number };
  /** The light of the realm beyond it (0..1 a channel). */
  readonly light?: Three;
  /** How much a failing mind sees of what looks in (0..1). */
  readonly stress: number;
}

/** Seconds in which what looks in comes to light behind the sky; how large it is there, and behind the sign, and how long it takes to come there. */
const LOOKS = [0.05, 0.6] as const;
const EYE = [0.5, 0.78] as const;
const NEARS = 1.1;
/** What a sound mind sees of it, against a failing one. */
const SOUND = 0.6;
/** Once nothing stands: seconds the flame takes to the figure's root (and from where one fell: it is there before the place's name is). */
const GLIDE = 0.42;
const FROM_DEATH = 0.8;
/** Seconds a light runs, at the least, and as much more for the farthest; how fast it flies to the figure's root where the flame is not there yet (pixels a second); and how far apart its wake is. */
const RUNS = [0.17, 0.22] as const;
const FLIES = 480;
const TAIL = 0.016;
/** Once it stands: how bright it is; and the beat that goes up from the flame through all that stand, for as long as it lasts: how strong, how many figures a second, how far apart, and how long (of a figure). */
const STANDS = 0.84;
const BEAT = { strong: 0.62, pace: 0.55, apart: 2.1, long: 0.11 } as const;
/** A gate's edge takes light where they come to it, and they are gone into that: so quickly (a second). */
const INTO = 6;
/** The least seconds between two of them while the other place is being made. */
const APART = 0.017;
/**
 * They come ever fewer as the wait goes on (these shares of them, and in how many seconds the most of each), so that something always comes; more where
 * the making is ahead of that (`earned`: it begins quickly, and is long at its end); and the last ones only once it is done, one so soon after
 * another (s).
 */
const COMING = [[0.36, 0.7], [0.5, 4]] as const;
const earned = (share: number): number => share ** 3;
const RUSH = 0.0045;
/** Ash falls slower than snow; but once all is made, whatever is still on its way through the water is drawn to its place, so many times as fast (within so many seconds). */
const ASH = 0.62;
const DRAWN = [2.4, 0.25] as const;
/** At its end: seconds the light takes from the figure's root to its crown, when the lights turn back and how long they take, and when the flame is where the lantern hangs (by the stair: we fall into it first). */
const PULSE = 0.09;
const BACK = [0.05, 0.24] as const;
export const THERE = { by: [0.12, 0.36], down: [0.3, 0.56] } as const;
/** Where nothing is to move, the flame goes out in one place and is lit in the other: seconds for either. */
const CROSSES = 0.2;
/** Nothing of it is needed any longer, so many seconds after its end began. */
const ENDS = 1.7;
/** Once nothing else stands, the gate goes on before us from where it was walked into (from when, and until when), as small as this against the most that it has room for, and nears again as the far side is made; as it goes the light in it settles, and the land beyond is seen; how large it is as we go through, and in how many seconds. */
const RECEDES = [0.08, 1.05] as const;
const FAR = 0.62;
const TURNS = 0.6;
const SETTLES = [0.05, 0.8] as const;
const THROUGH = [16, 0.62] as const;
/** Flake lengths a second that we go forward, on the way through a gate or down the stair; and at its end. */
const FORWARD = [0.55, 5] as const;
/** Down the stair: turns a second that we sink, how far it turns with us, how many more turns we fall through at its end and in how long; and from how many steps higher a light comes running (and the last of them, whose steps are the smallest), and how long. */
const SINKS_BY = 0.15;
const WINDS = 0.012;
const PLUNGE = [3.3, 0.62] as const;
const STEPS_DOWN = [2.2, 6.5] as const;
const DOWN_IN = 0.34;
const AMBER: Three = [1, 0.62, 0.24];

const out = (k: number): number => 1 - (1 - k) ** 2.4;
const between = (a: Point, b: Point, k: number): Point => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

export interface Between {
  readonly now: Moment;
  size(w: number, h: number): void;
  calm(on: boolean): void;
  /** Where the place's name and the line under it stand (null: they say nothing). */
  place(name: Four | null, line: Four | null): void;
  /** The world begins to come apart (or we have sunk under the title: `from` its moment). */
  begin(b: Begun, from?: Moment): void;
  /** Where the gate that is walked into is seen by now, how large a metre of it, and how wide. */
  mouth(at: Two, metre: number, wide: number): void;
  /** The last of the world is going: the first light may set out. */
  stir(): void;
  /** Nothing of it stands any more: the wait begins. */
  shut(): void;
  /** So much of the other place is made (0..1). */
  kindle(share: number): void;
  /** It comes: the lantern hangs there, in the picture's pixels. */
  lift(flame: Two): void;
  pass(dt: number): void;
  /** All of the seventy stand; nothing of it is to be seen any more. */
  readonly whole: boolean;
  readonly over: boolean;
}

export function createBetween(): Between {
  const now = still();
  let [w, h] = [640, 360];
  let b: Begun = { way: 'travel', eye: [0, 0.2], flame: [200, 260], stress: 0 };
  let figure: Figure = THE_SIGN;
  let [c, r, s, o] = [0, -1, -1, -1]; // seconds since it began, since the first light may set out, since nothing stands, since the other place comes
  let [share, sent, gap, made] = [0, 0, 0, 0]; // (made: seconds since all of it is)
  let from = 0; // seconds since we came sinking (below 0: we did not)
  const since = new Float64Array(SEVENTY).fill(-1);
  const ran = new Uint8Array(SEVENTY); // whether each came out of the flame, or up from below us, or down as ash
  const takes = new Float64Array(SEVENTY); // seconds it is under way
  const leaves = new Float64Array(SEVENTY); // the part of its way in which it goes from the flame's own place into the figure
  const fell = new Float64Array(SEVENTY); // (for those that did not)
  const held = new Float64Array(SEVENTY * 3); // where each light stood as its end began, and how bright
  let flame: Point = { x: 0, y: 0 };
  let to: Point = { x: 0, y: 0 };
  let mouth: { at: Point; size: number; wide: number } = { at: { x: 0, y: 0 }, size: 1, wide: 1 }; // the gate, where it is walked into
  let near = 1; // ...and how large it is by now
  let entered = 1; // ...and was, as the far side began to come
  let edge = 0; // the share of its edge that has taken light
  let down = 0; // turns of the stair that we have sunk
  let words = false;
  let [name, line]: [Four, Four] = [now.title, now.menu];

  /** The figure's middle where it is drawn as large as this: its foot stands on the line that all of them have it on (the stair has none: we look down it). */
  const middle = (size = 1): Point => ({ x: w / 2, y: b.way === 'dream' ? h * SIGN_AT : h * FOOT - figure.root.y * size });
  const root = (): Point => {
    if (b.way === 'dream') return middle();
    if (b.way === 'gate') return { x: now.door[0] + figure.root.x * near * now.wide, y: now.door[1] + (figure.root.y + 1.5) * near };
    return { x: w / 2 + figure.root.x, y: h * FOOT + 1.5 };
  };
  /** The beat, at a light so far along the figure. */
  const beat = (a: number): number => (now.calm || s < 0 ? 0 : BEAT.strong * Math.exp(-((((s * BEAT.pace) % BEAT.apart - 0.2 - a) / BEAT.long) ** 2)));
  const put = (i: number, n: number, x: number, y: number, bright: number): void => {
    const at = (i * WAKE + n) * 4;
    [now.lights[at], now.lights[at + 1], now.lights[at + 2], now.lights[at + 3]] = [x, y, bright, 1];
  };
  /** Light `i` at `k` of its way through the figure. */
  const along = (i: number, k: number): Point => {
    const m = middle();
    if (b.way === 'dream') {
      const p = onStair(i - (1 - k) * (STEPS_DOWN[0] + ((STEPS_DOWN[1] - STEPS_DOWN[0]) * i) / SEVENTY), now.stair[0], now.stair[1]);
      return { x: m.x + p.x, y: m.y + p.y };
    }
    const p = onWay(figure.ways[i]!, k);
    if (b.way === 'gate') return { x: now.door[0] + p.x * near * now.wide, y: now.door[1] + p.y * near };
    return { x: m.x + p.x + (now.calm ? 0 : sway(figure.along[i]! * k, now.t)), y: m.y + p.y };
  };
  /** The thread between light `i` and the one before it on its stroke, `strong` once both stand. */
  const thread = (i: number, strong: number): void => {
    const prior = figure.before[i]!;
    if (b.way === 'dream' || prior >= 1 || !(strong > 0)) return;
    for (let n = 1; n <= THREAD.points; n++) {
      const p = along(i, 1 - ((1 - prior) * n) / (THREAD.points + 1));
      put(i, n, p.x, p.y, strong * THREAD.bright);
    }
  };
  /** Light `i` sets out: out of the flame, or not. */
  function sets(i: number): void {
    ran[i] = b.way === 'title' || (b.way === 'death' && share < 1) ? 0 : 1; // (what falls into death is ash, until one is called back: then the flame takes)
    since[i] = 0;
    const [foot, far] = [root(), b.way === 'dream' ? 0 : 1];
    const off = far * Math.hypot(foot.x - flame.x, foot.y - flame.y);
    takes[i] = !ran[i] ? FALL / (b.way === 'death' ? ASH : 1) : b.way === 'dream' ? DOWN_IN : RUNS[0] + RUNS[1] * figure.along[i]! + off / FLIES;
    leaves[i] = 0.3 + 0.45 * clamp(off / 140);
  }

  function lights(): void {
    if (o >= 0) return goHome();
    for (let i = 0; i < SEVENTY; i++) fell[i] = ran[i] || since[i]! < 0 ? -1 : since[i]! * (b.way === 'death' ? ASH : 1);
    lightsAt(now.lights, now.t, fell, w, h, null, now.calm, 0, b.way === 'title');
    for (let i = 0; i < SEVENTY; i++) {
      const age = since[i]!;
      if (age < 0) continue;
      const [run, a] = [takes[i]!, b.way === 'dream' ? i / SEVENTY : figure.along[i]!];
      if (!ran[i]) {
        if (age > run) now.lights[i * WAKE * 4 + 2]! += beat(a) * clamp((age - run) * 2);
        continue;
      }
      if (b.way === 'gate' && (now.calm || age >= run)) {
        const p = along(i, 1);
        if (!now.calm) put(i, 0, p.x, p.y, 1.5 * Math.exp(-(age - run) * INTO));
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
      for (let n = 0; n < WAKE; n++) {
        const k = clamp((age - n * TAIL) / run);
        if (n && k <= 0) break;
        const p = b.way === 'dream' ? along(i, out(k)) : between(flame, along(i, out(k)), smooth(0, leaves[i]!, k)); // (out of the flame, wherever it is by then)
        put(i, n, p.x, p.y, (0.7 + 0.7 * k) * (1 - n / WAKE) ** 1.4);
      }
    }
  }

  /** Whole, the figure flares from its root to its crown, and its lights run back the way they came, into the flame. */
  function goHome(): void {
    now.lights.fill(0);
    for (let i = 0; i < SEVENTY; i++) {
      const [x, y, bright] = [held[i * 3]!, held[i * 3 + 1]!, held[i * 3 + 2]!];
      if (!(bright > 0)) continue;
      const a = figure.along[i]!;
      const flare = 1.5 * Math.exp(-(((o - PULSE * a) / 0.04) ** 2));
      if (now.calm) {
        put(i, 0, x, y, bright * (1 - smooth(0, 0.3, o)));
        thread(i, bright * (1 - smooth(0, 0.3, o)));
        continue;
      }
      if (b.way === 'gate') continue; // (they are its edge by now, and we go through it)
      if (b.way === 'dream') { // (we fall down the well: its lights go by)
        const p = along(i, 1);
        put(i, 0, p.x, p.y, (bright + flare) * (1 - smooth(0.24, 0.5, o)));
        continue;
      }
      const [starts, takes] = [BACK[0] + PULSE * a, BACK[1] + 0.05 * a];
      if (o < starts) thread(i, bright * (1 - clamp(o / starts)));
      for (let n = 0; n < WAKE; n++) {
        const k = clamp((o - starts - n * 0.012) / takes);
        if (k >= 1) continue;
        if (n && k <= 0) break;
        const e = k * k * (1.6 - 0.6 * k);
        const back = onWay(figure.ways[i]!, 1 - e);
        const stood = onWay(figure.ways[i]!, 1);
        const p = between({ x: x + (back.x - stood.x), y: y + (back.y - stood.y) }, flame, smooth(0.35, 1, e));
        put(i, n, p.x, p.y, (bright + flare + 0.5 * k) * (1 - n / WAKE) ** 1.4);
      }
    }
  }

  function come(dt: number): void {
    gap += dt;
    if (r < 0 || o >= 0) return;
    const wanted = Math.floor(Math.max(earned(share), COMING.reduce((sum, [most, within]) => sum + most * (1 - Math.exp(-r / within)), 0)) * SEVENTY + 1e-6);
    const apart = share >= 1 ? RUSH : APART;
    while (sent < wanted && gap >= apart) { // no faster than they can be seen to come, and never all in one frame
      sets(sent++);
      gap = Math.min(gap - apart, apart * 3);
    }
  }

  /** How many of them have come where they go, those under way for as much of it as they have done. */
  const come_ = (): number => {
    let n = 0;
    for (let i = 0; i < SEVENTY; i++) if (since[i]! >= 0) n += clamp(since[i]! / takes[i]!);
    return n;
  };

  const self: Between = {
    now,
    size: (width, height) => void ([w, h] = [width, height]),
    calm: (on) => void (now.calm = on),
    place(title, menu) {
      words = !!title;
      [name, line] = [title ?? name, menu ?? line];
      if (now.open < 0.05) [now.title, now.menu] = [name, line];
    },
    begin(how, was) {
      b = how;
      figure = how.gate ? gateFigure(how.gate.corners) : THE_SIGN;
      [c, r, s, o] = [0, -1, -1, -1];
      [share, sent, gap, made, down, edge, words] = [0, 0, 0, 0, 0, 0, false];
      since.fill(-1);
      now.lights.fill(0);
      flame = { x: how.flame[0], y: how.flame[1] };
      mouth = { at: flame, size: (how.gate?.metre ?? GATE_PIXELS) / GATE_PIXELS, wide: how.gate?.wide ?? 1 };
      near = mouth.size;
      const looks = how.way === 'travel';
      Object.assign(now, { t: was?.t ?? now.t, face: looks ? 1 : 0, rise: looks ? 1 : 0, lit: 0, open: 0, sunk: was?.sunk ?? 0, speed: was?.speed ?? 0, dusk: was?.dusk ?? 0, thread: [0, 0] });
      from = was ? 0 : -1; // (we came sinking: it eases from there)
      now.onward = [0, 0, (how.way === 'gate' || how.way === 'dream') && !now.calm ? 1 : 0];
      now.tint = how.light ? [...how.light, 0.6] : [0, 0, 0, 0];
      self.pass(0);
    },
    mouth: (at, metre, wide) => void (mouth = { at: { x: at[0], y: at[1] }, size: Math.max(metre / GATE_PIXELS, 0.05), wide }),
    stir: () => void (r = Math.max(r, 0)),
    shut: () => void ([r, s] = [Math.max(r, 0), Math.max(s, 0)]),
    kindle: (v) => void (share = Math.max(share, clamp(v))),
    lift(at) {
      if (o >= 0) return;
      o = 0;
      to = { x: at[0], y: at[1] };
      for (let i = 0; i < SEVENTY; i++) {
        const n = i * WAKE * 4;
        [held[i * 3], held[i * 3 + 1], held[i * 3 + 2]] = [now.lights[n]!, now.lights[n + 1]!, now.lights[n + 2]!];
      }
    },
    pass(dt) {
      c += dt;
      if (r >= 0) r += dt;
      if (s >= 0) s += dt;
      if (o >= 0) o += dt;
      now.t += now.calm ? 0 : dt;
      come(dt);
      if (share >= 1) made += dt;
      const drawn = 1 + (DRAWN[0] - 1) * smooth(0, DRAWN[1], made);
      for (let i = 0; i < SEVENTY; i++) if (since[i]! >= 0) since[i]! += dt * (ran[i] || since[i]! >= takes[i]! ? 1 : drawn);
      const [lit, waits, ends] = [come_(), Math.max(0, s), Math.max(0, o)];
      const part = lit / SEVENTY;

      // how we go: we drift down, out of the fall under the title; or forward, through a gate
      if (from >= 0) from += dt;
      now.speed = now.calm ? 0 : from >= 0 ? eased(from) : DRIFTS;
      now.sunk += now.speed * dt;
      now.dusk *= from >= 0 ? 1 - smooth(0, SEES, from) : 0;
      if (now.onward[2]) {
        const fast = FORWARD[0] * smooth(0, 0.5, c) + FORWARD[1] * smooth(0, 0.35, ends);
        now.onward = [now.onward[0] + dt * fast, fast, 1];
      }

      // what looks in: behind the sky first, then behind the sign, which it cannot pass
      if (b.way === 'travel') {
        const k = smooth(0, NEARS, waits);
        const seen = smooth(LOOKS[0], LOOKS[1], c) * (SOUND + (1 - SOUND) * b.stress) * (1 - 0.94 * part ** 0.7) * (1 - smooth(0, 0.16, ends));
        now.lit = 3 * smooth(LOOKS[0], LOOKS[1], c);
        now.eye = [b.eye[0] * (1 - k), b.eye[1] + (0.5 - SIGN_AT - b.eye[1]) * k, EYE[0] + (EYE[1] - EYE[0]) * k, seen];
        [now.face, now.rise] = seen > 0.002 ? [1, 1] : [0, 0];
      }

      // the gate: it stands where it was walked into until nothing else does, and goes on before us into the water; we come nearer as the far side is made, and through
      if (b.way === 'gate') {
        const [most, k] = [mostOf(figure, h), now.calm ? 1 : smooth(RECEDES[0], RECEDES[1], waits)];
        if (now.calm) near = most; // (nothing moves: it is there as large as it will be)
        else if (o < 0) {
          const wide = mouth.size ** (1 - k) * (most * FAR) ** k * (1 / FAR) ** (k * out(part));
          near += (wide - near) * (dt && k > 0 ? 1 - Math.exp(-dt * 12) : 1);
          entered = near;
        } else near = entered * (THROUGH[0] / entered) ** (clamp(ends / THROUGH[1]) ** 2.1);
        const at = between(between(mouth.at, middle(near), k), { x: w / 2, y: h * SIGN_AT }, now.calm ? 0 : smooth(0, 0.5, ends) * k);
        now.door = [at.x, at.y, near, smooth(0.05, 0.3, c) * (now.calm ? 1 - smooth(0, 0.5, ends) : 1)];
        now.wide = now.calm ? 1 : Math.max(0.06, mouth.wide + (1 - mouth.wide) * smooth(0, TURNS, waits)); // (walked into from aside, it turns to face us)
        now.flare = now.calm ? 0 : clamp(c / (b.gate?.walk ?? 1)) * (1 - smooth(SETTLES[0], SETTLES[1], waits));
        const stand = since.reduce((n, age, i) => n + (age >= 0 && age >= takes[i]! ? 1 : 0), 0) / SEVENTY;
        edge += (stand - edge) * (1 - Math.exp(-dt * 12));
        now.rim = now.calm ? [edge, 0, 0, 1] : o >= 0 ? [edge, o / PULSE, 1.5, 0.45] : [edge, ((waits * BEAT.pace) % BEAT.apart) - 0.2, BEAT.strong * edge, BEAT.long]; // (whole, it flares from its threshold to its crown)
      } else [now.door, now.wide, now.flare, now.rim] = [[0, 0, 1, 0], 1, 0, [0, 0, 0, 1]];

      // the seventy steps, and we sink down their well
      if (b.way === 'dream') {
        if (!now.calm) down += dt * SINKS_BY * smooth(0, 0.8, c);
        const plunge = now.calm ? 0 : PLUNGE[0] * clamp(ends / PLUNGE[1]) ** 2.2;
        const strong = smooth(0.35, 1.1, c) * (1 - smooth(0.3, 0.62, ends));
        now.stair = [down + plunge, now.calm ? 0.1 : 0.1 + now.t * WINDS, lit, strong];
      } else now.stair = [0, 0, 0, 0];

      // the flame
      const flicker = now.calm ? 1 : 1 + 0.06 * Math.sin(now.t * 11.3) + 0.05 * Math.sin(now.t * 17.9 + 1) + 0.05 * Math.sin(now.t * 5.3 + 2);
      const [rests, start] = [root(), { x: b.flame[0], y: b.flame[1] }];
      const k = smooth(0, b.way === 'death' ? FROM_DEATH : GLIDE, waits);
      const [bow, there] = [Math.sin(Math.PI * k) * 9, b.way === 'dream' ? THERE.down : THERE.by];
      if (o >= 0) flame = between(rests, to, now.calm ? (o < CROSSES ? 0 : 1) : smooth(there[0], there[1], o));
      else if (b.way === 'title' || b.way === 'gate' || (now.calm && s >= 0)) flame = rests;
      else flame = { x: start.x + (rests.x - start.x) * k + bow, y: start.y + (rests.y - start.y) * k };
      const burns = {
        travel: smooth(0.2, 0.5, c),
        gate: smooth(0.16, 0.36, ends),
        death: smooth(0.2, 0.6, c) * (0.42 + 0.58 * smooth(0.02, 0.24, ends)),
        dream: smooth(0.2, 0.5, c),
        title: smooth(0.06, 0.3, ends),
      }[b.way];
      const swells = o < 0 || now.calm ? 0 : 0.75 * Math.exp(-(((o - (b.way === 'dream' ? 0.5 : 0.27)) / 0.09) ** 2));
      const well = b.way !== 'dream' ? 1 : (1 - 0.3 * smooth(0, GLIDE, waits)) * STAIR.shrinks ** (0.4 * Math.min(1.6, down)) * (1 + 5 * smooth(0, 0.3, ends) * (1 - smooth(0.3, 0.52, ends))); // (far down it, nearer as we sink, and at the end we fall into it)
      const crosses = !now.calm ? 1 : o >= 0 ? Math.abs(1 - smooth(0, 2 * CROSSES, o) * 2) : s >= 0 ? smooth(0, CROSSES, s) : r >= 0 ? 1 - smooth(0, CROSSES, r) : 1;
      now.flame = [flame.x, flame.y, burns * crosses * flicker * (1 + swells) * (1 - smooth(0.8, 1.2, ends)), well * (1 + 0.5 * swells)];
      now.glow = AMBER;

      // the words: the water is quiet behind them, and a thread of light lives under the name
      const follow = 1 - Math.exp(-dt * 6);
      [now.title, now.menu] = [toward(now.title, name, follow), toward(now.menu, line, follow)];
      now.open = words ? smooth(0, 0.5, waits) * (1 - smooth(0, 0.25, ends)) : 0;
      now.thread = words ? [now.calm ? 1 : out(clamp((waits - 0.1) / 0.8)), smooth(0.05, 0.45, waits) * (1 - smooth(0, 0.18, ends))] : [0, 0];
      now.lean = [flame.x / w, 1 - flame.y / h, s >= 0 && s < 4 ? s : 99]; // (a ring goes out through the water as the last of the world goes)
      lights();
    },
    get whole() {
      return since[SEVENTY - 1]! >= 0 && since.every((age, i) => age >= takes[i]!);
    },
    get over() {
      return o >= ENDS;
    },
  };
  return self;
}

/**
 * The water between two places (2026-12-28; docs/VEIL.md): what is seen behind the world as it comes apart, while the other place is made, and until
 * that has come together. It has a clock of its own, as the title has (moment.ts), and is told five things: that a journey begins and which way,
 * that the last of the world is going, that nothing of it stands any more, how much of the other one is made, and where the lantern hangs there. What
 * looked in as the sky opened draws back before the sign the seventy lights make; they leave the lantern's flame one by one, run up its strokes, and
 * when all is made they run back into it, and it goes to its place in the picture that comes. A gate that is walked into stands where it stood while
 * this side of it blows away, the land beyond in its window all the while (2026-12-29, asked: "the portals should still have the cool lookthrough effect"):
 * whoever walked in walks on ahead into it with their lantern (walker.ts; where there is no picture of them, the light alone goes); we draw back from the gate until all of it is seen, drift before it, and as soon as that land is
 * made go through, and come to rest where it is seen from, behind them. The way down into the dream is a stair. Whoever falls over an edge falls on
 * into the water (2026-12-30): fast at first, their lantern going down before us, with nothing else there for a while (`lull`); then it comes up to
 * where the sign takes root. A journey may become another on its way, or nothing may come of it (2026-12-30): whoever dies on the walk into a gate goes through none, so what
 * was seen of it goes out in the water, and the other way begins out of that dark; and where a fight holds them, all that has happened since the world was gone goes back to where it was as
 * that began, in time for the world to stand over it again. Pure: no canvas (tests/deepBetween.test.ts).
 */

import { PORTAL } from '../../data/portalTuning';
import { type Figure, GATE_MIDDLE, GATE_PIXELS, gateFigure, mostOf, onStair, onWay, type Outline, type Point, STAIR, THE_SIGN } from './figures';
import { type Eye, eyeBetween, eyeSeeing, mixed, type Pane, pointSeen, raysOf, seenFrom, throughTo, turned } from './gate';
import { clamp, DRIFTS, eased, type Four, type Moment, SEES, smooth, still, type Three, toward, type Two } from './moment';
import { BEAT as HEARTBEAT } from './score';
import { FALL, FOOT, lightsAt, SEVENTY, SIGN_AT, sway, THREAD, WAKE } from './seventy';
import { type Boot, createWalker, LANDS, type Sheet, type Shot, sideSeen, type Walks } from './walker';

/** Which way: across the land, through a gate, into death (or over an edge into it), down into the dream; or on, once we have sunk under the title. */
export type Way = 'travel' | 'gate' | 'death' | 'fall' | 'dream' | 'title';

export interface Begun {
  readonly way: Way;
  /** Where the sky opens: aside from the picture's middle (shares of its width and height, y up). */
  readonly eye: Two;
  /** Where the lantern's flame is, or a gate's middle (the picture's pixels, from its top left). */
  readonly flame: Two;
  /** The gate that is walked into: the corners of its opening (metres), the eye that it is seen by, and how its window is. */
  readonly gate?: { readonly corners: Outline; readonly eye: Eye; readonly pane: Pane };
  /** The light of the realm beyond it (0..1 a channel). */
  readonly light?: Three;
  /** How much a failing mind sees of what looks in (0..1). */
  readonly stress: number;
  /** Seconds in which there is only the water and the flame, once nothing of the world stands: neither light nor name comes in them (none said: there are none). */
  readonly lull?: number;
  /** We are as deep down as the last journey left us (a new game's opening lay over the water meanwhile), and not under the surface again. */
  readonly down?: boolean;
}

/** Seconds in which what looks in comes to light behind the sky; how large it is there, and behind the sign, and how long it takes to come there. */
const LOOKS = [0.05, 0.6] as const;
const OPENS = 0.32; // (its heart beats then, and the light runs out over it)
const EYE = [0.5, 0.78] as const;
const NEARS = 1.1;
/** What a sound mind sees of it, against a failing one. */
const SOUND = 0.6;
/** Once nothing stands: seconds the flame takes to the figure's root (and from where one fell: it is there before the place's name is). */
const GLIDE = 0.42;
const FROM_DEATH = 0.8;
/** One that falls with us: how far down the picture it goes ahead (a share of its height), in how many seconds, how small it is there, and how it sways; and seconds before the lull's end that it turns back for the figure's root, and after it that it is there. */
const FALLS = { to: 0.71, within: 1.1, small: 0.62, sways: [15, 0.8] } as const;
const TURNS_UP = [0.5, 0.12] as const;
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
/** Once nothing else stands we draw back from the gate until all of it is seen (from when, and until when), as small as this against the most that there is room for, and near it again as the far side is made. */
const RECEDES = [0.04, 1.05] as const;
const FAR = 0.78;
/** Walked into from aside, it turns to face us, in so many seconds; and we drift before it from side to side and a little up and down (radians, and how fast), so that what is near in that land passes before what is far. */
const TURNS = 0.8;
const DRIFT = { aside: 0.15, up: 0.022, pace: 0.62, from: [0.15, 1.6] } as const;
/** The blaze of its rim settles, and it is an ember that waits for the seventy lights (this much of its light). */
const SETTLES = [0.05, 0.8] as const;
const EMBER = 0.3;
/** Then we go through it, in so many seconds: soon at full speed, and long in coming to rest where the other place is seen from. The skin of its window is gone from before us between so many metres from it. */
const THROUGH = LANDS;
const goes = (u: number): number => ((k) => k * k * (6 - 8 * k + 3 * k * k))(clamp(u));
const SKIN = [0.12, 1.5] as const;
/** Where that is, until it is told: on the far side of the gate, as high as the eye is behind one who has come out of it. */
const RESTS: Eye = { at: [0, 2.3, 2.8], turn: Math.PI, tilt: -0.12, roll: 0, focal: 0.77 };
const MIDDLE: Three = [0, GATE_MIDDLE, 0];
/** Where nobody is seen to walk there (nothing is to move, or no picture of them came), the lantern has gone through before us: it is seen beyond the window once it is some way off (from when, and until when), and goes on into that land, in so many seconds, from so near its gate to where it will hang (metres aside, up, and out), rising and falling a little with each step. How far off it is as large as it burns before the investigator, and the least that is seen of it. */
const AHEAD = { seen: [0.45, 1.3], walks: 3.4, from: 1.2, to: [0.3, 1.05, 7.2] as Three, step: [0.035, 11], own: 4.5, least: 0.42 } as const;
/** Flake lengths a second that we go forward, on the way through a gate or down the stair; and at its end. */
const FORWARD = [0.55, 5] as const;
/** Down the stair: turns a second that we sink, how far it turns with us, how many more turns we fall through at its end and in how long; and from how many steps higher a light comes running (and the last of them, whose steps are the smallest), and how long. */
const SINKS_BY = 0.15;
const WINDS = 0.012;
const PLUNGE = [3.3, 0.62] as const;
const STEPS_DOWN = [2.2, 6.5] as const;
const DOWN_IN = 0.34;
const AMBER: Three = [1, 0.62, 0.24];

/** Another journey: seconds in which what was seen of the one before goes out. */
const GOES_OUT = 0.35;
/** The world comes back: seconds in which the lights that had set out go out. */
const WANES = 0.18;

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
  /** It becomes another journey on the way, however much of the world stands yet: what is seen of this one goes out, and that one begins out of the dark. */
  turns(b: Begun): void;
  /** Nothing came of it: the world stands again so many seconds from now, and is told of again from now on (`mouth`). */
  back(seconds: number): void;
  /** Where the lantern's flame is seen in the world by now, for as long as anything of that stands: whoever falls has it with them. */
  burns(flame: Two): void;
  /** The eye that the gate is seen by in the world by now, how its window is, and whoever walks into it; and once the other place comes, where that is seen from, in the room of the gate one comes out of. */
  mouth(eye: Eye, pane?: Pane | null, walks?: Walks | null): void;
  /** How the pictures of whoever walks in are laid out; and one of them has come (walker.ts). */
  sheet(s: Sheet): void;
  shot(s: Shot): void;
  /** The world has them again, and shows them. */
  given(): void;
  /** The last of the world is going: the first light may set out. */
  stir(): void;
  /** Nothing of it stands any more: the wait begins. */
  shut(): void;
  /** So much of the other place is made (0..1). */
  kindle(share: number): void;
  /** It comes: the lantern hangs there, in the picture's pixels. */
  lift(flame: Two): void;
  pass(dt: number): void;
  /** The boot that whoever walks on in the gate's window set down in the last of these, if any, and how far from the eye (m). */
  readonly tread: { readonly foot: Boot; readonly far: number } | null;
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
  let dawn = -1; // seconds since it began out of the dark (below 0: it did not)
  /** The journey that this becomes: whether its first light may set out, the seconds since nothing stands (below 0: something does), and since it was said. */
  let other: { readonly b: Begun; readonly stirs: boolean; readonly gone: number; readonly at: number } | null = null;
  let returns = false; // the world is on its way back
  let unwinds = 0; // ...so many times as fast as they went by, the seconds since it was gone go back (0: they do not)
  let wanes = 0; // ...and seconds since the lights that had set out began to go out (0: they do not)
  const since = new Float64Array(SEVENTY).fill(-1);
  const ran = new Uint8Array(SEVENTY); // whether each came out of the flame, or up from below us, or down as ash
  const takes = new Float64Array(SEVENTY); // seconds it is under way
  const leaves = new Float64Array(SEVENTY); // the part of its way in which it goes from the flame's own place into the figure
  const fell = new Float64Array(SEVENTY); // (for those that did not)
  const held = new Float64Array(SEVENTY * 3); // where each light stood as its end began, and how bright
  let flame: Point = { x: 0, y: 0 };
  let to: Point = { x: 0, y: 0 };
  let stands: Eye = { at: [0, GATE_MIDDLE, 9], turn: 0, tilt: 0, roll: 0, focal: 280 }; // the eye the gate is seen by in the world, before the jump
  let beyond: Eye | null = null; // ...and after it: in the same room, on its far side
  let eye = stands; // ...and in the water
  let stood = stands; // ...as the other place began to come
  let near = 1; // how large the gate is by now
  let front: 1 | -1 = 1; // the side of it we came from
  let pane: Pane = { time: 0, turn: 0, wake: 1, flare: 0, touch: 0, seen: 0, body: [0, 1, 0] };
  let edge = 0; // the share of its edge that has taken light
  let rested: Point = { x: 0, y: 0 }; // where the flame was, as the other place began to come
  let lamp: Three = [0, 1, 0]; // the lantern gone through before us, in the gate's room; and where it was as that began
  let waited: Three = lamp;
  const walker = createWalker(); // whoever walked in, on their way there
  let tread: Between['tread'] = null; // the boot they set down just now
  let borne = false; // they were seen to walk there: the lantern is in their hand, and is not seen to go alone
  let sides = 1; // how many sides they are pictured from
  let first: Three = [0, 0, -1]; // the way from them to the eye that they were last seen by in the world
  let down = 0; // turns of the stair that we have sunk
  let words = false;
  let [name, line]: [Four, Four] = [now.title, now.menu];
  const lull = (): number => b.lull ?? 0;

  /** A place on the gate (its own pixels, about its middle), where it is seen. */
  const onGate = (p: Point): Point => seenFrom(eye, [p.x / GATE_PIXELS, GATE_MIDDLE - p.y / GATE_PIXELS, 0], w, h);
  /** The figure's middle where it is drawn as large as this: its foot stands on the line that all of them have it on (the stair has none: we look down it). */
  const middle = (size = 1): Point => ({ x: w / 2, y: b.way === 'dream' ? h * SIGN_AT : h * FOOT - figure.root.y * size });
  const root = (): Point => {
    if (b.way === 'dream') return middle();
    if (b.way === 'gate') return onGate({ x: figure.root.x, y: figure.root.y + 1.5 });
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
    if (b.way === 'gate') return onGate(p);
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

  /** None of them has set out. */
  function gathered(): void {
    since.fill(-1);
    [sent, gap, wanes] = [0, 0, 0];
  }

  /** The world goes (after all). */
  function goesOn(): void {
    if (wanes > 0) gathered();
    [returns, unwinds] = [false, 0];
  }

  /** The journey that this has become begins, out of the dark by now, as far on as it would be. */
  function becomes(): void {
    const { b: to, stirs, gone } = other!;
    const kept = share;
    self.begin(to, now);
    [from, share] = [-1, kept]; // (we sink no faster than we did)
    if (gone >= 0) {
      self.shut();
      s = gone;
    } else if (stirs) self.stir();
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

  /** The gate: it stands where it was walked into until nothing else does; then we draw back, drift before it, come nearer as the far side is made, and go through. */
  function gate(dt: number, waits: number, ends: number, part: number): void {
    const [most, focal] = [mostOf(figure, h), stands.focal * h];
    const rests = beyond ?? throughTo(RESTS, front);
    if (o < 0 || now.calm) {
      const was = seenFrom(stands, MIDDLE, w, h);
      const lost = was.deep < 0.3; // (it was behind the eye: it is simply there)
      const k = now.calm || lost ? 1 : smooth(RECEDES[0], RECEDES[1], waits);
      if (now.calm) near = most; // (nothing moves: it is there as large as it will be)
      else {
        const wide = (lost ? most : focal / (was.deep * GATE_PIXELS)) ** (1 - k) * (most * FAR) ** k * (1 / FAR) ** (k * out(part));
        near += (wide - near) * (dt && k > 0 ? 1 - Math.exp(-dt * 12) : 1);
      }
      const straight = front > 0 ? 0 : Math.PI;
      const [aside, left, drifts] = [turned(straight, stands.turn), now.calm ? 0 : 1 - smooth(0, TURNS, waits), now.calm ? 0 : smooth(DRIFT.from[0], DRIFT.from[1], waits)];
      eye = eyeSeeing(MIDDLE, { ...between(was, middle(near), k), deep: focal / (near * GATE_PIXELS) }, {
        turn: straight + aside * left - (Math.sign(aside) || 1) * DRIFT.aside * drifts * Math.sin(waits * DRIFT.pace),
        tilt: stands.tilt * left - DRIFT.up * drifts * Math.sin(waits * DRIFT.pace * 1.7),
        roll: stands.roll * left,
        focal: stands.focal,
      }, w, h);
    } else eye = eyeBetween(stood, rests, goes(ends / THROUGH));

    // whoever walked in, on their way out into the land beyond
    if (dt) walker.pass(dt, share >= 1);
    const walk = now.calm ? null : walker.now;
    const off: Three = walk ? [-front * eye.at[0] - walk.middle[0], eye.at[1] - walk.middle[1], -front * eye.at[2] - walk.middle[2]] : first; // (from them to the eye, in that room)
    if (s < 0) first = off;
    borne ||= !!walk;
    tread = dt && walk && walker.fell ? { foot: walker.fell, far: Math.hypot(...off) } : null;

    // the lantern, on its way there alone; and at last where the investigator will be seen to stand with it
    const far = clamp(Math.max(0, s) / AHEAD.walks);
    const [walked, step] = [1 - (1 - far) ** 2, now.calm ? 0 : AHEAD.step[0] * (1 - far) * Math.sin(waits * AHEAD.step[1])];
    if (o < 0) lamp = [-front * AHEAD.to[0], AHEAD.to[1] + step, -front * (now.calm ? AHEAD.to[2] : AHEAD.from + (AHEAD.to[2] - AHEAD.from) * walked)];
    else if (!now.calm) lamp = mixed(waited, pointSeen(rests, { x: to.x, y: to.y, deep: AHEAD.own }, w, h), goes(ends / THROUGH));

    // its window goes on as it was; the blaze of the step into it settles; and as we go through we send a swell through the skin
    if (s >= 0) {
      const { turn: rate, touch } = PORTAL;
      const flare = o >= 0 && !now.calm ? 0.9 * smooth(0, 0.15, ends) : waits < SETTLES[1] ? pane.flare * Math.exp(-dt * 4.5 * smooth(0, SETTLES[0], waits)) : 0;
      const time = now.calm ? 0 : dt;
      pane = {
        time: pane.time + time,
        turn: pane.turn + time * (rate.asleep + rate.awake + rate.flare * flare),
        wake: Math.min(1, pane.wake + dt),
        flare,
        touch: now.calm ? 0 : o >= 0 ? ends * touch : pane.touch && pane.touch + dt * touch,
        seen: Math.min(1, pane.seen + dt * 3),
        body: o >= 0 ? [eye.at[0], eye.at[1], 0] : [pane.body[0], pane.body[1], pane.body[2] * Math.exp(-dt * 6)],
      };
    }
    const stand = since.reduce((n, age, i) => n + (age >= 0 && age >= takes[i]! ? 1 : 0), 0) / SEVENTY;
    edge += (stand - edge) * (1 - Math.exp(-dt * 12));
    const before = front * eye.at[2];
    now.door = {
      walk, side: walk ? sideSeen(sides, first, walk.rests, off) : 0,
      at: eye.at, rays: raysOf(eye, w, h), front, pane,
      shown: smooth(0.05, 0.3, c) * (now.calm ? 1 - smooth(0, 0.5, ends) : 1) * (other ? 1 - smooth(0, GOES_OUT, other.at) : 1),
      lights: 1 - 0.85 * smooth(0, 0.2, ends),
      skin: o < 0 || now.calm ? 1 : smooth(SKIN[0], SKIN[1], before),
      past: Math.max(0, -before),
      ember: 1 - (1 - EMBER) * smooth(0.05, 0.7, waits) * (1 - smooth(0, 0.12, ends)),
      rim: now.calm ? [edge, 0, 0, 1] : o >= 0 ? [edge, o / PULSE, 1.5, 0.45] : [edge, ((waits * BEAT.pace) % BEAT.apart) - 0.2, BEAT.strong * edge, BEAT.long], // (whole, it flares from its threshold to its crown)
    };
  }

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
      beyond = null;
      borne = false;
      [other, returns, unwinds, wanes] = [null, false, 0, 0];
      walker.clear();
      if (how.gate) {
        eye = stands = how.gate.eye;
        pane = how.gate.pane;
        front = stands.at[2] < 0 ? -1 : 1;
      }
      const looks = how.way === 'travel';
      Object.assign(now, { t: was?.t ?? now.t, beats: now.calm ? 0.02 : -OPENS / HEARTBEAT, looks, gaze: [0, 0], trails: [0, 0], stirs: 0, stroke: 99, shade: 0, rise: looks ? 1 : 0, lit: 0, open: 0, sunk: was?.sunk ?? (how.down ? now.sunk : 0), speed: was?.speed ?? 0, dusk: was?.dusk ?? 0, thread: [0, 0] });
      from = dawn = was ? 0 : -1; // (we came sinking: it eases from there)
      now.onward = [0, 0, (how.way === 'gate' || how.way === 'dream') && !now.calm ? 1 : 0];
      now.tint = how.light ? [...how.light, 0.6] : [0, 0, 0, 0];
      self.pass(0);
    },
    turns(to) {
      if (o >= 0) return self.begin(to, now); // (it was at its end)
      other = { b: to, stirs: r >= 0, gone: s >= 0 ? 0 : -1, at: 0 };
      share = 0; // (nothing of that place is made)
    },
    back(seconds) {
      if (o >= 0 || other) return;
      [r, returns, wanes] = [-1, true, 1e-6];
      unwinds = s > 0 && seconds > 0 ? s / seconds : 0;
      if (!unwinds) s = -1;
      walker.back();
    },
    burns(at) {
      if (other) other = { ...other, b: { ...other.b, flame: at } };
      else if (s < 0) b = { ...b, flame: at };
    },
    mouth(told, seen, walks) {
      if (b.way !== 'gate') return; // (it began as one, and is another by now)
      if (o >= 0) beyond = throughTo(told, front);
      else if (s < 0 || returns) {
        [stands, pane] = [told, seen ?? pane];
        if (walks) walker.told(walks);
        else if (returns) walker.clear(); // (they are out before it again)
      }
    },
    sheet: ({ views }) => void (sides = views),
    shot: (one) => walker.shot(one),
    given: () => walker.clear(),
    stir() {
      goesOn();
      if (other) other = { ...other, stirs: true };
      r = lull() ? r : Math.max(r, 0);
    },
    shut() {
      goesOn();
      if (other) other = { ...other, gone: Math.max(other.gone, 0) };
      [r, s] = [lull() ? r : Math.max(r, 0), Math.max(s, 0)];
      walker.free();
    },
    kindle: (v) => void (share = Math.max(share, clamp(v))),
    lift(at) {
      if (other) becomes();
      if (o >= 0) return;
      o = 0;
      to = { x: at[0], y: at[1] };
      [stood, rested, waited] = [eye, b.way === 'fall' ? { ...flame } : root(), lamp]; // (it may be on its way down yet)
      walker.lands();
      for (let i = 0; i < SEVENTY; i++) {
        const n = i * WAKE * 4;
        [held[i * 3], held[i * 3 + 1], held[i * 3 + 2]] = [now.lights[n]!, now.lights[n + 1]!, now.lights[n + 2]!];
      }
    },
    get tread() {
      return tread;
    },
    pass(dt) {
      if (other) {
        other = { ...other, at: other.at + dt, gone: other.gone >= 0 ? other.gone + dt : -1 };
        if (other.at >= GOES_OUT) becomes();
      }
      tread = null;
      c += dt;
      if (r >= 0) r += dt;
      if (s >= 0) s += unwinds ? -dt * unwinds : dt;
      if (unwinds && s <= 0) [s, unwinds] = [-1, 0];
      if (wanes > 0 && (wanes += dt) >= WANES) gathered();
      if (r < 0 && lull() && s >= lull()) r = 0; // (it is over, and the first light may set out)
      if (o >= 0) o += dt;
      now.t += now.calm ? 0 : dt;
      now.beats += now.calm ? 0 : dt / HEARTBEAT;
      come(dt);
      if (share >= 1) made += dt;
      const drawn = 1 + (DRAWN[0] - 1) * smooth(0, DRAWN[1], made);
      for (let i = 0; i < SEVENTY; i++) if (since[i]! >= 0) since[i]! += dt * (ran[i] || since[i]! >= takes[i]! ? 1 : drawn);
      const [lit, waits, ends] = [come_(), Math.max(0, s - lull()), Math.max(0, o)];
      const part = lit / SEVENTY;

      // how we go: we drift down, out of the fall under the title, or over an edge; or forward, through a gate
      if (from >= 0) from += dt;
      now.speed = now.calm ? 0 : from >= 0 ? eased(from) : b.way === 'fall' ? eased(Math.max(0, s)) : DRIFTS;
      now.sunk += now.speed * dt;
      if (dawn >= 0) dawn += dt;
      now.dusk = other ? Math.max(now.dusk, smooth(0, GOES_OUT, other.at)) : dawn >= 0 ? now.dusk * (1 - smooth(0, SEES, dawn)) : 0;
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
        now.rise = seen > 0.002 ? 1 : 0;
      }

      if (b.way === 'gate') gate(dt, waits, ends, part);
      else now.door = null;

      // the seventy steps, and we sink down their well
      if (b.way === 'dream') {
        if (!now.calm) down += dt * SINKS_BY * smooth(0, 0.8, c);
        const plunge = now.calm ? 0 : PLUNGE[0] * clamp(ends / PLUNGE[1]) ** 2.2;
        const strong = smooth(0.35, 1.1, c) * (1 - smooth(0.3, 0.62, ends));
        now.stair = [down + plunge, now.calm ? 0.1 : 0.1 + now.t * WINDS, lit, strong];
      } else now.stair = [0, 0, 0, 0];

      // the flame
      const flicker = now.calm ? 1 : 1 + 0.06 * Math.sin(now.t * 11.3) + 0.05 * Math.sin(now.t * 17.9 + 1) + 0.05 * Math.sin(now.t * 5.3 + 2);
      const [rests, start] = [o >= 0 ? rested : root(), { x: b.flame[0], y: b.flame[1] }];
      const k = smooth(0, b.way === 'death' ? FROM_DEATH : GLIDE, waits);
      const [bow, there] = [Math.sin(Math.PI * k) * 9, b.way === 'dream' ? THERE.down : THERE.by];
      const [falls, turns] = b.way !== 'fall' ? [0, 1] : [smooth(0, FALLS.within, s), smooth(lull() - TURNS_UP[0], lull() + TURNS_UP[1], s)];
      if (o >= 0) flame = between(rests, to, now.calm ? (o < CROSSES ? 0 : 1) : smooth(there[0], there[1], o));
      else if (b.way === 'fall' && !now.calm) {
        const [wide, pace] = FALLS.sways;
        const ahead = { x: w / 2 + wide * Math.sin(Math.max(0, s) * pace * 2), y: h * FALLS.to + wide * 0.3 * Math.sin(Math.max(0, s) * pace * 3.1) };
        flame = between(between(start, ahead, falls), rests, turns);
      }
      else if (b.way === 'title' || b.way === 'gate' || (now.calm && s >= 0)) flame = rests;
      else flame = { x: start.x + (rests.x - start.x) * k + bow, y: start.y + (rests.y - start.y) * k };
      const burns = {
        travel: smooth(0.2, 0.5, c),
        gate: smooth(AHEAD.seen[0], AHEAD.seen[1], waits),
        death: smooth(0.2, 0.6, c) * (0.42 + 0.58 * smooth(0.02, 0.24, ends)),
        fall: smooth(0.1, 0.4, c) * (1 - 0.35 * falls * (1 - turns)),
        dream: smooth(0.2, 0.5, c),
        title: smooth(0.06, 0.3, ends),
      }[b.way];
      const swells = o < 0 || now.calm ? 0 : 0.75 * Math.exp(-(((o - (b.way === 'dream' || b.way === 'gate' ? 0.5 : 0.27)) / 0.09) ** 2));
      const well = b.way !== 'dream' ? 1 - (1 - FALLS.small) * falls * (1 - turns) : (1 - 0.3 * smooth(0, GLIDE, waits)) * STAIR.shrinks ** (0.4 * Math.min(1.6, down)) * (1 + 5 * smooth(0, 0.3, ends) * (1 - smooth(0.3, 0.52, ends))); // (far down it, nearer as we sink, and at the end we fall into it)
      const crosses = !now.calm ? 1 : o >= 0 ? Math.abs(1 - smooth(0, 2 * CROSSES, o) * 2) : s >= 0 ? smooth(0, CROSSES, s) : r >= 0 ? 1 - smooth(0, CROSSES, r) : 1;
      now.flame = [flame.x, flame.y, burns * crosses * flicker * (1 + swells) * (1 - smooth(0.8, 1.2, ends)), well * (1 + 0.5 * swells)];
      if (b.way === 'gate' && !(now.calm && o >= CROSSES)) { // (beyond the window, and small there: the lights come from the threshold all the same)
        const { x, y, deep } = seenFrom(eye, lamp, w, h);
        const size = deep > 0.3 ? AHEAD.own / deep : 0;
        now.flame = [x, y, size && !borne ?now.flame[2] * clamp(0.35 + size) : 0, Math.max(AHEAD.least, size) * (1 + 0.5 * swells)]; // (who is seen there has it in their hand: pane.ts)
      }
      now.glow = AMBER;

      // the words: the water is quiet behind them, and a thread of light lives under the name
      const follow = 1 - Math.exp(-dt * 6);
      [now.title, now.menu] = [toward(now.title, name, follow), toward(now.menu, line, follow)];
      now.open = words ? smooth(0, 0.5, waits) * (1 - smooth(0, 0.25, ends)) : 0;
      now.thread = words ? [now.calm ? 1 : out(clamp((waits - 0.1) / 0.8)), smooth(0.05, 0.45, waits) * (1 - smooth(0, 0.18, ends))] : [0, 0];
      const rings = lull() && s >= lull() ? s - lull() : s;
      now.lean = [flame.x / w, 1 - flame.y / h, rings >= 0 && rings < 4 ? rings : 99]; // (a ring goes out through the water as the last of the world goes, and as the sign takes root after a fall)
      lights();
      if (wanes > 0) for (let at = 2; at < now.lights.length; at += 4) now.lights[at]! *= 1 - clamp(wanes / WANES);
      if (other) tread = null; // (whoever walked on there goes out with it, and is not heard to)
    },
    get whole() {
      return !other && since[SEVENTY - 1]! >= 0 && since.every((age, i) => age >= takes[i]!);
    },
    get over() {
      return !other && o >= ENDS;
    },
  };
  return self;
}

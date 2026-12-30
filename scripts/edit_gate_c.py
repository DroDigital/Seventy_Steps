import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:200])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
R='/home/user/Seventy_Steps/'
D=R+'src/render/deep/'
# ---- gate.ts: the window's own state
sub(D+'gate.ts', [
("""/**
 * An eye before a gate (2026-12-29; docs/VEIL.md): where it is in the gate's own room, which way it looks, and what it sees there where in the picture. The water between
 * two places draws the gate by it, so that its window there is the one that was walked into, with the land beyond it as deep as that was; and so that we can go through it and
 * come out where the other place is seen from. The room: metres from the middle of the threshold, x across it, y up, z out of its face. Pure numbers.
 */

import type { Three } from './moment';
""","""/**
 * A gate as it is seen (2026-12-29; docs/VEIL.md): how its window is by now, and the eye before it: where that is in the gate's own room, which way it looks, and what it sees
 * there where in the picture. The water between two places draws the gate by them, so that its window there is the one that was walked into, with the land beyond it as deep
 * as that was, and so that we can go through it and come out where the other place is seen from. The room: metres from the middle of the threshold, x across it, y up, z out of
 * its face. Pure numbers.
 */

import type { Four, Three } from './moment';

/** Its window at a moment (the uniforms of render/shaders/gateWindow.ts that have these names). */
export interface Pane {
  readonly time: number;
  readonly turn: number;
  readonly wake: number;
  readonly flare: number;
  readonly touch: number;
  readonly body: Three;
}
/** The light of the realm beyond it, and of its own edge (0..1 a channel). */
export interface PaneLight {
  readonly sky: Three;
  readonly lamp: Three;
  readonly mist: Three;
  readonly edge: Three;
}

/** What is drawn of it in the water. */
export interface Door {
  /** The eye: where it is in the gate's room, and what turns a place in the picture into the way it looks there (`raysOf`); and the side it came from (1: before the gate's face; -1: behind it). */
  readonly at: Three;
  readonly rays: readonly number[];
  readonly front: 1 | -1;
  /** How strong it is seen (0..1); how much of the window's skin is before us still, and how many metres past it we are. */
  readonly shown: number;
  readonly skin: number;
  readonly past: number;
  readonly pane: Pane;
  /** How much light its rim has where none of the seventy has come to it (1: as much as in the world). */
  readonly ember: number;
  /** How much of its edge has taken light, from the middle of its threshold up both sides (0..1); and a beat that runs up it: where it is, how strong, how long. */
  readonly rim: Four;
}
"""),
])
# ---- moment.ts
sub(D+'moment.ts', [
("""import { FALL, LIGHT_POINTS, lightsAt, SEVENTY, type Swim } from './seventy';
""","""import type { Door } from './gate';
import { FALL, LIGHT_POINTS, lightsAt, SEVENTY, type Swim } from './seventy';
"""),
("""  door: Four; // a gate in the dark: where its middle is (pixels), how near (its size against its own), how strong
  wide: number; // ...and how wide it is seen, against its own width: narrower from aside
  flare: number; // how strong the light is that one walks into: the land beyond is lost in it (0..1)
  rim: Four; // how much of its edge has taken light, from the middle of its threshold up both sides (0..1); and a beat that runs up it: where it is, how strong, how long
""","""  door: Door | null; // a gate in the dark, with the land beyond it in its window
"""),
(""" door: [0, 0, 1, 0], wide: 1, flare: 0, rim: [0, 0, 0, 1],""",""" door: null,"""),
])
# ---- between.ts
sub(D+'between.ts', [
(""" * when all is made they run back into it, and it goes to its place in the picture that comes. A gate that is walked into stands where it stood while
 * this side of it blows away, full of light; then it goes on before us with the land beyond in it, and we through it. The way down into the dream is
 * a stair. Pure: no canvas (tests/deepBetween.test.ts).
 */

import { type Figure, GATE_PIXELS, gateFigure, mostOf, onStair, onWay, type Outline, type Point, STAIR, THE_SIGN } from './figures';
import { clamp, DRIFTS, eased, type Four, type Moment, SEES, smooth, still, type Three, toward, type Two } from './moment';
""",""" * when all is made they run back into it, and it goes to its place in the picture that comes. A gate that is walked into stands where it stood while
 * this side of it blows away, the land beyond in its window all the while (2026-12-29, asked: "the portals should still have the cool lookthrough effect"):
 * we draw back from it until all of it is seen, drift before it, and as soon as that land is made go through, and come to rest where it is seen from. The
 * way down into the dream is a stair. Pure: no canvas (tests/deepBetween.test.ts).
 */

import { PORTAL } from '../../data/portalTuning';
import { type Figure, GATE_MIDDLE, GATE_PIXELS, gateFigure, mostOf, onStair, onWay, type Outline, type Point, STAIR, THE_SIGN } from './figures';
import { type Eye, eyeBetween, eyeSeeing, type Pane, raysOf, round, seenFrom } from './gate';
import { clamp, DRIFTS, eased, type Four, type Moment, SEES, smooth, still, type Three, toward, type Two } from './moment';
"""),
("""  /** The gate that is walked into: the corners of its opening (metres), how large a metre of it is seen (the picture's pixels) and how wide against its own width, and the seconds the walk into it takes. */
  readonly gate?: { readonly corners: Outline; readonly metre: number; readonly wide: number; readonly walk: number };
""","""  /** The gate that is walked into: the corners of its opening (metres), the eye that it is seen by, and how its window is. */
  readonly gate?: { readonly corners: Outline; readonly eye: Eye; readonly pane: Pane };
"""),
("""/** Once nothing else stands, the gate goes on before us from where it was walked into (from when, and until when), as small as this against the most that it has room for, and nears again as the far side is made; as it goes the light in it settles, and the land beyond is seen; how large it is as we go through, and in how many seconds. */
const RECEDES = [0.08, 1.05] as const;
const FAR = 0.62;
const TURNS = 0.6;
const SETTLES = [0.05, 0.8] as const;
const THROUGH = [16, 0.62] as const;
""","""/** Once nothing else stands we draw back from the gate until all of it is seen (from when, and until when), as small as this against the most that there is room for, and near it again as the far side is made. */
const RECEDES = [0.04, 1.05] as const;
const FAR = 0.62;
/** Walked into from aside, it turns to face us, in so many seconds; and we drift before it from side to side and a little up and down (radians, and how fast), so that what is near in that land passes before what is far. */
const TURNS = 0.8;
const DRIFT = { aside: 0.15, up: 0.022, pace: 0.62, from: [0.15, 1.6] } as const;
/** The blaze of its rim settles, and it is an ember that waits for the seventy lights (this much of its light). */
const SETTLES = [0.05, 0.8] as const;
const EMBER = 0.3;
/** Then we go through it, in so many seconds: soon at full speed, and long in coming to rest where the other place is seen from. The skin of its window is gone from before us between so many metres from it. */
const THROUGH = 0.78;
const goes = (u: number): number => ((k) => k * k * (6 - 8 * k + 3 * k * k))(clamp(u));
const SKIN = [0.12, 1.5] as const;
/** Where that is, until it is told: on the far side of the gate, as high as the eye is behind one who has come out of it. */
const RESTS = [0, 2.3, 2.8] as const;
const MIDDLE: Three = [0, GATE_MIDDLE, 0];
"""),
("""export const THERE = { by: [0.12, 0.36], down: [0.3, 0.56] } as const;
""","""export const THERE = { by: [0.12, 0.36], down: [0.3, 0.56], through: [0.24, 0.56] } as const;
"""),
("""  /** Where the gate that is walked into is seen by now, how large a metre of it, and how wide. */
  mouth(at: Two, metre: number, wide: number): void;
""","""  /** The eye that the gate is seen by in the world by now, and how its window is; and once the other place comes, where it is seen from there. */
  mouth(eye: Eye, pane?: Pane | null): void;
"""),
("""  let mouth: { at: Point; size: number; wide: number } = { at: { x: 0, y: 0 }, size: 1, wide: 1 }; // the gate, where it is walked into
  let near = 1; // ...and how large it is by now
  let entered = 1; // ...and was, as the far side began to come
  let edge = 0; // the share of its edge that has taken light
""","""  let stands: Eye = { at: [0, GATE_MIDDLE, 9], turn: 0, tilt: 0, roll: 0, focal: 280 }; // the eye the gate is seen by in the world, before the jump
  let beyond: Eye | null = null; // ...and after it: in the same room, on its far side
  let eye = stands; // ...and in the water
  let stood = stands; // ...as the other place began to come
  let near = 1; // how large the gate is by now
  let front: 1 | -1 = 1; // the side of it we came from
  let pane: Pane = { time: 0, turn: 0, wake: 1, flare: 0, touch: 0, body: [0, 1, 0] };
  let edge = 0; // the share of its edge that has taken light
  let rested: Point = { x: 0, y: 0 }; // where the flame was, as the other place began to come
"""),
("""    if (b.way === 'gate') return { x: now.door[0] + figure.root.x * near * now.wide, y: now.door[1] + (figure.root.y + 1.5) * near };
""","""    if (b.way === 'gate') return onGate({ x: figure.root.x, y: figure.root.y + 1.5 });
"""),
("""  /** The figure's middle where it is drawn as large as this:""","""  /** A place on the gate (its own pixels, about its middle), where it is seen. */
  const onGate = (p: Point): Point => seenFrom(eye, [p.x / GATE_PIXELS, GATE_MIDDLE - p.y / GATE_PIXELS, 0], w, h);
  /** The figure's middle where it is drawn as large as this:"""),
("""    if (b.way === 'gate') return { x: now.door[0] + p.x * near * now.wide, y: now.door[1] + p.y * near };
""","""    if (b.way === 'gate') return onGate(p);
"""),
("""  const self: Between = {
    now,
""","""  /** The gate: it stands where it was walked into until nothing else does; then we draw back, drift before it, come nearer as the far side is made, and go through. */
  function gate(dt: number, waits: number, ends: number, part: number): void {
    const most = mostOf(figure, h);
    if (o < 0 || now.calm) {
      const was = seenFrom(stands, MIDDLE, w, h);
      const lost = was.deep < 0.3; // (it was behind the eye: it is simply there)
      const k = now.calm || lost ? 1 : smooth(RECEDES[0], RECEDES[1], waits);
      if (now.calm) near = most; // (nothing moves: it is there as large as it will be)
      else {
        const wide = (lost ? most : stands.focal / (was.deep * GATE_PIXELS)) ** (1 - k) * (most * FAR) ** k * (1 / FAR) ** (k * out(part));
        near += (wide - near) * (dt && k > 0 ? 1 - Math.exp(-dt * 12) : 1);
      }
      const straight = front > 0 ? 0 : Math.PI;
      const [aside, left, drifts] = [round(straight, stands.turn), now.calm ? 0 : 1 - smooth(0, TURNS, waits), now.calm ? 0 : smooth(DRIFT.from[0], DRIFT.from[1], waits)];
      eye = eyeSeeing(MIDDLE, { ...between(was, middle(near), k), deep: stands.focal / (near * GATE_PIXELS) }, {
        turn: straight + aside * left - (Math.sign(aside) || 1) * DRIFT.aside * drifts * Math.sin(waits * DRIFT.pace),
        tilt: stands.tilt * left - DRIFT.up * drifts * Math.sin(waits * DRIFT.pace * 1.7),
        roll: stands.roll * left,
        focal: stands.focal,
      }, w, h);
    } else eye = eyeBetween(stood, beyond ?? { at: [RESTS[0], RESTS[1], -front * RESTS[2]], turn: front > 0 ? 0 : Math.PI, tilt: -0.12, roll: 0, focal: stands.focal }, goes(ends / THROUGH));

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
        body: o >= 0 ? [eye.at[0], eye.at[1], 0] : [pane.body[0], pane.body[1], pane.body[2] * Math.exp(-dt * 6)],
      };
    }
    const stand = since.reduce((n, age, i) => n + (age >= 0 && age >= takes[i]! ? 1 : 0), 0) / SEVENTY;
    edge += (stand - edge) * (1 - Math.exp(-dt * 12));
    const off = front * eye.at[2];
    now.door = {
      at: eye.at, rays: raysOf(eye, w, h), front, pane,
      shown: smooth(0.05, 0.3, c) * (now.calm ? 1 - smooth(0, 0.5, ends) : 1),
      skin: o < 0 || now.calm ? 1 : smooth(SKIN[0], SKIN[1], off),
      past: Math.max(0, -off),
      ember: 1 - (1 - EMBER) * smooth(0.05, 0.7, waits) * (1 - smooth(0, 0.12, ends)),
      rim: now.calm ? [edge, 0, 0, 1] : o >= 0 ? [edge, o / PULSE, 1.5, 0.45] : [edge, ((waits * BEAT.pace) % BEAT.apart) - 0.2, BEAT.strong * edge, BEAT.long], // (whole, it flares from its threshold to its crown)
    };
  }

  const self: Between = {
    now,
"""),
("""      mouth = { at: flame, size: (how.gate?.metre ?? GATE_PIXELS) / GATE_PIXELS, wide: how.gate?.wide ?? 1 };
      near = mouth.size;
""","""      beyond = null;
      if (how.gate) {
        eye = stands = how.gate.eye;
        pane = how.gate.pane;
        front = stands.at[2] < 0 ? -1 : 1;
      }
"""),
("""    mouth: (at, metre, wide) => void (mouth = { at: { x: at[0], y: at[1] }, size: Math.max(metre / GATE_PIXELS, 0.05), wide }),
""","""    mouth(told, seen) {
      if (o >= 0) beyond = told;
      else if (s < 0) [stands, pane] = [told, seen ?? pane];
    },
"""),
("""      o = 0;
      to = { x: at[0], y: at[1] };
""","""      o = 0;
      to = { x: at[0], y: at[1] };
      [stood, rested] = [eye, root()];
"""),
("""      // the gate: it stands where it was walked into until nothing else does, and goes on before us into the water; we come nearer as the far side is made, and through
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
""","""      if (b.way === 'gate') gate(dt, waits, ends, part);
      else now.door = null;
"""),
("""      const [rests, start] = [root(), { x: b.flame[0], y: b.flame[1] }];
""","""      const [rests, start] = [o >= 0 ? rested : root(), { x: b.flame[0], y: b.flame[1] }];
"""),
("""      const [bow, there] = [Math.sin(Math.PI * k) * 9, b.way === 'dream' ? THERE.down : THERE.by];
""","""      const [bow, there] = [Math.sin(Math.PI * k) * 9, b.way === 'dream' ? THERE.down : b.way === 'gate' ? THERE.through : THERE.by];
"""),
("""        gate: smooth(0.16, 0.36, ends),
""","""        gate: smooth(0.24, 0.5, ends),
"""),
("""(-(((o - (b.way === 'dream' ? 0.5 : 0.27)) / 0.09) ** 2));""","""(-(((o - (b.way === 'dream' || b.way === 'gate' ? 0.5 : 0.27)) / 0.09) ** 2));"""),
])

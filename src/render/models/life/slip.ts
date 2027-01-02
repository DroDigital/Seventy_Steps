/**
 * A step aside from a blow (docs/BOSS_MOTION.md; 2026-12-28). The simulation carries a quick horror three metres back and aside in fourteen
 * frames, and it stands for twelve more (systems/bossArena.ts). That was drawn by its run, spun where it was and stopped in mid-stride. Here
 * a man leaps: it sinks, the foot behind drives it off, its hips go first and its chest comes after with its face still to the blow, both
 * feet are drawn up under it clear of the ground, the one in front reaches out and takes the landing as the body has come to a stand, that
 * goes down over it into bent knees, and the other foot comes in after. (Till later that day both feet skimmed the ground, at the pace of
 * the whole body: "make sure the bosses feet/grounding never slides", the author.)
 *
 * Mended 2027-01-02, for in a film beside it the run alone was liked better ("make every boss react ... in their own fitting correct best
 * way"). It had been the same leap for every size, at its full pace from the first frame, both feet in the air by the third, and its arms
 * were held out from it till long after it stood. Now the body is drawn on a way of its own, that gathers pace and loses it (`lag`); the foot
 * behind stays down till its leg is stretched, which is a third of a second in Father Dagon, who covers the whole of it in one stride, and so
 * never leaves the ground with both; and the arms are weights that hang from it, left behind as it starts and carried past it as it stops.
 * What it does by feet is given to feet.ts; the rest is asked of its posture. Pure numbers, no Three.js.
 */

import { SLIP } from '../../../data/motion/motionTuning';
import { near, smooth } from './drift';
import type { Pace, Went } from './pace';
import { add, type Posture } from './posture';
import type { Rig } from './rig';

const DEG = Math.PI / 180;

/** What each foot is about in it. */
export interface Skim {
  rests: boolean; // it has landed, and may set its feet right
  lag: readonly [left: number, ahead: number]; // how far the body over them is drawn from where they are to stand, metres
  down: Uint8Array;
  at: Float32Array; // how far off where it is to stand its course has it, metres to the left and ahead, two each
  high: Float32Array; // how high the lowest of it is off the ground, metres
  tip: Float32Array; // how far its heel is up, radians
  through: Float32Array; // how far through its swing it is...
  left: Float32Array; // ...and the seconds left of that
}

type Channel = keyof typeof SLIP.body;
const CHANNELS = Object.keys(SLIP.body) as Channel[];

export interface Slip {
  on: boolean;
  way: [left: number, ahead: number]; // a unit vector, as it faces
  leads: Float32Array; // how far each leg leads, 0 to 1
  gone: number; // how far the simulation has carried it, metres
  lag: [left: number, ahead: number]; // how far the body is drawn from where that has it, metres
  draws: boolean; // and whether it is: one that is carried by a leap of its own, or with all it sits in, goes as the simulation has it, and only feels it so
  steps: number; // how much of it is a stride, and not a leap, 0 to 1
  skim: Skim;
  is: Float32Array; // where each channel of its posture is...
  v: Float32Array; // ...and how fast that changes
  live: boolean;
}

export const createSlip = (rig: Rig): Slip => {
  const n = rig.legs.length;
  const v = (k = 1): Float32Array => new Float32Array(n * k);
  const lag: [number, number] = [0, 0];
  return { on: false, way: [0, -1], leads: v(), gone: 0, lag, draws: false, steps: 0, skim: { rests: false, lag, down: new Uint8Array(n), at: v(2), high: v(), tip: v(), through: v(), left: v() }, is: new Float32Array(CHANNELS.length), v: new Float32Array(CHANNELS.length), live: false };
};

/** A line through the points of `keys` (a frame, and what it is there), level at each. */
function along(keys: readonly (readonly [frame: number, value: number])[], f: number): number {
  let i = 1;
  while (i < keys.length - 1 && f > keys[i][0]) i++;
  const [[a, x], [b, y]] = [keys[i - 1], keys[i]];
  return x + (y - x) * smooth((f - a) / (b - a));
}

/** How far up a foot is through its flight, 0 to 1: at once off the ground, level over it, and at once down; or, the less `flat`, the more slowly. */
const flight = (w: number, flat: number = SLIP.flat[1]): number => 1 - Math.abs(2 * w - 1) ** flat;

/** How much of its way the body has gone, `frame` frames into it, if it takes `over` to go it: from a stand, and to one. */
const ridden = (frame: number, over: number): number => smooth(frame / over);

/** The frame by which a body that takes `over` has gone `share` of its way. */
function after(share: number, over: number): number {
  if (share >= 1) return over;
  let [lo, hi] = [0, over];
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2;
    if (ridden(mid, over) < share) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** `frame`: how far into it the simulation has it (null: it is about none); `draws`: it is drawn on that way; `stood`: where each foot stands, metres to the left and ahead; `whole`: how far it will be carried, metres in its own size; `much`: how much of itself it throws into it. */
export function stepSlip(s: Slip, rig: Rig, frame: number | null, draws: boolean, went: Went, pace: Pace, stood: (i: number) => readonly [number, number], dt: number, root: number, whole: number, much: number): void {
  const { skim, leads, way, lag } = s;
  if (frame !== null) {
    const far = Math.hypot(went.left, went.ahead);
    if (!s.on) {
      s.gone = 0;
      s.draws = draws;
      const longest = Math.max(1e-3, ...rig.legs.map((l) => (l.side ? l.length : 0)));
      s.steps = 1 - smooth((whole / longest - SLIP.steps[0]) / (SLIP.steps[1] - SLIP.steps[0]));
    }
    if (frame <= SLIP.carried + 1) s.gone += far;
    if (!s.on || (far > 1e-4 && frame < SLIP.carried)) {
      const [x, z] = far > 1e-4 ? [went.left / far, went.ahead / far] : pace.speed > 0.1 ? [pace.left / pace.speed, pace.ahead / pace.speed] : way;
      const by = s.on ? near(0.03, dt) : 1;
      [way[0], way[1]] = [way[0] + (x - way[0]) * by, way[1] + (z - way[1]) * by];
      let [least, most] = [Infinity, -Infinity];
      for (let i = 0; i < rig.legs.length; i++) {
        const [a, b] = stood(i);
        leads[i] = a * way[0] + b * way[1];
        if (!rig.legs[i].side) continue;
        [least, most] = [Math.min(least, leads[i]), Math.max(most, leads[i])];
      }
      const apart = Math.max(1e-3, most - least);
      const even = apart < 0.05 * (rig.legs[0]?.length ?? 1); // (straight back off feet that stand abreast: either may lead)
      for (let i = 0; i < leads.length; i++) leads[i] = even ? i % 2 : (leads[i] - least) / apart;
    }
    s.live = true;
    const over = Math.min(SLIP.rides.most, SLIP.rides.over * root ** SLIP.rides.size);
    const behind = Math.min(0, whole * ridden(Math.min(frame, over), over) - s.gone); // (one that a wall stops is not drawn behind where it is for long)
    [lag[0], lag[1]] = [behind * way[0], behind * way[1]];
    let last: number = SLIP.gathers;
    const picks = (SLIP.low + (1 - SLIP.low) * Math.min(1, much)) * (1 - SLIP.treads * s.steps); // (one who will not be seen to leap hardly lifts his feet, nor does one that only steps)
    const spans = SLIP.near + (1 - SLIP.near) * Math.min(1, much);
    rig.legs.forEach((leg, i) => {
      if (!leg.side) { // a cane
        const { soon, trails, high, tips, push } = SLIP.staff;
        const lifts = SLIP.lifts + (after((push * leg.length) / whole, over) - SLIP.lifts) * (1 - Math.min(1, Math.max(0, leads[i]))); // (one on the side it leaves helps to push him off)
        const w = Math.min(1, Math.max(0, (frame - lifts) / (SLIP.lands - lifts)));
        skim.down[i] = frame < lifts || w >= 1 ? 1 : 0;
        const off = trails * leg.length * Math.sin(Math.PI * w);
        [skim.at[i * 2], skim.at[i * 2 + 1]] = [off * way[0] + lag[0], off * way[1] + lag[1]];
        skim.high[i] = high * leg.length * flight(w);
        skim.tip[i] = tips * DEG * Math.sin(Math.PI * w);
        [skim.through[i], skim.left[i]] = [w, soon / SLIP.soon];
        return;
      }
      const u = leads[i];
      const of = ([behind, before]: readonly [number, number]): number => behind + (before - behind) * u;
      const short = (SLIP.stretch - SLIP.ends[1]) * spans * leg.length; // (the foot in front is set down where it is to stand as soon as its leg has come to reach there, though the ground still goes by under it)
      const sets = Math.max(SLIP.lifts * Math.sqrt(root) + SLIP.swings * root ** SLIP.rides.size, after(1 - short / whole, over) + SLIP.then);
      const pushes = Math.min(sets + SLIP.then, after((SLIP.push * spans * leg.length) / whole, over)); // (and the one behind stays where it is till its leg is stretched, or the other has come down)
      const lifts = of([pushes, SLIP.lifts * Math.sqrt(root)]);
      const lands = of([Math.max(SLIP.lands, pushes + SLIP.brings), sets]);
      last = Math.max(last, lands);
      const w = Math.min(1, Math.max(0, (frame - lifts) / (lands - lifts)));
      skim.down[i] = frame < lifts || frame >= lands ? 1 : 0;
      const come = smooth(w);
      const out = of(SLIP.reach) * spans * leg.length;
      const home = Math.min(SLIP.stretch * spans * leg.length, of(SLIP.ends) * spans * leg.length + whole * (1 - ridden(Math.min(frame, over), over))); // (from under the hip it goes with, to a place on the ground that it comes over)
      const off = out + (home - out) * come;
      [skim.at[i * 2], skim.at[i * 2 + 1]] = [off * way[0] + lag[0], off * way[1] + lag[1]];
      skim.high[i] = of(SLIP.high) * leg.length * flight(w, of(SLIP.flat)) * picks;
      skim.tip[i] = picks * of(SLIP.tips) * DEG * Math.sin(Math.PI * Math.min(1, w * 1.15));
      [skim.through[i], skim.left[i]] = [w, ((1 - w) * (lands - lifts)) / 60];
    });
    skim.rests = frame >= last;
  } else if (lag[0] || lag[1]) { // (it was stopped on its way)
    const kept = Math.hypot(lag[0], lag[1]) < 1e-4 ? 0 : Math.exp(-dt / (SLIP.stopped * root));
    [lag[0], lag[1]] = [lag[0] * kept, lag[1] * kept];
  }
  s.on = frame !== null;
  if (!s.live || dt <= 0) return;
  let any = s.on;
  const spring = SLIP.springs / Math.sqrt(root);
  const e = Math.exp(-spring * dt);
  CHANNELS.forEach((c, i) => {
    const to = frame === null || !s.draws ? 0 : along(SLIP.body[c], frame) * (1 + (SLIP.stride[c] - 1) * s.steps);
    const off = s.is[i] - to;
    const k = (s.v[i] + spring * off) * dt;
    [s.is[i], s.v[i]] = [to + (off + k) * e, (s.v[i] - spring * k) * e];
    if (Math.abs(s.is[i]) > 1e-4) any = true;
  });
  s.live = any;
}

/** Nothing is left of it: it was put somewhere else. */
export function stillSlip(s: Slip): void {
  s.on = s.live = false;
  s.lag.fill(0);
  s.is.fill(0);
  s.v.fill(0);
}

/** One whose legs could never step so far springs: up and over, its nose up as it goes and down as it comes. `scale`: how many times its model's size it is drawn. */
export function laySpring(p: Posture, frame: number, amount: number, legs: number, scale: number): void {
  const { high, nose, sinks, over } = SLIP.spring;
  const w = Math.min(1, frame / SLIP.carried);
  p.move[1] += (4 * w * (1 - w) * high * amount) / scale;
  const [from, to] = over;
  if (frame > from) p.move[1] -= sinks * legs * amount * Math.sin(Math.PI * smooth((frame - from) / (to - from)));
  if (w < 1) add(p.hips, (w < 0.5 ? -nose[0] : nose[1]) * DEG * amount * Math.sin(2 * Math.PI * w) ** 2, 0, 0);
}

/** What it asks of the posture, `amount` of it; `level`: the body lies along its spine, and has less to throw about. */
export function laySlip(p: Posture, rig: Rig, s: Slip, amount: number, height: number, level: boolean): void {
  if (!s.live || amount <= 0) return;
  const at = (c: Channel): number => s.is[CHANNELS.indexOf(c)] * amount;
  const [left, ahead] = s.way;
  const by = level ? SLIP.level : 1;
  const [bows, leans] = [(at('bows') * Math.max(0, -ahead) + at('hunkers')) * DEG * by, at('leans') * left * DEG * by];
  p.move[1] -= at('sinks') * height;
  add(p.hips, SLIP.hips * bows, 0, -SLIP.hips * leans);
  add(p.chest, bows, 0, -leans);
  add(p.head, 0.25 * bows, 0, -0.2 * leans); // (its face stays to the blow)
  const [out, bend, hunch, drags] = [at('out') * DEG, at('bend') * DEG, at('hunch') * DEG, at('drags') * DEG];
  rig.arms.forEach((arm, k) => {
    const aside = arm.side * left * drags < 0 ? 1 : SLIP.across; // (away from the body a hand swings freely, and across it not so far)
    add(p.shoulder, 0, -0.5 * arm.side * hunch, arm.side * hunch, k);
    add(p.upper, (ahead * drags - 0.4 * bend) * arm.swing, 0, (arm.side * out - left * drags * aside) * arm.swing, k);
    add(p.fore, (0.5 * ahead * drags - bend) * arm.swing, 0, -0.35 * left * drags * aside * arm.swing, k);
  });
}

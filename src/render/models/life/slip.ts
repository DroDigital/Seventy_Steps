/**
 * A step aside from a blow (docs/BOSS_MOTION.md; 2026-12-28). The simulation carries a quick horror three metres back and aside in fourteen
 * frames, and it stands for twelve more (systems/bossArena.ts). That was drawn by its run, spun where it was and stopped in mid-stride. Here
 * it is a leap: it sinks, the foot behind drives it off, its hips go first and its chest comes after with its face still to the blow, both
 * feet are drawn up under it clear of the ground, the one in front reaches out and takes the landing as the body has come to a stand, that
 * goes down over it into bent knees, and the other foot comes in after. (Till later that day both feet skimmed the ground, at the pace of
 * the whole body: "make sure the bosses feet/grounding never slides", the author.) What it does by feet is given to feet.ts; the rest is
 * asked of its posture. Pure numbers, no Three.js.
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
  skim: Skim;
  is: Float32Array; // where each channel of its posture is...
  v: Float32Array; // ...and how fast that changes
  live: boolean;
}

export const createSlip = (rig: Rig): Slip => {
  const n = rig.legs.length;
  const v = (k = 1): Float32Array => new Float32Array(n * k);
  return { on: false, way: [0, -1], leads: v(), skim: { rests: false, down: new Uint8Array(n), at: v(2), high: v(), tip: v(), through: v(), left: v() }, is: new Float32Array(CHANNELS.length), v: new Float32Array(CHANNELS.length), live: false };
};

/** A line through the points of `keys` (a frame, and what it is there), level at each. */
function along(keys: readonly (readonly [frame: number, value: number])[], f: number): number {
  let i = 1;
  while (i < keys.length - 1 && f > keys[i][0]) i++;
  const [[a, x], [b, y]] = [keys[i - 1], keys[i]];
  return x + (y - x) * smooth((f - a) / (b - a));
}

/** How far up a foot is through its flight, 0 to 1: at once off the ground, level over it, and at once down. */
const flight = (w: number): number => 1 - Math.abs(2 * w - 1) ** SLIP.flat;

/** `frame`: how far into it the simulation has it (null: it is about none); `stood`: where each foot stands, metres to the left and ahead. */
export function stepSlip(s: Slip, rig: Rig, frame: number | null, went: Went, pace: Pace, stood: (i: number) => readonly [number, number], dt: number, root: number): void {
  const { skim, leads, way } = s;
  if (frame !== null) {
    const far = Math.hypot(went.left, went.ahead);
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
    skim.rests = frame >= SLIP.gathers;
    rig.legs.forEach((leg, i) => {
      if (!leg.side) { // a cane
        const { soon, trails, high, tips } = SLIP.staff;
        const w = Math.min(1, frame / SLIP.lands[0]);
        skim.down[i] = w >= 1 ? 1 : 0;
        const off = trails * leg.length * Math.sin(Math.PI * w);
        [skim.at[i * 2], skim.at[i * 2 + 1]] = [off * way[0], off * way[1]];
        skim.high[i] = high * leg.length * flight(w);
        skim.tip[i] = tips * DEG * Math.sin(Math.PI * w);
        [skim.through[i], skim.left[i]] = [w, soon / SLIP.soon];
        return;
      }
      const u = leads[i];
      const of = ([behind, before]: readonly [number, number]): number => behind + (before - behind) * u;
      const [lifts, lands] = [of(SLIP.lifts), of(SLIP.lands)];
      const w = Math.min(1, Math.max(0, (frame - lifts) / (lands - lifts)));
      skim.down[i] = frame < lifts || frame >= lands ? 1 : 0;
      const off = (of(SLIP.reach) + (of(SLIP.ends) - of(SLIP.reach)) * smooth(w)) * leg.length;
      [skim.at[i * 2], skim.at[i * 2 + 1]] = [off * way[0], off * way[1]];
      skim.high[i] = of(SLIP.high) * leg.length * flight(w);
      skim.tip[i] = of(SLIP.tips) * DEG * Math.sin(Math.PI * Math.min(1, w * 1.15));
      [skim.through[i], skim.left[i]] = [w, ((1 - w) * (lands - lifts)) / 60];
    });
  }
  s.on = frame !== null;
  if (!s.live || dt <= 0) return;
  let any = s.on;
  const spring = SLIP.springs / Math.sqrt(root);
  const e = Math.exp(-spring * dt);
  CHANNELS.forEach((c, i) => {
    const to = frame === null ? 0 : along(SLIP.body[c], frame);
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
  const [out, bend, hunch] = [at('out') * DEG, at('bend') * DEG, at('hunch') * DEG];
  rig.arms.forEach((arm, k) => {
    const trails = arm.side * left > 0 ? 0.6 : 1.15; // (the arm behind is flung out further than the one it goes toward)
    add(p.shoulder, 0, -0.5 * arm.side * hunch, arm.side * hunch, k);
    add(p.upper, -0.4 * bend * arm.swing, 0, arm.side * out * trails * arm.swing, k);
    add(p.fore, -bend * arm.swing, 0, 0, k);
  });
}

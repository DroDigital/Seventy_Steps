/**
 * How a stiff piece that a blade has taken off a model falls, and comes to lie (modelGore.ts; docs/CREATURE_MODELS.md §11). It is one solid
 * body in the upright plane the blade went along: thrown, it turns about its own middle; it meets the ground with whatever of it is lowest,
 * and its weight turns it over until it lies. So the raised half of a worm topples and lies along the ground, and an arm falls flat with
 * the sword in its hand. A limb too thin for the piece gives way beneath it. Pure: no Three.js, and the ground is a function.
 */

import type { CreatureModel } from './modelFormat';
import type { PartJoint } from './modelParts';
import { pointOn } from './modelPose';

const LIE = {
  step: 1 / 240, // seconds: the end of a long piece does not pass through the ground between two
  passes: 8, // times each touch is weighed against the others in a step
  weight: 9.8,
  bears: 0.25, // a limb under this share of the piece's thickest gives way beneath it...
  stick: 20, // ...but for one this many times as long as it is thick: a blade, a pole
  near: 0.1, // metres: what is this near the ground may touch it in a step
  out: [40, 1] as const, // how what is under the ground comes out of it: a second, and m/s at most
  grip: 0.6, // how the ground keeps it from sliding, for its weight
  roll: 0.25, // and from rolling, once it lies, for its weight and its thickness there
  slump: 8, // a second: what has come down is flesh, and does not rock up onto its other end
  nimble: 0.45, // metres from its middle to its farthest end: a longer piece is thrown turning the slower
  steep: 0.9, // a ground that rises or drops by more than this for its distance is a wall or a ledge, and nothing lies along it
  leap: 0.5, // metres the floor may rise at once: more, and the piece is past a wall
  tip: 0.06, // radians: tipped by so much either way, its middle comes no lower, and it lies
  slow: [0.05, 0.12] as const, // m/s and rad/s: under both it is still
  urge: [1, 3] as const, // rad/s: turning slower than this and not lying, it is helped over, so much a second
};

/** What of a piece may touch the ground, about its middle as it was cut: four numbers an end (up, on along the blade's way, side across it, thick). */
interface Lump {
  ends: Float32Array;
  up: number; // its middle from the joint it was cut at
  on: number;
  thick: number; // at its thickest
  spread: number; // the mean square of how far its matter is from its middle
  reach: number; // and how far its farthest end is
}

export interface Falling {
  lump: Lump;
  axis: [number, number, number]; // level, across the blade's way: what it turns over about
  off: [number, number, number]; // how far its joint has gone from where it was cut
  vel: [number, number, number]; // how fast its middle goes
  angle: number; // how far it has turned over, and how fast
  rate: number;
  floor: number; // the ground under it, over its joint as it was cut
  down: boolean; // it has come down on the ground once
  landed: boolean; // and lies
}

interface Place { x: number; y: number; z: number }

/** The parts `below` a joint as one piece, cut at `hinge` (the joint, in the world) by a blade that goes along `way`: thrown with `vel`, turning at `spin`, over `floor`. */
export function cutLoose(model: CreatureModel, mats: Float32Array, scale: number, joint: PartJoint, hinge: Place, way: readonly [number, number], vel: Falling['vel'], spin: number, floor: number): Falling {
  const capsules = joint.below.flatMap((p) => model.parts[p].capsules);
  const thick = Math.max(...capsules.map((c) => c[7])) * scale;
  const at = { x: 0, y: 0, z: 0 };
  const seen = (bone: number, x: number, y: number, z: number): number[] => {
    pointOn(mats, 0, bone, [x, y, z], at);
    const [dx, dz] = [at.x - hinge.x, at.z - hinge.z];
    return [at.y - hinge.y, dx * way[0] + dz * way[1], dx * way[1] - dz * way[0]];
  };
  const ends: number[] = [];
  const matter: number[][] = []; // up, on, how much
  for (const [bone, x0, y0, z0, x1, y1, z1, r] of capsules) {
    const [a, b] = [seen(bone, x0, y0, z0), seen(bone, x1, y1, z1)];
    const length = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
    const bulk = r * r * (length + r);
    for (const [t, share] of [[0, 1 / 6], [0.5, 2 / 3], [1, 1 / 6]]) matter.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, bulk * share]);
    if (r * scale >= thick * LIE.bears || length > r * LIE.stick) ends.push(...a, r * scale, ...b, r * scale);
  }
  const bulk = matter.reduce((sum, m) => sum + m[2], 0) || 1;
  const up = matter.reduce((sum, m) => sum + m[0] * m[2], 0) / bulk;
  const on = matter.reduce((sum, m) => sum + m[1] * m[2], 0) / bulk;
  const spread = matter.reduce((sum, m) => sum + ((m[0] - up) ** 2 + (m[1] - on) ** 2) * m[2], 0) / bulk + 0.4 * thick ** 2;
  let reach = 0;
  for (let i = 0; i < ends.length; i += 4) {
    ends[i] -= up;
    ends[i + 1] -= on;
    reach = Math.max(reach, Math.hypot(ends[i], ends[i + 1], ends[i + 2]));
  }
  const lump = { ends: new Float32Array(ends), up, on, thick, spread, reach };
  return { lump, axis: [way[1], 0, -way[0]], off: [0, 0, 0], vel, angle: 0, rate: spin * Math.min(1, (LIE.nimble / Math.max(reach, 0.01)) ** 1.5), floor: floor - hinge.y, down: false, landed: false };
}

/** The floor under a joint of a body at (x, z): the ground there, or, where a limb has gone through a wall, the body's own. */
export function floorUnder(ground: (x: number, z: number) => number, joint: Place, x: number, z: number): number {
  const [here, there] = [ground(x, z), ground(joint.x, joint.z)];
  return there - here > LIE.leap + LIE.steep * Math.hypot(joint.x - x, joint.z - z) ? here : there;
}

const within = (v: number, most: number): number => Math.min(most, Math.max(-most, v));

/** An end near the ground: where it would touch, from the middle; how thick it is, and how far off the ground; and what the ground does to it, up, along and against its turning. */
interface Touch { on: number; up: number; thick: number; gap: number; push: number; hold: number; brake: number }

/** Steps a piece on its way to the ground, `ground` being how high that is over its joint as it was cut, so far along x and z from there. */
export function fall(p: Falling, dt: number, ground: (x: number, z: number) => number): void {
  if (dt <= 0) return;
  const { ends, thick, spread, reach } = p.lump;
  const [ux, uz] = [-p.axis[2], p.axis[0]];
  const turned = (up: number, on: number, by: number): [number, number] => [up * Math.cos(by) - on * Math.sin(by), on * Math.cos(by) + up * Math.sin(by)];
  let [up, on] = turned(p.lump.up, p.lump.on, p.angle); // where its middle is
  up += p.off[1];
  on += p.off[0] * ux + p.off[2] * uz;
  let [rise, go] = [p.vel[1], p.vel[0] * ux + p.vel[2] * uz];

  const here = ground(ux * on, uz * on); // the ground about it, as a slope along the blade's way and one across it
  if (here - p.floor <= LIE.leap) p.floor = here;
  const span = Math.max(reach, 0.3);
  const slope = (dx: number, dz: number): number => {
    const sides = [span, -span].map((d) => (ground(ux * on + dx * d, uz * on + dz * d) - p.floor) / d).filter((k) => Math.abs(k) < LIE.steep);
    return sides.reduce((sum, k) => sum + k, 0) / Math.max(sides.length, 1);
  };
  const [lean, tilt, from] = [slope(ux, uz), slope(uz, -ux), on];
  const stands = (by: number): number => { // how high its middle is over the floor when its lowest end is on it, tipped by so much
    let high = -Infinity;
    for (let i = 0; i < ends.length; i += 4) {
      const [u, o] = turned(ends[i], ends[i + 1], p.angle + by);
      high = Math.max(high, ends[i + 3] + lean * o + tilt * ends[i + 2] - u);
    }
    return high;
  };
  const [now, back, over] = [stands(0), stands(-LIE.tip), stands(LIE.tip)];
  const settled = (level: number, ...tips: number[]): boolean => Math.min(...tips) > level - 0.002 - 0.002 * thick;
  const lies = settled(now, back, over);

  const steps = Math.max(1, Math.ceil(dt / LIE.step));
  const h = dt / steps;
  let touched = false;
  for (let k = 0; k < steps; k++) {
    rise -= LIE.weight * h;
    const touches: Touch[] = [];
    for (let i = 0; i < ends.length; i += 4) {
      const [u, o] = turned(ends[i], ends[i + 1], p.angle);
      const gap = up + u - ends[i + 3] - p.floor - lean * (on - from + o) - tilt * ends[i + 2];
      if (gap < LIE.near) touches.push({ on: o, up: u - ends[i + 3], thick: ends[i + 3], gap, push: 0, hold: 0, brake: 0 });
    }
    for (let pass = 0; pass < LIE.passes; pass++) {
      for (const t of touches) {
        const nears = rise - p.rate * t.on - lean * (go + p.rate * t.up);
        const may = t.gap > 0 ? -t.gap / h : Math.min(-t.gap * LIE.out[0], LIE.out[1]);
        const push = Math.max(0, t.push + (may - nears) / (1 + (t.on * t.on) / spread));
        rise += push - t.push;
        p.rate -= ((push - t.push) * t.on) / spread;
        t.push = push;
        const hold = within(t.hold - (go + p.rate * t.up) / (1 + (t.up * t.up) / spread), LIE.grip * push);
        go += hold - t.hold;
        p.rate += ((hold - t.hold) * t.up) / spread;
        t.hold = hold;
        const brake = lies ? within(t.brake - p.rate * spread, LIE.roll * t.thick * push) : 0;
        p.rate += (brake - t.brake) / spread;
        t.brake = brake;
      }
    }
    touched = touches.some((t) => t.push > 0);
    if (touched && p.down && (p.rate > 0 ? over : back) > now) p.rate *= Math.exp(-LIE.slump * h);
    on += go * h;
    up += rise * h;
    p.angle += p.rate * h;
  }

  const [ju, jo] = turned(p.lump.up, p.lump.on, p.angle); // and its joint with it
  p.off = [ux * (on - jo), up - ju, uz * (on - jo)];
  p.vel = [ux * go, rise, uz * go];
  if (!touched) return;
  if (Math.abs(p.rate) > LIE.urge[0] && (p.rate > 0 ? over : back) < now) p.down = true;
  if (lies) p.landed = Math.hypot(rise, go) < LIE.slow[0] && Math.abs(p.rate) < LIE.slow[1]
    && settled(stands(0), stands(-LIE.tip), stands(LIE.tip)); // (as it is now, not as the step found it: a fast one turned on past lying, stopped dead and stayed on its end, 2026-12-23)
  else if (Math.abs(p.rate) < LIE.urge[0]) p.rate += (p.down && back < over ? -1 : 1) * LIE.urge[1] * dt; // (at first, the way the blade went)
}

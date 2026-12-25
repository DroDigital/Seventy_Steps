/**
 * How a steam yacht handles (the Alert, data/alertTuning.ts): an order to her engine that stands until another is given, steam that mounts
 * while the fires are drawn on, a rudder that bites as she gathers way, and a sea that rocks her, heels her out of a turn and sits her down by
 * the stern as she picks up. Where a point of her deck is, the simulation and the picture both ask here. Pure: no Three.js, no game.
 */

import { clamp, wrapAngle, type V3, type XZ } from '../core/geom';
import { ALERT } from '../data/alertTuning';
import { SIM } from '../data/tuning';

export type Engine = 'ahead' | 'stopped' | 'astern';

/** What the hand at the helm asks of her this step. */
export interface HelmHand {
  wheel: number; // -1 (to port) … 1 (to starboard)
  engine: number; // 1 ahead … -1 astern
  gun: boolean;
  leap: boolean;
}

/** How she lies on the water: metres above it, and radians her starboard side is down and her bows are up. */
export interface Lie {
  heave: number;
  roll: number;
  pitch: number;
}

export interface Boat {
  way: 'coming' | 'moored' | 'boarding' | 'steered' | 'adrift' | 'gone'; // what she is about...
  clock: number; // ...and the frames she has been at it
  engine: Engine;
  steam: number; // 0 … 1
  speed: number; // m/s along her keel, ahead positive
  rudder: number; // -1 (to port) … 1 (to starboard)
  touched: boolean; // the hand has turned the wheel since it took it
  hull: number; // blows she can still take
  grace: number; // frames before the next one counts
  reload: number; // frames before the bow gun is loaded again
  knock: number; // frames before her stem can strike again
  backing: number; // frames she goes astern of herself, thrown back off him
  stood?: V3; // where the one at her wheel stood last step; none while nobody has her
  start?: V3; // where they climbed from
  crushed: Map<number, number>; // what she has run down, and when
  berth: XZ; // where she lies to
  from: XZ; // where she came from, and goes back to
  lie: Lie;
  was: Lie; // last step's, for the picture
  jolt: Lie; // what a blow or a collision has put into her, dying away
}

const flat = (): Lie => ({ heave: 0, roll: 0, pitch: 0 });

export const createBoat = (berth: XZ, from: XZ): Boat => ({
  way: 'coming', clock: 0, engine: 'stopped', steam: ALERT.fires, speed: 0, rudder: 0, touched: false, hull: ALERT.hull, grace: 0, reload: 0, knock: 0, backing: 0, stood: undefined, start: undefined, crushed: new Map(), berth, from, lie: flat(), was: flat(), jolt: flat(),
});

const toward = (now: number, want: number, step: number): number => (now < want ? Math.min(want, now + step) : Math.max(want, now - step));

/** Forward along a heading. */
export const ahead = (yaw: number): XZ => ({ x: Math.sin(yaw), z: Math.cos(yaw) });

/** The speed her engine would bring her to, as her steam stands. */
export function asked(b: Boat): number {
  if (b.engine === 'stopped') return 0;
  if (b.engine === 'astern') return -ALERT.astern;
  return ALERT.top * (ALERT.cold + (1 - ALERT.cold) * b.steam) * (1 - ALERT.drag * Math.abs(b.rudder));
}

/** The telegraph: ahead stands once rung; back takes her way off first, and holds her astern only while it is held. */
function ring(b: Boat, engine: number): void {
  if (engine > 0.35) b.engine = 'ahead';
  else if (engine < -0.35) b.engine = b.speed > 0.6 ? 'stopped' : 'astern';
  else if (b.engine === 'astern') b.engine = 'stopped';
}

/**
 * One step under the helmsman's hand: she answers her engine and her wheel and moves along her keel. `goal`: with no hand on the wheel she comes
 * round toward this by herself, as far as it lies ahead of her. Returns her new heading and place.
 */
export function steer(b: Boat, at: XZ, yaw: number, hand: Pick<HelmHand, 'wheel' | 'engine'>, goal: XZ | null): { at: XZ; yaw: number } {
  const dt = 1 / SIM.hz;
  ring(b, hand.engine);
  b.steam = b.engine === 'ahead' ? Math.min(1, b.steam + 1 / ALERT.mounts) : Math.max(ALERT.fires, b.steam - 0.5 / ALERT.mounts);
  if (Math.abs(hand.wheel) > 0.1) b.touched = true;
  let wheel = clamp(hand.wheel, -1, 1);
  if (Math.abs(hand.wheel) <= 0.1 && goal && b.engine === 'ahead') {
    const off = wrapAngle(Math.atan2(goal.x - at.x, goal.z - at.z) - yaw);
    wheel = !b.touched || Math.abs(off) < ALERT.eye ? clamp(-off * 2.4, -1, 1) * ALERT.homing : 0;
  }
  b.rudder += (wheel - b.rudder) * ALERT.wheelEase;
  const want = asked(b);
  const braking = b.speed !== 0 && Math.sign(want) !== Math.sign(b.speed);
  b.speed = toward(b.speed, want, (braking ? ALERT.check : ALERT.gather) * dt);
  const bite = Math.min(1, Math.abs(b.speed) / ALERT.bites);
  const turn = b.rudder * (ALERT.turn * bite * (b.speed < 0 ? -1 : 1) + ALERT.creep * (1 - bite) * (b.engine === 'stopped' ? 0.4 : 1));
  const heading = wrapAngle(yaw - turn * dt); // (to starboard is to a lesser yaw: core/geom.ts)
  const f = ahead(heading);
  return { at: { x: at.x + f.x * b.speed * dt, z: at.z + f.z * b.speed * dt }, yaw: heading };
}

/** The sea under her this step, and what she is doing on it: heeled out of her turn, down by the stern as she gathers way, listing and low as her hull is stove. */
export function rock(b: Boat, frame: number): void {
  const t = frame / SIM.hz;
  const s = ALERT.sea;
  for (const k of ['heave', 'roll', 'pitch'] as const) b.jolt[k] *= ALERT.settle;
  const hurt = ALERT.hull - b.hull;
  const pulling = clamp((asked(b) - b.speed) / ALERT.top, -1, 1);
  const heel = -b.rudder * ALERT.heel * Math.min(1, Math.abs(b.speed) / ALERT.top);
  const want: Lie = {
    heave: s.heave * Math.sin(t * 1.05) + 0.4 * s.heave * Math.sin(t * 1.9 + 1) - ALERT.settles * hurt,
    roll: s.roll * Math.sin(t * 0.83 + 0.6) + heel + ALERT.lists * hurt,
    pitch: s.pitch * Math.sin(t * 1.27) + ALERT.squat * pulling * (b.way === 'steered' ? 1 : 0),
  };
  b.was = { ...b.lie };
  for (const k of ['heave', 'roll', 'pitch'] as const) b.lie[k] += (want[k] + b.jolt[k] - b.lie[k]) * 0.08;
}

/** Where a point of hers is (its own frame: x to port, y up from the waterline, z toward the bows), as she lies. `water`: the height of the sea. */
export function deckPoint(at: XZ, water: number, yaw: number, lie: Lie, p: V3): V3 {
  const [cr, sr, cp, sp] = [Math.cos(lie.roll), Math.sin(lie.roll), Math.cos(lie.pitch), Math.sin(lie.pitch)];
  const [x, y1] = [p.x * cr - p.y * sr, p.x * sr + p.y * cr];
  const [y, z] = [y1 * cp + p.z * sp, p.z * cp - y1 * sp];
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return { x: at.x + x * c + z * s, y: water + lie.heave + y, z: at.z - x * s + z * c };
}

/** Half her breadth at `z` of her own, near enough for what she touches: full amidships, fine at the stem. */
export const breadthAt = (z: number): number =>
  ALERT.beam * (z > 2 ? Math.sqrt(Math.max(0.02, 1 - ((z - 2) / (ALERT.stem - 2)) ** 1.8)) : 1 - 0.25 * clamp((-4 - z) / 6, 0, 1));

/** The nearest of her keel to a point: how far along (z of her own), how far off her side it lies (negative: inside), and the way out from her. */
export function alongside(at: XZ, yaw: number, p: XZ): { z: number; gap: number; out: XZ } {
  const f = ahead(yaw);
  const [dx, dz] = [p.x - at.x, p.z - at.z];
  const z = clamp(dx * f.x + dz * f.z, ALERT.stern, ALERT.stem);
  const [ox, oz] = [dx - f.x * z, dz - f.z * z];
  const d = Math.hypot(ox, oz);
  return { z, gap: d - breadthAt(z), out: d > 1e-4 ? { x: ox / d, z: oz / d } : { x: f.z, z: -f.x } };
}

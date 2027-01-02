/**
 * The investigator's lantern as it hangs and burns from picture to picture (2026-12-28; docs/LANTERN.md). render/lanternSwing.ts swings it from his belt; here what the swing and his way
 * through the world do to what is in it is worked out, once: how its flame is hurried and which way is up to it, how its oil slops, how it turns on its chain, what wind and
 * rain and the mind that holds it do to the fire (render/lanternFire.ts, lanternHang.ts). Its body is then told (render/lanternBody.ts), and the light it throws on the world
 * is read off the same fire (render/lantern.ts), so nothing of it flickers by itself.
 */
import * as THREE from 'three';
import { LANTERN_FIRE, LANTERN_WIND, OIL_FIRES } from '../data/lanternFire';
import { CAST_JOINTS, LANTERN_FONT, LANTERN_FRIEZE, LANTERN_GLASS, LANTERN_LIGHTS, LANTERN_METAL, LANTERN_POOL } from '../data/lanternLook';
import { LANTERN_OILS, type LanternOilId } from '../data/lanternOils';
import { skinOf } from '../data/weatherSkins';
import type { Game, WaterFall } from '../systems/components';
import type { Figure } from './figures';
import { HUE_ORDER } from './flameRamp';
import { drownedGain } from './lantern';
import { standLegs } from './lanternCast';
import { newLanternFire, quench, stepFire, type LanternFire } from './lanternFire';
import { newHang, stepHang, type LanternHang } from './lanternHang';
import { easeLight, lightOf, type PoolLight } from './lanternPool';
import { LANTERN_SWING } from './lanternSwing';
import { gustAt, windDir } from './windField';
import { worldUniforms } from './worldMaterial';

/** What is about the lantern now, and what is done to it. */
export interface LanternAir {
  /** m/s of the wind, which way it blows along the ground; none under a roof. */
  wind?: { x: number; z: number };
  rain?: number; // 0..1
  /** 0..1: how much the mind that holds it lets it burn (render/lanternLife.ts). */
  gain?: number;
  /** 0..1: how far the shutter is down. */
  hood?: number;
  oil?: LanternOilId | null;
  /** The share of a special oil left. */
  left?: number;
  /** He is held in a blow's hitstop: his shaking is not followed. */
  still?: boolean;
  /** Metres: the ground under him. */
  floor?: number;
  /** It hangs beside whoever carries it (a dark coat, in what it mirrors); else it stands alone. */
  carried?: boolean;
  /** How firmly his hand stills it, 0 to 1, and how far that turns it, radians (render/lanternPour.ts `handOn`). */
  held?: number;
  twist?: number;
  /** An oil that is being poured into it, and how much of that is in, 0 to 1. */
  pours?: { oil: LanternOilId; share: number } | null;
  /** The sea that whoever carries it falls into. */
  sea?: WaterFall | null;
}

const calm = { x: 0, z: 0 };
const blows = { x: 0, z: 0 };
/** The wind and the rain about a lantern that hangs at `at`: none under a roof, nor in an arena without a sky. */
export function weatherAbout(g: Game, at: { x: number; z: number }, roofed: boolean): Pick<LanternAir, 'wind' | 'rain'> {
  if (roofed || !g.overworld) return { wind: calm, rain: 0 };
  const w = g.overworld.weather;
  const gust = LANTERN_WIND.lulls + (1 - LANTERN_WIND.lulls) * gustAt(worldUniforms.uTime.value, at.x, at.z);
  const speed = (LANTERN_WIND.calm + LANTERN_WIND.each * Math.max(0, worldUniforms.uWind.value - 1)) * gust;
  [blows.x, blows.z] = [windDir.x * speed, windDir.z * speed];
  const { precip } = skinOf(g.overworld.region);
  const falls = w && (w.kind === 'rain' || w.kind === 'storm') ? w.amount * (w.kind === 'storm' ? 1 : 0.7) : 0;
  return { wind: blows, rain: falls * (precip === 'rain' ? 1 : precip === 'snow' ? LANTERN_WIND.snow : 0) };
}

export interface LanternState {
  readonly fire: LanternFire;
  readonly hang: LanternHang;
  time: number;
  seen: number; // pictures of it since a leap: its speed needs one, its hurry two
  readonly at: THREE.Vector3; // its wick when last drawn, how fast that went, and how it was hurried
  readonly speed: THREE.Vector3;
  readonly hurry: THREE.Vector3;
  yaw: number;
  spin: number;
  oil: LanternOilId | null;
  /** Its light's colour, by the flame and at the rim of its pool: the oil's that burns, eased from the last. */
  light: PoolLight;
  /** How many places of the procession that Dothur's oil shows are men no longer (shaders/lanternMarch.ts). */
  turned: number;
  sooty: number;
  hood: number;
  /** Which way it hangs and is turned, and where his legs are beside it (render/lanternCast.ts): what stands in its light. */
  readonly way: THREE.Quaternion;
  readonly legs: readonly THREE.Vector4[];
  /** The air about it now: the wind, m/s, and the rain that falls on its hood, 0..1. */
  readonly wind: { x: number; z: number };
  rain: number;
  /** Where its light comes from, in the world, and how much of it is to be seen, 0..1: none of a flame that is out, or under its hood. */
  readonly flame: THREE.Vector3;
  shows: number;
}

export function newLanternState(seed = 0, oil: LanternOilId | null = null): LanternState {
  return {
    fire: newLanternFire(seed), hang: newHang(), time: -Infinity, seen: 0, at: new THREE.Vector3(), speed: new THREE.Vector3(), hurry: new THREE.Vector3(), yaw: 0, spin: 0,
    oil, light: lightOf(oil), turned: 0, sooty: 0.25, hood: 0, way: new THREE.Quaternion(), legs: Array.from({ length: CAST_JOINTS }, () => new THREE.Vector4()), wind: { x: 0, z: 0 }, rain: 0, flame: new THREE.Vector3(), shows: 1,
  };
}

const SOON = 0.025; // seconds over which its hurry is taken: a picture's own jitter is no jolt
const [here, v, acc, up, side, out] = Array.from({ length: 6 }, () => new THREE.Vector3());
const [frame, turn] = [new THREE.Quaternion(), new THREE.Quaternion()];
const stream = new THREE.Vector3(); // the air past it
const Y = new THREE.Vector3(0, 1, 0);
const WICK = new THREE.Vector3(0, -0.25, 0); // of the lantern baked with his kit, where that hangs
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (from: number, to: number, rate: number, dt: number): number => from + (to - from) * (1 - Math.exp(-rate * dt));

/** How many places of the procession are men no longer, so many seconds before the oil that shows it is out. */
export function turnedAt(seconds: number): number {
  const [from, till] = LANTERN_FRIEZE.turns;
  return LANTERN_FRIEZE.places * Math.min(1, Math.max(0, (from - seconds) / (from - till)));
}

/** What a lantern hangs from: someone's belt, or, by itself on a page of the menus, a hook. */
export type Bearer = Pick<Figure, 'lantern' | 'lamp' | 'flame'> & Partial<Pick<Figure, 'torso' | 'legR' | 'kneeR' | 'footR' | 'legL' | 'kneeL' | 'footL'>>;

/** Works the lantern on to `time`: its figure is posed, placed and its lantern swung. */
export function driveLantern(f: Bearer, s: LanternState, time: number, w: LanternAir = {}): void {
  const lantern = f.lantern;
  if (!lantern) return;
  const gone = time - s.time;
  s.time = time;
  const dt = gone > 0 && gone < 0.25 ? gone : 0;
  const eased = (rate: number): number => (dt ? 1 - Math.exp(-rate * dt) : gone === 0 ? 0 : 1); // (the same moment drawn again, a game that stands still: as it was; a leap: there at once)
  const { wind, rain = 0, gain = 1, hood = 0, oil = null, left = 1, still = false, floor, carried = true, held = 0, twist = 0, pours = null, sea = null } = w;
  lantern.updateWorldMatrix(true, false);
  lantern.getWorldQuaternion(frame);
  here.copy(f.lamp?.model.wick ?? WICK).applyMatrix4(lantern.matrixWorld);

  // How it goes.
  if (!dt || dt > 0.1 || s.seen === 0 || here.distanceTo(s.at) > LANTERN_SWING.leap) { // (a first picture, a journey, a stall: where it is, no speed known)
    s.seen = 1;
    s.speed.set(0, 0, 0);
    if (!dt || dt > 0.1) s.hurry.set(0, 0, 0);
  } else if (still) {
    s.seen = 1; // (when the blow lets go its speed is learnt anew, or it would all come at once)
    s.speed.set(0, 0, 0);
    s.hurry.multiplyScalar(Math.exp(-dt / SOON));
  } else {
    v.subVectors(here, s.at).divideScalar(dt);
    if (s.seen >= 2) {
      acc.subVectors(v, s.speed).divideScalar(dt);
      if (acc.length() > 60) acc.setLength(60);
      s.hurry.lerp(acc, 1 - Math.exp(-dt / SOON));
    }
    s.speed.copy(v);
    s.seen = 2;
  }
  s.at.copy(here);
  out.set(0, 0, 1).applyQuaternion(frame);
  const yaw = Math.atan2(out.x, out.z);
  const spin = dt && !still ? wrap(yaw - s.yaw) / dt : 0;
  s.yaw = yaw;
  s.spin = toward(s.spin, Math.max(-9, Math.min(9, spin)), 30, dt);

  // Which way is up to what is in it, in its own frame, turned as it is on its chain.
  turn.setFromAxisAngle(Y, s.hang.turn.x);
  up.copy(s.hurry).addScaledVector(Y, 9.81).applyQuaternion(frame.invert());
  const sideways = up.x;
  up.applyQuaternion(turn.invert());

  // The oil, and how high it stands.
  if (oil !== s.oil) {
    if (s.time !== -Infinity && dt) s.fire.heat *= 0.3; // (the new one catches: the flame sinks, and comes up past itself)
    s.oil = oil;
  }
  s.light = easeLight(s.light, lightOf(oil, left), eased(LANTERN_POOL.eases));
  if (oil === null || !LANTERN_LIGHTS[oil].frieze) s.turned = s.light.frieze > 0.01 ? s.turned : 0; // (what the walls showed last is what fades from them)
  else s.turned += (turnedAt(LANTERN_OILS[oil].seconds * left) - s.turned) * eased(LANTERN_POOL.eases);
  const [low, full] = LANTERN_FONT.full;
  const stood = oil === null ? LANTERN_FONT.level : low + (full - low) * Math.min(1, Math.max(0, left));
  const level = pours ? Math.max(stood, stood + (full - stood) * pours.share) : stood;
  if (dt) stepHang(s.hang, { up, side: sideways, spin: s.spin, level, held, twist }, dt);

  // The fire.
  s.hood = hood;
  const shut = Math.min(1, Math.max(0, hood));
  const above = drownedGain(sea, here.y); // the share of itself that the sea leaves it
  const fire = OIL_FIRES[oil ?? 'plain'];
  const past = stream.set((wind?.x ?? 0) - s.speed.x, -s.speed.y, (wind?.z ?? 0) - s.speed.z).length();
  stream.applyQuaternion(frame).applyQuaternion(turn); // (both are turned about above: into its own frame)
  if (dt) {
    stepFire(s.fire, {
      ax: up.x * (1 - 0.8 * shut), az: up.z * (1 - 0.8 * shut), jolt: s.hurry.length(), air: past * (1 - 0.7 * shut), wx: stream.x * (1 - 0.85 * shut), wz: stream.z * (1 - 0.85 * shut), rain: rain * (1 - shut),
      gain: gain * above * (1 - 0.55 * shut), oil: fire,
    }, dt);
    if (above < 1) quench(s.fire, gain * above * fire.light);
    const fouls = s.fire.smoke > 0.25 && s.fire.heat > 0.1;
    s.sooty = Math.min(1, Math.max(0, s.sooty + (fouls ? LANTERN_GLASS.settles[0] * s.fire.smoke : s.sooty > 0.25 ? -LANTERN_GLASS.settles[1] : 0) * dt));
  }

  // Where its light is.
  const [mx, my, mz] = s.fire.middle;
  turn.setFromAxisAngle(Y, s.hang.turn.x);
  s.flame.set(mx, my, mz).applyQuaternion(turn).add(f.lamp?.model.wick ?? WICK).applyMatrix4(lantern.matrixWorld);
  s.shows = Math.min(1, s.fire.heat * 1.2) * (1 - shut);
  lantern.getWorldQuaternion(s.way).multiply(turn);
  standLegs(f, s.legs);
  [s.wind.x, s.wind.z, s.rain] = [wind?.x ?? 0, wind?.z ?? 0, rain];
  if (f.lamp) tell(f, s, shut, eased(LANTERN_FONT.mixes), floor, carried, pours && pours.share > 0.12 ? pours.oil : s.oil);
}

const SETTLES = { for: 2, step: 1 / 30 }; // seconds

/**
 * Works it on to `time` as if it had hung and burnt like this for a while: its flame, its light and the oil in its tank are what they come to. So a page of
 * the menus shows it from its first picture on; and one that keeps still (Reduced motion) shows no more than that one.
 */
export function settleLantern(f: Bearer, s: LanternState, time: number, w: LanternAir = {}): void {
  s.time = -Infinity;
  for (let k = Math.round(SETTLES.for / SETTLES.step); k >= 0; k--) driveLantern(f, s, time - k * SETTLES.step, w);
}

const colour = new THREE.Vector3();

/** Tells the lantern's programs. `inIt`: the oil in its tank, which is a new one before the flame has caught it. */
function tell(f: Bearer, s: LanternState, shut: number, mixes: number, floor: number | undefined, carried: boolean, inIt: LanternOilId | null): void {
  const { model, turned, now, flames } = f.lamp!;
  const { fire, hang } = s;
  const look = LANTERN_LIGHTS[inIt ?? 'plain'];
  turned.rotation.y = hang.turn.x;
  now.uTurned.value = hang.turn.x;
  now.uDrum.value = model.shutter.high + (model.shutter.low - model.shutter.high) * shut;
  const wick = model.wick;
  now.uTip.value.set(wick.x + fire.tip[0], wick.y + Math.max(fire.tall, 0.006), wick.z + fire.tip[2]);
  for (let k = 0; k < LANTERN_FIRE.nodes; k++) now.uChain.value[k]!.set(fire.lean[k * 2]!, fire.lean[k * 2 + 1]!, fire.swell[k]!);
  const burns = fire.heat > 0.04;
  now.uShape.value.set(Math.max(fire.tall, 0.006), fire.wide, fire.stir, Math.min(1.25, 0.25 + 0.75 * fire.heat));
  now.uHue.value = HUE_ORDER.indexOf(s.oil === null ? 'warm' : LANTERN_OILS[s.oil].hue);
  for (const m of flames) m.visible = burns;
  f.flame?.position.set(wick.x + fire.middle[0], wick.y + fire.middle[1], wick.z + fire.middle[2]);

  // What its light is on its own brass and in its glass: none past the shutter, and through that by its stars.
  colour.set(...s.light.near).multiplyScalar(fire.light);
  now.uFire.value.copy(colour).multiplyScalar(1 - shut);
  now.uStarGlow.value.copy(colour).multiplyScalar(1.5 * shut);
  now.uEmberGlow.value.set(...LANTERN_METAL.ember).multiplyScalar(fire.ember * (burns ? 0.75 : 1));

  now.uSooty.value = s.sooty;
  const oil = now.uOil.value;
  oil.set(oil.x + (look.oil[0] - oil.x) * mixes, oil.y + (look.oil[1] - oil.y) * mixes, oil.z + (look.oil[2] - oil.z) * mixes, oil.w + (look.shines - oil.w) * mixes);
  const murk = now.uMurk.value;
  murk.set(murk.x + (look.flecks - murk.x) * mixes, murk.y + (look.thick - murk.y) * mixes);
  now.uSlop.value.set(hang.slopX.x, hang.slopZ.x);
  now.uBowl.value.w = model.font.foot + (model.font.head - model.font.foot) * hang.level;

  // What stands about it.
  if (f.torso) f.torso.getWorldPosition(side).sub(s.at).setY(0);
  if (f.torso && carried && side.lengthSq() > 1e-6) now.uHim.value.set(side.x, side.y, side.z, 0).normalize().setW(1);
  else now.uHim.value.w = 0;
  now.uHigh.value = Math.min(3, Math.max(0.08, floor === undefined ? 0.7 : s.at.y - floor));
}

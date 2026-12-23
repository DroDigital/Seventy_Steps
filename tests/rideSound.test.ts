import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOUNT_TRAVERSAL, type MountId } from '../src/data/mounts';
import { MOUNT_MIX, hoofBeat, type Ground } from '../src/data/mountSounds';
import { CAR_CUES, ENGINE_LOOPS, HOOF_FALLS, RIDE_EAR, RIDE_LOOPS, RIDE_ROAD, RIDE_WHEELS, WHEEL_FEEL } from '../src/data/rideTuning';
import type { Sound } from '../src/data/sounds';
import { SAMPLE_SETS } from '../src/data/samples';
import { createCarCues } from '../src/render/audio/carAudio';
import { engineBlend } from '../src/render/audio/carEngine';
import { bedTargets, type BedTargets } from '../src/render/audio/mountBed';
import { airAgainst, createMountAudio, hoofAccent, type RideWorld } from '../src/render/audio/mountAudio';
import { settleAfresh, settleRide, settleShare } from '../src/render/audio/rideEar';
import { RIDE_TEXTURE, engineTexture, wheelTexture } from '../src/render/audio/rideTextures';
import { ringLow, stream } from '../src/render/audio/rainTexture';
import { CAR, WAGON, roadLift, stoneMet } from '../src/render/rigSprings';
import { ROLLING } from '../src/render/rolling';
import { createGame } from '../src/systems/game';
import { cyclesFor, gaitAt, touchdowns } from '../src/systems/mountGait';

const GROUNDS: Ground[] = ['dirt', 'road', 'stone', 'water'];
const seeded = (seed: number) => { let s = seed; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
afterEach(() => void vi.restoreAllMocks());

/** The level (dB) of each 100 ms of `x`, and their spread (standard deviation, dB): a steady hiss hardly moves. */
function spreadDb(x: Float32Array, rate = RIDE_TEXTURE.rate): number {
  const hop = Math.round(rate * 0.1);
  const levels: number[] = [];
  for (let i = 0; i + hop <= x.length; i += hop) {
    let e = 0;
    for (let j = i; j < i + hop; j++) e += x[j]! * x[j]!;
    levels.push(10 * Math.log10(e / hop + 1e-20));
  }
  const mean = levels.reduce((s, v) => s + v, 0) / levels.length;
  return Math.sqrt(levels.reduce((s, v) => s + (v - mean) ** 2, 0) / levels.length);
}
/** The share of `x`'s energy at or above `hz` (Goertzel on a geometric spread, over its first second). */
function above(x: Float32Array, hz: number, rate = RIDE_TEXTURE.rate): number {
  const part = x.subarray(0, rate);
  let [low, high] = [0, 0];
  for (let f = 60; f < rate * 0.45; f *= 1.12) {
    const k = 2 * Math.cos((2 * Math.PI * f) / rate);
    let [s1, s2] = [0, 0];
    for (const v of part) [s1, s2] = [v + k * s1 - s2, s1];
    const power = (s1 * s1 + s2 * s2 - k * s1 * s2) * f;
    if (f >= hz) high += power;
    else low += power;
  }
  return high / (low + high);
}
const rmsOf = (x: Float32Array): number => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);

describe('the wheels are grit under a rim, not a hiss (2026-11-28: "it sounds static")', () => {
  it('each ground is a loop that closes, at the recordings\' level, with little above 2.5 kHz', () => {
    for (const ground of GROUNDS) {
      const x = wheelTexture(ground);
      expect(x.length).toBe(RIDE_TEXTURE.rate * RIDE_TEXTURE.wheel);
      const steps = Array.from({ length: x.length - 1 }, (_, i) => Math.abs(x[i + 1]! - x[i]!)).sort((a, b) => a - b);
      expect(Math.abs(x[0]! - x[x.length - 1]!), ground).toBeLessThan(steps[Math.floor(steps.length * 0.999)]!); // (the seam is no click)
      expect(20 * Math.log10(rmsOf(x)), ground).toBeLessThan(-22);
      expect(20 * Math.log10(rmsOf(x)), ground).toBeGreaterThan(-26);
      expect(Math.max(...x.map(Math.abs)), ground).toBeLessThanOrEqual(RIDE_TEXTURE.peak + 1e-6);
      expect(above(x, 2500), ground).toBeLessThan(0.12);
    }
  });

  it('comes and goes in patches, where the old roll (white noise under a low-pass) held one level', () => {
    const rnd = stream(5);
    const white = Float32Array.from({ length: RIDE_TEXTURE.rate * RIDE_TEXTURE.wheel }, () => rnd() * 2 - 1);
    const old = ringLow(ringLow(white, RIDE_TEXTURE.rate, 600), RIDE_TEXTURE.rate, 600);
    expect(spreadDb(old)).toBeLessThan(1);
    for (const ground of GROUNDS) expect(spreadDb(wheelTexture(ground)), ground).toBeGreaterThan(2);
  });

  it('is the same loop for one seed and another for the next; stone is brighter grit than earth', () => {
    expect(wheelTexture('dirt', 3)).toEqual(wheelTexture('dirt', 3));
    expect(wheelTexture('dirt', 3)).not.toEqual(wheelTexture('dirt', 4));
    expect(above(wheelTexture('stone'), 900)).toBeGreaterThan(above(wheelTexture('dirt'), 900) + 0.05);
  });
});

describe('the motor car\'s engine is a train of firings, no two alike (it was a drone of fixed partials)', () => {
  const x = engineTexture();
  const period = RIDE_TEXTURE.rate / RIDE_TEXTURE.fire;
  const peaks = Array.from({ length: Math.floor(x.length / period) }, (_, k) => Math.max(...x.subarray(Math.round(k * period - period * 0.2 + period), Math.round(k * period + period * 0.6 + period)))).slice(0, -2);

  it('fires at its rate: the strongest repetition is one firing, the mean is nothing, and it is at the recordings\' level', () => {
    const corr = (lag: number): number => x.reduce((s, v, i) => s + v * x[(i + lag) % x.length]!, 0);
    expect(corr(period)).toBeGreaterThan(corr(Math.round(period * 0.5)));
    expect(corr(period)).toBeGreaterThan(corr(Math.round(period * 1.5)));
    expect(Math.abs(x.reduce((s, v) => s + v, 0) / x.length)).toBeLessThan(1e-3);
    expect(Math.max(...x.map(Math.abs))).toBeLessThanOrEqual(RIDE_TEXTURE.peak + 1e-6);
  });

  it('each firing strays in strength, and the four cylinders are a little uneven', () => {
    const mean = peaks.reduce((s, v) => s + v, 0) / peaks.length;
    const spread = Math.sqrt(peaks.reduce((s, v) => s + (v - mean) ** 2, 0) / peaks.length) / mean;
    expect(spread).toBeGreaterThan(0.08);
    const cylinder = (c: number): number => { const own = peaks.filter((_, k) => (k + 1) % 4 === c); return own.reduce((s, v) => s + v, 0) / own.length; };
    expect(cylinder(2)).toBeGreaterThan(cylinder(1) * 1.06);
  });
});

describe('the ear settles into a long ride, and hears a change whole (2026-11-28: "annoying after some time")', () => {
  it('whole for the first seconds, easing to its floor, back faster than it went, whole again at a change', () => {
    expect(settleShare(0, 0.6)).toBe(1);
    expect(settleShare(RIDE_EAR.after, 0.6)).toBe(1);
    expect(settleShare(RIDE_EAR.after + RIDE_EAR.over, 0.6)).toBeCloseTo(0.6, 6);
    let last = 1;
    for (let t = 0; t <= 60; t += 1) { const s = settleShare(t, 0.6); expect(s).toBeLessThanOrEqual(last + 1e-9); last = s; }
    let busy = 0;
    for (let i = 0; i < 60 * 60; i++) busy = settleRide(busy, 1 / 60, true);
    expect(busy).toBe(RIDE_EAR.after + RIDE_EAR.over);
    expect(settleRide(busy, 1, false)).toBeCloseTo(busy - RIDE_EAR.recover, 6);
    expect(settleAfresh(busy)).toBe(RIDE_EAR.after);
  });
});

interface Heard { key: string; sound: Sound; gain: number; frame: number }
/** A ride driven by hand: `world` the air it is heard in, `ground` what is under it (it may be changed). */
function ride(id: MountId, o: { world?: (t: number) => RideWorld; yaw?: number } = {}) {
  const g = createGame();
  Object.assign(g.player.mount, { selected: id, active: id, automobileOwned: true, chariotOwned: true, speed: 0, phase: 0 });
  const heard: Heard[] = [];
  const beds: BedTargets[] = [];
  let frame = 0;
  const under = { ground: 'dirt' as Ground };
  const audio = createMountAudio(g, (key, sound, p) => (heard.push({ key, sound, gain: (p?.gain ?? 1) * (p?.level ?? 1), frame }), true), { play: () => true }, { set: (t) => beds.push(t) }, () => under.ground);
  const tf = g.ecs.c.transform.get(g.player.id)!;
  tf.yaw = o.yaw ?? 0;
  const advance = (frames: number, speed = 0): void => {
    for (let k = 0; k < frames; k++, frame++) {
      tf.pos.x += (Math.sin(tf.yaw) * speed) / 60;
      tf.pos.z += (Math.cos(tf.yaw) * speed) / 60;
      g.player.mount.speed = speed;
      g.player.mount.phase += cyclesFor(speed / 60, speed);
      audio.update(1 / 60, frame / 60, o.world?.(frame / 60));
    }
  };
  audio.update(1 / 60, 0, o.world?.(0));
  return { g, heard, beds, under, advance, tf };
}
const hooves = (heard: Heard[]): Heard[] => heard.filter((h) => h.key.includes(':hoof:') && !h.key.endsWith(':paw'));
const meanGain = (hs: Heard[]): number => hs.reduce((s, h) => s + h.gain, 0) / Math.max(1, hs.length);

describe('a long ride, heard', () => {
  it('a steady gallop settles: the beds toward their floor, the hooves less; a new ground is heard whole again', () => {
    vi.spyOn(Math, 'random').mockImplementation(seeded(3));
    const r = ride('grey');
    r.advance(5 * 60, MOUNT_TRAVERSAL.gallop);
    const fresh = r.beds.at(-1)!;
    const early = hooves(r.heard).filter((h) => h.frame < 5 * 60);
    r.advance(55 * 60, MOUNT_TRAVERSAL.gallop);
    const settled = r.beds.at(-1)!;
    expect(settled.roll / fresh.roll).toBeCloseTo(RIDE_EAR.floor.beds, 2);
    expect(settled.rumble / fresh.rumble).toBeCloseTo(RIDE_EAR.floor.beds, 2);
    const late = hooves(r.heard).filter((h) => h.frame >= 50 * 60);
    expect(meanGain(late) / meanGain(early)).toBeGreaterThan(RIDE_EAR.floor.hooves - 0.07);
    expect(meanGain(late) / meanGain(early)).toBeLessThan(RIDE_EAR.floor.hooves + 0.07);
    r.under.ground = 'road';
    r.advance(10, MOUNT_TRAVERSAL.gallop);
    expect(r.beds.at(-1)!.roll / bedTargets('grey', MOUNT_TRAVERSAL.gallop, 'road').roll).toBeCloseTo(1, 2);
  });

  it('a car standing with its engine running settles further than one under way', () => {
    const r = ride('automobile');
    r.advance(170, 0); // (its start has been heard, and the engine has come in under it)
    const first = r.beds.at(-1)!.engine;
    r.advance(45 * 60, 0);
    expect(r.beds.at(-1)!.engine / first).toBeCloseTo(RIDE_EAR.floor.idle, 2);
  });

  it("a canter's and a gallop's leading fore strikes hardest and its first hind lightest; a walk has no lead", () => {
    expect(hoofAccent('gallop', 0)).toBeGreaterThan(hoofAccent('gallop', 1));
    expect(hoofAccent('canter', 3)).toBeLessThan(1);
    expect(hoofAccent('walk', 0)).toBe(1);
    vi.spyOn(Math, 'random').mockImplementation(seeded(9));
    const r = ride('grey');
    r.advance(9 * 60, MOUNT_TRAVERSAL.gallop);
    const leg = (n: number): number => meanGain(hooves(r.heard).filter((h) => h.key === `mount:grey:hoof:${n}`));
    expect(leg(0) / leg(3)).toBeGreaterThan(1.18);
    const w = ride('grey');
    w.advance(9 * 60, 1.2);
    const walkLeg = (n: number): number => meanGain(hooves(w.heard).filter((h) => h.key === `mount:grey:hoof:${n}`));
    expect(walkLeg(0) / walkLeg(3)).toBeGreaterThan(0.85);
    expect(walkLeg(0) / walkLeg(3)).toBeLessThan(1.15);
  });

  it('two feet landing together are a flam: never two hooves on one frame, the second softer, and none lost', () => {
    const trot = 3.3;
    expect(gaitAt(trot).kind).toBe('trot');
    vi.spyOn(Math, 'random').mockImplementation(seeded(4));
    const r = ride('grey');
    let [phase, expected] = [0, 0];
    for (let i = 0; i < 300; i++) { const next = phase + cyclesFor(trot / 60, trot); expected += touchdowns(phase, next, trot).length; phase = next; }
    r.advance(300, trot);
    r.advance(2, 0);
    const beats = hooves(r.heard);
    expect(Math.abs(beats.length - expected)).toBeLessThanOrEqual(1);
    const frames = beats.map((h) => h.frame);
    expect(new Set(frames).size).toBe(frames.length);
    const pairs = beats.filter((h, i) => i > 0 && h.frame === beats[i - 1]!.frame + 1);
    expect(pairs.length).toBeGreaterThan(5);
    expect(meanGain(pairs)).toBeLessThan(meanGain(beats.filter((h) => !pairs.includes(h))) * 0.8);
  });

  it('a soaked ground splashes under the hooves and washes under the wheels; the shallows are only water', () => {
    expect(hoofBeat('dirt', { weight: 1, wet: 1 }).length).toBe(hoofBeat('dirt', { weight: 1 }).length + 1);
    expect(hoofBeat('water', { weight: 1, wet: 1 }).length).toBe(hoofBeat('water', { weight: 1 }).length);
    expect(bedTargets('grey', 7, 'dirt', { wet: 1 }).grounds).toEqual({ dirt: 1, road: 0, stone: 0, water: RIDE_WHEELS.wet });
    expect(bedTargets('grey', 7, 'dirt').grounds).toEqual({ dirt: 1, road: 0, stone: 0, water: 0 });
    expect(bedTargets('grey', 7, 'water', { wet: 1 }).grounds).toEqual({ dirt: 0, road: 0, stone: 0, water: 1 });
    const r = ride('grey', { world: (t) => ({ time: t, wind: 1, wet: 1 }) });
    r.advance(120, MOUNT_TRAVERSAL.cruise);
    expect(hooves(r.heard).every((h) => h.sound.length === hoofBeat('dirt', { weight: 0.8, wet: 1 }).length)).toBe(true);
  });
});

describe('the air is the world\'s wind against the rider (it was a band of noise swelling on a sine)', () => {
  const wind = { x: 1, z: 0, speed: 4 };
  it('a head wind is more than a cross wind, a cross wind more than a tail wind; standing, the realm has it all', () => {
    const [head, cross, tail] = [-Math.PI / 2, 0, Math.PI / 2].map((yaw) => airAgainst(10, yaw, wind));
    expect(head).toBeGreaterThan(cross + 2);
    expect(cross).toBeGreaterThan(tail + 2);
    expect(airAgainst(0, 0, wind)).toBe(0);
    expect(airAgainst(7, 1.3, { x: 1, z: 0, speed: 0 })).toBeCloseTo(7, 6);
  });

  it('rises with the air and the gust, and in a ride follows the world\'s gusts, not a clock', () => {
    expect(bedTargets('grey', 7, 'road', { air: 12 }).wind).toBeGreaterThan(bedTargets('grey', 7, 'road', { air: 6 }).wind * 3);
    expect(bedTargets('grey', 7, 'road', { air: 9, gust: 1 }).wind).toBeGreaterThan(bedTargets('grey', 7, 'road', { air: 9, gust: 0 }).wind * 2);
    expect(bedTargets('grey', 7, 'road', { air: 12 }).windHz).toBeGreaterThan(bedTargets('grey', 7, 'road', { air: 4 }).windHz);
    const r = ride('grey', { world: (t) => ({ time: t, wind: 1, wet: 0 }), yaw: 1.1 });
    r.advance(40 * 60, MOUNT_TRAVERSAL.cruise);
    const winds = r.beds.slice(-30 * 60).map((t) => t.wind);
    expect(Math.max(...winds)).toBeGreaterThan(Math.min(...winds) * 1.5);
  });
});

describe("the car's cues: a gear going up, a short burble on lifting off, the brakes on a stop (they came at every slowing)", () => {
  type Played = { key: string; gain: number; at: number };
  const drive = (plan: (t: number) => number, seconds: number) => {
    const played: Played[] = [];
    let t = 0;
    const cues = createCarCues((key, _s, o) => (played.push({ key, gain: o?.gain ?? 1, at: t }), true), seeded(2));
    let [speed, accel] = [plan(0), 0];
    for (let i = 0; i < seconds * 60; i++) {
      t = i / 60;
      const next = plan(t);
      accel += ((next - speed) * 60 - accel) * (8 / 60);
      speed = next;
      cues.update(1 / 60, speed, accel, 'road', 1);
    }
    return played;
  };
  const ramp = (from: number, to: number, t0: number, rate: number) => (t: number): number => (t < t0 ? from : from + Math.sign(to - from) * Math.min(Math.abs(to - from), rate * (t - t0)));
  const gallop = MOUNT_TRAVERSAL.gallop;

  it('lifting off after a pull is a few pops dying away, and not again at once', () => {
    const played = drive((t) => (t < 4 ? gallop : t < 4.4 ? Math.max(7, gallop - 15 * (t - 4)) : t < 5 ? 7 : Math.min(gallop, 7 + 8.2 * (t - 5)) - (t > 6 ? Math.min(3.5, 15 * (t - 6)) : 0)), 8);
    const pops = played.filter((p) => p.key.endsWith(':pop'));
    expect(pops.length).toBeGreaterThanOrEqual(CAR_CUES.pops[0]);
    expect(pops.length).toBeLessThanOrEqual(CAR_CUES.pops[1]);
    expect(pops.at(-1)!.at - pops[0]!.at).toBeLessThan(1);
    expect(pops.at(-1)!.gain).toBeLessThan(pops[0]!.gain);
    expect(pops.every((p) => p.gain <= MOUNT_MIX.pop * 1.15)).toBe(true);
  });

  it('easing from the sprint to the cruise is no brake; a stop from the gallop is one; going down the gears is silent', () => {
    const ease = drive(ramp(gallop, MOUNT_TRAVERSAL.cruise, 3, 15), 6);
    expect(ease.filter((p) => p.key.endsWith(':brake'))).toEqual([]);
    const stop = drive(ramp(gallop, 0, 3, 15), 6);
    expect(stop.filter((p) => p.key.endsWith(':brake'))).toHaveLength(1);
    expect(stop.filter((p) => p.key.endsWith(':shift'))).toEqual([]);
    const away = drive(ramp(0, gallop, 0.5, 8.2), 4);
    expect(away.filter((p) => p.key.endsWith(':shift')).length).toBeGreaterThanOrEqual(2);
  });
});

describe('what is heard is what is there (2026-12-23: "improve the sound design of both mounts dramatically")', () => {
  const thumps = (heard: Heard[]): Heard[] => heard.filter((h) => h.key.endsWith(':thump'));
  afterEach(() => void Object.assign(ROLLING, { wheels: [], gone: 0, serial: 0 }));

  it('each ground has a hoof of its own among the recordings, dull on snow and bright on stone', () => {
    for (const [kind, fall] of Object.entries(HOOF_FALLS)) {
      expect(SAMPLE_SETS[fall.set], kind).toBeDefined();
      expect(SAMPLE_SETS[fall.set].files.length, kind).toBeGreaterThanOrEqual(kind === 'water' ? 3 : 6); // (the shallows' are a boot's, under the code's splash)
      if (fall.over) expect(SAMPLE_SETS[fall.over.set], kind).toBeDefined();
    }
    expect(HOOF_FALLS.snow.lowpass).toBeLessThan(HOOF_FALLS.stone.lowpass / 3);
    expect(new Set(['stone', 'dirt', 'mud', 'gravel', 'road'].map((k) => HOOF_FALLS[k as 'mud'].set)).size).toBe(5);
  });

  it('the stone the ear is told of is the one the picture lifts the wheel by', () => {
    for (const rig of [WAGON, CAR]) for (const side of [1, -1]) {
      let met = 0;
      for (let d = 20; d < 400; d += 0.17) {
        if (!stoneMet(rig, d, d + 0.17, side)) continue;
        met++;
        const peak = Math.max(...[0, 0.05, 0.1, 0.17].map((k) => roadLift(rig, d + k, side)));
        expect(peak, `${d.toFixed(1)} m`).toBeGreaterThan(rig.stone * 0.4 - rig.road); // it stands on it
      }
      expect(met).toBeGreaterThan(380 / rig.stones - 3); // one a stretch, none told twice
      expect(met).toBeLessThan(380 / rig.stones + 3);
    }
  });

  it('while the picture rolls its wheels, a knock is a stone gone over, and the hind wheel follows it softer', () => {
    vi.spyOn(Math, 'random').mockImplementation(seeded(5));
    const r = ride('grey');
    const v = MOUNT_TRAVERSAL.cruise;
    const base = WAGON.fore.z - WAGON.hind.z;
    const at: { frame: number; stone: boolean }[] = [];
    for (let i = 0; i < 40 * 60; i++) {
      const was = ROLLING.gone;
      Object.assign(ROLLING, { gone: was + v / 60, serial: ROLLING.serial + 1, wheels: [{}, {}, {}, {}] });
      const n = thumps(r.heard).length;
      r.advance(1, v);
      const fresh = thumps(r.heard).slice(n);
      for (const h of fresh) at.push({ frame: h.frame, stone: [1, -1].some((side) => stoneMet(WAGON, was + base, ROLLING.gone + base, side) > 0) });
    }
    const heard = thumps(r.heard);
    expect(heard.length).toBeGreaterThan(10);
    expect(heard.length % 2 === 0 || at.at(-1)!.stone).toBe(true);
    for (let k = 0; k + 1 < heard.length; k += 2) {
      expect(at[k]!.stone, `knock ${k}`).toBe(true);
      expect(heard[k + 1]!.gain).toBeLessThan(heard[k]!.gain);
      expect((heard[k + 1]!.frame - heard[k]!.frame) / 60).toBeCloseTo(base / v, 1);
    }
  });

  it('a log gone over is a knock and a rattle, once for both wheels of an axle, and harder for a harder blow', () => {
    const jolt = (force: number): Heard[] => {
      const r = ride('automobile');
      r.advance(200, 3);
      r.heard.length = 0;
      for (const side of [1, -1]) r.g.events.emit('MountJolt', { at: { x: 0, y: 0, z: 0 }, force, ahead: 1, side });
      r.advance(1, 3);
      return r.heard.filter((h) => h.key.endsWith(':jolt'));
    };
    const [soft, hard] = [jolt(0.1), jolt(1)];
    expect(soft.length).toBe(1);
    expect(hard.length).toBe(1);
    expect(hard[0]!.gain).toBeGreaterThan(soft[0]!.gain * 2);
  });

  it('the timber creaks as it is loaded: a turn is heard at once when one is due, a long straight waits and gives a small one', () => {
    const creaks = (turn: number): Heard[] => {
      vi.spyOn(Math, 'random').mockImplementation(seeded(11));
      const r = ride('grey');
      r.advance(90, MOUNT_TRAVERSAL.cruise); // (its setting off is a load of its own)
      r.g.player.mount.yawRate = turn;
      r.advance(40 * 60, MOUNT_TRAVERSAL.cruise);
      return r.heard.filter((h) => h.key.endsWith(':creak') && h.frame > 90);
    };
    const [straight, round] = [creaks(0), creaks(0.9)];
    expect(round[0]!.frame).toBeLessThan(straight[0]!.frame - RIDE_ROAD.wait * 60 * 0.8);
    expect(round[0]!.gain).toBeGreaterThan(straight[0]!.gain * 1.3);
  });

  it('the crank and the catch are heard before the running engine, which comes in at once if it is driven off', () => {
    const r = ride('automobile');
    r.advance(30, 0);
    expect(r.beds.at(-1)!.engine).toBe(0);
    r.advance(150, 0);
    expect(r.beds.at(-1)!.engine).toBeGreaterThan(0);
    const away = ride('automobile');
    away.advance(30, 6);
    expect(away.beds.at(-1)!.engine).toBeGreaterThan(0);
  });

  it("the recorded engine crosses from loop to loop at one loudness, never read far from its own speed", () => {
    for (let hz = 18; hz <= 90; hz += 0.5) {
      const share = engineBlend(hz);
      expect(share.reduce((s, v) => s + v * v, 0)).toBeCloseTo(1, 6);
      share.forEach((v, k) => {
        if (v < 0.1) return;
        const rate = hz / ENGINE_LOOPS.files[k]![1];
        expect(rate, `${hz} Hz`).toBeGreaterThan(0.6);
        expect(rate, `${hz} Hz`).toBeLessThan(1.6);
      });
    }
    expect(engineBlend(ENGINE_LOOPS.files[1]![1])[1]).toBeCloseTo(1, 6);
  });

  it('snow swallows the wheels, gravel is bright, grass brushes by; a road and the shallows are themselves whatever lies about them', () => {
    const on = (kind?: 'snow' | 'gravel' | 'grass' | 'dirt') => bedTargets('grey', 7, 'dirt', { kind });
    expect(on('snow').rollHz).toBeLessThan(on('dirt').rollHz * 0.6);
    expect(on('snow').roll).toBeLessThan(on('dirt').roll);
    expect(on('gravel').rollHz).toBeGreaterThan(on('dirt').rollHz);
    expect(on('grass').brush).toBeGreaterThan(0);
    expect(on().brush).toBe(0);
    expect(bedTargets('grey', 7, 'road', { kind: 'grass' }).brush).toBe(0);
    for (const f of Object.values(WHEEL_FEEL)) expect(f!.gain).toBeLessThanOrEqual(1.25);
    expect(Object.keys(RIDE_LOOPS.wood).sort()).toEqual([...GROUNDS].sort());
  });
});

/**
 * The pools of fire (2026-12-22): a flask of oil burning where it broke, and what a horror's flame leaves burning where it stood. Standing flames over all of it
 * that run out from its middle, waver, and die from its edge inward as it is spent (render/oilFire.ts), a light on the walls about it, embers and smoke off it,
 * the ground under it alight and then black, its cracks aglow (render/burntGround.ts). They were bright flat discs that crawled. A salt in the oil colours all of it (2026-12-23: data/salts.ts). Render only: it reads the
 * simulation's hazards; `heap` is one that hurts no one, what is left of a body that burnt.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { FLASK } from '../data/fxTuning';
import { SALTS, type SaltId } from '../data/salts';
import { CRYPT } from '../data/yaddithGho';
import type { Game } from '../systems/components';
import type { BurntGround } from './burntGround';
import { flameColour, type FlameHue } from './flameRamp';
import { kindle, standFire } from './looseFires';
import { flameNow, poolFlames, type PoolFlame } from './oilFire';
import type { Particles, ParticleSpec } from './particles';
import { leavesLava } from './yaddithGho/lava';

type Rgb3 = [number, number, number];
const SMOKE: Rgb3 = [0.13, 0.115, 0.11]; // burning oil's: black
const LIT_SMOKE: Rgb3 = [0.42, 0.2, 0.09]; // and as the fire under it lights it
const GLOW: Rgb3 = [1, 0.82, 0.42];
const EMBER_SPENT: Rgb3 = [0.55, 0.1, 0.03];
const of = (hue: FlameHue, heat: number, k = 1): Rgb3 => flameColour(hue, heat).map((v) => v * k) as Rgb3;
/** The hue a flask burns in, by what was stirred into it. */
export const saltHue = (salt?: SaltId): FlameHue => (salt ? SALTS[salt].hue : 'warm');
/** What a spark of a flame of `hue` is as it goes out. */
export const spentOf = (hue: FlameHue): Rgb3 => (hue === 'warm' ? EMBER_SPENT : of(hue, 0.3));
const STEP = 0.7; // metres the ground under it may lie over or under its middle before a flame's foot keeps to the middle's height
const MOST_AREA = 12; // m² a pool sheds embers and smoke for, at the most

/** A spark of burning stuff that rises and goes out. `rand`: 0..1. */
export const emberOf = (x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, rand: () => number, hue: FlameHue = 'warm'): ParticleSpec =>
  ({ x, y, z, vx, vy, vz, life, size: 0.045 + rand() * 0.035, grow: 0.5, color: hue === 'warm' ? GLOW : of(hue, 0.82), colorEnd: spentOf(hue), alpha: 1, glow: true, drag: 0.6, hold: 0.4, shape: 'streak', stretch: 0.3 });

/** A puff of burning oil's smoke, `size` metres across as it leaves the flame. */
export const oilSmoke = (x: number, y: number, z: number, size: number, life: number, rand: () => number, hue: FlameHue = 'warm'): ParticleSpec => ({
  x, y, z, vx: rand() * 0.6 - 0.3, vy: 1.1 + rand() * 0.8, vz: rand() * 0.6 - 0.3, life, size, grow: 3.4, color: hue === 'warm' ? LIT_SMOKE : of(hue, 0.44, 0.5), colorMid: SMOKE, colorEnd: SMOKE, alpha: 0.34, glow: true, drag: 0.35, hold: 0.12, drift: 0.6,
  shape: 'puff', thick: rand(), rot: rand() * 6.28, spin: rand() * 0.5 - 0.25,
});

interface Pool {
  born: number; // the render second it began
  flames: readonly (PoolFlame & { y: number })[]; // `y`: the ground under it, from the pool's middle
}

/** What is left of a thing that burnt, still burning: no hazard, for it hurts no one. */
interface Heap {
  at: V3;
  radius: number;
  seconds: number;
}

export interface PoolFire {
  /** What is left of a burning thing burns on where it lies, `radius` metres about, for so many seconds (2026-12-23): fire that hurts no one. */
  heap(at: V3, radius: number, seconds: number): void;
  update(time: number): void;
}

export function createPoolFire(g: Game, particles: Particles, burnt: BurntGround): PoolFire {
  const pools = new Map<Entity | Heap, Pool>();
  const heaps = new Set<Heap>();
  let last = -1;
  let seed = 29;
  const rand = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spread = (k: number): number => (rand() - 0.5) * 2 * k;
  const some = (perSecond: number, dt: number, make: () => void): void => {
    for (let k = perSecond * dt; k > 0; k--) if (k >= 1 || rand() < k) make();
  };
  const lay = (id: Entity | Heap, x: number, y: number, z: number, radius: number, time: number, most: number): Pool => {
    const own = Math.abs(Math.sin(x * 12.9898 + z * 78.233 + (typeof id === 'number' ? id : 0))) % 1;
    const over = (dx: number, dz: number): number => {
      const d = g.world.ground(x + dx, z + dz, y) - y;
      return Math.abs(d) > STEP ? 0 : d;
    };
    const pool = { born: time, flames: poolFlames(radius, own).filter((f) => f.own <= most).map((f) => ({ ...f, y: over(f.x, f.z) })) };
    pools.set(id, pool);
    return pool;
  };
  /** One of them, `left` seconds from its end; `flask`: a flask's oil, that goes up as it lands; `rock`: lava, whose fire is less, that neither smokes nor chars (it is drawn as what it is: render/yaddithGho/lava.ts). */
  const show = (id: Entity | Heap, p: V3, radius: number, left: number, flask: boolean, time: number, dt: number, hue: FlameHue = 'warm', rock = false): void => {
    const pool = pools.get(id) ?? lay(id, p.x, p.y, p.z, radius, time, !__DEMO__ && rock ? CRYPT.lava.flames : 1);
    const age = time - pool.born;
    let share = 0; // of its fire that stands now
    for (const f of pool.flames) {
      const now = flameNow(f, age, left);
      if (now.height < 0.05) continue;
      share += now.height / f.height;
      standFire(p.x + f.x, p.y + f.y - 0.02, p.z + f.z, now.height, { hue, form: f.form, full: f.height, own: f.own, gain: now.gain });
    }
    share /= pool.flames.length;
    if (!rock) burnt.burn(id, p, radius * FLASK.burnt.reach, 0.25 + 0.75 * Math.min(1, age / FLASK.pool.runs), Math.min(1, share * 1.3), time, { hue, seconds: FLASK.burnt.seconds, cools: FLASK.burnt.cools });
    const flare = flask ? Math.max(0, 1 - age / 0.5) : 0; // (a flask's oil goes up as it lands)
    const power = Math.min(1, share * 1.25) * FLASK.light.power + flare * flare * (FLASK.light.burst - FLASK.light.power);
    kindle(id, { x: p.x, y: p.y + FLASK.light.height, z: p.z, kind: 'fire', hue, flame: 0, halo: Math.min(4, radius * 1.5), haloGain: 0.42, power });
    const area = Math.min(MOST_AREA, radius * radius * Math.PI) * Math.min(1, share);
    some(FLASK.pool.embers * area, dt, () => particles.spawn(emberOf(p.x + spread(radius * 0.75), p.y + 0.3 + rand() * 0.5, p.z + spread(radius * 0.75), spread(0.7), 1.5 + rand() * 1.9, spread(0.7), 0.8 + rand() * 0.9, rand, hue)));
    if (!rock) some(FLASK.pool.smoke * area, dt, () => particles.spawn(oilSmoke(p.x + spread(radius * 0.6), p.y + 1 + rand() * 0.5, p.z + spread(radius * 0.6), 0.42 + rand() * 0.25, 1.6 + rand() * 1.2, rand, hue)));
  };
  return {
    heap: (at, radius, seconds) => void heaps.add({ at: { ...at }, radius, seconds }),
    update(time) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const c = g.ecs.c;
      for (const [id, h] of c.hazard) {
        const p = h.fire ? c.transform.get(id)?.pos : undefined;
        if (p) show(id, p, h.radius, h.life / 60, h.faction === 'player', time, dt, saltHue(h.salt), !__DEMO__ && leavesLava(g, h.owner));
      }
      for (const h of heaps) {
        const left = h.seconds - (time - (pools.get(h)?.born ?? time));
        if (left > 0) show(h, h.at, h.radius, left, false, time, dt);
        else heaps.delete(h);
      }
      for (const id of pools.keys()) {
        if (typeof id === 'number' ? c.hazard.has(id) : heaps.has(id)) continue;
        pools.delete(id);
        kindle(id, null);
      }
    },
  };
}

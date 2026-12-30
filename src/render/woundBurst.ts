/**
 * What a blow throws out of a body (docs/IMPACT.md §3): its blood, for a moment one torn sheet or burst of it, then ropes and drops and a
 * breath of mist, and bits of what the body is made of. Each kind of blow throws its own way: a blade flings it on in a sheet along its path, a crushing one bursts it out all about, a
 * point draws it back after itself, a round spits a little back and drives the rest out at the far side. A dry thing gives dust and flakes.
 * Pure: the numbers are data/gore.ts BURST and BURSTS, and render/blood.ts draws what comes of it and lays what falls.
 */

import type { V3 } from '../core/geom';
import { BURST, BURSTS, type BurstHow } from '../data/gore';
import type { Matter } from '../data/impact';

export interface WoundBurst {
  at: V3; // the wound, on the skin
  way: V3; // the way the blow went, a unit vector
  out: V3; // the way out of the flesh there, a unit vector
  how: BurstHow;
  weight: number; // 0..1, by the harm done
  kill?: boolean;
  spent?: boolean; // the body has been dead a while: no heart drives its blood
  share?: number; // so many times as much (1)
  tall?: number; // metres, the body's height
  matter?: Matter; // what it is made of; unsaid, no bits of it fly
}

export interface Flung {
  sort: 'sheet' | 'burst' | 'rope' | 'drop' | 'mist' | 'bit' | 'dust';
  after: number; // seconds from the blow to its leaving the wound
  at: V3;
  v: V3; // m/s
  size: number; // metres
}

type Range = readonly [number, number];
const between = ([a, b]: Range, k: number): number => a + (b - a) * k;
const plus = (a: V3, b: V3, k: number): V3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k });
const cross = (a: V3, b: V3): V3 => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const unit = (v: V3, or: V3): V3 => {
  const l = Math.hypot(v.x, v.y, v.z);
  return l > 1e-3 ? { x: v.x / l, y: v.y / l, z: v.z / l } : or;
};
const UP: V3 = { x: 0, y: 1, z: 0 };
const DOWN = 0.35; // a blow that goes down does not drive its blood into the ground: so much of that is left it, and it bursts wider

/** What `b` throws, a dry body or one with blood in it. `random` draws 0..1. */
export function woundBurst(b: WoundBurst, dry: boolean, random: () => number): Flung[] {
  const s = BURST[b.how];
  const weight = Math.min(1, Math.max(0, b.weight));
  const tall = Math.min(BURSTS.tall[1], Math.max(BURSTS.tall[0], (b.tall ?? 1.8) / 1.8));
  const great = Math.sqrt(tall); // (a body twice as tall does not bleed twice as far)
  const share = (b.share ?? 1) * (b.kill ? BURSTS.kill : 1) * (b.spent ? BURSTS.spent : 1);
  const spread = (): number => random() + random() - 1; // -1..1, most of it about the middle

  const chops = Math.max(0, -b.way.y);
  const way = { x: b.way.x, y: b.way.y < 0 ? b.way.y * DOWN : b.way.y, z: b.way.z };
  const main = unit(plus({ x: way.x * s.along, y: way.y * s.along, z: way.z * s.along }, b.out, s.out), b.out);
  const across = unit(cross(main, b.out), unit(cross(main, UP), { x: 1, y: 0, z: 0 })); // out of the plane of the blow
  const over = cross(across, main); // and in it
  const wide = s.wide + 0.6 * chops;
  const thrown = (fan: number, side: number, speed: number, lift: number): V3 => {
    const [a, c] = [fan * spread(), side * spread()];
    const v = plus(plus({ x: main.x * Math.cos(a) * Math.cos(c), y: main.y * Math.cos(a) * Math.cos(c), z: main.z * Math.cos(a) * Math.cos(c) }, over, Math.sin(a) * Math.cos(c)), across, Math.sin(c));
    return { x: v.x * speed, y: v.y * speed + lift, z: v.z * speed };
  };
  const out: Flung[] = [];
  const throwOne = (sort: Flung['sort'], size: number, speed: number, lift: number, fan: number = s.fan, side: number = wide): void => {
    out.push({ sort, size, after: s.lasts * random() ** 1.4, at: plus(b.at, b.way, s.from * great * spread()), v: thrown(fan, side, speed, lift) });
  };
  const pace = (): number => between(s.speed, random() ** 1.5) * (0.6 + 0.4 * weight) * great * (b.spent ? 0.6 : 1); // (few of them go the farthest)

  const n = Math.round(between(s.n, weight) * share * great);
  if (dry) {
    const puffs = Math.round(n * BURSTS.dust.share);
    for (let i = 0; i < puffs; i++) throwOne('dust', between(BURSTS.dust.size, random()) * great, pace() * 0.5, between(s.up, random()) * 0.4);
  } else {
    for (let i = 0; i < n; i++) {
      const sort = random() < s.ropes ? 'rope' : 'drop';
      throwOne(sort, between(BURSTS[sort].size, random()) * great ** 0.5, pace(), between(s.up, random()));
    }
    const { torn } = s;
    const splashes = Math.max(1, Math.round(between(torn.of, weight) * (b.kill ? 1.3 : 1)));
    for (let i = 0; i < splashes; i++) {
      const size = between(torn.size, 0.75 * weight + 0.25 * random()) * great * Math.min(1, Math.sqrt(share)) * (1 - 0.12 * i);
      out.push({ sort: torn.as, size, after: Math.min(s.lasts, 0.022 * i), at: plus(b.at, main, 0.02), v: thrown(s.fan * (i ? 0.8 : 0.25), wide * 0.6, torn.goes * great, 0.15) });
    }
    const mist = Math.round(s.mist * (0.5 + 0.5 * weight) * Math.min(1.5, share));
    for (let i = 0; i < mist; i++) throwOne('mist', between(BURSTS.mist.size, random()) * great, pace() * BURSTS.mist.speed, 0.15);
  }
  if (b.matter) {
    const { n: some, size } = BURSTS.bits[b.matter];
    const bits = Math.round(between(some, weight) * s.bits * share * great);
    for (let i = 0; i < bits; i++) throwOne('bit', between(size, random()) * great, pace() * 0.75, between(s.up, random()) + 0.6, s.fan * 1.4, wide * 1.6 + 0.2);
  }
  return out;
}

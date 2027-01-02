/**
 * How the high birds of the world under the world fly (2027-01-01; data/wondersFaunaWing.ts HIGH_BIRDS; docs/FAUNA_REALMS.md): each flock about a middle of its own, every bird of it on a round of its
 * own, all the same way about and without a stroke; now and then one lies far over and comes round in a tight turn, and as it does its wings are seen to be where no bird has them. The flock nearest
 * to whoever walks down there drifts his way. From a fight they go up out of sight. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { Rng } from '../../core/rng';
import { HIGH_BIRDS } from '../../data/wondersFaunaWing';

const H = HIGH_BIRDS;
const TAU = Math.PI * 2;
const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + (hi - lo) * rng();
const wrap = (a: number): number => a - TAU * Math.round(a / TAU);
const ease = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export interface HighBird extends V3 {
  yaw: number;
  bank: number; // radians it lies over, to the side it turns to
  v: number;
  ring: number; // metres from the middle its round is
  over: number; // metres over the middle it is, when nothing stirs it
  size: number;
  seed: number;
  form: number; // which of HIGH_BIRDS.forms it is
  wrong: number; // 0: its wings are where a bird's are; 1: where its own are
  tight: number; // seconds left of a tight turn
  next: number; // ...and to the next one
}

export interface HighFlock {
  at: V3;
  way: 1 | -1;
  birds: HighBird[];
  up: number; // 0..1: how far they have gone up from a fight
  t: number;
}

export function newHighFlock(at: V3, rng: Rng): HighFlock {
  const way = rng() < 0.5 ? 1 : -1;
  const kinds = H.forms.flatMap((f, i) => Array.from({ length: f.of }, () => i));
  const birds = Array.from({ length: Math.round(between(rng, H.of)) }, (): HighBird => {
    const a = rng() * TAU;
    const ring = between(rng, H.ring);
    const over = H.deep * (2 * rng() - 1);
    return {
      x: at.x + Math.sin(a) * ring, y: at.y + over, z: at.z + Math.cos(a) * ring, yaw: a + (way * Math.PI) / 2, bank: 0, v: between(rng, H.speed), ring, over, size: between(rng, H.size), seed: rng(),
      form: kinds[Math.floor(rng() * kinds.length)]!, wrong: 0, tight: 0, next: between(rng, H.lies) * rng(),
    };
  });
  return { at: { ...at }, way, birds, up: 0, t: rng() * 100 };
}

/** One step: `me` where he is, `comes` whether this is the flock nearest to him, `mind` how far gone he is. */
export function wheel(f: HighFlock, dt: number, me: V3, comes: boolean, peace: number, mind: number, rng: Rng): void {
  f.t += dt;
  f.up = Math.min(1, Math.max(0, f.up + (peace < 0.5 ? dt : -dt * 0.35) / H.flees[1]));
  const [mx, mz] = [me.x - f.at.x, me.z - f.at.z];
  const off = Math.hypot(mx, mz);
  if (comes && off > H.over) {
    const by = (H.drifts * dt) / off;
    [f.at.x, f.at.z] = [f.at.x + mx * by, f.at.z + mz * by];
  }
  const rise = H.flees[0] * ease(0, 1, f.up);
  for (const b of f.birds) {
    const [dx, dz] = [b.x - f.at.x, b.z - f.at.z];
    const r = Math.hypot(dx, dz) || 1;
    // the round it keeps: along it, and back to it
    const out = Math.atan2(dx, dz);
    const back = Math.max(-1.25, Math.min(1.25, ((r - b.ring) / b.ring) * 1.6));
    const want = out + f.way * (Math.PI / 2 + back);
    let rate = Math.max(-0.4, Math.min(0.4, (f.way * b.v) / Math.max(r, b.ring * 0.7) + wrap(want - b.yaw) * 0.45));
    b.next -= dt;
    if (b.next <= 0 && b.tight <= 0) [b.tight, b.next] = [between(rng, H.tight), between(rng, H.lies)];
    if (b.tight > 0) {
      b.tight -= dt;
      rate = f.way * H.rate;
    }
    // it lies over first, and comes round as it lies
    const lies = Math.max(-H.most, Math.min(H.most, rate * H.leans));
    b.bank += (lies - b.bank) * Math.min(1, dt * H.eases);
    b.yaw = wrap(b.yaw + (b.bank / H.leans) * dt);
    [b.x, b.z] = [b.x + Math.sin(b.yaw) * b.v * dt, b.z + Math.cos(b.yaw) * b.v * dt];
    const sways = 3.2 * Math.sin(f.t * 0.13 + b.seed * TAU) + 1.4 * Math.sin(f.t * 0.31 + b.seed * 40);
    b.y += (f.at.y + b.over + sways + rise * (0.7 + 0.6 * b.seed) - b.y) * Math.min(1, dt * 0.5);
    const shows = Math.max(ease(H.shows[0], H.shows[1], Math.abs(b.bank)), ease(0.25, 0.9, mind));
    b.wrong += (shows - b.wrong) * Math.min(1, dt * 1.1);
  }
}

/** Where a bird's two wings come out of it now, along its body and round it. */
export function wingsOf(b: HighBird): { roots: [number, number]; turns: [number, number] } {
  const { roots, turns } = H.forms[b.form]!;
  const w = b.wrong;
  return { roots: [H.bird + (roots[0] - H.bird) * w, H.bird + (roots[1] - H.bird) * w], turns: [turns[0] * w, turns[1] * w] };
}

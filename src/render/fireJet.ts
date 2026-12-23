/**
 * A jet of fire (2026-12-22): flames that run from a mouth along a line, short and hot where they leave it, long and curling where they are spent. A trap's nozzle
 * (render/trapViews.ts) and a sorcerer's beam of flame (render/beams.ts) both throw one: they were a handful of glowing specks a frame, and a ribbon. Where each
 * of its flames is at an age is said by `jetFlames` (pure); `fireJet` stands them in the next picture (render/looseFires.ts). Render only.
 */

import type { V3 } from '../core/geom';
import { FIRE_JET } from '../data/fxTuning';
import type { FlameForm, FlameHue } from './flames';
import { standFire } from './looseFires';

export interface JetFlame {
  along: number; // metres from the mouth
  side: number; // metres off the line, across it
  rise: number; // metres over it
  height: number; // metres long
  lean: number; // how far it curls upward from the line: 0 not at all, 1 as much up as along
  gain: number;
  own: number; // a number of its own, 0..1, that goes with it from the mouth to the end
  form: FlameForm;
}

export interface JetLook {
  width?: number; // metres across, where it is widest
  lift?: number; // how far its end lifts (1 a nozzle's; 0 a beam that says where it hurts)
  hue?: FlameHue;
  gain?: number; // how hot (1)
  seed?: number;
}

const share = (n: number): number => n - Math.floor(n);
const hash = (n: number): number => share(Math.sin(n * 91.345 + 47.853) * 43758.5453);
const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The flames of a jet `length` metres long, `age` seconds after it opened: the whole of it at once (it hurts so), and always running. */
export function jetFlames(length: number, age: number, { width = 1.3, lift = 1, seed = 0 }: JetLook = {}): JetFlame[] {
  const J = FIRE_JET;
  const n = Math.max(3, Math.min(J.most, Math.round(length / J.each)));
  const run = (age * J.speed) / length * n; // how many places each has gone
  return Array.from({ length: n }, (_, i) => {
    const k = (i + share(run)) / n; // 0 at the mouth, 1 at the end
    const along = k * length;
    const grown = Math.min(1, along / J.full);
    const own = hash(i - Math.floor(run) + seed * 53);
    const [near, far] = J.long;
    return {
      along,
      side: (own - 0.5) * width * J.stray * grown,
      rise: lift * J.rise * k * k,
      height: width * (near + (far - near) * grown) * (0.85 + 0.3 * hash(own * 77)) * smooth(-0.25, 0.25, along) * (1 - 0.5 * smooth(length - 0.8, length, along)),
      lean: lift * J.curl * k * k,
      gain: J.gain * (1.15 - 0.4 * grown),
      own,
      form: grown < 0.6 ? 'torch' : 'hearth',
    };
  });
}

/** Stands a jet from `from` to `to` in the next picture. */
export function fireJet(from: V3, to: V3, age: number, look: JetLook = {}): void {
  const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
  const length = Math.hypot(dx, dy, dz);
  if (length < 0.2) return;
  const [x, y, z] = [dx / length, dy / length, dz / length];
  const flat = Math.hypot(x, z) || 1;
  const [sx, sz] = [z / flat, -x / flat]; // across it, level
  for (const f of jetFlames(length, age, look)) {
    const back = f.height * 0.12; // (a flame's foot is behind its heart: the first leaves the mouth, not the air before it)
    const a = Math.max(0, f.along - back);
    const [ax, ay, az] = [x, y + f.lean, z];
    const l = Math.hypot(ax, ay, az);
    standFire(from.x + x * a + sx * f.side, from.y + y * a + f.rise, from.z + z * a + sz * f.side, f.height, { form: f.form, own: f.own, gain: f.gain * (look.gain ?? 1), hue: look.hue, axis: [ax / l, ay / l, az / l] });
  }
}

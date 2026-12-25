/**
 * A jet of fire (2026-12-22): a trap's nozzle (render/trapViews.ts) and a sorcerer's beam of flame (render/beams.ts) both throw one. 2026-12-23: it is a fire
 * of its own that was simulated so, thrown out of a nozzle (tools/flames/sim_fire.py `jet`), seen along its whole length: a hot root, knots, curls torn off its
 * sides; it was a row of torches laid on their backs, each with its foot cut off square. A long one is of several pictures, each begun within the body of the one
 * before, where its own beginning is not seen. Where they lie is said by `jetFlames` (pure); `fireJet` stands them in the next picture (render/looseFires.ts).
 * Render only. (How quickly a jet burns is its form's own and not said by its height: a beam's opens, thins and changes its length as it burns, flames.ts `paceOf`.)
 */

import type { V3 } from '../core/geom';
import { FIRE_BOOK } from '../data/fireIndex';
import { FIRE_JET } from '../data/fxTuning';
import type { FlameForm, FlameHue } from './flames';
import { standFire } from './looseFires';

export interface JetFlame {
  along: number; // metres from the mouth its foot is
  rise: number; // metres over the line
  height: number; // metres long (a `front`'s: across)
  wide: number; // how wide it is drawn (1: as it was simulated)
  lean: number; // how far it points upward from the line: 0 not at all, 1 as much up as along
  bend: number; // and how far its end turns up from there, a share of its height
  gain: number;
  own: number; // a number of its own, 0..1
  form: FlameForm;
}

export interface JetLook {
  width?: number; // metres across, where it is broadest
  lift?: number; // how far its end lifts (1 a nozzle's; 0 a beam that says where it hurts)
  hue?: FlameHue;
  gain?: number; // how hot (1)
  seed?: number;
}

const hash = (n: number): number => {
  const v = Math.sin(n * 91.345 + 47.853) * 43758.5453;
  return v - Math.floor(v);
};

/** The flames of a jet `length` metres long: the whole of it at once (it hurts so). */
export function jetFlames(length: number, { width = 1.3, lift = 1, seed = 0 }: JetLook = {}): JetFlame[] {
  const J = FIRE_JET;
  const up = (lift * J.rise) / length; // its line: so much of the square of the way along it
  const across = width / (FIRE_BOOK.fires.jet.aspect * J.body);
  const tall = Math.min(length * J.over, width * J.slender);
  const out: JetFlame[] = [];
  const lay = (along: number, height: number, form: FlameForm): void => {
    const lean = 2 * up * along;
    const l = Math.hypot(1, lean);
    out.push({ along, rise: up * along * along, height, wide: across / height, lean, bend: (up * height) / (l * l * (1 - lean / l)), gain: J.gain, own: hash(out.length + seed * 53), form });
  };
  lay(0, tall, 'jet');
  lay(0, tall * 0.88, 'jet'); // (and once more, on a beat of its own: it is thicker than one picture of it)
  for (let along = J.every * tall; (length - along) * J.over >= J.least * tall; along += J.every * tall) lay(along, Math.min(tall, (length - along) * J.over), 'stream');
  // And what is seen of it by whoever stands in its way (flames.ts shows either the one or the other): balls of it, greater the farther they have come.
  const B = J.balls;
  const balls = Math.min(B.most, Math.max(B.least, Math.round(length / (width * B.every))));
  for (let i = 1; i <= balls; i++) {
    const along = ((i - 0.4) / balls) * length;
    const grown = Math.min(1, along / (0.6 * tall));
    out.push({ along, rise: up * along * along, height: (width / B.fills) * (B.first + (1 - B.first) * grown), wide: 1, lean: 2 * up * along, bend: 0, gain: J.gain, own: hash(out.length + seed * 53), form: 'front' });
  }
  return out;
}

/** Stands a jet from `from` to `to` in the next picture. */
export function fireJet(from: V3, to: V3, look: JetLook = {}): void {
  const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
  const length = Math.hypot(dx, dy, dz);
  if (length < 0.2) return;
  const [x, y, z] = [dx / length, dy / length, dz / length];
  for (const f of jetFlames(length, look)) {
    const [ax, ay, az] = [x, y + f.lean, z];
    const l = Math.hypot(ax, ay, az);
    standFire(from.x + x * f.along, from.y + y * f.along + f.rise, from.z + z * f.along, f.height, {
      form: f.form, own: f.own, gain: f.gain * (look.gain ?? 1), hue: look.hue, axis: [ax / l, ay / l, az / l], wide: f.wide, bend: f.bend,
    });
  }
}

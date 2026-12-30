/**
 * The civil man (2026-12-29; docs/IN_YOUR_CARE.md 4.3): one of them, with a good black coat on, who comes along the planks as far as the shore end and no nearer, takes his hat off,
 * and asks. He is sorry about it. He holds the hat before him in both hands and turns it by the brim; he stands on one foot and then on the other; he looks at the sleeper, and at
 * whoever stands before him, and into the hat. When he has had his answer he puts it on, sets it straight, and goes home. He never does anything else, and that is what is wrong with
 * him. What he is told: `stands`, `hat_on` (systems/careNight.ts). Render only.
 */

import type { Figure } from '../figures';
import { clamp, ease, hold, ramp, V } from '../personActs/limbs';
import { Played, type Told } from './played';
import { Score, turnFrom, type HandKey, type Key, type Posture } from './posture';
import { Hat } from './things';
import type { CareMoment, MakeCareAct } from './types';

const FEET: Pick<Key, 'footR' | 'footL'> = { footR: { at: [-0.12, 0.07, 0.03], knee: [-0.1, 0.1, 1], turn: [0, -13, 0] }, footL: { at: [0.12, 0.07, -0.02], knee: [0.1, 0.1, 1], turn: [0, 13, 0] } };
const HANG = { R: { at: [-0.3, -0.03, 0.07], fingers: [0, -1, 0.15], palm: [1, 0, 0.2] } as HandKey, L: { at: [0.3, -0.03, 0.07], fingers: [0, -1, 0.15], palm: [-1, 0, 0.2] } as HandKey };
const BRIM = { R: { at: [-0.155, 0.12, 0.29], fingers: [0.12, 0.05, 1], palm: [1, 0, -0.1], elbow: [-0.8, -0.8, -0.5], curl: -0.35 } as HandKey, L: { at: [0.155, 0.12, 0.29], fingers: [-0.12, 0.05, 1], palm: [-1, 0, -0.1], elbow: [0.8, -0.8, -0.5], curl: -0.35 } as HandKey };
/** At the brim of the hat on his head, from the side. */
const ON_HEAD: HandKey = { at: [-0.156, 0.806, 0.03], fingers: [0.1, 1, 0.12], palm: [1, -0.05, 0], elbow: [-1, -0.35, 0.25], curl: -0.35 };
const HOLDS: Key = { t: 0, hips: [0.015, 0.882, -0.015], body: [1, 0, 0], torso: [9, 0, 0], head: [4, 0, 0], ...BRIM, ...FEET };

const TAKEN = 0.92; // seconds into it his hand has the brim
const takesOff = new Score([
  { t: 0, hips: [0, 0.885, 0], body: [0, 0, 0], torso: [4, 0, 0], head: [0, 0, 0], ...HANG, ...FEET },
  { t: 0.45, R: { at: [-0.36, 0.42, 0.3], fingers: [0.1, 0.8, 0.5], palm: [1, 0, 0], elbow: [-1, -0.6, 0.1], curl: -0.8 }, torso: [3, -3, 1] },
  { t: 0.7, head: [9, 4, 3] },
  { t: 0.85, R: ON_HEAD },
  { t: 1, R: ON_HEAD, L: HANG.L },
  { t: 1.3, R: { at: [-0.25, 0.78, 0.27], fingers: [0.15, 0.75, 0.6], palm: [1, 0, 0.05], elbow: [-1, -0.5, 0.2], curl: -0.35 }, head: [16, 2, 0], torso: [13, 0, 0], hips: [0, 0.878, -0.03] },
  { t: 1.65, L: { at: [0.26, 0.18, 0.24], fingers: [-0.2, 0, 1], palm: [-1, 0, 0], elbow: [0.8, -0.8, -0.5], curl: -0.8 }, torso: [17, 0, 0], head: [12, 0, 0] },
  { t: 1.85, R: { ...BRIM.R, at: [-0.155, 0.17, 0.32] } },
  { t: 2.1, L: BRIM.L },
  { t: 2.3, R: BRIM.R },
  { ...HOLDS, t: 2.9 },
]);
const putsOn = new Score([
  HOLDS,
  { t: 0.25, L: BRIM.L, head: [10, 0, 0], R: BRIM.R },
  { t: 0.7, R: { at: [-0.27, 0.62, 0.36], fingers: [0.15, 0.7, 0.65], palm: [1, 0, 0.05], elbow: [-1, -0.5, 0.2], curl: -0.35 }, torso: [11, 3, 0] },
  { t: 0.85, L: { at: [0.24, 0.05, 0.2], fingers: [-0.1, -0.5, 0.9], palm: [-1, 0, 0], curl: -0.6 } },
  { t: 1.08, R: { ...ON_HEAD, at: [-0.17, 0.85, 0.06] }, head: [12, -3, -2] },
  { t: 1.3, R: ON_HEAD, head: [6, 0, 0], torso: [7, 0, 0], L: HANG.L },
  { t: 1.5, R: ON_HEAD, head: [4, 0, 1] },
  { t: 1.6, R: { ...ON_HEAD, at: [-0.154, 0.796, 0.05] }, head: [13, 0, 1] }, // pulled down on it, and a nod with that
  { t: 1.74, R: { ...ON_HEAD, at: [-0.23, 0.79, 0.1], curl: -0.9 }, head: [3, 0, 0], hips: [0, 0.885, 0] },
  { t: 2.06, R: { at: [-0.42, 0.42, 0.24], fingers: [0.1, 0.2, 1], palm: [1, -0.2, 0], elbow: [-1, -0.6, -0.3], curl: -0.6 } },
  { t: 2.5, hips: [0, 0.885, 0], body: [0, 0, 0], torso: [4, 0, 0], head: [0, 0, 0], ...HANG, ...FEET },
]);

export const civilMan: MakeCareAct = (f: Figure) => {
  const hat = new Hat(f, 'bowler');

  /** He shifts from the one foot to the other, and the shoulders go over against it; he breathes. */
  const stands = (p: Posture, on: number): void => {
    const { life } = act;
    const over = Math.tanh(1.8 * life.w(3.7, 0.42));
    const b = life.breath;
    p.hips.x += 0.034 * over * on;
    p.hips.y -= 0.006 * Math.abs(over) * on;
    p.body.multiply(turnFrom(0, 3 * over * on, -2.6 * over * on));
    p.torso.multiply(turnFrom(-1.1 * b + 0.8 * life.w(2.2), -2.4 * over * on, 3.4 * over * on));
    for (const s of ['R', 'L'] as const) p.hand[s].at.y += 0.004 * b;
  };

  const waits = (p: Posture, t: number, m: CareMoment): void => {
    const { life } = act;
    const on = ramp(t, 2.4, 3.6);
    stands(p, ramp(t, 1.8, 3));
    // the hat: given a little to the one hand and to the other
    const tilts = life.w(8.8, 0.9) * on;
    p.hand.R.at.add(V(0.004 * tilts, 0.013 * tilts, 0));
    p.hand.L.at.add(V(0.004 * tilts, -0.013 * tilts, 0));
    // his eyes: at whoever has come to him, at the sleeper past them, and down into the hat
    const s = Math.max(0, t - 2.6);
    const shy = clamp(0.5 + 1.7 * life.w(5.1, 0.5));
    const down = on * ease(clamp(-0.6 + 2.2 * life.w(9.9, 0.45)));
    if (m.me && s > 0) {
      const close = clamp((6 - Math.hypot(m.me.x, m.me.z)) / 3);
      const yaw = clamp(Math.atan2(m.me.x, m.me.z), -0.9, 0.9) * 57;
      p.head.slerp(turnFrom(-1 - 7 * close, yaw * (1 - 0.25 * shy), 5 * shy), on * close * 0.85);
    }
    p.head.multiply(turnFrom(24 * down, 0, 0));
    // now and then, a nod: he quite understands
    const u = s % 9.4;
    const nods = s > 1 ? hold(u, 3, 4.6, 0.3, 0.5) * Math.sin((u - 3) * 6.2) : 0;
    p.head.multiply(turnFrom(5 * nods, 0, 0));
    p.torso.multiply(turnFrom(1.6 * nods, 0, 0));
  };

  const moves: Readonly<Record<string, Told>> = {
    stands: { score: takesOff, ends: 'stands', within: 0.5, lives: waits, steps: true },
    hat_on: { score: putsOn, ends: 'stands', within: 0.5, lives: (p, t) => stands(p, 1 - ramp(t, 1.4, 2.3)), steps: true, leaves: true },
  };
  let turned = 0;
  const things = (m: CareMoment): void => {
    const { is, t } = act;
    const u = Math.max(0, t - 3.4) % 6.5;
    if (is === 'stands' && t > 3.4 && u < 1.1) turned -= 0.55 * m.dt * Math.sin((Math.PI * u) / 1.1); // turned a little by the brim, now and then
    if (is === 'stands') hat.lay(t < TAKEN ? 'head' : 'R', m.dt, { turned });
    else if (is === 'hat_on' && t < 1.36) hat.lay('R', m.dt, { turned });
    else if (is === 'hat_on') hat.lay('head', m.dt);
    else hat.lay('head', m.dt); // (it is no part of his body)
  };
  const act: Played = new Played(f, moves, { breath: 1.35, after: things });
  return act;
};

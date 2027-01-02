/**
 * The Major's man (docs/those_who_wait/clapham_lee.md §2, §3): well over two metres of him, in the dark by the chimney, his head sunk in his collar. He is patient, and not to be feared. He does
 * one thing at a time, and most of the time it is standing. When something low has been said out of the case (blackCase.ts `SAID`), he takes half a step, after a moment, and stands again:
 * toward the Major, and the next time back, never nearer to anybody else. Render only.
 */

import { hash2 } from '../../core/rng';
import type { Figure } from '../figures';
import { SAID } from './blackCase';
import { partWay } from './blend';
import { Company } from './company';
import { Gaze } from './gaze';
import type { Moment, PersonAct } from './index';
import { Life } from './life';
import { clamp, Follower, hold, mix, V } from './limbs';
import { oldStanding } from './motion/oldStanding';
import { Rounds } from './rounds';
import { Take, toAndFro } from './takes';
import { goes, open, reach, type Hand } from './touch';
import { Tread, type Stance } from './tread';

const SEED = 917;
const HALF_A_STEP = 0.24; // metres of the figure's

interface Round {
  does: 'hands' | 'weight' | 'listens' | 'nothing';
  at: number;
  until: number;
  end: number;
}
export function roundOf(c: number): Round {
  const at = 3.5 + 4 * hash2(SEED, c, 1);
  const until = at + 4.5 + 2.5 * hash2(SEED, c, 2);
  return { does: (['hands', 'weight', 'listens', 'nothing', 'weight'] as const)[(c * 2 + Math.floor(hash2(SEED, c, 3) * 2)) % 5]!, at, until, end: until + 2 + 3 * hash2(SEED, c, 4) };
}

export function majorsMan(f: Figure): PersonAct {
  const life = new Life();
  const company = new Company(SEED, 4.5, 3);
  const rounds = new Rounds(roundOf, 1.2);
  const tread = new Tread(0.8, 0.055, 0.5);
  const gaze = new Gaze(0.5, 0.95);
  const stands = new Take(oldStanding);
  const along = new Follower(0.9, 1); // the hips go over the foot that stays, before the other is lifted
  const [swingR, swingL] = [new Follower(0.95, 0.35), new Follower(0.72, 0.4)];
  const [asideR, asideL] = [new Follower(0.8, 0.5), new Follower(1.25, 0.5)]; // and the arms after those, each in its own time
  const [twist, sways, bows] = [new Follower(0.32, 1), new Follower(0.3, 1), new Follower(0.34, 1)];
  let heard = SAID.n;
  let due = -1; // seconds until he takes it
  let on = 0; // 0 where he belongs, 1 half a step nearer
  let ahead = 0;

  function pose(m: Moment): void {
    const { dt } = m;
    company.step(m);
    const { met, seen, bearing } = company;
    if (SAID.n !== heard) {
      heard = SAID.n;
      if (due < 0) due = 0.9 + 0.7 * hash2(SEED, heard, 9);
    }
    if (due >= 0) {
      due -= dt;
      if (due < 0) on = 1 - on;
    }
    ahead = on * HALF_A_STEP;
    rounds.step(dt, !tread.still);
    const { t, r, at, n } = rounds;
    const does = (what: Round['does'], rise = 1.3, fall = 1.5): number => (r.does === what ? at * hold(t, r.at, r.until, rise, fall) : 0);
    const stance: Stance = { R: [-0.155, 0.0 + ahead, -0.24], L: [0.16, 0.035 + ahead, 0.27] };
    const legs = tread.plan(f, stance, dt, 0.4);
    const w = (seed: number, pace = 1): number => life.w(seed, pace);
    life.step(dt, 0.95);
    const b = life.breath;
    const lt = toAndFro(life.time * 0.55 + 7, stands.seconds);
    const [lh, ll, lc] = [stands.life('hips', lt), stands.life('lean', lt), stands.life('chest', lt)];

    const hands = r.does === 'hands' ? at * hold(t, r.at + 0.3, r.until + 0.15, 1.7, 1.5) : 0;
    const other = sways.step(does('weight') * (n % 2 ? 1 : -1), dt);
    f.body.position.set(legs.x + 0.13 * legs.over + 0.055 * other + 0.7 * lh[0], 0.875 - 0.02 * Math.abs(legs.swing) - 0.006 * Math.abs(other) + 0.3 * lh[1], along.step(legs.bears - 0.05 * Math.abs(legs.over), dt) + 0.6 * lh[2] + 0.006 * w(25, 0.4));
    f.body.rotation.set(0.02 + 0.5 * ll[0], legs.yaw + 0.05 * hands + 0.016 * w(26, 0.45), 0.03 * legs.over - 0.035 * other + 0.6 * ll[2], 'YXZ');
    const listens = does('listens');
    f.torso.rotation.set(0.15 + 0.17 * bows.step(r.does === 'hands' ? at * hold(t, r.at - 0.9, r.until - 0.3, 1.5, 1.6) : 0, dt) + 0.6 * lc[0] - 0.022 * b, twist.step(0.07 * legs.over + (met ? clamp(bearing, -0.25, 0.25) * hold(seen, 1.2, 9, 1.5, 3) : 0) + 0.06 * w(4, 0.15), dt), 0.05 * other + 0.6 * lc[2], 'YXZ');
    tread.stand(f, m.ground);

    // He looks at the floor. Something may be heard from the case, and then his head is a little to one side; at whoever comes he does not look, or hardly.
    const glance = met ? hold(seen, 1.6, 4.4, 1, 1.4) : 0;
    gaze.angles(f, mix(0.12 * w(5, 0.14), clamp(bearing, -0.8, 0.8), 0.6 * glance), 0.3 + 0.24 * hands - 0.2 * glance - 0.14 * listens + 0.012 * b, dt, { tilt: 0.16 * listens * (n % 2 ? 1 : -1) + 0.03 * w(6, 0.2) });

    const { x, z } = f.body.position;
    const arm = (s: number): Hand => ({
      at: V(x + s * (0.385 + 0.008 * w(8 + s, 0.3)), 0.815 + 0.004 * b, z + 0.09),
      fingers: V(-s * 0.05, -1, 0.14),
      palm: V(-s * 0.72, 0, 0.3),
      elbow: V(s * 0.6, -0.2, -0.9),
    });
    const [R, L] = [arm(-1), arm(1)];
    R.at.add(V(Math.min(0, asideR.step(x, dt) - x), 0, 0.6 * (swingR.step(z, dt) - z)));
    L.at.add(V(Math.max(0, asideL.step(x, dt) - x), 0, 0.6 * (swingL.step(z, dt) - z)));
    // (and where they hang they stir, the one and the other, each in its own time)
    R.at.add(V(0, 0.006 * w(21, 0.22), 0.02 * w(22, 0.17)));
    L.at.add(V(0, 0.006 * w(23, 0.19), 0.02 * w(24, 0.21)));
    // His hands, which he looks at now and then: one in the other, the back of it, and the palm.
    const turned = hold(t, r.at + 2.2, r.until - 0.6, 1, 1);
    const early = r.does === 'hands' ? at * hold(t, r.at - 0.9, r.until + 0.45, 1.45, 1.9) : 0;
    goes(L, hands, { at: V(x + 0.085, 1.08, z + 0.36), fingers: V(-0.85, 0.02, 0.5), palm: V(0, 1, -0.25), elbow: V(0.75, -0.75, -0.1) });
    goes(R, early, { at: V(x - 0.1, 1.15, z + 0.37), fingers: V(0.75, -0.05, 0.6), palm: V(0.1, mix(-0.9, 0.35, turned), mix(-0.3, -0.9, turned)), elbow: V(-0.75, -0.7, -0.1) });
    for (const [side, h, k] of [['R', R, early], ['L', L, hands]] as readonly (readonly ['R' | 'L', Hand, number])[]) {
      reach(f, side, h, dt);
      open(f, side, mix(-0.75, -1.35, k) + 0.12 * w(side === 'R' ? 11 : 12, 0.25));
    }
  }
  return { pose: (m) => partWay(f, m.k, () => pose(m)) };
}

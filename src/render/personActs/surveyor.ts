/**
 * The surveyor at his instrument (2026-12-29; docs/those_who_wait/surveyor.md 3), five paces beyond the blasted well: he bends to it and turns the screw by a hair; he waves somebody to the
 * left who is not there; he writes it down, and turns back a page to compare it; he warms his hands; and every second time, for as long as one might look out of a train, he looks at the
 * well. Eighty seconds or so, and never twice the same length. Spoken with he finishes his line, looks up on the last word, and is delighted; he comes round to whoever it is on his own
 * feet, and draws in the air what he is talking of. How he does each of these: careActs/surveyor.ts, where the rest of him is. Render only.
 */

import * as THREE from 'three';
import { wrapAngle } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { THEODOLITE } from '../../data/careMotion';
import { surveyorBody } from '../careActs/surveyor';
import type { CareMoment } from '../careActs/types';
import type { Figure } from '../figures';
import { INSTRUMENT, theodoliteIn } from '../theodolite';
import type { Moment, PersonAct } from './index';
import { clamp, Follower, V } from './limbs';

const SEED = 1882;

/** What a round of his is made of, in its order, and between which seconds each lasts. */
const ROUND = [['bends', 21, 26], ['waves', 14, 16.5], ['writes', 19.5, 23], ['warms', 13.6, 15.5], ['looks_well', 11, 14]] as const;
const FACES = 0.42; // radians beside his nose at which it is a comfort to him to have whoever he talks to
const AFTER = 1.7; // seconds he still stands there when one has gone, before he remembers what he was at; he turns to it sooner

/** One after the other: what he is at in turn `n` of his acts, and for how long. In every second round he does not look at the well. */
export function surveyorTurn(n: number): { is: (typeof ROUND)[number][0]; lasts: number } {
  const two = ROUND.length * 2 - 1;
  const i = n % two;
  const [is, from, to] = ROUND[i < ROUND.length ? i : i - ROUND.length]!;
  return { is, lasts: from + (to - from) * hash2(SEED, n, 0) };
}

export function surveyor(f: Figure): PersonAct {
  const body = surveyorBody(f);
  const site = new THREE.Group();
  f.root.add(site);
  let stands = false;
  const speaks = new Follower(0.9, 1);
  let [n, t, talked, alone, began] = [0, 0, 0, 99, 0];
  let turn = surveyorTurn(0);
  let was = 0; // how far he was at it
  const said: CareMoment = { time: 0, dt: 0, speed: 0, is: null, since: 0, began: 0, me: null, with: null, hand: null };

  return {
    site,
    pose(m: Moment): void {
      const round = wrapAngle(m.home - f.root.rotation.y);
      site.position.set(Math.sin(round) * THEODOLITE.ahead, 0, Math.cos(round) * THEODOLITE.ahead).divide(f.root.scale);
      site.scale.set(1 / f.root.scale.x, 1 / f.root.scale.y, 1 / f.root.scale.z);
      site.rotation.y = round;
      site.visible = !INSTRUMENT.built;
      if (!stands && site.visible) { // (its legs are set where the ground is, which is known only once he stands there)
        const [s, c] = [Math.sin(round), Math.cos(round)];
        theodoliteIn(f, site, (x, z) => m.ground?.(x * c + (z + THEODOLITE.ahead) * s, (z + THEODOLITE.ahead) * c - x * s) ?? 0);
        stands = true;
      }
      if (Number.isNaN(speaks.at)) speaks.at = 0;
      if (m.spoken) {
        if (alone > AFTER) [talked, began] = [0, began + 1];
        alone = 0;
        talked += m.dt;
      } else alone += m.dt;
      const talks = m.spoken || (talked > 0 && alone <= AFTER);
      if (talks) {
        speaks.step(m.spoken && m.lines > 0 && m.since < 5 ? 1 : 0, m.dt);
        const to = m.me ? Math.atan2(m.me.x, m.me.z) : 0;
        if (alone > 0.4) body.told.round = round;
        else if (talked > 0.7) body.told.round = to - Math.sign(to) * Math.min(Math.abs(to), FACES);
      } else {
        if (talked > 0) [talked, t, n, began] = [0, 0, n - (n % ROUND.length) + (turn.is === 'looks_well' ? ROUND.length : 0), began + 1];
        body.told.round = round;
        t += m.dt;
        if (t >= turn.lasts) [t, n, began] = [0, n + 1, began + 1];
        turn = surveyorTurn(n);
      }
      body.told.well = m.at(0, 0, 0.2);
      body.told.speaks = clamp(speaks.at);
      const goes = m.k < was - 1e-4; // (somebody has him by the arm: he leaves it standing)
      was = m.k;
      Object.assign(said, { time: m.time, dt: m.dt, ground: m.ground, is: goes ? null : talks ? 'talks' : turn.is, since: talks ? talked : t, began, me: m.me ? V(m.me.x, m.me.y, m.me.z) : null });
      if (!body.led(m.time)) body.pose(said);
    },
  };
}

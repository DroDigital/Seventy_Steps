/**
 * What the acts of a care's scene have in common (render/careActs/): a word of the systems' is a move told pose to pose (posture.ts `Score`), begun from wherever the body is, held where it
 * ends and kept alive there; whoever is low gets up before their own walk has them back; and every one of them answers to a hand (answer.ts). An act gives the moves and what lives in
 * them. Render only.
 */

import type { Figure } from '../figures';
import { toward } from '../personActs/blend';
import { armsForget, clamp, ease } from '../personActs/limbs';
import { Life } from '../personActs/life';
import { Answer, type Free } from './answer';
import { Prints } from './prints';
import { footed, Mover, newPosture, readPosture, turnFrom, writePosture, type Posture, type Score } from './posture';
import type { CareAct, CareMoment } from './types';

export type Stance = 'stands' | 'sits' | 'lies' | 'low';

export interface Told {
  score: Score;
  ends: Stance;
  /** Seconds they are given to come to it from what they were at; where they were at its end already, only that. */
  within?: number;
  /** Seconds into the move they come in at, by how they were (one who sits already does not sit down again). */
  from?: Partial<Record<Stance, number>>;
  free?: Partial<Free>;
  /** What lives in it: laid on the pose `t` seconds in. */
  lives?: (p: Posture, t: number, m: CareMoment) => void;
  /** What they go on to by themselves when it is over. */
  then?: string;
  /** Once it is over they are their own again, though the word still stands (he has his hat on, and goes). */
  leaves?: boolean;
  /** They go as they go, and this is laid on it: `score` tells only how long it is until it is all there, `lives` the whole of what is seen. */
  over?: boolean;
  /** They stand through it: a sole that is down stays down, and goes after the body in a step (prints.ts). */
  steps?: boolean;
}

const FREE: Free = { R: true, L: true, torso: 1, legs: true };

const TAKES_OVER = 0.3; // seconds

export class Played implements CareAct {
  readonly life = new Life();
  /** What they are at, how long, and how they are when it is over. */
  is: string | null = null;
  t = 0;
  stance: Stance = 'stands';
  private began = -1;
  private asked: string | null = null;
  private readonly to = newPosture();
  private readonly mover = new Mover();
  private readonly answer = new Answer();
  private readonly prints = new Prints();
  private active = false;
  private much = 0; // 0 to 1: how far their joints are this act's

  /** `rises`: the move by which one who is low gets up, and `kneels` the one by which he does off his knees. `after`: asked once the figure is set (what they hold is laid in their hands). */
  constructor(readonly f: Figure, private readonly moves: Readonly<Record<string, Told>>, private readonly o: { rises?: string; kneels?: string; breath?: number; after?: (m: CareMoment, k: number) => void } = {}) {}

  private begin(is: string | null): void {
    const move = is ? this.moves[is] : undefined;
    const at = move?.from?.[this.stance];
    this.is = move ? is : null;
    this.t = move && at !== undefined ? (at < 0 ? move.score.long : at) : 0;
    this.mover.change(move ? (move.within ?? 0.6) : 0.8);
    if (!move?.steps) this.prints.forget();
  }

  pose(m: CareMoment): number {
    const { f } = this;
    this.life.step(m.dt, this.o.breath ?? 1.5);
    if (m.is !== this.asked || (m.is && m.began !== this.began)) {
      [this.asked, this.began] = [m.is, m.began];
      if (m.is || this.is) this.begin(m.is ?? (this.stance !== 'stands' && this.o.rises ? (this.stance === 'low' && this.o.kneels) || this.o.rises : null));
    }
    const wants = this.is !== null || !!m.hand || this.answer.much > 0.002;
    const over = !wants && this.mover.rest <= 0;
    this.much = clamp(this.much + (over ? -m.dt : m.dt) / TAKES_OVER);
    if (over && this.much <= 0) {
      if (this.active) (this.active = false), this.mover.forget(), armsForget(f);
      this.o.after?.(m, 0);
      return 0;
    }
    if (!this.active) {
      this.active = true;
      armsForget(f);
      this.mover.forget();
      this.mover.step(readPosture(f, this.to), m.dt, f.root); // (from how they are now)
    }
    let move = this.is ? this.moves[this.is] : undefined;
    if (move) {
      this.t += m.dt;
      if (this.t >= move.score.long) {
        this.stance = move.ends;
        if (move.then) (this.begin(move.then), (move = this.moves[this.is!]));
        else if (move.leaves) (this.begin(null), (move = undefined));
        else if (this.is === this.o.rises || this.is === this.o.kneels) (this.begin(null), (move = undefined));
      }
    }
    const legs = (!!move && !move.over) || this.mover.rest > 0;
    if (move?.over) {
      readPosture(f, this.to);
      move.lives?.(this.to, this.t, m);
    } else if (move) {
      move.score.at(this.t, this.to);
      move.lives?.(this.to, this.t, m);
      if (this.t > 0.4) { // (nobody's weight lies quite still)
        this.to.body.multiply(turnFrom(0.8 * this.life.w(4.3, 1.1), 0.6 * this.life.w(6.1, 0.9), 0.7 * this.life.w(2.6, 1)));
        this.to.hips.x += 0.004 * this.life.w(3.4, 0.8);
      }
      if (move.steps) this.prints.step(this.to, f.root, m.dt, f.ankle);
      if (m.ground) for (const s of ['R', 'L'] as const) this.to.foot[s].ankle.y += m.ground(this.to.foot[s].ankle.x * f.root.scale.x, this.to.foot[s].ankle.z * f.root.scale.z) / f.root.scale.y;
      if (move.steps || (move.ends !== 'low' && this.to.hips.y > 0.55)) footed(f, this.to);
    } else readPosture(f, this.to);
    this.answer.step(f, this.to, m, { ...FREE, legs, ...move?.free });
    this.mover.step(this.to, m.dt, f.root);
    toward(f, ease(this.much), () => writePosture(f, this.to, m.dt, legs)); // (an arm that hangs all but straight has its elbow round another way in everybody's pose: it is led over)
    this.o.after?.(m, 1);
    return move ? 1 : Math.max(this.mover.rest, Math.min(1, this.answer.much));
  }
}

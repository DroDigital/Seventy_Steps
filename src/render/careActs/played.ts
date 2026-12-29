/**
 * What the acts of a care's scene have in common (render/careActs/): a word of the systems' is a move told pose to pose (posture.ts `Score`), begun from wherever the body is, held where it
 * ends and kept alive there; whoever is low gets up before their own walk has them back; and every one of them answers to a hand (answer.ts). An act gives the moves and what lives in
 * them. Render only.
 */

import type { Figure } from '../figures';
import { armsForget } from '../personActs/limbs';
import { Life } from '../personActs/life';
import { Answer, type Free } from './answer';
import { Mover, newPosture, readPosture, writePosture, type Posture, type Score } from './posture';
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
}

const FREE: Free = { R: true, L: true, torso: 1, legs: true };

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
  private active = false;

  /** `rises`: the move by which one who is low gets up. `after`: asked once the figure is set (what they hold is laid in their hands). */
  constructor(readonly f: Figure, private readonly moves: Readonly<Record<string, Told>>, private readonly o: { rises?: string; breath?: number; after?: (m: CareMoment, k: number) => void } = {}) {}

  private begin(is: string | null): void {
    const move = is ? this.moves[is] : undefined;
    const at = move?.from?.[this.stance];
    this.is = move ? is : null;
    this.t = move && at !== undefined ? (at < 0 ? move.score.long : at) : 0;
    this.mover.change(move ? (move.within ?? 0.6) : 0.8);
  }

  pose(m: CareMoment): number {
    const { f } = this;
    this.life.step(m.dt, this.o.breath ?? 1.5);
    if (m.is !== this.asked || (m.is && m.began !== this.began)) {
      [this.asked, this.began] = [m.is, m.began];
      if (m.is || this.is) this.begin(m.is ?? (this.stance !== 'stands' && this.o.rises ? this.o.rises : null));
    }
    const wants = this.is !== null || !!m.hand || this.answer.much > 0.002;
    if (!wants && this.mover.rest <= 0) {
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
        else if (this.is === this.o.rises) (this.begin(null), (move = undefined));
      }
    }
    const legs = !!move || this.mover.rest > 0;
    if (move) {
      move.score.at(this.t, this.to);
      move.lives?.(this.to, this.t, m);
      if (m.ground) for (const s of ['R', 'L'] as const) this.to.foot[s].ankle.y += m.ground(this.to.foot[s].ankle.x, this.to.foot[s].ankle.z) * 1;
    } else readPosture(f, this.to);
    this.answer.step(f, this.to, m, { ...FREE, legs, ...move?.free });
    this.mover.step(this.to, m.dt, f.root);
    writePosture(f, this.to, m.dt, legs);
    this.o.after?.(m, 1);
    return move ? 1 : Math.max(this.mover.rest, Math.min(1, this.answer.much));
  }
}

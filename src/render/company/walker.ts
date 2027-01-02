/**
 * One small four-footed body on its way (2027-01-02; docs/OUTSIDENESS.md 8.4): told where to go, how fast and what to do there, it gets up before it walks, turns as a cat turns, goes at a
 * walk, a trot or a gallop with its feet at the pace of the ground, goes round what stands in its way, up on a wall and along it, sits down, looks at what it is told to look at. What it is
 * about is kitten.ts's. Nothing is ever set down anywhere but out of sight. Render only.
 */

import { wrapAngle, type V3 } from '../../core/geom';
import type { KittenBuild } from '../../data/kitten';
import type { Game } from '../../systems/components';
import { strideRate } from '../models/lifeActs';
import { ClipPlay } from '../models/clipPlay';
import { createGaze, follow, gape, lookPose, type Neck } from '../models/lifeGaze';
import { leanPose, type LentBody, type LentKind } from '../models/lentBodies';
import { footAt, HZ, wayTo, type Ledge } from './footing';

export type Pause = 'sit' | 'stand' | 'lie' | 'lick' | 'arched';
/** What is played through once. */
export type Deed = 'arch' | 'give' | 'pat' | 'trip';

const WAYS = [0, 0.35, -0.35, 0.75, -0.75, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3] as const;
const GATHER = 7; // m/s² it gains or loses pace at
const STRIDES = ['walk', 'trot', 'gallop'] as const;
const QUICK = { walk: 1.75, trot: 1.8 } as const; // times its clip's own pace past which it goes over to the next gait
const GRAVITY = 9.8;

interface Jump { from: V3; to: V3; t: number; takes: number; high: number }

export class Walker {
  x = 0;
  y = 0;
  z = 0;
  yaw = 0;
  pace = 0;
  seen = 1;
  pause: Pause = 'sit';
  /** What it looks at; none: ahead of itself, and about. */
  eyes: V3 | null = null;
  /** The way it is to face where it stops. */
  face: number | null = null;
  stuck = 0;
  on: { ledge: Ledge; at: number } | null = null;
  cried = -Infinity;
  private goal: { x: number; z: number; pace: number; near: number } | null = null;
  private along: { to: number; pace: number } | null = null;
  private jump: Jump | null = null;
  private deed: Deed | null = null;
  private way = 0;
  private look = 0;
  private slope = 0;
  private gait: (typeof STRIDES)[number] = 'walk';
  private trips = Infinity;
  private tripping = false;
  private rate = 1; // how fast its clip goes now
  private lay = 0; // seconds it is yet about getting up from lying
  private readonly play: ClipPlay;
  private readonly gaze = createGaze();

  constructor(private readonly g: Game, readonly kind: LentKind, private readonly neck: Neck, readonly build: KittenBuild, readonly body: LentBody) {
    this.play = new ClipPlay(kind.model);
  }

  /** How tall it stands. */
  get tall(): number { return this.kind.model.height * this.build.size; }
  get moving(): boolean { return !!this.goal || !!this.along || !!this.jump || this.pace > 0.05; }
  get busy(): boolean { return !!this.jump || !!this.deed; }
  get doing(): Deed | null { return this.deed; }
  get frame(): number { return this.play.frame; }
  get inAir(): boolean { return !!this.jump; }
  /** Settled in what it does where it stopped. */
  get settled(): boolean { return !this.moving && !this.deed && this.play.name === this.pause; }

  /** Set down, out of sight. */
  put(at: V3, yaw: number): void {
    [this.x, this.y, this.z, this.yaw, this.pace, this.slope] = [at.x, at.y, at.z, yaw, 0, 0];
    [this.goal, this.along, this.jump, this.deed, this.on, this.stuck, this.face] = [null, null, null, null, null, 0, null];
    this.play.clear();
  }

  go(x: number, z: number, pace: number, near = 0.2): void {
    if (this.on || this.jump) return;
    if (!this.goal && this.build.trips > (this.body.seed * 97 + this.look) % 1) this.trips = 0.5 + ((this.body.seed * 31 + this.look) % 1) * 1.6;
    this.goal = { x, z, pace, near };
    this.face = null;
  }

  stay(pause: Pause, face: number | null = null): void {
    this.goal = this.along = null;
    this.pause = pause;
    this.face = face;
  }

  act(deed: Deed): void {
    this.goal = null;
    this.deed = deed;
    this.play.play(deed, 0.16);
  }

  /** Over to `to`, in one leap. */
  leap(to: V3, high = 0.18, takes?: number): void {
    const from = { x: this.x, y: this.y, z: this.z };
    const d = Math.hypot(to.x - from.x, to.z - from.z);
    const up = Math.max(0, to.y - from.y) + high;
    const t = takes ?? Math.max(0.24, Math.sqrt((2 * up) / GRAVITY) + Math.sqrt((2 * (up - (to.y - from.y))) / GRAVITY));
    this.jump = { from, to, t: 0, takes: t, high: takes ? high : up };
    if (d > 0.05) this.yaw = Math.atan2(to.x - from.x, to.z - from.z);
    [this.goal, this.along, this.deed, this.on, this.face] = [null, null, null, null, null];
  }

  /** Where `ledge` is nearest to it, of its two ends. */
  endOf(ledge: Ledge): number {
    const last = ledge.pts.length - 1;
    const d = (k: number): number => Math.hypot(ledge.pts[k]!.x - this.x, ledge.pts[k]!.z - this.z);
    return d(0) < d(last) ? 1 : last - 1;
  }

  /** Up on `ledge`, at its point `at`. */
  mount(ledge: Ledge, at = this.endOf(ledge)): void {
    this.leap(ledge.pts[at]!, 0.12);
    this.on = { ledge, at };
  }

  /** Along the wall's top to its point `to`. */
  walkOn(to: number, pace: number): void {
    if (!this.on || this.jump) return;
    this.along = { to: Math.max(0, Math.min(this.on.ledge.pts.length - 1, to)), pace };
    this.face = null;
  }

  private turnTo(yaw: number, dt: number): boolean {
    const off = wrapAngle(yaw - this.yaw);
    if (Math.abs(off) < 0.06) return true;
    if (this.up()) return false;
    const rate = Math.sign(off) * Math.min(3.4, Math.abs(off) * 5 + 0.5);
    this.yaw = wrapAngle(this.yaw + Math.max(-Math.abs(off), Math.min(Math.abs(off), rate * dt)));
    const clip = this.play.clipOf('turn');
    this.play.play('turn', 0.14);
    this.rate = clip ? (rate * clip.frames) / (HZ * clip.stride) : 1;
    return false;
  }

  /** On its feet before it goes: whether it is still getting up. */
  private up(): boolean {
    const n = this.play.name;
    if (n === 'up') return !this.play.done;
    if (n === 'sit' || n === 'lick' || n === 'down' || n === 'pat') return this.play.play('up', 0.12), true;
    if (n === 'lie') return this.play.play('stand', 0.45), true;
    return n === 'stand' && this.lay > 0;
  }

  /** Which way it can go on, nearest to the way it would. */
  private steer(want: number, far: number): number | null {
    const at = { x: this.x, y: this.y, z: this.z };
    const probe = Math.min(1.1, far);
    for (const off of WAYS) {
      const a = want + off;
      if (wayTo(this.g, at, at.x + Math.sin(a) * probe, at.z + Math.cos(a) * probe)) return a;
    }
    return null;
  }

  private walk(dt: number, want: number, pace: number, left: number): void {
    const off = wrapAngle(want - this.yaw);
    if (this.pace < 0.06 && Math.abs(off) > 1.1) return void this.turnTo(want, dt);
    if (this.pace < 0.06 && this.up()) return;
    const ease = Math.max(0.3, Math.cos(Math.min(1.25, Math.abs(off))));
    const to = Math.min(pace * ease, Math.sqrt(2 * GATHER * Math.max(0.004, left)));
    this.pace += Math.max(-GATHER * dt, Math.min(GATHER * dt, to - this.pace));
    const round = Math.max(1.6, Math.min(7, this.pace / (0.45 * this.build.size + 0.06)));
    this.yaw = wrapAngle(this.yaw + Math.max(-round * dt, Math.min(round * dt, off)));
    this.stride();
  }

  private stride(): void {
    const own = (name: string): number => ((this.play.clipOf(name)?.stride ?? 1) * HZ * this.build.size) / (this.play.clipOf(name)?.frames ?? 30);
    const i = STRIDES.indexOf(this.gait);
    if (i < 2 && this.pace > own(this.gait) * QUICK[this.gait as 'walk' | 'trot']) this.gait = STRIDES[i + 1]!;
    else if (i > 0 && this.pace < own(STRIDES[i - 1]!) * QUICK[STRIDES[i - 1] as 'walk' | 'trot'] * 0.8) this.gait = STRIDES[i - 1]!;
    this.play.play(this.gait, 0.14);
    this.rate = Math.min(this.gait === 'gallop' ? 2.5 : 3, strideRate(this.play, this.gait, this.pace, this.build.size));
  }

  private halt(dt: number): boolean {
    if (this.pace <= 0.06) return (this.pace = 0), true;
    this.pace = Math.max(0, this.pace - GATHER * 1.3 * dt);
    this.stride();
    return false;
  }

  private rest(dt: number): void {
    if (this.face !== null && !this.turnTo(this.face, dt)) return;
    this.face = null;
    const n = this.play.name;
    const { pause, play } = this;
    if (pause === 'arched') return void (n !== 'arched' && play.play('arched', 0.1));
    if (pause === 'stand') return void (!this.up() && play.play('stand', 0.25));
    if (n === pause) return;
    if (n !== 'down' && n !== 'sit' && n !== 'lick' && n !== 'pat') return play.play('down', 0.18);
    if (n !== 'down' || play.done) play.play(pause, pause === 'lie' ? 0.7 : 0.25);
  }

  private fly(dt: number): void {
    const j = this.jump!;
    j.t = Math.min(1, j.t + dt / j.takes);
    const k = j.t;
    const dy = j.to.y - j.from.y;
    [this.x, this.z] = [j.from.x + (j.to.x - j.from.x) * k, j.from.z + (j.to.z - j.from.z) * k];
    // thrown from the one height so that it passes `high` over where it began, and is at the other at the end
    const [a, v] = [-2 * (2 * j.high - dy + 2 * Math.sqrt(Math.max(0, j.high * (j.high - dy)))), 2 * (j.high + Math.sqrt(Math.max(0, j.high * (j.high - dy))))];
    this.y = j.from.y + v * k + (a * k * k) / 2;
    const along = Math.hypot(j.to.x - j.from.x, j.to.z - j.from.z);
    this.slope = Math.atan2(v + a * k, Math.max(0.35, along)) * 0.55;
    this.play.play('gallop', 0.08, 3);
    this.play.frame = 2 + 11 * k; // (one bound of its gallop: off its hind feet, drawn out, down on its fore)
    this.rate = 0;
    if (k >= 1) {
      this.jump = null;
      this.pace = Math.min(2, along / j.takes);
      if (this.on) this.pace = 0.3;
    }
  }

  private ground(dt: number): void {
    const { goal } = this;
    if (!goal) return void (this.halt(dt) && this.rest(dt));
    const [dx, dz] = [goal.x - this.x, goal.z - this.z];
    const d = Math.hypot(dx, dz);
    if (d < goal.near + 0.02) return void (this.goal = null);
    this.look -= dt;
    if (this.look <= 0) {
      this.look = 0.12;
      const way = this.steer(Math.atan2(dx, dz), d);
      this.stuck = way === null ? this.stuck + 0.12 : Math.max(0, this.stuck - 0.06);
      if (way !== null) this.way = way;
    }
    this.trips -= dt;
    if (this.trips <= 0 && this.pace > 0.2 && this.gait !== 'gallop') {
      this.trips = Infinity;
      this.tripping = true;
      return this.act('trip');
    }
    this.walk(dt, this.way, goal.pace, d - goal.near);
    const [x, z] = [this.x + Math.sin(this.yaw) * this.pace * dt, this.z + Math.cos(this.yaw) * this.pace * dt];
    if (footAt(this.g, x, z, 0.07) === null && footAt(this.g, this.x, this.z, 0.07) !== null) [this.pace, this.look, this.stuck] = [this.pace * 0.5, 0, this.stuck + dt];
    else [this.x, this.z] = [x, z];
  }

  private ledge(dt: number): void {
    const on = this.on!;
    const { pts } = on.ledge;
    if (!this.along) return void (this.halt(dt) && this.rest(dt));
    const dir = Math.sign(this.along.to - on.at);
    const next = pts[Math.max(0, Math.min(pts.length - 1, dir > 0 ? Math.floor(on.at + 1e-6) + 1 : Math.ceil(on.at - 1e-6) - 1))]!;
    const long = Math.hypot(pts[1]!.x - pts[0]!.x, pts[1]!.z - pts[0]!.z) || 0.25;
    const left = Math.abs(this.along.to - on.at) * long;
    if (left < 0.03) return void (this.along = null);
    this.walk(dt, Math.atan2(next.x - this.x, next.z - this.z), this.along.pace, left);
    on.at += (dir * this.pace * Math.max(0, Math.cos(wrapAngle(Math.atan2(next.x - this.x, next.z - this.z) - this.yaw))) * dt) / long;
    const i = Math.max(0, Math.min(pts.length - 2, Math.floor(on.at)));
    const f = on.at - i;
    const [a, b] = [pts[i]!, pts[i + 1]!];
    [this.x, this.z] = [a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f];
  }

  /** The height under it, its own steps evened out. */
  private stand(dt: number): void {
    let y: number;
    if (this.on) {
      const { pts } = this.on.ledge;
      const i = Math.max(0, Math.min(pts.length - 2, Math.floor(this.on.at)));
      y = pts[i]!.y + (pts[i + 1]!.y - pts[i]!.y) * Math.max(0, Math.min(1, this.on.at - i));
    } else y = this.g.world.ground(this.x, this.z);
    this.y += (y - this.y) * Math.min(1, dt * 18);
    const r = 0.3 * this.build.size;
    const at = (k: number): number => (this.on ? this.y : this.g.world.ground(this.x + Math.sin(this.yaw) * r * k, this.z + Math.cos(this.yaw) * r * k));
    this.slope += (Math.atan2(at(1) - at(-1), 2 * r) - this.slope) * Math.min(1, dt * 9);
  }

  step(dt: number): void {
    this.rate = 1;
    this.lay = Math.max(0, this.lay - dt);
    const was = this.play.name;
    if (this.jump) this.fly(dt);
    else {
      if (this.deed) {
        if (this.tripping && this.pace > 0) {
          this.pace = Math.max(0, this.pace - 3 * dt);
          [this.x, this.z] = [this.x + Math.sin(this.yaw) * this.pace * dt, this.z + Math.cos(this.yaw) * this.pace * dt];
        } else this.pace = 0;
        if (this.play.done || this.play.name !== this.deed) [this.deed, this.tripping] = [null, false];
      } else if (this.on) this.ledge(dt);
      else this.ground(dt);
      this.stand(dt);
    }
    if (was === 'lie' && this.play.name === 'stand') this.lay = 0.6;
  }

  /** Posed, and given to its batch. */
  draw(dt: number, t: number): void {
    const { pose, model } = this.kind;
    this.play.step(dt, this.rate, pose);
    let at: { yaw: number; pitch: number } | undefined;
    const e = this.eyes;
    if (e && !this.deed && this.pause !== 'lick' && !this.jump) {
      const d = Math.hypot(e.x - this.x, e.z - this.z);
      if (d > 0.2) at = { yaw: wrapAngle(Math.atan2(e.x - this.x, e.z - this.z) - this.yaw), pitch: Math.atan2(e.y - this.y - this.tall * 0.8, d) - this.slope };
    }
    follow(this.gaze, at, { most: 1.3, jerks: false }, dt, t, this.body.seed);
    lookPose(model, this.neck, pose, this.gaze, this.play.name);
    const cry = (t - this.cried) / 0.7;
    if (cry >= 0 && cry < 1) gape(this.neck, pose, Math.sin(Math.PI * Math.sqrt(cry)));
    if (Math.abs(this.slope) > 1e-3) leanPose(pose, this.slope, 0);
    this.kind.put(this.body, { x: this.x, y: this.y, z: this.z, yaw: this.yaw, scale: this.build.size }, this.seen, dt, t);
  }
}

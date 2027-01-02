/**
 * The tall man (2027-01-02; docs/THE_TALL_MAN.md "How he stands and moves"): he stands with his hands folded, one glove over the other, and is very nearly still. About twice a minute his
 * weight goes over from the one leg to the other. Whoever comes up to him he turns to with his head first, then his shoulders, and his feet last. He offers his hand open, as high as the
 * other's and no nearer; he bows by an inch; he looks at his chain, on which there is a key and no watch, and is mildly sorry; he points, once, with the whole arm, without hurry, and it
 * stays; he bends down to somebody's ear with his hands behind him. He never touches anybody. He does not blink, and his mouth does not move. Whatever is thrown at him he looks at first
 * where it fell, and then at whoever did it.
 * What he is at is told him by `HIS` (hisCue.ts: render/tallManShown.ts writes it, by the line that is up); the rest he goes through by himself. How a move is told: careActs/posture.ts. Render only.
 */

import * as THREE from 'three';
import { wrapAngle } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { Played, type Told } from '../careActs/played';
import { Score, SIDES, turnFrom, type FootKey, type HandKey, type Key, type Posture } from '../careActs/posture';
import type { CareMoment } from '../careActs/types';
import type { Figure } from '../figures';
import { hisThings } from '../tallManFigure';
import { HIS, type HisCue } from './hisCue';
import type { Moment, PersonAct } from './index';
import { clamp, Follower, hold, ramp, V } from './limbs';

const SEED = 1928;
const SEES = 6.5; // metres at which he turns to one (data/tallManTuning.ts HIS_MANNERS.turns)
const WALKS = 0.18; // metres a second from which he is walking

/* How he holds himself. From his waist: x to his left, y up, z ahead. */

const foot = (x: number, z: number, out: number, y = 0.079): FootKey => ({ at: [x, y, z], knee: [Math.sign(out) * 0.1, 0.1, 1], turn: [0, out, 0] });
const FEET = { footR: foot(-0.105, 0.012, -9), footL: foot(0.105, -0.012, 9) };
/** One glove over the other, before him and low. */
const UNDER: HandKey = { at: [0.0, 0.02, 0.305], fingers: [0.8, -0.58, 0.02], palm: [0.12, 0.1, -1], elbow: [-1, -0.3, -0.2], curl: -0.85 };
const OVER: HandKey = { at: [0.012, 0.027, 0.345], fingers: [-0.8, -0.58, 0.02], palm: [-0.12, 0.1, -1], elbow: [1, -0.3, -0.2], curl: -0.75 };
const OFFERED: HandKey = { at: [-0.1, 0.2, 0.5], fingers: [0.14, 0.03, 1], palm: [0.1, 1, -0.06], elbow: [-0.45, -1, -0.2], curl: -1.25 };
const AWAY: HandKey = { at: [-0.19, 0.17, 0.36], fingers: [0.35, -0.15, 0.9], palm: [0.75, 0.5, -0.35], elbow: [-0.7, -1, -0.3], curl: -0.8 }; // (on its way there, or back)
const ALONE: HandKey = { ...OVER, at: [0.03, 0.03, 0.315], palm: [-0.1, 0.05, -1] }; // the left, when the other has left it
const BACK_R: HandKey = { at: [0.02, 0.085, -0.2], fingers: [0.75, -0.65, -0.05], palm: [0, 0.1, -1], elbow: [-1, 0, -0.3], curl: -0.7 };
const BACK_L: HandKey = { at: [-0.01, 0.095, -0.165], fingers: [-0.75, -0.65, -0.05], palm: [0, 0.1, -1], elbow: [1, 0, -0.3], curl: -0.7 };
const SIDE = (s: 1 | -1): HandKey => ({ at: [s * 0.315, -0.03, 0.05], fingers: [-s * 0.04, -1, 0.12], palm: [-s, 0, 0.1], elbow: [s * 0.6, 0.1, -1], curl: -0.6 });
const UPRIGHT = { hips: [0, 0.914, 0] as const, body: [0, 0, 0] as const, torso: [-1, 0, 0] as const, head: [2, 0, 0] as const };
const STAND: Key = { t: 0, ...UPRIGHT, R: UNDER, L: OVER, ...FEET };

const stands = new Score([STAND]);
/** The left is let be; the right goes out as one offers a glove to be taken, and turns up as it comes. */
const offers = new Score([
  STAND,
  { t: 0.3, head: [4, 0, 0], L: OVER, R: UNDER },
  { t: 0.55, R: { ...UNDER, at: [-0.07, 0.03, 0.3] } },
  { t: 1.0, R: AWAY, L: ALONE, torso: [0, 0, 0] },
  { ...STAND, t: 1.85, hips: [-0.012, 0.912, 0.022], body: [2, 0, 0], torso: [3, 3, 0], head: [-1, 0, 0], R: OFFERED, L: ALONE },
]);
/** As far as a tall man goes to be civil: the head, then the back, and up again the other way about. */
const bow = (deep: number, out: boolean): Score => new Score([
  out ? { ...STAND, hips: [-0.012, 0.912, 0.022], body: [2, 0, 0], torso: [3, 3, 0], R: OFFERED, L: ALONE } : STAND,
  { t: 0.15, head: [2, 0, 0], hips: [0, 0.913, 0.005] },
  ...(out ? [{ t: 0.5, R: AWAY, L: ALONE }, { t: 1.15, R: { ...UNDER, at: [-0.08, 0.035, 0.305] } }] as Key[] : []),
  { t: 0.62, head: [5 + 7 * deep, 0, 0] },
  { t: 0.85, hips: [0, 0.91, -0.012 * deep], body: [2.4 * deep, 0, 0], torso: [1 + 7 * deep, 0, 0] },
  { t: 1.2, head: [5 + 8 * deep, 0, 0], body: [2.4 * deep, 0, 0], torso: [1 + 7.4 * deep, 0, 0] },
  { t: 1.75, L: OVER, R: UNDER, head: [4 + 5 * deep, 0, 0] },
  { ...STAND, t: 2.5 },
]);
/** The key lies on his fingers, held off from the coat; he looks for what ought to be beside it. */
const ON_CHAIN: HandKey = { at: [0.014, 0.293, 0.285], fingers: [0.93, 0.22, -0.05], palm: [-0.1, 0.72, -0.68], elbow: [-1, -0.6, -0.2], curl: -0.95 };
const chain = new Score([
  STAND,
  { t: 0.3, head: [10, 2, 0], R: UNDER, L: OVER },
  { t: 0.8, R: { at: [-0.12, 0.2, 0.31], fingers: [0.85, 0.3, 0.2], palm: [0.1, 0.4, -0.9], elbow: [-1, -0.7, -0.3], curl: -0.85 }, L: ALONE },
  { t: 1.35, R: { ...ON_CHAIN, at: [0.004, 0.27, 0.29] }, head: [24, 3, 0], torso: [2, 0, 0] },
  { t: 1.7, R: ON_CHAIN },
  { t: 2.9, head: [25, 4, 3], R: ON_CHAIN },
  { t: 3.5, head: [1, 0, 5], R: ON_CHAIN, torso: [0, 0, 0] }, // he is mildly sorry
  { t: 4.3, head: [2, 0, 5], R: ON_CHAIN },
  { t: 4.9, R: { at: [-0.1, 0.18, 0.3], fingers: [0.85, 0.1, 0.2], palm: [0.1, 0.3, -0.9], elbow: [-1, -0.7, -0.3], curl: -0.85 }, L: ALONE },
  { ...STAND, t: 5.6 },
]);
const points = new Score([
  STAND,
  { t: 0.45, head: [3, 0, 0], R: UNDER, L: OVER },
  { t: 1.1, R: { at: [-0.3, 0.22, 0.3], fingers: [0.1, 0.1, 1], palm: [0.5, -0.8, 0], elbow: [-0.9, -0.8, -0.3], curl: -0.45 }, L: ALONE },
  { ...STAND, t: 2.1, R: { at: [-0.3, 0.42, 0.5], fingers: [0, 0, 1], palm: [0.25, -1, 0], elbow: [-0.6, -1, -0.2], curl: 0.1 }, L: ALONE, torso: [0, -6, 0], hips: [-0.02, 0.913, 0.01] },
]);
/** His hands go behind him, each round its own side. */
const ready = new Score([
  STAND,
  { t: 0.3, head: [6, 0, 0], R: UNDER, L: OVER },
  { t: 0.65, R: SIDE(-1), L: SIDE(1) },
  { t: 0.95, R: { ...BACK_R, at: [-0.25, 0.03, -0.2] }, L: { ...BACK_L, at: [0.25, 0.03, -0.18] } },
  { ...STAND, t: 1.25, R: BACK_R, L: BACK_L },
]);
/** Both hands behind him, so that there is no mistaking it; then from the hips, and the head aside at the end. */
const ear = new Score([
  { ...STAND, R: BACK_R, L: BACK_L },
  { t: 0.3, torso: [2, 0, 0], body: [0, 0, 0], hips: [0, 0.914, 0], head: [5, 0, 0], R: BACK_R, L: BACK_L },
  { t: 1.3, hips: [0, 0.9, -0.05], body: [13, 0, 0], torso: [22, 4, 5], head: [-10, -12, 9] },
  { t: 3.7, hips: [0, 0.9, -0.05], body: [13.5, 0, 0], torso: [23, 4, 5], head: [-9, -14, 10], R: BACK_R, L: BACK_L },
  { t: 4.7, hips: [0, 0.914, 0], body: [0, 0, 0], torso: [1, 0, 0], head: [3, 0, 0], R: BACK_R, L: BACK_L },
  { t: 5.0, R: { ...BACK_R, at: [-0.25, 0.03, -0.2] }, L: { ...BACK_L, at: [0.25, 0.03, -0.18] } },
  { t: 5.35, R: SIDE(-1), L: SIDE(1) },
  { ...STAND, t: 6.1 },
]);
/** His left sleeve is turned to what light there is; the other glove takes the wet off it, once. */
const SLEEVE: HandKey = { at: [0.03, 0.3, 0.33], fingers: [-0.85, 0.3, 0.3], palm: [0.05, -0.75, -0.65], elbow: [1, -0.75, 0], curl: -0.6 };
const WIPE = (x: number): HandKey => ({ at: [x, 0.325 - 0.35 * (x - 0.06), 0.335 - 0.25 * (x - 0.06)], fingers: [0.72, 0.1, 0.5], palm: [0.15, -0.85, -0.45], elbow: [-1, -0.5, 0], curl: -0.8 });
const sleeve = new Score([
  STAND,
  { t: 0.5, head: [9, 6, 0], L: OVER, R: UNDER },
  { t: 1.3, L: SLEEVE, head: [20, 9, 0], R: { ...UNDER, at: [-0.02, 0.025, 0.305] } },
  { t: 2.3, head: [22, 10, -2], R: { at: [-0.08, 0.3, 0.33], fingers: [0.8, 0.2, 0.4], palm: [0.15, -0.6, -0.7], elbow: [-1, -0.6, -0.1], curl: -0.8 } },
  { t: 2.7, R: WIPE(0.07), L: SLEEVE },
  { t: 3.5, R: WIPE(0.19), L: SLEEVE, head: [22, 13, -2] },
  { t: 4.0, R: { at: [0.02, 0.26, 0.37], fingers: [0.7, -0.1, 0.5], palm: [0.15, -0.6, -0.7], elbow: [-1, -0.6, -0.1], curl: -0.8 } },
  { t: 4.6, head: [8, 3, 0], R: UNDER, L: { ...SLEEVE, at: [0.06, 0.2, 0.33] } },
  { ...STAND, t: 5.5 },
]);
/** The hands stay where they are: somebody has thrown something at him. */
const struck = new Score([
  STAND,
  { t: 0.1, torso: [-4, 5, 0], head: [-3, 0, 0], hips: [0, 0.913, -0.012] },
  { t: 0.42, torso: [1, 1, 0], head: [6, 0, 0], hips: [0, 0.914, 0] },
  { ...STAND, t: 0.9 },
]);

const BEHIND = 1.25; // seconds before both hands are behind him
const HEARD = { from: 1.1, to: 3.5 } as const; // seconds into it: for two of them the world has no sound
const LOOKS = { from: 11, every: 43, long: 5.6 } as const; // seconds: between the things he does by himself

export class HisBody {
  readonly act: Played;
  private readonly heads = new Follower(0.95, 1);
  private readonly nods = new Follower(0.95, 1);
  private readonly shoulders = new Follower(0.5, 1);
  private readonly turned = new Follower(0.47, 1, true);
  private readonly lifts = new Follower(1.6, 0.8);
  /** Where he turns to, from how he is set down. */
  round = 0;
  private cue: HisCue = HIS;

  constructor(readonly f: Figure) {
    const wait = (): number => this.act.life.time;
    const standing = (lives: NonNullable<Told['lives']>, much = 1): Told['lives'] => (p, t, m) => {
      this.breathes(p);
      this.weight(p, wait(), much * ramp(t, 1, 3));
      lives(p, t, m);
      this.about(p, m.dt);
    };
    const move = (score: Score, lives: NonNullable<Told['lives']> = () => undefined, more: Partial<Told> = {}): Told => ({ score, ends: 'stands', steps: true, within: 0.7, lives: standing(lives), ...more });
    this.act = new Played(f, {
      stands: move(stands, (p, _t, m) => this.heeds(p, m, 1)),
      offers: move(offers, (p, t, m) => this.heeds(p, m, 1 - 0.35 * hold(t, 0.1, 1.6, 0.3, 0.6))),
      thanks: move(bow(1, true), (p, t, m) => this.heeds(p, m, 1 - hold(t, 0.1, 2.1, 0.4, 0.6)), { then: 'stands', within: 0.35 }),
      declined: move(bow(0.45, true), (p, t, m) => this.heeds(p, m, 1 - 0.6 * hold(t, 0.1, 2.1, 0.4, 0.6)), { then: 'stands', within: 0.35 }),
      chain: move(chain, (p, t, m) => this.heeds(p, m, 1 - hold(t, 0, 3.6, 0.4, 0.6)), { then: 'stands' }),
      points: move(points, (p, t, m) => this.pointsAt(p, t, m)),
      ear: move(ear, (p, t, m) => {
        const down = hold(t, 0.3, 4.7, 0.95, 0.95);
        this.heeds(p, m, 1 - down);
        this.beside(p, m, down);
        this.backed(p, ramp(t, 0, 0.3) * (1 - ramp(t, 4.3, 4.7)));
      }, { then: 'stands' }),
      ready: move(ready, (p, _t, m) => this.heeds(p, m, 1)),
      sleeve: move(sleeve, (p, t, m) => this.heeds(p, m, 1 - hold(t, 0, 5.2, 0.6, 0.7)), { then: 'stands', within: 0.9 }),
      window: move(stands, (p, t, m) => {
        const on = hold(t, 0, 4.8, 1.1, 1.1);
        this.heeds(p, m, 1 - on);
        const w = this.cue.window && this.own(this.cue.window);
        if (w) this.looks(p, this.unturned(w), on, 1.1);
      }),
      struck: move(struck, (p, t, m) => {
        const fell = this.cue.at && this.own(this.cue.at);
        const on = ramp(t, 0.12, 0.5) * (1 - ramp(t, 1.0, 1.55));
        this.heeds(p, m, ramp(t, 1.0, 1.6));
        if (fell) this.looks(p, this.unturned(fell), on, 1.1);
      }, { within: 0.16 }),
      walks: { score: stands, over: true, ends: 'stands', within: 0.9, lives: (p, t, m) => { this.walks(p, t); this.about(p, m.dt); } },
    });
  }

  /** A point of the world, in his own frame. */
  private own(at: THREE.Vector3): THREE.Vector3 {
    return this.f.root.worldToLocal(at.clone());
  }
  private unturned(v: THREE.Vector3): THREE.Vector3 {
    return v.clone().applyAxisAngle(V(0, 1, 0), -(this.turned.at || 0));
  }
  private ribs(p: Posture): THREE.Quaternion {
    return p.body.clone().multiply(p.torso);
  }

  /** A breath lifts his shoulders a little, and that is all that is seen of it. */
  private breathes(p: Posture): void {
    const b = this.act.life.breath;
    p.torso.multiply(turnFrom(-0.95 * b, 0, 0));
    p.head.multiply(turnFrom(0.8 * b, 0, 0));
    for (const s of SIDES) p.hand[s].at.y += 0.003 * b;
  }

  /** His weight is on the one leg or on the other, and goes over about twice a minute. */
  private weight(p: Posture, t: number, much: number): void {
    const n = Math.floor(t / 27);
    const at = 9 + 11 * hash2(SEED, n, 0); // (when in each of them)
    const was = n % 2 ? 1 : -1;
    const over = (was - 2 * was * ramp(t - n * 27, at, at + 2.3)) * much;
    p.hips.x += 0.026 * over;
    p.hips.y -= 0.004 * (1 - over * over);
    p.body.multiply(turnFrom(0, 1.5 * over, -1.7 * over));
    p.torso.multiply(turnFrom(0, -1.5 * over, 2.6 * over));
    p.head.multiply(turnFrom(0, 0, -0.9 * over));
  }

  /** His head, turned so that he looks at a point of his frame, no farther round than `most`. */
  private looks(p: Posture, at: THREE.Vector3, k: number, most: number): void {
    const [yaw, pitch] = this.wayTo(p, at, most);
    p.head.slerp(turnFrom(pitch * 57.3, yaw * 57.3, 0), clamp(k));
  }
  private wayTo(p: Posture, at: THREE.Vector3, most: number): [number, number] {
    const ribs = this.ribs(p);
    const eyes = V(0, 0.79, 0.05).applyQuaternion(ribs).add(p.hips);
    const to = at.clone().sub(eyes).applyQuaternion(ribs.invert());
    return [clamp(Math.atan2(to.x, to.z), -most, most), clamp(-Math.atan2(to.y, Math.hypot(to.x, to.z)), -0.5, 0.6)];
  }

  /** He looks at one: the head comes first, the shoulders after it, and his feet last (`about`). */
  private heeds(p: Posture, m: CareMoment, k: number): void {
    const sees = m.me !== null && Math.hypot(m.me.x, m.me.z) * this.f.root.scale.x < SEES;
    const to = sees ? this.unturned(m.me!) : V(0, 1.6, 4);
    const all = Math.atan2(to.x, to.z);
    p.torso.multiply(turnFrom(0, 57.3 * k * this.shoulders.step(clamp(0.42 * all, -0.45, 0.45), m.dt), 0));
    const [yaw, pitch] = this.wayTo(p, to, 1.15);
    const [y, x] = [this.heads.step(yaw, m.dt), this.nods.step(pitch, m.dt)];
    p.head.slerp(turnFrom(57.3 * x + 2, 57.3 * y, 0), clamp(k));
  }

  /** The whole of him goes round where he stands; the feet go after it by steps (prints.ts). */
  private about(p: Posture, dt: number): void {
    if (Number.isNaN(this.turned.at)) this.turned.at = 0;
    const a = this.turned.step(this.round, dt);
    if (Math.abs(a) < 1e-3) return;
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a);
    p.hips.applyQuaternion(q);
    p.body.premultiply(q);
    for (const s of SIDES) {
      for (const k of ['at', 'fingers', 'palm', 'elbow'] as const) p.hand[s][k].applyQuaternion(q);
      p.foot[s].ankle.applyQuaternion(q);
      p.foot[s].knee.applyQuaternion(q);
      p.foot[s].turn.premultiply(q);
    }
  }

  /** From the shoulder, and along the whole of the arm. What it is at he looks at as it comes up, and then at whoever is to write. */
  private pointsAt(p: Posture, t: number, m: CareMoment): void {
    const on = ramp(t, 1.0, 2.2);
    this.heeds(p, m, 1 - hold(t, 0.3, 3.4, 0.6, 0.9));
    const at = this.cue.at && this.unturned(this.own(this.cue.at));
    if (!at) return;
    this.looks(p, at, hold(t, 0.3, 3.4, 0.6, 0.9), 1.2);
    const ribs = this.ribs(p);
    const shoulder = V(-0.169, 0.565, 0).applyQuaternion(ribs).add(p.hips);
    const way = at.clone().sub(shoulder).normalize();
    const h = p.hand.R;
    h.at.lerp(shoulder.addScaledVector(way, 0.645), on);
    h.fingers.lerp(way, on).normalize();
    h.palm.lerp(V(0.25, -1, 0).addScaledVector(way, 0), on).normalize();
    h.elbow.lerp(V(-0.5, -1, 0), on).normalize();
  }

  /** His mouth by one's ear, and a hand's breadth from it. */
  private beside(p: Posture, m: CareMoment, k: number): void {
    if (!m.me || k <= 0) return;
    const me = this.unturned(m.me);
    const over = this.ribs(p);
    const mouth = V(0, 0.1, 0.11).applyQuaternion(over.clone().multiply(p.head)).add(V(0, 0.64, 0).applyQuaternion(over)).add(p.hips);
    const goal = me.clone().add(V(-0.2, 0, -0.16));
    const lacks = goal.sub(mouth);
    p.hips.x += clamp(lacks.x, -0.05, 0.05) * k;
    p.torso.premultiply(turnFrom(clamp(-lacks.y * 50, -10, 16) * k, 0, 0));
  }

  /** Both hands lie in the small of his back, however he bends. */
  private backed(p: Posture, k: number): void {
    const over = this.ribs(p);
    for (const [s, key] of [['R', BACK_R], ['L', BACK_L]] as const) {
      const h = p.hand[s];
      h.at.lerp(V(...key.at).applyQuaternion(over).add(p.hips), k);
      h.fingers.lerp(V(...key.fingers).applyQuaternion(over), k).normalize();
      h.palm.lerp(V(...key.palm).applyQuaternion(over), k).normalize();
      h.elbow.lerp(V(...key.elbow!).applyQuaternion(over), k).normalize();
    }
  }

  /** He goes as one goes who is not expected anywhere: his hands behind him. */
  private walks(p: Posture, t: number): void {
    const over = this.ribs(p);
    const k = ramp(t, 0, 1.1);
    const by = Math.sin(Math.PI * k);
    for (const s of SIDES) {
      const [side, key]: [1 | -1, HandKey] = s === 'R' ? [-1, BACK_R] : [1, BACK_L];
      const h = p.hand[s];
      const goal = V(...key.at);
      goal.x += side * 0.3 * by; // (round his side, and not through it)
      h.at.lerp(goal.applyQuaternion(over).add(p.hips), k);
      h.fingers.lerp(V(...key.fingers).applyQuaternion(over), k).normalize();
      h.palm.lerp(V(...key.palm).applyQuaternion(over), k).normalize();
      h.elbow.lerp(V(...key.elbow!).applyQuaternion(over), k).normalize();
      h.curl += (key.curl! - h.curl) * k;
    }
    p.torso.multiply(turnFrom(-1 * k, 0, 0));
    p.head.slerp(turnFrom(3, 0, 0), 0.8 * k);
  }

  pose(m: CareMoment, cue: HisCue): void {
    this.cue = cue;
    this.act.pose(m);
    const { f } = this;
    const { is, t } = this.act;
    const point = is === 'points' ? ramp(t, 1.0, 1.7) : 0;
    if (f.skin?.hands) f.skin.hands.R.point = point;
    const things = hisThings(f);
    if (things) { // the key lies on his fingers, and swings when it is let go; else it hangs, and goes a little with him
      const lies = is === 'chain' ? hold(t, 1.3, 4.45, 0.4, 0.2) : 0;
      if (Number.isNaN(this.lifts.at)) this.lifts.at = 0;
      things.key.rotation.x = -1.05 * this.lifts.step(lies, m.dt) - f.torso.rotation.x * 0.7;
      things.key.rotation.z = -0.03 * Math.sin(this.act.life.time * 1.3) - 0.5 * f.body.rotation.z;
    }
    if (f.skin) f.skin.blink = 0;
    cue.hush = is === 'ear' ? hold(t, HEARD.from, HEARD.to, 0.3, 0.45) : 0;
  }
}

export function tallMan(f: Figure): PersonAct {
  const body = new HisBody(f);
  const said: CareMoment = { time: 0, dt: 0, speed: 0, is: null, since: 0, began: 0, me: null, with: null, hand: null };
  const was = new THREE.Vector3(NaN);
  let [pace, seen, idle, own, began] = [0, HIS.n, 0, '' as string, 0];
  let now: string = 'stands';
  let behind = 0; // seconds since he began to put his hands behind him
  return {
    pose(m: Moment): void {
      const at = f.root.position;
      const went = Number.isNaN(was.x) || m.dt <= 0 ? 0 : Math.hypot(at.x - was.x, at.z - was.z) / m.dt;
      was.copy(at);
      pace += (Math.min(went, 4) - pace) * (1 - Math.exp(-m.dt * 9));
      const turn = m.me && Math.hypot(m.me.x, m.me.z) * f.root.scale.x < SEES ? Math.atan2(m.me.x, m.me.z) : wrapAngle(m.home - f.root.rotation.y);
      if (Math.abs(wrapAngle(turn - body.round)) > 0.38 || m.spoken) body.round = turn;
      // what he does by himself, while nobody speaks with him
      idle = m.spoken || HIS.is ? 0 : idle + m.dt;
      const u = idle - LOOKS.from;
      const k = Math.floor(u / LOOKS.every);
      own = u > 0 && HIS.by && u - k * LOOKS.every < LOOKS.long ? (HIS.by === 'window' && !HIS.window ? 'sleeve' : HIS.by) : '';
      let is = pace > WALKS ? 'walks' : (HIS.is ?? (own || 'stands'));
      behind = is === 'walks' || (is === 'ear' && now !== 'ear') ? behind + m.dt : 0;
      if (is === 'ear' && now !== 'ear' && behind < BEHIND) is = 'ready'; // (his hands go behind him first)
      if (is !== now || HIS.n !== seen) {
        [now, seen] = [is, HIS.n];
        began++;
      }
      if (is === 'walks' && HIS.is !== 'ear') body.round = 0; // (he faces the way he goes; but not the step that he comes nearer by)
      if (is === 'points' && HIS.at) { // the page is before him or to his right, and he turned to whoever is to write as far as that lets him
        const p = f.root.worldToLocal(HIS.at.clone());
        const to = Math.atan2(p.x, p.z);
        body.round = to + clamp(wrapAngle(turn - to), -0.1, 1.3);
      }
      Object.assign(said, { time: m.time, dt: m.dt, speed: pace, ground: m.ground, is, began, me: m.me });
      body.pose(said, HIS);
    },
  };
}

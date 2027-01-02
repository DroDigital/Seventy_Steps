/**
 * How somebody goes down a winding stair in their sleep (2027-01-02, asked for: "avoid stiffness in characters", "many movements in the intro are robotlike"; it was worked out in descent.ts, where they
 * lunged from the middle of one broad step to the middle of the next and hung behind their own feet). Slowly, near its inner side. A foot is put down close to the edge of its step, toes first and the leg all
 * but straight; the heel follows as the weight comes on to it; over that foot the body is carried level, and then its knee gives and lets them down to the next. The hips go with the leg that reaches, the
 * shoulders against them, and the head stays as it is. Everything is a function of how many steps they have gone, so a film can be begun anywhere. Render only.
 */

import * as THREE from 'three';
import type { Actor } from './filmCast';
import { over, reach } from './filmMotion';
import { bend } from './filmPoses';
import { ankleOver, plant } from './filmReach';
import { treadEdge, type Well } from './wellStair';

/** Of a step's time, one foot coming down a whole number of steps on, the other on those between: */
const GAIT = {
  both: 0.3, // how long both feet are down
  flat: [0.1, 0.4], // the heel follows the toes: from when, to when
  rises: 0.72, // when the heel of the foot that bears them comes up
  over: 0.84, // of a foot's way: by then it is over the next step, and feels down for it
} as const;
const HEEL = { lands: 0.46, swings: 0.46, leaves: 0.5 }; // radians it is up: as the toes touch, on the way (it hangs from its ankle: flatter, it grazed the edge of the step it goes past), and as they leave
const LIFTS = 0.032; // metres a foot is over the straight way down between two steps, at the most
const WIDE = 0.062; // metres from the line they walk on to a foot
const SHOE = 0.205; // metres from the ankle to the toes
const BALL = 0.105; // ...and to where a bare foot bends (bareFeet.ts)
const BACK = 0.066; // ...and back to where a heel ends
const SHORT = 0.02; // metres the toes stay from the edge of a step where there is room for that...
const CLEAR = 0.015; // ...and the heel from the stone of the step behind it always: near the well a step is no deeper than a long foot, and that stands out over its edge
const AHEAD = { mean: 0.035, sways: 0.075 }; // steps the hips are before the middle of their two feet; and they linger behind as a foot feels for its step, and go on to it when it stands
const HIGH = { mean: 0.02, over: 0.016 }; // metres the hips are over where they stand on a floor as a foot comes down (its step is below, and its heel is up), and over an even way as they go over it
const BENT = 0.985; // of a leg's length: what is left of a knee's bend when it is straightest
const TICKS = 48; // moments of a step at which that is asked
const QUIET = 8; // of those, before and after: over so long the hips give way to it, and nobody drops on to a step

const near = (x: number): number => Math.min(1, Math.max(0, x));
/** From 0 to 1 as a foot goes forward: it is on its way already as its toes leave, and there before they touch. */
const swung = (q: number): number => {
  const k = near(q / GAIT.over);
  return k * k * (3 - 2 * k) + 0.35 * k * (1 - k) * (1 - k);
};
/** And down: most of the way with that, and the last of it slowly. */
const FEELS = 0.16; // of a step's height, and a little over the stone: what is left to feel for
const lowered = (q: number): number => (1 - FEELS) * reach((q - 0.1) / (GAIT.over - 0.1)) + FEELS * reach((q - GAIT.over * 0.8) / (1 - GAIT.over * 0.8));
/** -1 as the right foot comes down, 1 as the left does; and 1 as they stand over the right, -1 over the left. */
const reaching = (u: number): number => Math.sin(Math.PI * (u - 0.5));
const bearing = (u: number): number => Math.cos(Math.PI * (u - 0.58));

export interface Going {
  /** Lays their place, their hips, their back and both legs as they are `u` steps down; the right foot comes down on the even ones. The neck is bent so that the head looks `down` by so much, radians. */
  go(u: number, down: number): void;
  /** Metres they are before or behind an even pace there: what is carried steadily is kept from that. */
  before(u: number): number;
}

/** Somebody of `size` on the line `line` metres from the middle of the well. */
export function goesDown(a: Actor, w: Well, size: number, line: number): Going {
  const { f, place } = a;
  const each = (2 * Math.PI) / w.round;
  const own = f.root.scale; // (how they are built: lean or broad)
  const long = size * own.z; // ...and so are their feet
  const edge = treadEdge(w);
  const stands = Math.max(Math.asin((edge - SHORT * size - SHOE * long) / line), Math.asin((edge + CLEAR + BACK * long) / (line - WIDE - 0.02)) - each) / each; // where on its step an ankle is
  const mean = (u: number): number => u + stands - 0.5 + AHEAD.mean;
  const ahead = (u: number): number => -AHEAD.sways * Math.sin(2 * Math.PI * (u + 0.02)) * (1 - 0.18 * Math.cos(2 * Math.PI * (u + 0.02)));
  const at = new THREE.Vector3();
  /** A place `u` steps on, `r` metres from the middle, in the well's own frame. */
  const on = (u: number, r: number): THREE.Vector3 => at.set(Math.cos(each * u) * r, 0, Math.sin(each * u) * r);

  /** Where one foot is `u` steps down, in their own frame, how far it is turned and how far its heel is up. */
  const foot = (u: number, side: 'R' | 'L'): { to: THREE.Vector3; out: number; heel: number } => {
    const [odd, s] = side === 'L' ? [1, 1] : [0, -1];
    const j = Math.floor((u - odd) / 2) * 2 + odd; // the step it came down on last
    const q = near((u - (j + 1 + GAIT.both)) / (1 - GAIT.both)); // on its way to the next but one
    const gone = j + 2 * swung(q);
    const down = w.rise * (j + 2 * lowered(q)) - LIFTS * over(near(q / GAIT.over) * (1.2 - 0.2 * near(q / GAIT.over)));
    const heel = q > 0
      ? HEEL.leaves + (HEEL.lands - HEEL.leaves) * q - ((HEEL.leaves + HEEL.lands) / 2 - HEEL.swings) * over(q)
      : Math.max(HEEL.lands * (1 - reach((u - j - GAIT.flat[0]) / (GAIT.flat[1] - GAIT.flat[0]))), HEEL.leaves * near((u - j - GAIT.rises) / (1 + GAIT.both - GAIT.rises)) ** 2);
    on(gone + stands, line + s * WIDE * Math.min(1, size * 1.1));
    at.y = w.top - down;
    const to = f.root.worldToLocal(place.parent!.localToWorld(at)).clone(); // (in the frame they are built in, as `plant` takes it: in that of their place the feet of whoever is broad or lean went with them over the stone)
    const out = 0.08 + s * (-each * gone - place.rotation.y); // (it stays as it was put, while they turn with the stair)
    const rolls = (h: number): number => (f.toeR ? BALL : SHOE) * (1 - Math.cos(h)) + f.ankle * Math.sin(h); // (it goes up over its toes, which stay where they are)
    const before = q > 0 ? rolls(HEEL.leaves) + (rolls(HEEL.lands) - rolls(HEEL.leaves)) * q : rolls(heel);
    to.x += Math.sin(s * out) * before;
    to.z += Math.cos(out) * before;
    return { to, out, heel };
  };

  /** Puts them where they are `u` steps on, their hips on an even way down; and says where their feet are then. */
  const stood = (u: number): readonly (readonly ['R' | 'L', ReturnType<typeof foot>])[] => {
    const s = mean(u) + ahead(u);
    place.position.copy(on(s, line)).setY(w.top - w.rise * u);
    place.rotation.set(0, -each * s, 0);
    place.scale.setScalar(size);
    place.updateWorldMatrix(true, false);
    f.root.position.set(0, 0, 0);
    f.root.rotation.set(0, 0, 0);
    f.root.updateWorldMatrix(true, false);
    const over = Math.sin(Math.PI * u) ** 2;
    f.body.position.set(-0.03 * bearing(u), f.hip + (HIGH.mean + HIGH.over * over) / (size * own.y), 0);
    return (['R', 'L'] as const).map((side) => [side, foot(u, side)] as const);
  };

  /** How high the hips may be, `u` steps on, for both feet to be where they are. */
  const reaches = (u: number): number => {
    const most = BENT * (f.kneeR.position.length() + f.footR.position.length());
    return stood(u).reduce((least, [side, { to, heel }]) => {
      const leg = side === 'R' ? f.legR : f.legL;
      const [dx, dz] = [to.x - f.body.position.x - leg.position.x, to.z - f.body.position.z - leg.position.z];
      return Math.min(least, to.y + ankleOver(f, heel) - leg.position.y + Math.sqrt(Math.max(1e-4, most * most - dx * dx - dz * dz)));
    }, f.body.position.y);
  };

  /** The way of the hips over two steps: nowhere higher than the legs reach from, and quiet: of the lowest they must be about each moment, the mean about it. */
  const borne = (): Float32Array => {
    const all = Array.from({ length: 2 * TICKS }, (_, i) => reaches(i / TICKS));
    const about = Array.from({ length: 2 * QUIET + 1 }, (_, j) => j - QUIET);
    const low = all.map((_, i) => Math.min(...about.map((j) => all[(i + j + all.length) % all.length])));
    const share = about.map((j) => 1 + Math.cos((Math.PI * j) / (QUIET + 1)));
    const whole = share.reduce((sum, x) => sum + x, 0);
    return Float32Array.from(low, (_, i) => about.reduce((sum, j, n) => sum + share[n] * low[(i + j + low.length) % low.length], 0) / whole);
  };
  /** That way `u` steps on, as a smooth curve through its moments. */
  const along = (hips: Float32Array, u: number): number => {
    const x = (((u % 2) + 2) % 2) * TICKS;
    const i = Math.floor(x);
    const k = x - i;
    const [p, q, r, s] = [-1, 0, 1, 2].map((j) => hips[(i + j + hips.length) % hips.length]);
    return ((1 - k) ** 3 * p + (3 * k ** 3 - 6 * k * k + 4) * q + (-3 * k ** 3 + 3 * k * k + 3 * k + 1) * r + k ** 3 * s) / 6;
  };

  let hips: Float32Array | undefined;
  return {
    before: (u) => ahead(u) * each * line,
    go(u, down) {
      hips ??= borne();
      const feet = stood(u);
      f.body.position.y = along(hips, u);
      const [to, by] = [reaching(u), bearing(u)];
      const gives = 0.5 - 0.5 * Math.cos(2 * Math.PI * (u - 0.3)); // 1 as a knee lets them down: they lean to it a little
      const [low, back] = [0.05 + 0.015 * gives, 0.085 + 0.02 * gives];
      bend(f.body, [low, -0.06 * to, -0.05 * to - 0.015 * by]); // (the hip of the leg that reaches goes down and forward with it)
      bend(f.torso, [back, 0.085 * to, 0.062 * to + 0.045 * by]);
      bend(f.head, [down - low - back, -0.025 * to, -0.012 * to - 0.03 * by]);
      for (const [side, { to: there, out, heel }] of feet) plant(a, side, there.x, there.y, there.z, out, heel);
    },
  };
}

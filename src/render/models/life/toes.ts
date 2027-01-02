/**
 * The toes of what goes in the air and stands on the ground (docs/BOSS_MOTION.md; 2026-12-28): "large footprints made up of five circular
 * toe marks". Each has a mind of its own. One that stands is where it was set down, whatever the body does over it, leaning, breathing or
 * coming slowly round; when it is drawn too far out, or round, it is lifted and set right while the others stand. As the wind takes the
 * body up they peel off the ground, draw together, and hang and trail after it with their ends down; and as it is let down they reach for
 * the ground one after another, before the weight comes on them. Nothing of one that is in the air is ever at the ground. It has to be told
 * where the body has them hang (`stand`, all of it laid), and writes the toes' own bones. Pure numbers, no Three.js; nothing is allocated a
 * frame.
 */

import { TOES } from '../../../data/motion/airTuning';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { sprung, type Borne } from './borne';
import { lifted } from './clear';
import { drift, smooth } from './drift';
import type { Went } from './pace';
import { putBone, turnOf, vectorOf, type Stand } from './stand';

const DEG = Math.PI / 180;
const SOLE = 0.06; // of the height: skin no higher than this is of a toe's sole...
const POINTS = 12; // ...and so many points round it tell where that is...
const RINGS = [1, 0.3] as const; // ...at its rim, and further in

enum Is { standing, aloft, reaching }

/** What the toes have to know of the body. */
export interface Treads {
  borne: Borne;
  went: Went;
  time: number; // its own clock, seconds
  dt: number;
  root: number; // the time its size takes, against a man's
  strike: number; // how near it is to a strike, 0 to 1
  idle: boolean; // it is about no move of its own
  amount: number; // how much of this there is: none of one that has fallen dead
  fresh: boolean; // it was put somewhere else
}

export interface Toes {
  /** A toe is drawn out further than it reaches: the body cannot stay down. */
  readonly drawn: boolean;
  /** How many of them stand. */
  readonly down: number;
  lay(pose: Pose, clipStand: Stand, stand: Stand, on: Treads): void;
}

/** The skin of each toe's sole, off its joint at rest: the points of it furthest out each way, three numbers each. */
function solesOf(model: CreatureModel, toes: readonly number[], round: number): Float32Array[] {
  const { pos, verts, bones, weights } = model.lods[0];
  const ways = toes.map((b) => Math.atan2(model.bones[b].at[0], model.bones[b].at[2]) + round);
  const count = POINTS * RINGS.length;
  const furthest = toes.map(() => new Float32Array(count).fill(-Infinity));
  const points = toes.map(() => new Float32Array(count * 3));
  for (let v = 0; v < verts; v++) {
    const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
    if (y > SOLE * model.height) continue;
    let i = weights[v * 4] > 200 ? toes.indexOf(bones[v * 4]) : -1;
    if (i < 0) { // (it hangs on several: the nearest round the ring)
      const way = Math.atan2(x, z);
      i = 0;
      ways.forEach((w, k) => {
        if (Math.cos(way - w) > Math.cos(way - ways[i])) i = k;
      });
    }
    const at = model.bones[toes[i]].at;
    const [dx, dy, dz] = [x - at[0], y - at[1], z - at[2]];
    for (let k = 0; k < count; k++) {
      const a = (2 * Math.PI * k) / POINTS;
      const far = RINGS[Math.floor(k / POINTS)] * (dx * Math.sin(a) + dz * Math.cos(a)) - 2 * dy; // (out that way, and low)
      if (far <= furthest[i][k]) continue;
      furthest[i][k] = far;
      points[i].set([dx, dy, dz], k * 3);
    }
  }
  return points.map((p, i) => p.slice(0, Number.isFinite(furthest[i][0]) ? undefined : 0));
}

/** The toes of `model` that `which` names, hung from `body`; null: it has none. `round`: how far round from its bone the middle of a toe is, radians. */
export function createToes(model: CreatureModel, which: RegExp, body: number, round: number): Toes | null {
  const { bones, height } = model;
  const list = bones.flatMap((b, i) => (which.test(b.name) ? [i] : []));
  const n = list.length;
  if (n < 2 || body < 0) return null;
  const soles = solesOf(model, list, round);
  const rest = list.map((b) => bones[b].at);
  const out = rest.map(([x, , z]): readonly [left: number, ahead: number] => {
    const far = Math.hypot(x, z) || 1;
    return [x / far, z / far];
  });
  const ring = list.map((_, i) => i).sort((a, b) => Math.atan2(rest[a][0], rest[a][2]) - Math.atan2(rest[b][0], rest[b][2]));
  const place = ring.map((_, i) => ring.indexOf(i)); // where each is in the ring
  const v3 = (): Float32Array => new Float32Array(n * 3);
  const is = new Uint8Array(n).fill(Is.standing);
  const [at, turn] = [v3(), v3()]; // where each joint is, metres off the body's feet, and how it is turned: a rotation vector about the body's axes
  const [hung, off] = [v3(), v3()]; // where it hangs from, and how far off that one in the air is...
  const [vOff, vTurn] = [v3(), v3()]; // ...and how fast that and its turn change
  const [from, fromTurn, to] = [v3(), v3(), v3()]; // of one on its way down: where it was as it set out, and where it goes: aside, ahead, and round
  const freed = new Float32Array(n).fill(9); // seconds since it was let go
  const since = new Float32Array(n); // and into its way down (less than nought: until that begins)
  const [over, arch] = [new Float32Array(n).fill(1), new Float32Array(n)];
  const [q, base] = [new Float32Array(4), new Float32Array(3)];
  const one: [number, number] = [0, 0];
  let [live, drawn] = [false, false];
  let down = n;
  let borneUp = false; // the wind had it in the air when last drawn
  let stepped = 0; // seconds since a toe last took a step of its own
  let felt = 0; // and how many times one has felt for the ground
  const goes: [left: number, ahead: number] = [0, 1]; // the way it last went: the toe in front is the first down

  /** How low the lowest of toe `i`'s sole is off its joint, turned as it is. */
  const lowest = (i: number): number => {
    turnOf(q, 0, turn[i * 3], turn[i * 3 + 1], turn[i * 3 + 2]);
    const sole = soles[i];
    let low = 0;
    for (let k = 0; k < sole.length; k += 3) {
      const [x, y, z] = [sole[k], sole[k + 1], sole[k + 2]];
      const [cx, cy, cz] = [q[1] * z - q[2] * y, q[2] * x - q[0] * z, q[0] * y - q[1] * x];
      low = Math.min(low, y + 2 * (q[3] * cy + q[2] * cx - q[0] * cz));
    }
    return low;
  };

  /** Toe `i` is let go of the ground. */
  const letGo = (i: number): void => {
    const o = i * 3;
    is[i] = Is.aloft;
    freed[i] = 0;
    for (let k = 0; k < 3; k++) [off[o + k], vOff[o + k], vTurn[o + k]] = [at[o + k] - hung[o + k], 0, 0];
  };

  /** Toe `i` sets out for the ground in `soon` seconds, and is there in `takes`: to where it belongs under a body whose clip has it (`x`, `z`) aside, `ahead` of the turn to come. */
  const reach = (i: number, soon: number, takes: number, high: number, x: number, z: number, ahead: number): void => {
    const o = i * 3;
    if (is[i] === Is.standing) letGo(i);
    is[i] = Is.reaching;
    [since[i], over[i], arch[i]] = [-soon, takes, high];
    const [rx, , rz] = rest[i];
    const [c, s] = [Math.cos(ahead), Math.sin(ahead)];
    [to[o], to[o + 1], to[o + 2]] = [x + rx * c + rz * s, z + rz * c - rx * s, ahead];
    for (let k = 0; k < 3; k++) [from[o + k], fromTurn[o + k]] = [at[o + k], turn[o + k]];
  };

  /** Carries the ground's point at `o` of `v` (aside, `k` further on ahead) as it goes by under the body. */
  const passes = (v: Float32Array, o: number, k: number, went: Went, cos: number, sin: number): void => {
    const [x, z] = [v[o], v[o + k]];
    v[o] = x * cos - z * sin - went.left;
    v[o + k] = x * sin + z * cos - went.ahead;
  };

  /** Toe `i` in the air: it follows the place it hangs from (`hx`, `hy`, `hz`), left behind and swept back, and clear of the ground. */
  const hangs = (i: number, on: Treads, hx: number, hy: number, hz: number, cos: number, sin: number): void => {
    const { dt, went, root } = on;
    const o = i * 3;
    const [ux, uz] = out[i];
    freed[i] += dt;
    // the ground's hold on it, till it is off it, and the wind's after that
    const kept = TOES.trails + (1 - TOES.trails) * (1 - smooth((at[o + 1] + lowest(i)) / (TOES.peels * height)));
    const [x, z] = [at[o] * cos - at[o + 2] * sin - went.left, at[o] * sin + at[o + 2] * cos - went.ahead];
    off[o] += kept * (x - at[o] - hx + hung[o]);
    off[o + 2] += kept * (z - at[o + 2] - hz + hung[o + 2]);
    turn[o + 1] -= kept * went.yaw;
    const speed = TOES.sweeps / Math.max(dt, 1e-4) / root;
    let [back, aside] = [went.ahead * speed, -went.left * speed];
    const far = Math.hypot(back, aside) / TOES.most;
    if (far > 1e-3) [back, aside] = [(back * Math.tanh(far)) / far, (aside * Math.tanh(far)) / far];
    const tips = TOES.hangs.tips + TOES.stirs * drift((on.time * 1.9) / root, 31 + i);
    const w = TOES.back / root;
    for (let k = 0; k < 3; k++) {
      const wants = k === 1 ? base[1] : TOES.tilts * base[k] + DEG * (k ? aside - ux * tips : back + uz * tips);
      sprung(one, turn[o + k], vTurn[o + k], wants, w, TOES.damp, dt);
      [turn[o + k], vTurn[o + k]] = one;
      const goal = k === 1 ? -TOES.hangs.down : -TOES.hangs.in * (k ? uz : ux);
      sprung(one, off[o + k], vOff[o + k], goal * height, k === 1 ? TOES.lifts / root : w, k === 1 ? 0.95 : TOES.damp, dt);
      [off[o + k], vOff[o + k]] = one;
    }
    const away = Math.hypot(off[o], off[o + 2]) / (TOES.behind * height);
    if (away > 1) for (const k of [0, 2]) [off[o + k], vOff[o + k]] = [off[o + k] / away, vOff[o + k] * 0.8];
    [at[o], at[o + 1], at[o + 2]] = [hx + off[o], hy + off[o + 1], hz + off[o + 2]];
    const eases = 0.5 * TOES.clear * height;
    const short = TOES.clear * height * smooth(freed[i] / (TOES.frees * root)) - at[o + 1] - lowest(i); // (it is clear of the ground by itself, though the body is hardly up yet)
    at[o + 1] += lifted(short, eases);
  };

  /** Toe `i` on its way down to where it is to stand. */
  const lands = (i: number): void => {
    const o = i * 3;
    const u = Math.min(1, since[i] / over[i]);
    const goesOver = smooth(u / TOES.there);
    const falls = u * u;
    at[o] = from[o] + (to[o] - from[o]) * goesOver;
    at[o + 2] = from[o + 2] + (to[o + 1] - from[o + 2]) * goesOver;
    at[o + 1] = from[o + 1] + (rest[i][1] - from[o + 1]) * falls + arch[i] * Math.sin(Math.PI * u);
    const heel = arch[i] ? TOES.heels * DEG * Math.sin(Math.PI * u) : 0;
    turn[o] = fromTurn[o] * (1 - goesOver) + heel * out[i][1];
    turn[o + 1] = fromTurn[o + 1] + (to[o + 2] - fromTurn[o + 1]) * goesOver;
    turn[o + 2] = fromTurn[o + 2] * (1 - goesOver) - heel * out[i][0];
    if (arch[i]) at[o + 1] = Math.max(at[o + 1], arch[i] * TOES.whole * Math.sin(Math.PI * u) - lowest(i)); // (its end hangs, and does not drag)
    if (u >= 1) is[i] = Is.standing;
  };

  return {
    get drawn() {
      return drawn;
    },
    get down() {
      return down;
    },
    lay(pose, clipStand, stand, on) {
      const { borne, went, dt, root, amount } = on;
      const { p } = stand;
      const b = body * 3;
      const [homeX, homeZ] = [clipStand.p[b] - bones[body].at[0], clipStand.p[b + 2] - bones[body].at[2]]; // how far aside its clip has the body itself
      const rises = p[b + 1] - bones[body].at[1] - borne.high; // how far it is up, and not by the wind
      vectorOf(stand.q, body * 4, base, 0);
      if (on.fresh || !live) {
        live = true;
        is.fill(borne.up ? Is.aloft : Is.standing);
        freed.fill(9);
        for (const v of [off, vOff, vTurn, turn]) v.fill(0);
        for (let i = 0; i < n; i++) [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]] = [rest[i][0] + homeX, rest[i][1], rest[i][2] + homeZ];
      } else if (dt > 0) {
        const [cos, sin] = [Math.cos(went.yaw), Math.sin(went.yaw)];
        const far = Math.hypot(went.left, went.ahead);
        if (far > 1e-4) [goes[0], goes[1]] = [went.left / far, went.ahead / far];
        const leads = far > 1e-6 ? Math.min(TOES.carries.for / dt, (TOES.carries.most * height) / far) : 0; // how many times what it has gone in this picture its toes are set down ahead of it
        if (borneUp && !borne.up && rises < TOES.raised * height) { // let down: one toe after another, the one in front first
          const front = (i: number): number => out[i][0] * goes[0] + out[i][1] * goes[1];
          const order = ring.filter((i) => is[i] === Is.aloft).sort((i, j) => front(j) - front(i));
          order.forEach((i, k) => reach(i, (TOES.first + TOES.next * k) * root, TOES.lands * root, 0, homeX, homeZ, 0));
        }
        for (let i = 0; i < n; i++) {
          const [o, h] = [i * 3, list[i] * 3];
          if (is[i] !== Is.aloft && (borne.up || rises > TOES.raised * height)) letGo(i);
          else if (is[i] === Is.aloft && !borne.up && rises < TOES.set * height) reach(i, 0, TOES.slams * root, 0, homeX + went.left * leads, homeZ + went.ahead * leads, 0); // (its clip sets it down: on all of them at once)
          if (is[i] === Is.reaching) for (const v of [from, to]) passes(v, o, v === to ? 1 : 2, went, cos, sin);
          if (is[i] === Is.reaching) [fromTurn[o + 1], to[o + 2]] = [fromTurn[o + 1] - went.yaw, to[o + 2] - went.yaw];
          if (is[i] === Is.reaching) since[i] += dt;
          if (is[i] === Is.reaching && since[i] > 0) lands(i);
          else if (is[i] === Is.standing) {
            passes(at, o, 2, went, cos, sin);
            turn[o + 1] -= went.yaw;
          } else {
            hangs(i, on, p[h], p[h + 1], p[h + 2], cos, sin);
            if (is[i] === Is.reaching) for (let k = 0; k < 3; k++) [from[o + k], fromTurn[o + k]] = [at[o + k], turn[o + k]]; // (till its own time comes it hangs on)
          }
        }
        // one that stands too far off where it belongs is set right, while the others stand
        stepped += dt;
        down = 0;
        for (let i = 0; i < n; i++) if (is[i] === Is.standing) down++;
        if (!borne.up && stepped > TOES.apart * root && down >= n - 1 && on.strike < 0.3) {
          let [worst, most] = [-1, 1];
          for (let i = 0; i < n; i++) {
            const o = i * 3;
            const beside = ring[(place[i] + 1) % n];
            const before = ring[(place[i] + n - 1) % n];
            if (is[i] !== Is.standing || is[beside] !== Is.standing || is[before] !== Is.standing) continue;
            const wrong = Math.max(Math.hypot(at[o] - rest[i][0] - homeX, at[o + 2] - rest[i][2] - homeZ) / (TOES.steps * height), Math.abs(turn[o + 1]) / (TOES.round * DEG));
            if (wrong > most) [worst, most] = [i, wrong];
          }
          const [least, longest] = TOES.feels.every;
          const feels = worst < 0 && on.idle && stepped > (least + (longest - least) * (0.5 + 0.5 * drift(felt * 3.1, 7))) * root;
          if (feels) {
            felt++;
            worst = Math.floor(n * (0.5 + 0.499 * drift(felt * 5.7, 11)));
          }
          if (worst >= 0) {
            stepped = 0;
            const takes = (feels ? TOES.feels.over : TOES.over) * root;
            reach(worst, 0, takes, (feels ? TOES.feels.arch : TOES.arch) * height, homeX, homeZ, borne.spins * takes * TOES.leads);
          }
        }
      }
      borneUp = borne.up;
      drawn = false;
      for (let i = 0; i < n; i++) {
        const [o, t] = [i * 3, list[i]];
        for (let k = 0; k < 3; k++) hung[o + k] = p[t * 3 + k];
        if (is[i] === Is.standing && (Math.hypot(at[o] - hung[o], at[o + 2] - hung[o + 2]) > TOES.strains * height || Math.abs(turn[o + 1]) > TOES.twists * DEG)) drawn = true;
        if (amount <= 0) continue;
        for (let k = 0; k < 3; k++) p[t * 3 + k] += (at[o + k] - hung[o + k]) * amount;
        turnOf(q, 0, turn[o], turn[o + 1], turn[o + 2]);
        const r = t * 4;
        const same = q[0] * stand.q[r] + q[1] * stand.q[r + 1] + q[2] * stand.q[r + 2] + q[3] * stand.q[r + 3] < 0 ? -amount : amount;
        for (let k = 0; k < 4; k++) stand.q[r + k] += same * q[k] - amount * stand.q[r + k];
        putBone(model, pose, stand, t);
      }
    },
  };
}

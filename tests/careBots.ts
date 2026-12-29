/**
 * Players who have somebody in their care (docs/IN_YOUR_CARE.md 6.5): they go over the open ground by the stick, with the camera coming round
 * after them as a hand turns it, and are never set from one point to the next. Four manners: one who stares (walks on, and stands and watches
 * whatever happens), one who only strikes, one who has just learnt it, one who can (the last three are tests/personas.ts).
 *
 * Whoever is in trouble is given a hand by the last three: they go to them, face them, and hold the button. The way itself is looked for on the
 * real ground beforehand (`wayBetween`), as anybody who has walked it once would have it in his head.
 */

import type { Entity } from '../src/core/ecs';
import { clamp, distXZ, wrapAngle, yawOf, type XZ } from '../src/core/geom';
import { emptyInput, type Button, type InputFrame } from '../src/core/input';
import { createRng } from '../src/core/rng';
import { CARE } from '../src/data/care';
import { careAction, careAwake } from '../src/systems/care';
import { careStuck, clearWay, narrow, nobodySees } from '../src/systems/careWalk';
import type { Game } from '../src/systems/components';
import { stepGame } from '../src/systems/game';
import { clearStep } from '../src/systems/npcSpots';
import { hostId } from '../src/systems/seats';
import { resolveCapsule } from '../src/world/colliders';
import { handOf, PERSONAS } from './personas';

export type Manner = 'stares' | 'strikes' | 'learns' | 'masters';
export const MANNERS: readonly Manner[] = ['stares', 'strikes', 'learns', 'masters'];
const HAND = { strikes: PERSONAS.masher, learns: PERSONAS.learner, masters: PERSONAS.adept } as const;

const TURNS = 2.6; // radians a second at which a hand brings the camera round
const FOES = 14; // metres at which a foe that hunts them is something to do

/** The stick pressed the way (`x`, `z`) in the world, as the camera stands now. */
export function toward(g: Game, x: number, z: number, hard = 1): Pick<InputFrame, 'moveX' | 'moveY'> {
  const d = Math.hypot(x, z) || 1;
  const yaw = g.camera.yaw;
  return { moveY: ((x * Math.sin(yaw) + z * Math.cos(yaw)) / d) * hard, moveX: ((z * Math.sin(yaw) - x * Math.cos(yaw)) / d) * hard };
}

/** The camera brought round toward `want`, as fast as a hand does it. */
const look = (g: Game, want: number): number => clamp(-wrapAngle(want - g.camera.yaw), -TURNS / 60, TURNS / 60);

/** The shortest way over the ground from `a` to `b`, a point every metre, by steps anybody could take; null where there is none. */
export function wayBetween(g: Game, a: XZ, b: XZ, most = 60000): XZ[] | null {
  const key = (i: number, j: number): number => (i + 4096) * 8192 + (j + 4096);
  const goal = { i: Math.round(b.x - a.x), j: Math.round(b.z - a.z) };
  const roomy = new Map<number, boolean>();
  const free = (i: number, j: number): boolean => {
    const k = key(i, j);
    let v = roomy.get(k);
    if (v === undefined) {
      const p = { x: a.x + i, y: 0, z: a.z + j };
      p.y = g.world.ground(p.x, p.z);
      const q = { ...p };
      resolveCapsule(g.world, q, 0.42, 1.8);
      roomy.set(k, (v = distXZ(p, q) < 0.22));
    }
    return v;
  };
  const cost = new Map<number, number>([[key(0, 0), 0]]);
  const from = new Map<number, number>();
  const done = new Set<number>();
  const heap: [number, number, number][] = [[0, 0, 0]];
  const push = (n: [number, number, number]): void => {
    heap.push(n);
    for (let i = heap.length - 1; i > 0; ) {
      const up = (i - 1) >> 1;
      if (heap[up]![0] <= heap[i]![0]) break;
      [heap[up], heap[i]] = [heap[i]!, heap[up]!];
      i = up;
    }
  };
  const pop = (): [number, number, number] => {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (!heap.length) return top;
    heap[0] = last;
    for (let i = 0; ; ) {
      let least = i;
      for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c]![0] < heap[least]![0]) least = c;
      if (least === i) return top;
      [heap[least], heap[i]] = [heap[i]!, heap[least]!];
      i = least;
    }
  };
  const at = (k: number): XZ => ({ x: a.x + Math.floor(k / 8192) - 4096, z: a.z + (k % 8192) - 4096 });
  for (let n = 0; heap.length && n < most; n++) {
    const [, i, j] = pop();
    const k = key(i, j);
    if (done.has(k)) continue;
    done.add(k);
    if (Math.hypot(goal.i - i, goal.j - j) <= 1.5) {
      const out: XZ[] = [{ x: b.x, z: b.z }];
      for (let c: number | undefined = k; c !== undefined; c = from.get(c)) out.push(at(c));
      return out.reverse();
    }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const [ii, jj] = [i + di, j + dj];
      const kk = key(ii, jj);
      if (done.has(kk) || !free(ii, jj) || !clearStep(g, { x: a.x + i, z: a.z + j }, { x: a.x + ii, z: a.z + jj })) continue;
      const c = cost.get(k)! + Math.hypot(di, dj);
      if (c >= (cost.get(kk) ?? Infinity)) continue;
      cost.set(kk, c);
      from.set(kk, k);
      push([c + Math.hypot(goal.i - ii, goal.j - jj), ii, jj]);
    }
  }
  return null;
}

/** Whether nothing stands between two points of a way for whoever walks by the stick. */
function straight(g: Game, a: XZ, b: XZ): boolean {
  const n = Math.max(1, Math.ceil(distXZ(a, b)));
  let was = { x: a.x, z: a.z };
  for (let i = 1; i <= n; i++) {
    const to = { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n };
    if (!clearStep(g, was, to)) return false;
    was = to;
  }
  return clearWay(g, a, b, 0.5); // (and room for his shoulders)
}

export interface Walker {
  /** The frame's hand. It has nothing left to do once `there` is true, and gives nothing then. */
  step: () => InputFrame;
  there: () => boolean;
  at: () => number; // which point of the way they have come to
}

/**
 * One who walks along `way` by the stick, in one of the four manners. `runs`: with the button of the run held, all the way. `eyes`: how far they look
 * about them as they go (radians: nobody holds the camera dead straight).
 */
export function walker(g: Game, way: readonly XZ[], manner: Manner = 'learns', { runs = false, eyes = 0.12, seed = 1 }: { runs?: boolean; eyes?: number; seed?: number } = {}): Walker {
  let n = 0;
  let frame = 0;
  let held = false;
  const me = (): XZ => g.ecs.c.transform.get(hostId(g))!.pos;
  const fights = manner === 'stares' ? null : handOf(HAND[manner], createRng(seed * 7919 + 31));

  const foes = (): Entity[] => {
    const c = g.ecs.c;
    return [...c.brain].filter(([id, br]) => br.state === 'engage' && !c.dead.has(id) && c.combatant.get(id)?.faction === 'enemy' && distXZ(c.transform.get(id)!.pos, me()) < FOES).map(([id]) => id);
  };

  /** A button gone down this frame, or held on. */
  const button = (f: InputFrame, b: Button): InputFrame => {
    f.pressed[b] = !held;
    f.held[b] = true;
    held = true;
    return f;
  };

  const hand = (): InputFrame | null => {
    const care = g.care;
    if (!care || manner === 'stares' || (care.trouble === 0 && care.minute === null) || !careAwake(g)) return null;
    const at = g.ecs.c.transform.get(care.e)!.pos;
    const f = { ...emptyInput(), lookX: look(g, yawOf(at.x - me().x, at.z - me().z)) };
    if (distXZ(at, me()) > CARE.handReach * 0.7) return Object.assign(f, toward(g, at.x - me().x, at.z - me().z));
    return button(f, 'interact');
  };

  const on = (): InputFrame => {
    const p = me();
    while (n < way.length - 1 && (distXZ(way[n]!, p) < 0.8 || distXZ(way[n + 1]!, p) < distXZ(way[n]!, p))) n++;
    let aim = n;
    for (let k = Math.min(way.length - 1, n + 6); k > n; k--) {
      if (!straight(g, p, way[k]!)) continue;
      aim = k;
      break;
    }
    if (aim > n + 1) n = aim - 1;
    const to = way[aim]!;
    const want = yawOf(to.x - p.x, to.z - p.z) + Math.sin(frame / 70) * eyes;
    const f = { ...emptyInput(), ...toward(g, to.x - p.x, to.z - p.z), lookX: look(g, want) };
    if (runs) [f.held.dodge, f.pressed.dodge] = [true, frame === 1];
    return f;
  };

  const there = (): boolean => distXZ(way[way.length - 1]!, me()) < 1;
  return {
    there,
    at: () => n,
    step() {
      frame++;
      const near = fights ? foes() : [];
      if (manner === 'stares' && g.care && (g.care.trouble > 0 || g.care.minute !== null)) return emptyInput(); // (and stands, and watches)
      if (near.length) {
        const f = fights!(g, near, frame);
        if (careAction(g)) [f.pressed.interact, f.held.interact] = [false, false]; // (they press whatever a fight offers them, and nobody is told to wait by that)
        return f;
      }
      const give = hand();
      if (give) return give;
      held = false;
      return there() ? emptyInput() : on();
    },
  };
}

/** How a stretch of a way went with somebody in care. */
export interface Went {
  seconds: number;
  there: boolean; // the walker came to the end of the way
  far: number; // metres they were ever behind...
  mean: number; // ...and as a rule
  top: number; // m/s they went at the fastest
  jerk: number; // m/s their pace changed by in one step, at the most
  stuck: number; // seconds they did not get on, at the longest
  downs: number; // times they were set down farther on...
  seen: number; // ...and how many of those could have been seen
  doors: number; // seconds they stood still in a doorway
  through: number; // seconds he went through them
  middle: number; // the share of the time in which they were before the middle of the picture
  still: number; // seconds in which it was a pause
  foes: number; // blows he took
}

/** Runs the walker to the end of its way (`limit` seconds at the longest), or until `stop` says so, and says how they came along. `before` runs before every step. */
export function accompany(g: Game, w: Walker, { limit = 400, before = () => {}, stop = () => false }: { limit?: number; before?: (n: number) => void; stop?: () => boolean } = {}): Went {
  const out: Went = { seconds: 0, there: false, far: 0, mean: 0, top: 0, jerk: 0, stuck: 0, downs: 0, seen: 0, doors: 0, through: 0, middle: 0, still: 0, foes: 0 };
  g.events.on('Hit', (e) => void (e.target === g.player.id && e.damage > 0 && out.foes++));
  const c = g.ecs.c;
  let [n, was, sum, pictures] = [0, 0, 0, 0];
  for (; n < limit * 60 && !w.there() && !stop(); n++) {
    before(n);
    const care = g.care;
    if (!care || care.over) break;
    const tr = c.transform.get(care.e)!;
    const from = { ...tr.pos };
    const hidden = nobodySees(g, from);
    stepGame(g, w.step());
    if (g.care !== care || care.over) break;
    const me = c.transform.get(hostId(g))!.pos;
    const v = distXZ(tr.pos, from) * 60;
    if (v > 40) {
      out.downs++;
      if (!hidden || !nobodySees(g, tr.pos)) out.seen++;
    } else {
      out.top = Math.max(out.top, v);
      out.jerk = Math.max(out.jerk, Math.abs(v - was));
      was = v;
    }
    const d = distXZ(me, tr.pos);
    out.far = Math.max(out.far, d);
    sum += d;
    out.stuck = Math.max(out.stuck, careStuck(g));
    if (!careAwake(g)) out.still += 1 / 60;
    if (care.passing) out.through += 1 / 60;
    if (v < 0.2 && n % 6 === 0 && narrow(g, tr.pos, tr.yaw)) out.doors += 0.1;
    const [dx, dz, yaw] = [tr.pos.x - g.camera.pos.x, tr.pos.z - g.camera.pos.z, g.camera.yaw];
    const along = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    if (along > 0.4 && Math.abs(dz * Math.sin(yaw) - dx * Math.cos(yaw)) / along < 0.12) pictures++;
  }
  return Object.assign(out, { seconds: n / 60, there: w.there(), mean: sum / Math.max(1, n), middle: pictures / Math.max(1, n) });
}

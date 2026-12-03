/**
 * A swarm's members (docs/CREATURE_MODELS.md, "The formats": a swarm's `members`): the simulation has one body, a capsule, and
 * the members only fill it. Each is the same small model, drawn in the same batch (modelSwarmViews.ts); this says where each
 * stands, which way it faces and what it plays, from the swarm's place, motion and move: flowing with it, never past its capsule by
 * more than one member's length, pouring at the prey in a blow (the first few biting), thrown off a wound, parted by a lit lantern
 * near the ground, and on the swarm's death the ones the killing blow crossed dead where they lay, the rest fleeing outward and
 * falling. Picture only, and pure: no Three.js, nothing of the simulation's is changed.
 */

import { SWARM } from '../../data/swarmTuning';
import type { CreatureModel } from './modelFormat';
import type { MoveKind } from './modelPlayer';

export interface SwarmSpec {
  count: number;
  spread: number; // metres from the middle its members keep within (the capsule's radius)...
  length: number; // ...and one member's length more, at most
  lead: readonly [number, number]; // where the first to bite stands in a blow, in the swarm's frame (x to its left, z ahead)
  slots: readonly (readonly [x: number, z: number, heap: number, phase: number, turned: number])[];
}

/** The swarm a model declares, if it is one. */
export const swarmOf = (model: CreatureModel): SwarmSpec | null => (model.plan === 'swarm' && model.meta.members ? (model.meta.members as SwarmSpec) : null);

export interface Member {
  x: number; y: number; z: number; yaw: number;
  vx: number; vz: number; // its own speed, m/s
  kx: number; kz: number; // what a wound threw it with, decaying
  dead: number; // when it fell (-1: alive)
  flee: number; // when it falls, fleeing the dead swarm (-1: it is not fleeing)
  travelled: number; turned: number; // this step's
  play: { kind: MoveKind; move: string | null; frame: number; frames: number; window?: readonly [number, number] };
}

export interface SwarmState { members: Member[]; x: number; z: number; speed: number; dying: boolean; time: number }

export interface SwarmInput {
  time: number; dt: number;
  x: number; z: number; yaw: number; // the swarm's body
  kind: MoveKind; move: string | null; frame: number; frames: number; window?: readonly [number, number];
  lantern: { x: number; z: number } | null; // a lit lantern, where it is on the ground's plane
}

/** A landed blow's path through the swarm (modelBlows.ts `points`), and whether it killed. */
export interface SwarmBlow { points: readonly number[]; kill: boolean }

const hash = (i: number, k: number): number => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (t: number): number => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** Where slot `s` stands in the world for a swarm at (x, z) facing `yaw`. */
const toWorld = (x: number, z: number, yaw: number, lx: number, lz: number): [number, number] => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];

export function createSwarm(spec: SwarmSpec, x: number, z: number, yaw: number): SwarmState {
  const members = spec.slots.slice(0, spec.count).map(([lx, lz, , , turned]): Member => {
    const [wx, wz] = toWorld(x, z, yaw, lx * SWARM.size, lz * SWARM.size);
    return { x: wx, y: 0, z: wz, yaw: yaw + (turned * Math.PI) / 180, vx: 0, vz: 0, kx: 0, kz: 0, dead: -1, flee: -1, travelled: 0, turned: 0, play: { kind: 'carried', move: null, frame: 0, frames: 1 } };
  });
  return { members, x, z, speed: 0, dying: false, time: -Infinity };
}

/** How far from the swarm's middle a member may be: the capsule's radius and one member's length, as it is drawn. */
export const reachOf = (spec: SwarmSpec): number => spec.spread + spec.length * SWARM.size;

/** The leaders of a blow: the members whose places are nearest the front, first to bite first. */
export function leadersOf(spec: SwarmSpec): number[] {
  return spec.slots.slice(0, spec.count).map((s, i) => [i, s[1] - 0.5 * s[2]] as const).sort((a, b) => b[1] - a[1]).slice(0, SWARM.leads).map(([i]) => i);
}

const nearPath = (m: Member, pts: readonly number[]): number => {
  let best = Infinity;
  for (let i = 0; i + 2 < pts.length; i += 3) {
    const [ax, az] = [pts[i], pts[i + 2]];
    const [bx, bz] = i + 5 < pts.length ? [pts[i + 3], pts[i + 5]] : [ax, az];
    const [dx, dz] = [bx - ax, bz - az];
    const t = dx * dx + dz * dz > 1e-9 ? Math.min(1, Math.max(0, ((m.x - ax) * dx + (m.z - az) * dz) / (dx * dx + dz * dz))) : 0;
    best = Math.min(best, Math.hypot(m.x - ax - dx * t, m.z - az - dz * t));
  }
  return best;
};

/**
 * Steps the members `in.dt` on. `blows` are the swarm's landed blows since the last step; `hurt` is told each member a wound
 * throws, and from which side of it (for its flinch). `ground` gives the height of the ground under a member, from the swarm's own.
 */
export function stepSwarm(s: SwarmState, spec: SwarmSpec, at: SwarmInput, blows: readonly SwarmBlow[], hurt: (member: number, side: 'front' | 'back' | 'left' | 'right') => void, ground: (x: number, z: number) => number): void {
  const dt = Math.min(0.1, Math.max(0, at.dt));
  const moved = Math.hypot(at.x - s.x, at.z - s.z);
  const leap = moved > 4 || at.time - s.time > 0.5; // a move to another place, or long unseen: the members are set down at their places
  s.speed += ((dt > 0 && !leap ? moved / dt : 0) - s.speed) * Math.min(1, 6 * dt);
  [s.x, s.z, s.time] = [at.x, at.z, at.time];
  const reach = reachOf(spec);
  const ms = s.members;
  const leaders = leadersOf(spec);
  // what a blow did: thrown off a wound; killed where the killing blow crossed
  for (const blow of blows) {
    if (blow.kill && !s.dying) {
      let killed = 0;
      let nearest = -1;
      let gap = Infinity;
      ms.forEach((m, i) => {
        const d = nearPath(m, blow.points);
        if (d < gap) [gap, nearest] = [d, i];
        if (d <= SWARM.kill.reach) (m.dead = at.time, killed++);
      });
      if (killed < SWARM.kill.least && nearest >= 0) ms[nearest].dead = at.time;
      continue;
    }
    ms.forEach((m, i) => {
      if (m.dead >= 0) return;
      const d = nearPath(m, blow.points);
      if (d > SWARM.scatter.reach) return;
      const [px, pz] = [blow.points[0], blow.points[2]];
      let [ax, az] = [m.x - px, m.z - pz];
      const l = Math.hypot(ax, az) || 1;
      [ax, az] = l > 1e-3 ? [ax / l, az / l] : [Math.sin(i * 2.4), Math.cos(i * 2.4)];
      const k = SWARM.scatter.speed * (1 - d / SWARM.scatter.reach * 0.6);
      [m.kx, m.kz] = [m.kx + ax * k, m.kz + az * k];
      const [ahead, right] = [-(Math.sin(m.yaw) * ax + Math.cos(m.yaw) * az), -(-Math.cos(m.yaw) * ax + Math.sin(m.yaw) * az)]; // where the blow came from, about it
      hurt(i, Math.abs(ahead) >= Math.abs(right) ? (ahead >= 0 ? 'front' : 'back') : right >= 0 ? 'right' : 'left');
    });
  }
  if (at.kind === 'death' && !s.dying) { // the swarm is dead: the rest flee outward, each falling after a while
    s.dying = true;
    if (!ms.some((m) => m.dead >= 0)) ms[leaders[0] ?? 0].dead = at.time; // (a death no blow of ours saw: the foremost falls where it is)
    ms.forEach((m, i) => { if (m.dead < 0) m.flee = at.time + SWARM.flee.after[0] + (SWARM.flee.after[1] - SWARM.flee.after[0]) * hash(i, 3); });
  }
  const sp = Math.min(1, s.speed / SWARM.stretch);
  const blow = at.kind === 'attack' && at.window ? at.window : null;
  const surge = blow ? smooth((at.frame - (blow[0] - 8)) / 8) * (1 - smooth((at.frame - blow[1]) / Math.max(1, at.frames - blow[1]))) : 0;
  const lead = blow ? leaders : [];
  ms.forEach((m, i) => {
    const [sx, sz, heap, phase, turned] = spec.slots[i];
    const [lx0, lz0] = [sx * SWARM.size, sz * SWARM.size]; // (the slots were laid for the rat as built: drawn larger, they lie wider)
    const ox = m.x, oz = m.z, oyaw = m.yaw;
    if (m.flee >= 0 && at.time >= m.flee && m.dead < 0) m.dead = m.flee;
    if (m.dead >= 0) { // where it fell it lies: its death played through, with the swarm's own going
      [m.vx, m.vz, m.kx, m.kz] = [0, 0, 0, 0];
      m.y = ground(m.x, m.z);
      m.play = { kind: 'death', move: 'death', frame: Math.min(80, (at.time - m.dead) * 60 * (m.flee >= 0 ? SWARM.flee.rate : 1)), frames: 80 };
      [m.travelled, m.turned] = [0, 0];
      return;
    }
    // its place: its slot, wandering about it at rest; strung out and flat when the swarm runs; poured forward in a blow
    const wob = SWARM.wander[0] * (1 - sp);
    let lx = lx0 * (1 - 0.3 * sp) + wob * Math.sin(at.time * SWARM.wander[1] + phase * 6.283);
    let lz = lz0 * (1 + 0.5 * sp) + wob * Math.cos(at.time * SWARM.wander[1] * 0.8 + phase * 6.283);
    const k = lead.indexOf(i);
    if (k === 0) [lx, lz] = [spec.lead[0], spec.lead[1] + SWARM.surge[0] * surge];
    else if (k > 0) lz += SWARM.surge[0] * surge;
    else if (blow) [lx, lz] = [lx * (1 - SWARM.surge[2] * surge), lz + SWARM.surge[1] * surge];
    let [tx, tz] = toWorld(at.x, at.z, at.yaw, lx, lz);
    if (m.flee >= 0) { const l = Math.hypot(m.x - at.x, m.z - at.z) || 1; [tx, tz] = [at.x + ((m.x - at.x) / l) * reach, at.z + ((m.z - at.z) / l) * reach]; }
    if (leap) [m.x, m.z, m.vx, m.vz] = [tx, tz, 0, 0];
    // its speed toward its place, apart from the others, off the lantern, and what a wound threw it with
    const top = s.speed + SWARM.most + (m.flee >= 0 ? SWARM.flee.speed : 0);
    let [wx, wz] = [(tx - m.x) * SWARM.follow, (tz - m.z) * SWARM.follow];
    const want = Math.hypot(wx, wz);
    if (want > top) [wx, wz] = [(wx / want) * top, (wz / want) * top];
    m.vx += (wx - m.vx) * Math.min(1, SWARM.ease * dt);
    m.vz += (wz - m.vz) * Math.min(1, SWARM.ease * dt);
    let [px, pz] = [0, 0];
    for (let j = 0; j < ms.length; j++) {
      const o = ms[j];
      if (j === i || o.dead >= 0 || spec.slots[j][2] !== heap) continue;
      const [dx, dz] = [m.x - o.x, m.z - o.z];
      const d = Math.hypot(dx, dz);
      if (d < SWARM.apart && d > 1e-4) [px, pz] = [px + (dx / d) * (SWARM.apart - d), pz + (dz / d) * (SWARM.apart - d)];
    }
    if (at.lantern) {
      const [dx, dz] = [m.x - at.lantern.x, m.z - at.lantern.z];
      const d = Math.hypot(dx, dz);
      if (d < SWARM.lantern.reach && d > 1e-3) {
        const push = SWARM.lantern.push * (1 - d / SWARM.lantern.reach);
        [px, pz] = [px + (dx / d) * push, pz + (dz / d) * push];
      }
    }
    m.x += (m.vx + m.kx) * dt + px * Math.min(1, 8 * dt);
    m.z += (m.vz + m.kz) * dt + pz * Math.min(1, 8 * dt);
    const decay = Math.exp(-SWARM.scatter.decay * dt);
    [m.kx, m.kz] = [m.kx * decay, m.kz * decay];
    const [cx, cz] = [m.x - at.x, m.z - at.z];
    const off = Math.hypot(cx, cz);
    if (off > reach) [m.x, m.z] = [at.x + (cx / off) * reach, at.z + (cz / off) * reach]; // never past the capsule by more than its own length
    const ride = heap * SWARM.heap * (1 - sp) * (m.flee >= 0 ? 0 : 1);
    m.y = ground(m.x, m.z) + ride;
    // which way it faces: the way it goes, or the swarm's and its own; a biter at the prey
    const vel = leap ? 0 : Math.hypot(m.x - ox, m.z - oz) / Math.max(dt, 1e-4); // (set down at its place: it faces as it rests, not the way it was carried)
    const face = k >= 0 && surge > 0.05 ? at.yaw : vel > SWARM.facing ? Math.atan2(m.x - ox, m.z - oz) : at.yaw + (turned * Math.PI) / 180 * (1 - sp);
    const d = wrap(face - m.yaw);
    m.yaw += Math.sign(d) * Math.min(Math.abs(d), SWARM.turn * dt);
    if (leap) m.yaw = face;
    [m.travelled, m.turned] = leap ? [0, 0] : [Math.hypot(m.x - ox, m.z - oz), wrap(m.yaw - oyaw)];
    // what it plays: a leader its bite, a little after the one before; in a reaction the stagger, a little each apart; else its gait
    if (k >= 0 && blow) m.play = { kind: 'attack', move: at.move, frame: Math.max(0, at.frame - SWARM.stagger * k), frames: at.frames, window: at.window };
    else if (at.kind === 'reaction') m.play = { kind: 'reaction', move: at.move, frame: Math.max(0, at.frame - 2 * (i % 4)), frames: at.frames };
    else m.play = { kind: 'carried', move: null, frame: 0, frames: 1 };
  });
}

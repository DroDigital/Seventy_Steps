/**
 * How a body that cannot walk is drawn in its place (docs/BOSS_MOTION.md; the author, 2026-12-28: "make sure the bosses feet/grounding never
 * slides even when it turns on the spot"). The game turns it to who it fights as it turns everything, so all of it went round as on a
 * turntable: a patch of cellar floor, the mouth of a well, the sill of a window. Here what of it is part of the place is turned back as far
 * as it has been turned, and so lies still; what it heaves up out of the earth stays where it came up, and leans after who goes round it; a
 * window is walked round on its corners (systems/wardrobe.ts); and what stands on feet of wood is rocked on them, whatever throws it.
 * Which is which its motion says (data/motion/placeTypes.ts). The simulation keeps how it stands (systems/placed.ts), and strikes it so;
 * where there is none (a tool, a test, the gallery) it is kept here in the same way. Pure numbers, no Three.js.
 */

import type { MotionPlace } from '../../../data/motion/placeTypes';
import { leanOf, type Placed } from '../../../systems/placed';
import { createStood, createWalk, stepWalk, stoodAs } from '../../../systems/wardrobe';
import type { CreatureModel } from '../modelFormat';
import type { Pose } from '../modelPose';
import { smooth } from './drift';
import { createGrips } from './grips';
import type { Went } from './pace';
import { createStand, product, solveBone, turnedBy, turnOf, vectorOf, type Lay, type Stand } from './stand';

/** How the simulation has it stand. */
export interface InPlace {
  place: Placed;
  faced: number; // the yaw the body is drawn at
  back: number; // seconds the picture is behind the tick
}

export interface Place {
  /** `pose`, as its clips have it: what is part of the place turned back to how it lies, and a thing that is walked put as it stands. Before anything else is laid. `due`: seconds till its blow strikes. */
  lay(pose: Pose, given: InPlace | undefined, went: Went | null, due: number, dt: number): void;
  /** What is to be laid on what stands on feet, which its clip has as `stand`: rocked on them, and not moved. */
  rock(lay: Lay, move: Float32Array, stand: Stand): void;
  /** Bone `i` of `stand`, just carried there by its parent: put back where it stands by itself, if it does. */
  apart(pose: Pose, stand: Stand, i: number): void;
  /** What it is hauled round by, before the whole is laid: on `lay`. `busy`: it is about a move of its own. */
  haul(lay: Lay, dying: boolean, busy: boolean): void;
  /** And its arms brought to where its hands lie, when all of it is. `thrown`: where its clip had it, if a wound throws it. */
  hold(pose: Pose, stand: Stand, thrown: Stand | null): void;
  /** The markers of what has just come down on the floor. */
  readonly knocks: readonly string[];
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const TIPS = 0.012; // radians: a thing rocked further than this comes down with a knock

const DEG = Math.PI / 180;
const OFF = 0.02; // metres: a thing with a corner this far off the floor is being walked
const [ORIGIN, UP] = [[0, 0, 0], [0, 1, 0]] as const;

const [Q, U, V, FLAT] = [new Float32Array(4), new Float32Array(4), new Float32Array(3), new Float32Array(12)];

const ROUND = 36; // the ways its outline is measured
const WIDE = 2; // of them to either side: as far round as one hanging length of the cloth goes
const rounds = new WeakMap<CreatureModel, Float32Array>();

/** How far out what hangs on `bone` goes, each way round, between two heights: the outline a cloth lies on. */
function roundOf(model: CreatureModel, bone: number, [low, high]: readonly [number, number]): Float32Array {
  let out = rounds.get(model);
  if (out) return out;
  rounds.set(model, (out = new Float32Array(ROUND)));
  const { pos, bones, weights, verts } = model.lods[0];
  for (let v = 0; v < verts; v++) {
    const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
    if (y < low || y > high || bones[v * 4] !== bone || weights[v * 4] < 230) continue;
    const at = Math.floor((Math.atan2(x, z) / (2 * Math.PI) + 1) * ROUND) % ROUND;
    out[at] = Math.max(out[at], Math.hypot(x, z));
  }
  return out;
}

const farOut = (round: Float32Array, yaw: number): number => {
  const at = (((yaw / (2 * Math.PI)) * ROUND - 0.5) % ROUND) + 2 * ROUND;
  const [i, u] = [Math.floor(at), at % 1];
  return round[i % ROUND] * (1 - u) + round[(i + 1) % ROUND] * u;
};

/** How much further out what the cloth lies on goes where that length of it is now (`to`) than where it was made to lie (`from`), over all its width. */
function borne(round: Float32Array, from: number, to: number): number {
  let most = 0;
  for (let k = -WIDE; k <= WIDE; k++) {
    const off = (k * 2 * Math.PI) / ROUND;
    most = Math.max(most, farOut(round, to + off) - farOut(round, from + off));
  }
  return most;
}

export function createPlace(model: CreatureModel, spec: MotionPlace, size: number): Place {
  const n = model.bones.length;
  const by = (name: string | undefined): number => (name === undefined ? -1 : model.bones.findIndex((b) => b.name === name));
  const lies = model.bones.map((b) => !!spec.lies?.test(b.name));
  const heaved = by(spec.heaves?.bone);
  const walked = by(spec.walks?.bone);
  const based = by(spec.stands?.bone);
  const apart = model.bones.map((b) => !!spec.stands?.apart?.test(b.name));
  // the bones that go another way than what bears them, and all those above them: what of the clip's pose has to be known
  const trails = spec.trails;
  const trailing = model.bones.map((b) => !!trails?.bones.test(b.name));
  const round = trails ? roundOf(model, by(trails.over), trails.within) : null;
  const moved = model.bones.flatMap((b, i) => (i === heaved || i === walked || trailing[i] || lies[i] !== (b.parent >= 0 && lies[b.parent]) ? [i] : []));
  const known = new Set<number>();
  for (const i of [...moved, ...apart.flatMap((on, i) => (on ? [i] : []))]) for (let u = i; u >= 0; u = model.bones[u].parent) known.add(u);
  const order = [...known].sort((a, b) => a - b); // (parents come before what they bear)
  const clip = createStand(n);
  const scale = size / model.height;
  const own: Placed = { yaw: 0, size: scale, walk: spec.walks && createWalk(0) };
  const stood = createStood();
  const knocks: string[] = [];
  const grips = spec.grips ? createGrips(model, spec.grips.hands, by(spec.grips.hauls)) : null;
  let [faced, down, tipped, turned, behind, since] = [0, -1, 0, 0, 0, 0];

  /** Bone `i` of `pose` carried by the turn `Q` and the move `V` about the body's axes, what bears it left as it was. */
  const carry = (pose: Pose, i: number): void => {
    const { q, p } = clip;
    const up = model.bones[i].parent;
    const [r, t] = [i * 4, i * 3];
    turnedBy(Q, 0, [p[t], p[t + 1], p[t + 2]], U);
    const at = model.bones[i].at;
    const [x, y, z] = [U[0] + V[0], U[1] + V[1], U[2] + V[2]];
    product(U, 0, Q[0], Q[1], Q[2], Q[3], q[r], q[r + 1], q[r + 2], q[r + 3]);
    if (up < 0) {
      for (let c = 0; c < 4; c++) pose.rot[r + c] = U[c];
      [pose.pos[t], pose.pos[t + 1], pose.pos[t + 2]] = [x - at[0], y - at[1], z - at[2]];
      return;
    }
    const [u, from] = [up * 4, model.bones[up].at];
    const [bx, by, bz, bw] = [-q[u], -q[u + 1], -q[u + 2], q[u + 3]];
    product(pose.rot, r, bx, by, bz, bw, U[0], U[1], U[2], U[3]);
    const [dx, dy, dz] = [x - p[up * 3], y - p[up * 3 + 1], z - p[up * 3 + 2]];
    const [cx, cy, cz] = [by * dz - bz * dy, bz * dx - bx * dz, bx * dy - by * dx];
    pose.pos[t] = dx + 2 * (bw * cx + by * cz - bz * cy) - at[0] + from[0];
    pose.pos[t + 1] = dy + 2 * (bw * cy + bz * cx - bx * cz) - at[1] + from[1];
    pose.pos[t + 2] = dz + 2 * (bw * cz + bx * cy - by * cx) - at[2] + from[2];
  };
  const about = (yaw: number): void => {
    [Q[0], Q[1], Q[2], Q[3]] = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    V.fill(0);
  };

  return {
    knocks,
    lay(pose, given, went, due, dt) {
      knocks.length = 0;
      const was = faced;
      if (given) faced = given.faced;
      else if (went) faced = wrap(faced + went.yaw);
      if (!went) { // (put down here this moment: nothing hangs behind, no hand lies anywhere yet, and no corner has just come down)
        if (!given) [own.yaw, own.walk] = [faced, spec.walks && createWalk(faced)];
        own.risen = undefined;
        down = -1;
        behind = 0;
        grips?.forget();
      }
      since = dt;
      turned = went ? wrap(faced - was) : 0;
      if (trails) behind = (behind + turned) * Math.exp(-dt / trails.after);
      const place = given?.place ?? own;
      const back = given?.back ?? 0;
      if (!given && own.walk && went) stepWalk(own.walk, spec.walks!, scale, faced, dt, due);
      for (const i of order) solveBone(model, pose, clip, i);
      if (heaved >= 0) own.risen = clip.p[heaved * 3 + 1] + spec.heaves!.top > 0 ? own.risen ?? faced : undefined; // (by how high it is, not by the clip: cut short, it is still out till it has sunk)
      for (const i of moved) {
        if (i === walked) {
          if (!place.walk) continue;
          stoodAs(place.walk, spec.walks!, scale, back, stood);
          const [yaw, x, z] = [wrap(stood.yaw - faced), stood.x / scale, stood.z / scale];
          const [s, c] = [Math.sin(faced), Math.cos(faced)];
          turnOf(U, 0, stood.pitch, 0, stood.roll);
          turnedBy(U, 0, [-stood.px / scale, 0, -stood.pz / scale], V); // (about the corner it is on)
          const [tx, ty, tz] = [V[0] + stood.px / scale, V[1], V[2] + stood.pz / scale];
          about(yaw);
          product(Q, 0, 0, Q[1], 0, Q[3], U[0], U[1], U[2], U[3]);
          const [sy, cy] = [Math.sin(yaw), Math.cos(yaw)];
          [V[0], V[1], V[2]] = [tx * cy + tz * sy + x * c - z * s, ty, tz * cy - tx * sy + x * s + z * c];
          carry(pose, i);
          if (place.walk.down !== down) {
            if (down >= 0) knocks.push(spec.walks!.knock);
            down = place.walk.down;
          }
          continue;
        }
        if (i === heaved) {
          const risen = own.risen === undefined ? undefined : place.risen ?? own.risen;
          if (risen === undefined) continue;
          const yaw = wrap(risen - faced);
          about(yaw);
          const over = -leanOf(spec, -yaw) / 2;
          product(Q, 0, 0, Q[1], 0, Q[3], 0, 0, Math.sin(over), Math.cos(over));
          carry(pose, i);
          continue;
        }
        const yaw = wrap(place.yaw - faced);
        if (trails && round && trailing[i]) {
          const lag = -trails.most * DEG * Math.tanh(behind / (trails.most * DEG));
          if (trailing[model.bones[i].parent]) about(0.4 * lag); // (what hangs from it is later still)
          else {
            about(0.6 * lag - yaw);
            const at = Math.atan2(clip.p[i * 3], clip.p[i * 3 + 2]);
            const out = borne(round, at, at + 0.6 * lag - yaw) - trails.clear;
            if (out > 0) [V[0], V[2]] = [Math.sin(at + 0.6 * lag - yaw) * out, Math.cos(at + 0.6 * lag - yaw) * out];
          }
          carry(pose, i);
          continue;
        }
        about(lies[i] ? yaw : -yaw);
        carry(pose, i);
      }
    },
    rock(lay, move, stand) {
      if (based < 0) return;
      const { feet, sits } = spec.stands!;
      const { q, p } = stand;
      const [o, r, u] = [based * 3, based * 4, model.bones[based].parent];
      const [at, from] = [model.bones[based].at, u < 0 ? ORIGIN : model.bones[u].at];
      // which way up it is asked to be, by the axes of what it stands on
      turnOf(Q, 0, lay.turn[o], lay.turn[o + 1], lay.turn[o + 2]);
      product(U, 0, Q[0], Q[1], Q[2], Q[3], q[r], q[r + 1], q[r + 2], q[r + 3]);
      if (u >= 0) product(U, 0, -q[u * 4], -q[u * 4 + 1], -q[u * 4 + 2], q[u * 4 + 3], U[0], U[1], U[2], U[3]);
      turnedBy(U, 0, UP, V);
      const lean = Math.hypot(V[0], V[2]);
      const over = Math.max(0, Math.atan2(lean, V[1]) / (sits * DEG) - 1);
      const tilt = ((over * over) / (over + 0.5)) * sits * DEG; // (heavy: what would hardly tip it leaves it flat on its feet)
      let [pitch, roll] = lean > 1e-9 ? [(V[2] / lean) * tilt, (-V[0] / lean) * tilt] : [0, 0];
      // where its feet would be, flat on that: being walked, it is up on one of them, and is not rocked off it
      let floor = Infinity;
      let high = 0;
      feet.forEach(([x, z], k) => {
        if (u < 0) FLAT.set([x, 0, z], k * 3);
        else {
          turnedBy(q, u * 4, [x - from[0], -from[1], z - from[2]], V);
          for (let c = 0; c < 3; c++) FLAT[k * 3 + c] = V[c] + p[u * 3 + c];
        }
        floor = Math.min(floor, FLAT[k * 3 + 1]);
        high = Math.max(high, FLAT[k * 3 + 1]);
      });
      const freely = 1 - smooth((high - floor) / OFF);
      if (freely < 1) [pitch, roll] = [pitch * stood.pitch > 0 ? pitch : pitch * freely, roll * freely];
      turnOf(Q, 0, pitch, 0, roll);
      if (u >= 0) product(Q, 0, q[u * 4], q[u * 4 + 1], q[u * 4 + 2], q[u * 4 + 3], Q[0], Q[1], Q[2], Q[3]);
      let low = Infinity;
      feet.forEach(([x, z], k) => {
        turnedBy(Q, 0, [x - at[0], -at[1], z - at[2]], V);
        if (V[1] >= low) return;
        low = V[1];
        [move[0], move[1], move[2]] = [FLAT[k * 3] - V[0] - p[o], floor - V[1] - p[o + 1], FLAT[k * 3 + 2] - V[2] - p[o + 2]]; // (that one stays where it is)
      });
      product(U, 0, Q[0], Q[1], Q[2], Q[3], -q[r], -q[r + 1], -q[r + 2], q[r + 3]);
      vectorOf(U, 0, lay.turn, o);
      for (let c = 0; c < 3; c++) lay.bend[o + c] = 0;
      // and it is heard as it comes down
      const now = Math.hypot(pitch, roll);
      if (now > tipped) tipped = now;
      else if (now < 0.25 * tipped) {
        if (tipped > TIPS && spec.stands!.knock) knocks.push(spec.stands!.knock);
        tipped = 0;
      }
    },
    haul(lay, dying, busy) {
      grips?.step(lay, turned, since, dying, busy);
      if (grips?.landed) knocks.push(spec.grips!.knock);
    },
    hold(pose, stand, thrown) {
      grips?.hold(pose, stand, thrown);
    },
    apart(pose, stand, i) {
      if (!apart[i]) return;
      const { q, p } = clip;
      const up = model.bones[i].parent;
      if (up < 0) return;
      const [r, t, u] = [i * 4, i * 3, up * 4];
      const [at, from] = [model.bones[i].at, model.bones[up].at];
      const [bx, by, bz, bw] = [-stand.q[u], -stand.q[u + 1], -stand.q[u + 2], stand.q[u + 3]];
      const [dx, dy, dz] = [p[t] - stand.p[up * 3], p[t + 1] - stand.p[up * 3 + 1], p[t + 2] - stand.p[up * 3 + 2]];
      const [cx, cy, cz] = [by * dz - bz * dy, bz * dx - bx * dz, bx * dy - by * dx];
      pose.pos[t] = dx + 2 * (bw * cx + by * cz - bz * cy) - at[0] + from[0];
      pose.pos[t + 1] = dy + 2 * (bw * cy + bz * cx - bx * cz) - at[1] + from[1];
      pose.pos[t + 2] = dz + 2 * (bw * cz + bx * cy - by * cx) - at[2] + from[2];
      product(pose.rot, r, bx, by, bz, bw, q[r], q[r + 1], q[r + 2], q[r + 3]);
      for (let c = 0; c < 4; c++) stand.q[r + c] = q[r + c];
      for (let c = 0; c < 3; c++) stand.p[t + c] = p[t + c];
    },
  };
}

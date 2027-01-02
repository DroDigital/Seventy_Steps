/**
 * A swarm drawn as its members (docs/CREATURE_MODELS.md, "The formats": `members`): the swarm's one body gives the place, the
 * motion and the move, modelSwarm.ts where each member stands and what it plays, and each member is a row of the model's batch, so
 * all of them are drawn in the batch's one draw a level of detail. Each has its own player and its own tail's spring; a wound throws
 * and flinches those it lands among; the swarm's footfalls are thinned to what one body lays (`SWARM.steps`). Called by modelViews.ts.
 */

import { SWARM } from '../../data/swarmTuning';
import type { Posed } from './bodyPoints';
import { layAils } from '../ailShown';
import { SKIN_HEADER } from '../shaders/skin';
import type { ModelBatch } from './modelBatch';
import type { CreatureModel } from './modelFormat';
import { createModelPlayer, type ModelPlayer, type PlayInput } from './modelPlayer';
import { capsulesNow } from './modelParts';
import { boneMatrices, createChains, skinTexels, type ChainState, type PoseScratch } from './modelPose';
import { layContacts } from './modelSteps';
import { createSwarm, leadersOf, stepSwarm, type SwarmBlow, type SwarmInput, type SwarmSpec, type SwarmState } from './modelSwarm';

export interface SwarmBody {
  swarm: SwarmState; players: ModelPlayer[]; chains: ChainState[]; stepAt: number; turn: number;
  biters: ReadonlyMap<number, Float32Array>; // the members that bite, the first of them first, each with its bones' matrices as last drawn...
  posed: Posed; // ...which are the swarm's own body to whatever is drawn from one (bodyPoints.ts)
}

export function createSwarmBody(model: CreatureModel, spec: SwarmSpec, x: number, z: number, yaw: number, seed: number): SwarmBody {
  const n = Math.min(spec.count, spec.slots.length);
  const biters = new Map(leadersOf(spec).map((i) => [i, new Float32Array(model.bones.length * 12)] as const));
  const [mats, ...pack] = biters.values();
  return {
    swarm: createSwarm(spec, x, z, yaw),
    players: Array.from({ length: n }, () => createModelPlayer(model)),
    chains: Array.from({ length: n }, (_, i) => createChains(model, (seed + spec.slots[i][3]) % 1)),
    stepAt: -Infinity, turn: 0,
    biters,
    posed: { model, mats, pack, scale: SWARM.size },
  };
}

export interface SwarmDraw {
  id: number; time: number; dt: number;
  input: SwarmInput; blows: readonly SwarmBlow[];
  batch: ModelBatch; head: Float32Array; // the row's first sixteen floats, as the swarm's body has them (its place is each member's own)
  lod: (x: number, y: number, z: number) => number;
  scratch: PoseScratch; mats: Float32Array; scale: number;
  ground: (x: number, z: number, y?: number) => number;
  volumes: boolean;
  eyes?: (x: number, z: number, scale: number) => void; // its eyes' halos, from `mats` as a member was just posed
}

/** Draws the members: the rows they took, the capsules of all of them (only with `volumes`) and the top of the foremost's head. */
export function drawSwarm(sb: SwarmBody, model: CreatureModel, spec: SwarmSpec, d: SwarmDraw): { rows: number; caps?: Float32Array } {
  stepSwarm(sb.swarm, spec, d.input, d.blows, (i, side) => sb.players[i].hurt(side, d.time), d.ground);
  const heard: string[] = [];
  const caps: Float32Array[] = [];
  const stepping = d.time >= sb.stepAt; // the swarm lays a footfall at most so often: the turn goes round its members
  let rows = 0;
  sb.swarm.members.forEach((m, i) => {
    const p = m.play;
    const input: PlayInput = { time: d.time, dt: d.dt, kind: p.kind, move: p.move, frame: p.frame, frames: p.frames, window: p.window, travelled: m.travelled / SWARM.size, turned: m.turned, seed: spec.slots[i][3] };
    heard.length = 0;
    const pose = sb.players[i].update(input, (name) => heard.push(name));
    const row = d.batch.put(d.lod(m.x, m.y, m.z));
    if (row < 0) return;
    rows++;
    const o = row * d.batch.stride;
    const out = d.batch.rows;
    out.set(d.head, o);
    out[o + 10] = (d.head[10] + i * 0.7071) % 6.2832; // its own seed: no two slip or waver alike
    const place = { x: m.x, y: m.y, z: m.z, yaw: m.yaw, scale: d.scale * SWARM.size }; // (drawn larger than built: its gait steps by the ground covered over its size)
    out[o + 9] = place.y; out[o + 12] = place.x; out[o + 13] = place.y; out[o + 14] = place.z;
    out.fill(0, o + 16, o + SKIN_HEADER * 4); // nothing is cut from a member, and it carries no wound (data/gore.ts: a swarm's is 'none')
    layAils(d.id, out, o); // what ails the swarm is on every one of it (ailShown.ts)
    boneMatrices(model, pose, place, d.scratch, d.mats, 0, sb.chains[i], d.dt, d.time);
    skinTexels(model, d.scratch, place, out, o + SKIN_HEADER * 4);
    sb.biters.get(i)?.set(d.mats.subarray(0, model.bones.length * 12));
    sb.posed.scale = place.scale;
    if (m.dead < 0) d.eyes?.(m.x, m.z, place.scale);
    if (d.volumes) caps.push(capsulesNow(model, d.mats, place.scale));
    if (stepping && i === sb.turn % sb.swarm.members.length && p.kind === 'carried' && heard.length) {
      layContacts(model, heard, d.mats, { id: d.id, yaw: m.yaw, scale: place.scale, time: d.time, radius: SWARM.print });
      sb.stepAt = d.time + 1 / SWARM.steps;
    }
  });
  if (stepping) sb.turn++;
  if (!d.volumes) return { rows };
  const all = new Float32Array(caps.reduce((n, c) => n + c.length, 0));
  caps.reduce((at, c) => (all.set(c, at), at + c.length), 0);
  return { rows, caps: all };
}

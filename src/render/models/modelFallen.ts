/**
 * The slain as they are drawn (docs/IMPACT.md §1): on the first frame of an ordinary creature's death its body is handed over to the physics
 * (render/physics/doll.ts), in the pose and at the speed it had, and from then on its bones are where that has them: through its
 * fall, while it lies, where a blade or a shot meets it again, and until it goes, long after the simulation has forgotten it. What a cut
 * took from it is the same body's mesh once more, each half without the other's parts. Render only.
 */

import { Vector3 } from 'three';
import type { Entity } from '../../core/ecs';
import { DOLL } from '../../data/dollTuning';
import { GORE_FX } from '../../data/gore';
import { matterOf } from '../../data/impact';
import type { BloodKind } from '../../data/gore';
import type { Game } from '../../systems/components';
import { moveDef } from '../../systems/actions';
import { isPilot, pilotOf } from '../../systems/seats';
import type { Blood } from '../blood';
import { bladeLine } from '../drawnBlade';
import type { BonePlaces, Doll } from '../physics/doll';
import { cutAt, dollPlan, planAhead, planOn, shareOf } from '../physics/dollPlan';
import type { PhysicsHost } from '../physics/host';
import { knock, KNOCKS } from '../physics/knocks';
import { SKIN_HEADER, SKIN_PARTS, SKIN_WOUNDS } from '../shaders/skinRow';
import { writeBone } from './modelBones';
import { pushOf, type Blow } from './modelBlows';
import type { Posed } from './bodyPoints';
import { drapeBones } from './modelDrape';
import type { CreatureModel } from './modelFormat';
import type { GoreBody, ModelGore } from './modelGore';
import { partJoints, partNear } from './modelParts';
import { createPose, pointOn, sampleClip, skinTexels, type ChainState, type Placement, type PoseScratch } from './modelPose';

/** What is taken over, as it was last drawn. */
export interface Slain {
  id: Entity; key: string; model: CreatureModel; skin: string; place: Placement;
  chains: ChainState; gore: GoreBody;
  s: PoseScratch; // its bones now
}

/** What a killing blow does to the body that falls (render/models/modelGore.ts tells it). */
export interface FallenBlows {
  /** It landed at (x, y, z) on `bone` of the part called `part`. */
  struck(blow: Blow, bone: number, part: string, x: number, y: number, z: number): void;
  /** Whether what hangs from `part` is light enough for that blow to take off. */
  takes(part: number, share: number): boolean;
  /** It is cut away at `part`; false: that is no body of its own, and falls as a stiff piece. */
  cut(part: number): boolean;
}

export interface Lying extends FallenBlows {
  readonly id: Entity;
  readonly posed: Posed;
  /** 0..1: how far it has gone. */
  readonly gone: number;
  /** The middle of its trunk now. */
  readonly middle: { x: number; y: number; z: number };
}

interface Record_ extends Lying {
  trail: { x: number; z: number }; // where it left its last smear
  slain: Omit<Slain, 's'>;
  doll: Doll;
  row: Float32Array; // its row as it was drawn last, whole
  half: Float32Array | null; // and that of what was cut from it
  table: number[]; // which parts that half does not show (the part it was cut at + 1), and which it does (0)
  hurt: number; // the bone the blow that killed it met
  ws: Float32Array;
  since: number;
  going: number; // when it began to go; Infinity: not yet
  span: number; // and how long it takes over it
  held: boolean; // it lies still and its rows are as they should be
  pooled: number; // the pools it has laid
  kind: BloodKind;
  fresh: boolean; // taken over in this very frame
  swing: number; // the last swing that met it
  gone: number;
}

type Put = (model: CreatureModel, skin: string, x: number, y: number, z: number) => { rows: Float32Array; o: number } | null;

export interface ModelFallen {
  /** `model` is about: what its body would need to fall is made ready, a little each frame. */
  ready(model: CreatureModel): void;
  /** Notes how a living body moves: what it carries into its fall. */
  track(id: Entity, s: PoseScratch, time: number): void;
  /** Takes the body of one just slain; undefined where there is no physics, or no body to fall. */
  take(slain: Slain, time: number): Lying | undefined;
  /** The row it was drawn with, once it is whole: what the body is drawn from after. */
  hold(id: Entity, row: Float32Array): void;
  of(id: Entity): Lying | undefined;
  /** Where the body of `id` lies and how far it has gone, also once its creature is forgotten. */
  state(id: Entity): { x: number; z: number; ghost: number; dissolve: number } | undefined;
  release(id: Entity): void;
  /** Moves the fallen to where they are now and draws each; how many rows that took. */
  draw(time: number, dt: number, put: Put): number;
  forget(live: ReadonlySet<Entity>): void;
  readonly count: number;
}

const [hilt, end, ahead, at] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];

interface Way { a: BonePlaces; b: BonePlaces; dt: number; at: number }

const smooth = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

export function createModelFallen(g: Game, host: PhysicsHost | undefined, blood: Blood | undefined, gore: ModelGore): ModelFallen {
  const lying = new Map<Entity, Record_>();
  const left: Record_[] = []; // those whose creature the simulation has let go
  const ways = new Map<Entity, Way>();
  let mats = new Float32Array(64 * 12);
  let swings = 0;
  const swinging = new Map<Entity, number>(); // each pilot's swing now
  const shots: { from: { x: number; y: number; z: number }; to: { x: number; y: number; z: number } }[] = [];
  g.events.on('Swung', ({ entity }) => { if (isPilot(g, entity)) swinging.set(entity, ++swings); });
  g.events.on('Shot', ({ from, to }) => { if (lying.size + left.length) shots.push({ from: { ...from }, to: { ...to } }); });
  const drop = (r: Record_): void => {
    host?.fallen?.remove(r.doll);
    KNOCKS.of.delete(r.id);
  };
  host?.onClear(() => {
    lying.clear();
    left.length = 0;
    KNOCKS.of.clear();
  });
  const all = (): Record_[] => [...lying.values(), ...left];

  /** Writes the bones of one side of `r` into its row, and (for the body) its matrices. */
  const lay = (r: Record_, side: 0 | 1, s: PoseScratch, dt: number, time: number): void => {
    const { model, place, chains } = r.slain;
    const row = side ? r.half! : r.row;
    r.doll.places(s, side);
    s.ws.set(r.ws);
    const m = r.doll.middle(side);
    Object.assign(place, { x: m[0], y: g.world.ground(m[0], m[2]), z: m[2] });
    const out = side ? (mats = mats.length < model.bones.length * 12 ? new Float32Array(model.bones.length * 12) : mats) : r.posed.mats;
    model.bones.forEach((b, i) => writeBone(out, i * 12, s.wq, i * 4, s.wp[i * 3], s.wp[i * 3 + 1], s.wp[i * 3 + 2], b.at, place.scale, s.ws, i * 3));
    if (!side && model.drapes.length) drapeBones(model, s, out, 0, place, chains.drape, dt, time, chains.phase);
    skinTexels(model, s, place, row, SKIN_HEADER * 4);
    row[9] = place.y;
    [row[12], row[13], row[14]] = [place.x, place.y, place.z];
    if (!side) Object.assign(r.middle, { x: m[0], y: m[1], z: m[2] });
  };
  const scratch = new Map<CreatureModel, PoseScratch>();

  /** A blow on a body that lies there: it is pushed, it is marked, it bleeds. */
  const meet = (r: Record_, blow: Blow, time: number): boolean => {
    const { model, place } = r.slain;
    let near = null as ReturnType<typeof partNear>;
    for (let i = 0; i < blow.points.length; i += 3) {
      const h = partNear(model, r.posed.mats, place.scale, blow.points[i], blow.points[i + 1], blow.points[i + 2]);
      if (h && (!near || h.gap < near.gap)) near = h;
    }
    if (!near || near.gap > (blow.kind === 'shot' ? 0.02 : DOLL.lie.near)) return false;
    r.struck(blow, near.bone, '', near.x, near.y, near.z);
    r.slain.gore.blows.push(blow);
    gore.settle(r.slain.gore, { id: r.id, model, skin: r.slain.skin, key: r.slain.key, mats: r.posed.mats, scale: place.scale, rows: r.row, o: 0, time, dissolve: 0, spent: time - r.since > 3 });
    gore.fill(r.slain.gore, r.row, 0);
    knock({ time, at: { x: near.x, y: near.y, z: near.z }, speed: 2, mass: r.doll.plan.mass * 0.1, matter: matterOf(r.slain.key), whole: false });
    r.held = false;
    return true;
  };

  /** What the investigators' swings and shots meet of the fallen. */
  const disturb = (time: number): void => {
    for (const shot of shots.splice(0)) {
      const [dx, dy, dz] = [shot.to.x - shot.from.x, shot.to.y - shot.from.y, shot.to.z - shot.from.z];
      const l = Math.hypot(dx, dy, dz) || 1;
      for (const r of all()) {
        const t = ((r.middle.x - shot.from.x) * dx + (r.middle.y - shot.from.y) * dy + (r.middle.z - shot.from.z) * dz) / l;
        if (t < 0 || t > l + 1 || time - r.since < 0.2) continue;
        const points: number[] = [];
        for (let k = t - r.slain.place.scale * r.slain.model.height * 0.6; k < Math.min(l + 0.3, t + r.slain.place.scale * r.slain.model.height * 0.6); k += 0.06) points.push(shot.from.x + (dx / l) * k, shot.from.y + (dy / l) * k, shot.from.z + (dz / l) * k);
        if (points.length && meet(r, { kind: 'shot', points, dx: dx / l, dy: dy / l, dz: dz / l, ax: -dx / l, az: -dz / l, heavy: false, cuts: false, kill: false, weight: 0.4, arm: 'revolver' }, time)) break;
      }
    }
    for (const [id, n] of swinging) {
      const [a, weapon] = [g.ecs.c.actor.get(id), pilotOf(g, id)?.weapon];
      const def = a && moveDef(a);
      const hit = def?.hit;
      if (!a || !weapon || !hit || a.frame >= hit.window[1]) {
        swinging.delete(id);
        continue;
      }
      if (a.frame < hit.window[0]) continue;
      const every = all().filter((r) => r.swing !== n);
      if (!every.length || !bladeLine(g, id, weapon, a, def, Math.min(def.frames - 1, a.frame + 1), hilt, end)) continue;
      ahead.copy(end);
      bladeLine(g, id, weapon, a, def, a.frame, hilt, end);
      ahead.sub(end); // (the way its end goes)
      if (ahead.lengthSq() < 1e-6) ahead.subVectors(end, hilt);
      const { x: dx, y: dy, z: dz } = ahead.normalize();
      const reach = hilt.distanceTo(end);
      const points: number[] = [];
      for (let k = 0; k <= 6; k++) at.lerpVectors(hilt, end, 0.3 + (0.7 * k) / 6).toArray(points, k * 3); // (what the drawn blade truly comes to is met: one swung at the height of a man's chest passes over what lies)
      const level = Math.hypot(hilt.x - end.x, hilt.z - end.z) || 1;
      const from = { ax: (hilt.x - end.x) / level, az: (hilt.z - end.z) / level };
      for (const r of every) {
        if (Math.hypot(r.middle.x - end.x, r.middle.z - end.z) > reach + r.slain.model.height * r.slain.place.scale) continue;
        const heavy = (a.move ?? '').startsWith('heavy') || hit.poise >= 30;
        if (meet(r, { kind: hit.thrust ? 'stab' : 'cut', points, dx, dy, dz, ...from, heavy, cuts: false, kill: false, weight: 0.5, arm: pushOf(g, id) }, time)) r.swing = n;
      }
    }
  };

  /** What it bleeds into the ground as it lies: at the wound that killed it and under its trunk, spreading for as long as a body runs dry. */
  const bleed = (r: Record_, time: number): void => {
    if (!blood) return;
    const slid = Math.hypot(r.middle.x - r.trail.x, r.middle.z - r.trail.z);
    if (slid > DOLL.lie.smear) {
      const low = r.middle.y - g.world.ground(r.middle.x, r.middle.z) < 0.3 * r.slain.model.height * r.slain.place.scale;
      if (low && time - r.since > 0.4 && r.gone === 0) blood.smear(r.trail, r.middle, r.kind, 0.35, time);
      r.trail = { x: r.middle.x, z: r.middle.z };
    }
    if (r.pooled >= 2) return;
    const size = Math.min(2.4, GORE_FX.poolSize[0] * (0.7 + 0.5 * r.slain.place.scale * r.slain.model.height));
    const age = time - r.since;
    const { pool } = DOLL.lie;
    const down = r.doll.still || r.middle.y - g.world.ground(r.middle.x, r.middle.z) < pool.low * r.slain.model.height * r.slain.place.scale;
    if (r.pooled === 0 && age > pool.first[0] && (down || age > pool.first[1])) {
      r.pooled = 1;
      const w = r.slain.gore.wounds;
      const last = ((r.slain.gore.next + SKIN_WOUNDS.most - 1) % SKIN_WOUNDS.most) * 8;
      const at = { ...r.middle };
      if (w[last + 3] > 0) pointOn(r.posed.mats, 0, r.hurt, [w[last], w[last + 1], w[last + 2]], at);
      blood.pool(at.x, at.z, r.kind, size * pool.size[0], time, pool.grow[0]);
    } else if (r.pooled === 1 && age > pool.second) {
      r.pooled = 2;
      blood.pool(r.middle.x, r.middle.z, r.kind, size * pool.size[1], time, pool.grow[1]);
    }
  };

  return {
    get count() { return lying.size + left.length; },
    ready: planAhead,
    track(id, s, time) {
      let w = ways.get(id);
      if (!w || w.b.wq.length !== s.wq.length) {
        const copy = (): BonePlaces => ({ wq: s.wq.slice(), wp: s.wp.slice() });
        ways.set(id, (w = { a: copy(), b: copy(), dt: 0, at: time }));
        return;
      }
      let moved = 0;
      for (let i = 0; i < s.wp.length; i++) moved = Math.max(moved, Math.abs(s.wp[i] - w.b.wp[i]));
      if (moved < 1e-4 && time - w.at < 0.25) return; // (held a moment by the blow: what it was doing before is what it carries on)
      [w.a, w.b] = [w.b, w.a];
      w.b.wq.set(s.wq);
      w.b.wp.set(s.wp);
      [w.dt, w.at] = [time - w.at, time];
    },
    take(slain, time) {
      const known = lying.get(slain.id);
      if (known) return known;
      const plan = host?.fallen && dollPlan(slain.model);
      if (!plan || !host.kit) return undefined;
      const { model, s } = slain;
      const way = ways.get(slain.id);
      const death = model.clips.get('death');
      const pose = createPose(model.bones.length);
      const joints = partJoints(model);
      const children: number[][] = model.bones.map(() => []);
      model.bones.forEach((b, i) => { if (b.parent >= 0) children[b.parent].push(i); });
      const below = (part: number): Set<number> => { // every bone that hangs from the part's joint
        const out = new Set<number>();
        const go = (b: number): void => { out.add(b); children[b].forEach(go); };
        go(joints[part].bone);
        return out;
      };
      const goneBones = new Set<number>();
      slain.gore.cut.forEach((c, p) => { if (c >= 0) for (const b of below(c === p ? p : c)) goneBones.add(b); });
      const doll = host.kit.createDoll(host.fallen!, {
        plan, bones: model.bones.length, rest: (b) => model.bones[b].at, now: s, scale: slain.place.scale, matter: matterOf(slain.key),
        was: way && way.dt > 0 ? way.a : undefined, dt: way?.dt ?? 0,
        ground: (x, z) => g.world.ground(x, z), gone: (b) => goneBones.has(b), parent: (b) => model.bones[b].parent,
        dying: (t) => (death ? (sampleClip(death, Math.min(death.frames, t * 60), pose), pose.rot) : null),
      });
      const { s: _, ...rest } = slain;
      const r: Record_ = {
        id: slain.id, slain: rest, doll, row: new Float32Array(0), fresh: true, half: null, table: [], hurt: plan.bodies[plan.trunk].bone, ws: s.ws.slice(), since: time, going: Infinity, span: DOLL.lie.going, held: false, pooled: 0,
        kind: blood?.kindOf(slain.id) ?? 'none', swing: Math.max(0, ...swinging.values()), gone: 0, middle: { ...slain.place }, trail: { x: slain.place.x, z: slain.place.z },
        posed: { model, mats: new Float32Array(model.bones.length * 12), scale: slain.place.scale },
        struck(blow, bone, part, x, y, z) {
          if (blow.kill) r.hurt = bone;
          if (part === 'head' && (blow.kind === 'shot' || blow.heavy)) doll.slack(DOLL.muscle.off);
          else doll.slack(DOLL.muscle.struck, bone);
          doll.strike(bone, [x, y, z], [blow.dx, blow.dy, blow.dz], blow.push ?? 12);
        },
        takes: (part, share) => {
          const its = below(part);
          return !cutAt(plan, its) || shareOf(plan, its) <= share;
        },
        cut(part) {
          if (!doll.cut(below(part))) return false;
          r.half = new Float32Array(0);
          r.table = joints.map((_, p) => (joints[part].below.includes(p) ? slain.gore.cut[p] + 1 : part + 1)); // (what was cut from it before stays off it)
          return true;
        },
      };
      lying.set(slain.id, r);
      KNOCKS.of.add(slain.id);
      const every = all();
      if (every.length > DOLL.lie.crowd) {
        const oldest = every.filter((o) => o.going === Infinity).sort((a, b) => a.since - b.since)[0];
        if (oldest) [oldest.going, oldest.span] = [time, DOLL.lie.crowdGoing];
      }
      return r;
    },
    hold(id, row) {
      const r = lying.get(id);
      if (!r) return;
      r.row = row.slice();
      if (!r.half) return;
      r.half = row.slice();
      r.half.set(r.table, SKIN_PARTS.at * 4);
    },
    of: (id) => lying.get(id),
    state(id) {
      const r = lying.get(id) ?? left.find((l) => l.id === id);
      return r && { x: r.middle.x, z: r.middle.z, ghost: 0, dissolve: r.gone };
    },
    release(id) {
      const r = lying.get(id);
      if (!r) return;
      drop(r);
      lying.delete(id);
    },
    draw(time, dt, put) {
      planOn(1.2);
      disturb(time);
      let drawn = 0;
      for (const r of all()) {
        if (!r.row.length) continue;
        if (r.fresh) { // (this frame it was drawn where it stood)
          r.fresh = false;
          continue;
        }
        const { model, skin } = r.slain;
        if (r.going === Infinity && time - r.since > DOLL.lie.seconds) r.going = time;
        r.gone = Math.min(1, Math.max(0, (time - r.going) / r.span));
        if (r.gone >= 1) {
          drop(r);
          lying.delete(r.id);
          const i = left.indexOf(r);
          if (i >= 0) left.splice(i, 1);
          continue;
        }
        const still = r.doll.still;
        if (!still || !r.held) {
          let s = scratch.get(model);
          if (!s) scratch.set(model, (s = { wq: new Float32Array(model.bones.length * 4), wp: new Float32Array(model.bones.length * 3), ws: new Float32Array(model.bones.length * 3) }));
          if (r.half) lay(r, 1, s, dt, time);
          lay(r, 0, s, dt, time);
          r.held = still;
        }
        gore.run(r.slain.gore, r.id, r.posed.mats, time);
        gore.fill(r.slain.gore, r.row, 0);
        if (r.half) r.half.set(r.slain.gore.wounds, SKIN_WOUNDS.at * 4);
        bleed(r, time);
        for (const row of r.half ? [r.row, r.half] : [r.row]) {
          row[0] = Math.max(0, row[0] - dt * 8); // the flash of the blow
          row[2] = r.gone;
          row[3] = -smooth((time - r.since) / DOLL.eyes); // its eyes go out
          const at = put(model, skin, row[12], row[13], row[14]);
          if (!at) continue;
          at.rows.set(row, at.o);
          drawn++;
        }
      }
      return drawn;
    },
    forget(live) {
      for (const id of ways.keys()) if (!live.has(id)) ways.delete(id);
      for (const [id, r] of lying) if (!live.has(id)) {
        lying.delete(id);
        left.push(r);
      }
    },
  };
}

/**
 * The slain as they are drawn (docs/IMPACT.md §1): on the first frame of an ordinary creature's death its body is handed over to the physics
 * (render/physics/doll.ts), in the pose and at the speed it had, and from then on its bones are where that has them: through its
 * fall, while it lies, where a blade or a shot meets it again, and until it goes, long after the simulation has forgotten it. A limb a blade
 * takes from it (§7), as it falls or as it lies, is a half like the first: flesh, bones, wounds and a weight of its own. Render only.
 */

import { Vector3 } from 'three';
import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import type { Rng } from '../../core/rng';
import { DOLL } from '../../data/dollTuning';
import { CREEPS, GORE_FX } from '../../data/gore';
import { matterOf, PUSH } from '../../data/impact';
import { SIM } from '../../data/tuning';
import type { Game } from '../../systems/components';
import { moveDef } from '../../systems/actions';
import { isPilot, pilotOf } from '../../systems/seats';
import type { Blood } from '../blood';
import { bladeLine } from '../drawnBlade';
import type { BonePlaces, Doll } from '../physics/doll';
import { dollPlan, plans } from '../physics/dollPlan';
import type { PhysicsHost } from '../physics/host';
import { knock, KNOCKS } from '../physics/knocks';
import type { V } from '../physics/turns';
import { SKIN_HEADER } from '../shaders/skinRow';
import type { Posed } from './bodyPoints';
import { tellFaces } from './fallenFaces';
import { layGore, type GoreBody } from './goreBody';
import { writeBone } from './modelBones';
import { pushOf, type Blow } from './modelBlows';
import { pages } from './fleshPage';
import { lengths, type Cut } from './modelCut';
import { drapeBones } from './modelDrape';
import type { CreatureModel } from './modelFormat';
import type { ModelGore } from './modelGore';
import { partNear, type PartHit } from './modelParts';
import { createPose, createScratch, pointOn, sampleClip, skinTexels, type ChainState, type Placement, type PoseScratch } from './modelPose';
import type { Carve, Remnant } from './modelSever';

/** What is taken over, as it was last drawn. */
export interface Slain {
  id: Entity; key: string; model: CreatureModel; skin: string; place: Placement;
  chains: ChainState; gore: GoreBody;
  carve?: Carve; // has what a blade leaves of it drawn
  s: PoseScratch; // its bones now
}

/** What a blow does to the body that falls or lies (render/models/modelGore.ts tells it). */
export interface FallenBlows {
  /** `cut` went through it at `time`, at `at` in the world, `out` the way out of the stump: `piece` is what came off, and falls on its own. False: it does not (it creeps: modelPieces.ts). */
  cut(cut: Cut, piece: GoreBody, at: V3, out: V3, time: number): boolean;
  /** Then: it landed at (x, y, z) on `bone` of the part called `part`. */
  struck(blow: Blow, bone: number, part: string, x: number, y: number, z: number): void;
}

export interface Lying extends FallenBlows {
  readonly id: Entity;
  readonly posed: Posed;
  /** 0..1: how far it has gone. */
  readonly gone: number;
  /** The middle of its trunk now. */
  readonly middle: { x: number; y: number; z: number };
}

/** The slain body itself, or a limb that was cut from it. */
interface Half {
  doll: Doll;
  gore: GoreBody;
  place: Placement;
  posed: Posed;
  row: Float32Array; // as it was drawn last; empty until it was
  middle: V3;
  trail: { x: number; z: number }; // where it left its last smear
  held: boolean; // it lies still and its row is as it should be
  pooled: number; // the pools it has laid
  swing: Map<Entity, number>; // each pilot's last swing that met it
  born: number; // when it became a half of its own
  across: number; // metres: how thick it was where it was cut (0: the body itself)
  blows: FallenBlows;
}

interface Record_ extends Lying {
  slain: Omit<Slain, 's'>;
  halves: Half[]; // the body first
  ws: Float32Array;
  since: number;
  going: number; // when it began to go; Infinity: not yet
  span: number; // and how long it takes over it
  fresh: boolean; // taken over in this very frame
  gone: number;
}

type Put = (model: CreatureModel, skin: string, x: number, y: number, z: number, left: Remnant | null) => { rows: Float32Array; o: number } | null;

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

/** The marks its maker set where a creature sees from. */
const EYES = ['brow', 'eyeL', 'eye', 'face'];

interface Way { a: BonePlaces; b: BonePlaces; dt: number; at: number }

const smooth = (t: number): number => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A limb is off: the blade that went through it at `at` along `dir` carries that end a little way with it, it springs from the stump (`out`), and the rest of it lags and turns over. */
function throwOff(limb: Doll, push: number, dir: V, at: V3, out: V3, rng: Rng): void {
  const { gives, fast, parts, lifts, light, turns } = DOLL.cut;
  const speed = Math.min(fast, (gives * push) / limb.mass);
  const eased = Math.min(1, light / limb.mass);
  const apart = parts[0] + rng() * (parts[1] - parts[0]);
  const v: V = [dir[0] * speed + out.x * apart, dir[1] * speed * 0.5 + out.y * apart + lifts * eased * (0.7 + 0.6 * rng()), dir[2] * speed + out.z * apart];
  const m = limb.middle();
  const arm: V = [at.x - m[0], at.y - m[1], at.z - m[2]];
  const long = Math.hypot(...arm) || 1;
  const about = cross([arm[0] / long, arm[1] / long, arm[2] / long], dir);
  const rate = Math.min(turns, (1.5 * speed) / Math.max(long, 0.08));
  limb.toss(v, [about[0] * rate, about[1] * rate, about[2] * rate]);
}

/** `rng`: the chance each of them falls by. No two falls in the game are alike; a test gives one that it can give again. */
export function createModelFallen(g: Game, host: PhysicsHost | undefined, blood: Blood | undefined, gore: ModelGore, rng: Rng = Math.random): ModelFallen {
  const lying = new Map<Entity, Record_>();
  const left: Record_[] = []; // those whose creature the simulation has let go
  tellFaces(g, (id) => {
    const r = lying.get(id) ?? left.find((l) => l.id === id);
    const eyes = r && EYES.map((name) => r.slain.model.anchors.find((a) => a.name === name)).find((a) => a !== undefined);
    if (!r || !eyes || r.gone > 0 || r.slain.gore.left?.gone?.[eyes.bone]) return null;
    const face = { x: 0, y: 0, z: 0 };
    pointOn(r.halves[0].posed.mats, 0, eyes.bone, eyes.at, face);
    return face;
  });
  const ways = new Map<Entity, Way>();
  let swings = 0;
  const swinging = new Map<Entity, number>(); // each pilot's swing now
  const shots: { from: { x: number; y: number; z: number }; to: { x: number; y: number; z: number } }[] = [];
  g.events.on('Swung', ({ entity }) => { if (isPilot(g, entity)) swinging.set(entity, ++swings); });
  g.events.on('Shot', ({ from, to }) => { if (lying.size + left.length) shots.push({ from: { ...from }, to: { ...to } }); });
  const drop = (r: Record_): void => {
    for (const h of r.halves) {
      host?.fallen?.remove(h.doll);
      h.gore.left?.drop();
    }
    KNOCKS.of.delete(r.id);
  };
  const all = (): Record_[] => [...lying.values(), ...left];
  host?.onClear(() => {
    for (const r of all()) for (const h of r.halves) h.gore.left?.drop();
    for (const id of lying.keys()) gore.renew(id); // (called back while it still fell, it stands up with all its limbs)
    lying.clear();
    left.length = 0;
    KNOCKS.of.clear();
  });

  /** A half of the slain `slain`, that falls as `doll`. */
  const halfOf = (halves: Half[], slain: Record_['slain'], doll: Doll, its: Pick<Half, 'gore' | 'row' | 'born' | 'across'>, mats: Float32Array): Half => {
    const m = doll.middle();
    const taken: { half: Half; cut: Cut; at: V3; out: V3 }[] = []; // by the blow that is being told
    const half: Half = {
      doll, ...its, place: { ...slain.place }, posed: { model: slain.model, mats, scale: slain.place.scale }, middle: { x: m[0], y: m[1], z: m[2] }, trail: { x: m[0], z: m[2] },
      held: false, pooled: 0, swing: new Map(swinging),
      blows: {
        cut(cut, piece, at, out, time) {
          const off = doll.split({ bone: cut.length.bone, at: [cut.at[0], cut.at[1], cut.at[2]], out: [cut.out[0], cut.out[1], cut.out[2]], r: cut.across / 2, off: cut.off });
          if (slain.key.split('#')[0] in CREEPS) { // what is cut from it creeps back, and is no body to the physics: the rest of it is without that weight
            host?.fallen?.remove(off);
            return false;
          }
          const other = halfOf(halves, slain, off, { gore: piece, row: half.row.slice(), born: time, across: cut.across * slain.place.scale }, half.posed.mats.slice());
          other.doll.slack(DOLL.muscle.off); // (nothing drives it any more)
          if (cut.length.neck) doll.slack(DOLL.muscle.off);
          halves.push(other);
          taken.push({ half: other, cut, at, out });
          return true;
        },
        struck(blow, bone, part, x, y, z) {
          const push = blow.push ?? 12;
          const dir: V = [blow.dx, blow.dy, blow.dz];
          for (const t of taken) throwOff(t.half.doll, push, dir, t.at, t.out, rng);
          const last = taken.pop();
          taken.length = 0;
          half.held = false;
          if (last) return void doll.strike(last.cut.length.bone, [last.at.x, last.at.y, last.at.z], dir, push * (1 - DOLL.cut.gives));
          if (part === 'head' && (blow.kind === 'shot' || blow.heavy)) doll.slack(DOLL.muscle.off);
          else doll.slack(DOLL.muscle.struck, bone);
          doll.strike(bone, [x, y, z], dir, push);
        },
      },
    };
    return half;
  };

  /** Writes the bones of one half of `r` into its row and its matrices. */
  const lay = (r: Record_, h: Half, s: PoseScratch, dt: number, time: number): void => {
    const { model, chains } = r.slain;
    const { place, row, posed: { mats } } = h;
    h.doll.places(s);
    s.ws.set(r.ws);
    const m = h.doll.middle();
    Object.assign(place, { x: m[0], y: g.world.ground(m[0], m[2]), z: m[2] });
    model.bones.forEach((b, i) => writeBone(mats, i * 12, s.wq, i * 4, s.wp[i * 3], s.wp[i * 3 + 1], s.wp[i * 3 + 2], b.at, place.scale, s.ws, i * 3));
    if (h === r.halves[0] && model.drapes.length) drapeBones(model, s, mats, 0, place, chains.drape, dt, time, chains.phase); // (what came off keeps its cloth as it hung)
    skinTexels(model, s, place, row, SKIN_HEADER * 4);
    row[9] = place.y;
    [row[12], row[13], row[14]] = [place.x, place.y, place.z];
    Object.assign(h.middle, { x: m[0], y: m[1], z: m[2] });
  };
  const scratch = new Map<CreatureModel, PoseScratch>();

  /** A blow on what lies there: it is pushed, it is marked, it bleeds, and a blade may cut it further. */
  const meet = (r: Record_, h: Half, blow: Blow, time: number): boolean => {
    const { model, skin, key, carve } = r.slain;
    let near = null as PartHit | null;
    for (let i = 0; i < blow.points.length; i += 3) {
      const hit = partNear(model, h.posed.mats, h.place.scale, blow.points[i], blow.points[i + 1], blow.points[i + 2], undefined, h.gore.left?.shapes);
      if (hit && (!near || hit.gap < near.gap)) near = hit;
    }
    if (!near || near.gap > (blow.kind === 'shot' ? 0.02 : DOLL.lie.near)) return false;
    h.gore.blows.push(blow);
    gore.settle(h.gore, { id: r.id, model, skin, key, mats: h.posed.mats, scale: h.place.scale, rows: h.row, o: 0, time, dissolve: 0, spent: time - r.since > 3, lies: true, carve, falls: h.blows });
    knock({ time, at: { x: near.x, y: near.y, z: near.z }, speed: 2, mass: h.doll.mass * 0.1, matter: matterOf(key), whole: false });
    return true;
  };

  const everyHalf = (): [Record_, Half][] => all().flatMap((r) => r.halves.map((h): [Record_, Half] => [r, h]));

  /** What the investigators' swings and shots meet of the fallen. */
  const disturb = (time: number): void => {
    for (const shot of shots.splice(0)) {
      const [dx, dy, dz] = [shot.to.x - shot.from.x, shot.to.y - shot.from.y, shot.to.z - shot.from.z];
      const l = Math.hypot(dx, dy, dz) || 1;
      const along = (h: Half): number => ((h.middle.x - shot.from.x) * dx + (h.middle.y - shot.from.y) * dy + (h.middle.z - shot.from.z) * dz) / l;
      for (const { r, h, t } of everyHalf().map(([r, h]) => ({ r, h, t: along(h) })).sort((a, b) => a.t - b.t)) { // (the nearest first: it goes no further)
        if (t < 0 || t > l + 1 || time - h.born < 0.2) continue;
        const points: number[] = [];
        const about = h.place.scale * r.slain.model.height * 0.6;
        for (let k = t - about; k < Math.min(l + 0.3, t + about); k += 0.06) points.push(shot.from.x + (dx / l) * k, shot.from.y + (dy / l) * k, shot.from.z + (dz / l) * k);
        if (points.length && meet(r, h, { kind: 'shot', points, dx: dx / l, dy: dy / l, dz: dz / l, ax: -dx / l, az: -dz / l, heavy: false, cuts: false, kill: false, weight: 0.4, arm: 'revolver' }, time)) break;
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
      const every = everyHalf().filter(([, h]) => h.swing.get(id) !== n);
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
      const heavy = (a.move ?? '').startsWith('heavy') || hit.poise >= 30;
      const cuts = !hit.thrust;
      const edge = cuts ? { from: { x: hilt.x, y: hilt.y, z: hilt.z }, to: { x: end.x, y: end.y, z: end.z }, way: { x: dx, y: dy, z: dz } } : undefined;
      const arm = pushOf(g, id);
      for (const [r, h] of every) {
        if (Math.hypot(h.middle.x - end.x, h.middle.z - end.z) > reach + r.slain.model.height * h.place.scale) continue;
        if (meet(r, h, { kind: cuts ? 'cut' : 'stab', points, dx, dy, dz, ...from, heavy, cuts, kill: false, weight: 0.5, arm, push: arm && PUSH[arm][heavy ? 1 : 0], edge }, time)) h.swing.set(id, n);
      }
    }
  };

  /** What a half bleeds into the ground: the body at its worst wound and under its trunk, spreading for as long as it runs dry; a limb from its cut end, once it is at rest. */
  const bleed = (r: Record_, h: Half, time: number): void => {
    if (!blood) return;
    const { spilt } = h.gore;
    const tall = h.place.scale * r.slain.model.height;
    const over = h.middle.y - g.world.ground(h.middle.x, h.middle.z);
    const age = time - h.born;
    if (Math.hypot(h.middle.x - h.trail.x, h.middle.z - h.trail.z) > DOLL.lie.smear) {
      if (over < 0.3 * tall && age > 0.4 && r.gone === 0) blood.smear(h.trail, h.middle, spilt, h.across ? 0.12 : 0.35, time);
      h.trail = { x: h.middle.x, z: h.middle.z };
    }
    if (h.pooled >= (h.across ? 1 : 2)) return;
    const { pool } = DOLL.lie;
    const size = Math.min(2.4, GORE_FX.poolSize[0] * (0.7 + 0.5 * tall));
    const down = h.doll.still || over < pool.low * tall;
    if (h.pooled === 0 && age > pool.first[0] && (down || age > pool.first[1])) {
      h.pooled = 1;
      const at = { ...h.middle };
      const { leaks } = h.gore.bleeding;
      const worst = leaks.reduce((a: (typeof leaks)[number] | undefined, l) => (!a || l.bad > a.bad ? l : a), undefined);
      if (worst) pointOn(h.posed.mats, 0, worst.bone, worst.at, at);
      blood.pool(at.x, at.z, spilt, h.across ? Math.min(pool.limb[1], pool.limb[0] * h.across) : size * pool.size[0], time, pool.grow[0]);
    } else if (h.pooled === 1 && age > pool.second) {
      h.pooled = 2;
      blood.pool(h.middle.x, h.middle.z, spilt, size * pool.size[1], time, pool.grow[1]);
    }
  };

  return {
    get count() { return lying.size + left.length; },
    ready: plans.want,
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
      const gone = slain.gore.left?.gone;
      const doll = host.kit.createDoll(host.fallen!, {
        plan, bones: model.bones.length, rest: (b) => model.bones[b].at, now: s, scale: slain.place.scale, matter: matterOf(slain.key),
        was: way && way.dt > 0 ? way.a : undefined, dt: way?.dt ?? 0,
        ground: (x, z) => g.world.ground(x, z), gone: (b) => !!gone?.[b], parent: (b) => model.bones[b].parent, rng,
        dying: (t) => (death ? (sampleClip(death, Math.min(death.frames, t * 60), pose), pose.rot) : null),
      });
      const { s: _, ...rest } = slain;
      const halves: Half[] = [];
      const body = halfOf(halves, rest, doll, { gore: slain.gore, row: new Float32Array(0), born: time, across: 0 }, new Float32Array(model.bones.length * 12));
      halves.push(body);
      slain.gore.kept = true;
      const r: Record_ = { id: slain.id, slain: rest, halves, ws: s.ws.slice(), since: time, going: Infinity, span: DOLL.lie.going, fresh: true, gone: 0, middle: body.middle, posed: body.posed, ...body.blows };
      lying.set(slain.id, r);
      host.fallen!.hang((g.ecs.c.actor.get(slain.id)?.hitstop ?? 0) / SIM.hz); // (the blow that killed it hangs a moment, and it with the blow)
      KNOCKS.of.add(slain.id);
      const every = all();
      if (every.length > DOLL.lie.crowd) {
        const oldest = every.filter((o) => o.going === Infinity).sort((a, b) => a.since - b.since)[0];
        if (oldest) [oldest.going, oldest.span] = [time, DOLL.lie.crowdGoing];
      }
      return r;
    },
    hold(id, row) {
      for (const h of lying.get(id)?.halves ?? []) h.row = row.slice();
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
      gore.renew(id);
    },
    draw(time, dt, put) {
      if (!plans.on(1.2) && !lengths.on(1.2)) pages.on(1.2);
      disturb(time);
      let drawn = 0;
      for (const r of all()) {
        if (!r.halves[0].row.length) continue;
        if (r.fresh) { // (this frame it was drawn where it stood)
          r.fresh = false;
          continue;
        }
        const { model, skin } = r.slain;
        if (r.going === Infinity && time - r.since > DOLL.lie.seconds) r.going = time;
        r.gone = Math.min(1, Math.max(0, (time - r.going) / r.span));
        if (r.gone >= 1) {
          drop(r);
          if (lying.delete(r.id)) gore.renew(r.id); // (its creature is still known, and may be called back: whole)
          const i = left.indexOf(r);
          if (i >= 0) left.splice(i, 1);
          continue;
        }
        let s = scratch.get(model);
        if (!s) scratch.set(model, (s = createScratch(model.bones.length)));
        for (const h of r.halves) {
          const still = h.doll.still;
          if (!still || !h.held) {
            lay(r, h, s, dt, time);
            h.held = still;
          }
          gore.run(h.gore, h.posed.mats, time);
          bleed(r, h, time);
          const { row } = h;
          layGore(h.gore, row, 0);
          row[0] = Math.max(0, row[0] - dt * 8); // the flash of the blow
          row[2] = r.gone;
          row[3] = -smooth((time - r.since) / DOLL.eyes); // its eyes go out
          const at = put(model, skin, row[12], row[13], row[14], h.gore.left);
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

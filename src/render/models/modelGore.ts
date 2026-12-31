/**
 * A body struck and cut (docs/CREATURE_MODELS.md §11; docs/IMPACT.md §7), on the picture's side alone. A landed blow's path (modelBlows.ts) is
 * met against what there is of the body as the bones have it: the part it meets flinches along the blow, a wound stays where it landed
 * (a sphere in the rest pose, so it rides the skin), and a killing blade goes through as much as the arm behind it can (limbCut.ts). What it
 * takes off is flesh of its own from then on (modelSever.ts): a body to the physics (modelFallen.ts), or a piece (modelPieces.ts); both ends bleed
 * (modelBleed.ts), and what lies slain may be cut further. In the fight only a part no blow of its own uses comes off (`sever: 'any'`).
 * Settings › Accessibility › Gore governs it all (GORE_SETTING).
 */

import type { Entity } from '../../core/ecs';
import type { V3 } from '../../core/geom';
import { matterOf } from '../../data/impact';
import { BLEED, BURSTS, comesApart, CREEPS, GOBBETS, GORE_FX, goreOf, isWet, type BurstHow } from '../../data/gore';
import { RAGGED, STUMP } from '../../data/stumpTuning';
import type { Game } from '../../systems/components';
import { GORE_SETTING, type Blood } from '../blood';
import { modelMatter } from '../creatureMatter';
import { SKIN_WOUNDS } from '../shaders/skinRow';
import { fleshOf } from './flesh';
import { createGoreBody, layGore, nextWound, type GoreBody } from './goreBody';
import { severing } from './limbCut';
import { BLOW_CODE, createBlowReader, WOUNDS, type Blow } from './modelBlows';
import { CLOSES, CLOSING, gleamOf, onCloth } from './modelGleam';
import { cutThrough, insideOf, lengthsOf, mayCut, wayOut, type Cut } from './modelCut';
import type { FallenBlows } from './modelFallen';
import type { CreatureModel } from './modelFormat';
import { bleed as bleeds, type Leak } from './modelBleed';
import { partJoints, partNear, restOf, restWay, wayNow, type PartHit } from './modelParts';
import { createModelPieces, type OwnerOf, type PutPiece } from './modelPieces';
import { copyPose, createPose, pointOn, type Pose } from './modelPose';
import { remnantOf, type Carve } from './modelSever';
import { severedAt } from './severings';

export type { GoreBody } from './goreBody';

export const MODEL_GORE = {
  wound: { cut: 0.085, crush: 0.14, stab: 0.05, shot: 0.05, burn: 0.15 }, // metres across (half), for a man-sized body
  near: 0.45, // a path further than this from every part marks nothing
  kick: [3.2, 4.8] as const, // how fast the struck part is thrown, rad/s: a blow, a heavy one
  spring: [190, 17] as const, // and how it comes back: stiffness, damping
  step: 1 / 60, // ...reckoned in steps no longer than this (s), however long ago it was drawn
  ear: 0.2, // the chance a cut about the head takes a part no blow uses (2026-12-02: one in five, not two)
  gape: 1.45, // a killing cut that could not go through a limb opens it so much wider
};

type Point = readonly [x: number, y: number, z: number];

export interface GoreContext {
  id: Entity; model: CreatureModel; skin: string; key: string; mats: Float32Array; scale: number; rows: Float32Array; o: number; time: number; dissolve: number;
  spent?: boolean; // it has long been dead
  lies?: boolean; // it lies there slain: any blade may cut it further
  carve?: Carve; // has what is left of it drawn; none: it is not
  /** Told of every blow that met it, whether or not it leaves a mark: the part of it that was nearest, the place on that one's skin, and the way that faces, in the world. */
  met?: (blow: Blow, hit: PartHit, at: Point, out: Point) => void;
  falls?: FallenBlows;
  jolt?: (blow: Blow, bone: number, x: number, y: number, z: number) => void;
}

export interface ModelGore {
  body(id: Entity, model: CreatureModel): GoreBody;
  /** The pose with the struck part's flinch laid over it, for a body facing `yaw`. */
  flinch(b: GoreBody, model: CreatureModel, pose: Pose, yaw: number, dt: number): Pose;
  /** Writes a row's part table and wounds. */
  fill(b: GoreBody, rows: Float32Array, o: number): void;
  /** Lets the wounds of a body whose bones are placed (`mats`) bleed. */
  run(b: GoreBody, mats: Float32Array, time: number): void;
  /** Once its bones are placed: what struck it since it was last drawn is met against what there is of it. */
  settle(b: GoreBody, c: GoreContext): void;
  /** Steps the severed pieces the physics does not have and draws each (modelPieces.ts). */
  pieces(time: number, dt: number, put: PutPiece, state: OwnerOf): void;
  /** `id` stands up whole again: nothing has touched it. */
  renew(id: Entity): void;
  forget(live: ReadonlySet<Entity>): void;
}

const P = { x: 0, y: 0, z: 0 };
const AXIS = { x: 0, y: 0, z: 0 };
type Hit = PartHit;

export function createModelGore(g: Game, blood: Blood | undefined, has: (id: Entity) => boolean): ModelGore {
  const bodies = new Map<Entity, GoreBody>();
  const pieces = createModelPieces((x, z) => g.world.ground(x, z), blood);
  const flinched = new Map<CreatureModel, Pose>();
  const reader = createBlowReader(g);
  g.events.on('Hit', (e) => {
    if (e.lingering || !has(e.target) || !WOUNDS.has(e.outcome) || e.damage <= 0) return;
    const blow = reader.read(e.attacker, e.target, e.outcome, e.damage);
    if (blow) bodies.get(e.target)?.blows.push(blow);
  });
  g.events.on('BoltLanded', (e) => { // fire that lands on a body chars it where it landed (its Hit, just before, is taken back for the mark)
    if (e.on !== 'body' || !e.fire) return;
    for (const [id, b] of bodies) {
      const t = g.ecs.c.transform.get(id);
      const last = b.blows[b.blows.length - 1];
      if (t && last && Math.hypot(t.pos.x - e.at.x, t.pos.z - e.at.z) < 1.6) [last.kind, last.points] = ['burn', [e.at.x, e.at.y, e.at.z]];
    }
  });
  const letGo = (b: GoreBody): void => {
    if (!b.kept) b.left?.drop();
  };

  /** `cut` goes through the body: what came off is one of its own, and both bleed. */
  const sever = (b: GoreBody, c: GoreContext, cut: Cut, blow: Blow): void => {
    const matter = matterOf(c.key);
    const { bone } = cut.length;
    const piece = createGoreBody(c.model, b.spilt);
    b.left ??= remnantOf(c.model, c.carve);
    piece.left = b.left.sever(cut, { matter, ragged: RAGGED[blow.arm ?? 'cane'] }, c.time);
    piece.kept = true;
    piece.wounds.set(b.wounds);
    piece.born.set(b.born);
    piece.next = b.next;
    const past = (l: Leak): boolean => cut.off[l.bone] > 0 || (l.bone === bone && [0, 1, 2].reduce((s, k) => s + (l.at[k] - cut.at[k]) * cut.out[k], 0) > 0);
    const { leaks } = b.bleeding;
    piece.bleeding = { leaks: leaks.filter(past), stopped: c.time - BLEED.pumps }; // (no heart drives what is cut off)
    leaks.splice(0, leaks.length, ...leaks.filter((l) => !past(l)));

    if (isWet(b.spilt)) for (const [half, way] of [[b, 1], [piece, -1]] as const) { // the skin about the cut is soaked, and it runs on from there
      const wound = nextWound(half, c.time);
      half.wounds.set([...cut.at, (STUMP.soaks * cut.across) / 2, 0, 0, 0, BLOW_CODE.cut], wound * 8);
      half.bleeding.leaks.push({
        wound, bone, at: [...cut.at], out: [cut.out[0] * way, cut.out[1] * way, cut.out[2] * way], bad: Math.min(1, (cut.across * c.scale) / STUMP.runs), stump: cut.across / 2, born: c.time, next: c.time, jet: 0,
      });
    }
    const [at, out]: [V3, V3] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
    pointOn(c.mats, 0, bone, cut.at, at);
    wayNow(c.mats, bone, cut.out, out);
    const level = Math.hypot(blow.dx, blow.dz) || 1;
    const [ux, uz] = [blow.dx / level, blow.dz / level];
    blood?.burst({ at, way: { x: ux, y: 0.2, z: uz }, out, how: 'stump', weight: 0.9, spent: c.spent, share: Math.min(1.6, (cut.across * c.scale) / STUMP.floods), tall: c.scale * c.model.height }, b.spilt, c.time);
    severedAt({ time: c.time, at, matter, inside: insideOf(c.model, cut.length, matter), across: cut.across * c.scale });
    if (!c.falls?.cut(cut, piece, at, out, c.time)) pieces.loosen(c, cut, piece, at, [ux, uz]);
  };

  /** What a blade takes off what it struck: whether anything, and whether it stayed in a limb it could not go through. */
  const takes = (b: GoreBody, c: GoreContext, blow: Blow, hit: Hit): { off: boolean; opened: boolean } => {
    if (!blow.cuts || !comesApart(c.key)) return { off: false, opened: false };
    const flesh = b.left?.flesh ?? fleshOf(c.model);
    const lost = b.left?.lost ?? new Uint8Array(c.model.bones.length);
    if (blow.kill || c.lies) {
      const { off, opened } = severing(
        { model: c.model, mats: c.mats, scale: c.scale, flesh, may: mayCut(c.model), lost, matter: matterOf(c.key) },
        { edge: blow.edge, points: blow.points, arm: blow.arm ?? 'cane', heavy: blow.heavy, sure: c.key.split('#')[0] in CREEPS },
      );
      for (const cut of off) sever(b, c, cut, blow);
      return { off: off.length > 0, opened: opened !== null };
    }
    if (Math.random() >= MODEL_GORE.ear) return { off: false, opened: false };
    const [joints, loose] = [partJoints(c.model), mayCut(c.model, true)]; // in the fight, only what no blow of its own uses
    const l = lengthsOf(c.model).find((x) => loose[x.bone] && !lost[x.bone] && (x.part === hit.part || joints[x.part].parent === hit.part));
    const cut = l && cutThrough(c.model, flesh, l, 0.3, wayOut(l));
    if (cut) sever(b, c, cut, blow);
    return { off: !!cut, opened: false };
  };

  /** What the blow throws out of it at `at`, going its own way, `out` the way out of the flesh there. */
  const burst = (b: GoreBody, c: GoreContext, blow: Blow, how: BurstHow, at: V3, out: V3, share = 1): void => {
    const weight = Math.min(1, blow.weight + (blow.heavy ? 0.2 : 0));
    blood?.burst({ at, way: { x: blow.dx, y: blow.dy, z: blow.dz }, out, how, weight, share, kill: blow.kill, spent: c.spent, tall: c.scale * c.model.height, matter: matterOf(c.key) }, b.spilt, c.time, modelMatter(c.model.meta));
  };

  /** A wound just made (its place `wound`) runs from now on; a round goes on through the part it struck, and out of it. */
  const opened = (b: GoreBody, c: GoreContext, blow: Blow, hit: Hit, wound: number): void => {
    if (blow.kind === 'burn' || !isWet(b.spilt)) return; // (what is burnt is seared shut)
    const leak = (place: number): void => {
      const o = place * 8;
      const at: [number, number, number] = [b.wounds[o], b.wounds[o + 1], b.wounds[o + 2]];
      restOf(c.mats, hit.bone, hit.nx, hit.ny, hit.nz, AXIS);
      const out = [at[0] - AXIS.x, at[1] - AXIS.y, at[2] - AXIS.z];
      const l = Math.hypot(out[0], out[1], out[2]) || 1;
      b.bleeding.leaks.push({ wound: place, bone: hit.bone, at, out: [out[0] / l, out[1] / l, out[2] / l], bad: Math.min(1, blow.weight + (blow.heavy ? 0.25 : 0) + (blow.kill ? 0.5 : 0)), born: c.time, next: c.time + 0.1, jet: 0 });
    };
    leak(wound);
    if (blow.kind !== 'shot' || hit.r * 2 > BLEED.through) return;
    const past = nextWound(b, c.time);
    const far = { x: hit.nx + blow.dx * hit.r, y: hit.ny + blow.dy * hit.r, z: hit.nz + blow.dz * hit.r };
    restOf(c.mats, hit.bone, far.x, far.y, far.z, P);
    const o = wound * 8;
    b.wounds.set([P.x, P.y, P.z, b.wounds[o + 3] * BLEED.exit, b.wounds[o + 4], b.wounds[o + 5], b.wounds[o + 6], b.wounds[o + 7]], past * 8);
    leak(past);
    burst(b, c, blow, 'exit', far, { x: blow.dx, y: blow.dy, z: blow.dz });
  };

  /** The cuts in cloth that closes, each as far shut as its age has it. */
  const close = (b: GoreBody, time: number): void => {
    for (let i = 0; i < SKIN_WOUNDS.most; i++) {
      const age = (time - b.born[i]) / CLOSES.seconds;
      if (age >= 1) b.wounds[i * 8 + 3] = 0;
      else if (b.wounds[i * 8 + 3] > 0) b.wounds[i * 8 + 7] = CLOSING + age;
    }
  };

  /** Where a blow meets what there is of the body: the nearest of its shapes to the blow's path; `lit`: the part a light is in, which is metal. */
  const met = (b: GoreBody, c: GoreContext, blow: Blow, lit: number): Hit | null => {
    let hit: Hit | null = null;
    for (let i = 0; i < blow.points.length; i += 3) {
      const near = partNear(c.model, c.mats, c.scale, blow.points[i], blow.points[i + 1], blow.points[i + 2], (p) => p !== lit && c.model.parts[p].name !== 'rags', b.left?.shapes);
      if (near && (!hit || near.gap < hit.gap)) hit = near;
    }
    return hit;
  };

  /** The side of the struck part a blow came from: the place on its skin there, and the way that faces. */
  const facing = (blow: Blow, hit: Hit): { at: Point; out: Point } => {
    const along = blow.ax * hit.ux + blow.az * hit.uz;
    const [x, y, z] = [blow.ax - hit.ux * along, -hit.uy * along, blow.az - hit.uz * along]; // the way it came, across the part
    const across = Math.hypot(x, y, z);
    const out: Point = across > 0.2 ? [x / across, y / across, z / across] : [blow.ax, 0, blow.az];
    return { at: [hit.nx + out[0] * hit.r, hit.ny + out[1] * hit.r, hit.nz + out[2] * hit.r], out };
  };

  /** What a blow leaves on it where it landed, what it throws out of it and what it takes off. `closes`: it is cloth with a light behind it, and does not bleed. */
  const marked = (b: GoreBody, c: GoreContext, blow: Blow, hit: Hit, closes: boolean): void => {
    const { at: [x, y, z], out: [sx, sy, sz] } = facing(blow, hit);
    const skin = { x, y, z };
    if (blow.kill) b.bleeding.stopped = c.time;
    const taken = closes ? null : takes(b, c, blow, hit);
    if (!closes && blow.kind !== 'burn') burst(b, c, blow, blow.kind, skin, { x: sx, y: sy, z: sz }, taken?.off ? BURSTS.through : 1);
    const near = hit.gap <= MODEL_GORE.near * c.scale;
    if (blow.kill && (near || taken?.off)) {
      const { heavy, light, shot } = GOBBETS.count;
      const most = blow.kind === 'shot' ? shot : blow.heavy ? heavy : light;
      blood?.lumps(hit, { x: blow.dx, z: blow.dz }, b.spilt, matterOf(c.key), Math.round(most * Math.min(2.5, c.scale * c.model.height / 1.8) * (0.6 + 0.4 * Math.random())), c.time, blow.kind === 'shot' ? GOBBETS.shot : 1);
    }
    if (!closes && near && (blow.kind === 'cut' || blow.kind === 'stab') && blow.arm) blood?.cast(hit, { x: blow.dx, y: blow.dy, z: blow.dz }, b.spilt, blow.heavy, c.time);
    const level = Math.hypot(blow.dx, blow.dz) || 1; // the struck part is thrown the way the blow went
    if (!c.jolt && near) b.kick = { bone: partJoints(c.model)[hit.part].bone, ax: blow.dz / level, ay: 0, az: -blow.dx / level, angle: b.kick.angle * 0.3, speed: MODEL_GORE.kick[blow.heavy ? 1 : 0] * (0.6 + 0.4 * blow.weight) };
    if (taken?.off || !near) return; // (a blade that went through leaves no second gash; one that only passed by, no wound that is seen)
    const w = nextWound(b, c.time) * 8; // a wound where it landed, on the side it came from (a blade's path runs through the body), as the rest pose has that spot
    restOf(c.mats, hit.bone, skin.x, skin.y, skin.z, P);
    if (closes) {
      restOf(c.mats, hit.bone, hit.nx, hit.ny, hit.nz, AXIS);
      onCloth(c.model, hit.part, AXIS, P);
    }
    b.wounds.set([P.x, P.y, P.z, MODEL_GORE.wound[blow.kind] * (0.8 + 0.5 * blow.weight) * (closes ? CLOSES.longer : taken?.opened ? MODEL_GORE.gape : 1)], w);
    restWay(c.mats, hit.bone, blow.dx, blow.dy, blow.dz, P);
    b.wounds.set([P.x, P.y, P.z, closes ? CLOSING : BLOW_CODE[blow.kind]], w + 4);
    if (!closes) opened(b, c, blow, hit, w / 8);
    if (taken?.opened) blood?.gush({ x: hit.x, y: hit.y, z: hit.z }, { x: blow.dx / level, z: blow.dz / level }, b.spilt, 0.4 + 0.4 * c.scale, c.time); // (the blade stayed in the limb)
  };

  return {
    body(id, model) {
      let b = bodies.get(id);
      if (b?.model === model) return b;
      if (b) letGo(b);
      bodies.set(id, (b = createGoreBody(model, blood?.kindOf(id) ?? 'none')));
      return b;
    },
    flinch(b, model, pose, yaw, dt) {
      const k = b.kick;
      if (k.bone < 0 || (Math.abs(k.angle) < 1e-3 && Math.abs(k.speed) < 1e-2)) return pose;
      for (let left = dt; left > 1e-6; left -= MODEL_GORE.step) { // (2026-12-22: in one step of a tenth of a second it grew without end, and on a slow machine a struck body spun)
        const h = Math.min(left, MODEL_GORE.step);
        k.speed += (-MODEL_GORE.spring[0] * k.angle - MODEL_GORE.spring[1] * k.speed) * h;
        k.angle += k.speed * h;
      }
      if (!flinched.has(model)) flinched.set(model, createPose(model.bones.length));
      const out = flinched.get(model)!;
      copyPose(pose, out);
      const mul = (a: number[], q: number[]): number[] => [a[3] * q[0] + a[0] * q[3] + a[1] * q[2] - a[2] * q[1], a[3] * q[1] - a[0] * q[2] + a[1] * q[3] + a[2] * q[0], a[3] * q[2] + a[0] * q[1] - a[1] * q[0] + a[2] * q[3], a[3] * q[3] - a[0] * q[0] - a[1] * q[1] - a[2] * q[2]];
      let [px, py, pz, pw] = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; // the turn is the world's: carried into the bone's own frame by its parent's, as this body's own pose has it
      const line: number[] = [];
      for (let up = model.bones[k.bone].parent; up >= 0; up = model.bones[up].parent) line.push(up);
      for (const j of line.reverse()) [px, py, pz, pw] = mul([px, py, pz, pw], [pose.rot[j * 4], pose.rot[j * 4 + 1], pose.rot[j * 4 + 2], pose.rot[j * 4 + 3]]);
      const s = Math.sin(k.angle / 2);
      const o = k.bone * 4;
      const turned = mul(mul(mul([-px, -py, -pz, pw], [k.ax * s, k.ay * s, k.az * s, Math.cos(k.angle / 2)]), [px, py, pz, pw]), [out.rot[o], out.rot[o + 1], out.rot[o + 2], out.rot[o + 3]]);
      out.rot.set(turned, o);
      return out;
    },
    fill: layGore,
    run(b, mats, time) {
      if (GORE_SETTING.on) bleeds(b.bleeding, blood, b.spilt, mats, b.wounds, time);
    },
    settle(b, c) {
      if (GORE_SETTING.on) bleeds(b.bleeding, blood, b.spilt, c.mats, b.wounds, c.time);
      if (c.dissolve > GORE_FX.hold && !b.pooled && GORE_SETTING.on) { // it lies in what it spilt
        b.pooled = true;
        blood?.pool(c.rows[c.o + 12], c.rows[c.o + 14], b.spilt, Math.min(GORE_FX.poolSize[1], GORE_FX.poolSize[0] * (0.6 + 0.4 * c.scale * c.model.height)), c.time);
      }
      const lit = gleamOf(c.model)?.part ?? -1; // it does not bleed: "The cloth is cut and there is light behind it, and the cut closes"; the metal the light is in is not cut
      const closes = lit >= 0;
      if (closes) close(b, c.time);
      const shown = GORE_SETTING.on && (goreOf(c.key)[0] !== 'none' || closes);
      for (const blow of b.blows.splice(0)) {
        if (!shown && !c.met && !c.jolt && !c.falls) continue;
        const hit = met(b, c, blow, lit);
        if (!hit) continue;
        const part = partJoints(c.model)[hit.part].name;
        if (c.met) {
          const { at, out } = facing(blow, hit);
          c.met(blow, hit, at, out);
        }
        c.jolt?.(blow, hit.bone, hit.x, hit.y, hit.z); // it answers the blow with the whole of itself (modelStruck.ts), and the slain are thrown by it (modelFallen.ts: after it is cut, so that each half has its own share), whatever of its blood is shown
        if (shown) marked(b, c, blow, hit, closes);
        c.falls?.struck(blow, hit.bone, part, hit.x, hit.y, hit.z);
      }
    },
    pieces: pieces.draw,
    renew(id) {
      const b = bodies.get(id);
      if (!b) return;
      b.left?.drop();
      bodies.delete(id);
    },
    forget(live) {
      for (const [id, b] of bodies) if (!live.has(id)) {
        letGo(b);
        bodies.delete(id);
      }
    },
  };
}

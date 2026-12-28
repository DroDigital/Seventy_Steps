/**
 * A body struck and cut (docs/CREATURE_MODELS.md §11), on the picture's side alone. A landed blow's path (modelBlows.ts) is
 * met against the model's parts as the bones have them: the part it meets flinches along the blow, a wound stays where it landed
 * (a sphere in the rest pose, so it rides the skin), and a blade's killing cut takes off what it crossed at that part's joint,
 * with all that hangs from it. What is taken off is the model's own mesh once more, every other part drawn at the joint it was
 * cut from (shaders/skin.ts), falling as a body of its own until it lies (modelLie.ts); both ends bleed (render/blood.ts). In the fight only a part no blow
 * of its own uses comes off (`sever: 'any'`). A limb with no bone in it falls limp and draws itself back (modelLimp.ts). Settings › Accessibility › Gore governs it all (GORE_SETTING).
 */

import type { Entity } from '../../core/ecs';
import { matterOf, TAKES } from '../../data/impact';
import { BLEED, CREEPS, GOBBETS, GORE_FX, goreOf, isWet, type BloodKind, type BurstHow } from '../../data/gore';
import type { Game } from '../../systems/components';
import { GORE_SETTING, type Blood } from '../blood';
import { modelMatter } from '../creatureMatter';
import { SKIN_BONE, SKIN_HEADER, SKIN_PARTS, SKIN_WOUNDS } from '../shaders/skin';
import { BLOW_CODE, createBlowReader, WOUNDS, type Blow } from './modelBlows';
import { CLOSES, CLOSING, gleamOf, onCloth } from './modelGleam';
import type { FallenBlows } from './modelFallen';
import type { CreatureModel } from './modelFormat';
import { bleed as bleeds, createBleeding, type Bleeding } from './modelBleed';
import { cutLoose, fall, floorUnder, type Falling } from './modelLie';
import { cordGone, cordOf, layCord, stepCord, type Cord } from './modelLimp';
import { partJoints, partNear, restOf, restWay } from './modelParts';
import { carryTexels, copyPose, createPose, pointOn, swells, type Pose } from './modelPose';

export const MODEL_GORE = {
  wound: { cut: 0.085, crush: 0.14, stab: 0.05, shot: 0.05, burn: 0.15 }, // metres across (half), for a man-sized body
  near: 0.45, // a path further than this from every part marks nothing
  kick: [3.2, 4.8] as const, // how fast the struck part is thrown, rad/s: a blow, a heavy one
  spring: [190, 17] as const, // and how it comes back: stiffness, damping
  step: 1 / 60, // ...reckoned in steps no longer than this (s), however long ago it was drawn
  ear: 0.2, // the chance a cut about the head takes a part no blow uses (2026-12-02: one in five, not two)
  gape: 1.45, // a killing cut that could not take the part off opens it so much wider
  pieces: 6, // severed pieces drawn at once
  spin: [5, 9] as const, // a piece's tumble, rad/s
  lift: [1.2, 2.0] as const, // how fast a piece leaves upward, m/s: 7 to 20 cm off where it was cut (2026-12-02: a limb is heavy; the sprite's pieces keep GORE_FX.lift)
};

const STUMP = SKIN_WOUNDS.most; // a leak that is no wound of the skin's: the end of a limb

export interface GoreBody {
  cut: Int8Array; // for each part: -1, or the part whose joint it is cut away at
  wounds: Float32Array; // SKIN_WOUNDS.most x (x, y, z, radius, dx, dy, dz, kind)
  born: Float64Array; // when each was made: cloth with a light behind it closes over a cut (modelGleam.ts)
  next: number;
  kick: { bone: number; ax: number; ay: number; az: number; angle: number; speed: number };
  blows: Blow[]; // landed since it was last drawn
  pooled: boolean;
  bleeding: Bleeding; // the wounds that still run
}

interface Piece extends Falling {
  owner: Entity; model: CreatureModel; skin: string; root: number;
  texels: Float32Array; head: Float32Array; table: Float32Array; // its bones as they were, its state, its part table
  pivot: [number, number, number]; born: number; dripped: number;
  cord: Cord | null; creep: number; // limp, it draws itself back to its body at so many metres a second (data/gore.ts CREEPS); null: it falls stiff, and lies
}

export interface GoreContext {
  id: Entity; model: CreatureModel; skin: string; key: string; mats: Float32Array; scale: number; rows: Float32Array; o: number; time: number; dissolve: number;
  spent?: boolean; // it has long been dead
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
  run(b: GoreBody, id: Entity, mats: Float32Array, time: number): void;
  /** Once its bones are placed: what struck it since it was last drawn is met against its parts. */
  settle(b: GoreBody, c: GoreContext): void;
  /** Steps the severed pieces and draws each into a row `put` gives (null: none left). A stiff one goes as its body does (`state`; undefined: with it), a limp one once it is home. */
  pieces(time: number, dt: number, put: (model: CreatureModel, skin: string) => { rows: Float32Array; o: number } | null, state: (owner: Entity) => { x: number; z: number; ghost: number; dissolve: number } | undefined): void;
  forget(live: ReadonlySet<Entity>): void;
}

const P = { x: 0, y: 0, z: 0 };
const AXIS = { x: 0, y: 0, z: 0 };

export function createModelGore(g: Game, blood: Blood | undefined, has: (id: Entity) => boolean): ModelGore {
  const bodies = new Map<Entity, GoreBody>();
  const pieces: Piece[] = [];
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

  const sever = (b: GoreBody, c: GoreContext, part: number, blow: Blow): void => {
    const joints = partJoints(c.model);
    const j = joints[part];
    const falls = c.falls?.cut(part) ?? false; // (it falls as the limb it is, elbow and hand: modelFallen.ts)
    const row = c.model.bones.length * (swells(c.model) ? SKIN_BONE.swollen : SKIN_BONE.plain) * 4;
    const table = new Float32Array(SKIN_PARTS.most);
    joints.forEach((_, p) => (table[p] = j.below.includes(p) ? (b.cut[p] >= 0 ? b.cut[p] + 1 : 0) : part + 1)); // (what was cut from it before stays off it)
    for (const p of j.below) if (b.cut[p] < 0) b.cut[p] = part;
    pointOn(c.mats, 0, j.bone, j.at, P);
    const place = [c.rows[c.o + 12], c.rows[c.o + 13], c.rows[c.o + 14]];
    const creep = CREEPS[c.key.split('#')[0]] ?? 0;
    const heavy = j.below.length > 3 || creep > 0 ? 0.5 : 1; // (half a body, or a great arm, does not fly as a hand does)
    const kindBreak = goreOf(c.key)[0];
    const tear = kindBreak === 'split' ? GORE_FX.splitSlide : kindBreak === 'chip' ? GORE_FX.chipDrop : 1; // a soft body's lump slides, a dry/ancient body's limb chips and drops heavily
    const speed = (GORE_FX.speed[0] + Math.random() * (GORE_FX.speed[1] - GORE_FX.speed[0])) * heavy * tear;
    const level = Math.hypot(blow.dx, blow.dz) || 1;
    const [ux, uz] = [blow.dx / level, blow.dz / level];
    const vel: Falling['vel'] = [ux * speed, (MODEL_GORE.lift[0] + Math.random() * (MODEL_GORE.lift[1] - MODEL_GORE.lift[0])) * heavy * tear * tear, uz * speed];
    const spin = MODEL_GORE.spin[0] + Math.random() * (MODEL_GORE.spin[1] - MODEL_GORE.spin[0]);
    if (!falls && pieces.length >= MODEL_GORE.pieces) pieces.shift();
    if (!falls) pieces.push({
      owner: c.id, model: c.model, skin: c.skin, root: part, table,
      texels: c.rows.slice(c.o + SKIN_HEADER * 4, c.o + SKIN_HEADER * 4 + row), head: c.rows.slice(c.o, c.o + 16),
      pivot: [P.x - place[0], P.y - place[1], P.z - place[2]], born: c.time, dripped: c.time,
      ...cutLoose(c.model, c.mats, c.scale, j, P, [ux, uz], vel, spin, floorUnder((x, z) => g.world.ground(x, z), P, place[0], place[2])),
      creep, cord: creep > 0 ? cordOf(c.model, part, c.mats, place, c.scale, { vel, axis: [uz, 0, -ux], rate: spin }) : null,
    });
    const kind = blood?.kindOf(c.id) ?? 'none';
    const up = c.model.bones[j.bone].parent;
    if (falls && up >= 0) { // the stump goes on bleeding wherever the body falls (modelBleed.ts)
      const from = c.model.bones[up].at;
      const out = [j.at[0] - from[0], j.at[1] - from[1], j.at[2] - from[2]];
      const l = Math.hypot(out[0], out[1], out[2]) || 1;
      b.bleeding.leaks.push({ wound: STUMP, bone: up, at: [j.at[0], j.at[1], j.at[2]], out: [out[0] / l, out[1] / l, out[2] / l], bad: 1, born: c.time, next: c.time, jet: 0 });
    } else blood?.gush(P, { x: ux, z: uz }, kind, 0.5 + 0.5 * c.scale, c.time);
    blood?.burst({ at: { ...P }, way: { x: ux, y: 0.2, z: uz }, out: { x: 0, y: 1, z: 0 }, how: 'crush', weight: 0.9, tall: c.scale * c.model.height }, kind, c.time);
  };

  /** What the blow throws out of it at `at`, going its own way, `out` the way out of the flesh there. */
  const burst = (c: GoreContext, blow: Blow, how: BurstHow, at: { x: number; y: number; z: number }, out: { x: number; y: number; z: number }, kind: BloodKind): void => {
    const weight = Math.min(1, blow.weight + (blow.heavy ? 0.2 : 0));
    blood?.burst({ at, way: { x: blow.dx, y: blow.dy, z: blow.dz }, out, how, weight, kill: blow.kill, spent: c.spent, tall: c.scale * c.model.height, matter: matterOf(c.key) }, kind, c.time, modelMatter(c.model.meta));
  };

  /** A wound just made (its place `wound`) runs from now on; a round goes on through the part it struck, and out of it. */
  const opened = (b: GoreBody, c: GoreContext, blow: Blow, hit: NonNullable<ReturnType<typeof partNear>>, wound: number): void => {
    const kind = blood?.kindOf(c.id) ?? 'none';
    if (blow.kind === 'burn' || !isWet(kind)) return; // (what is burnt is seared shut)
    const { leaks } = b.bleeding;
    const leak = (place: number): void => {
      for (let i = leaks.length - 1; i >= 0; i--) if (leaks[i].wound === place) leaks.splice(i, 1); // (the wound that was there is gone from the skin)
      const o = place * 8;
      const at: [number, number, number] = [b.wounds[o], b.wounds[o + 1], b.wounds[o + 2]];
      restOf(c.mats, hit.bone, hit.nx, hit.ny, hit.nz, AXIS);
      const out = [at[0] - AXIS.x, at[1] - AXIS.y, at[2] - AXIS.z];
      const l = Math.hypot(out[0], out[1], out[2]) || 1;
      leaks.push({ wound: place, bone: hit.bone, at, out: [out[0] / l, out[1] / l, out[2] / l], bad: Math.min(1, blow.weight + (blow.heavy ? 0.25 : 0) + (blow.kill ? 0.5 : 0)), born: c.time, next: c.time + 0.1, jet: 0 });
    };
    leak(wound);
    if (blow.kind !== 'shot' || hit.r * 2 > BLEED.through) return;
    const past = b.next++ % SKIN_WOUNDS.most;
    const far = { x: hit.nx + blow.dx * hit.r, y: hit.ny + blow.dy * hit.r, z: hit.nz + blow.dz * hit.r };
    restOf(c.mats, hit.bone, far.x, far.y, far.z, P);
    const o = wound * 8;
    b.wounds.set([P.x, P.y, P.z, b.wounds[o + 3] * BLEED.exit, b.wounds[o + 4], b.wounds[o + 5], b.wounds[o + 6], b.wounds[o + 7]], past * 8);
    b.born[past] = c.time;
    leak(past);
    burst(c, blow, 'exit', far, { x: blow.dx, y: blow.dy, z: blow.dz }, kind);
  };

  /** Its cut end bleeds as it goes, `at` where it is and (vx, vz) the way it goes. */
  const bleed = (p: Piece, at: { x: number; y: number; z: number }, vx: number, vz: number, time: number): void => {
    if (time - p.dripped <= 0.07 || time - p.born >= GORE_FX.gush) return;
    p.dripped = time;
    blood?.spray(at, { x: -vx, z: -vz }, blood.kindOf(p.owner), 2, 1.1, time);
  };

  /** A stiff piece on its way: it turns over as it falls, and on the ground until it lies there (modelLie.ts). */
  const tumble = (p: Piece, time: number, dt: number): void => {
    const [x, y, z] = [p.head[12] + p.pivot[0], p.head[13] + p.pivot[1], p.head[14] + p.pivot[2]];
    fall(p, dt, (ax, az) => g.world.ground(x + ax, z + az) - y);
    const at = { x: x + p.off[0], y: y + p.off[1], z: z + p.off[2] };
    bleed(p, at, p.vel[0], p.vel[2], time);
    if (p.landed) blood?.pool(at.x, at.z, blood.kindOf(p.owner), GORE_FX.poolSize[0] * 0.6, time);
  };

  /** A limp one: it falls, lies, and draws itself back to its body, wherever that is by then, or where it last was (modelLimp.ts). */
  const crawl = (p: Piece, cord: Cord, owner: { x: number; z: number } | undefined, time: number, dt: number): void => {
    const [x, y, z] = [p.head[12], p.head[13], p.head[14]];
    if (owner) cord.home = { x: owner.x - x, z: owner.z - z };
    stepCord(cord, dt, (ax, az) => g.world.ground(x + ax, z + az) - y, p.creep);
    const at = { x: x + cord.at[0], y: y + cord.at[1], z: z + cord.at[2] };
    bleed(p, at, cord.vel[0], cord.vel[2], time);
    if (p.landed || cord.lay === Infinity) return;
    p.landed = true;
    blood?.pool(at.x, at.z, blood.kindOf(p.owner), GORE_FX.poolSize[0] * 0.6, time);
  };

  /** The cuts in cloth that closes, each as far shut as its age has it. */
  const close = (b: GoreBody, time: number): void => {
    for (let i = 0; i < SKIN_WOUNDS.most; i++) {
      const age = (time - b.born[i]) / CLOSES.seconds;
      if (age >= 1) b.wounds[i * 8 + 3] = 0;
      else if (b.wounds[i * 8 + 3] > 0) b.wounds[i * 8 + 7] = CLOSING + age;
    }
  };

  return {
    body(id, model) {
      let b = bodies.get(id);
      if (!b || b.cut.length !== model.parts.length) bodies.set(id, (b = { cut: new Int8Array(model.parts.length).fill(-1), wounds: new Float32Array(SKIN_WOUNDS.most * 8), born: new Float64Array(SKIN_WOUNDS.most), next: 0, kick: { bone: -1, ax: 1, ay: 0, az: 0, angle: 0, speed: 0 }, blows: [], pooled: false, bleeding: createBleeding() }));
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
    fill(b, rows, o) {
      for (let p = 0; p < SKIN_PARTS.most; p++) rows[o + SKIN_PARTS.at * 4 + p] = p < b.cut.length && b.cut[p] >= 0 ? b.cut[p] + 1 : 0;
      rows.set(b.wounds, o + SKIN_WOUNDS.at * 4);
    },
    run(b, id, mats, time) {
      if (GORE_SETTING.on) bleeds(b.bleeding, blood, blood?.kindOf(id) ?? 'none', mats, b.wounds, time);
    },
    settle(b, c) {
      const kind = blood?.kindOf(c.id) ?? 'none';
      if (GORE_SETTING.on) bleeds(b.bleeding, blood, kind, c.mats, b.wounds, c.time);
      if (c.dissolve > GORE_FX.hold && !b.pooled && GORE_SETTING.on) { // it lies in what it spilt
        b.pooled = true;
        blood?.pool(c.rows[c.o + 12], c.rows[c.o + 14], kind, Math.min(GORE_FX.poolSize[1], GORE_FX.poolSize[0] * (0.6 + 0.4 * c.scale * c.model.height)), c.time);
      }
      const joints = partJoints(c.model);
      const lit = gleamOf(c.model)?.part ?? -1; // it does not bleed: "The cloth is cut and there is light behind it, and the cut closes"; the metal the light is in is not cut
      const closes = lit >= 0;
      if (closes) close(b, c.time);
      const shown = GORE_SETTING.on && (goreOf(c.key)[0] !== 'none' || closes);
      for (const blow of b.blows.splice(0)) {
        if (!shown && !c.jolt && !c.falls) continue;
        let hit = null as ReturnType<typeof partNear>;
        for (let i = 0; i < blow.points.length; i += 3) {
          const near = partNear(c.model, c.mats, c.scale, blow.points[i], blow.points[i + 1], blow.points[i + 2], (p) => b.cut[p] < 0 && p !== lit && c.model.parts[p].name !== 'rags');
          if (near && (!hit || near.gap < hit.gap)) hit = near;
        }
        if (!hit) continue;
        c.jolt?.(blow, hit.bone, hit.x, hit.y, hit.z); // it answers the blow with the whole of itself (modelStruck.ts), and the slain are thrown by it (modelFallen.ts), whatever of its blood is shown
        c.falls?.struck(blow, hit.bone, joints[hit.part].name, hit.x, hit.y, hit.z);
        if (!shown) continue;
        const along = blow.ax * hit.ux + blow.az * hit.uz;
        let [sx, sy, sz] = [blow.ax - hit.ux * along, -hit.uy * along, blow.az - hit.uz * along]; // the way it came, across the part
        const across = Math.hypot(sx, sy, sz);
        [sx, sy, sz] = across > 0.2 ? [sx / across, sy / across, sz / across] : [blow.ax, 0, blow.az];
        const skin = { x: hit.nx + sx * hit.r, y: hit.ny + sy * hit.r, z: hit.nz + sz * hit.r };
        if (!closes && blow.kind !== 'burn') burst(c, blow, blow.kind, skin, { x: sx, y: sy, z: sz }, kind);
        if (hit.gap > MODEL_GORE.near * c.scale) continue; // (it bleeds, but no wound is seen)
        const w = b.next++ % SKIN_WOUNDS.most * 8; // a wound where it landed, on the side it came from (a blade's path runs through the body), as the rest pose has that spot
        restOf(c.mats, hit.bone, skin.x, skin.y, skin.z, P);
        if (closes) {
          restOf(c.mats, hit.bone, hit.nx, hit.ny, hit.nz, AXIS);
          onCloth(c.model, hit.part, AXIS, P);
        }
        b.wounds.set([P.x, P.y, P.z, MODEL_GORE.wound[blow.kind] * (0.8 + 0.5 * blow.weight) * (closes ? CLOSES.longer : 1)], w);
        b.born[w / 8] = c.time;
        restWay(c.mats, hit.bone, blow.dx, blow.dy, blow.dz, P);
        b.wounds.set([P.x, P.y, P.z, closes ? CLOSING : BLOW_CODE[blow.kind]], w + 4);
        if (blow.kill) {
          b.bleeding.stopped = c.time;
          const { heavy, light, shot } = GOBBETS.count;
          const most = blow.kind === 'shot' ? shot : blow.heavy ? heavy : light;
          blood?.lumps(hit, { x: blow.dx, z: blow.dz }, kind, Math.round(most * Math.min(2.5, c.scale * c.model.height / 1.8) * (0.6 + 0.4 * Math.random())), c.time, blow.kind === 'shot' ? GOBBETS.shot : 1);
        }
        if (!closes) opened(b, c, blow, hit, w / 8);
        if (!closes && (blow.kind === 'cut' || blow.kind === 'stab') && blow.arm) blood?.cast(hit, { x: blow.dx, y: blow.dy, z: blow.dz }, kind, blow.heavy, c.time);
        const level = Math.hypot(blow.dx, blow.dz) || 1; // the struck part is thrown the way the blow went
        if (!c.jolt) b.kick = { bone: joints[hit.part].bone, ax: blow.dz / level, ay: 0, az: -blow.dx / level, angle: b.kick.angle * 0.3, speed: MODEL_GORE.kick[blow.heavy ? 1 : 0] * (0.6 + 0.4 * blow.weight) };
        const breaks = goreOf(c.key)[0];
        if (!blow.cuts || (breaks !== 'sever' && breaks !== 'split' && breaks !== 'chip')) continue;
        if (blow.kill) { // the killing cut takes what the blade crossed: that part if it may be cut, else the nearest that may
          let part = hit.part;
          while (part >= 0 && joints[part].sever !== 'kill') part = joints[part].parent;
          if (part >= 0 && blow.heavy && joints[part].parent >= 0 && joints[joints[part].parent].sever === 'kill' && joints[joints[part].parent].below.length <= 4) part = joints[part].parent; // a heavy blow takes the limb nearer its root
          if (c.falls && part >= 0) { // what an arm and that blade can do: past it, the wound gapes and the limb stays on
            const most = TAKES[blow.arm ?? 'cane'][blow.heavy ? 1 : 0];
            if (!c.falls.takes(part, most)) part = joints[hit.part].sever === 'kill' && c.falls.takes(hit.part, most) ? hit.part : -1;
            if (part < 0) {
              b.wounds[w + 3] *= MODEL_GORE.gape;
              blood?.gush({ x: hit.x, y: hit.y, z: hit.z }, { x: blow.dx / level, z: blow.dz / level }, kind, 0.4 + 0.4 * c.scale, c.time);
            }
          }
          if (part >= 0) sever(b, c, part, blow);
        } else if (Math.random() < MODEL_GORE.ear) { // in the fight, only what no blow of its own uses
          const loose = joints.findIndex((j, p) => j.sever === 'any' && b.cut[p] < 0 && (j.parent === hit!.part || p === hit!.part));
          if (loose >= 0) sever(b, c, loose, blow);
        }
      }
    },
    pieces(time, dt, put, state) {
      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i];
        const owner = state(p.owner);
        if (p.cord ? cordGone(p.cord) >= 1 : !owner) { pieces.splice(i, 1); continue; }
        const row = put(p.model, p.skin);
        if (!row) continue;
        if (p.cord) crawl(p, p.cord, owner, time, dt);
        else if (!p.landed) tumble(p, time, dt);
        const { rows, o } = row; // its bones as they were at the cut, carried as one body about the joint, or each by its own joint of the cord
        rows.set(p.head, o);
        rows[o] = 0; rows[o + 1] = owner?.ghost ?? 0; rows[o + 2] = p.cord ? cordGone(p.cord) : owner!.dissolve; rows[o + 3] = 0;
        rows.set(p.table, o + SKIN_PARTS.at * 4);
        rows.fill(0, o + SKIN_WOUNDS.at * 4, o + SKIN_HEADER * 4);
        const [step, bones] = [p.texels.length / p.model.bones.length, o + SKIN_HEADER * 4];
        if (p.cord) { layCord(p.cord, p.texels, step, rows, bones); continue; }
        const s = Math.sin(p.angle / 2);
        const turn = [p.axis[0] * s, p.axis[1] * s, p.axis[2] * s, Math.cos(p.angle / 2)];
        const to = p.pivot.map((v, k) => v + p.off[k]);
        for (let k = 0; k < p.texels.length; k += step) carryTexels(p.texels, k, step, rows, bones + k, turn, p.pivot, to);
      }
    },
    forget(live) {
      for (const id of bodies.keys()) if (!live.has(id)) bodies.delete(id);
    },
  };
}

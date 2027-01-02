/**
 * The bodies of the great adversaries, played once for both: for the picture, which draws them, and for the simulation, whose investigator they hold off (systems/solid.ts,
 * docs/BOSS_SOLID.md; the author, 2026-12-31: "Every part of the boss should have collision, so the investigator can't clip through"). What stands in his way has to be where he
 * sees it: each foot where it was set down, a head that looks round at him, a tail left behind in a turn, a hem. None of that is in a clip: a body's life lays it over
 * (docs/BOSS_MOTION.md), by where the body has been and whom it fights, and two that are played apart are never quite alike. So there is one. While he is near it, it goes a step at a
 * time with the simulation (systems/drawnPose.ts `holdAsDrawn`), which is given its parts in the body's own frame, and the picture draws it between the last two of those steps, on a
 * screen of any rate; further off, or while a scene has the world stand still, the picture takes it on by itself, by steps of the same length.
 *
 * The picture only reads it. Whatever moves a body that holds the investigator off is told to it here, in the step it happens in: a blow that lands on it above all, which throws the part
 * it meets and what hangs from it (2027-01-02: the drawing told it, at whichever picture came next, and the same fight on a screen of another rate went another way).
 */

import type { Entity } from '../../core/ecs';
import { bodyOf } from '../../data/bodies';
import { motionOf } from '../../data/motion/bossMotion';
import { farBones } from '../../data/hurt/shape';
import { assetAt } from '../../data/modelAssets';
import type { Variant } from '../../data/registry';
import type { EntityDef } from '../../data/schema';
import { SIM } from '../../data/tuning';
import { aloftLift } from '../../systems/aloft';
import { hoverOf, type Game } from '../../systems/components';
import { MODEL_PREFIX, resolveCreature } from '../../systems/creatures';
import { actBegins } from '../../systems/fightPhase';
import type { DrawnBodies } from '../../systems/drawnPose';
import { roomOf } from '../../systems/squeeze';
import { seaTimeOf } from '../../systems/waterFall';
import { beyondOf, pastSill } from './modelBeyond';
import { createBlowReader, WOUNDS, type Blow } from './modelBlows';
import type { CreatureModel } from './modelFormat';
import { knockLoose } from './modelKnock';
import { LEAPT, livingChains, livingPlayer, playInput, seedOf, woundOf, type Standing } from './modelLiving';
import { loadedModel } from './modelLoad';
import { chars, facing, meets, sideFrom } from './modelMeets';
import { morphNames } from './modelMorphs';
import type { ModelPlayer } from './modelPlayer';
import { bonesBetween, boneMatrices, copyPose, createPose, createScratch, mixPose, pointOn, type ChainState, type Pose, type PoseScratch } from './modelPose';
import { createPress, type Press } from './modelSqueeze';
import { swarmOf } from './modelSwarm';
import { MODELS, showsModel } from './modelSwitch';

type Point = readonly [x: number, y: number, z: number];
interface Caps {
  near: readonly (readonly [bone: number, at: Point])[]; // each capsule's two ends, and the bone that carries each
  far: readonly (readonly [bone: number, at: Point])[];
  radius: readonly number[];
  part: readonly number[];
  hides: readonly { morph: number; caps: readonly number[]; into: number }[];
}
const known = new WeakMap<CreatureModel, Caps>();

/** A model's capsules as the bake of its hurt shape reads them (tools/creatures/hurt_bake.mjs): the bone that poses each one's far end, and what a morph puts away. */
function capsOf(model: CreatureModel): Caps {
  let k = known.get(model);
  if (k) return k;
  const all = model.parts.flatMap((p) => p.capsules);
  const part = model.parts.flatMap((p, i) => p.capsules.map(() => i));
  const names = part.map((i) => model.parts[i].name);
  const ends = farBones(model.bones, all, model.height);
  const hides = Object.entries((model.meta.hides ?? {}) as Record<string, { parts: string[]; into: string }>).map(([morph, { parts, into }]) => ({
    morph: morphNames(model).indexOf(morph), caps: names.flatMap((name, i) => (parts.includes(name) ? [i] : [])), into: names.indexOf(into),
  }));
  k = { near: all.map((c) => [c[0], [c[1], c[2], c[3]]]), far: all.map((c, i) => [ends[i], [c[4], c[5], c[6]]]), radius: all.map((c) => c[7]), part, hides };
  known.set(model, k);
  return k;
}

const [A, B] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

/** A ball in the middle of capsule `into`: where what is put away in it is. */
function away(out: Float32Array, i: number, into: number): void {
  for (let k = 0; k < 6; k++) out[i * 7 + k] = (out[into * 7 + (k % 3)] + out[into * 7 + 3 + (k % 3)]) / 2;
}

/** Every part's capsules as the bones have them, in the order and by the rules of its hurt shape, seven floats each, into `out`. What is put away in the pose, or stands past an opening's sill, is in the middle of what holds it. */
export function capsulesDrawn(model: CreatureModel, pose: Pose, mats: Float32Array, scale: number, out: Float32Array = new Float32Array(capsOf(model).part.length * 7)): Float32Array {
  const { near, far, radius, part, hides } = capsOf(model);
  for (let i = 0; i < part.length; i++) {
    pointOn(mats, 0, near[i][0], near[i][1], A);
    pointOn(mats, 0, far[i][0], far[i][1], B);
    const o = i * 7;
    [out[o], out[o + 1], out[o + 2], out[o + 3], out[o + 4], out[o + 5]] = [A.x, A.y, A.z, B.x, B.y, B.z];
    out[o + 6] = radius[i] * scale;
  }
  for (const { morph, caps, into } of hides) if (pose.morph[morph] >= 0.5) for (const i of caps) away(out, i, into);
  const opening = beyondOf(model);
  if (!opening) return out;
  pointOn(mats, 0, opening.frame, [0, 0, 0], A);
  pointOn(mats, 0, opening.frame, [0, 0, 1], B);
  const long = ((B.x - A.x) ** 2 + (B.y - A.y) ** 2 + (B.z - A.z) ** 2) || 1;
  const deep = (o: number): number => ((out[o] - A.x) * (B.x - A.x) + (out[o + 1] - A.y) * (B.y - A.y) + (out[o + 2] - A.z) * (B.z - A.z)) / long;
  const into = part.indexOf(opening.into);
  for (let i = 0; i < part.length; i++) {
    if (pastSill(opening, opening.parts[part[i]], deep(i * 7)) && pastSill(opening, opening.parts[part[i]], deep(i * 7 + 3))) away(out, i, into);
  }
  return out;
}

/** How a body stands at one moment. */
interface Stood { pose: Pose; bones: PoseScratch; mats: Float32Array; x: number; y: number; z: number; time: number }
const stood = (bones: number): Stood => ({ pose: createPose(bones), bones: createScratch(bones), mats: new Float32Array(bones * 12), x: 0, y: 0, z: 0, time: -Infinity });

interface Living {
  model: CreatureModel;
  def: EntityDef;
  player: ModelPlayer;
  chains: ChainState;
  press: Press | undefined;
  was: Stood; // the last two moments it was posed at
  now: Stood;
  pose: Pose; // and how it is drawn between them
  x: number; // where it was as it was last posed: what it has gone since is its step
  z: number;
  yaw: number;
  frame: number; // the step of the simulation it was last posed in
  caps: Float32Array;
  voice: number; // how loud its voice sounds, as the picture last had it
  blows: { blow: Blow; at: number }[]; // what has struck it since it was last posed
  marks: { name: string; clip: string; rest?: boolean; at: number }[]; // the markers it has passed since it was last drawn
  mark(name: string, clip: string, rest?: boolean): void;
}

/** Told the name of each marker a body has passed, the clip it is of, and whether that is the loop it stands in. */
export type Hears = NonNullable<Parameters<ModelPlayer['update']>[1]>;

/** What the picture draws of one of them. */
export interface Shown {
  readonly model: CreatureModel;
  readonly player: ModelPlayer;
  readonly chains: ChainState;
  readonly pose: Pose;
  /** Its bones, for a body that is drawn with its feet at (x, y, z), into `bones` and `mats`. */
  lay(x: number, y: number, z: number, bones: PoseScratch, mats: Float32Array): void;
}

export interface LivingBodies extends DrawnBodies {
  /** Whether the body of `e` is played here: it is told here what its fight and its scenes bid it do. */
  has(e: Entity): boolean;
  /** The body of `d` at `time`; `marker` hears what it has passed since it was last asked for. Undefined for one that is not played here. */
  shown(d: Standing, time: number, marker: Hears): Shown | undefined;
  forget(live: ReadonlySet<Entity>): void;
}

const TICK = 1 / SIM.hz;
const SAME = 1e-4; // seconds: no later than it was posed at
const OWED = 12; // steps that the picture takes it on by, one after another, where the simulation has not; more than so many, and it was out of sight, and is taken up where it is
const STALE = 0.25; // seconds after which a step nobody saw is not heard any more, nor a blow answered

/** The creature an entity is, by what it is drawn as (systems/creatures.ts `creatureModel`). */
function creatureOf(g: Game, e: Entity): EntityDef | undefined {
  const model = g.ecs.c.model.get(e);
  if (!model?.startsWith(MODEL_PREFIX)) return undefined;
  const [id, variant] = model.slice(MODEL_PREFIX.length).split('#') as [string, Variant | undefined];
  return resolveCreature(id, variant);
}

/** The bodies of `g`. `modelOf`: a model by its file's name, once it is there. */
export function livingBodies(g: Game, modelOf: (asset: string) => CreatureModel | undefined = loadedModel): LivingBodies {
  const bodies = new Map<Entity, Living>();
  const begun = (e: Entity): number => {
    const fight = g.ecs.c.fight.get(e)!;
    return seaTimeOf(g) + (actBegins(fight) - fight.frames) * TICK;
  };
  g.events.on('Teleported', ({ entity }) => { // however near it stands again it took no step there: its feet, its robe and what hangs from it begin anew where it was put (2026-12-29)
    const b = bodies.get(entity);
    if (!b) return;
    b.x = Infinity;
    b.chains.live = b.chains.drape.live = false;
  });
  g.events.on('BossPhase', ({ entity, phase }) => { // a horror's phase begins with an act of its own (docs/CREATURE_MODELS.md §8), the phase's own where it has one (`phase@2`)
    if (phase > 0 && g.ecs.c.fight.has(entity)) bodies.get(entity)?.player.act('phase', begun(entity), phase);
  });
  const reader = createBlowReader(g);
  g.events.on('Hit', (e) => {
    const b = bodies.get(e.target);
    const [t, a] = [g.ecs.c.transform.get(e.target), g.ecs.c.transform.get(e.attacker)];
    if (!b || !t || e.outcome === 'dodged' || e.lingering) return;
    if (a) b.player.hurt(sideFrom(t, a), seaTimeOf(g));
    const blow = b.player.wound && WOUNDS.has(e.outcome) && e.damage > 0 ? reader.read(e.attacker, e.target, e.outcome, e.damage) : null;
    if (blow) b.blows.push({ blow, at: seaTimeOf(g) });
  });
  g.events.on('BoltLanded', (e) => {
    if (e.on === 'body' && e.fire) for (const [id, b] of bodies) chars(g, id, b.blows.at(-1)?.blow, e.at);
  });
  const bidden = new Map<Entity, { act: string; at: number }>(); // what a body was bid before it was first posed (Ghatanothoa comes up out of the floor as his scene opens, maybe on the frame he is made)
  g.events.on('BodyAct', ({ entity, act }) => {
    const b = bodies.get(entity);
    if (b) b.player.act(act, seaTimeOf(g));
    else if (g.ecs.c.body.get(entity)?.solid) bidden.set(entity, { act, at: seaTimeOf(g) });
  });

  /** The body of `e` in the shape it has now; undefined for one that is not drawn as its model, or has no life of its own (none of the great adversaries is without). */
  const livingOf = (e: Entity): Living | undefined => {
    if (!g.ecs.c.body.get(e)?.solid) return undefined;
    const had = bodies.get(e);
    const def = had?.def ?? creatureOf(g, e);
    const fight = g.ecs.c.fight.get(e);
    const asset = def && showsModel(def.model) ? assetAt(def, fight?.phase) : undefined;
    const model = asset ? modelOf(asset) : undefined;
    if (!def || !model || !MODELS.life || !motionOf(model.id) || swarmOf(model)) return undefined;
    if (had?.model === model) return had;
    const n = model.bones.length;
    const seed = seedOf(e);
    const marks: Living['marks'] = [];
    const b: Living = {
      model, def, player: livingPlayer(model, bodyOf(def).height, seed), chains: livingChains(model, seed), press: def.squeeze && createPress(model, def.squeeze), was: stood(n), now: stood(n), pose: createPose(n),
      x: Infinity, z: 0, yaw: 0, frame: -Infinity, caps: new Float32Array(capsOf(model).part.length * 7), voice: had?.voice ?? 0, blows: [], marks,
      mark: (name, clip, rest) => void marks.push({ name, clip, rest, at: b.now.time }),
    };
    if (fight && fight.phase > 0 && fight.phasedAt !== undefined) b.player.act('phase', begun(e), fight.phase); // a phase's act begun in the body it leaves goes on in the new one (an act long over is let go at once)
    const bid = bidden.get(e);
    if (bid) b.player.act(bid.act, bid.at);
    bidden.delete(e);
    bodies.set(e, b);
    return b;
  };

  /** What has struck it is met against it as it stood, and told to it: the part it met is thrown, and what hangs loose about that is knocked. */
  const answers = (b: Living, time: number): void => {
    const { model, now } = b;
    const place = { x: now.x, y: now.y, z: now.z, yaw: b.yaw, scale: bodyOf(b.def).height / model.height };
    for (const { blow, at } of b.blows.splice(0)) {
      const hit = time - at < STALE ? meets(model, now.mats, place.scale, blow) : null;
      if (!hit) continue;
      const from = facing(blow, hit);
      const told = woundOf(model, place, blow, hit, from.at, from.out);
      b.player.wound?.(told);
      knockLoose(model, b.chains, place, told);
    }
  };
  /** Poses it as it stands at `d`, at `time`. */
  const goOn = (b: Living, d: Standing, time: number): void => {
    const { model } = b;
    const first = b.now.time === -Infinity;
    if (!first) answers(b, time);
    const dt = first ? 0.1 : Math.min(0.1, Math.max(0, time - b.now.time));
    if (!first && time - b.now.time > 0.2) { // (nobody has seen it for a while: however far it has gone since, it takes that up from a stand)
      [b.x, b.z, b.yaw] = [d.x, d.z, d.yaw];
      b.chains.live = b.chains.drape.live = false;
    }
    const leapt = first || Math.hypot(d.x - b.x, d.z - b.z) > LEAPT;
    const from = b.x === Infinity ? { x: first ? d.x : Infinity, z: d.z, yaw: d.yaw } : b;
    [b.was, b.now] = [b.now, b.was];
    const { now, was } = b;
    const input = playInput(g, d, from, model, time, dt);
    now.time = time;
    let pose = b.player.update(input, b.mark);
    if (!Number.isFinite(pose.rot[3] + pose.rot[pose.rot.length - 1] + pose.pos[1])) { // never what is not a number: begin again from its rest
      if (import.meta.env?.DEV) console.warn('creature model: a pose that is not a number', model.id, JSON.stringify(input), JSON.stringify(b.player.state));
      b.player = livingPlayer(model, bodyOf(b.def).height, input.seed);
      pose = b.player.update(input, b.mark);
    }
    const scale = bodyOf(b.def).height / model.height;
    if (b.press) pose = b.press.lay(pose, roomOf(g.ecs.c.body.get(d.id)), input.kind === 'attack', scale, dt); // a body with no bones gives to the walls about it (modelSqueeze.ts)
    boneMatrices(model, pose, { x: d.x, y: d.y, z: d.z, yaw: Number.isFinite(d.yaw) ? d.yaw : 0, scale }, now.bones, now.mats, 0, b.chains, dt, time);
    copyPose(pose, now.pose);
    [now.x, now.y, now.z] = [d.x, d.y, d.z];
    if (leapt) { // it was put there, and did not come: nothing is drawn of it on the way
      copyPose(now.pose, was.pose);
      for (const k of ['wq', 'wp', 'ws'] as const) was.bones[k].set(now.bones[k]);
      was.mats.set(now.mats);
      [was.x, was.y, was.z] = [d.x, d.y, d.z];
      if (first) was.time = now.time; // (or the way between the two is endless, and no number says how far along it a picture is)
    }
    [b.x, b.z, b.yaw] = [d.x, d.z, d.yaw];
  };
  /** How far it is at `time` from the last but one of its moments to the last. */
  const share = (b: Living, time: number): number => (b.now.time - b.was.time > SAME ? Math.min(1, Math.max(0, (time - b.was.time) / (b.now.time - b.was.time))) : 1);

  return {
    step(e) {
      const tr = g.ecs.c.transform.get(e);
      const b = tr && livingOf(e);
      if (!b) return null;
      if (b.frame === g.frame) return b.caps;
      const post = g.ecs.c.body.get(e)!.post;
      const at = {
        id: e, def: b.def, x: tr.pos.x, y: tr.pos.y + hoverOf(g.ecs.c.brain.get(e)) + aloftLift(g.ecs.c.actor.get(e)), z: tr.pos.z,
        yaw: post ?? tr.yaw, facing: post === undefined ? undefined : tr.yaw, alpha: 1, voice: b.voice,
      };
      goOn(b, at, seaTimeOf(g) + TICK); // (this step's end: what the picture comes to as the next begins)
      b.frame = g.frame;
      const { caps, model, now } = b;
      const scale = bodyOf(b.def).height / model.height;
      capsulesDrawn(model, now.pose, now.mats, scale, caps);
      // in its own frame, and its model's metres, as its hurt shape is
      const [sin, cos] = [Math.sin(at.yaw), Math.cos(at.yaw)];
      for (let o = 0; o < caps.length; o += 7) {
        for (let i = o; i < o + 6; i += 3) {
          const [dx, dz] = [caps[i] - at.x, caps[i + 2] - at.z];
          caps[i] = (dx * cos - dz * sin) / scale;
          caps[i + 1] = (caps[i + 1] - at.y) / scale;
          caps[i + 2] = (dx * sin + dz * cos) / scale;
        }
        caps[o + 6] /= scale;
      }
      return caps;
    },
    has: (e) => bodies.has(e),
    shown(d, time, marker) {
      const b = livingOf(d.id);
      if (!b) return undefined;
      b.voice = d.voice ?? 0;
      const ends = seaTimeOf(g) + TICK; // (the end of the step this picture is of: as far as the simulation would have taken it)
      const owed = Math.round((ends - b.now.time) / TICK);
      if (time < ends + SAME && owed > 1 && owed <= OWED) for (let i = owed - 1; i > 0; i--) goOn(b, d, ends - i * TICK);
      if (time > b.now.time + SAME || b.x === Infinity) goOn(b, d, Math.max(time, ends)); // (the simulation has not: it is far off, or the world stands still; or it was put somewhere else since)
      const w = share(b, time);
      mixPose(b.was.pose, b.now.pose, w, b.pose);
      for (const m of b.marks.splice(0)) if (time - m.at < STALE) marker(m.name, m.clip, m.rest);
      const { was, now, model } = b;
      return {
        model, player: b.player, chains: b.chains, pose: b.pose,
        lay: (x, y, z, bones, mats) => bonesBetween(model, was, now, w, x - was.x - (now.x - was.x) * w, y - was.y - (now.y - was.y) * w, z - was.z - (now.z - was.z) * w, bones, mats),
      };
    },
    forget(live) {
      for (const id of bodies.keys()) if (!live.has(id)) bodies.delete(id);
      for (const id of bidden.keys()) if (!live.has(id)) bidden.delete(id);
    },
  };
}

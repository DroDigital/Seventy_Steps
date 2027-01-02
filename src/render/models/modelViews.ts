/**
 * The creatures' models in the game (docs/CREATURE_MODELS.md §7): for each creature whose entity has a `model` recipe, while the
 * switch is on, its clips are played from the simulation's own state (modelPlayer.ts), its bones written to its batch's row
 * (modelBatch.ts) with the treatments its picture had (its realm tone, a blow's flash, how far it has faded or gone, the slip of
 * what was never there), and its eyes given their halo. render/creatureViews.ts asks `draw` for each creature and draws the
 * sprite only where it answers no. A form (the bodiless plan) has no wound and no gore: its light, its mist and the gap a blow parts in
 * its veils are formViews.ts's. Read-only on the simulation.
 */

import { ailsOn, fadeAils, layAils } from '../ailShown';
import { AIL_CARRY } from '../../data/ailLook';
import { carriageOf, carriedBy, newCarriage, type Carriage } from '../ails/carriage';
import * as THREE from 'three';
import type { Entity } from '../../core/ecs';
import { bodyOf } from '../../data/bodies';
import { BORROWER, struckAs } from '../../data/borrowedBlows';
import { deathOf, modelGone } from '../../data/bossDeaths';
import { assetAt } from '../../data/modelAssets';
import { getEntity, type Variant } from '../../data/registry';
import { REVIEWED_GLINTS, REVIEWED_MATTER } from '../../data/reviewedLook';
import { comesApart, goreOf } from '../../data/gore';
import { matterOf } from '../../data/impact';
import type { EntityDef } from '../../data/schema';
import { moveDef } from '../../systems/actions';
import { hoverOf, type Fight, type Game } from '../../systems/components';
import { actBegins } from '../../systems/fightPhase';
import { stooped } from '../../systems/hurt';
import { roomOf } from '../../systems/squeeze';
import { heldBy } from '../../systems/grapple';
import { heldAt, shownFrame } from '../../systems/heldBlows';
import type { EyeNow } from '../creatureGlow';
import type { Look } from '../creatureLook';
import { drawnMatter, modelMatter } from '../creatureMatter';
import { FAR_READ, MODEL_TONE_SHARE, RISEN_ARMS } from '../../data/creatureFx';
import { EYE_LIGHT, eyeLightOf } from '../../data/eyeLights';
import { SIM } from '../../data/tuning';
import { SKIN_HEADER, SKIN_MORPH } from '../shaders/skin';
import { SKIN_AIL } from '../shaders/skinRow';
import { pixelAt } from '../eyeLights';
import { spriteKey } from '../sprites/atlas';
import { PLAIN, toneForForm } from '../spriteTone';
import { worldUniforms } from '../worldMaterial';
import { createFurState, type FurState } from './colossusFur';
import type { Posed } from './bodyPoints';
import { batchesIn, everyBatch } from './modelBatches';
import { createAdrift } from './modelAdrift';
import { eyesNow } from './modelEyes';
import { gleamOf, layGleam, type Shine } from './modelGleam';
import type { CreatureModel } from './modelFormat';
import { createModelGlimpses } from './modelGlimpse';
import { loadedModel } from './modelLoad';
import { meeting } from '../heldMeeting';
import { layGrip, type GripState } from './modelGrip';
import { createModelPlayer, risesOnItsOwn, type HurtSide, type ModelPlayer, type MoveKind, type PlayInput } from './modelPlayer';
import { boneMatrices, createChains, createPose, createScratch, pointOn, sampleClip, sizeOf, skinTexels, type ChainState, type Placement, type Pose, type PoseScratch } from './modelPose';
import { MODELS, MODEL_LOD, showsModel } from './modelSwitch';
import { globesOf, layEchoes } from './modelGlobes';
import { bodyShown, fillShown, showBody, unseenOf } from './modelShows';
import { createModelGore } from './modelGore';
import { createModelFallen } from './modelFallen';
import { meatOf, pages } from './fleshPage';
import { lengths } from './modelCut';
import type { Carve, Remnant } from './modelSever';
import { besideClip, createStruck, frameOf, jolt, layStruck, stepStruck, type Beside, type Struck } from './modelStruck';
import { plans } from '../physics/dollPlan';
import { conj, rotate, type Q, type V } from '../physics/turns';
import type { PhysicsHost } from '../physics/host';
import { createModelRemains, keptParts, splitRemains } from './modelRemains';
import { createRisenArms } from './modelRisen';
import { createSeated, type SeatedBody } from './modelSeated';
import { createPress, type Press } from './modelSqueeze';
import { createModelHusks } from './modelHusk';
import { hasVeils, isForm } from './formRibbons';
import { createFormViews } from './formViews';
import { capsulesNow } from './modelParts';
import { layMarks } from './modelMarks';
import { layContacts, MODEL_STEPS } from './modelSteps';
import { baredShown } from '../unseenFade';
import { artTexel, beamOf, eyesOf, gazeOf, headOf } from './modelWeather';
import { swarmOf } from './modelSwarm';
import { createSwarmBody, drawSwarm, type SwarmBody } from './modelSwarmViews';
import type { Blood } from '../blood';

const REACTIONS = new Set(['stagger', 'guardBreak', 'parried', 'burst']); // (`burst`: Cthulhu, run down by the Alert: systems/signatures/cthulhu.ts)
export { MODEL_LOD };
const SPENT = 0.85; // so far gone, a body no longer drawn is past its death

export interface ModelDraw {
  id: Entity;
  cid: string;
  variant: Variant | undefined;
  def: EntityDef;
  look: Look;
  x: number; y: number; z: number; yaw: number;
  alpha: number; // how far between the simulation's ticks
  flash: number;
  weird: number; // how far it slips: what was never there
  sky: number; // the share of the open sky it stands under (its realm's tone is kept to it)
  realm: readonly [number, number, number];
  out: number; // how far its eyes have come out of the mist
  wade: number; // the sea's surface it wades in, + 10000; 0 when it does not (render/bodyGround.ts)
  facing?: number; // (2026-12-14) a body held at its post: the way the simulation has it face, its `yaw` the post's (modelTrack.ts)
  voice?: number; // 0..1, how loud its voice sounds now (render/bossPresence.ts): its words' clip is laid over by it
}

/** How wide and how tall a body stands as drawn, and where: a scene's clip can stand it away from its own place (its `root` moved), and its shadow goes with it (render/shadows.ts). */
export interface ModelSize { across: number; top: number; stands?: { x: number; z: number } }

export interface ModelViews {
  begin(time: number, camera: THREE.Camera): void;
  /** Draws the creature as its model: true if it did (or would, hidden), so its sprite is not drawn. */
  draw(d: ModelDraw): boolean;
  end(): void;
  forget(live: ReadonlySet<Entity>): void;
  /** How wide, and how tall, the model of creature `id` stands, if it was drawn as one this frame. */
  size(id: Entity): ModelSize | undefined;
  /** A body's parts as capsules in the world (two ends and a radius each), as last drawn: kept only while `MODELS.volumes` is on. */
  capsules(id: Entity): Float32Array | undefined;
  /** Its bones' matrices as last drawn (modelPose.ts `boneMatrices`), kept as those are; none for a swarm, whose members each have their own. */
  bones(id: Entity): Float32Array | undefined;
  /** The top of the head of creature `id` in the world, as last drawn as its model: where the rain breaks on it. */
  head(id: Entity): Readonly<{ x: number; y: number; z: number }> | undefined;
  /** Where a gazer's own eyes are in the world, left, right, middle, as last drawn as its model (one with three: render/stoneGaze.ts). */
  gaze(id: Entity): readonly Readonly<{ x: number; y: number; z: number }>[] | undefined;
  /** Where its eyes are, as last drawn as its model: where its look leaves it (render/gazes.ts). */
  eyes(id: Entity): Readonly<{ x: number; y: number; z: number }> | undefined;
  /** Where its beams leave it, as last drawn as its model (a model with such a point: data/beamStyles.ts `BEAM_FROM`). */
  beam(id: Entity): Readonly<{ x: number; y: number; z: number }> | undefined;
  /** Its model, its bones and its size as last drawn, whatever it is at: what its blows, its coming when it is called up and its fall are drawn from (render/bodyFx.ts, callFx.ts, foeFallFx.ts, by way of bodyPoints.ts). */
  posed(id: Entity): Posed | undefined;
  /** For the proof's pictures (tools/creature_shots.mjs): creatures drawn as their sprite though the switch is on, and creatures held at a frame of a clip. */
  readonly sprites: Set<Entity>;
  readonly pins: Map<Entity, { clip: string; frame: number }>;
  /** For the debug read-out and the proof: what was drawn this frame. */
  readonly stats: { drawn: number; triangles: number; markers: number; playing: Map<Entity, ModelPlayer['state']> };
}

interface Body { ails?: { t: number; much: number; now: Carriage }; struck?: Struck; beside?: Beside; fur?: FurState; grip?: GripState; player: ModelPlayer; chains: ChainState; model: CreatureModel; x: number; z: number; yaw: number; at: number; seen: boolean; ghost: number; dissolve: number; shown?: Float32Array; caps?: Float32Array; mats?: Float32Array; gaze?: { x: number; y: number; z: number }[]; head?: { x: number; y: number; z: number }; eyes?: { x: number; y: number; z: number }; beam?: { x: number; y: number; z: number }; swarm?: SwarmBody; press?: Press; posed?: Posed; fell?: { input: PlayInput; place: Placement } }
const HEAD = new Float32Array(16); // a row's first four texels, as the body being drawn has them
const LIT = new Float32Array(3); // the colour of a light it carries, as far as that light burns now
const SHINE: Shine = { rgb: [0, 0, 0], level: 0 }; // and what the light in a body is now (modelGleam.ts)

export function createModelViews(scene: THREE.Scene, g: Game, halo: (x: number, y: number, z: number, radius: number, rgb: ArrayLike<number>, gain: number, look: Look, out: number, reach?: number, now?: EyeNow) => void, blood?: Blood, physics?: PhysicsHost): ModelViews {
  const batches = batchesIn(scene);
  const batchOf = batches.of;
  const scratch = new Map<CreatureModel, PoseScratch>();
  let mats = new Float32Array(64 * 12); // the bones' matrices of the body being drawn
  const bodies = new Map<Entity, Body>();
  const sizes = new Map<Entity, ModelSize>();
  const sprites = new Set<Entity>();
  const pins = new Map<Entity, { clip: string; frame: number }>();
  const pinned = new Map<CreatureModel, Pose>();
  const stats = { drawn: 0, triangles: 0, markers: 0, playing: new Map<Entity, ModelPlayer['state']>() };
  for (const made of everyBatch(scene)) void made; // before the first frame, so its programs are compiled with the world's (render/pipeline.ts); most stand already (2026-12-28: render/stage.ts)
  let [time, eye, frame, pixel] = [0, new THREE.Vector3(), 0, 0]; // (pixel: how large one is a metre off, metres)
  const gore = createModelGore(g, blood, (id) => bodies.has(id)); // what is struck and cut (docs/CREATURE_MODELS.md §11)
  const fallen = createModelFallen(g, physics, blood, gore); // the slain, in the physics' hands (docs/IMPACT.md §1)
  const remains = createModelRemains(); // what a death leaves behind (`model.keeps`)
  const husks = createModelHusks(); // what a change of phase leaves where the first body sat (`model.husk`)
  const risen = createRisenArms(g); // an arm of its own come up out of its marked ground (modelRisen.ts)
  const seated = createSeated(); // those of a horror's own kind who sit about its fight and keep time with it (modelSeated.ts)
  const sheds = createModelRemains(); // and that body as last drawn, held on when what came out of it is dead: apart from what that leaves of its own
  const glimpses = createModelGlimpses(); // another of its bodies, seen for a moment behind a scene's flash
  const forms = createFormViews(g, halo, blood?.fx); // the bodiless' layers
  const at = { x: 0, y: 0, z: 0 };
  const heard: string[] = []; // the markers the body being drawn has just passed
  const heardIn: string[] = []; // and the clip each of them is of
  const resting = new Set<string>(); // and those of them that are of the loop it stands in
  const hear = (name: string, clip: string, rest = false): void => {
    if (!heard.length) resting.clear();
    stats.markers++;
    heardIn[heard.length] = clip;
    heard.push(name);
    if (rest) resting.add(name);
  };

  g.events.on('Hit', (e) => {
    const body = bodies.get(e.target);
    const [t, a] = [g.ecs.c.transform.get(e.target), g.ecs.c.transform.get(e.attacker)];
    if (!body || body.swarm || !t || !a || e.outcome === 'dodged' || e.lingering) return; // (a swarm's members flinch where the blow lands among them: modelSwarm.ts)
    const [dx, dz] = [a.pos.x - t.pos.x, a.pos.z - t.pos.z];
    const [ahead, right] = [Math.sin(t.yaw) * dx + Math.cos(t.yaw) * dz, -Math.cos(t.yaw) * dx + Math.sin(t.yaw) * dz];
    const side: HurtSide = Math.abs(ahead) >= Math.abs(right) ? (ahead >= 0 ? 'front' : 'back') : right >= 0 ? 'right' : 'left';
    body.player.hurt(side, time, body.beside);
  });
  /** When the act of a fight's change of phase begins (systems/fightPhase.ts), in the views' seconds. */
  const actsAt = (f: Fight): number => time + (actBegins(f) - f.frames) / SIM.hz;
  g.events.on('BossPhase', ({ entity, phase }) => { // a horror's phase begins with an act of its own (docs/CREATURE_MODELS.md §8), the phase's own where it has one (`phase@2`)
    const fight = g.ecs.c.fight.get(entity);
    if (phase > 0 && fight) {
      bodies.get(entity)?.player.act('phase', actsAt(fight), phase);
      seated.act(entity, 'phase', actsAt(fight), phase);
    }
  });
  const bidden = new Map<Entity, { act: string; at: number }>(); // what a body was bid before it was first drawn
  g.events.on('BodyAct', ({ entity, act }) => { // what a scene bids it do (data/cutscenes.ts `does`: the Hound's howl)
    const body = bodies.get(entity);
    if (body) body.player.act(act, time);
    else bidden.set(entity, { act, at: time }); // (2026-12-22: Ghatanothoa comes up out of the floor as his scene opens, and it may open on the frame he is made: the act was lost, and he stood there whole)
  });
  g.events.on('BodyGlimpse', ({ entity, as, seconds, back }) => glimpses.bid(entity, as, seconds, back, time));

  /** The first body of creature `d`, where its fight's change of phase has left it behind (its recipe's `husk`) and it is drawn as another, `model`. */
  const left = (d: ModelDraw, model: CreatureModel, fight: Fight | undefined): CreatureModel | undefined => {
    const recipe = getEntity(d.cid)?.model;
    const was = recipe?.husk && fight && fight.phase > 0 && fight.phasedAt !== undefined ? loadedModel(recipe.asset) : undefined;
    return was && was !== model ? was : undefined;
  };
  /** HEAD as a body has it that only stands there, whole and unstruck: a first body left behind, one that sits and keeps time. */
  const whole = (def: EntityDef, model: CreatureModel, x: number, y: number, z: number, scale: number, realm: ModelDraw['realm'], sky: number, weird: number, seed: number): void => {
    const key = spriteKey(def.id, undefined);
    const tone = toneForForm(key, modelMatter(model.meta) ?? REVIEWED_MATTER[key] ?? realm, realm, (worldUniforms.uSpriteGrade.value as number) * sky * (MODEL_TONE_SHARE[def.id] ?? 1), true);
    HEAD[0] = HEAD[1] = HEAD[2] = 0; HEAD[3] = weird;
    HEAD[4] = tone.cos; HEAD[5] = tone.sin; HEAD[6] = tone.boost; HEAD[7] = tone.fill;
    HEAD[8] = model.height * scale; HEAD[9] = y; HEAD[10] = (seed * 12.9898) % 6.2832; HEAD[11] = artTexel(def, model.height * scale);
    HEAD[12] = x; HEAD[13] = y; HEAD[14] = z; HEAD[15] = 0;
  };
  /** One that sits and keeps time, into its batch. */
  const seat = (b: SeatedBody): void => {
    const { x, y, z, scale } = b.place;
    const batch = batchOf(b.model, b.skin, b.def.tier);
    const far = Math.hypot(x - eye.x, y - eye.y, z - eye.z) / Math.max(0.25, MODELS.detail) / scale;
    const row = batch.put(far < MODEL_LOD[0] ? 0 : far < MODEL_LOD[1] ? 1 : 2);
    if (row < 0) return;
    const o = row * batch.stride;
    const mid = worldUniforms.uSpriteTints.value[2] as THREE.Vector3;
    whole(b.def, b.model, x, y, z, scale, [mid.x, mid.y, mid.z], 1, 0, b.n + 1);
    batch.rows.set(HEAD, o);
    batch.rows.fill(0, o + HEAD.length, o + SKIN_HEADER * 4); // no wound
    let s = scratch.get(b.model);
    if (!s) scratch.set(b.model, (s = createScratch(b.model.bones.length)));
    if (mats.length < b.model.bones.length * 12) mats = new Float32Array(b.model.bones.length * 12);
    boneMatrices(b.model, b.pose, b.place, s, mats, 0, b.chains, b.dt, b.time);
    skinTexels(b.model, s, b.place, batch.rows, o + SKIN_HEADER * 4);
    batch.rows.set(b.pose.morph, o + SKIN_MORPH.at * 4);
    stats.drawn++;
  };
  /** What creature `d`, drawn this frame as `model`, has left where its first body was (modelHusk.ts): a row of that body, at its post, or where one that walks stood when it changed. */
  const leave = (d: ModelDraw, model: CreatureModel, fight: Fight | undefined): void => {
    const first = getEntity(d.cid);
    const recipe = first?.model;
    const was = left(d, model, fight);
    if (!first || !recipe || !was) {
      husks.drop(d.id);
      sheds.drop(d.id);
      return;
    }
    const home = (!recipe.posted && fight!.stood) || g.ecs.c.home.get(d.id);
    const husk = husks.step(d.id, was, fight!.frames - (fight!.stood?.frames ?? fight!.phasedAt!) + d.alpha, hear); // (since it was left: a later phase begins nothing of it anew)
    if (!home || !husk) return;
    const batch = batchOf(was, recipe.skin ?? 'base', first.tier);
    const [x, z, y] = [home.x, home.z, g.world.ground(home.x, home.z)];
    const far = Math.hypot(x - eye.x, y - eye.y, z - eye.z) / Math.max(0.25, MODELS.detail);
    const row = batch.put(far < MODEL_LOD[0] ? 0 : far < MODEL_LOD[1] ? 1 : 2);
    if (row < 0) return void (heard.length = 0);
    const o = row * batch.stride;
    const scale = bodyOf(first).height / was.height;
    whole(first, was, x, y, z, scale, d.realm, d.sky, d.weird, d.id);
    batch.rows.set(HEAD, o);
    batch.rows.fill(0, o + HEAD.length, o + SKIN_HEADER * 4); // (it bears no wound; a row holds what was last written in it)
    fadeAils(husk.ails, frame, 0); // (a fire that had the body goes out on what it has left)
    batch.rows.set(husk.ails, o + SKIN_AIL * 4);
    let s = scratch.get(was);
    if (!s) scratch.set(was, (s = createScratch(was.bones.length)));
    if (mats.length < was.bones.length * 12) mats = new Float32Array(was.bones.length * 12);
    const place = { x, y, z, yaw: Number.isFinite(home.yaw) ? home.yaw! : 0, scale };
    boneMatrices(was, husk.pose, place, s, mats, 0, husk.chains, Math.min(0.1, frame), time);
    skinTexels(was, s, place, batch.rows, o + SKIN_HEADER * 4);
    layMarks(was, heard, mats, { id: d.id, yaw: place.yaw, scale, time, clips: heardIn }, blood); // the blood its tearing marks (`gore_`)
    heard.length = 0;
    batch.rows.set(husk.pose.morph, o + SKIN_MORPH.at * 4);
    sheds.hold(d.id, was, recipe.skin ?? 'base', batch.rows.subarray(o, o + batch.stride), x, y, z); // (it stays when what came out of it dies)
    stats.drawn++;
  };
  /** Whose arms `d` sends up, if they are another creature's (data/creatureFx.ts RISEN_ARMS `of`): drawn in that one's skin and colour, at its size, seen as far as `d` is (HEAD). Whether they are. */
  const LENT = new Float32Array(HEAD.length);
  const lend = (d: ModelDraw): boolean => {
    const def = getEntity(RISEN_ARMS[d.cid]?.of ?? '');
    const model = def?.model && loadedModel(def.model.asset);
    if (!def?.model || !model) return false;
    const [key, scale] = [spriteKey(def.id, undefined), bodyOf(def).height / model.height];
    const tone = toneForForm(key, modelMatter(model.meta) ?? REVIEWED_MATTER[key] ?? d.realm, d.realm, (worldUniforms.uSpriteGrade.value as number) * d.sky * (MODEL_TONE_SHARE[def.id] ?? 1), true);
    LENT.set(HEAD);
    LENT[4] = tone.cos; LENT[5] = tone.sin; LENT[6] = tone.boost; LENT[7] = tone.fill;
    LENT[8] = model.height * scale; LENT[11] = artTexel(def, model.height * scale);
    risen.own(d.id, d.cid, model, def.model.skin ?? 'base', scale, LENT);
    return true;
  };
  /** What a death leaves, posed as that death ends (modelRemains.ts): held as it was last drawn, a head hung in the air where a hitch had taken the last of its fall (2026-12-22, Hypnos). */
  const settle = (id: Entity, model: CreatureModel, row: Float32Array): void => {
    const body = bodies.get(id);
    const s = scratch.get(model);
    if (!body?.fell || body.model !== model || !s) return;
    const { input, place } = body.fell;
    const rest = Math.max(0, input.frames - input.frame) / SIM.hz;
    const pose = body.player.update({ ...input, time: input.time + rest, dt: rest, frame: input.frames, travelled: 0, turned: 0 }, hear);
    boneMatrices(model, pose, place, s, mats, 0, body.chains, Math.min(0.1, rest), time);
    skinTexels(model, s, place, row, SKIN_HEADER * 4);
    row.set(pose.morph, SKIN_MORPH.at * 4);
    row[2] = -1; // (all of the rest is gone)
    layMarks(model, heard, mats, { id, yaw: place.yaw, scale: place.scale, time, clips: heardIn }, blood);
    heard.length = 0;
  };

  /** What ails it has its body too (ails/carriage.ts), over all it does but its blows, what it holds, its changes of phase and its death: those have to be read. */
  const carries = (id: Entity, body: Body, model: CreatureModel, pose: Pose, kind: string, stands: boolean, pin: boolean, scale: number, dt: number): Pose => {
    const s = ailsOn(id);
    if (!s || isForm(model)) return pose;
    const free = !pin && kind !== 'attack' && kind !== 'death' && !body.player.state.act && !heldBy(g, id);
    const own = (body.ails ??= { t: 0, much: 0, now: newCarriage() });
    own.t += dt;
    own.much += ((free ? 1 : 0) - own.much) * (1 - Math.exp(-dt * (free ? AIL_CARRY.comes : AIL_CARRY.goes)));
    if (own.much < 0.02 || Math.max(s.bleed, s.poison, s.burn, s.frost, s.delirium) < AIL_CARRY.least) return pose;
    plans.want(model);
    const plan = plans.get(model);
    if (!plan) return pose;
    const f = frameOf(model, plan);
    carriageOf(s, own.t, (id * 0.6180339887) % 1, own.now, Math.max(1, (model.height * scale) / 1.8) ** 0.5);
    return layStruck(carriedBy(own.now, f, model, own.much), f, model, pose, stands);
  };

  const views: ModelViews = {
    stats, sprites, pins,
    size: (id) => sizes.get(id),
    capsules: (id) => bodies.get(id)?.caps,
    bones: (id) => bodies.get(id)?.mats,
    head: (id) => (sizes.has(id) ? bodies.get(id)?.head : undefined), // (only one drawn as its model this frame)
    gaze: (id) => (sizes.has(id) ? bodies.get(id)?.gaze : undefined),
    eyes: (id) => (sizes.has(id) ? bodies.get(id)?.eyes : undefined),
    beam: (id) => (sizes.has(id) ? bodies.get(id)?.beam : undefined),
    posed: (id) => (sizes.has(id) ? bodies.get(id)?.posed : undefined),
    begin(now, camera) {
      frame = Math.min(0.1, Math.max(0, now - time));
      time = now;
      eye = camera.position;
      pixel = pixelAt(camera, worldUniforms.uRes.value.y);
      stats.drawn = stats.triangles = 0;
      sizes.clear();
      drawnMatter(g).clear(); // (as drawn this frame: a creature drawn as its sprite throws its sprite's colour)
      for (const b of batches.all()) b.begin();
      forms.begin();
    },
    draw(d) {
      const recipe = d.def.model;
      const fight = g.ecs.c.fight.get(d.id);
      const model = showsModel(recipe) ? loadedModel(assetAt(d.def, fight?.phase)!) : undefined; // (its variant's or its phase's own body where it names one: data/modelAssets.ts)
      if (!model || !recipe || sprites.has(d.id)) return false;
      const other = glimpses.of(d, time);
      if (other && views.draw(other)) return sizes.set(d.id, sizes.get(other.id)!), true;
      let body = bodies.get(d.id);
      const spec = swarmOf(model);
      if (!body || body.model !== model) {
        bodies.set(d.id, (body = { player: createModelPlayer(model), chains: createChains(model, (d.id * 0.6180339887) % 1), model, x: d.x, z: d.z, yaw: d.yaw, at: -Infinity, seen: true, ghost: 0, dissolve: 0, swarm: spec ? createSwarmBody(model, spec, d.x, d.z, d.yaw, (d.id * 0.6180339887) % 1) : undefined }));
        if (fight && fight.phase > 0 && fight.phasedAt !== undefined) body.player.act('phase', actsAt(fight), fight.phase); // a phase's act begun in the body it leaves goes on in the new one (an act long over is let go at once)
        const bid = bidden.get(d.id);
        if (bid) body.player.act(bid.act, bid.at);
        bidden.delete(d.id);
      }
      body.seen = true;
      const down = fallen.of(d.id);
      if (down && g.ecs.c.actor.get(d.id)?.move === 'death') { // it is the physics' now, and drawn with the rest that lie there
        body.at = time;
        [body.ghost, body.dissolve] = [0, down.gone];
        body.posed = down.posed;
        MODEL_STEPS.own.add(d.id);
        sizes.set(d.id, { across: (model.box[3] - model.box[0]) * 0.62 * down.posed.scale, top: Math.max(0.2, (down.middle.y - g.world.ground(down.middle.x, down.middle.z)) * 2), stands: { x: down.middle.x, z: down.middle.z } });
        return true;
      }
      if (down) fallen.release(d.id); // it stands again
      const dt = Math.min(0.1, Math.max(0, time - body.at));
      const a = g.ecs.c.actor.get(d.id);
      const move = a ? moveDef(a) : undefined;
      const kind: MoveKind = !a || a.move === null || !move ? 'carried' : a.move === 'death' ? 'death' : a.move === 'evade' ? 'evade' : REACTIONS.has(a.move) ? 'reaction' : 'attack';
      const stepped = Math.hypot(d.x - body.x, d.z - body.z);
      const input: PlayInput = {
        time, dt, kind, move: !__DEMO__ && kind === 'attack' && model.id === BORROWER && !model.clips.has(a!.move!) ? struckAs(move!) : a?.move ?? null, // (a blow of somebody else's is struck with its own hands: data/borrowedBlows.ts)
        frame: a && move ? Math.min(move.frames, shownFrame(a, d.alpha)) : 0, worries: !!a?.worry, frames: move?.frames ?? 1, window: move?.hit?.window, held: a && move ? heldAt(a, d.alpha) : undefined,
        travelled: stepped < 4 ? stepped : 0, // (further in a frame is a move to another place, not a step)
        turned: Math.atan2(Math.sin(d.yaw - body.yaw), Math.cos(d.yaw - body.yaw)),
        seed: (d.id * 0.6180339887) % 1,
        voice: d.voice ?? 0,
        aloft: hoverOf(g.ecs.c.brain.get(d.id)) > 0, // it flies where it is: a model with a `fly` loop beats its wings (the Mi-Go on Yuggoth)
        stoop: model.clips.has('stoop') && stooped(g, d.id), // a colossus's head is down (systems/hurt.ts): its model comes down with it
        look: d.facing === undefined ? 0 : Math.atan2(Math.sin(d.facing - d.yaw), Math.cos(d.facing - d.yaw)),
        stage: fight?.phase ?? 0, // its fight's phase: a model with clips for a later one plays them (data/modelStages.ts)
      };
      let pose = body.player.update(input, hear);
      seated.follow(d.id, d.cid, d.x, d.z, input);
      if (!Number.isFinite(pose.rot[3] + pose.rot[pose.rot.length - 1] + pose.pos[1])) { // never draw what is not a number: begin again from its rest
        if (import.meta.env.DEV) console.warn('creature model: a pose that is not a number', JSON.stringify(input), JSON.stringify(body.player.state));
        body.player = createModelPlayer(model);
        pose = body.player.update(input, hear);
      }
      const pin = pins.get(d.id);
      if (pin && model.clips.has(pin.clip)) { // held at a frame, for a photograph
        if (!pinned.has(model)) pinned.set(model, createPose(model.bones.length));
        sampleClip(model.clips.get(pin.clip)!, pin.frame, (pose = pinned.get(model)!));
        createAdrift(model)?.lay(pose, null, { clip: model.clips.get(pin.clip)!, frame: pin.frame }, pin.frame / 60);
      }
      [body.x, body.z, body.yaw, body.at] = [d.x, d.z, d.yaw, time];
      stats.playing.set(d.id, body.player.state);
      const batch = batchOf(model, recipe.skin ?? 'base', d.def.tier);
      const lodAt = (x: number, y: number, z: number): number => { const far = Math.hypot(x - eye.x, y - eye.y, z - eye.z) / Math.max(0.25, MODELS.detail); return far < MODEL_LOD[0] ? 0 : far < MODEL_LOD[1] ? 1 : 2; };
      const dissolve = d.look.dissolve === undefined ? 0 : modelGone(deathOf(spriteKey(d.cid, d.variant)), d.look.dissolve);
      const appear = risesOnItsOwn(model, body.player.state.act) ? 1 : d.look.appear ?? 1; // how far a horror just roused has come into view (render/bossArrival.ts)
      HEAD[0] = d.flash; HEAD[1] = 1 - Math.min(1, Math.max(0, d.look.opacity * appear)); HEAD[2] = dissolve; HEAD[3] = d.weird;
      const seen = 1 - HEAD[1]; // how far it is there to be seen at all, as its look has it
      const unseen = unseenOf(model); // a body never seen whole: a shimmer, and the parts its clips show (modelShows.ts)
      const bared = unseen ? baredShown(g, d.id, time) : 0; // (and more of it in the light of the oil of Ibn Ghazi)
      if (unseen) HEAD[1] = MODELS.whole ? 0 : showBody(unseen, (body.shown ??= new Float32Array(model.parts.length)), [pin ?? body.player.state, pin ? null : body.player.state.act], pin ? Infinity : dt, HEAD[1], bared);
      [body.ghost, body.dissolve] = [HEAD[1], dissolve];
      const key = spriteKey(d.cid, d.variant);
      const own = modelMatter(model.meta); // its page's own colour, measured (tools/creatures/paint.py), where it was: what it is toned from, and what its wounds throw (render/creatureMatter.ts)
      if (own) drawnMatter(g).set(d.id, own);
      const tone = model.pages[0].name === 'grey' ? PLAIN : toneForForm(key, own ?? REVIEWED_MATTER[key] ?? d.realm, d.realm, (worldUniforms.uSpriteGrade.value as number) * d.sky * (MODEL_TONE_SHARE[d.cid] ?? 1), true); // (a block-out stays grey; a model is toned from its own colour, else its sprite's, and crossed, not turned, toward a realm whose hue is far round from it: render/spriteTone.ts)
      HEAD[4] = tone.cos; HEAD[5] = tone.sin; HEAD[6] = tone.boost; HEAD[7] = tone.fill;
      const scale = bodyOf(d.def).height / model.height; // a model is built to its creature's capsule (data/bodies.ts): 1, but for a variant that stands taller than its base
      HEAD[8] = model.height * scale; HEAD[9] = d.y; HEAD[10] = (d.id * 12.9898) % 6.2832; HEAD[11] = artTexel(d.def, model.height * scale); // (the step its slips and its wavering under the water take)
      const across = (model.box[3] - model.box[0]) * 0.62 * scale; // (a horror's own death moves the whole of it, as its picture: data/bossDeaths.ts, render/creatureLook.ts)
      const rise = appear < 1 ? d.look.sink * 0.6 : 0; // a great body of earth or sea comes up out of the ground as it comes into view (render/bossArrival.ts), as far down as its picture began
      const [px, py, pz] = [d.x + (d.look.drift?.x ?? 0) * across, d.y + ((d.look.lift ?? 0) - rise) * model.height * scale, d.z + (d.look.drift?.z ?? 0) * across];
      HEAD[12] = px; HEAD[13] = py; HEAD[14] = pz; HEAD[15] = d.wade; // (the sea it wades in, + 10000: render/bodyGround.ts)
      if (!lend(d)) risen.own(d.id, d.cid, model, recipe.skin ?? 'base', scale, HEAD);
      let s = scratch.get(model);
      if (!s) scratch.set(model, (s = createScratch(model.bones.length)));
      if (mats.length < model.bones.length * 12) mats = new Float32Array(model.bones.length * 12);
      const far = FAR_READ[model.id]?.halos; // a model's own lights that carry far off (data/creatureFx.ts FAR_READ)
      const gleam = gleamOf(model); // a light it carries in a thing of its own (modelGleam.ts): its halo is of the colour and the brightness the light has now
      const light = far ? null : eyeLightOf(key); // its tale's own word for its eyes (data/eyeLights.ts), over its frames'
      const glint = far ? far.rgb : light === undefined ? REVIEWED_GLINTS[key] : light?.rgb;
      const dies = kind === 'death' ? Math.max(0, 1 - input.frame / SIM.hz / EYE_LIGHT.dies) : 1; // (what burned in them goes out as it falls)
      const prefix = far?.prefix ?? 'eye';
      let lookers = 0; // (the members of a swarm blink each for itself)
      /** Its eyes (or its lights) look out of the dark as the investigator nears, and out of a mist once it has seen them: those of a head toward the lens. */
      const eyes = (cx: number, cz: number, size: number): void => {
        if (!glint || dissolve >= 0.5) return;
        if (light) {
          eyesNow(model, light, mats, pose.morph, { x: cx, z: cz }, size, d.id * 7 + lookers++, time, pixel, eye, (e) => {
            if (e.open * dies <= 0.02) return;
            halo(e.x, e.y, e.z, 0.03 * size, (e.right && light.right) || light.rgb, e.open * dies, d.look, d.out, undefined, { def: light, open: e.open * dies, scale: e.scale, ahead: e.ahead });
          });
          return;
        }
        const head = prefix === 'eye' ? model.anchors.find((n) => n.name === 'muzzle') : undefined;
        for (const anchor of model.anchors) {
          if (!anchor.name.startsWith(prefix)) continue;
          pointOn(mats, 0, anchor.bone, anchor.at, at);
          const [ex, ey, ez] = [at.x, at.y, at.z];
          if (head) { // only the eyes that look toward the lens: a head turned away shows none
            pointOn(mats, 0, head.bone, head.at, at);
            if ((at.x - cx) * (eye.x - cx) + (at.z - cz) * (eye.z - cz) < 0) continue;
          }
          if (!far) {
            halo(ex, ey, ez, 0.03 * size, glint, 1, d.look, d.out, FAR_READ[model.id]?.marks);
            continue;
          }
          const lit = gleam ? SHINE.level : sizeOf(mats, 0, anchor.bone) / size; // a light is as wide and as bright as its bone leaves it: a lamp not yet lit has none
          if (lit < 0.05) continue;
          for (let c = 0; c < 3; c++) LIT[c] = gleam ? SHINE.rgb[c] / Math.max(1, SHINE.level) : glint[c] * Math.min(1, lit); // (never past its own colour: a pale light over-bright rings yellow in the palette)
          halo(ex, ey, ez, far.size * size * (gleam ? Math.sqrt(lit) : lit), LIT, 1, d.look, d.out, FAR_READ[model.id].marks);
        }
      };
      if (body.swarm && spec) { // its members, each a row (modelSwarmViews.ts)
        const struck = gore.body(d.id, model);
        const base = g.world.ground(d.x, d.z);
        const drawn = drawSwarm(body.swarm, model, spec, {
          id: d.id, time, dt, batch, head: HEAD, lod: lodAt, scratch: s, mats, scale, volumes: MODELS.volumes,
          input: { time, dt, x: d.x, z: d.z, yaw: Number.isFinite(d.yaw) ? d.yaw : 0, kind, move: a?.move ?? null, frame: input.frame, frames: input.frames, window: input.window },
          blows: struck.blows.splice(0), eyes,
          ground: (x, z) => d.y + Math.min(0.3, Math.max(-0.3, g.world.ground(x, z) - base)),
        });
        heard.length = 0;
        if (!drawn.rows) return false; // (none of it had a row: its sprite is drawn)
        MODEL_STEPS.own.add(d.id);
        body.caps = drawn.caps;
        body.posed = body.swarm.posed; // (what its bite is drawn from: the members that bite)
        body.head = headOf(model, mats, body.head);
        gore.settle(struck, { id: d.id, model, skin: recipe.skin ?? 'base', key, mats, scale, rows: HEAD, o: 0, time, dissolve: d.look.dissolve ?? 0 }); // (it lies in what it spilt)
        stats.drawn += drawn.rows;
        sizes.set(d.id, { across: (spec.spread * 2 + 0.1) * 0.62 * scale, top: model.box[4] * scale + 0.1 });
        return true;
      }
      const lod = lodAt(d.x, d.y, d.z);
      const struck = isForm(model) ? null : gore.body(d.id, model); // (a form is not struck: steel goes through it)
      const cut = struck?.left; // what a blade has left of it (modelSever.ts)
      const carve: Carve = (flesh) => batch.carve(flesh, matterOf(key), goreOf(key)[1]);
      const row = cut ? cut.put(time) : batch.put(lod);
      if (row < 0) return (heard.length = 0), false; // no row left: its sprite is drawn (its markers are let go with it, not laid as the next body's)
      const o = row * batch.stride;
      const rows = batch.rows;
      rows.set(HEAD, o);
      const place = { x: px, y: py, z: pz, yaw: Number.isFinite(d.yaw) ? d.yaw : 0, scale };
      if (d.def.squeeze) pose = (body.press ??= createPress(model, d.def.squeeze)).lay(pose, roomOf(g.ecs.c.body.get(d.id)), kind === 'attack', scale, dt); // a body with no bones gives to the walls about it (modelSqueeze.ts)
      if (struck && kind !== 'death' && comesApart(key)) {
        lengths.want(model);
        pages.want(meatOf(matterOf(key), goreOf(key)[1]));
      }
      const falls = struck && !spec && d.weird <= 0 && !fight && !recipe.keeps && !deathOf(key) && goreOf(key)[0] !== 'split'; // an ordinary creature with bones in it: it answers a blow with the whole of it, and falls as a body (docs/IMPACT.md)
      const plan = falls ? plans.get(model) : undefined;
      body.beside = plan ? body.beside ?? besideClip(frameOf(model, plan), model, scale) : undefined; // (a blow is laid through the whole of it: modelStruck.ts)
      if (plan && body.struck?.live) {
        stepStruck(body.struck, dt);
        pose = layStruck(body.struck, frameOf(model, plan), model, pose, !input.aloft);
      }
      pose = carries(d.id, body, model, pose, kind, !input.aloft, !!pin, scale, (a?.hitstop ?? 0) > 0 ? 0 : dt);
      boneMatrices(model, struck ? gore.flinch(struck, model, pose, place.yaw, dt) : pose, place, s, mats, 0, body.chains, dt, time); // (the matrices are for what is pinned to a bone here; the skin reads quaternions)
      const has = heldBy(g, d.id); // whoever it holds: its hands are on them (modelGrip.ts)
      if (has || body.grip?.size || body.grip?.stoop || body.grip?.cling) layGrip(model, (body.grip ??= new Map()), has?.held!.move ?? null, has ? meeting(has.id) : null, s, mats, scale, dt);
      if (MODELS.volumes) [body.caps, body.mats] = [capsulesNow(model, mats, scale), mats.slice(0, model.bones.length * 12)];
      skinTexels(model, s, place, rows, o + SKIN_HEADER * 4);
      rows.set(pose.morph, o + SKIN_MORPH.at * 4); // a soft body's surface, as its clip has it (and what is cut from it keeps)
      const joints = model.bones.length * 12;
      if (body.posed?.model !== model) body.posed = { model, mats: new Float32Array(joints), scale, morph: new Float32Array(pose.morph.length) }; // (its own copy: `mats` is the next body's in a moment)
      body.posed.mats.set(mats.subarray(0, joints));
      body.posed.morph?.set(pose.morph);
      body.posed.scale = scale;
      const globes = globesOf(model); // a body of globes: from its last phase on, where each will be as well (modelGlobes.ts)
      if (falls) {
        if (kind !== 'death') fallen.ready(model);
        fallen.track(d.id, s, time);
      }
      if (gleam) layGleam(gleam, mats, rows, o, scale, time, SHINE);
      if (!__DEMO__ && !cut) batch.fur?.(row, lod, body.fur ??= createFurState(model.bones.length), s.wp, dt, scale);
      MODEL_STEPS.own.add(d.id);
      if (kind === 'carried') layContacts(model, heard, mats, { id: d.id, yaw: place.yaw, scale, time }); // a hand, a hoof or a foot come down: its print, its dust, its ring on the water and its sound are there (modelSteps.ts)
      layMarks(model, heard, mats, { id: d.id, yaw: place.yaw, scale, time, clips: heardIn }, blood, resting); // its own sounds and its blood, wherever its clips mark them (modelMarks.ts)
      heard.length = 0;
      body.head = headOf(model, mats, body.head); // where the rain breaks on it (render/bodyWeather.ts)
      body.gaze = gazeOf(model, mats, body.gaze); // where a gaze that is bent on the investigator comes from (render/stoneGaze.ts)
      body.eyes = eyesOf(model, mats, body.eyes);
      body.beam = beamOf(model, mats, body.beam);
      layAils(d.id, rows, o); // what ails it (ailShown.ts), before a limb that comes off takes it along
      if (struck) {
        const lying = falls && kind === 'death' && !pin ? fallen.take({ id: d.id, key, model, skin: recipe.skin ?? 'base', place, chains: body.chains, gore: struck, carve, s }, time) : undefined;
        gore.settle(struck, { id: d.id, model, skin: recipe.skin ?? 'base', key, mats, scale, rows, o, time, dissolve: lying ? 0 : d.look.dissolve ?? 0, carve, falls: lying, jolt: plan && !lying ? (blow, bone, x, y, z) => {
          const back = conj([0, Math.sin(place.yaw / 2), 0, Math.cos(place.yaw / 2)] as Q);
          const own = (vx: number, vy: number, vz: number): V => rotate(back, [vx, vy, vz]);
          const wp = new Float32Array(s!.wp.length);
          for (let i = 0; i < wp.length; i += 3) wp.set(own((s!.wp[i] - px) / scale, (s!.wp[i + 1] - py) / scale, (s!.wp[i + 2] - pz) / scale), i);
          jolt(body!.struck ??= createStruck(), frameOf(model, plan), {
            bone, at: own((x - px) / scale, (y - py) / scale, (z - pz) / scale), dir: own(blow.dx, blow.dy, blow.dz), from: own(blow.ax, 0, blow.az), push: blow.push ?? 12,
          }, wp, scale, input.aloft);
        } : undefined });
        gore.fill(struck, rows, o);
        if (globes) layEchoes(globes, fight?.phase ?? 0, seen, rows, o);
        if (unseen && !MODELS.whole) fillShown(unseen, body.shown!, Math.min(1, seen / bodyShown(unseen, bared)), rows, o, bared);
        if (hasVeils(model)) forms.draw({ id: d.id, model, mats, scale, rows, o, time, dt, eye, look: d.look, out: d.out, dissolve, gaps: false }); // (veils over a body: their light and mist; its wounds are its own)
      } else forms.draw({ id: d.id, model, mats, scale, rows, o, time, dt, eye, look: d.look, out: d.out, dissolve });
      fallen.hold(d.id, rows.subarray(o, o + batch.stride));
      const keep = kind === 'death' && struck ? keptParts(model, recipe.keeps) : null; // what its death leaves behind, posed by the death but never gone (modelRemains.ts)
      if (!keep) remains.drop(d.id);
      else {
        const second = cut ? cut.put(time) : batch.put(lod);
        if (second >= 0) {
          const out = rows.subarray(second * batch.stride, (second + 1) * batch.stride);
          splitRemains(rows, o, batch.stride, keep, out, d.x, d.y, d.z);
          remains.hold(d.id, model, recipe.skin ?? 'base', out, d.x, d.y, d.z, cut);
          body.fell = { input, place };
          stats.drawn++;
        }
      }
      stats.drawn++;
      const stands = model.bones[0].name === 'root' ? { x: 0, y: 0, z: 0 } : undefined;
      if (stands) pointOn(mats, 0, 0, model.bones[0].at, stands);
      sizes.set(d.id, { across: (model.box[3] - model.box[0]) * 0.62 * scale, top: model.box[4] * scale, stands });
      eyes(d.x, d.z, scale);
      leave(d, model, fight);
      return true;
    },
    end() {
      const put = (model: CreatureModel, skin: string, x: number, y: number, z: number, cut?: Remnant | null): { rows: Float32Array; o: number } | null => {
        const batch = batchOf(model, skin, 'lesser');
        const far = Math.hypot(x - eye.x, y - eye.y, z - eye.z) / Math.max(0.25, MODELS.detail);
        const row = cut ? cut.put(time) : batch.put(far < MODEL_LOD[0] ? 0 : far < MODEL_LOD[1] ? 1 : 2);
        return row < 0 ? null : { rows: batch.rows, o: row * batch.stride };
      };
      stats.drawn += remains.draw(put, settle) + sheds.draw(put) + risen.draw(time, put); // what deaths have left, and changes of phase, held once their deaths are over; what of a body has come up
      if (g.overworld) seated.draw(time, eye, (boss) => g.overworld!.slain.has(`boss:${boss}`), seat);
      stats.drawn += fallen.draw(time, frame, put);
      gore.pieces(time, frame, (model, skin, cut) => {
        const batch = batchOf(model, skin, 'lesser');
        const row = cut.put(time);
        return row < 0 ? null : { rows: batch.rows, o: row * batch.stride };
      }, (owner) => {
        const lies = fallen.state(owner);
        if (lies) return lies;
        const body = bodies.get(owner);
        return body && body.dissolve > SPENT && body.at < time ? undefined : body; // (its death is over and it is drawn no more: the last of its pieces go with the last of it)
      });
      for (const b of batches.all()) {
        b.finish();
        stats.triangles += b.triangles;
      }
    },
    forget(live) {
      for (const id of bodies.keys()) if (!live.has(id)) (bodies.delete(id), stats.playing.delete(id), MODEL_STEPS.own.delete(id));
      for (const id of bidden.keys()) if (!live.has(id)) bidden.delete(id);
      gore.forget(live);
      fallen.forget(live);
      forms.forget(live);
      remains.forget(live);
      risen.forget(live);
      sheds.forget(live);
      husks.forget(live);
      glimpses.forget(live);
    },
  };
  return views;
}

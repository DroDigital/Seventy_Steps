/**
 * Draws every entity that has a `model` as a primitive figure: interpolated transforms, procedural
 * poses eased into one another (poseBlend.ts), hitstop shake, hit flashes, and the revolver's tracer.
 * Read-only on the simulation.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { wrapAngle, yawOf } from '../core/geom';
import { BEAM_FROM } from '../data/beamStyles';
import { SWING_TRAIL } from '../data/fxTuning';
import { isGateFrame } from '../data/gateFrames';
import { PAPER_MODELS } from '../data/paperTuning';
import { PORTAL } from '../data/portalTuning';
import { SNOW } from '../data/snowTuning';
import { TOME_MODELS } from '../data/tomeTuning';
import { FEEDBACK, SIM } from '../data/tuning';
import { moveDef } from '../systems/actions';
import { groundWalked } from '../systems/gateWalk';
import { hourOf, phaseOf } from '../systems/clock';
import type { Game } from '../systems/components';
import { creatureOf, MODEL_PREFIX } from '../systems/creatures';
import { layReady } from './errandCarveAhead';
import { createErrandGlow, layErrand } from './errandFigures';
import { buildFigure, type Figure } from './figures';
import { frameReady } from './gateFrameAhead';
import { createPlayerCloth } from './playerCloth';
import { createGrowthView, type GrownFrame } from './growthViews';
import { showCarriedOil } from './investigator';
import { livePerson, newLife, type Life, type Standing } from './personLife';
import { createCareCast } from './careActs';
import { createSpeakingNow } from './speakingNow';
import { edgeOf } from './swingTrails';
import { isPostLean, type ActKind } from '../data/npcActs';
import { PEOPLE_VIEW } from '../data/peopleTuning';
import { actFor } from '../systems/actFor';
import { pipeBeat } from './npcActs';
import type { Smoker } from './pipeSmoke';
import { actOf, foeBy, waryOf } from '../systems/npcLife';
import { stoodAt } from '../systems/placeFolk';
import { stockLeft } from '../systems/trade';
import { sinkOf } from './snowPrints';
import { cadence, GAIT, startPhase, STRIDE_START, walkersCadence } from './stridePhase';
import { applyGaitLife, newGaitLife, stepGaitLife, type GaitLife } from './gaitLife';
import { groundAbout, placeAt, pointOfPlace } from './actorPlace';
import { bodyReady } from './figureModels';
import { bodyOf } from './npcFigures';
import { kindle } from './looseFires';
import { personAct, type PersonAct, type Struck } from './personActs';
import { thingsReady } from './personThings';
import { tallManReady } from './tallManFigure';
import { createTallManShown } from './tallManShown';
import { HIM } from '../data/strangers';
import { lay } from './struckHeard';
import { FX_PREFIX } from './fightViews';
import { SHRINE_MODEL } from './signViews';
import { box } from './meshKit';
import { personShadow } from './moonShadow';
import { castParts, castSkin } from './personCast';
import { BASE } from './palette';
import { clipOf } from './playerClips';
import { layDown } from './company/lying';
import { wakeBody, wakeLamp, wakeThings } from './wakingBody';
import { createPoseBlend, type PoseBlend } from './poseBlend';
import { cower, layStone } from './figureStone';
import { createLookUp } from './lookUp';
import { STONE } from './stoneGaze';
import { applyHitReact, kickByBlow, newHitReact, stepHitReact, type HitReact } from './hitReact';
import { answerStruck, legsThrown, newAnswer, type Answer } from './struckAnswer';
import { createStruckReader, struckOf, type LimbsOf } from './struckRead';
import { createStruckWounds, type HisBlood } from './struckWounds';
import { newSwing, swingLantern, type Swing } from './lanternSwing';
import { handOn, pouredIn, pourOil } from './lanternPour';
import { driveLantern, newLanternState, weatherAbout, type LanternState } from './lanternView';
import { hangGun, hangWeapon } from './weaponStow';
import { landing, newLanding, stillToGo, type Landing } from './blowLands';
import { pose } from './poses';
import { graspOf, reachOf, setFinaleHand } from './finalePose';
import { turningOf } from './turningHand';
import { createWorldMaterial } from './worldMaterial';
import { FEEL } from './feel';
import { createMountViews } from './mountViews';
import { wickFlame } from './lantern';
import { goneThrough } from './stepThrough';
import { burnMatch } from './matchFlame';
import { flameGain, hoodShare, lanternGain } from './lanternLife';
import { lanternOf } from '../systems/lanternLight';
import { lanternShare } from '../systems/lanternOil';
import { hostId, isPilot, pilotOf } from '../systems/seats';
import { seaTimeOf } from '../systems/waterFall';
import { newBearing, quicker, stepBearing, stepKneel, type Bearing } from './playerBearing';
import { forget, goTo, newFooting, standFast, type Footing } from './playerFooting';

const GATE_PREFIX = 'gate:';
const PERSON_PREFIX = 'npc:';

interface View {
  figure: Figure;
  stride: number; // stride phase, radians
  speed: number; // ground speed, eased so a stop or start does not snap the legs
  lastTime: number;
  hitAt: number; // sim seconds of the last landed blow
  blend: PoseBlend; // eases one pose into the next when the move or guard changes
  kneel: number; // 0–1, easing toward kneeling while the investigator rests (round 15)
  act: ActKind | null; // what a person was last doing, and how far into it they are (round 39)
  actK: number; // (below 0: just made, and not yet asked)
  life: Life; // what a person has that moves of itself: the head, the cloth, the eyes (personLife.ts; round 83)
  bearing: Bearing; // the investigator's: at his ease or on guard, the sword-cane drawn or not (playerBearing.ts)
  lead: boolean; // which boot a walk next begins with (2026-11-28: the stride waits at a first step while the figure stands; stridePhase.ts)
  gait?: GaitLife; // the investigator's weight as he goes (2026-11-28, gaitLife.ts)
  footing?: Footing; // where his boots stand in the world, and his body over them (2026-12-23, playerFooting.ts)
  landing?: Landing; // the blow he is striking, seen to land (2026-12-24, blowLands.ts)
  react: HitReact; // round 116: the springs a blow taken sets rocking a person (hitReact.ts), and the lantern's live pendulum (lanternSwing.ts)
  struck?: Answer; // the investigator's own: what a blow does to him by where it met him (docs/IMPACT.md §4, struckAnswer.ts)
  swing: Swing;
  lamp: LanternState; // 2026-12-28: how what is in it burns and slops (lanternView.ts)
  cloth: ReturnType<typeof createPlayerCloth>;
  stoneAt: number | null; // when a gaze had them wholly (2026-12-22): from there on nothing of them moves
  travelX: number;
  travelZ: number;
  sunk: number; // metres the figure is down in the snow it stands in (2026-12-23)
  uncast?: () => void; // takes their shape out of the shadow maps (2026-12-27, personCast.ts)
  body?: string; // whose body they have on: they may have another in another of their standings
  who?: string; // a person's id (2026-12-28: of those who wait at a place, also of one who has nothing to say and so is nobody's to speak with)
  own?: PersonAct; // the act made for them alone (render/personActs/)...
  lines: number; // ...how many lines of theirs have begun, and when the last did
  lineAt: number;
}

export interface ActorViews {
  /** `sheltered`: the camera is under a roof, where there is no breeze to stir a person's cloth. `budget`: the ms a frame may spend on the figures of those too far off to be seen (all of them at once, unsaid). */
  update(alpha: number, time: number, sheltered?: boolean, budget?: number): void;
  /** The investigator, up from the knee, takes `seconds` over it (a cutscene's slow rise); otherwise they rise as fast as they move. */
  rise(seconds: number): void;
  /** The figures drawn, posed as they are this frame. */
  figures(): Iterable<readonly [Entity, Figure]>;
  /** What is drawn of the investigator: themselves, what carries them, whoever rides along, and what grows out of them (stepThrough.ts: all of them go through a gate together). */
  walkers(): readonly THREE.Object3D[];
  /** Has `look` see the investigator, and what carries them, as they stand once they have come to rest where they are; then they are as they were at `time` (walkSheet.ts pictures them so while the world waits). */
  atRest(time: number, look: () => void): void;
  /** The smokers at their pipes this frame (render/pipeSmoke.ts draws the smoke). */
  readonly smokers: readonly Smoker[];
  /** What somebody at an act of their own struck this frame (a door that is knocked on), for whoever sounds it. */
  readonly struck: readonly Struck[];
  /** Where the glow light sits this frame (the Echo drop), or null. */
  readonly glow: THREE.Vector3 | null;
  /** Where the investigator's lantern flame is drawn this frame, or null while they are not. */
  readonly flame: THREE.Vector3 | null;
  /** The investigator's lantern as it hangs and burns this frame, or null while they are not drawn. */
  readonly lamp: LanternState | null;
  /** Every lantern that burns in this land's air this frame, a companion's among them: what rises out of each (render/lanternSmoke.ts). */
  readonly lamps: readonly LanternState[];
  /** How much of the lantern's halo, seen from `eye`, the seat back of the rig being ridden takes, 0 to 1. */
  flameCover(eye: THREE.Vector3): number;
  /** Where the muzzle of the investigator's revolver is this frame (posed, drawn or not), or null while they are not drawn. */
  readonly muzzle: THREE.Vector3 | null;
  /** The edge of the investigator's weapon in the world while a blow is cutting: its point and a point back along it; null the rest of the time (swingTrails.ts). */
  readonly swingEdge: { tip: THREE.Vector3; base: THREE.Vector3 } | null;
}

const SEEN = 100; // metres: past it a man is five pixels tall, in the mist
const REST = { draws: 12, step: 0.05 } as const; // seconds in which one who walked is standing at rest, and what hangs on them hangs still: drawn so many times, so far apart

function dispose(f: Figure): void {
  f.lamp?.dispose(); // (its points and its pages are every lantern's)
  f.root.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.userData.lantern) o.geometry.dispose();
  });
  for (const m of f.materials) {
    (m.uniforms.uWounds?.value as THREE.Texture | undefined)?.dispose(); // (each figure's own: figureWounds.ts)
    m.dispose();
  }
}

/** `limbsOf`: where on its body a creature strikes, as it was last drawn: how a blow on the investigator finds its place (struckRead.ts). `his`: his blood (struckWounds.ts). */
export function createActorViews(scene: THREE.Scene, g: Game, limbsOf?: LimbsOf, his?: HisBlood): ActorViews {
  const views = new Map<Entity, View>();
  const blows = createStruckReader(g, limbsOf);
  const taken = struckOf(g);
  const wounds = createStruckWounds(g);
  const mounts = createMountViews(scene, g);
  const simTime = (): number => g.frame / SIM.hz;
  const tracer = new THREE.Mesh(
    box(0.07, 0.07, 1, 0, 0, 0.5, BASE.bone),
    createWorldMaterial({ texture: 'stone', emissive: 1, vertexColors: true }),
  );
  tracer.visible = false;
  scene.add(tracer);
  let tracerUntil = -1;
  let smokers: Smoker[] = [];
  let struck: Struck[] = [];
  const glowAt = new THREE.Vector3();
  let glow: THREE.Vector3 | null = null;
  const flameAt = new THREE.Vector3();
  let flame: THREE.Vector3 | null = null;
  let lamp: LanternState | null = null;
  const lamps: LanternState[] = [];
  const muzzleAt = new THREE.Vector3();
  let muzzle: THREE.Vector3 | null = null;
  const edgeAt = { tip: new THREE.Vector3(), base: new THREE.Vector3() };
  let swingEdge: typeof edgeAt | null = null;
  let rising: { seconds: number; at: number | null } | null = null; // a cutscene's slow rise from the knee: when it began (set by the first frame drawn)

  g.events.on('Travelled', () => { // arriving at a sign on one knee: already down as the veil lifts (round 29)
    const v = views.get(g.player.id);
    if (v && g.player.kneeling) v.kneel = 1;
  });
  g.events.on('Hit', (e) => {
    const v = views.get(e.target);
    if (v && e.outcome !== 'dodged' && !e.light) v.hitAt = seaTimeOf(g); // (the picture's clock: a cutscene stands the frames still, and one flinch after it was over before it began)
    const [from, to] = [g.ecs.c.transform.get(e.attacker), g.ecs.c.transform.get(e.target)];
    if (v && from && to && !e.lingering && !isPilot(g, e.target)) kickByBlow(v.react, from.pos, { ...to.pos, yaw: to.yaw }, e.outcome, e.damage); // (round 116: rocked the way it was struck)
  });
  g.events.on('Shot', ({ shooter, from: body, to }) => {
    if (BEAM_FROM[creatureOf(g, shooter)?.id ?? '']) return; // (a beam that leaves a palm: the straight line from its caster's axis would stand apart from it)
    const from = shooter === hostId(g) && muzzle ? muzzle : body; // the investigator's bullet leaves the muzzle, not their chest (round 22)
    tracer.position.set(from.x, from.y, from.z);
    tracer.lookAt(to.x, to.y, to.z);
    tracer.scale.set(1, 1, Math.max(0.01, Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z)));
    tracerUntil = seaTimeOf(g) + FEEDBACK.tracerSeconds;
  });

  /** Whether a gate is near enough to be stood and its frame is built (asked for if it is not: gateFrameAhead.ts). */
  function gateNear(id: Entity, frame: string): boolean {
    const [at, me] = [g.ecs.c.transform.get(id)?.pos, g.ecs.c.transform.get(g.player.id)?.pos];
    return !!at && !!me && Math.hypot(at.x - me.x, at.z - me.z) < PORTAL.ahead && frameReady(isGateFrame(frame) ? frame : 'miskatonic');
  }

  // 2026-12-28: everybody in the whole world was built, loaded and posed from the first frame. They are built as gates are, when one comes near.
  let nearest: Entity | null = null; // (somebody is always built, however far off: what draws a person is made while the world is, and not in the middle of a walk)
  const metresTo = (id: Entity): number => {
    const [at, me] = [g.ecs.c.transform.get(id)?.pos, g.ecs.c.transform.get(g.player.id)?.pos];
    return at && me ? Math.hypot(at.x - me.x, at.z - me.z) : Infinity;
  };
  function findNearest(): void {
    let best = Infinity;
    nearest = null;
    for (const [id, model] of g.ecs.c.model) {
      const d = model.startsWith(PERSON_PREFIX) ? metresTo(id) : Infinity;
      if (d < best) [best, nearest] = [d, id];
    }
  }

  /** Whether somebody is near enough to be built and their body is here (sent for, long before they can be seen, if it is not). */
  function personNear(id: Entity, who: string): boolean {
    const d = id === nearest ? 0 : metresTo(id);
    const here = d < PEOPLE_VIEW.asked && bodyReady(bodyOf(who, stoodAt(g, who)?.n));
    return d < PEOPLE_VIEW.asked && thingsReady(who) && here && (who !== HIM[0] || tallManReady(3)) && d < PEOPLE_VIEW.built; // (and what they work with)
  }

  const him = createTallManShown(g); // what the tall man does with what he says
  findNearest();
  for (const [id, model] of g.ecs.c.model) if (model.startsWith(PERSON_PREFIX)) personNear(id, model.slice(PERSON_PREFIX.length)); // (asked for before the bodies are loaded: whoever stands about where the game begins is there in the first picture)

  g.events.on('Said', ({ speaker }) => { // a line of theirs begins: one who holds up what they have to say holds up another sheet
    for (const v of views.values()) if (v.who && speaker === PERSON_PREFIX + v.who) [v.lines, v.lineAt] = [v.lines + 1, v.lastTime];
  });

  function letGo(id: Entity, v: View): void {
    scene.remove(v.figure.root);
    v.uncast?.();
    if (v.own?.lamp) kindle(v, null);
    dispose(v.figure);
    views.delete(id);
  }

  /**
   * A figure for everyone new who is near enough for one: at once for those who can be seen, and for those farther off as the frames have time for it, one a frame at the least
   * (2026-12-28: the first frame of a world built everyone there is in it, most of a second on a slow machine).
   */
  function sync(budget: number): void {
    const began = performance.now();
    let far = 0; // built this frame
    const waits = (id: Entity): boolean => {
      const d = metresTo(id);
      return d > SEEN && d < Infinity && far++ > 0 && performance.now() - began >= budget;
    };
    findNearest();
    for (const [id, model] of g.ecs.c.model) {
      const [old, whose] = [views.get(id), model.slice(PERSON_PREFIX.length)];
      const changed = !!old?.who && old.body !== bodyOf(whose, stoodAt(g, whose)?.n) && bodyReady(bodyOf(whose, stoodAt(g, whose)?.n)); // (another body in another of their standings)
      if (changed) letGo(id, old);
      if (views.has(id) || model.startsWith(MODEL_PREFIX) || model.startsWith(FX_PREFIX) || model === SHRINE_MODEL || PAPER_MODELS.has(model) || TOME_MODELS.has(model)) continue; // roster creatures: creatureViews; bolts, pools and props: fightViews; Elder Signs: signViews; notes: paperViews
      if (model.startsWith(GATE_PREFIX) && !gateNear(id, model.slice(GATE_PREFIX.length))) continue;
      if (model.startsWith('errand:') && !layReady(model.slice(7))) continue; // (asked for as its place comes near, a hundred metres off, and laid down when it is made: errandCarveAhead.ts)
      const who = model.startsWith(PERSON_PREFIX) ? model.slice(PERSON_PREFIX.length) : undefined;
      if (who && !personNear(id, who)) continue;
      if (waits(id)) continue;
      const n = who === undefined ? 0 : (stoodAt(g, who)?.n ?? 0);
      const figure = buildFigure(model, n);
      const own = who ? personAct(who, figure) : undefined;
      if (figure.rig === 'humanoid') {
        castParts(figure, id === g.player.id);
        if (!figure.skin) figure.root.add(personShadow(figure.hip, id !== g.player.id));
      }
      const uncast = figure.rig === 'humanoid' && figure.skin ? castSkin(figure.skin, () => figure.root.visible, id === g.player.id) : undefined;
      scene.add(figure.root);
      if (model.startsWith('errand:')) { // it lies as the ground does there, turned to whoever comes
        const [at, me] = [g.ecs.c.transform.get(id), g.ecs.c.transform.get(g.player.id)];
        if (at && me) layErrand(figure, at.pos, at.yaw, me.pos, g.world.ground);
      }
      // One who is on the knee as they are first drawn is down already (2026-12-25: a new game's investigator is set kneeling before he has a figure, and got down on it as the picture opened).
      views.set(id, { figure, ...(who && { body: bodyOf(who, n) }), stride: startPhase(false), lead: false, speed: 0, lastTime: 0, hitAt: -Infinity, blend: createPoseBlend(figure), kneel: id === g.player.id && g.player.kneeling ? 1 : 0, act: null, actK: -1, life: newLife(), bearing: newBearing(), react: newHitReact(), swing: newSwing(), lamp: newLanternState(id === g.player.id ? 0.37 : 0.71, id === g.player.id ? lanternOf(g).oil : null), cloth: createPlayerCloth(figure), stoneAt: null, travelX: 0, travelZ: 1, sunk: 0, uncast, who, own, lines: 0, lineAt: -Infinity });
    }
    for (const [id, v] of views) {
      if (g.ecs.c.model.has(id) && !(v.who && id !== nearest && metresTo(id) > PEOPLE_VIEW.gone)) continue;
      letGo(id, v);
    }
  }

  const errandGlow = createErrandGlow(scene);
  const growth = createGrowthView(scene, g); // what grows out of the investigator (docs/OUTSIDENESS.md 7.1)
  function* shown(): Generator<Figure> {
    for (const v of views.values()) yield v.figure;
  }

  const speaking = createSpeakingNow(g);
  const cast = createCareCast(g); // whoever is in the investigator's care, and whoever has a part in that (docs/IN_YOUR_CARE.md)
  const lookUp = createLookUp(g); // his face, as it goes up to the point in the night sky (docs/OUTSIDENESS.md 4)
  let sheltered = false;
  let resting = false; // whether he is only being pictured at rest (`atRest`), with the clock run on: no blow is taken then, and no blood falls
  const standing: Standing = { id: 0, dt: 0, time: 0, speed: 0, y: 0, free: 0, me: null, sheltered: false, dozing: false, stock: (ware) => stockLeft(g, ware) };

  /** One whose act is made for them alone. */
  function atTheirOwn(id: Entity, v: View, home: number, dt: number, time: number): void {
    const f = v.figure;
    const spot = stoodAt(g, v.who!);
    const at = pointOfPlace(g, f.root, spot?.poi);
    const me = g.ecs.c.transform.get(g.player.id)?.pos;
    const foe = foeBy(g, id);
    v.own!.pose({
      time: time + id * 1.7, dt, k: v.actK, n: spot?.n ?? 0, home,
      spoken: g.player.listening === id, lines: v.lines, since: time - v.lineAt,
      me: me ? at.world(me.x, me.y + PEOPLE_VIEW.face, me.z) : null,
      foe: foe ? at.world(foe.x, g.world.ground(foe.x, foe.z) + 0.5, foe.z) : null,
      at: at.place, ground: groundAbout(g, f.root),
    });
    if (v.own!.struck?.length) {
      struck.push(...v.own!.struck);
      lay(v.own!.struck);
    }
    const lamp = v.own!.lamp;
    if (lamp) {
      const { from, to, wide, gain } = PEOPLE_VIEW.haze;
      const off = THREE.MathUtils.smoothstep(me ? Math.hypot(me.x - lamp.at.x, me.z - lamp.at.z) : 0, from, to);
      if (lamp.candle) kindle(v, { x: lamp.at.x, y: lamp.at.y, z: lamp.at.z, kind: 'torch', flame: 0, power: lamp.power, mendsSanity: false, slight: true, halo: 0.4, haloGain: 0.4 });
      else kindle(v, {
        x: lamp.at.x, y: lamp.at.y, z: lamp.at.z, kind: lamp.hue ? 'torch' : 'lamp', flame: 0, power: lamp.power, mendsSanity: !lamp.hue, ...(lamp.hue && { hue: lamp.hue }),
        halo: THREE.MathUtils.lerp(wide[0], wide[1], off), haloGain: THREE.MathUtils.lerp(gain[0], gain[1], off),
      });
    }
  }

  function draw(id: Entity, v: View, alpha: number, time: number): void {
    const tr = g.ecs.c.transform.get(id);
    const f = v.figure;
    const aboard = !!g.coop?.aboard && id === g.coop.seat.id && !!g.player.mount.active; // riding along (local co-op): out of the world's reach, and seen on the mount
    f.root.visible = !!tr && (aboard || !g.ecs.c.dead.has(id));
    if (!tr || !f.root.visible) return;
    const person = v.who !== undefined;
    const a = g.ecs.c.actor.get(id);
    const lerp = (p: number, q: number): number => p + (q - p) * alpha;
    f.root.position.set(lerp(tr.prev.x, tr.pos.x), lerp(tr.prev.y, tr.pos.y), lerp(tr.prev.z, tr.pos.z));
    f.root.rotation.set(0, tr.prevYaw + wrapAngle(tr.yaw - tr.prevYaw) * alpha, 0);
    if (a && a.hitstop > 0) {
      f.root.position.x += (Math.random() - 0.5) * FEEDBACK.shakeMetres * FEEL.shake;
      f.root.position.z += (Math.random() - 0.5) * FEEDBACK.shakeMetres * FEEL.shake;
    }
    const post = v.who !== undefined ? actFor(v.who, g)?.post : undefined; // one with a chair or a post of their own, or a place they wait at
    if (post) placeAt(g, f, v.actK, post);
    const dt = Math.min(0.1, Math.max(0, time - v.lastTime));
    const pace = Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz;
    // On stopping, ease the last drawn stride into the standing pose once.
    // Passing through every slower gait in a few frames snaps the elbows
    // and knees, and a roll's residual speed can produce an extra step.
    const stopped = f.character === 'player' && !a?.move && pace < STRIDE_START.still;
    const inCutscene = id === g.player.id && g.cutscene && !g.overworld?.claiming; // (under the thing in the night sky he stands on his own feet, breathes, turns and steps back: systems/claim.ts)
    if (stopped || inCutscene) v.speed = 0;
    else v.speed += (pace - v.speed) * Math.min(1, dt * FEEDBACK.strideEase);
    if (v.speed < STRIDE_START.still) { // standing: the stride waits where a first step begins, the other boot to lead next time (it ran on at a stand, so a walk began wherever in a stride that had got to)
      if (v.stride !== startPhase(v.lead)) v.stride = startPhase((v.lead = !v.lead));
    }
    const pilot = pilotOf(g, id); // the investigator's hand, or a companion's (local co-op: systems/seats.ts)
    const hz = pilot ? cadence(v.speed) * quicker(v.bearing.guarding, v.bearing.back, v.travelX) : walkersCadence(v.speed);
    if (v.speed >= STRIDE_START.still) v.stride += 2 * Math.PI * hz * dt;
    if (id === g.player.id) [GAIT.phase, GAIT.hz, GAIT.serial] = [v.stride, hz, GAIT.serial + 1]; // (the footfalls heard and printed fall as these boots do)
    v.lastTime = time;
    const speed = v.speed;

    const def = a ? moveDef(a) : undefined;
    let frame = a && def ? Math.min(a.frame + (a.hitstop > 0 ? 0 : alpha), def.frames - 1) : 0;
    if (pilot && a && def) { // a blow that lands stops him before his weapon is there: he is seen to bring it home
      frame = landing((v.landing ??= newLanding()), g, id, pilot.weapon, a, def, frame, time);
      const on = stillToGo(def, a.frame + (a.frozen ? 1 : alpha), frame);
      f.root.position.x += Math.sin(f.root.rotation.y) * on;
      f.root.position.z += Math.cos(f.root.rotation.y) * on;
    }
    const rollYaw = a && def?.motion?.dir === 'input' ? wrapAngle(yawOf(a.dir.x, a.dir.z) - tr.yaw) : 0;
    const since = time - v.hitAt;
    const flinch = Math.max(0, 1 - since / FEEDBACK.flinchSeconds);
    const [move, guard] = [a?.move ?? null, a?.guard ?? false];
    const kneeling = id === g.player.id && !!g.player.kneeling;
    if (kneeling) rising = null;
    if (id === g.player.id && rising) {
      rising.at ??= time;
      const u = (time - rising.at) / rising.seconds; // a rise of its own length, whatever the frame rate: the pose stages its parts (poses.ts)
      v.kneel = Math.min(v.kneel, 1 - Math.min(1, Math.max(0, u)));
      if (u >= 1) rising = null;
    } else v.kneel = stepKneel(v.kneel, kneeling, speed > 0.2, dt);
    let act: { kind: ActKind; k: number } | undefined;
    if (person) { // sitting down to it, standing up from it, as they take it up and put it down (round 39)
      const doing = actOf(g, id);
      if (doing) v.act = doing;
      const at = doing || (v.own && !waryOf(g, id) && g.care?.e !== id) ? 1 : 0; // (nor is one who is on the way in somebody's care at what they do at home)
      v.actK = v.actK < 0 ? at : v.actK + (at - v.actK) * Math.min(1, dt * 2.2); // (whoever comes into view is at it already: nobody gets up out of nothing to begin)
      if (!doing && v.actK < 0.004) [v.actK, v.act] = [0, null];
      if (v.act && v.actK > 0) act = { kind: v.act, k: v.actK };
    }
    const falling = id === g.player.id && move !== 'death' ? g.player.falling : null; // over an edge, before the death at the foot of it (round 54)
    const water = falling?.water;
    const drop = falling ? { t: (falling.frame + alpha) / SIM.hz, spin: falling.spin, sea: water ? { since: water.entered < 0 ? -1 : (falling.frame + alpha - water.entered) / SIM.hz, held: water.grab < 0 ? 0 : (falling.frame + alpha - water.grab) / SIM.hz } : undefined } : undefined;
    const poseFrame = v.blend.watch(move, guard, time, frame, pilot?.weapon, pilot ? def : undefined, stopped, pilot && move ? clipOf(pilot.weapon, move)?.marks.took : undefined);
    if (pilot) {
      // Preserve the last direction while coasting to a stop. A reversal passes
      // through short steps rather than whipping the stance foot around.
      const dx = tr.pos.x - tr.prev.x, dz = tr.pos.z - tr.prev.z;
      const distance = Math.hypot(dx,dz);
      if (distance > 1e-5 && (!move || def?.walk)) {
        const c = Math.cos(f.root.rotation.y), s = Math.sin(f.root.rotation.y);
        const k = speed < .2 ? 1 : 1 - Math.exp(-dt*17);
        v.travelX += ((dx*c-dz*s)/distance-v.travelX)*k;
        v.travelZ += ((dz*c+dx*s)/distance-v.travelZ)*k;
      }
      const lock = g.coop && id === g.coop.seat.id ? g.coop.lock : g.lock;
      stepBearing(v.bearing, dt, time, {
        locked: lock.target !== null, guard, drawn: id === g.player.id && !!g.player.gatePass?.back, moving: speed > 0.2, way: Math.atan2(v.travelX, v.travelZ),
        engaged: guard || since < 0.2 || !!(def?.hit || def?.parry || def?.shot) || move === 'stagger' || move === 'parried' || move === 'guardBreak',
        blade: !!(def?.hit || def?.parry),
        resting: kneeling || !!inCutscene || (id === g.player.id && !!g.player.mount.active),
      });
    }
    const b = v.bearing;
    const footing = pilot ? (v.footing ??= newFooting()) : undefined;
    if (footing) {
      goTo(footing, dt, f.root.position.x, f.root.position.z, f.root.rotation.y);
      if (inCutscene || falling || (id === g.player.id && g.player.mount.active)) forget(footing); // (a scene has him as it poses him; in the air and in the saddle he stands on nothing)
    }
    const looks = id === g.player.id ? lookUp.of(alpha, dt, f.root.rotation.y, speed < 0.05 && !move && !guard && v.kneel === 0 && !falling && !g.player.mount.active) : null;
    const set = id === g.player.id ? STONE.fixed : 0; // a gaze has them wholly: crouched, their hands before their face, and still (figureStone.ts)
    v.stoneAt = set > 0 ? (v.stoneAt ?? time) : null;
    if (v.stoneAt !== null) {
      pose(f, { move: null, def: undefined, frame: 0, speed: 0, stride: v.stride, guard: false, flinch: 0, rollYaw: 0, time: v.stoneAt, ground: groundAbout(g, f.root), snow: v.sunk, kneel: set, weapon: pilot?.weapon });
      cower(f, set);
    } else pose(f, { move, def, frame: poseFrame, speed, travelX: v.travelX, travelZ: v.travelZ, stride: v.stride, guard, flinch: f.rig === 'humanoid' ? 0 : flinch, rollYaw, time: person ? time + id * 1.7 : looks ? time - lookUp.late : time, ground: groundAbout(g, f.root, id === g.player.id && g.player.gatePass ? (x, z) => groundWalked(g, x, z) : undefined), snow: v.sunk, kneel: v.kneel, act, drop, weapon: pilot?.weapon, hz, back: b.back, fight: b.fight, guarding: b.guarding, draw: b.draw, footing, turning: id === g.player.id ? turningOf() ?? undefined : undefined, offered: id === g.player.id && reachOf() > 0 ? { out: reachOf(), closed: graspOf() } : undefined, held: pilot ? cast.hand(id, f, time, dt) : undefined, looks: looks ?? undefined });
    if (v.own && v.actK > 0) atTheirOwn(id, v, post?.yaw ?? tr.yaw, dt, time);
    const cared = person ? cast.pose(id, v.who!, f, { time: time + id * 1.7, dt, speed, ground: groundAbout(g, f.root) }) : 0; // in his care, or in the scene of it
    if (id === g.player.id) {
      setFinaleHand(f.handL);
      layDown(f); // (in the midst of the cats he lies, and sits up: company/lying.ts)
      wakeBody(f); // (he has walked in his sleep: wakingBody.ts)
    }
    if (f.pipe && f.mouth && isPostLean(v.act) && v.actK > 0.6) { // a smoker at his pipe: the smoke is drawn from it (pipeSmoke.ts)
      f.root.updateMatrixWorld(true);
      const beat = pipeBeat(time + id * 1.7);
      smokers.push({ bowl: f.pipe.getWorldPosition(new THREE.Vector3()), mouth: f.mouth.getWorldPosition(new THREE.Vector3()), out: beat.out * v.actK * (1 - speaking.turned(v.who!)), draw: beat.draw * v.actK * (1 - speaking.turned(v.who!)) });
    }
    // 2026-12-23: down into the snow, to the bottom of the prints his boots press in it (snowPrints.ts); eased, off a floor and on
    const rides = aboard || (id === g.player.id && !!g.player.mount.active); // (they alone are out of it: whoever is on foot stands in it still)
    const sink = f.rig === 'humanoid' && !rides && Math.abs(tr.pos.y - g.world.ground(tr.pos.x, tr.pos.z)) < 0.05 ? sinkOf(g, tr.pos.x, tr.pos.z, speed) : 0;
    v.sunk += (sink - v.sunk) * Math.min(1, dt * SNOW.boots.ease);
    f.root.position.y -= v.sunk;
    if (id === g.player.id && f.character === 'player') { // his weight as he goes: a start, a stop and a turn lean him, the shoulders follow the feet, no stride is the last one again (2026-11-28, gaitLife.ts)
      const life = (v.gait ??= newGaitLife());
      const carried = move === null && v.kneel === 0 && !kneeling && !g.player.mount.active && !g.player.falling && !(g.cutscene && !g.overworld?.claiming);
      stepGaitLife(life, dt, (tr.pos.x - tr.prev.x) * SIM.hz, (tr.pos.z - tr.prev.z) * SIM.hz, f.root.rotation.y, carried);
      if (inCutscene) life.weight = 0; // (a scene has him as it poses him, at once)
      // Include the lean and turn in the pose we ease out of. The transition
      // then carries them to rest by the first active frame of a move.
      if (!move) applyGaitLife(f, life, f.root.rotation.y, speed, v.stride, time);
    }
    const grown: GrownFrame | null = id === g.player.id && f.character === 'player' ? { time, dt, halted: (!!a && a.hitstop > 0 && !v.landing?.on) || set >= 1, move, guard, speed, kneel: v.kneel, sunk: v.sunk, rests: resting } : null;
    if (grown) growth.bend(f, footing, grown);
    v.blend.apply(time, inCutscene && stopped, footing && (() => standFast(f, footing)));
    if (f.rig === 'humanoid' && !pilot) (stepHitReact(v.react, dt), applyHitReact(f, v.react)); // (over the pose and its easing: a spring is its own)
    if (f.arms && pilot) { // the weapon in hand: the sword-cane's blade is out for as long as the fight lasts, its sheath in his other hand or through his belt (playerPose.ts)
      const shown = pilot.weapon === 'cane' && f.held?.drawn ? 'cane_drawn' : pilot.weapon;
      const stow = f.held?.stow; // (put by while he loads the revolver: on his ribs, or in his pocket, weaponStow.ts)
      hangWeapon(f, shown, time);
      for (const [w, m] of Object.entries(f.arms)) m.visible = w === shown && !f.held?.bare && (!stow || !!stow.lies) && set < 0.5; // (hands before a face hold nothing)
      if (f.tucked) f.tucked.visible = !!f.held?.tucked;
    }
    if (f.props && pilot) for (const [name, m] of Object.entries(f.props)) m.visible = !!f.held?.props.includes(name); // what his hands take up
    if (pilot) showCarriedOil(f, pilot.oil, move === 'throw');
    if (pilot) hangGun(f, f.held ? f.held.props.includes('gun') : move === 'shoot' || move === 'reload', time); // (his clips say when: playerPose.ts) the revolver comes out of its holster for a shot or a reload, and goes back (round 22)
    let cushion: number | undefined; // what they sit on, aboard
    const foot = falling || (id === g.player.id ? g.player.mount.active : aboard) ? undefined : f.root.position.y + v.sunk; // the ground his lantern comes down on, or the snow's face (he is down in it): none in a fall or aboard
    if (id === g.player.id) layStone(f, STONE.body, f.root.position.y);
    const halted = !!a && a.hitstop > 0 && !v.landing?.on || set >= 1; // (a blow's stop holds all that hangs of him too, once he has brought it home)
    const work = handOn(id === g.player.id ? move : null, poseFrame); // (his left hand at the lantern: it hangs still under that)
    if (id === g.player.id) cushion = mounts.place(f, time, dt, alpha);
    else if (pilot) cushion = mounts.mate(f, time, aboard);
    if (pilot && f.character === 'player' && !resting) { // a blow taken, by where it met him: over all he does, his boots where they stand
      const still = v.stoneAt !== null || !!falling || inCutscene;
      const felt = blows.met(id, f, time);
      const landed = taken(id, time);
      for (const s of landed) {
        wounds.mark(id, f, s, time);
        his?.burst(id, s, time);
      }
      const ground = groundAbout(g, f.root, id === g.player.id && g.player.gatePass ? (x, z) => groundWalked(g, x, z) : undefined);
      answerStruck((v.struck ??= newAnswer()), f, felt, landed, { dt, time, halted: !!a && a.hitstop > 0, still, move, def, guard, kneel: v.kneel, seated: cushion !== undefined, speed, phase: v.stride, footing, weapon: pilot.weapon, ground, snow: v.sunk });
      wounds.update(id, f, time, his?.drop);
    }
    if (id === g.player.id) wakeLamp(f);
    if (pilot) swingLantern(f, v.swing, time, halted, foot, work.held); // (a companion's lantern swings as it goes, unlit: the light is the investigator's; round 116: swung from how his belt truly moves)
    v.cloth?.(time, halted, sheltered, cushion, v.sunk, (!!move && !!def?.hit) || legsThrown(v.struck));
    if (grown) growth.follow(f, grown);
    if (id === g.player.id) wakeThings(f, dt, (x, z) => g.world.ground(x, z));
    const flash = isPilot(g, id) ? 0 : FEEDBACK.flashLevel * Math.max(0, 1 - since / FEEDBACK.flashSeconds); // the investigator never blinks (hurtFx.ts)
    for (const m of f.materials) m.uniforms.uEmissive.value = (m.userData.emissive as number) + flash;
    if (f.props?.match && pilot) burnMatch(v, f.props.match, move === 'kindle' ? poseFrame : null);
    if (f.rig === 'echo') glow = glowAt.set(f.root.position.x, f.root.position.y + FEEDBACK.echoGlowHeight, f.root.position.z);
    if (pilot && f.lantern) { // what is in his lantern, once it hangs as it does now. (A companion's burns plain oil, and has no hood.)
      const his = id === g.player.id;
      const tank = lanternOf(g);
      const poured = his && move === 'pour' ? tank.pouring ?? tank.oil : null; // (the one he took up; and it burns from the moment it is in)
      const sea = his ? g.player.falling?.water : null;
      driveLantern(f, v.lamp, time, {
        ...work, pours: poured && { oil: poured, share: pouredIn(poseFrame) },
        ...weatherAbout(g, f.root.position, sheltered), gain: flameGain(g, alpha), hood: his ? hoodShare(g, alpha) : 0, oil: his ? tank.oil : null, left: his ? lanternShare(g) : 1, still: halted, floor: foot, sea,
      });
      const gone = (his || aboard) && goneThrough(v.lamp.flame); // it burns past the pane of a gate he walks through: in another land
      if (his) pourOil(f, poured, poured ? poseFrame : null, v.lamp);
      if (f.flameMesh && !f.lamp) wickFlame(f.flameMesh, gone ? 0 : his ? lanternGain(g, alpha) : flameGain(g, alpha), his ? 0.37 : 0.71); // (the one baked with his kit, where the lantern itself could not be read)
      if (his) (flame = flameAt.copy(v.lamp.flame), lamp = v.lamp); // posed: it tumbles with a roll
      if (!gone && !(sea && v.lamp.flame.y < sea.surface)) lamps.push(v.lamp); // (no smoke or spark of it rises here from another land, or out of the sea)
    }
    if (f.flash && id === g.player.id) muzzle = f.flash.getWorldPosition(muzzleAt); // the barrel's tip, wherever the arm has it
    if (person) {
      const me = g.ecs.c.transform.get(g.player.id);
      const free = (1 - Math.min(1, Math.max(0, v.actK, cared))) * (flinch > 0 ? 0 : 1) * (g.player.mount.active || g.player.falling ? 0 : 1);
      standing.id = id;
      standing.dt = dt;
      standing.time = time;
      standing.speed = speed;
      standing.y = tr.pos.y;
      standing.free = free;
      standing.me = me?.pos ?? null;
      standing.sheltered = sheltered;
      standing.ground = groundAbout(g, f.root);
      standing.dozing = !post && !v.act && g.care?.e !== id && !!g.overworld && hourOf(phaseOf(simTime())) === 'waning'; // (the last hour is dozing on their feet: systems/npcLife.ts)
      livePerson(f, v.life, standing);
      speaking.move(f, id, v.who!, v.own ? null : v.act, (!!v.own && v.actK > 0.05) || cared > 0.05, time, dt);
    }
    if (id === g.player.id && a && def?.hit) {
      const [from, to] = def.hit.window; // a blow cutting: its edge is followed from just before the first frame it can hit to just after the last
      const weapon = f.arms && (Object.values(f.arms).find((m) => m.visible) as THREE.Mesh | undefined); // the one in hand, whichever of its forms is shown
      if (weapon && frame >= from - SWING_TRAIL.lead && frame < to + SWING_TRAIL.tail) {
        f.root.updateMatrixWorld(true);
        const { tip, base } = edgeOf(weapon);
        swingEdge = { tip: weapon.localToWorld(edgeAt.tip.copy(tip)), base: weapon.localToWorld(edgeAt.base.copy(base)) };
      }
    }
  }

  return {
    rise(seconds) {
      rising = seconds > 0 ? { seconds, at: null } : null;
    },
    *figures() {
      for (const [id, v] of views) yield [id, v.figure] as const;
    },
    get smokers() {
      return smokers;
    },
    get struck() {
      return struck;
    },
    get glow() {
      return glow;
    },
    get flame() {
      return flame;
    },
    get lamp() {
      return lamp;
    },
    get lamps() {
      return lamps;
    },
    get muzzle() {
      return muzzle;
    },
    get swingEdge() {
      return swingEdge;
    },
    flameCover(eye) {
      return !flame ? 0 : goneThrough(flame) ? 1 : mounts.cover(eye, flame); // (past a gate's pane it is that window's to show)
    },
    walkers() {
      const mate = g.coop?.aboard && g.player.mount.active ? views.get(g.coop.seat.id)?.figure.root : undefined;
      return [views.get(g.player.id)?.figure.root, mounts.root, mate, ...growth.meshes()].filter((o) => !!o);
    },
    atRest(time, look) {
      const [id, tr] = [g.player.id, g.ecs.c.transform.get(g.player.id)];
      const v = views.get(id);
      if (!tr || !v?.figure.root.visible) return;
      const [prev, prevYaw, footing, burning, swinging, rise] = [tr.prev, tr.prevYaw, v.footing, v.lamp, v.swing, lamps.length];
      const again = (at: number): void => draw(id, v, 1, at);
      [tr.prev, tr.prevYaw, v.footing, v.lamp, v.swing] = [{ ...tr.pos }, tr.yaw, undefined, newLanternState(0.37, burning.oil), newSwing()]; // (they stand: no ground goes by; and where their boots were set down, how their flame stood and how their lantern hung, is kept for when they are seen again)
      resting = true;
      for (let k = 1; k <= REST.draws; k++) again(time + k * REST.step);
      look();
      resting = false;
      [tr.prev, tr.prevYaw, v.footing, v.lamp, v.swing, v.lastTime] = [prev, prevYaw, footing, burning, swinging, time];
      again(time); // (how one pose gives way to another is a matter of the time alone: poseBlend.ts)
      lamps.length = rise; // (one lantern, however often it was drawn)
    },
    update(alpha, time, shelter = false, budget = Infinity) {
      him();
      sheltered = shelter;
      sync(budget);
      smokers = [];
      struck = [];
      glow = null;
      flame = null;
      lamp = null;
      lamps.length = 0;
      muzzle = null;
      swingEdge = null;
      blows.watch(time);
      for (const [id, v] of views) draw(id, v, alpha, time);
      growth.end();
      errandGlow.update(shown(), time, g.ecs.c.transform.get(g.player.id)?.pos);
      tracer.visible = time < tracerUntil;
    },
  };
}

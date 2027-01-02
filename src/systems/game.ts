/**
 * The game: the open world (Phase 4) or the combat arena (Phase 1, with a `?spawn` roster creature
 * from Phase 2). Builds the world, subscribes the event hooks (the mind from Phase 3), and runs the
 * systems in their fixed order each step.
 */

import { createEcs, type Entity } from '../core/ecs';
import { createEventBus } from '../core/events';
import type { InputFrame } from '../core/input';
import { createMountState, dismissMount, mountSystem, registerMounts } from './mounts';
import { stepPortalRide } from './mountPortal';
import { MOUNT_QUEST } from '../data/mounts';
import { yawOf, type V3 } from '../core/geom';
import { createRng } from '../core/rng';
import { ARENA, ARENA_PORTAL } from '../data/arena';
import { getEntity, type Variant } from '../data/registry';
import { DEEP_ONE, TRAINING_DUMMY } from '../data/placeholders';
import type { Place } from '../data/arena';
import { START_SIGN } from '../data/sites';
import { CAMERA_MODES } from '../data/cameraModes';
import { CAMERA, DEFAULT_DIFFICULTY, GUN, LAUDANUM, REAGENT, SIM, WORLD, type DifficultyId } from '../data/tuning';
import { createArenaWorld } from '../world/arena';
import type { CollisionWorld } from '../world/colliders';
import { createWorldCollision } from '../world/worldCollision';
import { actionSystem } from './actions';
import { fightSystem, registerFights, setArena } from './bossFight';
import { brainSystem } from './brain';
import { createCameraRig, followY, stepCamera } from './camera';
import { checkpointSystem, furnishWorld, signPlace } from './checkpoints';
import { NIGHT } from './clock';
import { meleeSystem } from './combat';
import { limbSystem, registerLimbs } from './limbs';
import { companySystem, registerCompany } from './company';
import { againstSong, registerAgainst } from './againstSong';
import { companySigns, registerCompanySigns } from './companySigns';
import { createStores, type Game, type GameEvents } from './components';
import { dreadOf, resolveCreature, spawnCreature } from './creatures';
import { deathSystem, registerDeath } from './death';
import { fallSystem } from './falls';
import { bargeSystem, breakSystem, registerBreaks } from './breakBlows';
import { foeLootSystem, registerFoeLoot } from './foeLoot';
import { keyFocus } from './finale';
import { demoSystem } from './demo';
import { fightActionSystem } from './fightActions';
import { hallucinationSystem, registerHallucinations } from './hallucinations';
import { hazardSystem } from './hazards';
import { registerHiddenLayer, spawnPiece } from './hiddenLayer';
import { explorationSystem } from './exploration';
import { markerSystem } from './marker';
import { passageSystem } from './passages';
import { shortcutSystem } from './shortcuts';
import { placeSystem } from './places';
import { poiSystem } from './pois';
import { createBuffer } from './inputBuffer';
import { insightSystem, spawnTome } from './insight';
import { aimPoint, frameOf, lockSystem } from './lockOn';
import { movementSystem } from './movement';
import { createOverworld, registerOverworld } from './overworld';
import { registerGuide } from './guide';
import { registerArms, unreinforced } from './arms';
import { registerRelics } from './relics';
import { applyCarry, type Carry } from './cycles';
import { registerTally, tallySystem } from './tally';
import { overheardSystem } from './overheard';
import { registerRoomWords, roomWordsSystem } from './roomWords';
import { registerPeace, peaceSystem } from './peace';
import { lanternSystem } from './lantern';
import { plainLantern } from './lanternOil';
import { registerLightShy } from './lightShy';
import { noSalts } from './salts';
import { registerPerception } from './perception';
import { playerControl } from './playerControl';
import { careWalkSystem, registerCare, resumeCare } from './care';
import { careSystem, registerCareScenes } from './careScenes';
import { careHandStep } from './careTrouble';
import { registerCareLedger } from './careLedger';
import { npcSystem, spawnNpcs, takeGone } from './npcs';
import { populationSystem } from './population';
import { boltSystem } from './projectiles';
import { skyStrikeSystem } from './skyStrikes';
import { discoverySystem } from './discovery';
import { waySystem } from './ways';
import { dungeonTrapSystem } from './dungeonTraps';
import { questSystem, startQuest } from './quests';
import { registerHunts } from './hunts';
import { npcLife } from './npcLife';
import { claimHand, claimSystem, registerClaim } from './claim';
import { claimAfterSystem } from './claimAfter';
import { songSystem } from './claimSung';
import { influenceSystem, registerInfluence } from './influence';
import { registerTallMan, tallManSystem } from './tallMan';
import { emptyInput } from '../core/input';
import { candleSystem } from './candles';
import { fogBlockSystem, fogPassSystem } from './fogGates';
import { gatePassSystem, gateStepSystem } from './gateWalk';
import { knockSystem, registerKnocks } from './knock';
import { registerOmens } from './omens';
import { registerDeathNotes } from './deathNotes';
import { journeySystem, registerJourney } from './journey';
import { guidanceSystem } from './guidance';
import { shutInSpot } from '../world/shutInAt';
import { hookSystem } from './hook';
import { registerRoads } from './roads';
import { registerBook } from './book';
import { registerRoadsGifts, roadsSystem } from './roadsWalk';
import { registerStanding } from './standing';
import { registerStoodPage } from './stoodPage';
import { registerClaimPage } from './sungPage';
import { registerSurvey } from './survey';
import { wanderSystem } from './wanderers';
import { easeSeaChop } from './seaChop';
import { weatherSystem } from './weather';
import { refreshSeals, registerSeals, sealSystem } from './seals';
import { createReality, realitySystem, registerReality } from './reality';
import { keptLampSystem } from './keptLamps';
import { keptVialSystem, registerKeptVials } from './keptVials';
import { reagentSystem, registerReagent } from './reagent';
import { ALERT } from '../data/alertTuning';
import { registerAlert } from './signatures/alert';
import { registerHastur } from './signatures/hastur';
import { registerNyarlathotep } from './signatures/nyarlathotep';
import { shotSystem } from './revolver';
import { gunSystem, registerGun } from './gun';
import { createMind, registerSanity, sanitySystem } from './sanity';
import { applySave, type SaveData } from './save';
import { spawnCombatant, spawnPlayer } from './spawn';
import { specialSystem } from './specials';
import { strikeSystem } from './strikes';
import { registerVariantSwap } from './variantSwap';
import { vitalsSystem } from './vitals';
import { companionActs, companionControl, shareCamera } from './coop';
import { coopSystem, raiseStep, registerCoop } from './coopLife';

export interface GameOptions {
  seed?: number;
  /** A roster creature to fight (it replaces the placeholder Deep One) or fight beside (allies). */
  creature?: string;
  variant?: Variant;
  /**
   * The arena without its columns and its doorway to nowhere (the author, 2026-12-20: a picture showed the doorway's banded posts
   * where a colossus's legs were, and a column before it). The running game's arena is bare (`?arena`, `?spawn`, `?bestiary`, and
   * the tools that photograph them); the tests' fights keep the arena they were measured in.
   */
  bare?: boolean;
  /** Critical strikes (keen.ts): dealt in the running game's arena, and not in the tests' own, whose blows are held to the point, unless one asks. */
  luck?: boolean;
}

/** What parts the stream of chance that decides critical strikes from the one that decides the rest. */
const LUCK = 0x5e7e723;

/** The investigator in a world, with the hooks every game shares. */
function baseGame(world: CollisionWorld, spawn: Place, seed: number): Game {
  NIGHT.hurried = 0; // a new game's night is its own (clock.ts)
  const ecs = createEcs(createStores());
  const id = spawnPlayer({ ecs, world }, spawn);
  const g: Game = {
    ecs,
    world,
    events: createEventBus<GameEvents>(),
    player: { id, mount: createMountState(), buffer: createBuffer(), dodgeHeld: -1, sprinting: false, runLatched: false, blockHeld: false, blockRaised: false, echoes: 0, levels: { vigour: 0, endurance: 0, might: 0 }, arms: ['cane'], weapon: 'cane', stones: 0, shards: 0, reinforced: unreinforced(), checkpoint: { ...spawn }, laudanum: LAUDANUM.doses, reagent: REAGENT.doses, reagentMax: REAGENT.doses, oil: 0, salts: noSalts(), salt: null, flask: null, lantern: plainLantern(), ammo: GUN.chamber, rounds: GUN.start, silver: 0, silvered: false, gun: 0, difficulty: DEFAULT_DIFFICULTY, cycle: 0, steady: 0, mended: 0, escape: 0, listening: null, glance: false, kneeling: null, falling: null, ask: false, rising: null, fogPass: null, gatePass: null, knock: null, peace: null },
    mind: createMind(),
    camera: createCameraRig(spawn.yaw),
    lock: { target: null, unseen: 0 },
    rng: createRng(seed),
    frame: 0,
    cutscene: false,
    sheltered: false,
    reality: createReality(),
  };
  registerMounts(g);
  registerDeath(g);
  registerFoeLoot(g); // 2026-12-28: what an ordinary foe leaves, thrown for after its Echoes
  registerBreaks(g); // 2026-12-28: what flies and bursts, for what a man could break (docs/IMPACT.md)
  registerSanity(g);
  registerHiddenLayer(g);
  registerVariantSwap(g);
  registerHallucinations(g);
  registerFights(g);
  registerReality(g);
  registerReagent(g);
  registerGun(g);
  registerPerception(g);
  registerLightShy(g); // 2026-12-28: what keeps out of the lantern's light
  registerPeace(g);
  if (!__DEMO__) registerAlert(g); // what strikes the one at the Alert's helm strikes her
  registerCare(g); // whoever is in the investigator's care, after his rising and on a journey (care.ts)
  registerClaim(g); // 2027-01-02: whoever has had no free sky for it has it at his next rest or rising
  registerLimbs(g); // 2027-01-02: who has fallen near him, for what is in his sleeve
  registerCoop(g); // a companion's return at a rest or a rising (local co-op: coopLife.ts)
  return g;
}

/** The open world (spec §3D): a new investigator wakes at the Miskatonic Quad; a save puts them back where they were. */
export function createWorldGame({ seed = WORLD.seed, save, carry, difficulty, demo }: { seed?: number; save?: SaveData; carry?: Carry; difficulty?: DifficultyId; demo?: boolean } = {}): Game {
  const g = baseGame(createWorldCollision(), signPlace(START_SIGN)!.rest, seed);
  g.luck = createRng((seed ^ LUCK ^ (save?.tally?.frames ?? 0)) >>> 0); // (a load goes on from another place in it, or every sitting would deal the same strikes)
  if (demo) g.demo = true; // the free demo (systems/demo.ts)
  if (difficulty) g.player.difficulty = difficulty; // a new dream's, chosen at the title (a save or a carry brings its own, which replaces it)
  g.overworld = createOverworld(START_SIGN);
  registerOverworld(g);
  registerGuide(g);
  registerKeptVials(g); // 2026-12-28: a horror's Silver Vial rises where it fell
  registerArms(g);
  registerRelics(g);
  registerTallMan(g); // 2027-01-02: where a horror fell he comes to say thank you
  registerTally(g);
  registerHunts(g); // the kills a side quest asks for (2026-12-27)
  registerKnocks(g); // a blow calls off a knock at a lit door (2026-12-28)
  registerRoomWords(g);
  if (!__DEMO__) {
    registerHastur(g); // (the horrors that are not in the demo)
    registerNyarlathotep(g);
  }
  registerSeals(g);
  registerOmens(g);
  registerSurvey(g);
  registerDeathNotes(g);
  registerJourney(g); // what is said to one out of their depth (2026-11-28)
  registerCareScenes(g); // their trouble, and whoever comes for them (careScenes.ts)
  registerCareLedger(g); // the truce that a rest ends (2026-12-29: docs/IN_YOUR_CARE.md)
  registerBook(g); // what the page does by itself: a step it does not hold any more lets go at a rest (2026-12-29)
  registerStanding(g); // ...and a step of the other road, that is counted in whom he stood by, is taken on at one (2027-01-02)
  registerStoodPage(g); // that there is a page of those he stood by, and the first morning of each of its steps
  registerClaimPage(g); // and at the first rest after the night of the thing in the sky he writes of it
  registerRoadsGifts(g); // ...and what is given and taken from then on (roadsWalk.ts)
  registerCompany(g); // ...and at the second of them a small black kitten sits on the other side of the sign (8.3)
  registerAgainst(g); // ...and somebody makes a noise against the song (8.5)
  registerCompanySigns(g); // ...and a name that comes to the page leaves something small to be seen (8.3)
  registerInfluence(g); // ...and what it has left in his mind hears of what happens (docs/OUTSIDENESS.md 6)
  registerRoads(g); // what is wanting for each way out of the dream (2026-12-28)
  if (save) g.overworld.read = new Set(save.read); // unread tomes only
  furnishWorld(g);
  spawnNpcs(g);
  if (save) {
    applySave(g, save);
    resumeCare(g); // whoever was in the investigator's care sits at the last halt, well
  }
  else if (carry) applyCarry(g, carry); // a new journey (NG+): before the world fills, so its foes are that journey's
  takeGone(g); // (whoever was lost out of his care, or given up, is not set down again)
  startQuest(g, MOUNT_QUEST); // offered on new and older saves; no boss or purchase is required
  refreshSeals(g); // bosses slain in the save break their seals
  populationSystem(g);
  cameraSystem(g, 0, 0, 0);
  return g;
}

export function createGame({ seed = ARENA.seed, creature, variant, bare = false, luck = bare }: GameOptions = {}): Game {
  const g = baseGame(createArenaWorld(bare), ARENA.spawn, seed);
  if (luck) g.luck = createRng(seed ^ LUCK);
  g.player.rounds = GUN.carry; // the arena has no boxes to find and no merchant
  spawnCombatant(g, TRAINING_DUMMY, ARENA.dummy, 'enemy');
  const def = creature === undefined ? undefined : resolveCreature(creature, variant);
  if (def?.tier === 'ally') spawnCreature(g, creature!, ARENA.ally, variant);
  const foe = def && def.tier !== 'ally' ? spawnCreature(g, creature!, ARENA.deepOne, variant) : undefined;
  if (foe !== undefined) {
    setArena(g, foe, { x: 0, z: 0, radius: ARENA.radius }); // a boss holds the whole arena
    standAtEdge(g, foe);
  }
  else g.ecs.c.dread.set(spawnCombatant(g, DEEP_ONE, ARENA.deepOne, 'enemy'), dreadOf(getEntity('deep_one')!)); // it weighs on the mind like the roster's Deep One
  spawnTome(g, ARENA.tome);
  for (const piece of ARENA.hidden) if (!bare || piece.name !== ARENA_PORTAL) spawnPiece(g, piece);
  cameraSystem(g, 0, 0, 0);
  return g;
}

/** A body wider than a man's is not stood inside (round 24: `?spawn=cthulhu` began with the investigator within it): they stand a few metres off its near edge, facing it. */
function standAtEdge(g: Game, foe: Entity): void {
  const [at, body, me] = [g.ecs.c.transform.get(foe)!.pos, g.ecs.c.body.get(foe)!, g.ecs.c.transform.get(g.player.id)!];
  const gap = body.radius + 4;
  if (Math.hypot(me.pos.x - at.x, me.pos.z - at.z) >= gap) return;
  const z = at.z + gap;
  me.pos = { x: at.x, y: g.world.ground(at.x, z), z };
  me.prev = { ...me.pos };
  me.yaw = me.prevYaw = Math.PI; // toward -z, where the body stands
}

/** Where the camera looks while someone talks: at them, turned a little left so they stand clear of the investigator. One behind a door is never seen: it looks past the investigator from the lantern's side toward their window. */
function talkFocus(g: Game, pivot: V3, listening: Entity): V3 | null {
  const at = aimPoint(g, listening);
  if (!at) return null;
  const door = shutInSpot(g.ecs.c.npc.get(listening) ?? '');
  if (door) {
    const yaw = door.house.yaw + Math.PI - door.side * CAMERA.doorTurn;
    return { x: pivot.x + Math.sin(yaw) * 2, y: door.window.y, z: pivot.z + Math.cos(yaw) * 2 };
  }
  const [len, yaw] = [Math.hypot(at.x - pivot.x, at.z - pivot.z), yawOf(at.x - pivot.x, at.z - pivot.z) + CAMERA.talkTurn];
  return { x: pivot.x + Math.sin(yaw) * len, y: at.y, z: pivot.z + Math.cos(yaw) * len };
}

function cameraSystem(g: Game, lookX: number, lookY: number, dt: number): void {
  const tr = g.ecs.c.transform.get(g.player.id)!;
  g.camera.prevMountLift = g.camera.mountLift;
  const helm = !!g.player.helm; // at the Alert's wheel it stands off and above her, to see the whole of her and what lies ahead
  g.camera.mountLift += ((helm ? ALERT.view.lift : g.player.mount.active ? 1.05 : 0) - g.camera.mountLift) * Math.min(1, dt * (helm ? 2.5 : 6));
  const tune = CAMERA_MODES[g.camera.mode];
  const pivot = { x: tr.pos.x, y: followY(g.player.falling, tr.pos.y) + tune.pivotHeight + g.camera.mountLift, z: tr.pos.z };
  const spread = shareCamera(g, dt); // local co-op: drawn toward a companion (coop.ts)
  [pivot.x, pivot.z] = [pivot.x + g.camera.share!.x, pivot.z + g.camera.share!.z];
  const focus = g.lock.target !== null ? aimPoint(g, g.lock.target) : g.player.listening !== null && !g.player.glance ? talkFocus(g, pivot, g.player.listening) : keyFocus(g, pivot);
  g.camera.still = lookX !== 0 || lookY !== 0 ? 0 : (g.camera.still ?? 0) + 1;
  if (helm && !focus && g.camera.still > ALERT.view.still) g.camera.recenter = 2;
  const frame = g.lock.target !== null && !g.player.mount.active && !helm ? frameOf(g, g.lock.target) : null; // a foe held in the lock is framed; a person spoken to, or a rig driven, is not
  stepCamera(g.camera, { lookX, lookY, pivot, focus, frame, behind: tr.yaw + (helm ? ALERT.view.aside : 0), distance: (helm ? ALERT.view.boom : g.player.mount.active ? tune.mountDistance : tune.distance) + spread, probe: g.player.falling ? g.player.falling.lip.y + tune.pivotHeight : undefined, sea: !!g.player.falling?.water }, g.world, dt);
}

/**
 * One fixed 60 Hz step. The order matters: intent → a boss fight's E, then signs, gates and talk → moves →
 * AI (the peace of an arrival first) → motion → falls → hits, shots, special effects, bolts and pools → recovery → sanity → boss fights and
 * their reality hooks → lock → camera → sight → what the slain left, taken up → the words of rooms and people → hallucinations → death → population.
 */
export function stepGame(g: Game, input: InputFrame): void {
  const dt = 1 / SIM.hz;
  g.frame++;
  NIGHT.hurried = g.overworld?.hurried ?? 0; // the night as this game has it (clock.ts)
  if (g.player.fogPass || g.player.gatePass) input = { ...emptyInput(), lookX: input.lookX, lookY: input.lookY }; // walked through a boss's fog: looking about is theirs, the rest is the fog's (round 35)
  input = claimHand(g, input); // the thing in the night sky: in the last of the silence his feet stand still of themselves (claim.ts, 2027-01-02)
  if (stepPortalRide(g, input)) dismissMount(g); // a gate's ride, kept for a moment: the stick let go sets them down (mountPortal.ts)
  mountSystem(g);
  playerControl(g, input);
  companionControl(g); // local co-op: the companion's hand (coop.ts)
  input = careHandStep(g, input); // ...or to hold out a hand to somebody in the investigator's care, which either of them may (careTrouble.ts, 2026-12-29)
  input = raiseStep(g, input); // the host kneeling to raise a companion struck down takes the interact button (coopLife.ts)
  fogPassSystem(g);
  gatePassSystem(g); // round 60: a realm's gate walked into
  candleSystem(g);
  weatherSystem(g, dt);
  easeSeaChop(g);
  const spent = g.reality.stolen <= 0 && fightActionSystem(g, input);
  checkpointSystem(g, spent ? { ...input, pressed: { ...input.pressed, interact: false } } : input);
  knockSystem(g, input); // the last of the way to a lit door, the raps, and the voice behind it (2026-12-28)
  npcSystem(g, dt);
  npcLife(g, dt);
  tallManSystem(g); // the tall man: where he stands now, and when he is gone (2026-12-28)
  actionSystem(g);
  companionActs(g);
  peaceSystem(g, input); // round 88: an arrival's peace ends on their own blow or the seconds after they rise, before the foes' turn
  brainSystem(g);
  careWalkSystem(g, dt); // somebody in the investigator's care goes with him (2026-12-29)
  wanderSystem(g);
  hookSystem(g);
  claimSystem(g); // the thing in the night sky: when its hour has come (2026-12-28)
  songSystem(g); // ...and what is sung in the nights after (2027-01-02)
  claimAfterSystem(g); // ...and what it has left in him: whom nobody moves for a while turns to it
  bargeSystem(g); // 2026-12-28: what a roll or a charge goes through gives way before it (breakBlows.ts)
  movementSystem(g, dt);
  fallSystem(g);
  fogBlockSystem(g);
  gateStepSystem(g);
  demoSystem(g); // the demo's realms kept (round 56)
  meleeSystem(g);
  limbSystem(g); // 2027-01-02: what the limbs on the investigator do of themselves, every few minutes (docs/OUTSIDENESS.md 7.3)
  companySystem(g); // ...and on the other road, and by the same clock, what comes to him of itself (docs/OUTSIDENESS.md 8.5)
  againstSong(g); // ...and the noise that is made through the second line of what is sung in the sky (8.5)
  roadsSystem(g); // ...and what both roads give and take that has a time or a place of its own: the low note, the dose in his coat, what is put by, who waits (docs/OUTSIDENESS.md 7.2, 8.2)
  companySigns(g); // ...and what is seen of somebody as he walks off from them, and the street of candles (8.3)
  shotSystem(g);
  specialSystem(g);
  strikeSystem(g);
  boltSystem(g);
  hazardSystem(g);
  skyStrikeSystem(g); // round 52: a thunderstorm's bolt on the ground, a ring of light before it
  waySystem(g); // round 62: the courts before the open arenas' gates: wards, vents, waves, blight, rites, omens
  dungeonTrapSystem(g); // 2026-11-27: the dungeons' traps: spikes, darts, blades, flames, crushers, boulders, gas, watchers, tides
  breakSystem(g); // 2026-12-28: what this step's blows, shots, bursts and fires do to what a man could break (docs/IMPACT.md)
  discoverySystem(g); // round 63: a house seen, a page read, a vigil kept, a gate given
  vitalsSystem(g, dt);
  sanitySystem(g, dt);
  reagentSystem(g);
  lanternSystem(g, dt); // 2026-12-28: what burns in the lantern, and what its light does to those in it
  gunSystem(g);
  fightSystem(g);
  realitySystem(g);
  keptLampSystem(g); // 2026-12-14: the lamp left at a light-bound horror's middle stands solid
  keptVialSystem(g); // 2026-12-28: a slain horror's Silver Vial rises
  lockSystem(g);
  cameraSystem(g, input.lookX, input.lookY, dt);
  insightSystem(g);
  foeLootSystem(g); // 2026-12-28: what the foes have left is taken by touch
  explorationSystem(g);
  markerSystem(g); // the marker reached is cleared (round 60)
  passageSystem(g); // a secret passage the investigator is near opens (round 61)
  shortcutSystem(g); // a shortcut's barred door stands in its doorway until it is opened from beyond (round 127)
  placeSystem(g);
  poiSystem(g);
  questSystem(g);
  journeySystem(g); // the part of the journey the main line has come into (2026-11-28)
  guidanceSystem(g); // the border headed for, where the realm past it asks more than they have (2026-12-27)
  tallySystem(g);
  roomWordsSystem(g);
  overheardSystem(g);
  influenceSystem(g); // what it has left in the mind: the voice, and what is a little wrong (2026-12-28)
  sealSystem(g);
  hallucinationSystem(g);
  coopSystem(g); // the companion struck down, raised, bled out, back; aboard; never left behind (coopLife.ts)
  careSystem(g, dt); // ...their halts, the calls, the pauses and the end of the way, before a fall is told (2026-12-29)
  deathSystem(g);
  populationSystem(g);
}

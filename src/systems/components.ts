/** Components, events and the Game state shared by the systems. Pure: no Three.js. */

import type { Held } from './heldBlows';
import type { Ecs, Entity } from '../core/ecs';
import type { EventBus } from '../core/events';
import type { V3, XZ } from '../core/geom';
import type { Rng } from '../core/rng';
import type { HiddenPieceDef, Place } from '../data/arena';
import type { CareId, LostHow } from '../data/careFolk/types';
import type { LootId } from '../data/foeLoot';
import type { MoveSet } from '../data/moves';
import type { LanternOilId } from '../data/lanternOils';
import type { SaltId } from '../data/salts';
import type { BrainDef } from '../data/archetypes';
import type { AssemblyRecipe, Squeeze, Tier } from '../data/schema';
import type { DifficultyId, LevelId, UpgradeId } from '../data/tuning';
import type { WeaponId } from '../data/weapons';
import type { Collider, CollisionWorld } from '../world/colliders';
import type { HelmHand } from './boat';
import type { CameraRig } from './camera';
import type { Bolt, Fight, Hazard, Mark, Prop, Reality, Wave } from './fightTypes';
import type { Band, GameEvents } from './gameEvents';
import type { Overworld } from './overworldTypes';
import type { JourneyHome } from './ngPlus';
import type { Coop } from './coopTypes';

export type { ArenaCircle, Bolt, Fight, Hazard, Mark, Prop, Reality, Wave } from './fightTypes';
export type { Overworld } from './overworldTypes';
export { BANDS, type Band, type GameEvents, type HitOutcome } from './gameEvents';
import { parted } from './endings';
import type { InputBuffer } from './inputBuffer';
import type { Edge } from './edgeOfLight';
import type { LightShyness } from './lightShy';
import type { LockState } from './lockOn';
import type { MountState } from './mounts';

export interface Transform {
  pos: V3; // feet
  prev: V3; // last step, for interpolated rendering
  yaw: number;
  prevYaw: number;
}

/** Kinematic capsule, also the hurtbox. */
export interface Body {
  radius: number;
  height: number;
  reach?: number; // the height blows are scaled by, where it differs from `height` (creatures.ts)
  aimHeight: number;
  fixed: boolean;
  assembly?: AssemblyRecipe; // a colossus's shape: its hurt zones follow it (hurt.ts)
  post?: number; // (2026-12-14) the yaw a body held at its post (its model's `posted`) is drawn and struck at, whichever way it faces (creatures.ts)
  hurt?: string; // its model's file: where that model's baked parts are, it is struck (hurtParts.ts), not along its capsule or its zones
  squeeze?: Squeeze; // a body with no bones in it: what it gives to the walls about it (squeeze.ts)
}

/** Desired locomotion, written by the player controller or a brain and read by movement. */
export interface Mover {
  vx: number; // m/s
  vz: number;
  face: number | null; // yaw to turn toward (also the tracking target during moves)
  turnRate: number; // rad/s
}

export interface Health {
  hp: number;
  max: number;
  immortal: boolean;
  calm: number; // frames since the last damage
  ward?: number; // damage taken is scaled by this: a boss's hooks and signature set it each step
  floor?: number; // minimum health while a survival encounter runs (none does now: Azathoth's was one until 2026-10-29; the signatures that set it lift it as they die)
}

export interface Poise {
  value: number;
  max: number;
  calm: number; // frames since the last poise damage
  grace?: number; // frames left in which it cannot break again...
  broken?: boolean; // a horror's stance is broken, and the critical blow into it not yet struck (bossStance.ts)
  respite?: number; // ...and the grace each break gives (the investigator's, round 12: blow on blow held them staggered to death)
}

export interface Stamina {
  value: number;
  max: number;
  delay: number; // frames before regen resumes
  regen?: number; // regained per second (the investigator's, from Endurance: levels.ts); STAMINA.regen without
}

export interface Actor {
  moves: MoveSet;
  move: string | null; // null = free
  frame: number;
  hitstop: number; // frames left frozen
  frozen: boolean; // frozen this step
  hits: Set<Entity>; // already struck by the current move
  dir: { x: number; z: number }; // travel direction of an 'input' motion (the roll)
  last: string | null; // the move that finished most recently, for combo chains
  idle: number; // frames since it finished
  guard: boolean; // blocking this step
  held?: Held; // the stretch of this move's wind-up that is drawn out (heldBlows.ts)
}

export interface Combatant {
  name: string;
  faction: 'player' | 'enemy';
  bounty: number;
  showcase?: boolean; // a developer-console creature: no progression or rewards
}

/** Archetype state machine (systems/brain.ts). `hidden`: lying in ambush or burrowed, unseen and untouchable. */
export type BrainState = 'idle' | 'hidden' | 'alert' | 'engage' | 'search' | 'return' | 'follow';

export interface Brain {
  def: BrainDef;
  state: BrainState;
  target: Entity | null;
  lost: number; // frames since the target was last perceived
  strafe: 1 | -1; // circling direction
  cooldown: number; // frames before the next attack
  loosens?: number; // the frame from which an ordinary creature may strike from afar again (tactics.ts)
  speed: number;
  hover?: number; // (2026-12-04) metres it is drawn above the ground, where not its archetype's: 0 for one that flies only elsewhere (EntityDef `fliesIn`)
  evadeIn?: number; // frames before it may try to slip another blow
  // How it hunts (playtest round 8: perception.ts, tactics.ts).
  aware?: number; // 0..1: how sure it is that a foe is about (alert below 1, hunting at 1)
  last?: XZ | null; // where it last saw or heard its quarry
  searching?: number; // frames it has left to look about there
  token?: boolean; // one of the few closing in on the investigator at once (the rest wait their turn)
  held?: boolean; // it had one last step (it keeps it a little more readily: tactics.ts)
  lookIn?: number; // frames before an idle creature next looks about or moves on
  roamTo?: XZ | null; // on its rounds: where it is ambling to (roam.ts)
  roamFor?: number; // frames it has left to get there
  stuck?: number; // frames it has pushed without getting anywhere
  detour?: number; // frames it steps aside round what blocks it (the sign: which way)
  fallBack?: number; // frames it gives ground after its blow
  lurk?: number; // round 127: metres at which one lying in wait springs (ambush.ts); gone once it has
  recent?: string[]; // round 107 (attackChoice.ts): its last few blows, the newest first...
  usedAt?: Record<string, number>; // ...the frame each was struck...
  learnt?: Record<string, number>; // ...and how each has fared on the investigator in this fight, -1..1; all three forgotten when its fight resets
  joined?: boolean; // an ally that has fallen in beside the investigator (its notice said once: round 19)
  rearing?: number; // frames it has left to stand risen at the sight of its quarry (its `rears`: brain.ts)
  edge?: Edge; // what one in a fight knows of the edge of his light (2027-01-02: edgeOfLight.ts)
  shy?: LightShyness; // what one that shuns the light remembers of the lantern's (2026-12-28: lightShy.ts)
}

export interface Drop {
  amount: number;
}

/** How a roster creature weighs on the mind (spec §3A). */
export interface Dread {
  id: string; // roster id: first sight counts once per id
  tier: Tier;
  aura: number; // sanity per second at close range
  blow: number; // sanity per landed hit
  insight: number; // insight on first sight
  glow: boolean; // carries anomaly colour (the FX controller's anomaly proximity)
  land: number; // the region's press on this body (1 off the land, and for a boss): health was multiplied by it, and blows are too
}

/** HiddenLayer (spec §3A): there only while insight ≥ minInsight and the sanity band lies at or below maxSanity. */
export interface Layer {
  minSeals?: number; // the waking world's seals broken (seals.ts)
  minFound?: string; // a horror found (`found:<id>` told, discovery.ts): shut until then (unset since round 69: no house gate waits on a discovery, and none is played)
  met?: string; // one spoken with (`overworld.met`, npcs.ts; round 123): a door they keep stands sealed until then
  minInsight?: number;
  maxSanity?: number; // a band floor (70, 40, 15): shown once the whole band is at or below it
  shown: boolean;
  open: number; // a passage's opening (0 shut .. 1 open: systems/passages.ts, round 61): a door or bridge that is shown opens as the investigator comes near
}

/** Hidden-layer geometry: its data, the colliders it puts into the world while shown, and those of its seal while hidden. */
export interface Piece {
  def: HiddenPieceDef;
  colliders: readonly Collider[];
  seal: readonly Collider[];
}

/** VariantSwap (spec §3A): the roster entry to rebuild from, and whether it shows its eldritch variant. */
export interface Swap {
  id: string;
  eldritch: boolean;
}

/** A hallucination (spec §3A), or a boss's decoy (§3E): only the investigator sees it, and it fades after `life` frames. */
export interface Phantom {
  life: number;
  decoy?: boolean; // a boss's decoy: it stays whatever the sanity band
}

/** A tome lying in the world: reading it (by touch) grants insight. */
export interface Tome {
  name: string;
  insight: number;
  vial?: boolean; // a Silver Vial: one more dose of West's Reagent
  rose?: number; // the frame it began to rise, where the horror that kept it has just fallen (keptVials.ts); it is taken only once it has risen
  from?: V3; // ...and where that horror went down
  note?: boolean; // a letter, clipping or report (documents.ts), not a tome
  echoes?: number; // an Echo cache (world/caches.ts), not a tome
  stones?: number; // ...holding star-stones besides (a secret room's reliquary: data/dungeons.ts `hoard`; 2026-11-29)
  shard?: boolean; // ...holding a shard of the Shining Trapezohedron besides (a secret's chest: data/pois.ts `shard`; 2026-11-29)
  weapon?: string; // a weapon lying where it was left (arms.ts), not a tome
  rounds?: number; // a box of cartridges (world/placements.ts, world/caches.ts): rounds for the revolver, not a tome (gun.ts)...
  silver?: boolean; // ...and they are of silver (2026-12-27)
  warned?: number; // the frame it last said they carry all the rounds they can (and the flasks of oil, round 106)
  oil?: number; // flasks of lamp oil lying here (round 106: data/pois.ts; taken whole, or left where they lie)
  keep?: string; // a keepsake lying here (data/keepsakes.ts), not a tome
  errand?: string; // a thing somebody asks to have fetched (data/errands.ts), not a tome (2026-12-27)
}

/** Something an ordinary foe has left (systems/foeLoot.ts, docs/LOOT.md): it lies where its transform is, thrown there from `from`. */
export interface Loot {
  id: LootId;
  n: number; // how many of it
  worth: number; // Echoes (gold and rubies; 0 for the rest)
  from: V3; // where it left the body
  born: number; // the frame it leaves it...
  land: number; // ...and the frame it first touches the ground
  warned?: number; // the frame it last said there is no room for it
  fetched?: true; // what is in the investigator's sleeve has hold of it: it is taken from where it lies (limbs.ts)
  place?: string; // it was never a foe's: it has lain at a place since before (data/pois.ts `vessel`), under this name among the things taken, and waits there until it is
}

/** An Elder Sign (spec §3D): a checkpoint to rest at, found by coming near. */
export interface Sign {
  id: string;
  name: string;
}

/** A gate between the waking world and a realm beyond: passing it lands at its twin. */
export interface Gate {
  id: string;
  name: string;
  to: string;
}

export function createStores() {
  return {
    transform: new Map<Entity, Transform>(),
    body: new Map<Entity, Body>(),
    mover: new Map<Entity, Mover>(),
    health: new Map<Entity, Health>(),
    poise: new Map<Entity, Poise>(),
    stamina: new Map<Entity, Stamina>(),
    actor: new Map<Entity, Actor>(),
    combatant: new Map<Entity, Combatant>(),
    brain: new Map<Entity, Brain>(),
    home: new Map<Entity, Place>(), // where a non-boss enemy resets to
    drop: new Map<Entity, Drop>(), // dropped Echoes
    model: new Map<Entity, string>(), // which figure renders it
    dead: new Map<Entity, true>(), // gone until the next reset
    dread: new Map<Entity, Dread>(),
    layer: new Map<Entity, Layer>(),
    piece: new Map<Entity, Piece>(),
    swap: new Map<Entity, Swap>(),
    phantom: new Map<Entity, Phantom>(),
    tome: new Map<Entity, Tome>(),
    loot: new Map<Entity, Loot>(), // what the ordinary foes have left (foeLoot.ts)
    sign: new Map<Entity, Sign>(),
    gate: new Map<Entity, Gate>(),
    origin: new Map<Entity, string>(), // the world spawn point a creature came from (population.ts)
    fight: new Map<Entity, Fight>(), // bosses (bossFight.ts)
    minion: new Map<Entity, Entity>(), // a summon or decoy → its summoner
    journey: new Map<Entity, JourneyHome>(), // captured home/encounter; independent of current position and player levels
    prop: new Map<Entity, Prop>(),
    bolt: new Map<Entity, Bolt>(),
    hazard: new Map<Entity, Hazard>(),
    mark: new Map<Entity, Mark>(), // an eruption's marked ground (strikes.ts)
    wave: new Map<Entity, Wave>(), // a quake's ring
    npc: new Map<Entity, string>(), // someone met in the dream (npcs.ts): their id
    unseen: new Map<Entity, { revealed: number }>(), // invisible unless revealed (frames left): the Dunwich Horror
    shove: new Map<Entity, { x: number; z: number; frames: number }>(), // metres per frame, for this many frames
    bared: new Map<Entity, number>(), // laid bare by the lantern's light until this frame (the oil of Ibn Ghazi: lantern.ts)
  };
}

export type Stores = ReturnType<typeof createStores>;

/** Lying in ambush or burrowed: unseen, and nothing can target it. */
export const isConcealed = (g: Pick<Game, 'ecs'>, id: Entity): boolean => g.ecs.c.brain.get(id)?.state === 'hidden';

/**
 * A boss of the open world not yet roused (round 60: asked, "prevent players from detecting bosses, particularly large entities such as
 * Cthulhu and Father Dagon, from a distance while traversing the map, as this compromises immersion"): it stood in its arena behind
 * its fog, which was a few metres high and the horror forty, so it was seen over the wall from as far as the mist let the eye reach.
 * (Round 78: no ring of fog stands now, the mist is in the gate; the horror is still blind and deaf to whoever is beyond its ring, `wakeBetween`.)
 * It wakes as the investigator steps into its ring (`BossEngaged`), and until then it is not drawn, locked on to or beheld: its arrival
 * (ui/cinemaDirector.ts, render/bossArrival.ts) is the first sight of it. Not in the arena or the bestiary, which show every creature.
 */
export const isUnroused = (g: Pick<Game, 'ecs' | 'overworld'>, id: Entity): boolean => {
  const f = g.overworld ? g.ecs.c.fight.get(id) : undefined;
  if (!f || f.engaged || f.script.unseen || parted(g, f.id)) return false; // (the Guide, once he has yielded, is seen for good)
  return (g.ecs.c.health.get(id)?.hp ?? 1) > 0; // a horror that has fallen is roused: its death ends its fight, and it is seen to fall
};

/** Invisible and not revealed (spec §3E, the Dunwich Horror), or a boss not yet roused: not drawn, locked on to or beheld, though it is there. */
export const isUnseen = (g: Pick<Game, 'ecs' | 'overworld'>, id: Entity): boolean => (g.ecs.c.unseen.get(id)?.revealed ?? 1) <= 0 || isUnroused(g, id);

/** Not in the world at all: dead, or on a hidden layer that is not shown. It neither acts nor collides, and nothing can touch it. */
/** Metres a creature is drawn above its ground: its own (`Brain.hover`), else its archetype's. */
export const hoverOf = (br: Brain | undefined): number => br?.hover ?? br?.def.params.hover ?? 0;

export const isAbsent = (g: Pick<Game, 'ecs'>, id: Entity): boolean => g.ecs.c.dead.has(id) || g.ecs.c.layer.get(id)?.shown === false;

const HORRORS: ReadonlySet<Tier> = new Set<Tier>(['named', 'great_old_one', 'outer_god']);

/** Whether `id` is a horror: one with a fight of its own, or one of that rank that has none (the Voice in the Tomb, the thing in Curwen's pits). */
export function isHorror(g: Pick<Game, 'ecs'>, id: Entity): boolean {
  if (g.ecs.c.fight.has(id)) return true;
  const tier = g.ecs.c.dread.get(id)?.tier;
  return tier !== undefined && HORRORS.has(tier) && !g.ecs.c.minion.has(id);
}

/**
 * The investigator's peace on arriving (round 88, systems/peace.ts): after a rising, a journey to an Elder Sign, a rest at one, a gate or the
 * descent, or a game continued, nothing notices or reaches them until they have risen (moved or acted) and a few seconds more have passed.
 */
export interface Peace {
  since: number; // the step it began on: the input of that step began it, and does not end it
  risen: boolean; // they have moved or acted since: `left` counts down
  left: number; // steps of it left once risen (it waits while a talk, a trade or a sign's menu is open)
}

/** Whether the investigator is sheltered now: a dialogue, a trade or a sign's menu is open (`Game.sheltered`), or they are at peace on arriving (round 88). Nothing reaches them, foes let go of them, and no mind or body is worn away. */
export const isSheltered = (g: Pick<Game, 'sheltered' | 'player'>): boolean => g.sheltered || g.player.peace !== null;

/** The lantern at their hip, and the oils carried for it (2026-12-28; systems/lanternOil.ts, docs/LANTERN.md). */
export interface LanternState {
  oil: LanternOilId | null; // what burns in it (null: plain lamp oil, which does not run out)
  left: number; // steps of it left
  hooded: boolean; // the hood is drawn down over the flame: it gives no light, and burns nothing
  covered?: boolean; // ...or something else is over it for a second, and not by his doing (limbs.ts; not in a save)
  flasks: Record<LanternOilId, number>; // carried
  next: LanternOilId | null; // the one that is to be poured (null: none, and the hand works the hood)
  pouring: LanternOilId | null; // the one his hand is at: settled as the move begins, for the choice may go on to another meanwhile
}

/** Player-only state that is not a component. */
export interface Pilot {
  id: Entity;
  mount: MountState;
  buffer: InputBuffer;
  dodgeHeld: number; // frames the dodge button has been down, -1 while up
  sprinting: boolean;
  winded?: boolean; // a run emptied the bar: none again until it recovers (stamina.ts mayRun)
  runLatched: boolean; // the run a hold set off goes on without holding (Settings › Play: "Run: hold / latch"; 2026-12-08)
  blockHeld: boolean;
  blockRaised: boolean; // block pressed since the last move began, and still held: it calls off an attack
  echoes: number; // carried currency
  levels: Record<LevelId, number>; // bought with Echoes at an Elder Sign (levels.ts)
  arms: WeaponId[]; // the weapons they own (arms.ts)...
  weapon: WeaponId; // ...and the one in hand
  stones: number; // star-stones carried, left by bosses slain (arms.ts; round 12)...
  shards: number; // shards of the Shining Trapezohedron carried, found in the chests of the land's secrets: each sets a weapon's level past its fifth (arms.ts; 2026-11-29)
  reinforced: Record<WeaponId, number>; // ...and how many levels each weapon has had set into it
  checkpoint: Place; // the last Elder Sign
  laudanum: number; // doses left
  reagent: number; // West's Reagent: doses left...
  reagentMax: number; // ...and the most it holds (Silver Vials add to it)
  oil: number; // flasks of lamp oil to throw (round 12; bought from Dr. Morgan)
  salts: Record<SaltId, number>; // papers of the salts that colour it (2026-12-23: salts.ts)...
  salt: SaltId | null; // ...the one that is to go in the next flask (null: plain oil)...
  flask: SaltId | null; // ...and the one in the flask last taken up to throw
  lantern: LanternState; // what burns at their hip, and what may (a companion's holds nothing: the light is the investigator's)
  ammo: number; // rounds in the revolver's cylinder (round 22)...
  rounds: number; // ...and the spare rounds carried (gun.ts), of lead...
  silver: number; // ...and of silver (2026-12-27)...
  silvered: boolean; // ...and whether it is silver that is in the cylinder
  gun: number; // levels of star-stones set into the revolver (gun.ts)
  difficulty: DifficultyId; // chosen when the dream began, never after (round 38; data/playTuning.ts)
  cycle: number; // the journey through the dream, 0 the first (NG+, cycles.ts; round 12)
  steady: number; // frames left in which a swallow of Laudanum holds the mind: no sanity lost to auras, roars, gazes or the void
  helm?: HelmHand; // at the Alert's wheel: what their hand asks of her (signatures/alert.ts)
  mended: number; // frames left in which a shot of Reagent holds the body: lingering hurts (pools, the void) do no harm
  escape: number; // (2026-12-04) the frame until which no foe's blow lands: staggered by one, and a breath to roll after (systems/escape.ts)
  listening: Entity | null; // the person talked with: they face them and the camera frames them until they move (round 12; round 68: or until the hand takes the camera, `glance`; looking about no longer ends the talk)
  glance: boolean; // the hand has turned the camera since this talk began: it lets go of the speaker and stays where it is put (round 68)
  kneeling: { x: number; z: number } | null; // the Elder Sign rested at: they kneel to it until they move or act (round 15)
  falling: Falling | null; // over an edge and dropping, until the death at the foot of it (systems/falls.ts; round 54)
  ask: boolean; // a screen asks where to rise when a lit candle reaches a fall (ui/riseMenu.ts); without one the candle is where they rise (round 45)
  rising: (Place & { wall: string; care?: CareId }) | null; // the candle that reaches the fall, while the choice waits
  fogPass: { wall: string; from: { x: number; z: number }; to: { x: number; z: number }; frame: number; frames: number } | null; // a boss's fog being walked through (round 35: fogGates.ts)
  gatePass: { gate: string; from: { x: number; z: number }; to: { x: number; z: number }; frame: number; frames: number; came?: number; back?: { from: { x: number; z: number }; to: { x: number; z: number }; frame: number; frames: number } } | null; // a realm's gate being walked into (round 60: gateWalk.ts), and how fast they came to it (m/s); `back`: a fight took hold on the way, and they are drawn back out of it
  knock: Knock | null; // on the way up to a lit door, or rapping at it (2026-12-28: knock.ts)
  peace: Peace | null; // just arrived, and at peace: sheltered, so no foe notices them and nothing reaches them (round 88: peace.ts)
}

/** A knock at a lit door (2026-12-28, knock.ts). */
export interface Knock {
  npc: string; // who is behind it
  frame: number; // frames since they set out for it
  free: boolean; // the stick, pushed as the knock was asked for, has been let go since: pushed again, it is a change of mind
  rapped: boolean; // the raps have begun
}

/** A fall in the air (round 54): the body is let go of by the ground, and gravity takes it. */
export interface Falling {
  frame: number; // frames since the body went over
  vy: number; // m/s, down is negative
  vx: number; // the run-up that is still carried over the void...
  vz: number;
  spin: number; // the tumble's direction, 1 head first, -1 on the back
  lip: V3; // the last safe feet: the Lost Echoes lie on the ground there
  water: WaterFall | null; // the fall is into the sea (round 55: the water's, not the air's, once it has met it)
}

/** A body in the sea (round 55, systems/waterFall.ts). */
export interface WaterFall {
  surface: number; // the water's height at the body, this frame
  entered: number; // the frame the body met the water, -1 before
  grab: number; // the frame the tentacle took hold of it, -1 before
  root: V3; // where the tentacle comes up (and, once it has hold, stays ahead of the body: it is drawing it out)
  heading: { x: number; z: number }; // the way it draws the body, a unit vector (set when it takes hold)
  held: number; // frames the tentacle has had hold of it
  depth: number; // metres its feet are under the surface (0 above it)
}

/** The investigator's mind (spec §3A). */
export interface Mind {
  sanity: number; // 0..100
  band: Band; // moves with hysteresis (systems/sanity.ts)
  insight: number; // integer, 0 or more
  seen: Set<string>; // roster ids already beheld: first sight counts once
  upgrades: Record<UpgradeId, number>; // levels bought with insight
  phantomIn: number; // frames until the next hallucination may appear
  fought: number; // the frame of the last real blow struck or taken (sanity.ts: the mind mends only apart from a fight)
  mending: number; // sanity being regained a second now (0: not mending), for the HUD
  struck: Toll; // the last landed blow's toll on the mind (sanity.ts)...
  beheld: Toll; // ...and the last first sight's (insight.ts)
  cries: Map<string, Toll>; // what each cry, gaze and dreaming cloud of a foe's has taken of it lately, and when it last did (2026-12-29: the word after a death, deathNotes.ts)
}

/** A toll on the mind taken once within a spell (round 12): when the spell began, and the most it has taken. */
export interface Toll {
  at: number; // the frame
  amount: number;
}

/**
 * Somebody in the investigator's care (2026-12-29; data/careFolk/, docs/IN_YOUR_CARE.md; systems/care.ts). Never saved: which halt was reached
 * is told (data/outsideKeys.ts `careKey`), and a load has them sit there, well.
 */
export interface CareState {
  id: CareId;
  e: Entity; // their body
  halt: number; // the last halt reached, by its number
  doing: 'follows' | 'waits' | 'sits' | 'leads' | 'carried'; // beside him; told to wait; at a halt (on their way to it, and there); before him; on his back
  asleep: boolean; // nothing about them moves until a word or a hand wakes it (`careAwake` also asks whether he can be of any use now)
  over?: 'kept' | 'lost' | 'gave'; // it has ended, and they are only not gone home yet
  trouble: number; // 0 well, up to their steps
  minute: number | null; // seconds of it left
  spent: number; // minutes had on this stretch
  hand: number; // seconds a hand was held out to them
  falls: number; // times he has fallen on this stretch
  how: LostHow; // what he does in their minute
  wanter?: Entity; // the one foe that wants them...
  turned: number; // ...and for how many seconds more it is turned on him instead
  said: Set<string>; // what has been said on this stretch, and is not said twice
  drawn?: { x: number; z: number; yaw: number; pace: number }; // where their trouble takes them, against his will and theirs, and how fast (m/s): they walk there instead of after him until it is mended
  dark?: boolean; // the light they were by has gone out (the harbour lamp: systems/careNight.ts, render/careViews.ts)
  sea?: boolean; // he has given them up, and looks away while they are fetched
  points?: { x: number; z: number }; // who else is to be gone to first: the tracker points there
  holds?: true; // it is over, and something of it is still to be seen: nobody is taken home before that
  passing?: true; // the investigator goes through them: they stood in his way and could not get out of it
  beats?: Map<Entity, CareBeat>; // what each body in the scene is at, theirs and whoever has a part in it (systems/careBeat.ts)
  held?: { by: Entity; kind: 'hand' | 'arm'; at: number }; // a hand is held out to them: whose, laid on them or taking them by the arm, and the frame it began at
}

/** What a body in a care's scene is at: a word, the frame it began at, and who has hold of them, or whom they have hold of. */
export interface CareBeat {
  is: string;
  at: number;
  with?: Entity | { x: number; z: number }; // (or a place: the well he turns back to)
  and?: Entity; // ...and a second who has
}

export interface Game {
  ecs: Ecs<Stores>;
  events: EventBus<GameEvents>;
  world: CollisionWorld;
  player: Pilot;
  mind: Mind;
  camera: CameraRig;
  lock: LockState;
  rng: Rng;
  luck?: Rng; // what decides critical strikes (keen.ts), apart from every other chance; without it there are none (the tests' arena)
  frame: number;
  cutscene: boolean; // transient: the camera holds control, so the investigator cannot be targeted or hurt
  sheltered: boolean; // transient: a dialogue, a trade or a sign's rest is open (main.ts sets it each step; the openers set it at once): the world goes on, but nothing reaches the investigator and foes let go of them (targets.ts, brain.ts). Read it through `isSheltered`, which adds the peace of an arrival
  reality: Reality;
  overworld?: Overworld;
  /** How well lit the ground at a point is by the world's lamps, fires and torches, 0..1 (handed in by the renderer, which knows where they are; the dark when absent: sanity.ts mends faster in it). */
  lit?: (at: V3) => number;
  /** The clock the sea's waves are drawn by, in seconds (handed in by the renderer: it runs on through a cutscene that stands the world still, which `frame` does not; the frames' own when absent: waterFall.ts meets the water where it is drawn). */
  seaTime?: () => number;
  /** The free demo (round 56): the world kept to the university and Arkham, and its end said when Keziah Mason falls (systems/demo.ts). */
  demo?: boolean;
  /** Local co-op (2026-11-30, systems/coop.ts): a companion at the same screen, while one has been called. */
  coop?: Coop;
  /** Somebody in the investigator's care (2026-12-29, systems/care.ts), from their yes until it is over. */
  care?: CareState;
}

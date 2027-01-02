/** Boss-fight state (spec §3E): fights, arena props, bolts, pools and the reality the hooks bend. Pure: no Three.js. */

import type { Boat } from './boat';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import type { Carrying, CloudLook, LaneLook, MarkLook, PoolDef } from '../data/moves';
import type { SaltId } from '../data/salts';
import type { ArenaChange, BossScript, PhaseOpening, RealityHook } from '../data/schema';
import type { Collider } from '../world/colliders';

/** Where a boss holds its fight: a circle, and the floor its walls close about it. */
export interface ArenaCircle {
  x: number;
  z: number;
  y?: number; // the height of its (lowest) floor, given where floors lie over or under it...
  tall?: number; // ...and how far above that it reaches: one on another floor is not in the fight
  radius: number; // the fight's ring: a sleeping horror wakes as it is crossed, and its marks, floors and platforms are laid within it
  /** Metres from a point to the inner line of the walls about the fight (negative within): the whole floor a held fight is fought on. Absent: the ring is the floor. */
  gap?: (p: { x: number; z: number }) => number;
}

export interface ArenaTile {
  x: number;
  z: number;
  y?: number; // its court's floor (ArenaCircle)
  strain: number; // 0..1: increasingly visible damage
  seed: number;
  warning: number; // frames of tremor before collapse
  collapsed: boolean;
  mend: number; // frames a hole has been open; it knits shut at FLOOR.mendFrames
  protected: boolean;
}

export interface ArenaFloor {
  tiles: ArenaTile[];
  size: number;
  lastTremor: number;
  grace: number; // frames left in which the floor will not take the investigator again after a slip
  told?: boolean; // the first slip has been explained
}

/** A boss fight (spec §3E): the script its boss follows, the phase it has reached and the arena it holds. */
export interface Fight {
  id: string; // roster id; a signature mechanic is keyed by it
  script: BossScript;
  phase: number; // index into script.phases
  phasedAt?: number; // (2026-12-13) `frames` when it entered that phase
  stood?: { x: number; z: number; yaw: number; frames: number; opening: PhaseOpening }; // (2026-12-22) where its body stood, how it faced and when (`frames`), as a phase gave it another, and the move that one opened with: what the first leaves is left there (`model.husk`, data/schema.ts)
  engaged: boolean;
  veiled?: boolean; // the fog has closed about the ring behind the investigator (round 12): no leaving until one of them falls
  arena: ArenaCircle;
  frames: number; // since it was engaged
  minions: Entity[]; // its summons and decoys
  coming?: { at: number; who: readonly string[] }; // (2026-12-23) summons its phase holds back, and when they come (`frames`; data/schema.ts `calls`)
  props: Entity[]; // what its arena changes put up
  changes: Set<ArenaChange>; // applied since it was engaged
  decoyIn: number; // frames to its next decoy
  sig: Record<string, number>; // its signature mechanic's counters
  pressed?: number; // blades' blows taken since its last blow of its own (bossAnswers.ts)
  dose?: { by: Entity; began: number; answered: boolean }; // the last dose it saw drunk, and whether it answers it (bossAnswers.ts)
  drunk?: Record<Entity, number>; // the doses taken in this fight, by whom (measure.ts)
  form: string; // the model its brain was built for: a variant swap rebuilds it
  stoopUntil: number; // a colossus is stooped, its head within reach, until this frame (hurt.ts; round 24)
  interruptedAt?: number; // the frame a shot last broke its wind-up (round 60: BOSS.rearm)
  arenaFloor?: ArenaFloor; // Azathoth's transient, encounter-owned floor
}

/** What a boss's arena change puts up (spec §3E): its colliders stand in the world while it does. */
export interface Prop {
  kind: 'lamp' | 'monolith' | 'ship' | 'root' | 'sphere';
  owner: Entity; // the boss whose arena it stands in
  lit: boolean; // a lamp's flame
  colliders: Collider[];
  boat?: Boat; // the ship's own: how she lies and handles (boat.ts)
}

/** A bolt in flight (spec §3E). */
export interface Bolt extends Carrying {
  enemyScale?: number;
  owner: Entity;
  faction: 'player' | 'enemy';
  vel: V3; // m/s
  radius: number;
  damage: number;
  poise: number;
  life: number; // frames left
  lob: boolean; // falls under gravity
  conjured: boolean; // loosed by a hallucination or decoy: it touches only the investigator's mind
  passed: Entity[]; // bodies it flew through (a roll's i-frames)
  pool?: PoolDef; // spreads where it lands
  bounces?: number; // round 107: walls, pillars and its court's rim it may yet glance off
  salt?: SaltId; // a flask's: what was stirred into its oil (2026-12-23)
  move?: string; // the blow it came of (2026-12-29: whoever loosed it may be at another by the time it lands: deathNotes.ts)
}

/** A lingering pool on the ground (spec §3E): it hurts each hostile inside it, one tick at a time. */
export interface Hazard extends Carrying {
  enemyScale?: number;
  owner: Entity;
  faction: 'player' | 'enemy';
  radius: number;
  damage: number;
  tick: number;
  life: number; // frames left
  next: number; // frames to the next tick
  fire?: boolean; // burning oil (round 12)
  salt?: SaltId; // ...and the salt in it, which colours it (2026-12-23)
  cloud?: 'toxic' | 'dream'; // round 70: a bank of air that drifts after its target, drawn as a cloud and not as a pool
  look?: CloudLook; // 2026-12-06: a cloud drawn as this and not by its kind (the Voice in the Tomb's grey gases)
  drift?: number; // metres a frame it creeps toward its owner's target
  heading?: number; // 2026-10-29: a blind horror's bank creeps this way instead (radians, yaw 0 = +z), after no one
  mind?: number; // sanity a second it takes of the investigator within it (before the horror's weight)
  total?: number; // its life when it rose (the picture swells in and thins out over it)
  move?: string; // the blow it came of
}

/** A marked spot on the ground (the eruption): it bursts once its delay runs out. */
export interface Mark extends Carrying {
  owner: Entity;
  faction: 'player' | 'enemy';
  radius: number;
  delay: number; // frames left before it bursts...
  total: number; // ...out of this many (the telegraph fills over them)
  damage: number;
  poise: number;
  look?: MarkLook; // round 70: what rises or falls here (the picture, the sound)
  leaves?: PoolDef; // and what it leaves where it fell
  seek?: { speed: number; lock: number; target: Entity }; // it creeps after its target until `lock` frames remain, and holds
  move?: string; // the blow it came of
}

/** A ring racing out along the ground from where it was loosed (the quake). */
export interface Wave extends Carrying {
  enemyScale?: number;
  owner: Entity;
  faction: 'player' | 'enemy';
  r: number; // metres out its leading edge has come
  speed: number; // metres a frame
  width: number;
  reach: number;
  damage: number;
  poise: number;
  struck: Entity[]; // each body it passes it strikes once
  lane?: { dx: number; dz: number; half: number; push: number; look?: LaneLook }; // round 70 (the tidal surge): a straight wall along this line instead of a ring
  move?: string; // the blow it came of
}

/** The world as the bosses' reality hooks bend it (spec §3E); the renderer and HUD read it. */
export interface Reality {
  hooks: Set<RealityHook>; // live this step: the engaged bosses' phase hooks together
  darkness: number; // 0..1
  dark: number; // frames left of a darkness attack's gloom
  flood: number; // 0..1
  floodAt: (ArenaCircle & { y: number }) | null; // the arena the water fills
  warp: number; // 0..1: the camera's drift and the lens's sway
  gaze: number; // 0..1: gaze buildup on the investigator
  petrify: number; // 0..1: petrification (petrify_buildup); full, the investigator is stone
  stolen: number; // frames the investigator's body is not their own (control_swap)
  swapIn: number; // frames to the next body theft
  skipIn: number; // frames to the next time skip
  saturation: number; // 1..0: the world's colour, drained by the Colour Out of Space
}

/** A boss's fight, not yet begun, over the arena around `at`. */
export const newFight = (id: string, script: BossScript, arena: ArenaCircle): Fight => ({
  id,
  script,
  phase: 0,
  engaged: false,
  arena,
  frames: 0,
  minions: [],
  props: [],
  changes: new Set(),
  decoyIn: 0,
  sig: {},
  form: '',
  stoopUntil: 0,
});

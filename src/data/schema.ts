/**
 * Entity registry schema (spec §3C). Creatures are data: an EntityDef names its look (a sprite
 * recipe, or a primitive assembly for colossi), its behaviour archetype and attacks, its numbers,
 * and optional sanity/boss overrides. Pure types, no Three.js.
 */

import { OWN_IDS, type OwnAttackId } from './bossMoves';
import type { AfflictionId } from './afflictions';
import type { VoiceId } from './voices';

export const TIERS = ['lesser', 'greater', 'named', 'great_old_one', 'outer_god', 'ally'] as const;
export type Tier = (typeof TIERS)[number];

export const ARCHETYPE_IDS = [
  'pack_hunter',
  'ambusher',
  'brute',
  'skirmisher',
  'caster',
  'flyer_swoop',
  'hover_ranged',
  'burrower',
  'swarm',
  'invisible_stalker',
  'mind_thief',
  'stationary_horror',
  'boss',
  'ally',
] as const;
export type ArchetypeId = (typeof ARCHETYPE_IDS)[number];

/** The shared attack library (spec §3E). */
export const LIBRARY_IDS = [
  'sweep',
  'slam',
  'lunge',
  'charge',
  'grab',
  'seize',
  'bite',
  'tentacle_burst',
  'projectile',
  'projectile_fan',
  'beam',
  'spit',
  'wind_push',
  'aoe_ring',
  'pool',
  'dive',
  'teleport',
  'summon',
  'roar',
  'gaze',
  'darkness',
  'eruption',
  'quake',
  'sweep_beam',
  'barrage',
  'vortex',
  'vortex_burst',
  'combo',
  'combo_2',
  'combo_3',
  'delayed_slam',
  'crushing_blow',
  'great_mark',
  // round 70: the horrors' own matter, asked ("tidal surges, tentacular strikes, falling stars, conflagrations, toxic or hallucinogenic clouds")
  'tidal_surge',
  'tentacle_rise',
  'starfall',
  'conflagration',
  'toxic_cloud',
  'dream_cloud',
  'thunderfall',
  // 2026-10-29: Azathoth's own. It is blind, so none is aimed: each is a rhythm laid over the court, read by where it falls and when
  'dirge',
  'blind_rays',
  'chaos_rays',
  'rift_tentacles',
  'rift_cascade',
  'dirge_2',
  'dirge_3',
  'drumbeat',
  'dance',
  'seethe',
  'maelstrom',
  'maelstrom_burst',
  'crescendo',
  'miasma',
  // round 107: the court itself: bolts off its walls and pillars, shells over its cover, rows, quarters, its rim, its pillars' feet
  'rebound',
  'mortar',
  'procession',
  'quartering',
  'closing_walls',
  'cave_in',
] as const;
export type LibraryId = (typeof LIBRARY_IDS)[number];
/** A blow of the library, or a creature's own (2026-11-24: data/bossMoves.ts, every horror's moveset its own; 2026-12-02: data/foeMoves.ts, the standard enemies'). */
export type AttackId = LibraryId | OwnAttackId;
/** Every attack there is: the library's, then the creatures' own. */
export const ATTACK_IDS: readonly AttackId[] = [...LIBRARY_IDS, ...OWN_IDS];

/** Boss reality hooks (spec §3E). */
export const REALITY_HOOKS = [
  'arena_reconnect',
  'darkness',
  'flood',
  'camera_warp',
  'hidden_platforms',
  'decoys',
  'time_skip',
  'control_swap',
  'petrify_buildup',
  'light_dependency',
] as const;
export type RealityHook = (typeof REALITY_HOOKS)[number];

/** What a boss phase does to its arena as it begins (systems/arenaChanges.ts). */
export const ARENA_CHANGES = ['lamps', 'monoliths', 'ship', 'roots', 'spheres'] as const;
export type ArenaChange = (typeof ARENA_CHANGES)[number];

export const DAMAGE_TYPES = ['slash', 'blunt', 'thrust', 'shot', 'fire', 'light', 'silver', 'arcane'] as const;
export type DamageType = (typeof DAMAGE_TYPES)[number];

/** Body plans the sprite generator can draw. */
export const SILHOUETTES = [
  'humanoid',
  'hunched',
  'robed',
  'quadruped',
  'serpent',
  'winged',
  'crustacean',
  'barrel',
  'cone',
  'blob',
  'orb',
  'swarm',
  'cephalopod',
  'giant',
  'toad',
  'spectre',
] as const;
export type Silhouette = (typeof SILHOUETTES)[number];

/** Muted creature palettes (see render/palette.ts). Only `glow` features carry anomaly colour. */
export const CREATURE_PALETTES = [
  'sea',
  'bone',
  'charcoal',
  'rust',
  'flesh',
  'fungus',
  'rubber',
  'pallid',
  'mold',
  'sand',
  'ichor',
  'stone',
] as const;
export type CreaturePalette = (typeof CREATURE_PALETTES)[number];

export type Glow = 'magenta' | 'purple' | 'green';

/** What a named character wears or carries, drawn over their body plan (render/sprites/gear.ts; round 34). */
export const GEAR = ['brim', 'tall', 'tricorn', 'witch', 'cowl', 'halo', 'horns', 'beard', 'mask', 'cane', 'staff', 'coat', 'pipes', 'tatters', 'chain'] as const;
export type Gear = (typeof GEAR)[number];

/** Sprite recipe (spec §2): silhouette archetype + palette + feature params. */
export interface SpriteRecipe {
  silhouette: Silhouette;
  palette: CreaturePalette;
  scale: number; // metres: side of the square sprite in the world
  eyes?: number;
  tentacles?: number;
  wings?: number;
  limbs?: number; // total arms/legs, overriding the silhouette's default
  glow?: Glow; // eyes and markings glow in this anomaly colour
  gear?: readonly Gear[]; // what they wear or carry (the upright, hunched and robed bodies only)
  outside?: boolean; // drawn in a hue outside the palette (the Colour Out of Space)
  amorphous?: boolean; // writhing protoplasmic surface warp and organic blinking eye clusters
  body?: readonly [height: number, radius: number]; // the capsule struck and stood off, as fractions of `scale`, where the art's body is not its silhouette's (systems/creatures.ts)
  seed?: number;
}

/** Colossal bosses: low-poly primitive assemblies built from the same data (spec §2). */
export interface AssemblyRecipe {
  body: 'lathe' | 'spheres' | 'mound';
  palette: CreaturePalette;
  scale: number; // metres tall
  tentacles?: number;
  wings?: number;
  eyes?: number;
  visualBoost?: readonly [w: number, h: number]; // optional reviewed-billboard silhouette scale multiplier
  spheres?: number;
  /** A body of spheres as the reviewed art paints it: each sphere's place and size as a fraction of `scale` (across from the picture's centre, up from its foot, radius), what is struck (data/assemblyShape.ts). */
  hit?: readonly (readonly [across: number, up: number, radius: number])[];
  /** A lathed body as the reviewed art paints it: its half-width in the legs, torso and head bands, as fractions of `scale` (set from data/reviewedLook.ts when it is made a combatant; its zones are never narrower: data/assemblyShape.ts). */
  painted?: readonly [legs: number, torso: number, head: number];
  glow?: Glow;
}

/** A creature's 3D model (docs/CREATURE_MODELS.md): the baked asset the game draws (2026-12-24: every one is approved), beside the `sprite` or `assembly` it draws with `?models=off` or where the file cannot be read. Its size and capsule are still the sprite's or the assembly's (data/bodies.ts). */
export interface ModelRecipe {
  asset: string; // the file under public/creatures/models, without its extension: the roster id of the creature it was made for (a variant's own body: `<id>_eldritch` or `<id>_boss`, data/modelAssets.ts)
  skin?: string; // which of its texture sets a variant wears (`eldritch`); the base's by default
  over?: number; // metres its rest pose stands above its capsule where its frames paint it so (raised wings), within the frames' own height; 0 by default
  approved?: boolean; // (2026-12-04) the author has approved it: the game draws it as its model by default, its sprite only with `?models=off` (render/models/modelSwitch.ts)
  posted?: boolean; // (2026-12-14) held at its post: drawn and struck at the yaw it was set down at, never turned; what its model's `track` names comes round to its facing within its arc (the Whisperer in its chair; render/models/modelTrack.ts)
  still?: boolean; rooted?: boolean; // (2026-12-05) still: its face never moves, its lines play with no `speak` clip (the Black Man); (2026-12-06) rooted: a place, not a body, drawn as it lies, never turned to its prey (the Voice in the Tomb)
  husk?: boolean; // (2026-12-19) left where it was when its fight's change of phase gives it another body: drawn on at its post, or where one that walks stood (`Fight.stood`), playing its own `phase` clip, then held (render/models/modelHusk.ts; the Whisperer's gown torn open in the chair, the High Priest's cape and sleeves on the floor)
  keeps?: readonly string[]; // (2026-12-14) the parts its death leaves behind, by name: posed by its death clip, never gone, held at its last pose until its room is left (render/models/modelRemains.ts; the Whisperer's chair, gown, face and hands)
}

export interface Stats {
  hp: number;
  poise: number;
  damage: number; // base damage the attack library scales
  speed: number; // m/s
  sanityAura: number; // sanity per second nearby (Phase 3)
  sanityDamage: number; // sanity per landed hit (Phase 3)
}

/** Tunes an archetype's FSM (see archetypes.ts); everything is optional. */
export interface ArchetypeParams {
  aggro: number; // metres of sight
  fov: number; // degrees of the sight cone
  hearing: number; // metres: noticed regardless of facing or cover
  leash: number; // metres from home before giving up
  range: readonly [min: number, max: number]; // preferred distance to its target
  cooldown: readonly [min: number, max: number]; // frames between attacks
  strafe: number; // 0..1: circles its target inside the preferred range
  flee: number; // health fraction below which it keeps its distance
  hide: 'none' | 'ambush' | 'burrow' | 'invisible';
  reveal: number; // metres: a hidden one strikes when its target comes this close
  hover: number; // metres above the ground it is drawn at
  mobile: boolean;
  turnRate: number; // rad/s
  evade: number; // 0..1: chance it slips a blow winding up close by (bossArena.ts)
  roam: number; // metres: idle in the open world, it ambles about its post this far (round 18: roam.ts; 0 keeps it still)
  rears: number; // frames it stands and rises to its height as it first makes out its quarry, unless struck (its model's clip `sight`; 2026-12-22, Phase 17a; 0: it comes at once)
}

export interface Behavior {
  archetype: ArchetypeId;
  params?: Partial<ArchetypeParams>;
  attacks: readonly AttackId[];
  summons?: readonly string[]; // what its summon attack calls up (bosses: their phase's summons)
}

export interface BossPhase {
  hpBelow: number; // active once health fraction drops below this (first phase: 1)
  attacks: readonly { id: AttackId; weight: number }[];
  summons?: readonly string[]; // entity ids
  realityHooks?: readonly RealityHook[];
  arenaChange?: ArenaChange;
  eldritch?: boolean; // this phase reveals the eldritch variant regardless of the investigator's sanity
  asset?: string; // (2026-12-14) the model this phase draws and is struck as, a body of its own (`<id>_phase<k>`: data/modelAssets.ts); its creature's otherwise
  opening?: PhaseOpening;
  settles?: number; // (2026-12-22) frames, the least it waits before its next blow as this phase begins, while its change is seen: a lamp brought out before it is used (the High Priest)
  calls?: number; // (2026-12-23) frames into this phase before its summons come: they walk out from under a body once it has risen off them (Cthulhu's two star-spawn); at once otherwise
  breaksOff?: boolean; // (2026-12-22) the blow it is in is broken off as this phase begins, and it stands up out of its stoop: a body that changes its whole carriage cannot finish a blow it began in the old one (Ghatanothoa)
}

/**
 * (2026-12-19) What a phase that changes its creature's body begins with (the Whisperer's Mi-Go unfolding out of the gown): a move it is
 * held in from the frame of the change, which its new body's clip of that name plays whole (systems/bossFight.ts). No blow finds it
 * before `untouched`; `advance` carries it forward out of where the first body sat.
 */
export interface PhaseOpening {
  move: string;
  frames: number;
  untouched: number;
  advance?: { window: readonly [number, number]; distance: number };
}

export interface BossScript {
  phases: readonly BossPhase[];
  unseen?: boolean; // invisible until revealed: not drawn, locked on to or beheld (the Dunwich Horror)
  called?: boolean; // its world spawn stays empty until it has been called (Hastur, by its name's third appearance)
  joins?: { with: string; below: number }; // waits hidden until the boss `with` falls below this share of its health, then joins it (round 17: Brown Jenkin)
}

/**
 * A body with no bones in it (2026-12-22, Phase 17a; systems/squeeze.ts): it goes through a gap narrower and lower than itself, as an
 * octopus does, its arms drawn in clear of the walls and its bag pressed down under what hangs over it. The arms are its model's parts.
 */
export interface Squeeze {
  radius: number; // metres: half the breadth it can be pressed to...
  height: number; // ...and the height
  ahead: readonly string[]; // the arms it sends on before it
  behind: readonly (readonly string[])[]; // and those that trail after it, the outermost first
  bulk: readonly [trunk: string, head: string, bag: string]; // what of it is pressed
  crowns: readonly string[]; // the highest of its head and of its bag: its model's anchors
}

export interface EntityDef {
  id: string;
  name: string;
  tier: Tier;
  source: string; // the story title
  regions: readonly string[];
  fliesIn?: readonly string[]; // (2026-12-04) one whose archetype hovers flies only in these regions, and elsewhere goes on the ground with a clumsy hop (render/aloft.ts `hopLift`): the Mi-Go, whose wings are "too poor at steering to be of much use in helping them about on earth"
  canonLooks: boolean; // false where Lovecraft barely describes it
  sprite?: SpriteRecipe;
  assembly?: AssemblyRecipe;
  model?: ModelRecipe;
  squeeze?: Squeeze;
  behavior: Behavior;
  stats: Stats;
  resist?: readonly DamageType[]; // (these five from data/affinities.ts, where the tale's word for each stands)
  weak?: readonly DamageType[];
  frail?: readonly AfflictionId[]; // the afflictions that take it sooner and hurt it more...
  hardy?: readonly AfflictionId[]; // ...later and less...
  immune?: readonly AfflictionId[]; // ...and never
  shunsLight?: boolean; // the tale says that light is hateful to it: it keeps out of the lantern's while sanctuary oil burns there (2026-12-28: systems/lightShy.ts)
  drops: { echoes: number };
  insightOnSight: number;
  eldritchVariant?: EntityOverride; // at Fractured sanity or lower (Phase 3)
  variantByPhase?: boolean; // (2026-12-19) its eldritch variant is its fight's later body, shown by a phase that reveals it (`eldritch`) and never by a failing mind alone (the Whisperer's Mi-Go)
  bossVariant?: EntityOverride; // a boss version of a regular entry (Elder Shoggoth, Polyp Swarm)
  hidden?: { minInsight?: number; maxSanity?: number };
  bossScript?: BossScript;
  voice?: VoiceId | 'silent'; // its call (Phase 6); without one, its tier's (voices.ts)
}

/** Partial overrides, merged one level deep. */
export interface EntityOverride {
  name?: string;
  sprite?: Partial<SpriteRecipe>;
  assembly?: Partial<AssemblyRecipe>;
  model?: Partial<ModelRecipe>;
  behavior?: Partial<Behavior>;
  stats?: Partial<Stats>;
  resist?: readonly DamageType[];
  weak?: readonly DamageType[];
  drops?: { echoes: number };
  insightOnSight?: number;
  bossScript?: BossScript;
}

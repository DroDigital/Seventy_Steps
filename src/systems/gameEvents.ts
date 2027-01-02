/** The events the systems send each other over the typed bus (spec §1), and the sanity bands. Pure. */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import type { AfflictionId } from '../data/afflictions';
import type { BladeOilId } from '../data/bladeOils';
import type { LootId } from '../data/foeLoot';
import type { HoldStyle } from '../data/holdStyles';
import type { CloudLook, LaneLook, MarkLook } from '../data/moves';
import type { Variant } from '../data/registry';
import type { LanternOilId } from '../data/lanternOils';
import type { SaltId } from '../data/salts';
import type { SampleSetId } from '../data/samples';
import type { LevelId } from '../data/tuning';
import type { WeaponId } from '../data/weapons';

export type HitOutcome =
  | 'dodged'
  | 'parried'
  | 'blocked'
  | 'guardBreak'
  | 'hit'
  | 'stagger'
  | 'riposte'
  | 'interrupted'
  | 'kill';

/** Sanity bands (spec §3A), from the sanest. */
export const BANDS = ['lucid', 'uneasy', 'fractured', 'unmoored'] as const;
export type Band = (typeof BANDS)[number];

/** What a thing that can be broken is made of. */
export type BreakMatter = 'wood' | 'pottery' | 'glass' | 'wicker';

/** What a notice is about: the mark that stands before its words, one of the interface's own (ui/signs.ts has each of them). */
export type NoticeMark =
  | 'insight' | 'stone' | 'echo' | 'elder' | 'shard' | 'reagent' | 'laudanum' | 'oil' | 'rounds' | 'blade' | 'revolver' | 'relic' | 'keepsake' | 'lantern' | 'skull' | 'horror'
  | 'moon' | 'book' | 'chart' | 'laurel' | 'pair' | 'cog' | 'quill' | 'door' | 'wheel' | 'gate' | 'time' | 'key' | 'hand' | 'light' | 'salts' | 'sound';

export interface GameEvents {
  Hit: { attacker: Entity; target: Entity; outcome: HitOutcome; damage: number; lingering?: boolean; light?: boolean; keen?: boolean; wound?: boolean; silver?: boolean; bite?: 'weak' | 'turned'; held?: boolean; move?: string }; // wound: the weapon's edge opened one (edgeWounds.ts); held: a later hurt of the hold they are in, the same blow still (grapple.ts); bite: into what is weak to such a blow, or what turns it (affinity.ts); move: which blow it was, where the attacker may be at another by now; lingering: a pool's or the void's tick; light: the lantern's, that sears; keen: a critical strike (keen.ts); silver: a silver round in what silver hurts (revolver.ts)
  Shot: { shooter: Entity; from: V3; to: V3; target: Entity | null; silver?: boolean }; // silver: a silver round of the investigator's
  StrikeWarned: { at: V3; radius: number; frames: number }; // a ring of light marks ground where a bolt will fall (systems/skyStrikes.ts; round 52)
  StrikeLanded: { at: V3; radius: number }; // the bolt falls
  WardWarned: { at: V3; radius: number; frames: number; look: string; mute?: boolean }; // a plate underfoot, a vent or a wave of a way wakes: its ring is marked, and it bursts in `frames` (systems/ways.ts; round 62)
  WardLanded: { at: V3; radius: number; look: string; mute?: boolean; hush?: boolean; plain?: boolean }; // it bursts (`plain`: heard and felt, but drawn by whoever has its own picture of it: render/traps/; `hush`: seen but not heard nor felt: a tide's row of bursts sounds once, 2026-11-27)
  TrapWarned: { kind: string; at: V3; look: string; frames: number; to?: V3 }; // 2026-11-27: a dungeon's trap shows it will strike (a plate's click, a tile's rattle, a nozzle's hiss, a slab's dust, a far wall's rumble): systems/dungeonTraps.ts
  TrapSprung: { kind: string; at: V3; look: string; to?: V3 }; // ...and strikes (a dart loosed, spikes up, a slab down, a jet, a puff, a blade's pass, a boulder's end)
  WayOmen: { words: string; sound?: string; shake: number; pitch: number }; // a line said on a way, and what is heard and felt under it (round 62)
  HouseSeen: { boss: string; name: string; line: string }; // a horror's house come within sight (systems/discovery.ts; round 63): its name, and a line under it
  VigilKept: { boss: string; at: V3; share: number }; // a vigil begun (0), half kept (0.5), and kept (1)
  Offered: { boss: string; at: V3; gift: string }; // a gift laid on an altar of a house's court
  GateOpened: { boss: string; at: V3 }; // a house's gate gives: the horror has been found
  RiteLit: { at: V3; look: string; glow: string; rank: number; of: number }; // one of a rite's lights taken by the flame, in its turn
  RiteFailed: { at: V3; look: string }; // the wrong light: they all go out
  RiteDone: { boss: string; at: V3 }; // every light burns: the way is its own again
  Cracked: { prop: string; form: string; matter: BreakMatter; at: V3; dir: V3; force: number }; // a thing that can be broken took a blow short of breaking it (docs/IMPACT.md §5): `at` where, `dir` which way, `force` 0..1
  Broke: { prop: string; form: string; matter: BreakMatter; at: V3; dir: V3; force: number; loot: boolean }; // ...and it came apart; `loot`: it held something
  Swung: { entity: Entity; at: V3; yaw: number }; // a blow's hit window opens (combat.ts; round 51: its flash and its sound)
  BoltLoosed: { bolt?: Entity; owner: Entity; at: V3; vel: V3; fire: boolean; conjured: boolean }; // a bolt leaves its caster (projectiles.ts; round 51: the muzzle's flash)
  BoltLanded: { bolt?: Entity; owner: Entity; faction: 'player' | 'enemy'; at: V3; vel: V3; on: 'body' | 'ground' | 'wall' | 'spent'; radius: number; lob: boolean; fire: boolean; conjured: boolean }; // a bolt's end: it struck, struck the world, or gave out
  Reloading: { entity: Entity }; // a reload begun: the cylinder swings out (gun.ts; round 22)
  Reloaded: { entity: Entity; loaded: number }; // the revolver's cylinder filled from the spare rounds
  DryFire: { entity: Entity }; // the trigger pulled on an empty cylinder with nothing to load it from
  Refused: { entity: Entity; want: 'stamina' | 'reagent' | 'laudanum' | 'oil' | 'salt' | 'bladeOil' | 'lantern' }; // 2026-12-23: a button pressed for a move that did not begin, and what was wanting: breath, or a dose or flask (actions.ts), or any salt to choose (salts.ts); an empty gun has DryFire
  SaltChosen: { salt: SaltId | null }; // 2026-12-23: which salt goes in the next flask of oil (null: none)
  OilChosen: { oil: BladeOilId }; // 2026-12-29: which weapon oil is next to hand (bladeOils.ts)...
  OilLaid: { entity: Entity; oil: BladeOilId; weapon: WeaponId }; // ...it is on the blade...
  OilSpent: { oil: BladeOilId }; // ...and has worn off the weapon in hand
  LanternOilChosen: { oil: LanternOilId | null }; // 2026-12-28: which oil is to be poured into the lantern (null: none, and the hand works its hood): lanternOil.ts
  LanternFed: { oil: LanternOilId | null; was: LanternOilId | null }; // ...what burns in it from now (null: plain oil again, `was` burnt out)...
  LanternHooded: { hooded: boolean }; // ...and its hood drawn down over the flame, or opened
  Bared: { entity: Entity; flushed: boolean }; // the light of the oil of Ibn Ghazi has fallen on what was unseen, or lay in wait (`flushed`: turned out of hiding)
  Died: { entity: Entity; killer: Entity | null; at: V3 };
  Afflicted: { entity: Entity; by: Entity; kind: AfflictionId }; // 2026-12-29: one of the five has taken hold (afflictions.ts)...
  Ailed: { entity: Entity; by: Entity; kind: AfflictionId; damage: number }; // ...a hurt of it, which is no blow...
  AfflictionEnded: { entity: Entity; kind: AfflictionId; how: 'cured' | 'answered' | 'over' }; // ...and it is gone: by a remedy, by its opposite, or of itself
  Doused: { entity: Entity; by: Entity }; // 2027-01-02: fire touched one who stands in the rain or in water, and did not catch
  Chilled: { entity: Entity }; // ...the cold of the place has half filled their gauge of it (cold.ts)
  HeldFast: { entity: Entity; by: Entity; style: HoldStyle }; // 2026-12-29: a grab has hold of the investigator (grapple.ts)...
  Wrenched: { entity: Entity; by: Entity; share: number }; // ...they wrench at it: how far it is worked loose, 0 to 1...
  LetGo: { entity: Entity; by: Entity; how: 'torn' | 'freed' | 'flung' | 'dropped'; at: V3 }; // ...and are out of it: by themselves, by whoever stopped the grabber, or as it ends
  Fell: { entity: Entity; at: V3; frames: number; sea?: boolean }; // the investigator goes over an edge: the fall begins, and ends in Died `frames` later (systems/falls.ts; round 54)
  FloorTremor: { at: V3; strength: number }; // a weakened section of Azathoth's floor shudders locally
  MountJolt: { at: V3; force: number; ahead: number; side: number }; // a wheel of the mount strikes a knee-high thing and goes over it (mountJolts.ts): how hard, 0..1, and which wheel
  Splash: { at: V3; speed: number; size: number }; // a body meets the sea: its speed (m/s) and the splash's size, 0..1 (systems/waterFall.ts; round 55)
  Seized: { entity: Entity; at: V3; root: V3 }; // the tentacle has hold of the investigator in the water (systems/waterFall.ts)
  Vanished: { entity: Entity; at: V3; struck: boolean }; // a hallucination gone: struck, or faded
  Respawned: { entity: Entity };
  RiseChoice: { candle: { x: number; z: number; yaw: number }; wall: string }; // a fall that a lit candle reaches, and a screen to ask where to rise (death.ts)
  CandleLit: { id: string; x: number; z: number }; // a candle before a horror's fog taken up (candles.ts)
  FogPassing: { wall: string; x: number; z: number; frames: number }; // frames: how long the walk through takes (the sound is made to its length) // the investigator sets out through a boss's fog (round 35)
  FogPassed: { wall: string; x: number; z: number };
  PassageOpening: { id: Entity; kind: 'door' | 'bridge' | 'sealed'; x: number; y: number; z: number; seconds: number }; // a secret passage the investigator has come near begins to open: a door's slab draws aside, a bridge's stones rise (systems/passages.ts; round 61)
  ShortcutOpened: { id: string; x: number; y: number; z: number }; // round 127: a shortcut's bar worked from its far side: the door opens, for good (systems/shortcuts.ts)
  ShortcutTried: { id: string; x: number; y: number; z: number }; // round 127: a shortcut tried from the side it does not open from: it rattles on its bar
  AmbushSprung: { entity: Entity; x: number; y: number; z: number }; // round 127: a foe lying in wait springs (systems/ambush.ts)
  Dropped: { entity: Entity; at: V3; height: number }; // round 127: a body comes down off a ledge, `height` metres (systems/drops.ts)
  GateEntering: { gate: string; x: number; z: number; frames: number }; // a realm's gate walked into: the walk on through it takes `frames`, and then they are through (round 60: gateWalk.ts)
  Echoes: { change: 'earned' | 'dropped' | 'recovered' | 'lost' | 'spent'; amount: number; total: number; on?: 'ware' | 'level' | 'foe' }; // `on`: what spent Echoes were spent on (the coins of a ware are heard; a level has its own sound), or 'foe', earned by a kill (2026-12-23: the HUD adds those up beside the count)
  LevelReady: { total: number }; // Echoes enough for the next level are in hand, told once for each by the counts (ui/counters.ts): the levels bought so far
  LevelUp: { attribute: LevelId; level: number; total: number }; // a level bought with Echoes: the attribute's level and the investigator's
  LockChanged: { target: Entity | null };
  SanityBandChanged: { from: Band; to: Band; sanity: number };
  SanityLost: { amount: number; sanity: number }; // a loss of at least SANITY.jolt at once (a blow, a sight, a burst), not a slow drain
  InsightChanged: { insight: number; change: number; cause: 'sight' | 'tome' | 'leaf' | 'upgrade' | 'debug' | 'load' | 'quest' | 'sale'; source: string };
  FirstSight: { entity: Entity; name: string; sanity: number; insight: number }; // sanity lost, insight gained
  Discovered: { sign: string; name: string }; // an Elder Sign found
  PlaceFound: { id: string; name: string; region: string; found: number; of: number }; // a named place first stepped into, and how many of its region's are found (places.ts; round 18)
  PoiFound: { id: string; name: string; region: string; kind: string; line: string; found: number; of: number }; // a point of interest first come to (systems/pois.ts; round 61), and how many of its region's are found
  PoiAgain: { id: string; name: string; line: string }; // a point of interest come back into, that speaks twice (systems/pois.ts)
  Rested: { sign: string; name: string };
  RestRefused: { sign: string };
  Travelled: { via: 'sign' | 'gate' | 'dream'; to: string; name: string };
  RegionEntered: { region: string; name: string };
  PartBegun: { id: string; n: number }; // the main line has come into a part of the journey (systems/journey.ts; 2026-11-28)
  Vanquished: { entity: Entity; name: string }; // a boss or optional boss, slain for good
  Looted: { item: LootId; n: number; worth: number; by: Entity; into: Entity; at: V3; found?: true }; // 2026-12-28: something a foe left is taken up (systems/foeLoot.ts): how many of it went into a pocket and whose, or the Echoes it was worth (`found`: it lay at a place, and was no foe's)
  LootRefused: { item: LootId; by: Entity }; // ...or there is no room for it, said now and then while they stand over it
  Taken: { model: string; at: V3; yaw: number; echoes?: number; by?: Entity }; // a find of the loot taken up off the ground (not a tome or a note), as it is despawned: its picture is drawn in (render/lootTake.ts; 2026-12-10)
  Found: { kind: 'weapon' | 'relic' | 'keepsake' | 'errand'; id: string; from?: string; worn?: boolean }; // a weapon or a relic come into the investigator's hands: the card that says so, and what to do with it, opens when they are free (systems/finds.ts; round 60). `worn`: a relic put on at once
  Wandered: { id: string; at: V3; sound?: SampleSetId; words?: string }; // a file of creatures has come out of the dark (wanderers.ts; round 26); `words` the first time one is seen
  Foreboding: { words: string; sound: SampleSetId; shake: number; pitch: number }; // something vast is heard, far off (hook.ts; round 26)
  Exhaled: { region: string; name: string }; // the last horror of a region has fallen, and it breathes out (omens.ts; round 26)
  BossEngaged: { entity: Entity; name: string };
  BossPhase: { entity: Entity; phase: number };
  Teleported: { entity: Entity; from: V3; to: V3 };
  Summoned: { entity: Entity; by: Entity };
  GazeBurst: { sanity: number; by: Entity };
  Darkened: { by: Entity };
  TimeSkipped: { entity: Entity };
  BodyStolen: { frames: number };
  Rewired: { entity: Entity };
  Revealed: { entity: Entity; doses: number };
  LampChanged: { lamp: Entity; lit: boolean };
  Petrified: { by: Entity };
  Named: { name: string; count: number }; // Hastur's name, flickering onto the HUD
  Rammed: { entity: Entity };
  Alert: { deed: 'comes' | 'boarded' | 'gun' | 'struck' | 'shoulders' | 'driven'; ship: Entity; at: V3; power: number }; // what the steam yacht does and is done (signatures/alert.ts): `power` a collision's share of her full speed, or the hull left her
  Title: { text: string }; // a set piece's words across the screen
  Notice: { text: string; must?: boolean; mark?: NoticeMark; tale?: boolean }; // a short line mid-screen, its first ` · ` parting what it says from what there is besides (`must`: it waits its turn however many wait before it, as the pay of a favour does: ui/noticeFade.ts; `mark`: what it is about; `tale`: the tale's own words, and not the game's: ui/notices.ts)
  Overheard: { name: string; text: string }; // someone near says a line to themselves (overheard.ts; round 34)
  Ending: { id: string }; // one of the three endings (endings.ts)
  DemoEnded: Record<string, never>; // the demo's last horror has fallen: its end is said, once a save (systems/demo.ts; round 56)
  Healed: { entity: Entity; amount: number }; // a shot of West's Reagent
  Erupted: { at: V3; radius: number; by: Entity; look?: MarkLook }; // a marked spot bursts
  Quaked: { at: V3; by: Entity; lane?: 'water' | LaneLook }; // a ring goes racing out (round 70: or a wall of water; Phase 16b: or a ridge of earth)
  Marked: { at: V3; by: Entity; look?: MarkLook }; // ground marked to erupt (at the first spot)
  Clouded: { at: V3; by: Entity; kind: 'toxic' | 'dream'; look?: CloudLook }; // a bank of air rises (round 70)
  Swept: { by: Entity }; // a sweeping beam begins its sweep
  Explored: { region: string }; // more of a region seen (exploration.ts)
  Talked: { npc: string; name: string; title: string; lines: readonly string[]; voice?: string; rumor?: { boss: string; text: string }; shop?: string }; // recorded dialogue (in the recordings of `voice`, when someone speaks as another: the trader at the lamps); an optional written rumour and a merchant's wares follow
  RumorRead: { npc: string; boss: string }; // a written rumour was shown after a completed conversation (omens.ts)
  Speaking: { speaker: string; text: string; rate: number; seconds: number; curve: Float32Array }; // a recording has begun to sound: how long it is (as played) and where in it the voice sounds (core/pace.ts), so a caption can be said as it is spoken (ui/dialogue.ts)
  BodyAct: { entity: Entity; act: string }; // a scene bids a body do an act of its own (data/cutscenes.ts `does`): a model plays its clip of that name over what it plays (render/models/modelPlayer.ts)
  BodyGlimpse: { entity: Entity; as: Variant; seconds: number; back: number }; // a scene has a body seen as another of its own for a moment (data/cutscenes.ts `glimpse`; render/models/modelGlimpse.ts)
  Said: { speaker: string; text: string }; // a line said aloud, by `npc:<id>` (ui/dialogue.ts) or `boss:<id>` (a horror's scene: render/cinema.ts, cinemaDirector.ts): its recording plays (render/audio/speech.ts; the voices)
  Knocked: { npc: string; at: V3; nth: number }; // the investigator's knuckles meet a lit door, the first, second or third time (2026-12-28: knock.ts)
  Silenced: Record<string, never>; // a talk ended, or a scene was skipped: whoever was speaking is cut off
  Trade: { shop: string; name: string }; // a merchant's wares are shown (ui/shopMenu.ts; round 12)
  QuestChanged: { id: string; title: string; stage: number; done: boolean }; // a quest begun, moved on or done (quests.ts)
  Hunted: { quest: string; n: number; of: number }; // one more of those a quest's hunt asks has fallen (hunts.ts; 2026-12-27)
  Read: { name: string }; // a tome or a note picked up (documents.ts has its text)
  Companion: { entity: Entity; change: 'joined' | 'left' | 'downed' | 'raised' | 'bledOut' | 'returned' }; // local co-op (coop.ts): a companion called, gone, struck down, raised by the host, bled out, or back beside them
}

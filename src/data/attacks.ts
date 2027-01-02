/**
 * The shared attack library (spec §3E): ~20 parameterised attacks that every creature draws from.
 * `compileAttack` turns one into a MoveDef scaled by the creature's damage and body size. Bolts fly
 * as real projectiles (systems/projectiles.ts), spit lands as a pool, the pool attack spreads one
 * under its target (systems/hazards.ts), wind shoves and grabs ignore a guard; roar and gaze take
 * sanity (Phase 3) and the special effects (teleport, summon, gaze buildup, darkness) run in
 * systems/specials.ts. The beam stays a hitscan ray.
 */

import { AILING } from './afflictions';
import { BLOW_AFFLICTIONS } from './blowAfflictions';
import { OWN_SPECS, isFoeBlow } from './bossMoves';
import type { OwnSpec } from './bossMoveKit';
import { leastWindup, pacedMarks } from './bossPace';
import { leastFoeWindup } from './foePace';
import { HEFT, turnShare, type Heft, type Travel } from './heft';
import { recoveryFor, type PunishBand } from './bossPunish';
import type { Carrying, CloudDef, EffectKind, LaneLook, MarkLook, MarkPattern, MoveDef, Spot } from './moves';
import type { AttackId, LibraryId, Stats } from './schema';

export interface AttackDef {
  kind: 'melee' | 'ranged' | 'area' | 'special';
  windup: number; // frames before the blow lands
  active: number;
  recovery: number;
  power: number; // damage = power × stats.damage
  timed?: number; // (2026-12-25) the power a horror's blow has its time from (its least wind-up, data/bossPace.ts; its recovery, data/bossPunish.ts), where that is more than its own: one made lighter keeps the length its clip was cut to
  poise: number; // poise damage = poise × stats.damage
  range: readonly [min: number, max: number]; // metres, for a human-sized body; the AI's bracket
  far?: number; // metres its bolts, barrage, effect and dread carry, when not the bracket's far end: a chained link's bracket is none, its base's carry is kept (resolveOwn)
  reach?: number; // hitbox (see HitDef), metres for a human-sized body
  radius?: number;
  height?: number; // fraction of body height
  arc?: readonly [from: number, to: number];
  lunge?: number; // metres travelled while striking
  passes?: boolean; // (2027-01-02) its body goes through other bodies as it lunges, and is not stopped or turned aside by them (MoveDef's `passes`): a thing "semi-fluid"
  travel?: Travel; // (2026-12-24) how a great body is carried through its lunge, getting up its speed and losing it (data/heft.ts)
  faces?: number; // (2026-12-29) frames for which it comes round to its target, where that is less than its wind-up: what it goes into stands where it was set down (Zkauba's clock), and it goes in as that stands
  ahead?: boolean; // 2026-12-05: a teleport lands ahead of its target, where it is going (the Black Man, "waiting" there)
  leap?: number; // 2026-12-04: metres it leaps back once the blow is struck (Charles le Sorcier, who "leapt backward into the black wood")
  shot?: number; // metres: hitscan range (the beam)
  bolts?: { count: number; spread: number; speed: number; radius: number; lob?: boolean; bounces?: number; at?: Spot; reach?: Spot }; // a volley (spread in degrees, speed m/s); round 107: `bounces`, the walls and pillars it glances off before it is spent
  pool?: { radius: number; life: number; tick: number; power: number }; // lingering: frames, frames per tick, damage per tick = power × stats.damage
  push?: number; // metres a blow shoves its victim, guarded or not
  unblockable?: boolean;
  thrust?: boolean; // 2026-12-04: a point at the end of a blade, the line from the hand to it wounding too (HitDef's `thrust`)
  sanity?: number; // sanity damage = sanity × stats.sanityDamage, over the active frames
  effect?: EffectKind;
  marks?: { count: number; ring: readonly [number, number]; delay: number; stagger: number; radius: number; pattern?: MarkPattern; look?: MarkLook; spokes?: number; rings?: number; turns?: number; seek?: { speed: number; lock: number }; leaves?: { radius: number; life: number; tick: number; power: number } }; // the eruption (see MarksDef)
  wave?: { speed: number; width: number; reach: number; lane?: { half: number; push: number; look?: LaneLook } }; // the quake (see WaveDef)
  cloud?: Pick<CloudDef, 'count' | 'radius' | 'life' | 'tick' | 'mind' | 'drift' | 'kind' | 'blind' | 'over' | 'look'> & { power: number }; // round 70: clouds that rise and drift after the target (see CloudDef)
  sweep?: { arc: readonly [number, number]; length: number; width: number; arms?: number; blind?: boolean; heart?: boolean }; // a sweeping beam; a blind sweep does not track its target; `heart` (2026-12-06): it stands at the heart of the fight, the Colour's well, not at the body
  barrage?: { arms: number; every: number; spin: number; speed: number; radius: number }; // over the active frames
  pull?: { speed: number; range: number; heart?: boolean; rim?: number }; // the vortex draws its prey in over the active frames; `heart` (2026-12-06): toward the heart of the fight, the Colour's well
  aloft?: readonly [from: number, to: number]; // (2026-12-04) the frames of its wind-up it is in the air, above a blade's reach: a blade passes beneath it, a shot finds it (MoveDef's `aloft`)
  follow?: AttackId; // runs straight on into this attack as it ends (a chain)
  once?: boolean; // round 107: never chosen twice running (attackChoice.ts); the spinning barrage, the court-wide patterns and the heaviest of the rest, which two in a row made a wall of
  rest?: number; // round 107: frames after it is struck before a horror strikes it again (unless nothing else would fit)
  tight?: boolean; // its hit grows only with the root of the body's size (a burst at a colossus's heart stays dodgeable)
}

const melee = (d: Omit<AttackDef, 'kind'>): AttackDef => ({ kind: 'melee', ...d });

/** The shared library (spec §3E): the common foes' blows, the bases every creature's own are built on (data/bossMoveKit.ts), and blind Azathoth's. */
export const LIBRARY: Readonly<Record<LibraryId, AttackDef>> = {
  sweep: melee({ windup: 22, active: 6, recovery: 22, power: 1, poise: 0.8, range: [0, 2.2], reach: 1.3, radius: 0.5, height: 0.6, arc: [80, -60] }),
  slam: melee({ windup: 30, active: 5, recovery: 30, power: 1.6, poise: 1.6, range: [0, 2.4], reach: 1.4, radius: 0.8, height: 0.4, arc: [0, 0] }),
  lunge: melee({ windup: 28, active: 10, recovery: 34, power: 1.3, poise: 1.2, range: [2.5, 5.5], reach: 1.1, radius: 0.55, height: 0.55, arc: [15, -15], lunge: 4.2 }),
  charge: melee({ windup: 30, active: 18, recovery: 36, power: 1.5, poise: 2, range: [4, 10], reach: 1.2, radius: 0.8, height: 0.5, arc: [0, 0], lunge: 8 }),
  grab: melee({ windup: 28, active: 6, recovery: 40, power: 1.4, poise: 0.6, range: [0, 1.8], reach: 1, radius: 0.5, height: 0.6, arc: [30, -30], unblockable: true }),
  seize: melee({ windup: 28, active: 6, recovery: 40, power: 1.4, poise: 0.6, range: [0, 1.8], reach: 1, radius: 0.5, height: 0.6, arc: [30, -30] }), // the grab a guard can stop (Gug's: the unblockable grab was unfair at its damage, round 46)
  bite: melee({ windup: 18, active: 5, recovery: 20, power: 0.9, poise: 0.6, range: [0, 1.8], reach: 1.1, radius: 0.45, height: 0.5, arc: [10, -10], lunge: 0.6 }),
  tentacle_burst: melee({ windup: 30, active: 12, recovery: 30, power: 1.2, poise: 1, range: [0, 3.5], reach: 2.2, radius: 0.7, height: 0.5, arc: [120, -120] }),
  projectile: { kind: 'ranged', windup: 40, active: 1, recovery: 38, power: 0.9, poise: 0.5, range: [4, 18], bolts: { count: 1, spread: 0, speed: 13, radius: 0.3 } }, // round 45: was 26 / 30 and 16 m/s: from a pack of them there was no time to read one and roll
  projectile_fan: { kind: 'ranged', windup: 46, active: 1, recovery: 40, power: 0.7, poise: 0.4, range: [3, 14], bolts: { count: 5, spread: 56, speed: 10, radius: 0.3 } },
  beam: { kind: 'ranged', windup: 52, active: 1, recovery: 40, power: 1.4, poise: 1, range: [5, 22], shot: 24 },
  spit: { kind: 'ranged', windup: 32, active: 1, recovery: 32, power: 0.7, poise: 0.3, range: [2, 9], bolts: { count: 1, spread: 0, speed: 9, radius: 0.35, lob: true }, pool: { radius: 1.3, life: 240, tick: 30, power: 0.2 } },
  wind_push: { kind: 'ranged', windup: 30, active: 8, recovery: 30, power: 0.4, poise: 2, range: [0, 5], reach: 2.5, radius: 1.2, height: 0.5, arc: [60, -60], push: 3.5 },
  aoe_ring: { kind: 'area', windup: 36, active: 6, recovery: 36, power: 1.3, poise: 1.5, range: [0, 3.5], reach: 0, radius: 3, height: 0.3, arc: [180, -180] },
  pool: { kind: 'area', windup: 30, active: 1, recovery: 30, power: 0, poise: 0, range: [2, 9], pool: { radius: 1.8, life: 300, tick: 30, power: 0.3 } },
  dive: { kind: 'area', windup: 30, active: 10, recovery: 40, power: 1.6, poise: 2, range: [3, 9], reach: 1, radius: 1, height: 0.4, arc: [0, 0], lunge: 6 },
  teleport: { kind: 'special', windup: 20, active: 1, recovery: 20, power: 0, poise: 0, range: [6, 30], effect: 'teleport' },
  summon: { kind: 'special', windup: 40, active: 1, recovery: 30, power: 0, poise: 0, range: [4, 30], effect: 'summon' },
  roar: { kind: 'special', windup: 24, active: 12, recovery: 30, power: 0, poise: 0, range: [0, 12], sanity: 1 }, // was 1.5: a Moon-Bog Wraith's took 7.5 (round 12)
  gaze: { kind: 'special', windup: 30, active: 20, recovery: 30, power: 0, poise: 0, range: [0, 20], sanity: 0.5, effect: 'gaze' },
  darkness: { kind: 'special', windup: 36, active: 1, recovery: 30, power: 0, poise: 0, range: [4, 30], effect: 'darkness' },
  // The dodging game: marked ground, rings and beams to roll through, patterns to weave between, chains to read.
  eruption: { kind: 'area', windup: 28, active: 1, recovery: 44, power: 1.3, poise: 1.6, range: [0, 16], marks: { count: 5, ring: [2.5, 5.5], delay: 42, stagger: 7, radius: 1.7 } },
  quake: { kind: 'area', windup: 32, active: 1, recovery: 42, power: 1.1, poise: 1.4, range: [0, 11], wave: { speed: 8, width: 1.1, reach: 15 } },
  sweep_beam: { kind: 'ranged', once: true, rest: 300, windup: 46, active: 44, recovery: 34, power: 1.2, poise: 1.2, range: [3, 15], sweep: { arc: [75, -75], length: 17, width: 0.7 } },
  barrage: { kind: 'ranged', once: true, rest: 480, windup: 38, active: 70, recovery: 48, power: 0.55, poise: 0.4, range: [0, 14], barrage: { arms: 4, every: 9, spin: 17, speed: 7.5, radius: 0.35 } }, // its arms sweep on past (round 17; 2026-11-01: recovery 30 to 48, since its 108 frames of windup and firing used up the whole pause, leaving a first-band horror open for 44 frames after its 360-degree volley)
  vortex: { kind: 'special', once: true, rest: 420, windup: 24, active: 54, recovery: 1, power: 0, poise: 0, range: [3, 11], pull: { speed: 3, range: 12 }, follow: 'vortex_burst' },
  vortex_burst: { kind: 'area', windup: 8, active: 6, recovery: 44, power: 1.5, poise: 2, range: [0, 0], reach: 0, radius: 4.2, height: 0.3, arc: [180, -180], tight: true },
  combo: melee({ windup: 20, active: 6, recovery: 6, power: 0.8, poise: 0.7, range: [0, 2.4], reach: 1.3, radius: 0.5, height: 0.6, arc: [80, -60], lunge: 0.8, follow: 'combo_2' }),
  combo_2: melee({ windup: 14, active: 6, recovery: 8, power: 0.8, poise: 0.7, range: [0, 0], reach: 1.3, radius: 0.5, height: 0.55, arc: [-70, 80], lunge: 0.6, follow: 'combo_3' }),
  combo_3: melee({ windup: 34, active: 5, recovery: 36, power: 1.5, poise: 1.6, range: [0, 0], reach: 1.5, radius: 0.8, height: 0.4, arc: [0, 0], lunge: 1.4 }),
  delayed_slam: melee({ windup: 54, active: 5, recovery: 34, power: 1.8, poise: 2, range: [0, 2.6], reach: 1.5, radius: 0.9, height: 0.4, arc: [0, 0] }),
  // round 60: a god's one heavy blow, held a full second before it falls and slow to recover from (asked whether the gods were now too easy: their heaviest blows had come down to 14-18% of a person's health)
  crushing_blow: melee({ windup: 60, active: 6, recovery: 30, power: 2.4, poise: 2.6, range: [0, 2.8], reach: 1.6, radius: 1, height: 0.4, arc: [0, 0] }),
  great_mark: { kind: 'area', windup: 30, active: 1, recovery: 40, power: 2.4, poise: 2.4, range: [0, 22], marks: { count: 1, ring: [0, 0], delay: 48, stagger: 0, radius: 1.5 } }, // the same from afar: one mark under them, falling 1.3 s after the cast begins
  // round 70 (asked: "numerous boss encounters exhibit repetitive and nearly identical mechanics... tidal surges, tentacular strikes, falling stars, conflagrations, toxic or hallucinogenic clouds"): the matter of the tales, each read by where it will be and by when
  tidal_surge: { kind: 'area', once: true, rest: 360, windup: 52, active: 1, recovery: 46, power: 1.15, poise: 1.4, range: [0, 16], wave: { speed: 7, width: 2.2, reach: 30, lane: { half: 6.5, push: 3.5 } } }, // a wall of water, lane drawn on the ground before it comes
  tentacle_rise: { kind: 'area', windup: 40, active: 1, recovery: 46, power: 0.7, poise: 1, range: [0, 14], marks: { count: 3, ring: [2.4, 4.2], delay: 68, stagger: 26, radius: 1.45, pattern: 'seek', look: 'tentacle', seek: { speed: 4.6, lock: 24 } } }, // three tentacles creep after the feet and lock a breath before they rise
  starfall: { kind: 'area', once: true, rest: 360, windup: 44, active: 1, recovery: 50, power: 0.95, poise: 1, range: [0, 18], marks: { count: 9, ring: [0, 9.5], delay: 46, stagger: 8, radius: 1.5, pattern: 'rain', look: 'star' } }, // nine stars, one after another, over the ground about the target
  conflagration: { kind: 'area', once: true, rest: 420, windup: 44, active: 1, recovery: 50, power: 0.9, poise: 1, range: [0, 14], marks: { count: 12, ring: [2.2, 11], delay: 36, stagger: 7, radius: 1.35, pattern: 'spokes', spokes: 3, look: 'flame', leaves: { radius: 1.35, life: 210, tick: 24, power: 0.16 } } }, // three lines of flame run out from the horror and burn on; the gaps between are safe
  toxic_cloud: { kind: 'area', rest: 480, windup: 44, active: 1, recovery: 46, power: 0, poise: 0, range: [0, 16], cloud: { count: 2, radius: 2.9, life: 270, tick: 30, power: 0.14, mind: 0, drift: 1.1, kind: 'toxic' } }, // two banks of poisonous air drift after the target
  dream_cloud: { kind: 'area', rest: 480, windup: 46, active: 1, recovery: 48, power: 0, poise: 0, range: [0, 16], cloud: { count: 2, radius: 3.2, life: 420, tick: 30, power: 0, mind: 0.3, drift: 1.1, kind: 'dream' } }, // two banks of sleep take the mind, not the body
  thunderfall: { kind: 'area', once: true, rest: 300, windup: 40, active: 1, recovery: 46, power: 0.9, poise: 1, range: [0, 16], marks: { count: 6, ring: [0, 8.5], delay: 34, stagger: 7, radius: 1.25, pattern: 'rain', look: 'bolt' } }, // lightning calls down on the ground about the target, quick and bright
  // 2026-10-29, Azathoth (asked: "implement different and unique boss attacks to make this the most challenging boss fight of all"). It is blind and aims at nothing, so none of these
  // is laid on the investigator: each is a rhythm over the whole court (the piping, the drumming, the dance of the thirteen, the seething of the chaos, the centre drawing all in),
  // read by where it will fall and when. Their numbers are for a body thirty metres tall (a root of 15.8 scales them: its court is 44 m across its heart).
  dirge: { kind: 'area', windup: 48, active: 1, recovery: 22, power: 0.8, poise: 1.2, range: [0, 30], wave: { speed: 3.9, width: 0.5, reach: 7.6 }, follow: 'dirge_2' }, // the piping swells: a ring of sound runs out of the body...
  blind_rays: { kind: 'ranged', windup: 96, active: 100, recovery: 80, power: 1.85, poise: 1.6, range: [0, 30], sweep: { arc: [0, 72], length: 9, width: 0.18, arms: 4, blind: true }, follow: 'dirge' },
  chaos_rays: { kind: 'ranged', windup: 100, active: 125, recovery: 85, power: 1.9, poise: 1.8, range: [0, 30], sweep: { arc: [60, -35], length: 9, width: 0.16, arms: 3, blind: true }, follow: 'drumbeat' },
  rift_tentacles: { kind: 'area', windup: 78, active: 1, recovery: 95, power: 1.95, poise: 1.8, range: [0, 30], marks: { count: 10, rings: 1, ring: [0.4, 0.4], delay: 80, stagger: 0, radius: 0.65, pattern: 'beats', look: 'rift' }, follow: 'dance' },
  rift_cascade: { kind: 'area', windup: 84, active: 1, recovery: 160, power: 1.85, poise: 1.8, range: [0, 30], marks: { count: 7, ring: [0.4, 6], delay: 80, stagger: 12, radius: 0.65, pattern: 'scatter', look: 'rift' }, follow: 'dirge' },
  dirge_2: { kind: 'area', windup: 14, active: 1, recovery: 22, power: 0.8, poise: 1.2, range: [0, 0], wave: { speed: 4.6, width: 0.5, reach: 7.6 }, follow: 'dirge_3' }, // ...a quicker one a beat behind it...
  dirge_3: { kind: 'area', windup: 14, active: 1, recovery: 36, power: 0.8, poise: 1.2, range: [0, 0], wave: { speed: 5.6, width: 0.5, reach: 7.6 } }, // ...and the quickest: three notes, a roll or a guard for each, and the stamina of three rolls to find
  drumbeat: { kind: 'area', windup: 44, active: 1, recovery: 46, power: 0.85, poise: 1.2, range: [0, 30], marks: { count: 5, rings: 2, ring: [0.8, 3.6], delay: 46, stagger: 22, radius: 1.06, pattern: 'beats' } }, // the drumming: a ring of the ground boils about the body, and the next ring out a beat after, its spots between the first's (out is not the way)
  dance: { kind: 'area', windup: 46, active: 1, recovery: 50, power: 0.9, poise: 1.2, range: [0, 30], marks: { count: 13, ring: [0.5, 2.9], delay: 36, stagger: 6, radius: 0.9, pattern: 'spiral', turns: 1 } }, // the thirteen turn: a stamp for each, winding out from the flank, falling in the order of the dance
  seethe: { kind: 'area', windup: 40, active: 1, recovery: 44, power: 0.7, poise: 1, range: [0, 30], marks: { count: 12, ring: [0.4, 6.8], delay: 36, stagger: 5, radius: 0.8, pattern: 'scatter', leaves: { radius: 0.8, life: 300, tick: 24, power: 0.1 } } }, // it blasphemes and bubbles: boils over the whole court where it hears nothing, each leaving a pool of the formless to keep off
  maelstrom: { kind: 'special', windup: 36, active: 90, recovery: 1, power: 0, poise: 0, range: [0.95, 12], pull: { speed: 4.6, range: 12 }, follow: 'maelstrom_burst' }, // the centre of all draws the court in (a sprint gains a little on it, a walk none), and whoever stands at his skirt too (from 15 m, his rim, where it was from 20: 2026-12-24, Phase 20d)...
  maelstrom_burst: { kind: 'area', windup: 10, active: 6, recovery: 50, power: 2, poise: 2.2, range: [0, 0], reach: 0, radius: 6.1, height: 0.3, arc: [180, -180], tight: true }, // ...and breaks about it, out past where the body stands: its heaviest blow, rolled through as it breaks
  miasma: { kind: 'area', windup: 46, active: 1, recovery: 48, power: 0, poise: 0, range: [0, 30], cloud: { count: 4, radius: 3.2, life: 420, tick: 30, power: 0, mind: 0.3, drift: 1.2, kind: 'dream', blind: true } }, // the nothing the court is full of boils up about the body and spreads outward, after no one, taking the mind, not the body
  crescendo: { kind: 'area', windup: 40, active: 1, recovery: 4, power: 0.7, poise: 1, range: [0, 30], marks: { count: 8, ring: [0.4, 6.8], delay: 56, stagger: 8, radius: 0.8, pattern: 'scatter', leaves: { radius: 0.8, life: 300, tick: 24, power: 0.1 } }, follow: 'dirge' }, // its last phase's own: the whole orchestra at once, boils laid over the court and, before they have all burst, the three rings of the dirge
  // round 107 (asked: the spinning barrage "should never be 2 times in a row, its too OP" and "not almost every boss should have this attack, make it more variable between bosses and
  // integrate the full 3D room"): patterns that use the court itself, its walls, its pillars, its floor and the air over it. None is chosen twice running, none is heavier than the barrage it
  // replaces on most horrors, and each is read by where it will be and when.
  rebound: { kind: 'ranged', once: true, rest: 360, windup: 42, active: 1, recovery: 46, power: 0.75, poise: 0.5, range: [3, 15], bolts: { count: 3, spread: 38, speed: 9, radius: 0.32, bounces: 2 } }, // three bolts that glance off the court's walls and pillars: the angle they come back at is the one to read
  mortar: { kind: 'ranged', once: true, rest: 360, windup: 46, active: 1, recovery: 48, power: 0.8, poise: 0.6, range: [4, 16], bolts: { count: 4, spread: 64, speed: 8, radius: 0.4, lob: true }, pool: { radius: 1.1, life: 150, tick: 30, power: 0.12 } }, // shells thrown high over any cover, landing in a fan at the target's distance and burning a moment where they fall
  procession: { kind: 'area', once: true, rest: 360, windup: 44, active: 1, recovery: 50, power: 0.85, poise: 1, range: [0, 14], marks: { count: 7, rings: 4, ring: [1.5, 9.5], delay: 40, stagger: 16, radius: 1.25, pattern: 'rows' } }, // rows of marks march out from the horror one after another, each with one gap, never where the last row's was
  quartering: { kind: 'area', once: true, rest: 420, windup: 46, active: 1, recovery: 50, power: 0.9, poise: 1.1, range: [0, 18], marks: { count: 4, ring: [2.4, 14], delay: 46, stagger: 50, radius: 1.35, pattern: 'wedges', spokes: 4, look: 'rift' } }, // the court's floor splits in quarters: two opposite burst, then the other two; cross into the burnt ones between
  closing_walls: { kind: 'area', once: true, rest: 420, windup: 44, active: 1, recovery: 48, power: 0.85, poise: 1, range: [0, 20], marks: { count: 1, rings: 1, ring: [0, 22], delay: 44, stagger: 3, radius: 1.3, pattern: 'rim' } }, // the wall comes alive: a fuse runs round the rim of the court; come in toward the horror
  cave_in: { kind: 'area', once: true, rest: 360, windup: 46, active: 1, recovery: 50, power: 0.95, poise: 1.1, range: [0, 20], marks: { count: 3, ring: [0, 8], delay: 50, stagger: 14, radius: 1.3, pattern: 'pillars' } }, // stone falls from the pillars nearest the target, about their feet: cover is no place to stand (a shower about the target where none stands)
};

const NESTED = ['bolts', 'pool', 'marks', 'wave', 'cloud', 'sweep', 'barrage', 'pull'] as const;

/** A creature's own blow made whole (2026-11-24): the blow it is built on, with its own numbers laid over it, the nested ones in part; nothing of the base's chain is kept. */
export function resolveOwn(s: OwnSpec): AttackDef {
  const { of, tip: _tip, by: _by, from: _from, ...over } = s;
  const base = LIBRARY[of];
  const out: Record<string, unknown> = { ...base, ...over };
  for (const k of NESTED) if (over[k]) out[k] = { ...(base[k] ?? {}), ...over[k] };
  if (over.follow === undefined) delete out.follow;
  if (out.far === undefined && (out.range as AttackDef['range'])[1] === 0 && base.range[1] > 0) out.far = base.range[1]; // a link is never chosen, but its shots still fly
  return out as unknown as AttackDef;
}

/** A blow with the frames its body's mass needs laid over its own (data/heft.ts): never fewer than it had. */
export const weighed = (a: AttackDef, h: Heft | undefined): AttackDef => (h ? {
  ...a,
  windup: Math.max(a.windup, h.windup ?? 0),
  active: Math.max(a.active, h.active ?? 0),
  recovery: Math.max(a.recovery, h.recovery ?? 0),
  ...(h.travel && { travel: h.travel }),
} : a);

const HEFTS: Readonly<Record<string, Heft>> = Object.assign({}, ...Object.values(HEFT)); // by blow: each is one body's own

/** Every attack: the library's, and every creature's own (data/bossMoves.ts: the horrors', and the standard enemies' of data/foeMoves.ts), a great body's as its mass needs it. */
export const ATTACKS = { ...LIBRARY, ...Object.fromEntries(Object.entries(OWN_SPECS).map(([id, s]) => [id, weighed(resolveOwn(s), HEFTS[id])])) } as Readonly<Record<AttackId, AttackDef>>;

/** What leads into each link of a chain (the blow whose `follow` it is). */
const LEAD: ReadonlyMap<AttackId, AttackDef> = new Map(Object.values(ATTACKS).filter((a) => a.follow).map((a) => [a.follow!, a]));

/** A standard enemy's own blow as it is struck (2026-12-02, data/foePace.ts): wound up no quicker than its floor. */
function pacedFoe(id: AttackId, a: AttackDef): AttackDef {
  const windup = Math.max(a.windup, leastFoeWindup(a, LEAD.get(id)));
  return windup === a.windup ? a : { ...a, windup };
}

/**
 * A horror's blow as it is struck (2026-11-27, data/bossPace.ts): wound up no quicker than its band, its weight, its body and its lunge
 * allow, and its marks seen long enough to leave. Without a band (a lesser foe), the library's own, or its own by the foes' floor.
 */
export function pacedAttack(id: AttackId, height: number, band?: PunishBand): AttackDef {
  const a = ATTACKS[id];
  if (!band) return isFoeBlow(id) ? pacedFoe(id, a) : a;
  const windup = Math.max(a.windup, leastWindup(a, LEAD.get(id), band, Math.sqrt(sizeFactor(height))));
  const marks = a.marks && { ...a.marks, ...pacedMarks(a.marks) };
  if (windup === a.windup && (!marks || (marks.delay === a.marks!.delay && marks.stagger === a.marks!.stagger))) return a;
  return { ...a, windup, ...(marks && { marks }) };
}

/** Body size relative to a human (1.9 m); big bodies reach further. */
export const sizeFactor = (height: number): number => Math.max(1, height / 1.9);

/** How much a colossus widens a tidal surge's wall and quickens it (round 70), and a cloud's bank: the body's root, but no more than this. */
const SURGE_MOST = 1.35;
const CLOUD_MOST = 1.35;

/** The farthest a scaled minimum may stand from a colossus: its arena is no wider (round 24). */
const LEAST_CAP = 20;

/**
 * The distance bracket in which a creature of this height uses the attack: the reach of a big body
 * is longer, and so is the least it keeps from what it strikes, up to a colossus's arena. A
 * minimum scaled with the height alone put Yog-Sothoth's beam and teleport 53 and 63 metres off, in
 * an arena 34 wide, and Shub-Niggurath's summons and Azathoth's darkness beyond theirs: attacks in
 * a boss's script that no fight could ever choose.
 */
export function attackRange(id: AttackId, height: number): readonly [number, number] {
  const [lo, hi] = ATTACKS[id].range;
  const k = sizeFactor(height);
  return [Math.min(lo * k, Math.max(lo, LEAST_CAP)), hi * k];
}


/** Frames a leap back takes (`leap`). */
const LEAP_FRAMES = 14;
/** A MoveDef for this attack on a body `height` metres tall with these stats; a horror's `band` is how long it is held after the blow (data/bossPunish.ts, round 83). */
export function compileAttack(id: AttackId, stats: Stats, height: number, band?: PunishBand): MoveDef {
  const a = pacedAttack(id, height, band); // a horror's paced (2026-11-27)
  const k = sizeFactor(height);
  const frames = a.windup + a.active + recoveryFor(a, band);
  const far = a.far ?? a.range[1];
  const damage = Math.round(a.power * stats.damage);
  const poise = Math.round(a.poise * stats.damage);
  const hitstop = a.kind === 'ranged' ? 2 : a.power >= 1.4 ? 4 : 3;
  const what = BLOW_AFFLICTIONS.get(id); // (2026-12-29) the affliction it carries: on the cry or the stare where it is one, else on whatever of it touches
  const heard = !!a.sanity && stats.sanityDamage > 0 && what?.kind === 'delirium';
  const touch: Carrying = what && !heard ? { carries: what } : {};
  const soak = (tick: number): Carrying => (what && !heard ? { carries: { kind: what.kind, load: (what.load * tick) / AILING.second } } : {}); // (what lies on the ground or hangs in the air loads a little at every tick)
  const pool = a.pool && { radius: a.pool.radius * Math.sqrt(k), life: a.pool.life, tick: a.pool.tick, damage: Math.max(1, Math.round(a.pool.power * stats.damage)), ...soak(a.pool.tick) };
  const { lead, trail, rise, brake } = a.travel ?? { lead: 6, trail: 0 }; // (a great body gets up its speed before it strikes and loses it after: data/heft.ts)
  const motion = a.lunge
    ? { window: [Math.max(0, a.windup - lead), Math.min(frames, a.windup + a.active + trail)] as const, distance: a.lunge * Math.sqrt(k), dir: 'facing' as const, ...(rise !== undefined && { ease: [rise, brake ?? 0] as const }) }
    : undefined;
  const move: MoveDef = { frames, track: { window: [0, Math.max(1, Math.min(a.faces ?? Infinity, a.windup - Math.max(4, a.lunge ? lead - 2 : 0)))], rate: 3 * turnShare(height) }, motion }; // (once it is under way it holds its line, and a great body comes round slowly)
  if (a.passes && motion) move.passes = motion.window;
  if (a.leap) move.motion = { window: [a.windup + a.active, a.windup + a.active + LEAP_FRAMES], distance: a.leap * Math.sqrt(k), dir: 'back' }; // (its blow struck, it leaps back: the blow has no lunge)
  if (a.aloft) move.aloft = [a.aloft[0], Math.min(a.aloft[1], a.windup)]; // (never past its wind-up: it strikes on the ground)
  if (a.sweep?.blind) delete move.track;
  if (a.sanity && stats.sanityDamage > 0) {
    const range = far * k;
    move.sanity = { window: [a.windup, a.windup + a.active], amount: a.sanity * stats.sanityDamage, range, sight: a.effect === 'gaze', ...(heard && { carries: what }) };
  }
  if (a.effect) move.effect = { window: [a.windup, a.windup + a.active], kind: a.effect, range: far * k, ...(a.ahead && { ahead: true }) };
  if (a.follow) move.then = a.follow;
  else if (a.kind !== 'special') move.open = a.windup + a.active; // it recovers, stooped, after the blow (hurt.ts)
  if (a.pull) move.pull = { window: [a.windup, a.windup + a.active], speed: a.pull.speed, range: a.pull.range * k, ...(a.pull.heart && { heart: true }), ...(a.pull.rim !== undefined && { rim: a.pull.rim }) };
  const cloud: CloudDef | undefined = a.cloud && { frame: a.windup, count: a.cloud.count, radius: a.cloud.radius * Math.min(Math.sqrt(k), CLOUD_MOST), life: a.cloud.life, tick: a.cloud.tick, damage: Math.round(a.cloud.power * stats.damage), mind: a.cloud.mind * stats.sanityDamage, drift: a.cloud.drift, kind: a.cloud.kind, ...(a.cloud.blind && { blind: true }), ...(a.cloud.over && { over: true }), ...(a.cloud.look && { look: a.cloud.look }), ...soak(a.cloud.tick) };
  if (a.kind === 'special' || stats.damage <= 0 || (damage <= 0 && !pool && !cloud)) return move;
  move.interrupt = [Math.round(a.windup * 0.3), a.windup];
  const b = a.bolts;
  const s = Math.sqrt(k);
  const active = [a.windup, a.windup + a.active] as const;
  if (a.marks) {
    const { leaves, ...marks } = a.marks;
    const fire = marks.look === 'flame';
    move.marks = { frame: a.windup, ...marks, ring: [a.marks.ring[0] * s, a.marks.ring[1] * s], radius: a.marks.radius * s, damage, poise, ...touch, ...(leaves && { leaves: { radius: leaves.radius * s, life: leaves.life, tick: leaves.tick, damage: Math.max(1, Math.round(leaves.power * stats.damage)), ...(fire && { fire }), ...soak(leaves.tick) } }) };
  } else if (a.wave?.lane) { // a wall of water keeps near the pace of a person: not the colossus's, which a ring may race at
    const w = Math.min(s, SURGE_MOST);
    move.wave = { frame: a.windup, speed: a.wave.speed * w, width: a.wave.width * w, reach: a.wave.reach, damage, poise, ...touch, lane: { half: a.wave.lane.half * w, push: a.wave.lane.push, ...(a.wave.lane.look && { look: a.wave.lane.look }) } };
  } else if (a.wave) move.wave = { frame: a.windup, speed: a.wave.speed * s, width: a.wave.width * s, reach: a.wave.reach * s, damage, poise, ...touch };
  else if (cloud) move.cloud = cloud;
  else if (a.sweep) move.sweep = { window: active, arc: a.sweep.arc, length: a.sweep.length * s, width: a.sweep.width * s, damage, poise, ...touch, ...(a.sweep.arms && { arms: a.sweep.arms }), ...(a.sweep.heart && { heart: true }) };
  else if (a.barrage) move.barrage = { window: active, ...a.barrage, radius: a.barrage.radius * s, range: far * k * 1.6, damage, poise, ...touch };
  else if (b) {
    const range = far * k * 1.5 * (1 + (b.bounces ?? 0)); // a bolt that glances off walls flies the farther for each
    move.volley = { frame: a.windup, count: b.count, spread: b.spread, speed: b.speed, radius: b.radius * Math.sqrt(k), range, damage, poise, lob: !!b.lob, pool, ...touch, ...(b.bounces && { bounces: b.bounces }), ...(b.at && { at: b.at }), ...(b.reach && { reach: b.reach }) };
  } else if (pool) move.pool = { frame: a.windup, ...pool };
  else if (a.shot) move.shot = { frame: a.windup, damage, poise, range: a.shot * Math.sqrt(k), hitstop, ...touch };
  else {
    move.hit = {
      window: [a.windup, a.windup + a.active],
      damage,
      poise,
      guard: Math.round(damage * 1.3),
      hitstop,
      reach: (a.reach ?? 1) * (a.tight ? s : k),
      radius: (a.radius ?? 0.5) * (a.tight ? s : k),
      height: Math.min(1.3, Math.max(0.3, (a.height ?? 0.5) * height)),
      arc: a.arc ?? [0, 0],
      ...(a.push && { push: a.push * Math.sqrt(k) }),
      ...(a.unblockable && { unblockable: true }),
      ...(a.thrust && { thrust: true }),
      ...touch,
    };
  }
  return move;
}

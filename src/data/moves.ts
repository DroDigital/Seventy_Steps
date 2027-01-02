/**
 * Moves (spec §3B) as data: attacks with combo chains, dodges, parry, the off-hand revolver and
 * the hit reactions. Frames are 60 Hz sim steps since the move started; windows are [from, to).
 * Each combatant owns a MoveSet; poses are derived from these fields, so a move needs no anim code.
 */

import type { Carried } from './afflictions';
import type { SaltId } from './salts';

export type Window = readonly [from: number, to: number];

/** (2026-12-29) What any of these may carry besides its hurt: an affliction, and the load one touch of it leaves (data/blowAfflictions.ts). */
export interface Carrying {
  carries?: Carried;
}

export interface HitDef extends Carrying {
  window: Window; // active frames
  damage: number;
  poise: number; // poise damage
  guard: number; // stamina damage when blocked
  hitstop: number; // frames, 2–4
  reach: number; // metres from the attacker's axis to the hitbox centre
  radius: number; // hitbox sphere radius, swept across the arc each frame
  height: number; // hitbox centre above the feet
  arc: readonly [from: number, to: number]; // degrees swept over the window: 0 = ahead, + = attacker's right
  push?: number; // metres the victim is shoved away (wind), even through a guard
  unblockable?: boolean; // a grab: no guard or parry stops it, only i-frames
  thrust?: boolean; // a point at the end of a blade: the line from the hand to it wounds too, so what stands close is struck as well as what stands at its reach (round 24)
}

export interface ShotDef extends Carrying {
  frame: number; // the frame the bullet leaves the barrel (hitscan)
  damage: number;
  poise: number;
  range: number;
  hitstop: number;
}

/** A lingering pool (spec §3E): it hurts every hostile standing in it, one tick at a time. */
export interface PoolDef extends Carrying {
  radius: number;
  life: number; // frames
  tick: number; // frames between hurts
  damage: number; // per tick
  fire?: boolean; // burning oil, not a horror's spill: drawn as flame (round 12)
}

/** A volley (spec §3E): real bolts that fly (or arc, lobbed) and can be dodged, blocked or outrun. */
export interface VolleyDef extends Carrying {
  frame: number; // the frame they leave
  count: number;
  spread: number; // degrees across the fan
  speed: number; // m/s
  radius: number;
  range: number; // metres before a bolt gutters out
  damage: number;
  poise: number;
  lob: boolean; // arcs to land where the target stood (spit)
  pool?: PoolDef; // left where it lands
  bounces?: number; // round 107: walls and pillars (and the court's rim) it glances off before a wall stops it
  at?: Spot; // (2026-12-14, raised for every creature) where on its body it leaves, its own metres (left, up, ahead) as it stands at its post: an instrument at its side
  reach?: Spot; // and from there, turned the way it faces: a pointing arm that comes round to its prey (render/models/modelTrack.ts); with neither, ahead of its capsule at its aim's height
  salt?: SaltId; // 2026-12-23: what was stirred into the flask (systems/saltedFire.ts)
}

/** A place on a body in its own metres: to its left, up, ahead. */
export type Spot = readonly [left: number, up: number, ahead: number];

/** What a burst of marked ground is made of (round 70): the picture and the sound of it, and what it leaves. */
export type MarkLook = 'tentacle' | 'star' | 'flame' | 'bolt' | 'rift' | 'rubble' | 'stone' | 'arms' | 'cats' | 'javelin' | 'pedestal';

/**
 * Where marked ground lies (round 70): in a ring about the target, as a shower over the whole court, in lines out from the attacker, or creeping after the target until it locks.
 * 2026-10-29, for a horror that is blind and aims at nothing, three laid about the attacker: rings that burst outward a beat at a time (`beats`), a line of spots winding out
 * from its flank (`spiral`), and spots scattered over the whole court (`scatter`).
 */
export type MarkPattern = 'ring' | 'rain' | 'spokes' | 'seek' | 'beats' | 'spiral' | 'scatter' | 'rows' | 'wedges' | 'rim' | 'pillars'; // round 107: rows marching out with a gap each, the court's floor in quarters, its rim, the feet of its pillars (courtPlans.ts)

/** Marked ground (the eruption): spots about the target that burst in turn once their delay runs out. */
export interface MarksDef extends Carrying {
  frame: number; // the frame they are marked
  count: number;
  ring: readonly [number, number]; // metres from the target the spots after the first lie (the first is under it); for spokes, from the attacker along each line; for rain, the shower's radius
  delay: number; // frames from the marking to the first burst...
  stagger: number; // ...and between one burst and the next
  radius: number;
  damage: number;
  poise: number;
  pattern?: MarkPattern;
  look?: MarkLook;
  spokes?: number; // how many lines the marks run along (pattern 'spokes')
  rings?: number; // how many rings burst outward, one a beat, `count` being the spots of the nearest and the wider ones holding more so that they stand as far apart (pattern 'beats')
  turns?: number; // how many times about the attacker the line of spots winds as it goes out (pattern 'spiral')
  seek?: { speed: number; lock: number }; // m/s it creeps after the target, and the frames before its burst at which it stops (pattern 'seek')
  leaves?: PoolDef; // what each burst leaves where it fell (flame, for the conflagration)
}

/** What runs down a wave's lane when it is not water (2026-12-21, Phase 16b): the ridge of earth a bhole sends out, drawn by render/ridgeView.ts. */
export type LaneLook = 'earth';

/** A ring racing out along the ground from the attacker (the quake): roll through it or guard. */
export interface WaveDef extends Carrying {
  frame: number;
  speed: number; // m/s
  width: number; // metres thick
  reach: number; // metres before it dies away
  damage: number;
  poise: number;
  lane?: { half: number; push: number; look?: LaneLook }; // round 70 (the tidal surge): not a ring but a straight wall of water toward the target, this many metres either side of its line, that shoves what it strikes
}

/** What a cloud may be drawn as instead of by its kind: a grey miasma (2026-12-06), or the lake-green mist the beings of Ib came down in (2026-12-21, Phase 16b). */
export type CloudLook = 'miasma' | 'mist';

/** Clouds that rise about the attacker and drift after the target (round 70): a toxic one hurts the body, a dreaming one the mind. */
export interface CloudDef extends Carrying {
  frame: number; // the frame they rise
  count: number;
  radius: number;
  life: number; // frames
  tick: number; // frames between hurts
  damage: number; // per tick (a dreaming cloud's is none)
  mind: number; // sanity a second it takes of one within, before the horror's weight (a toxic cloud's is none)
  drift: number; // m/s toward the target
  kind: 'toxic' | 'dream';
  over?: boolean; // 2026-12-06: the bank rises over its maker (out of the place it is: the Voice's aperture), not out on its prey's side
  look?: CloudLook; // 2026-12-06: drawn as this (render/matterLook.ts CLOUDS) and not by its kind
  blind?: boolean; // 2026-10-29, a blind horror's: the banks rise about its body at even bearings and spread outward, after no one
}

/** A beam swept across an arc over its window (the sweeping beam): get behind it or roll through it. */
export interface SweepDef extends Carrying {
  window: Window;
  arc: readonly [from: number, to: number]; // degrees, as a hit's
  length: number;
  width: number; // metres either side of the beam's line
  damage: number;
  poise: number;
  arms?: number; // simultaneous evenly spaced rays; each target can be hit only once per sweep
  heart?: boolean; // 2026-12-06: it stands at the heart of its horror's fight (the Colour's shaft, out of the well's mouth), not at the body
}

/** Bolts loosed every few frames in several directions at once, the pattern turning as it goes (the barrage). */
export interface BarrageDef extends Carrying {
  window: Window;
  arms: number;
  every: number; // frames between bursts
  spin: number; // degrees the pattern turns between bursts
  speed: number;
  radius: number;
  range: number;
  damage: number;
  poise: number;
}

/** The special attacks' effects (spec §3E), run by systems/specials.ts over the window. */
export type EffectKind = 'teleport' | 'summon' | 'gaze' | 'darkness';

/** A roar or a gaze (spec §3A): it takes sanity from the investigator in range. */
export interface SanityDef extends Carrying {
  window: Window; // the frames it works on the mind
  amount: number; // sanity taken over the whole window
  range: number; // metres
  sight: boolean; // needs line of sight (a gaze); else it carries past walls, muffled (a roar)
}

export interface MoveDef {
  frames: number;
  stamina?: number; // paid when the move starts
  cancel?: number; // from this frame a buffered action may cut the recovery short
  release?: number; // from this frame the investigator's move input ends it: they walk or run straight out of it
  rest?: number; // frames after it ends before it may start again (so it cannot be chained into itself)
  walk?: number; // share of the walking pace kept through it (a swallow, a shot of Reagent): the investigator walks on, slowly
  combo?: { light?: string; heavy?: string }; // chain: the next move for each attack button
  iframes?: Window; // invulnerable
  aloft?: Window; // (2026-12-04) in the air, above a blade's reach: a melee blow passes beneath, a shot still finds it (combat.ts; drawn lifted, render/aloft.ts)
  parry?: Window; // frontal melee hits are parried
  interrupt?: Window; // wind-up frames in which a revolver hit interrupts this move
  hit?: HitDef;
  shot?: ShotDef;
  volley?: VolleyDef;
  pool?: PoolDef & { frame: number }; // spreads under the target on this frame
  effect?: { window: Window; kind: EffectKind; range: number; ahead?: boolean }; // range: how far a gaze reaches; ahead: a teleport lands where its target is going (2026-12-05)
  motion?: { window: Window; distance: number; dir: 'facing' | 'input' | 'back'; ease?: readonly [gather: number, settle: number] }; // `ease`: the shares of the window spent coming up to speed and coming to rest (systems/travel.ts); none: one speed throughout
  passes?: Window; // (2027-01-02) the frames its body goes through other bodies, neither pushing nor pushed (systems/movement.ts)
  track?: { window: Window; rate: number }; // turn toward the target during these frames (rad/s)
  sanity?: SanityDef;
  item?: number; // the frame a consumable takes effect
  raps?: readonly number[]; // the frames knuckles meet a door on (`knock`)
  use?: 'laudanum' | 'reagent' | 'rounds' | 'coat' | 'lantern' | 'hood'; // which consumable (default Laudanum); rounds: the revolver's cylinder is loaded; coat (2026-12-29): a weapon oil laid along the blade (weaponOils.ts); lantern, hood: an oil goes into the lantern, or its hood over the flame (lantern.ts)
  anim?: SwingAnim; // how the weapon arm moves (poses.ts); by default it follows the hit arc
  hold?: boolean; // stays on its last frame until the game ends it (death)
  marks?: MarksDef;
  wave?: WaveDef;
  cloud?: CloudDef;
  sweep?: SweepDef;
  barrage?: BarrageDef;
  pull?: { window: Window; speed: number; range: number; heart?: boolean; rim?: number }; // draws hostiles in range toward the attacker (m/s), or (`heart`, 2026-12-06) toward the heart of its fight (the Colour's well); `rim`: metres from there within which it lets go (the well's own stones stand there)
  then?: string; // a creature's chain: the move it runs straight into as this one ends
  open?: number; // from this frame a colossus recovers, stooped, its head down within a blade's reach (hurt.ts; round 24)
}

/** Distinct swings, so a chain of blows never looks the same twice. */
/** The light blows' (render/swings.ts), then the heavy blows' key poses (render/heavySwings.ts, playtest round 13). */
export type SwingAnim = 'slash' | 'backhand' | 'thrust' | 'overhead' | 'spin' | 'cleave' | 'wheel' | 'lunge' | 'whirl';

export type MoveSet = Readonly<Record<string, MoveDef>>;

/** Reactions every combatant has. `parried` is also the riposte opening after a revolver interrupt. */
export const REACTIONS = {
  stagger: { frames: 34 },
  guardBreak: { frames: 70 },
  parried: { frames: 96 },
  death: { frames: 150, hold: true },
} satisfies MoveSet;

const slash = (arc: readonly [number, number], light: string, anim: SwingAnim): MoveDef => ({
  frames: 36,
  anim,
  stamina: 14,
  cancel: 22,
  release: 24,
  combo: { light, heavy: 'heavy1' },
  track: { window: [0, 10], rate: 8 },
  motion: { window: [3, 15], distance: 0.65, dir: 'facing', ease: [0.3, 0.5] },
  hit: { window: [12, 16], damage: 22, poise: 14, guard: 18, hitstop: 2, reach: 1.3, radius: 0.45, height: 1.2, arc },
});

const cleave = (arc: readonly [number, number], heavy: string, damage: number, windup: number, anim: SwingAnim, step: Omit<NonNullable<MoveDef['motion']>, 'distance' | 'dir'> = { window: [windup - 12, windup + 3], ease: [0.35, 0.4] }): MoveDef => ({
  frames: windup + 34,
  anim,
  stamina: 26,
  cancel: windup + 18,
  release: windup + 20,
  combo: { light: 'light1', heavy },
  track: { window: [0, windup - 6], rate: 5 },
  motion: { ...step, distance: 1.0, dir: 'facing' },
  hit: {
    window: [windup, windup + 6],
    damage,
    poise: 34,
    guard: 36,
    hitstop: 4,
    reach: 1.45,
    radius: 0.55,
    height: 1.1,
    arc,
  },
});

/** The investigator: sword-cane chains (light ×3, heavy ×2), roll, backstep, parry, revolver, a swallow of Laudanum, a shot of West's Reagent. */
export const PLAYER_MOVES = {
  ...REACTIONS,
  light1: slash([70, -70], 'light2', 'slash'),
  light2: slash([-70, 70], 'light3', 'backhand'),
  light3: {
    frames: 48,
    anim: 'thrust',
    stamina: 18,
    cancel: 32,
    release: 34,
    combo: { light: 'light1', heavy: 'heavy1' },
    track: { window: [0, 14], rate: 6 },
    motion: { window: [8, 20], distance: 1.2, dir: 'facing', ease: [0.25, 0.45] },
    hit: { window: [16, 20], damage: 30, poise: 22, guard: 26, hitstop: 3, reach: 1.6, radius: 0.4, height: 1.25, arc: [0, 0] },
  },
  heavy1: cleave([100, -60], 'heavy2', 44, 26, 'cleave'),
  heavy2: cleave([120, -40], 'heavy1', 48, 28, 'wheel', { window: [0, 28], ease: [0.2, 0.4] }), // he goes forward as he wheels
  roll: { frames: 48, stamina: 18, cancel: 33, release: 31, iframes: [2, 24], motion: { window: [0, 37], distance: 4.3, dir: 'input', ease: [0.08, 0.5] } }, // a full tumble takes the better part of a second; running on, it flows into the stride as it lands
  backstep: { frames: 28, stamina: 12, cancel: 19, release: 17, rest: 10, iframes: [1, 8], motion: { window: [0, 17], distance: 2.4, dir: 'back', ease: [0.16, 0.42] } }, // never twice in a row: spammed, it outran a sprint with i-frames a third of the time
  parry: { frames: 36, stamina: 10, parry: [3, 11] },
  shoot: { // the revolver (round 22): one round, a shot that strikes like a heavy blow up close, and a beat before the next (systems/gun.ts: the cylinder, the fall-off with distance)
    frames: 36,
    cancel: 27,
    release: 27,
    track: { window: [0, 8], rate: 10 },
    shot: { frame: 9, damage: 45, poise: 18, range: 22, hitstop: 3 },
  },
  reload: { frames: 80, stamina: 6, cancel: 66, release: 56, item: 48, use: 'rounds', walk: 0.35 }, // the spare rounds go in on the item frame; walked out of after it, a blow cuts it short, and nothing loaded is lost
  drink: { frames: 46, cancel: 32, release: 30, item: 26, use: 'laudanum', walk: 0.4 }, // walking on slowly as they drink (playtest round 7) (2026-11-29, asked: as quick as a Souls game's flask: it took 60 frames, the draught on 34 and a roll out on 48)
  inject: { frames: 56, cancel: 40, release: 38, item: 32, use: 'reagent', walk: 0.4 }, // (round 68: a dose took 64 frames; the syringe is a risk taken, as the flask is in the games this is bred from) (2026-11-29, asked: as quick as their flask: the dose takes on 32, about half a second, and a roll is free on 40; it was 76 frames, the dose on 44 and a roll on 62)
  throw: { // a flask of lamp oil, lobbed at the foe locked on (else ahead) to burst and burn where it lands (round 12)
    frames: 40,
    stamina: 12,
    cancel: 30,
    release: 32,
    track: { window: [0, 12], rate: 10 },
    volley: { frame: 16, count: 1, spread: 0, speed: 12, radius: 0.25, range: 24, damage: 16, poise: 12, lob: true, carries: { kind: 'burn', load: 34 }, pool: { radius: 1.9, life: 300, tick: 20, damage: 9, fire: true, carries: { kind: 'burn', load: 11 } } }, // (2026-12-29: who stands in it takes fire)
  },
  pour: { frames: 78, cancel: 62, release: 58, item: 46, use: 'lantern', walk: 0.4 }, // (2026-12-28) a flask of oil tipped into the lantern at the hip, walking on: a blow that lands before it is in keeps the flask
  hood: { frames: 30, cancel: 20, release: 18, item: 12, use: 'hood', walk: 0.7 }, // ...and the lantern's hood drawn down over its flame, or opened
  scatter: { frames: 30, cancel: 22 }, // a boss fight's E actions (spec §3E): the Powder of Ibn Ghazi...
  kindle: { frames: 40, cancel: 30 }, // ...relighting a lamp...
  unbar: { frames: 40, cancel: 30 }, // (the bar of a shortcut's door worked: the lamp's motions, and no match in them: render/playerClips.ts `clipOf`)
  knock: { frames: 62, cancel: 44, walk: 1, raps: [18, 28, 38] }, // at a lit door (2026-12-28; systems/knock.ts): his knuckles meet the wood on these frames
  chant: { frames: 180, iframes: [0, 180] }, // ...and the incantation, which works only if it is chanted to its end: nothing the Horror throws lands on the chanter while it lasts, as at the helm (round 68; it was broken off by the first blow, and the last phase has little else)
  helm: { frames: 600, iframes: [0, 600] }, // at the Alert's helm, riding the deck: the ram ends it
  coat: { frames: 70, cancel: 56, release: 54, item: 46, use: 'coat', walk: 0.35 }, // (2026-12-29) a weapon oil rubbed along the blade with a cloth, walking on slowly; a blow that lands before the cloth has run it keeps the oil
  held: { frames: 100000, hold: true }, // (2026-12-29, docs/AFFLICTIONS.md) in a grabber's hold: systems/grapple.ts ends it, by one of the four below
  tear: { frames: 42, cancel: 32, release: 30, iframes: [0, 32], motion: { window: [5, 20], distance: 1.1, dir: 'back', ease: [0.15, 0.5] } }, // ...torn out of it on his feet, and off it
  kickoff: { frames: 66, cancel: 56, release: 54, iframes: [0, 58], motion: { window: [8, 34], distance: 1.4, dir: 'back', ease: [0.2, 0.4] } }, // ...from under what had him on his back: both boots into it, and up
  flung: { frames: 96, cancel: 84, release: 82, iframes: [0, 88], motion: { window: [0, 60], distance: 3.2, dir: 'back', ease: [0, 0.6] } }, // ...thrown from it: he lands on his back, rolls and rises
  dropped: { frames: 68, cancel: 58, release: 56, iframes: [0, 60], motion: { window: [1, 17], distance: 0.72, dir: 'back', ease: [0.15, 0.35] } }, // ...let fall, back off what held him (2027-01-02: where he hung, his head came down between its feet): to his knees and a hand, and up
} satisfies MoveSet;

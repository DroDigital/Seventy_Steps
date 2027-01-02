/**
 * Every tunable number lives here (spec §1); the boss numbers sit in bossTuning.ts, re-exported below.
 * Sanity-driven FX values are [calm, mad] ramps: the value at sanity 100 and at sanity 0,
 * blended by stress = min(1 - sanity/100, fx cap).
 */

import type { Tier } from './schema';

export type Ramp = readonly [calm: number, mad: number];
export type Vec3 = readonly [number, number, number];

export const SIM = {
  hz: 60,
  maxFrameSeconds: 0.25, // long frames are clamped so the sim never spirals
};

export const RENDER = {
  width: 400, // low-res target, upscaled nearest-neighbour (§2)
  height: 225,
  fovDeg: 66, // round 32: was 60, with the boom at 4.2 m: the investigator filled a third of the picture
  near: 0.1,
  far: 140, // the far plane (round 32: it was 90, and the fog closed at 80 so the towns and hills never showed): the fog hides the cut, and the streamed chunks (WORLD.load) reach as far
};

export const FX = {
  capDefault: 1, // accessibility cap on stress, 0..1 (the settings menu's default)
  snapPixels: 1, // PS1 vertex snap grid, in low-res pixels (madness no longer coarsens it, nor the pixels: playtest round 7)
  affine: [1.25, 10] as Ramp, // texels the PS1 affine mapping may stray from the true one: a shiver when calm, walls swim when mad
  fogNear: [22, 8] as Ramp, // metres (round 32: the land fades into its realm's haze from here, not into near-black from four metres)
  fogFar: [132, 55] as Ramp,
  fogColor: [0.2, 0.24, 0.3] as Vec3, // before a realm's own is known (data/looks.ts)
  desaturate: [0, 0.8] as Ramp, // the further share of the picture a failing mind has graded away, over the realm's own (render/realmLook.ts)
  anomalyStress: [0, 0.7] as Ramp, // added to anomalyProximity when boosting anomaly hues
  charShare: 0.3, // round 34: the share of its realm's grade a character (the investigator, the people, the creatures) takes: the rest is the colours they were drawn in
  charLevels: 14, // ...and the levels each of their colours is held to (not the realm's 64: that left every horror grey; round 83: 9 before, which folded a painted ramp of 18 to 30 colours into 8 to 12)
  spriteVivid: [1.22, 0.28] as readonly [number, number], // round 83: ...and how much more colour (a share) and how much more light in its high lights (a share) the drawn creatures are given on the way to the screen, so no realm's grade leaves them one dim colour: each stands apart from the next (render/shaders/spriteGrade.ts)
  spriteGrade: 0.5, // round 83: how far each drawn creature's form is recoloured to its realm (render/spriteTone.ts: its own measured tone swung this share of the way to the realm's mid-tone, its inner colours kept; 0.7 of a per-pixel cast made them one dim colour per realm, XDro asked for the recolour per sprite), before the light and the mist; the anomaly hues are left alone (render/shaders/spriteGrade.ts); round 93: a form drawn in a strong colour of its own is held as drawn (OWN_FROM, OWN_TO in render/spriteTone.ts); round 95: 0.5, it was 0.7 (XDro: "tinting a bit too much"): the turn, the lift and the fill are linear in the share, so half the way errs least both ways, a form's hue as far from its drawn one as from the realm's (above 0.4, under which the sepia shows in a cold realm: tests/spriteGrade.test.ts)
  spriteWarm: 0.2, // round 87: how much of the hue of the lantern's and the world's lamps' light (fires, torches, windows, a flash) a drawn creature takes: all of their brightness, this share of their colour (0: none, 1: all, as before round 87), so a creature beside the lantern stays its own colour with a little warmth on it; the moon's and the realm's cast are left as they were (render/shaders/sprite.ts creatureWarmth)
  spriteReveal: [0.048, 0.45] as readonly [number, number], // round 93: the lantern's light on a drawn creature (its luma: the lantern's colour and strength through its falloff and the creature's facing, about 1.45 at the lamp, 0.48 at 4 m, 0.16 at 6 m; 2026-12-12: both raised with the lantern's flame, so the distances are as they were) at which the creature's own colours begin to show instead of its realm's recolour, and at which they are whole: so every enemy within about 4.5 m of the lantern is as it was drawn (in the light's brightness only, no colour of it), and takes its realm's colours back by about 7 m, or as the lantern gutters (render/shaders/sprite.ts)
  spriteRevealMost: 0.6, // round 95: the most of a creature's realm tint (spriteGrade) the lantern's light takes back, turning its hue toward the one it was drawn in along the wheel, its colour whole (render/shaders/spriteGrade.ts spriteToneBack): 0.6, so a creature in full light keeps 0.2 of the way to its realm (0.5 x 0.4) and shows its own colour with a trace of the place; round 93 gave it all, and a cross-fade of half (XDro: "soften this with a partial reveal i want both effects") greyed the forms drawn far from their realm's hue
  spriteRoof: [0.35, 3] as readonly [number, number], // round 96: the time constants, in seconds, with which a drawn creature's realm tint comes off at a roof's door (the first) and comes back under the open sky (the second), as the realm's coat eases (data/coats.ts COAT_EASE); under a roof the creature is drawn as it was drawn (render/creatureRoof.ts)
  hueWidth: 0.1, // anomaly hue window, in 0..1 hue units
  minSaturation: 0.3, // below this a pixel never counts as an anomaly hue
  ditherSpread: [0.04, 0.1] as Ramp, // restrained ordered grain, growing as the mind fails (render/shaders/post.ts)
  ripple: [0, 0.016] as Ramp, // UV units: how far the flow of the picture's edge carries it (round 58: the amplitude of a sine laid over the whole screen, 0.012)
  chroma: [0, 0.009] as Ramp, // UV units: the lens's split of the colours at the edge of the picture (round 58: it turned about, whole)
  ghost: [0, 0.34] as Ramp, // round 58: the share of a second picture, a little to one side, that a failing mind sees double with, at the surge's height (a fraction of that, as the warp is)
  tearFrom: 0.8, // round 58: from this stress (sanity 20: the edge of Unmoored) the picture may tear in slices, now and then, at the height of a surge
  displace: [0, 1] as Ramp,
  displaceAmp: 0.6, // metres
  displaceFreq: 0.35,
  displaceSafe: 7, // metres from the camera with no displacement (keeps combat readable)
  displaceFull: 32, // metres from the camera where displacement is at full strength
  displaceLean: 0.004, // metres a tall thing's top leans toward the viewer, per metre of height squared (round 26: buildings lean in as the mind goes)
  displaceTwist: 0.2, // radians of space-twist around the viewer at full strength
  calm: 0.2, // the picture holds still and keeps its colour until this much of the stress is spent, then takes up its warp gently, whole again at warpCap (round 32: at 76 sanity the fringing and the shimmer already hid the scene)
  warpCap: 0.5, // the stress past which the picture warps only warpSlope as fast: ripple, split, swimming walls, breathing lens and shear (round 22: they had grown all the way to madness, and the screen tore; round 23: capped too hard at 0.4 of it, so a little more)
  warpSlope: 0.3, // ...so at sanity 0 it warps 0.65 of what it did before round 22, and at the edge of Unmoored 0.6 (round 22 left it at 0.4)
  dreadFrom: 0.25, // what a failing mind does besides begins at this stress and grows to madness: the edges of sight lose their focus...
  blur: [0, 1.1] as Ramp, // ...by up to this many low-res pixels...
  strange: [0, 1] as Ramp, // ...and the stars crowd, flicker, take the anomaly colours and the great stars kindle among them (render/shaders/sky.ts, skyWrong.ts); how fast they spin is the true stress's alone (data/skyAir.ts WRONG_STARS, render/fx.ts spinOf)
  fovBreatheDeg: [0, 5] as Ramp, // (round 58: 7, and a pure sine: the lens drifts unevenly now, with the surges; render/warpWaves.ts)
  breatheHz: 0.23,
  skew: [0, 0.05] as Ramp, // horizontal shear per unit of screen height (round 58: 0.07)
  skewHz: 0.11,
  anomalyNear: 4, // metres: anomalyProximity is 1 at this distance...
  anomalyFar: 30, // ...and 0 beyond this one
  pulseSeconds: 1.1, // a band change for the worse sends a pulse of warp, and a ring from the middle of the picture, over this long (round 58: 0.8, and no ring)...
  pulseRipple: 0.012, // ...adding this much ripple...
  pulseChroma: 0.01, // ...and chromatic split at its peak...
  shock: 0.024, // ...the most the ring pushes the picture out as it passes, in UV units (round 58)
  detune: [0, -70] as Ramp, // cents the whole mix sags
  wobble: [0, 40] as Ramp, // cents it drifts around that
  distortion: [0, 0.85] as Ramp, // saturation amount, 0..1: loud sounds grow gritty and squashed, quiet ones stay as they are (engine.ts)
};

export const LIGHT = {
  dir: [-0.45, 0.8, 0.4] as Vec3, // toward the moon (normalised at use); the ?look test's light
  color: [0.7, 0.68, 0.63] as Vec3,
  ambient: [0.19, 0.19, 0.21] as Vec3,
  nightAmbient: [0.034, 0.041, 0.04] as Vec3, // night: a faint cold ambient...
  nightMoon: [0.38, 0.43, 0.47] as Vec3, // ...a dim cold moon, so houses, trees and stones beyond the lantern read as shapes...
  nightMoonDir: [-0.55, 0.62, 0.4] as Vec3, // ...where it stands until the night's own course places it (data/moonlight.ts MOON_KEY; render/nightFx.ts)
  glowRange: 14, // metres lit by the anomaly
  glowIntensity: 1.3,
  echoGlowRange: 6, // a dropped Echo's faint light
  echoGlowIntensity: 0.6,
  character: 0.65, // share of the lantern (and, for sprites, the moon) characters take, without N·L: their values hold as they turn
  eyes: [12, 22] as const, // metres over which self-lit eyes and markings sink into the dark: seen when near enough, not from afar (playtest round 8: they were gone by 13)
  eyeGlow: { gain: 0.34, radius: 0.07 }, // the faint glow about them (playtest round 8), out to the same reach
};

/** The investigator's lantern: a warm point light at the hip, the night's only real light. */
export const LANTERN = {
  color: [1, 0.74, 0.4] as Vec3, // plain oil's, by the flame (2026-12-28: [1, 0.82, 0.58], which the moon's cold light on the same ground greyed from two metres on; data/lanternLook.ts has the special oils' and what each turns to at the rim)
  intensity: 2.29, // 2026-12-12: 1.3 before, which the moon's fill of the same day outshone from three metres on; the picture holds more than white now, so the pool is the brightest ground in it and is not clipped (shaders/tone.ts); 2026-12-28: 2.1 before, and as bright to the eye as that with its deeper colour
  indoors: { // The light cast under a dungeon roof (render/dungeonLantern.ts)
    gain: 0.55, // share of outdoor brightness in an unlit passage
    litGain: 0.28, // share where the room's own lamps light the way
    fullLight: 0.65, // incident luma for the full reduction
    neutral: 0.42, // how far the cast light moves toward grey at the same brightness (2026-12-28: 0.55 of a paler light; no moon cools it here)
    reach: 0.7, // share of the current range, including the lens and supernatural darkness
    oil: { gain: 0.72, reach: 0.95 }, // and both while a special oil burns in it (2026-12-28): it lights a room as far as what it does there
    ease: 4, // per second, across thresholds and between pools of light
  },
  court: 0.45, // and in the open, in a horror's court, where that court's great lights light the way (2026-12-27: it burnt whole on top of them, and the ground at the investigator's feet outshone the horror)
  range: 8.5, // metres: the light fades smoothly to nothing here (no hard edge) (round 58: 11)
  decay: 0.12, // inverse-square falloff, per m², so the pool is brightest at the player
  facing: 0.5, // weight of N·L: surfaces turned away keep 1 - facing of the light
  self: 0.45, // the investigator's share of it (of a character's): it hangs at their hip, well below the face...
  selfMax: 1, // ...and nothing lights them past this (their lit colour's brightest channel), so the flame they carry always outshines them (playtest round 5)
  height: 0.9, // metres above the player's feet: it hangs at the belt...
  forward: 0.25, // ...ahead of the player...
  side: 0.3, // ...and to their left, so the pool is brightest on that side
};

/** The player character (spec §3B). Speeds in m/s, turn rates in rad/s. */
export const PLAYER = {
  hp: 160,
  poise: 60, // the stagger budget: a blow's poise is the attack's times the creature's damage, so 30 let two bites stagger (round 46: 60)
  stamina: 100,
  radius: 0.4, // capsule
  height: 1.8,
  aimHeight: 1.3, // where lock-on and shots aim
  eyeHeight: 1.6, // line-of-sight origin
  walkSpeed: 4.2,
  sprintSpeed: 6.4,
  guardSpeed: 2.2,
  turnRate: 12,
  dodgeTapFrames: 14, // dodge button: released sooner = roll/backstep, held longer = sprint
  pickupRadius: 1.2, // touching an Echo drop recovers it
  staggerRespite: 90, // frames from a stagger in which no blow staggers them again: the stagger's 34, then time to roll away (round 12)
};

export const STAMINA = {
  regen: 32, // per second at the start; Endurance adds to it, but a new investigator can recover between boss attacks
  regenDelay: 48, // frames after actions: outlasts a full roll, so repeated dodges cannot refund their next attempt
  guardDelay: 24, // minimum frames after a blocked hit; a longer action delay still applies, and a broken guard cannot recover
  guardCost: 0.5, // share of a blocked blow's guard damage paid in stamina: a single wave leaves room to dodge and counter
  guardRegen: 0.35, // recover at the pre-round-48 share while guarding; lower the guard to recover fully
  sprintDelay: 18, // frames of no regen once a sprint ends (round 48: the run's own drain is its cost, and the action's 48 left one who ran to the foe with an empty bar waiting nearly a second)
  sprintDrain: 14, // per second: repositioning leaves more of the bar for the fight
  sprintResume: 25, // a run that empties the bar leaves them winded: no run again, the button held or not, until the bar is back to this (2026-12-11: held on, it ran a frame each time the bar stirred and the bar never filled)
};

export const COMBAT = {
  bufferMs: 250, // input buffer window: one queued action (was 150: a press early in a swing was gone before it could cut in; playtest round 7)
  comboGrace: 8, // frames after an attack ends in which the next press still continues its chain
  evadeAfter: 3, // frames after a blow lands (or a shot leaves) from which a dodge may cut the rest short (before its cancel frame)
  assist: { range: 3.6, arcDeg: 70 }, // without a lock, a blow or a shot turns to the nearest foe this close and this far off its line
  guardArcDeg: 180, // block and parry stop hits from anywhere in front (was 120: blows from the flank went through; playtest round 7)
  riposte: 1.15, // a modest bonus for the next melee hit after a parry or interrupt, or a precise heavy backstab
  backstab: { arcDeg: 40, height: 2.9 }, // only a heavy attack within this narrow rear arc of a foe no taller than this earns the bonus
  poiseReset: 120, // frames without poise damage before poise refills
  dummyReset: 180, // frames without damage before the immortal training dummy heals
  muzzleHeight: 1.35,
  shotRadius: 0.2, // revolver bullet radius for the hit test
  limb: 2.5, // metres: a blow reaching further sweeps all it passes over, from the body out (round 19: a colossus's tentacle swept over one who stood close in)
  knee: 0.25, // metres over the ground the attacker stands on: a blow over what lies low is brought down no lower
  foot: 0.5, // metres: a hurt capsule's lower cap is centred no higher than this, so a wide body stands on a flat foot and is struck along its whole base (round 24: a colossus's was a sphere touching the ground at a point, and no blade reached it)
};

/** Sanity & Insight (spec §3A). Band arrays run Lucid, Uneasy, Fractured, Unmoored. */
export const SANITY = {
  max: 100,
  bands: [70, 40, 15], // floors of Lucid, Uneasy, Fractured; below the last is Unmoored
  hysteresis: 3, // a band falls at its floor but climbs back only this many points past it
  jolt: 1.5, // a loss this large at once is felt: announced as SanityLost, so the bar jolts and it is heard
  auraNear: 3, // metres beyond a creature's body where its aura is at full strength...
  auraFar: 12, // ...fading to nothing here
  auraStack: 0.35, // the strongest aura weighs whole, each of the rest this share (round 17: a pack of rats drained a mind in minutes)
  auraScale: 0.1, // passive dread should build over a fight: the strongest boss drains 1/s, rather than 10/s
  // How much of a creature's listed sanity numbers weigh on the mind, by its tier (round 58: "standard enemies and certain bosses inflict minimal
  // sanity loss". The great horrors and the gods were weighed right, at the old halves and wholes; the small and the middling were not: a deep one's
  // blow took one point, and a named horror's fight of forty seconds, with first sight, some twenty):
  weigh: {
    aura: { lesser: 1, greater: 1.5, named: 1.6, great_old_one: 1, outer_god: 1, ally: 1 } as Readonly<Record<Tier, number>>, // the passive dread (was 0.6 for the vermin, 1 for the rest)
    blow: { lesser: 0.9, greater: 0.8, named: 0.85, great_old_one: 0.5, outer_god: 0.5, ally: 0.5 } as Readonly<Record<Tier, number>>, // landed blows, roars and gazes (was a half of all)
  },
  sightRange: 30, // metres: first sight needs a creature this close, in line of sight...
  sightCone: 50, // ...and within this many degrees of the camera's forward
  firstSight: { lesser: 0, greater: 6, named: 9, great_old_one: 13, outer_god: 15, ally: 0 }, // sanity lost on first sight, by tier (round 58: was 0, 4, 6, 10, 12)...
  muffled: 0.35, // share of a roar's toll that carries through a wall (round 12: whole, from 12 m)
  together: 240, // ...but of those first seen within this many frames of each other, only the greatest (round 12)
  cries: 45, // seconds a cry or a gaze is held to have to do with a mind that is broken now (the word after a death: deathNotes.ts)...
  cryLeast: 3, // ...and points it must have taken in them: a roar's edge, or one muffled by a wall, is not what broke anybody
  volley: 75, // frames in which landed blows take the mind once: the greatest of them (a barrage's bolts, a swarm's bites; round 12)
  dealt: [1, 0.95, 0.9, 0.85], // damage multipliers by band: a failing mind hits weaker at every band below Lucid, and Unmoored can barely lift its arm (2026-11-28: Uneasy and Fractured hit harder, 1.1 and 1.2)
  taken: [1, 1.1, 1.25, 1.35], // ...and is hit harder (round 23: Unmoored took 1.5, and now suffers more besides, so a little less of it here)
  // What being Unmoored does to the body besides (round 23; kept modest, the game is hard enough):
  unmoored: {
    stamina: 0.65, // stamina comes back at this share of its pace...
    bleed: 0.0025, // ...and the body wears away by this share of full health a second (never to death; a shot of Reagent holds it off, as it does a pool's tick)
  },
  // The mind mends by itself while it is not in a fight (round 22): a real blow struck or taken, or a foe hunting them, holds it off; swinging at the air does not. Sanity regained a second in the dark, and standing at a lamp, fire or torch (not the Elder Signs' glow, an Echo's or the lantern's own).
  mend: {
    rate: 0.08, // in the dark: five points a minute, a full mind in twenty (round 58: 0.25, so that a dungeon's every wound was healed by the walk to its next room; the lamps are where the mind is mended now)
    clinging: 0.3, // ...but Unmoored it takes hold again faster, so that the way back to Fractured, where the lantern kindles, is a minute at worst and no trap (round 58)
    lit: 1.2, // in the light of a lamp: a dose of Laudanum's worth in thirty seconds (round 58: 1.6)
    delay: 8, // seconds after the last real blow before it begins (round 58: 6)
    foes: 45, // metres: a hunting foe this close is a fight (aggro)
    reach: 0.6, // the share of a light's range (LIGHTS.kinds) its mending reaches; it falls off as 1 − distance/reach, to this power
    curve: 1.3,
    light: { lamp: 1, fire: 1, torch: 0.85, window: 0.4, sigil: 0, ship: 0, moon: 0 } as Readonly<Record<'lamp' | 'window' | 'fire' | 'torch' | 'sigil' | 'ship' | 'moon', number>>, // how much of the mending each kind of light gives at its foot: the Elder Signs' violet light none
  },
};

/** The investigator's sanity tonic, refilled at the Elder Sign. */
export const LAUDANUM = {
  doses: 2, // at the start; each Draught (UPGRADES) adds one, so four at the most (2026-12-29, asked: "laudaum should be from 2-4 max"; it was three, and five at the most)
  sanity: 35, // a third of the full sanity meter restored per dose (round 58: a half)
  steady: 10, // seconds after a swallow in which auras, blows, roars, gazes and the void take no sanity (round 58: 20)
  // (2026-11-29, asked: "remove the laudanum intake debuff period and just make it replenish a fixed amount": round 58's dulling, a dose taken within a minute of
  // others restoring 40% less for each, to 30%, is gone; every swallow restores `sanity`.)
};

/** Insight upgrades (spec §3A): insight per level, the most levels, and what each level adds. The body's strength is bought with Echoes (LEVELS). */
export const UPGRADES: Record<'resolve' | 'draught', { cost: number; max: number; resist?: number; doses?: number }> = {
  resolve: { cost: 2, max: 4, resist: 0.15 }, // every sanity loss shrinks by this fraction per level
  draught: { cost: 3, max: 2, doses: 1 }, // one more dose of Laudanum carried per level
};
export type UpgradeId = keyof typeof UPGRADES;

/**
 * Insight no upgrade or passage asks for (round 61: a whole run brings some 170 of it, the Mind's upgrades cost 14 and no hidden passage
 * wants more than 3): what is held beyond that can be offered at an Elder Sign for Echoes, this many for each point; `hintAt` points of it
 * is when the Field Guide says so (systems/insight.ts `surplusInsight`).
 */
export const LORE = { echoes: 200, hintAt: 5 };

/** Hallucinations (spec §3A, Unmoored only). Times in frames. */
export const HALLUCINATIONS = {
  max: 3, // at once
  onset: 120, // after sanity becomes Unmoored, before the first
  interval: [240, 480] as const, // between apparitions
  distance: [6, 9] as const, // metres from the player...
  spread: 120, // ...within this many degrees of straight behind the camera
  life: 1800, // before one fades by itself
  sanity: 5, // sanity lost per landed blow (they deal no damage)
};

export const LOCK = {
  range: 25, // metres, with line of sight
  breakRange: 27, // a held lock breaks beyond this (2 m hysteresis)
  angleWeight: 12, // score = distance + angleWeight × |angle from camera forward| (metres per radian)
  graceFrames: 30, // frames out of sight before the lock breaks
};

/** Third-person camera: orbits a pivot above the player and pulls in on collision. */
export const CAMERA = {
  pivotHeight: 1.7,
  distance: 5.6, // round 32: was 4.2: the investigator stands about a quarter of the picture's height, the land about them seen
  shoulder: 0.45, // metres the boom hangs to the right of the player, so a lock target is not hidden behind them
  margin: 0.3, // keeps the lens this far off walls
  post: 0.18, // ...and this far off a porch's post or a portico's column, which it looks past (what the corners of its near plane need)
  clearance: 0.25, // metres above the ground
  overWater: 0.18, // metres above whatever water lies there: from under a flood's sheet everything above it is seen through it (2027-01-02)
  pitch: 0.25, // rad, positive looks down
  pitchMin: -0.35,
  pitchMax: 1.05,
  easeOut: 4, // m/s the boom grows back after a pull-in
  follow: 7, // 1/s: how fast the camera swings toward the lock target (or recentres)
  lockPitch: 0.15,
  talkTurn: 0.5, // radians the camera turns left of the one talking, so they stand clear of the investigator, on the right (round 12)
  doorTurn: 0.32, // radians it turns from a lit door toward its window while the one behind it talks: the lantern is on one side of the investigator then, and the window on the other (2026-12-28)
  lockLift: 0.5, // metres: looks further down on close lock targets, to see them over the player...
  lockPitchMax: 0.8, // ...but never more steeply than this: a short foe close in is seen through the dithered investigator instead (round 12)
  recenterFrames: 20, // lock pressed with no target: swing behind the player
  near: 6.5, // metres: where the world's distortion is centred and the sounds are heard from, at most this far from the investigator along the boom (a long Cinematic boom, round 77; the classic boom is shorter)
};

export const INPUT = {
  deadzone: 0.2, // gamepad sticks
  padHoldFrames: 16, // steps a pad's button that is two acts is down before it is the second (core/tapHold.ts)
  mouseSensitivity: 0.0025, // rad per pixel
  lockGuardMoves: 3, // nonzero reports after a lock change, however long the mouse lay still
  lockWarpPixels: 96, // a single jump of this size during those first reports is a probable cursor recenter
  lockSettleMs: 250, // milliseconds after the browser grants the mouse in which its movement is not read (round 60: the first movement reported with a fresh lock can be the cursor's jump to the middle, which turned the camera to another view)
  lockAskMs: 250, // milliseconds after the mouse is asked for, before it is granted, in which its movement is not read (round 91: a move reported between the ask and the grant, such as the cursor's warp to the middle, is no look; a refusal ends the wait at once, and with neither a grant nor a refusal the hand is read again once this has passed)
  stickLookSpeed: 3.2, // rad/s at full deflection
  keyLookSpeed: 2.4, // rad/s (arrow keys)
  flickPixels: 60, // mouse flick that switches lock target
  flickDecay: 0.8, // per step
  flickCooldown: 12, // steps between flick switches
  stickFlick: 0.7, // right-stick flick threshold...
  stickRearm: 0.35, // ...and the level it must return under before the next flick
};

/** Hit feedback and figure animation in the renderer. */
export const FEEDBACK = {
  flashSeconds: 0.12, // a struck figure flashes...
  flashLevel: 0.7, // ...this much toward full-bright
  flinchSeconds: 0.25,
  tracerSeconds: 0.07, // revolver tracer
  shakeMetres: 0.07, // jitter during hitstop
  strideEase: 14, // per second: how quickly a figure's stride takes up its ground speed (render/gait.ts)
  echoGlowHeight: 0.6, // light above an Echo drop
  revealSeconds: 0.5, // hidden-layer geometry flickers this long as it comes and goes
  bowSeconds: 0.3, // a colossus's stoop: its first pose (the bow) shows this long, then its last (the hold) until the stoop ends
  midSeconds: 0.1, // ...with the in-between pose before the bow, where it has one
  riseSeconds: 0.18, // ...and again, as it stands up, before its idle
};

/** The open world (spec §3D). Distances in metres. */
export const WORLD = {
  seed: 1926,
  chunk: 64, // streaming grid
  regionChunks: 8, // a region tile is 8 × 8 chunks (512 m)
  load: 2, // chunks within this Chebyshev radius of the player's are loaded (5 × 5)...
  keep: 3, // ...and unloaded beyond this one (7 × 7)
  sliceMs: 2, // chunk generation budget per rendered frame
  maxActive: 96, // creatures alive at once (the AI budget; 60 until 2026-12-29: the busiest 5 × 5 chunks ask for 87, old Providence's, and 27 more of them cost a step 0.2 to 0.4 ms of its 16.7: docs/LEVEL_DESIGN.md, "The open ground")
  snap: 4, // dungeon cells and origins align to this grid...
  meshCell: 1, // ...and so does the terrain mesh, whose vertices keep the lantern's vertex-lit pool round
  blend: 32, // neighbouring regions' terrain blends across this band
  seaLevel: -2,
  seaFloor: -9,
  discover: 6, // an Elder Sign is found this close
  reach: 3.2, // pass a gate or talk with someone this close
  signReach: 5.2, // rest at an Elder Sign this close: the point they rise at (4.75 m out) is within it (playtest round 12)
  faceWeight: 2, // E takes what the investigator faces: a thing straight behind them seems (1 + this) times as far
  gateArrive: 7.2, // those coming through a gate stand this far out from it: the camera behind them clears it, and its E is out of reach
  restFoes: 18, // no resting while a foe hunts the investigator within this distance
  signClear: 30, // no foe that returns on a rest has its post nearer an Elder Sign than this (else a rest and a kill would farm Echoes)
  saveSeconds: 20, // autosave interval (also on rest, travel, death and leaving the page)
};

/** The legacy-dungeon kit (spec §3D): corridor, hall, stair, pit, bridge, well. */
export const DUNGEON = {
  cell: 16, // metres per room cell (a wide hall is 3 × 3 cells)
  wall: 1, // thickness
  relief: 0.18, // depth reserved on each wall face for posts, courses and timber braces
  seatRoom: 3, // metres of floor the fight's ring keeps past a boss seated off its room's middle (2026-12-14, the Whisperer's corner: room before and beside its chair)
  height: 6, // walls rise this far above the higher floor
  door: 3.2, // doorway width...
  lintel: 3.4, // ...and height
  lane: 4, // walkable width of corridors
  stairLane: 6,
  ledge: 3.5, // walkable rim around a pit or at the ends of a bridge
  deck: 2.4, // bridge width
  well: 2.4, // shaft radius
  chasm: 12, // depth of pits, chasms and wells
  rim: 0.45, // chasm edges stop feet but not eyes
};

export * from './bossTuning';
export * from './levelTuning';
export * from './fxTuning';
export * from './lifeTuning';
export * from './playTuning';
export * from './slumberTuning';
export * from './coopTuning';
export * from './rainTuning';

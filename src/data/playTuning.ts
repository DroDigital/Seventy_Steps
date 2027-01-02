/**
 * Tunable numbers for play feel and presentation (re-exported by tuning.ts): the look test's orbit,
 * audio, the settings menu, consumables, hit feedback, overhead health bars and particles.
 */

import type { PunishBand } from './bossPunish';
import { LANGS } from './lang';
import type { Tier } from './schema';
import { OUTER_DARK } from './regions';
import type { Ramp, Vec3 } from './tuning';

/** Debug orbit camera of the Phase 0 look-test scene. */
export const ORBIT = {
  target: [0, 2.2, 0] as Vec3,
  radius: [9, 34] as Ramp, // auto-orbit breathes between these (metres)
  radiusPeriod: 45, // seconds
  yawSpeed: 0.07, // rad/s
  pitch: 0.18, // rad
  pitchMin: -0.05,
  pitchMax: 1.2,
  dragSensitivity: 0.005, // rad per pixel
  zoomSensitivity: 0.001, // per wheel delta unit
  zoomMin: 0.3,
  zoomMax: 2.5,
  minHeightAboveGround: 1.5,
};

/** Procedural audio (Phase 6): the recipes are data/sounds.ts and data/voices.ts. Times in seconds. */
export const AUDIO = {
  fade: 4, // a region's drone crossfades into the next over this long...
  bossFade: 2, // ...and a boss fight's bed swells in and out over this
  swellHz: 0.06, // drones breathe this slowly...
  swell: 0.3, // ...by this share of their level
  polyphony: 36, // one-shot sounds at once; more are dropped (2026-12-28: it was 24, before a blow was four sounds)
  reserve: 12, // ...and so many more kept for what must be heard whatever else sounds: a blow, a shot, a foe's warning
  near: 3, // metres: sounds are whole this close, fading to nothing at their range
  eventRange: 40, // the range of event stingers (blows, shots) away from the investigator
  callGap: 2.5, // a creature calls at most this often, even when it turns on the investigator
  pan: 0.8, // the widest stereo placement
  speech: 1.5, // the spoken lines' make-up gain: a recording's speech averages some −20 dB below full scale, about 10 dB over the bed, and the bus joins before the limiter
  muffle: [16000, 2400] as readonly [number, number], // near death the world's sound dulls: the low-pass on it (Hz), at the line and at death's door (the heart itself is low, and stays)
  whisper: { from: 0.6, every: [22, 9] as readonly [number, number], gain: [0.22, 0.45] as readonly [number, number] }, // a failing mind hears a whisper at one ear (round 22): from this stress on, every so many seconds (the slow end at that stress, the quick at madness), this loud; nothing else is added to the sound
};

/** What the creatures' throats and bodies give out (2026-12-25: render/audio/creatureVoices.ts). Frames where it says so, else seconds. */
export const CREATURE_VOICE = {
  throat: 0.045, // how far one body's voice is higher or lower than its kind's, as a share of the rate
  hurt: { chance: 0.75, gap: 48, gain: 0.85 }, // struck, it cries this often, and not within so many frames of its last cry
  effort: { lead: 10, chance: 0.5, gap: 90, gain: 0.8 }, // it strikes with a cry this often, so many frames before the blow lands
  loop: {
    most: 4, // bodies heard at once: the nearest...
    alike: 2, // ...and no more than these of one kind
    range: [11, 28] as readonly [number, number], // metres one carries: the least, and the most
    wider: 9, // metres more for each metre of its girth
    roused: { gain: 1.35, rate: 1.05 }, // hunting: louder and quicker
    follow: 0.12, // a time constant: how quickly its level and place are followed
    fade: 0.2, // a time constant: how it is let go
  },
  look: 1, // the kinds that are about are looked over this often, to fetch their recordings...
  forget: 80, // ...which are let go when none of the kind has been about for so long
} as const;

/** The title's theme (render/audio/music.ts; playtest rounds 5 and 6). Times in seconds. */
export const THEME = {
  from: 3.3, // where the track first swells: its first three seconds are a near-silent lead-in (the first hit lands at 3.85)
  fadeIn: 0.4, // so starting mid-phrase does not click
  sink: 7, // spawning in, it sinks away over this long: an equal-power fade...
  sinkTo: 280, // ...under a low-pass closing to this (Hz), as the world's ambience rises beneath it (AUDIO.fade)
  wait: 4, // the title opens by itself after this long if the theme has neither sounded nor been refused (a slow line)
  wake: 0.35, // seconds it gives WebAudio to start running once the theme may play, before it counts as refused (round 20)
  hit: 3.85, // where the first hit lands (playtest round 9)
  pulse: { every: 7.273, last: 27 }, // its great hits come every second bar, 66 beats a minute from the first to the last (2026-12-30, measured: 3.6365 s a bar over 52 of them), and so many of them have come when the ending rings out: what hangs behind the title beats with them (render/deep/score.ts)
  overlap: 3.6, // looping, each pass gives way to the next over this long: the ending's decay fades out as the lead-in, from `hit − overlap`, fades in, and the first hit lands as it ends (round 22, themeLoop.ts)
  trim: 0.25, // the last of the file, its encoder's padding, is left out of the crossfade
  prepare: 30, // the whole track is decoded this long before its ending, for the crossfade to play from (never, if the title is left sooner)
  leap: [1.1, 3.2] as const, // where a pass not yet decoded leaps, as a last resort (round 9): from this long before the end, where the ending has decayed to about −20 dB, back to here, where the lead-in has swelled to the same
};

/** Boss music (playtest round 4, render/audio/bossMusic.ts; the scores are data/music.ts). Times in seconds. */
export const MUSIC = {
  level: 0.45, // the music's share of the drones' bus (offline renders: it sits under the blows' stingers)
  fadeIn: 2.5,
  fadeOut: 3.5,
  ahead: 0.25, // notes are scheduled this far ahead on the audio clock
};

/** Extra resolution scales offered only after opening the optional higher resolutions and their immersion warning. */
export const HIGH_RESOLUTIONS = [2.4] as const; // 960 × 540 (twice over on a 1080p screen; 800 × 450 is a standard step, 640 × 360 the default)

/** The old 85% brightness is the new 100% baseline. */
export const BRIGHTNESS_BASE = 0.85;
export const brightnessGamma = (brightness: number): number => 1 / (BRIGHTNESS_BASE * brightness);

/** The settings menu (Phase 6): [min, standard max, step, default]. */
export const SETTINGS = {
  fxCap: [0, 1, 0.05, 1], // caps every sanity effect (accessibility); the default is FX.capDefault's
  sensitivity: [0.25, 3, 0.05, 1], // look speed: mouse, stick and arrows
  invertY: [0, 1, 1, 0], // 1: up looks down (round 12)
  resolution: [0.8, 2, 0.4, 1.6], // internal resolution, × RENDER's 400 × 225, in steps of 160 × 90: 320 × 180, 480 × 270, 640 × 360, the default, and 800 × 450 (2026-11-03, asked: 640 × 360 again, as in round 56, which a 720p, 1080p, 1440p and 4K screen each holds a whole number of times over, 2, 3, 4 and 6; round 58 had made it 800 × 450, which is 1.6, 2.4, 3.2 and 4.8 times over on them; even pixels draw every pixel the same size at either)
  brightness: [0.9, 1.9, 0.05, 1], // 100% is the old 85% look; higher values lift the dark
  font: [0, 2, 1, 0], // 0: Vollkorn (2026-12-23); 1: IM Fell English, the default before; 2: EB Garamond (ui/hudKit.ts `FACES`)
  uiScale: [0.75, 1.5, 0.05, 1], // × the scale the window's height gives (ui/uiScale.ts; round 12)
  relief: [0, 1, 1, 1], // 2026-12-20: 0: the textures show no surface relief to the lantern and the lamps (render/reliefAtlas.ts; docs/SURFACE_MAPS.md), the frame as it was before it
  shake: [0, 1, 0.25, 1], // the camera's jolts when struck and at hitstop (round 12)
  rumble: [0, 1, 0.25, 1], // the controller's rumble (2026-11-03: render/rumbleFx.ts); 0: the motors are never driven
  captions: [0.8, 1.6, 0.1, 1], // the size of what is said aloud and shown: cutscene lines, a talk, what is overheard (round 47)
  captionBack: [0, 1, 1, 0], // 1: a dark band behind them
  gore: [0, 1, 1, 1], // 0: no blade cuts a creature apart and nothing bleeds (round 113: render/gore.ts, render/blood.ts); a creature dies as it did before
  flashes: [0, 1, 0.25, 1], // lightning's brightness; below 1 its strobe softens into one swell (photosensitivity)
  camera: [0, 1, 1, 0], // 0 over the shoulder, called Default; 1 Classic (older saved values are migrated in ui/settings.ts)
  minimap: [0, 1, 1, 0], // 0: the minimap turns with the camera, what lies ahead up; 1: north up, the investigator's arrow turning instead (a first public playthrough: "I don't know anyone who likes spinning maps")
  controlTips: [0, 1, 1, 1], // 0: the first steps' controls are not written on the screen as each is first needed (round 102: ui/firstSteps.ts)
  devRevealed: [0, 1, 1, 0], // 1: the developer options are shown in Settings › Play (revealed and hidden again by Ctrl+Alt+Shift+D: ui/devReveal.ts); never drawn as a slider
  devConsole: [0, 1, 1, 0], // 1: < (or D-pad Right twice) opens the developer console (ui/developerConsole.ts); only while devRevealed
  padSwap: [0, 1, 1, 0], // 1: the pad's A and B are read the other way round (round 45: a pad that reports them swapped; Settings › Controls)
  heSpeaks: [0, 2, 1, 0], // how often what the thing in the sky has left speaks (2027-01-02; docs/OUTSIDENESS.md 6.4): 0 as written, 1 seldom, 2 only after the three steps
  misleads: [0, 2, 1, 0], // what is a little wrong: 0 as it comes, 1 in browner ink from the first, 2 never
  reducedMotion: [0, 1, 1, 0], // 1: the one switch for a calmer picture: no camera jolt, lightning at its softest, the dream's effects at their gentlest (2026-12-08: the system's own "reduce motion" reached the menus only); a settings entry that never had it takes the system's
  runLatch: [0, 1, 1, 0], // 0: hold the dodge button to run; 1: a hold sets the run off and it goes on without holding (2026-12-08: a hand that cannot hold a button could not run)
  // The sound's levels (round 61, asked with a picture of Settings › Sound: all five at 100%; round 60 had 0.5, 0.5, 1, 0.45 and 0.55, the best mix a
  // player had found, and before it the volume was 0.7 and the others 1)
  volume: [0, 1, 0.05, 1], // everything
  music: [0, 1, 0.05, 1], // the title's theme, the realms' tracks and the boss scores (round 12)
  sfx: [0, 1, 0.05, 1], // blows, steps, the world's sounds
  ambience: [0, 1, 0.05, 1], // the drones and the recorded ambience
  speech: [0, 1, 0.05, 1], // the people's and the horrors' spoken lines (the voices)
  language: [0, LANGS.length - 1, 1, 0], // its place in data/lang (round 46); a first launch takes the browser's
} satisfies Record<string, readonly [number, number, number, number]>;

/**
 * How hard the dream is (round 38), chosen once, when a new dream begins, and never after (it is kept in the save and carried into
 * a second journey): the weight on every enemy's blow. Health, Echoes and everything else are the same at every difficulty.
 */
export const DIFFICULTIES = {
  light: { name: 'Light Slumber', foe: 0.6, note: 'For the story and the dream\u2019s places. Its creatures strike gently; everything else is as it is.' },
  deep: { name: 'Deep Slumber', foe: 1, note: 'The dream as it was made.' },
  nightmare: { name: 'Nightmare', foe: 1.5, note: 'The dream’s creatures deal 50% more damage. For those who have died here before.' },
} as const;
export type DifficultyId = keyof typeof DIFFICULTIES;
export const DIFFICULTY_IDS = Object.keys(DIFFICULTIES) as DifficultyId[];
export const DEFAULT_DIFFICULTY: DifficultyId = 'deep';
export const isDifficulty = (v: unknown): v is DifficultyId => typeof v === 'string' && Object.hasOwn(DIFFICULTIES, v);

/**
 * The UI's scale (ui/uiScale.ts): 1 at a window this tall, and never below or above these. The HUD alone goes lower: its corners need `hudAcross` pixels between them, so on a picture
 * narrower than that (a phone held upright, a small window with the interface set large) it is drawn smaller; under `hudNarrow` its parts are set closer (ui/hudCss.ts).
 */
export const UI = { baseHeight: 720, least: 1, most: 2.5, hudAcross: 640, hudNarrow: 940 };
/** A first launch on a Steam Deck (round 47): its 1280 × 800 seven inches show the picture at 720 lines, the UI at ×1; larger text and captions. */
export const DECK = { uiScale: 1.15, captions: 1.2 };

/**
 * Levels bought with Echoes at an Elder Sign (playtest round 4): what one level of each attribute adds, and the most levels. 2027-01-02: forty of each,
 * for thirty: with the people who wait at the places and their quests, whoever does all the world asks had bought the last of ninety before the last
 * lands, and no Echoes were worth anything to them from then on, on that journey or the ones after. In a horror's fight what is past its standing
 * counts for next to nothing (`MEASURE`), so these ten more are for the road.
 */
export const LEVELS: Record<'vigour' | 'endurance' | 'might', { max: number; hp?: number; stamina?: number; regen?: number; damage?: number; knee?: number; past?: number }> = {
  vigour: { max: 40, hp: 16 },
  endurance: { max: 40, stamina: 8, regen: 0.8 }, // a bigger bar, and stamina regained faster (per second)
  might: { max: 40, damage: 0.04, knee: 18, past: 0.02 }, // (2026-11-01: past the knee, the Might every boss's expected standing stays within, a level gives half: the cap's blows are x1.96, not x2.2) // share added to the investigator's blows and shots
};
export type LevelId = keyof typeof LEVELS;

/**
 * What one has past a horror's standing counts less and less in its fight (systems/measure.ts; docs/REBALANCE.md, rule 5): however much more
 * health, force or breath they have, it is never worth more than the share its ring gives there (`past`); and each dose past the standing's own heals
 * `dose` of the last. `lift`: the share made up of whatever they lack of the standing.
 * 2026-12-27 (asked: less of a wall to one who comes early, and less "damage penalty" on one who comes late; before, no lift, and 0.08, 0.06 and 0.06 at
 * every horror): what one has bought past it counts for most in the first hours, for a horror left behind is there to be outgrown, and for less the
 * further on, for the last are met with nearly everything bought by whoever has done all the world asks, and are to stay the hardest.
 */
export const MEASURE = {
  lift: 0.6,
  dose: 0.35,
  past: {
    first: { health: 0.12, force: 0.3, breath: 0.1 },
    middle: { health: 0.1, force: 0.22, breath: 0.08 },
    deep: { health: 0.08, force: 0.18, breath: 0.06 },
    last: { health: 0.08, force: 0.14, breath: 0.06 },
  } satisfies Readonly<Record<PunishBand, Readonly<Record<'health' | 'force' | 'breath', number>>>>,
  again: 0.4, // on a later journey, the share of `past` that still counts: whoever comes back is past the first of them all, and none is to fall to blows struck without dodging there
};

/** Boss damage per level bought at a horror's standing (data/bossStanding.ts); never the investigator's own levels (2026-11-29). */
export const BOSS_LEVEL_SCALING = { damage: 0.003 };

/**
 * Echoes an attribute's next level costs: base + step·k + curve·k², k being the levels of that attribute bought so far.
 * Round 60's curve (200 + 60n + 4.5n²) was over every level bought, so a level of Vigour made the next Might dearer;
 * 2026-11-29 (asked: "all get more expensive when you level any stat"): each attribute climbs its own curve, fitted so
 * the balance model's build (two Vigour, two Might, one Endurance) stands at every horror with its Vigour and Might as
 * high as before or a level or two higher, never lower; a third attribute's first levels stay cheap at any level.
 */
export const LEVEL_COST = { base: 200, step: 150, curve: 28 };

/**
 * What a kill pays (2026-12-28; the author, 2026-12-27: "Increasing soul acquisition from enemies is also recommended"). A creature's
 * data name the Echoes it carries (`drops.echoes`): the balance model, the bestiary and the dungeons' hoards go by those. What is paid
 * for killing an ordinary one is those times `foe`, to the nearest `step`. A horror pays what it carries, but never less than `worth`
 * of the next level of one who meets it where it stands (systems/bounty.ts): the optional ones met late had been worth a third of a
 * level (the Terrible Old Man carries 1,500 where a level costs 4,500).
 */
export const ECHOES = { foe: 1.4, worth: 1, step: 5 } as const;

/** Reinforcing a weapon at an Elder Sign (round 12): the most levels, the share each adds to its blows, and the star-stones each level costs. */
export const REINFORCE = { max: 10, damage: 0.2, cost: [1, 1, 2, 2, 3] as readonly number[], past: 0.1, moveEchoes: 600, moveShard: 3 };
// (2026-11-29, asked: "make it possible to upgrade weapons to +10, but after +5 you need a special item for every level up to +10 which you can find on '?' locations"): the first
// five levels take `cost` star-stones each and add `damage`; the sixth to the tenth take one shard of the Shining Trapezohedron each (data/pois.ts `shard`: one lies in the chest of
// fifteen of the land's secrets) and add `past`, so +5 is x2 and +10 x2.5. A level past the fifth moved between weapons is priced as `moveShard` star-stones' worth of Echoes.
// `moveEchoes` (round 61): moving a level from one weapon to another is not free: each level moved costs this many Echoes for each star-stone it would cost to set in afresh in the weapon it goes to (so 600 for the first level, 1800 for the fifth, 5400 to move five into a bare weapon). Stones set directly into the other weapon cost no Echoes, and the stones a boss leaves are there to be set, not shuffled.

/** NG+7 is the final scaling rung. Regional health/damage curves live in ngPlusTuning.ts; rewards share the same ceiling. */
export const NEW_GAME_PLUS = { echoes: 0.5, most: 7 };

/** Flasks of lamp oil (round 12): the most carried. What one does is its move (data/moves.ts `throw`). */
export const OIL = { carry: 5 };

/**
 * The revolver (round 22: it had no limit, seven damage and twenty-two metres, and was spammed from
 * afar). A cylinder of six and spare rounds carried, found in caches and boxes or bought from the
 * merchants; a shot (its damage is the move's, data/moves.ts `shoot`) is whole up close and falls away with
 * distance in damage and in aim, so it hits what stands near, and far off only by luck, the small foes
 * least of all. Levels set into it at an Elder Sign, in star-stones, put that fall-off further off.
 */
export const GUN = {
  chamber: 6, // rounds the cylinder holds
  carry: 0, // spare rounds carried beyond a full cylinder: none, six shots in all (2026-12-31, asked: "it should start at max 6 (so one magazine) and up to 18 with the 2 keepsakes"; it was 18). The Sexton's Cartridge Belt and Johansen's pouch add six each (data/keepsakes.ts). What is loaded and what is spare are counted together (gun.ts `leadHeld`)
  start: 0, // spare rounds a new investigator carries (the cylinder starts full; it was 12)
  box: 6, // rounds in a box bought
  find: 4, // rounds in a box lying about the open world...
  cache: 4, // ...and in each dungeon's caches
  reach: { near: 3, far: 18, floor: 0.25, curve: 1.3 }, // damage: whole to `near` metres, then falling to `floor` of it at `far`, by this power of the way there (1 is evenly; more, sooner). (2026-12-27, asked: more damage. It was 0.12 at fifteen metres, by 1.6: half gone at seven)
  scatter: { base: 0.6, perMetre: 0.9 }, // aim: the cone the bullet may stray in, in degrees, `base` up to `near` metres and the more for each metre past it
  keen: { chance: 0.1, weight: 1.5 }, // its critical strikes (systems/keen.ts)
  silver: { carry: 6, weight: 1.6, horror: 0.5, worth: 50 }, // (2026-12-27, asked) silver rounds: the most that are carried, those in the cylinder counted, whatever keepsakes are held (2026-12-31, asked: "always only 1 magazine of 6"; it was 12); what one weighs on those the bestiary says silver hurts (on anything else it does what lead does), and the share of what that adds that counts on a horror; the Echoes paid for each one given that there is no room for
  level: { max: 5, damage: 0.15, reach: 1.5, scatter: 0.1, cost: [1, 1, 2, 2, 3] as readonly number[] }, // each level set in: its share of damage, the metres it puts `near` and `far` off, its share less scatter; the star-stones each costs
};

/** Critical strikes (2026-12-27, asked; systems/keen.ts; how often and how hard is each weapon's own, data/weapons.ts `keen`). */
export const KEEN = {
  horror: 0.5, // the share of what a critical strike adds that counts on a horror: its fight is not a throw of the dice
  hitstop: 2, // frames more a blow that is one hangs where it lands
};

/** Star-stones a boss or optional boss leaves when it falls for good, by tier (round 12). */
export const STAR_STONES: Partial<Record<Tier, number>> = { greater: 1, named: 1, great_old_one: 2, outer_god: 3 };

export interface SkyDef {
  moon: number; // the moon's radius, radians (0: none)
  stars: number; // their density
  clouds: number; // cover
  haze: number; // the horizon's moonlit glow
  milky: number; // the Milky Way's strength (round 34)
  aurora: number; // curtains of cold light low in the north (round 34)
  meteors: number; // falling stars: how many of the turns that come every eleven seconds have one (round 34)
}

/** The night sky over each realm (playtest round 4, render/sky.ts). */
export const SKY = {
  base: { moon: 0.034, stars: 1, clouds: 0.5, haze: 1, milky: 0.8, aurora: 0, meteors: 1 } as SkyDef,
  regions: {
    innsmouth: { clouds: 0.7 }, // sea mist
    mountains: { stars: 1.6, clouds: 0.15, haze: 0.8, milky: 1, aurora: 1 }, // the cold air, and lights over the pole
    pnakotus: { stars: 1.4, clouds: 0.1, milky: 1.3 }, // desert air
    kn_yan: { moon: 0, stars: 0, clouds: 0, haze: 0.35, milky: 0, meteors: 0 }, // under the earth
    dreamlands: { moon: 0.075, stars: 1.3, clouds: 0.3, haze: 1.3, milky: 1.2, aurora: 0.45, meteors: 1.6 }, // the Dreamlands' moon hangs near, and the sky is busier than it should be
    rlyeh: { stars: 0.5, clouds: 0.8, haze: 0.7, milky: 0.3, meteors: 0.4 },
    yuggoth: { moon: 0, stars: 1.8, clouds: 0, haze: 0.3, milky: 1.5, meteors: 0.6 }, // no moon over Yuggoth: the sun a star among the rest
    beyond: { moon: 0, stars: 0.5, clouds: 0, haze: 0, milky: 0.4, aurora: 0.6, meteors: 0.3 },
    // The Outer Dark (round 73; data/cosmos.ts has what hangs in each besides)
    cloud_summit: { moon: 0.11, stars: 0.9, clouds: 0, haze: 1.7, milky: 0.7, aurora: 1.5, meteors: 0.8 }, // a huge gold moon over the cloud-sea, and the Other Gods' light
    black_wood: { moon: 0.045, stars: 0.35, clouds: 0, haze: 0.7, milky: 0.15, aurora: 0, meteors: 0 }, // a small dull moon through the limbs, few stars
    pale_lattice: { moon: 0.16, stars: 1.1, clouds: 0, haze: 1.2, milky: 0.5, aurora: 0, meteors: 0 }, // a white moon too near; nothing moves
    piping_dark: { moon: 0, stars: 0.3, clouds: 0, haze: 0, milky: 0.15, aurora: 0, meteors: 0 }, // no moon: the dark is a sound
    spheres: { moon: 0, stars: 1.2, clouds: 0, haze: 0.5, milky: 1.3, aurora: 0.4, meteors: 0.5 }, // the globes are the moons
    court_centre: { moon: 0, stars: 2.2, clouds: 0, haze: 0.4, milky: 1.8, aurora: 0, meteors: 2.4 }, // the whole of the stars, falling toward the centre
    slumber_stairs: { moon: 0, stars: 0, clouds: 0, haze: 0, milky: 0, aurora: 0, meteors: 0 }, // round 123: no sky at all over the Stairs of Slumber, only the dark they go down into
  } as Readonly<Record<string, Partial<SkyDef>>>,
  fade: 3, // seconds to ease into another realm's sky...
  jump: 30, // ...unless the camera leapt this many metres at once (a journey): then at once
  close: 0.6, // seconds for a dungeon's walls to close it off
  farAngle: 44, // degrees: the most of the sky a far silhouette fills (render/skyline.ts; round 19: Kadath rose 50° over the Dreamlands' north, and it was held at 34; round 117: it stands where it truly is and rises as it is neared, eased from farKnee toward this)
  farKnee: 26, // degrees: below this a far silhouette fills the sky it truly would
};

export type LightKind = 'lamp' | 'window' | 'fire' | 'torch' | 'sigil' | 'ship' | 'moon';

export interface LightDef {
  color: Vec3;
  strength: number; // of the light it casts...
  range: number; // ...out to here (metres)
  halo: number; // the glow about it: its radius (metres)...
  haloGain: number; // ...and brightness
  haloColor?: Vec3; // the glow's own colour, when it is not the light's
  flicker: number; // share its light wavers by (flames)
}

/** The world's lights (playtest round 5, render/worldLights.ts): street lamps, fires, torches and lit windows. */
export const LIGHTS = {
  reach: 42, // metres: the farthest a light is chosen to light the world about it
  farther: 2.4, // metres beyond `reach` that a wide light (the moon over a monument: `wide`) is still chosen, for every metre it reaches past its kind's range
  haloReach: 120, // metres: the farthest a halo is drawn (round 32: was 75; a town's windows are seen lit from across the fields)
  haloFog: 0.55, // halos pierce the fog: they fade by only this share of it
  paneHalo: 1.05, // metres: a lit window's glow, on its glass and the wall about it (2026-12-12: it was 0.55, the glass alone: a lit room warms its own wall now) (round 13; the window kind's halo was a ball before the wall)
  sway: { fire: 0.05, torch: 0.028 } as Partial<Record<LightKind, number>>, // metres a flame's light sways about its place, and the shadows it throws with it (2026-12-22: render/flameLight.ts)
  flameReach: 70, // metres: the farthest a flame's pixels are drawn (round 79: render/flames.ts; beyond it the halo is all that is seen of a fire)
  flames: {
    torch: { height: 0.5, base: -0.2, count: 1, spread: 0, bed: 0.062, heap: 0.7 }, // a flame: its height, how far under the light it stands, how many of them make the fire and how far about it; and (2026-12-22, render/emberBed.ts) how far its coals reach and how high they are heaped, a share of that
    lamp: { height: 0.22, base: -0.1, count: 1, spread: 0, bed: 0, heap: 0 },
    fire: { height: 1.05, base: -0.45, count: 4, spread: 0.21, bed: 0.36, heap: 0.2 },
  } as Record<'torch' | 'lamp' | 'fire', { height: number; base: number; count: number; spread: number; bed: number; heap: number }> & Partial<Record<LightKind, { height: number; base: number; count: number; spread: number; bed: number; heap: number }>>,
  sight: { perFrame: 10, pull: 0.1, lift: 0.4, rise: 12, fall: 16, forget: 1 }, // what the eye sees of them (render/lightSight.ts, round 37): lights looked at a frame, the metres before a light and above it that the ray is sent to, the share's ease in and out (a second), and the seconds out of reach before one starts afresh
  lantern: { color: [1, 0.74, 0.4] as Vec3, halo: 0.34, haloGain: 0.6 }, // the investigator's own, which lights by its own rules (lantern.ts); its colour is `LANTERN.color`'s (tuning.ts), where no flame of its own says what it burns with
  kinds: {
    lamp: { color: [1, 0.8, 0.52], strength: 2.6, range: 11, halo: 1.4, haloGain: 0.8, flicker: 0.03 }, // a pool about six metres across under a lamp three and a half up, and the walls about it
    window: { color: [1, 0.76, 0.48], strength: 1.1, range: 6.5, halo: 0.9, haloGain: 0.44, flicker: 0 }, // a warm patch on the wall and ground before it
    fire: { color: [1, 0.66, 0.36], strength: 1.8, range: 9, halo: 1.1, haloGain: 0.45, flicker: 0.24 },
    torch: { color: [1, 0.72, 0.42], strength: 1.1, range: 6.5, halo: 0.65, haloGain: 0.4, flicker: 0.17 }, // local warm pools, with dark stone between sconces
    ship: { color: [1, 0.8, 0.52], strength: 2, range: 11, halo: 0.8, haloGain: 0.42, flicker: 0.05 }, // a ship's lantern (the Alert's): it moves, so it casts no shadow, and it is mute
    moon: { color: [0.95, 0.95, 0.95], strength: 1.5, range: 15, halo: 0, haloGain: 0, flicker: 0 }, // the moon through a rent in the cloud, over a secret's scene (2026-12-25, world/sceneKit.ts `moon`): the realm's own moon's colour (render/lampTint.ts); no lamp, so it has no halo, is mute and mends no mind
    // A lit Elder Sign: a pale violet light, too grey to count as an anomaly hue, so madness's colour
    // isolation never floods its ground (playtest round 12); its halo and carving keep Cosmic Purple.
    sigil: { color: [0.8, 0.72, 1], strength: 1.1, range: 8, halo: 1.3, haloGain: 0.3, haloColor: [0.62, 0.26, 1], flicker: 0 },
  } satisfies Record<LightKind, LightDef>,
};

/** The Elder Signs' shrines (playtest round 7, render/signViews.ts). */
export const SIGIL = {
  wake: 1.2, // seconds a sign found takes to come to its glow
  breatheHz: 0.3, // its glow breathes this often
  turn: 0.06, // radians a second its ring of runes turns
  motes: 5, // motes rising a second about a lit sign...
  moteReach: 40, // ...within this many metres of the eye
  flare: 1.8, // seconds a flare (a sign found; resting, softer) takes to die away
  wave: [1.5, 8] as const, // its ring of light: seconds to run out, and how far (metres)
  burst: 40, // motes a sign found throws up (resting, half as many)
};

/** Echo caches (playtest round 4): what the casket at a dungeon's dead end holds. */
export const CACHE = {
  bounties: 3, // times the richest bounty among the dungeon's creatures...
  least: 150, // ...but never less...
  most: 6000, // ...nor more
};

/** Consumables: Laudanum steadies the mind (tuning.ts), West's Reagent closes wounds. */
export const REAGENT = {
  doses: 4, // at the start; each Silver Vial found adds one
  maxDoses: 10, // (2026-11-29: ten again, asked for; 2026-11-01 made it eight: ten, which made a late fight's health five bars deep and its pressure a fifth lighter) // the start's four and six vials (round 68: fourteen doses of 45% were six and a third bars of health in the pocket; a vial found past the most is Echoes)
  heal: 0.4, // share of full health restored (round 68: it was 0.45)
  surplus: 600, // Echoes a Silver Vial is worth to one whose kit holds no more
  mend: 8, // seconds after a shot in which lingering hurts (pools, the void) do no harm (playtest round 7)
};

/** How a blow taken reads without making the investigator blink: a red edge from the blow's side, a shake, a health bar that drains behind. */
/** Volumetric fog (round 16; render/volumetricFog.ts, the regions' mists in data/fogs.ts). */
export const FOG = {
  steps: 16, // samples along each pixel's ray (their start dithered, as the picture is)
  tailSteps: 6, // and past its reach, of the banks and the ceiling alone (data/fogBanks.ts FORMATION.tail; 2026-12-15)
  far: 56, // metres the march reaches; the far fog (FX.fogFar) takes over past it
  hazeHeight: 9, // metres over which the thin haze (FogDef.haze) thins to a third: the lamps' height and above (round 23)
  glow: 1, // how strongly the lamps shine in the mist (round 23: the mist is lower, so they meet less of it)...
  lantern: 0.35, // ...and the investigator's own lantern, that is in the low mist itself, and would wash the stones about them
  glowLimit: 0.12, // peak channel the lantern and all local lights together can add through the mist
  // (2026-12-29) How bright the mist itself may be, against its realm's own colour at full: up to `knee` as the moon and the banks have it, and past it
  // along a shoulder toward `most`. It is added after the scene's tones are mapped and had none of its own. Where the eye looks toward a low moon
  // through a bank that something stirs it came to twice its colour, past every colour the palette has for it: a white-yellow blaze in hard rings,
  // and nothing to be seen through it (Goody Manton's in Arkham). `pale` in a realm whose mist is pale of itself (its brightest channel `from`):
  // there the palette has colours on up to white, and the Dreamlands' glow is theirs. Measured realm by realm: tests/palette.test.ts.
  bright: { knee: 1.1, most: 1.3, pale: 1.7, from: [0.68, 0.76] as const },
  start: 5, // metres from the lens where the mist begins to gather...
  full: 15, // ...and where it is whole: the ground about the investigator, where a fight is, keeps its contrast (round 23)
  madness: 0.6, // a failing mind thickens it: this much more at full stress
  ease: 0.5, // share a second by which it turns to a new place's mist
  stage: 0.6, // the share of its own light it keeps in the place a horror is fought in (2026-12-27: it stood as a grey veil before all that was dark there)
  // 2026-12-15, asked for: distant lights come through the mist. What the mist takes from a lamp, fire or lit window it gives back
  // as an aureole about it (shaders/lighting.ts bloomThrough): wider (`wide`: how much brighter the wide scales are taken, as they
  // are spread thinner) and stronger as more mist lies between, so a far light is a soft
  // glow in a bank where it was swallowed, and its core still fades; past `fade` metres it dims toward `farthest` of itself.
  scatter: { gain: 2.2, wide: 2.5, deep: 0.4, fade: [60, 150] as const, farthest: 0.55, from: [8, 24] as const }, // (from: metres where a light begins to count as far, and wholly does: a nearer one's glow is not scattered, as there is little mist before it; render/bloom.ts)
};

export const HURT = {
  seconds: 0.7, // the red edge fades over this long
  strength: [0.35, 1] as const, // its strength for a grazing blow and for one taking a third of full health
  shake: 0.07, // metres the camera jitters at full strength
  chipDelay: 0.6, // seconds before the lost health drains away from the bar
  chipRate: 45, // percent of the bar per second
  low: 0.3, // below this share of health the heart is heard, and the edge of the picture stays a dark red that swells with it (round 14; round 23: it was a flash, and rarely seen)...
  beats: [0.95, 1.6] as const, // ...beating this often a second at that line and at death's door, quickening between (round 23: it was 1, then 1.45 below half of it)...
  dub: 0.26, // ...a second, softer stroke this long after each (the sound's own gap, data/sounds.ts), each fading over...
  fade: 0.14, // ...this long...
  lowBase: 0.16, // ...the red that stays about the edge at death's door...
  lowPulse: 0.34, // ...how much it swells at a full stroke (less nearer the line)...
  lowDrain: 0.3, // ...and the share of its colour the picture has lost by then
};

/** How a loss of sanity reads on its bar (ui/mindHud.ts), as a wound does on health's. */
export const MIND_HUD = {
  chipDelay: 0.9, // seconds before the lost sanity drains away from the bar
  chipRate: 30, // percent of the bar per second
  joltSeconds: 0.6, // a sudden loss (SANITY.jolt) shakes the bar and lights its frame this long
};

/** Health bars over ordinary foes (bosses keep theirs at the bottom of the screen). */
export const FOE_BARS = {
  max: 8, // at once, nearest first
  range: 22, // metres
  height: 0.35, // metres above the head
  strays: 46, // px a plate may be set lower than its place, out of the vitals' corner or the compass's; one that would go farther is left out, unless its foe is locked on
};

/** The map (playtest round 1): what the investigator has seen stays drawn; the rest lies under fog. */
export const EXPLORE = {
  cell: 16, // metres: the fog's grain
  sight: 56, // metres around the investigator that come to be known
  every: 8, // frames between looks around
  minimap: 110, // metres from the centre to the minimap's edge
};

/** The card for a weapon or a relic found (round 60, ui/findCard.ts): the milliseconds a find waits before it opens, once the investigator is free. A weapon's pickup is felt first; a relic's horror has fallen, and its banner and its Echoes are read. */
export const FINDS = {
  wait: { weapon: 900, relic: 5200, keepsake: 900, errand: 900 },
};

/** The investigator's peace on arriving (round 88, systems/peace.ts): the seconds it holds once they have risen (moved or acted). A blow, a shot or a flask of their own ends it at once. */
export const PEACE = { after: 4 };

/** The map's markers (round 60, systems/marker.ts): how near the investigator must come for one to be reached, and so cleared (metres), and how many may stand at once (round 68: it was one). */
export const MARKER = { arrive: 10, most: 12 };

/**
 * Secret passages (round 61, systems/passages.ts): the metres from a passage within which it wakes (a bridge's from its middle, and half
 * its length more), the frames each kind takes to open, and how far open it must be for the way to be passable (a door's seal leaves the
 * world, a bridge's deck stands): the picture is at that moment well on.
 */
/**
 * What the hidden passages ask and hold (2026-11-29, asked: "check if the insight system makes sense (some should only be accessible with high
 * insight count and hold more valuable loot)"). Counted from the data, a whole journey brings some 240 insight (first sights 127, the land's
 * secrets 61, tomes 29, quests 26), the Mind's upgrades cost 14, and no passage wanted more than 5: past Arkham the thresholds meant nothing,
 * and each secret room held one tome worth a point, less than an open dead end's casket. `rings`: the most a passage may want in a realm of each
 * ring (data/journey.ts `REALM_RING`), about half of what a thorough mind holds on coming to it, so the deep ones want a mind that has seen much
 * and kept it; `sense`: metres within which one not yet seen is felt, and said with what it wants (systems/seals.ts); `stone`, `shard`, `insight`:
 * what a star-stone, a shard and a point of insight count for when a room's worth is set against what it asks (systems/veil.ts `worthOf`).
 */
export const VEIL = { rings: [1, 5, 14, 38, 60] as readonly number[], sense: 6, stone: 1200, shard: 6000, insight: 200 };

export const PASSAGE = { wake: 7, frames: { door: 96, sealed: 120, bridge: 72 }, solidAt: 0.62, stood: 3 }; // stood: metres within which a passage met standing at it, when the world is made, is already open

/** The seals on Kadath's door (playtest round 12, systems/seals.ts). */
export const SEALS = {
  exempt: ['hub', 'dreamlands', 'beyond', ...OUTER_DARK] as readonly string[], // regions holding no seal (the Outer Dark's dimensions are walked after the Gate: round 73)
  kadath: 4, // seals broken before the Great Ones' door opens (Keziah's, on the main line, is one)
  warn: 6, // metres: this close to a sealed door, the investigator is told what it waits for...
  again: 20, // ...at most every this many seconds while it stays near...
  away: 3, // ...and again at once on coming back to it, once it has been this many seconds out of reach (round 58: a door walked away from was not told again for twenty seconds)
  after: { yog_sothoth: 'umr_at_tawil', azathoth: 'yog_sothoth' } as Readonly<Record<string, string>>, // the Beyond's order: each waits for the one before to fall
};

/** The edge (round 54, systems/falls.ts): stepping past a ledge is a fall of its own, and the death comes at the bottom of it. */
export const FALL = {
  foot: 0.18, // metres: the feet's hold, a ring this wide about the body's centre. While any of it is on the floor the body stands, balanced on the very edge if need be, and can step back; the fall begins when none of it is
  gravity: 22, // m/s²: the drop is a drop (a pit is 12 m: a second and a bit)
  frames: 66, // the fall lasts this long (1.1 s: the death move then plays at the foot, in the dark)
  carry: 4.5, // m/s: the most of the run-up the body keeps as it goes over...
  drag: 10, // ...per second it is lost over the void: a run takes the body 0.45 m past the lip (4.5 / 10), not across the pit
  follow: 0.65, // the camera follows the falling body this share of the way down...
  lookPitch: 1.42, // ...and swings up over the hole to look down after them (radians: the ledge would hide a body that fell from a camera behind it)
  dark: [0.4, 1] as readonly [from: number, to: number], // the share of the fall in which the picture goes dark, edges first...
  shade: 0.5, // ...and how dark that is at the foot of it, or in the sea (2026-12-30: it was black, and stayed so for four seconds; the world comes apart over the last of it now: ui/journeys.ts)
  goes: 10, // frames into the fall at which the world begins to come apart, to be gone at its foot
  spin: 3.4, // rad/s: the tumble, head first
};

/**
 * The sea (round 55, systems/waterFall.ts): a body that goes off the land's edge into the water does not drop through the seabed: it meets
 * the surface where the waves have it, throws up a splash by how hard it came, floats chest-deep for a moment, and something from the deep
 * takes hold and drags it down.
 */
export const WATER = {
  gravity: 9.81, // m/s²: in the air above the water it falls as a body does (a pit's drop is the game's own, FALL.gravity)
  thrown: 3.4, // m/s: how fast at the least it goes off a ledge of the cliff it strikes on the way down
  entryKeep: 0.42, // the share of its fall's speed it keeps on meeting the water (the rest is the water's: a body does not plunge on at a walk's speed)
  entryAcross: 0.38, // ...and of its run-up
  afloat: 1.0, // metres: how deep the feet hang when it floats, chest-deep: the lungs' air holds a body up there...
  spring: 9, // m/s² per metre of depth it is off that, ...
  damp: 5.5, // ...per second of its speed in the water: it settles in a second or so
  swim: 3.2, // per second: the speed it has across the water is lost, but for what is drawn on it
  seize: 40, // frames after it meets the water that the tentacle has hold of it (the tentacle rises in the first 0.5 s, and coils on it by this)
  pull: 17, // m/s²: how hard it is drawn down once it has hold, over `ramp` frames (the seabed is under it: where the sea is shallow it is dragged along the bottom)...
  ramp: 14,
  draw: 17, // ...and out along the way the tentacle lies, into the deep, m/s² (the water holds it to about 5 m/s)
  drag: 1.9, // quadratic drag in the water (per metre)
  held: 96, // frames it is held before the death: dragged out and under, and gone
  max: 220, // frames: it is over by now whatever happens
  root: 4, // metres: the tentacle rises this far from the body, ahead of it and to one side (out of deeper water), and stays this far ahead as it draws it out
  follow: 0.92, // the camera follows the body this far down: it sees the surface close over it
  lookPitch: 0.95, // radians: and looks down at it, not straight down (the water is not a hole)
  dark: [34, 90] as readonly [from: number, to: number], // frames held between which the picture goes dark (as far as FALL.shade)
  goes: 26, // frames held at which the world begins to come apart, to be gone as they are past saving
  lamp: [1.5, 0.35] as readonly [from: number, to: number], // metres the flame is over the face of the sea between which that dims it, as it comes down to it...
  soaked: 0.22, // ...to this share of its light; and it is less by the metre as it is drawn down (2026-12-30: it burnt whole at the very face of the sea, which was one flat pale green for metres about)
};

/** The first steps' card (round 102, ui/firstSteps.ts): metres, radians and 60 Hz frames. */
export const FIRST_STEPS = {
  walked: 3, // metres walked before Walk is ticked
  turned: 0.6, // radians the camera has been turned before Look is
  sprint: 45, // frames run before Run is
  jump: 5, // metres in one look that are a journey or a rising, not a walk
  foe: 32, // a foe closing within this calls up the blows (as the Field Guide's fight hint does: ui/hintWatch.ts)
  close: 10, // once the blows are learned, a foe this near calls up the roll
  swing: 6, // and a foe this near with a blow under way calls it up at once
  hurt: 0.6, // health below this share calls up West's Reagent
  mountAfter: 240, // frames after Run is learned before the chariot's card may come, on open ground and with no foe near
  minShow: 150, // a card stays at least this long before a more urgent one takes its place
  lapse: 120, // a card whose reason has gone stays this long before it goes
  linger: 72, // a card finished stays, ticked, this long
};

/**
 * What a realm or a horror asks, against what the investigator has (2026-11-28; systems/threat.ts). A standing is Vigour and Might
 * together (data/bossStanding.ts); the gap is the horror's, or the realm's, less the investigator's.
 */
export const THREAT = {
  horror: { hard: 4, beyond: 9 }, // a horror met with a gap over `hard` is a hard fight; over `beyond`, beyond them yet
  land: { hard: 10, beyond: 17 }, // a realm is read by the horror that holds its seal, met at the end of it: the bands are wider (2026-11-29: 9 and 15 until the horrors' standings rose with each level's own price, Providence's 15 to 17 and Arkham's to 9 or 10 as the land's foes are counted, so a new investigator still reads Arkham within and Providence hard)
  again: 3, // falls to one horror that is beyond them between two sayings of it
  after: 150, // frames of the world after the arrival or the rising before it is said: the veil has lifted and the HUD is the world's again (the world waits under the veil)
};

/** The land ahead, said before its border is crossed (2026-12-27; systems/guidance.ts). */
export const GUIDE = {
  near: 70, // metres from a border within which the realm beyond it is said, if it asks more than the investigator has
  toward: 0.35, // ...and they are headed for it (the cosine of the angle to its nearest ground)
  every: 15, // frames between two looks
  again: 240, // seconds between two warnings of one realm (the HUD's line of it stands as long as they are headed there)
  hold: 170, // frames a gate's veil holds them as it warns them: pressed on for as long, or come back to later, it lets them through...
  gate: 60, // ...for this many seconds after the warning, past which it warns again; and it holds nobody from a realm they have been in
  told: 2, // notices of one realm's border in one sitting: whoever still goes there has made up their mind, and the HUD's line of it is enough
  outgrown: 5, // a favour that asks this much less than they have is no longer named as one to turn to
};

/**
 * Round 80: the numbers of the sky's answers (render/overcast.ts, heatLightning.ts, skyOmen.ts; render/atm/sky.ts):
 * the cloud ceiling a spell of rain or a thunderstorm closes, the bank that crosses the moon on a clear night, the
 * silent lightning on a far horizon, and the wrong moon and the figure the stars now and then fall into. Render only.
 */

export type Pair = readonly [number, number];

/** The sky in the weather: which kinds close it, how fast, and what a full overcast takes of the light. */
export const OVERCAST = {
  kinds: { rain: 0.8, storm: 1, gale: 0.5 } as Readonly<Record<string, number>>, // the ceiling a spell closes, by kind (the dream's motes and clear skies close none)
  gather: 0.6, // the spell's amount at which its ceiling is whole: the sky closes before the rain is at its hardest
  rise: 6, // seconds for the ceiling to close
  fall: 40, // seconds for the stars to come back after the spell
  moon: 0.2, // the share of the moon's light a full overcast takes over what any cloud before her does (data/moonlight.ts MOON_VEIL): 0.56 of it is left
  ambient: 0.05, // the share of the ambient light it takes, over the same
  sky: 0.14, // the share of the sky's haze, its horizon and the mist's own light it takes
  lobe: 1, // the share of the mist's pale lobe on the moon's side that a full overcast puts out
};

/** The bank of cloud that crosses the moon now and then on a clear night (and the thin cloud's ring about it). */
export const VEIL = {
  slot: 120, // seconds: the night is laid in slots, each with (by chance) a bank somewhere in it (it was 260, when a clear night's own cloud hid her as well: 2026-12-31)
  chance: 0.85,
  last: [56, 84] as Pair, // seconds a bank takes to cross (it was 24 to 48: the moon went out within a second, and her shadows with her)
  mist: 0.6, // the share of the mist's lobe that a cloud before the moon puts out, a bank or any other
  clouds: [0.15, 0.5] as Pair, // a realm's cloud cover (data SKY) from which it has no bank to where it has the whole: the Mountains, Pnakotus and Yuggoth have none
};

/** Heat lightning (candidate the-horizon-is-alive, only its sky): silent sheets of light on a far horizon, on a clear night. */
export const HEAT = {
  every: [45, 130] as Pair, // seconds between bursts
  pulses: [2, 4] as Pair, // flickers in a burst
  gap: [0.5, 1.6] as Pair, // seconds between them
  strength: [0.35, 0.8] as Pair, // how bright a pulse is, before the Flashes setting (a still of 0.6 was faint through the mist)
  away: 1.05, // radians (60 degrees): the least a burst is from where the eye looks
  width: 0.9, // radians: the sector of the horizon a bank lights
  clear: 0.2, // the weather's amount below which the sky counts as clear
  first: [20, 60] as Pair, // seconds into a clear spell before the first burst
};

/** The wrong moon and the Alignment (candidate wrong-moon-and-alignment). */
export const OMEN = {
  slot: 150, // seconds: each slot may hold one episode
  last: 28, // seconds an episode lasts...
  fade: 8, // ...of which this many to come...
  hold: 12, // ...this many held, and the rest to drift apart
  stress: [0.45, 0.9] as Pair, // the failing mind's strange (0..1) from which an episode becomes likely, to where it is as likely as it gets
  know: 0.5, // the share of the chance that a mind that has gathered all its insight has, steady as it is
  chance: 0.75, // the most chance a slot has of an episode
  elevation: [0.38, 0.55] as Pair, // radians above the horizon
  lean: 0.5, // radians either side of where the eye looked when it began
  size: 0.21, // radians: the figure's radius
  swell: 0.3, // the moon's growth at its greatest and the mind at its worst
  period: 90, // seconds of its slow swelling
  sour: 0.5, // the share of the moon's colour that goes toward the stars' wrong violet
};

/** Whose sky has a face in its stars, and where (radians: 0 north and on toward the east; above the horizon; half its width). */
export const STAR_FACES: Readonly<Record<string, { bearing: number; up: number; size: number }>> = {
  rlyeh: { bearing: 0.44, up: 0.47, size: 0.41 }, // beside his house and over it, as it is seen from the strand, in the dark the moon does not reach
};

/** The face in the stars (render/skyFace.ts; 2027-01-01, asked: "way more subtle ... in the distant stars as a faintly dithered face"). Half noticed, and not sure of. */
export const STAR_FACE = {
  there: [0.75, 1.9] as Pair, // how much of it a sound mind and a lost one see
  breath: 47, // seconds it takes to come and go...
  least: 0.35, // ...and how much of it is left between
  straight: 0.72, // the share of it that is there for an eye that looks straight at it...
  aside: [0.1, 0.42] as Pair, // ...to one that looks this many radians past it
  slow: 2.5, // seconds it takes to answer a turn of the head
};

/**
 * The wrong stars' spin (2026-11-25; asked: "i liked the wild spinning but it only made sense on very low sanity so it should progressively increase
 * spinning rate the lower sanity goes"). The stars spin (2026-11-29: about the pole the night wheels on, data/hours.ts, not the zenith: shaders/skyWrong.ts) at a pace the true stress alone sets (render/fx.ts `spinOf`: no pressure, no blow
 * that leaves sanity where it was), doubling for every `halving` of it lost, from a still sky to a wild one at the last; render/sky.ts sums the turn, so the
 * pace changes and the place never leaps (2026-11-23), and a fast star leaves a streak (shaders/sky.ts).
 */
export const WRONG_STARS = {
  most: 1.7, // radians a second at sanity 0 (a turn in under four seconds; 2026-11-29, asked: "lower the max. spinning speed a little bit so it's more pleasant": it was 2.4)...
  halving: 0.09, // ...halved for every 0.09 of the stress above it (nine points of sanity; it was 0.08, so the sky below the last is as fast as it was): 0.85 at 9, 0.54 at 15, 0.25 at 25, 0.08 at 40, 0.036 at 50...
  from: 0.25, // ...and none at all above this stress (sanity 75, FX.dreadFrom), eased in over...
  rise: 0.2, // ...this much more of it (0.02 at 55, 0.001 at 70)
  ease: 0.8, // seconds in which the spin follows the mind: it spins up and down, never jolts
  lurch: 0.35, // the share the spin surges and lulls by at its wildest (render/warpWaves.ts driftAt), as much less as it is slower: never backward
  lurchPace: 1.5, // how much quicker than the lens's drift the lurches come (every few seconds)
  shutter: 0.1, // seconds of its own motion a fast star's streak shows behind it...
  streak: 0.065, // ...never longer than this many radians (the shader's taps, STREAK_TAPS, are a star's width apart at most)
  flicker: 4, // radians a second the stars' twinkle quickens by at the most wrong (FX.strange), each star one to three times that
  tinted: 0.5, // 2026-11-29: the share of the stars that take an anomaly colour at the most wrong (it was 0.15 of them, a pale violet the grade lost)
  pale: 0.45, // how far toward white a wrong star's head is lifted: down its streak it is the colour itself
  glow: 0.5, // how much brighter a star gone wrong burns than one that has not
};

/**
 * The great stars (2026-11-29; asked: "dramatically improve the look of the stars when sanity drops"; render/shaders/skyWrong.ts): among a failing
 * mind's stars some kindle one by one as it sinks, each in one of the three anomaly colours: a white core in a halo, a four-pointed glint that
 * breathes and, once the sky spins, a long tapering arc behind it. Sizes are in pixels of the low-res picture (`pixel` radians each).
 */
export const GREAT_STARS = {
  cell: 0.15, // radians: the sky about the spin's axis is laid in rings this deep, each ring in cells as wide, a cell holding one star at most
  share: 0.34, // the share of the cells that hold one at the most wrong (FX.strange): the rest stay dark
  by: 0.85, // the strangeness by which the last of them has begun to kindle (the first at the first unease)
  kindle: 0.1, // the share of the strangeness a star takes to swell from nothing to the whole of itself, once the mind has sunk to its depth
  pixel: 0.0051, // radians a pixel of the picture spans (RENDER.fovDeg over RENDER.height)
  core: [1.3, 2.6] as Pair, // pixels: a core's radius, from the least star to the greatest
  halo: [1.6, 4.2] as Pair, // pixels: its halo's falling-off
  haloGain: 0.7,
  glint: [9, 20] as Pair, // pixels: how far its glint reaches at its longest breath (no further than a ring and a half of the sky: a pixel asks only the rings beside its own)
  glintGain: 0.9,
  tail: [1.2, 2.4] as Pair, // pixels: the arc's breadth at the head
  tailGain: 0.85,
  shutter: 0.45, // seconds of its own motion a great star's arc shows behind it (the slower spin of the last keeps the arcs it had)...
  sweep: 0.75, // ...never longer than this many radians of the spin (a ninth of the sky round, at the wildest)
};

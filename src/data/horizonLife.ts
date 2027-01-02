/**
 * The far horizon's life and the eye (round 80: render/horizonGlow.ts, render/skyline.ts, render/eyeAdapt.ts). The far towns' windows follow the
 * night and wink as the near ones do; a lit town lays a glow over the sky above its roofs, deepest in the gloaming and faint in the waning
 * hour; a lamp on Devil Reef and on Kingsport's head turns slowly, flashing as its beam comes round. And the eye: the picture's corners open in
 * lamplight and close in the dark. Numbers only.
 */

/** The glow a lit far town lays over the sky above it (light added, before the town is drawn; the post pass grades it with the rest). */
export const DOME = {
  strength: 1.15, // the glow's weight over the middle of a great town in the gloaming (0.6 was a warm sheen, 2.5 a sunset)
  across: 1.7, // how far its light reaches to either side, in half breadths of the town
  up: 3.4, // and how high, in heights of it
  night: 0.28, // the glow that is left when the windows are fewest (the waning hour); systems/clock.ts `windowShare` gives the rest
  near: [150, 340], // metres: it comes in as the town is left behind: a town walked up to is seen as itself, and the real lamps light it
  half: 1500, // metres at which it has lost half its strength to the air between
  overcast: 0.7, // more of it where the sky is closed in (rain, storm, gale): the glow lies on the cloud
  breath: { amount: 0.05, speed: 0.29 }, // it swells and sinks a little, with no one window: a town's lamps are many
} as const;

/** The windows of the far towns. */
export const WINK = {
  nerves: 1.0, // how hard a failing mind (0..1) makes the far lights flicker: some strobe, a few at a time
} as const;

/** The fires in the rings of stones on Dunwich's hills ("Twice a year they would light fires on the top of Sentinel Hill"): on how many of its nights, between which hours of them (systems/clock.ts `phaseOf`), and the share of a night they take to catch and to burn down. */
export const RING_FIRES = { nights: 0.5, hours: [0.24, 0.78], catching: 0.02 } as const;

/** A lamp that turns (a lighthouse): its beam comes round once a `period`; it stands on a far body (data/skylines.ts), at the place its maker marked `lamp`. */
export interface LampDef {
  region: string;
  body: string; // the far body's id
  period: number; // seconds for the beam to come round
  phase: number; // 0..1: where in its turn the beam is at the clock's start
  colour: readonly [number, number, number];
  size: number; // the flash's reach, as a multiple (the reef's is the greater: it stands out of the open sea)
}

export const LAMPS: readonly LampDef[] = [
  { region: 'hub', body: 'lighthouse', period: 13, phase: 0.1, colour: [1, 0.88, 0.6], size: 1 }, // the North Point light, that Basil Elton kept
  { region: 'hub', body: 'kingsport_head', period: 15, phase: 0.55, colour: [1, 0.86, 0.55], size: 0.6 },
  { region: 'innsmouth', body: 'devil_reef', period: 11, phase: 0.15, colour: [1, 0.9, 0.62], size: 1 }, // over the open water
  { region: 'innsmouth', body: 'kingsport_head', period: 15, phase: 0.55, colour: [1, 0.86, 0.55], size: 0.7 }, // Kingsport Head's light, far to the south
  { region: 'providence', body: 'kingsport_head', period: 15, phase: 0.55, colour: [1, 0.86, 0.55], size: 0.8 },
];

/** What a lamp's quad draws, in metres at 98 m from the eye (`SPOT`, render/far/farLights.ts: it is as large on the sky however far it stands) (the beam is a thin shaft, the flash a bloom of its own). */
export const BEAM = {
  box: [30, 7], // the quad's half width and half height
  pilot: 0.55, // the lamp seen between flashes
  flash: 1, // and as the beam comes round to the eye
  reach: 24, // metres the shaft stands out to a side, at the most
  thick: 0.3, // its thickness
  spread: 0.07, // ...and how much broader it is for each metre out from the lamp, as a share of that
  turn: 40, // the flash's sharpness as the beam comes round (an exponent of the cosine): higher is briefer
} as const;

/** The eye (render/eyeAdapt.ts): the vignette and the bloom follow how well lit the ground underfoot is. The post pass's own numbers are LIGHTING (data/fxTuning.ts); these are multiples of them. */
export const EYE = {
  vignette: { dark: 1.22, lantern: 1.1, lit: 0.72 }, // the corners' darkness, as a multiple of LIGHTING.vignette: in the dark with the lantern out, in the dark with it kindled, in lamplight
  bloom: 0.2, // what shines blooms this much more in lamplight
  clamp: [0.28, 0.6], // the vignette's range as a whole, so the corners are never opened wide nor shut on the lantern's circle
  rise: 0.7, // seconds to open in lamplight (about; the ease is exponential)
  fall: 2.4, // seconds to close in the dark
  take: [0.1, 0.65], // how much `lightAt` is a pool: none below the first, a whole one at the second
  roofed: 0.4, // the share of the effect kept under a dungeon's roof, where the torches' pools lie close together
  calm: 1.2, // seconds the effect takes to go, and to come back, as a cutscene begins or a wound, a faint or a fall takes the picture
  every: 0.12, // seconds between two reads of `lightAt` (it scans every light in reach, and the pool changes slowly)
} as const;

/**
 * 2026-12-15, the mist's formations (asked for: the fog was all at the ankle). Over each realm's low mist
 * (data/fogs.ts), two things the march (render/shaders/fog.ts) builds out of the same slow noise and wind:
 *  - banks: walls of fog tens of metres across, rolling over the land with the wind, that swallow the ground
 *    and stand as high as the roofs and trees (their hearts tower highest, their edges lie low and ragged),
 *    so a walk passes from clear air into a bank and out again;
 *  - a ceiling: a deck of cloud hung over the land at a height of its own, that the tops of trees, steeples
 *    and the hills climb into, and that hides the sky's lower reaches. Its underside is dark.
 * Neither is under a roof, nor (but faintly) where a horror is fought under the sky, in a court or a hall without a roof: a fight is kept readable (FORMATION.court).
 * The Outer Dark has banks but no ceiling: the cosmos it is under (render/skyCosmos.ts) stays seen.
 */

export interface BankDef {
  density: number; // per metre, at the heart of a bank (0: none)
  top: number; // metres over the ground the tallest crowns reach
  cover: number; // 0..1: the share of the land under banks at any time
  span: number; // metres across a bank, about
  deck: number; // per metre, inside the ceiling (0: none)
  deckBase: number; // metres over the ground its underside hangs
  deckDepth: number; // metres thick
  deckCover: number; // 0..1: the share of the sky it closes
}

const bank = (density: number, top: number, cover: number, span: number, deck = 0, deckBase = 24, deckDepth = 12, deckCover = 0.5): BankDef =>
  ({ density, top, cover, span, deck, deckBase, deckDepth, deckCover });

export const NO_BANKS: BankDef = bank(0, 1, 0, 60);

export const BANKS: Readonly<Record<string, BankDef>> = {
  hub: bank(0.045, 14, 0.38, 60, 0.03, 26, 12, 0.35), // mist off the river over the quad, the bell tower in cloud
  arkham: bank(0.065, 18, 0.48, 70, 0.04, 22, 12, 0.45), // the heath's fog, rolling in off the bog
  dunwich: bank(0.06, 24, 0.52, 90, 0.035, 30, 14, 0.45), // valley fog, the round hills' crowns in cloud
  innsmouth: bank(0.075, 26, 0.55, 80, 0.045, 18, 10, 0.5), // sea fog in walls off the reef
  providence: bank(0.045, 13, 0.36, 60, 0.03, 28, 12, 0.35), // river mist among the steeples
  vermont: bank(0.048, 30, 0.5, 85, 0.04, 26, 14, 0.5), // cloud in the wooded hills (2027-01-02: it stood 22 m and thicker, and ended so short under a wooded crest that the trees hung in the air over it)
  mountains: bank(0.05, 30, 0.42, 110, 0.05, 16, 16, 0.5), // spindrift and cloud on the plateau
  pnakotus: bank(0.04, 16, 0.32, 95, 0.02, 34, 10, 0.25), // dust walls among the basalt
  kn_yan: bank(0.05, 14, 0.42, 55, 0.05, 13, 10, 0.55), // the blue murk under the earth, the cavern's roof lost in it
  dreamlands: bank(0.05, 18, 0.42, 75, 0.03, 28, 12, 0.35), // dream-mist
  rlyeh: bank(0.055, 22, 0.34, 80, 0.03, 22, 12, 0.3), // green sea-mist over the drowned city (2026-12-31: it was 0.07 over half the land, and hid the citadel)
  yuggoth: bank(0.05, 16, 0.46, 60, 0.035, 22, 12, 0.4), // spore clouds
  beyond: bank(0.045, 20, 0.4, 90, 0.02, 32, 12, 0.25), // the void's haze gathered
  cloud_summit: bank(0.07, 10, 0.52, 70), // the cloud-sea rolls over the summit
  black_wood: bank(0.05, 12, 0.45, 55), // a red breath among the trunks
  pale_lattice: NO_BANKS, // time does not stir it
  piping_dark: bank(0.05, 14, 0.48, 50), // swirling to a tune
  spheres: bank(0.03, 10, 0.3, 70), // oil-bright drifts between the globes
  court_centre: bank(0.04, 12, 0.4, 60), // smoke of hot ash
  slumber_stairs: NO_BANKS, // the stairs' own dark mist (data/slumberTuning.ts)
};

/** The formations' handling: how they ease, and what keeps them off a fight and out of the picture's nearest metres. */
export const FORMATION = {
  court: 0.3, // the share of a realm's banks and ceiling left in a horror's court (data/arenaMists.ts): the fight stays readable
  near: [2.5, 11] as const, // metres from the lens over which a bank gathers: within reach of a blade it is thin
  thickMax: 1.6, // what rain, a wood and a failing mind may thicken the banks by, at most (the low mist goes to LIVING.thickMax)
  drift: 0.65, // the banks are carried this share of the low mist's wind: great bodies move slower
  morph: 0.004, // how fast a bank's form changes of itself, in noise units a second (they swell, part and close without wind)
  rise: 0.03, // how fast the billows inside a bank roll upward, in noise units a second
  ceilingEase: 0.06, // share a second by which the ceiling follows the investigator's ground: a climb takes them up into it
  tail: 150, // metres the formations reach past the march (shaders/fog.ts): far banks stand on the horizon, not cut off at FOG.far; they thin into the sky over its last two fifths
  skyOpen: [0.2, 0.55] as const, // the stress (as the wrong stars read it: render/fx.ts sanityStress) over which they part overhead (the wrong stars kindle from 0.25, data/skyAir.ts WRONG_STARS.from): by sanity 45 the sky is clear of them
  skyRise: [0.04, 0.35] as const, // the climb of a ray (the sine of its elevation) over which that parting comes in: the land about stays enveloped, the sky opens
};

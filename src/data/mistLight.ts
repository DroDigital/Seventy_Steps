/**
 * Round 80, atmosphere (render/atm/mist.ts): light in the mist. Moonlight cut into shafts and shadow wedges by whatever stands in it
 * (the moon's own depth map, read by the post pass: shaders/fogShaft.ts, render/moonShafts.ts), the lights that throw their glow somewhere
 * (a window outward, a lamp downward: render/lampAim.ts) and onto the ground (render/windowSpill.ts), and a mist that is not one sheet
 * (volumetricFog.ts, shaders/fog.ts), and (round 116) the lantern's own shafts (shaders/fogLantern.ts). Every number of them is here.
 */

/** What the moon adds to the mist on its own side of the sky: a cold white (the mist's own colour is its land's: data/fogs.ts). */
export const FOG_RIM: readonly [number, number, number] = [0.72, 0.82, 1];

/** The moon's shafts: the mist's light is dimmed where the moon does not reach it (the shadows of trunks, roofs and stones carry into the air), and a little lifted where it does. */
export const SHAFT = {
  steps: 16, // taps along each pixel's ray, their start dithered as the mist's is
  looks: 3, // and in how many places of each of them the moon's maps are asked
  thin: 0.012, // the share of the whole picture's light a step's mist must have for more than one of them
  reach: 56, // both moon cascades, fading out at the end of the mist march
  gain: 1.1, // how far the mist's light follows the share of its ray the moon reaches (the mist in full shadow keeps a twelfth of its light; the first cut, 1.4 against a floor of 0.8, lifted the gaps by a quarter and glared in the Vermont wood's stills; 3 was glare)
  floor: 0.9, // the share of its ray the moon is taken to reach on average: where the share is this the mist keeps the glow round 58 left it, so a gap in the shafts is lifted by a tenth of it at most and what stands in the moon's way only darkens
  moonLow: 0.1, // the moon's height (sine of its elevation) below which there are no shafts, and
  moonFull: 0.19, // ...from which they are whole (the course of the night keeps the moon between 0.19 and 0.34: data/moonlight.ts)
  moonHigh: [0.62, 0.95, 0.5] as const, // from this height the moon stands so high its shadows are short; by that, shafts fall to this share
  mistLeast: 0.012, // the low mist's density at the ground (as drawn) below which there are none, and
  mistFull: 0.05, // ...from which they are whole
  thrown: 0.2, // how much weaker the shafts are for each share more of the moon's light a land throws back (snow: data/looks.ts `fill`): the mist over it is lit from below, in the shade of a hill too
  ease: 1.4, // seconds for them to come on or go
};

/** 2026-12-31: the lamps' own shafts (shaders/fogLamps.ts): how much of its glow a shadowed stretch keeps, in how many places a ray is asked, the share of its reach it is asked over, and the glow under which it is not asked at all. */
export const LAMP_SHAFT = { floor: 0.16, steps: 8, within: 0.7, least: 0.012 };

/** Round 116: the lantern's own shafts. Its glow in the mist (gathered in closed form along each ray, shaders/fog.ts) is dimmed where its depth map (render/lanternShadow.ts) has something solid between it and the air: a trunk, a pillar, a wall's end cuts a wedge of dark out of its halo (shaders/fogLantern.ts). */
export const LANTERN_SHAFT = {
  steps: 8, // taps along the stretch of a ray within the lantern's reach, their start dithered as the mist's is
  least: 0.004, // the halo's brightness along a ray below which it is not marched: a cut of all of it would not show in the palette
  gain: 0.9, // how far the glow follows the share of it the lantern reaches (1: wholly)
  floor: 0.15, // the share of its glow a stretch wholly behind something keeps: the lantern is a flame, not a point, and the mist about a shadow is lit
  brass: 2.2, // how much deeper than on the ground the shadow of the lantern's own brass stands in the air, which nothing else lights (a power of the share let through)
};

/** Where a light throws its glow in the mist (render/lampAim.ts): a unit direction and how sharply the light holds to it (0: all round). */
export const BEAM = {
  window: { sharp: 0.85 }, // a lit window pours outward from its glass and none behind its wall
  lamp: { sharp: 0.55 }, // a street lamp's glow hangs in a cone downward
  key: 0.08, // the share of the glow of a stage's great fire the mist takes (render/keyLights.ts; a beam's, none): it is seen by what it lights, and nothing hangs where it is
  ship: 0.1, // the share of a ship's lantern's glow the mist takes: she carries eight, and eight balls of light would drown her
};

/** The window's soft projection on receiving surfaces (render/windowSpill.ts, shaders/windowLight.ts). */
export const SPILL = {
  reach: 4.8, // metres it runs out from the wall, of a window two metres up; it is three quarters of this for a window at the ground, and `tall` more of it for each metre a window stands over it...
  tall: 0.12, // ...(a higher window throws its light farther)
  highest: 5.5, // a window higher than this over the ground lays none
  near: 1.1, // the width it begins with at the wall...
  far: 3.4, // ...and ends with
  gain: 0.65, // projected light added to a faint broad fill; material colour and distance falloff keep it subdued
  fall: 1.4, // how gently the projected pattern thins along its length
  bars: [0.09, 0.45, 0.05, 0.8] as const, // mullion width, transom position/width, light remaining in their soft shadows
  soft: 0.2, // broad penumbra at the start of the projection
};

/** The mist that lives (volumetricFog.ts, shaders/fog.ts). */
export const LIVING = {
  afterRain: 0.6, // thickens by this much after hard rain (as wet as the ground is, wetness.ts), and settles as the ground dries
  thickMax: 3.4, // however many things thicken it, never past this (full madness in a wood, the thickest it was before)
  gale: 2, // a full gale drives it this much faster again than a calm night (0: it does not)
  gust: 2.4, // what a full gale adds to the wind (render/weather.ts windOf: 1 on a calm night, 3.4 in a gale)
  swell: 0.5, // how much the banks thicken and thin as they roll over the land (0: they do not)
  fine: { speed: 1.5, turn: (25 * Math.PI) / 180 }, // the fine wisps are carried this much quicker than the banks, and turned this far off their way
};

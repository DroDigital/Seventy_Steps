/**
 * How strong the bodiless plan's layers are in the game (docs/CREATURE_MODELS.md, "The formats": `form`; the moon-bog wraith's sheet,
 * docs/creature_models/moon_bog_wraith.md). The file says which layers a form has and where (tools/creatures/formbuild.py); these
 * are the numbers the picture draws them by (render/models/formViews.ts, shaders/formRibbon.ts). Picture only.
 */

export const FORM_FX = {
  /** The ribbons: a veil laid over what is behind it (2027-01-02: it was sieved by the dither, a mesh of dots), frayed toward its tips by the texel. */
  veil: {
    thins: 1.25, // how much sooner than its veil it thins: several of them lie one over another, and what is made of light or mist is to be seen through at its edges
    deep: 3, // how many of them lie one behind another, as the mist counts them: as far as they hide what is behind, the mist behind is hidden too (render/veilDepth.ts)
    air: 0.004, // the least haze there is for that, of a metre: where there is no mist at all the depth still goes from the one to the other evenly
    fray: 0.45, // how ragged a strip's last third is: a texel's chance of being gone, at its tip
    lantern: 0, // how far the lantern's light thins it, at its brightest (2026-12-04: none; it was 0.55, but nothing in its tale is troubled by light)
    flicker: 0, // and how much of that thinning flickers
    reveal: [0.12, 0.75] as readonly [number, number], // the lantern's light on it over which that thinning comes in
  },
  /** The distortion: its veils shimmer along their normals, more toward their tips (no pass of the screen's own). */
  shimmer: { metres: 0.022, hertz: 1.7, lantern: 0 }, // at a tip; how much more in the lantern's light (2026-12-04: none, as the veil) (shaders/formRibbon.ts)
  /** A blade passes through and parts the veils it crosses; they close again. Nothing is cut, nothing bleeds. */
  part: { width: 0.2, open: 0.06, close: 0.7, along: 0.75 }, // metres the gap opens to; seconds to open; to close; how far along the blade's path it runs
  /** A light at each anchor the file names, a halo (2026-12-04: the wraith's face and fingertips no longer: its tale gives it no light). */
  light: { spread: 0.05, gain: 1 },
  /** The matter: mist shed from its hems while it moves, a budget of it, and at its death all of it unravelled. */
  mist: {
    rate: 0, // motes a second from each hem, while near enough to be seen (2026-12-04: none; it was 2.2, a mist its tale does not give it)
    reach: 30, // metres from the eye past which it sheds none
    most: 40, // motes a frame, for all forms together
    life: [1.4, 2.4] as readonly [number, number],
    size: [0.1, 0.22] as readonly [number, number],
    grow: 2.6,
    alpha: 0.22,
    colour: [0.72, 0.76, 0.72] as readonly [number, number, number],
    death: 46, // motes it goes into as it dies, over the second its texels go
  },
  /**
   * What a form's own kind of matter changes of the mist (its file names the kind, `FORM.matter.kind`). `vapour` is the Colour Out of
   * Space's (2026-12-06, docs/creature_models/colour_out_of_space.md): "scintillating", so lit motes of its own hue leave its tips
   * all the while, one in four its green accent, and at its death it goes into more of them.
   */
  kinds: {
    vapour: { rate: 1.1, life: [0.9, 1.9], size: [0.05, 0.12], grow: 1.3, alpha: 0.85, colour: [0.88, 0.22, 0.6], accent: [0.4, 0.76, 0.62], glow: true, death: 110 },
    gases: { rate: 1.6, life: [1.4, 2.4], size: [0.1, 0.22], grow: 2.6, alpha: 0.2, colour: [0.66, 0.67, 0.64], death: 46 }, // the Voice in the Tomb's "effluence of miasmal gases" (2026-12-06): they thin upward off the wisps' ends, a pale grey with nothing added
    radiance: { rate: 0, life: [0.7, 1.4], size: [0.05, 0.12], grow: 1.6, alpha: 0.8, colour: [1, 1, 1], glow: true, death: 36 }, // the Brother of Light (2026-12-06): it sheds nothing, and goes out into white light, not grey mist
    reek: { rate: 1.4, life: [1.2, 2.2], size: [0.06, 0.14], grow: 2.2, alpha: 0.3, colour: [0.78, 0.74, 0.5], accent: [0.62, 0.7, 0.36], death: 80 }, // the Shunned House entity's head "dissolved at the top to a thin stream of mist which curled putridly about" (2026-12-08): yellowish, a greener thread in it, off the thread's end
    soot: { rate: 1.8, life: [2.2, 4.2], size: [0.35, 0.8], grow: 2.4, alpha: 0.34, colour: [0.07, 0.065, 0.075], accent: [0.13, 0.12, 0.13], death: 130 }, // Shub-Niggurath's "evil cloud-like entity" (2026-12-24): slow and black off the tops of her banks, and nothing lit in it
  } as Readonly<Record<string, MatterKind>>,
} as const;

/** A kind of matter's own numbers, over the mist's. */
export interface MatterKind {
  rate: number; life: readonly [number, number]; size: readonly [number, number]; grow: number; alpha: number;
  colour: readonly [number, number, number]; accent?: readonly [number, number, number]; glow?: boolean; death: number;
}

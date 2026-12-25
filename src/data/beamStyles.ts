/**
 * The character of each caster's beam (round 69: asked for attacks "visually distinct ... aligned with each boss's thematic identity
 * and lore"). Every beam was two ribbons with a hot core, one picture in many colours; now the pattern drawn in the ribbon is the
 * caster's own (render/beams.ts, shader): a braid of two strands, running beads, a crackle, a slow wave, bands of colour, a flame's
 * tongue, dashes of ice, a dark core with a bright rim, a still hard-edged shaft, flat ribbons that cross. The light a beam is drawn in is its caster's, or the
 * blow's own (data/shotForms.ts `hues`). Data only: no Three.js.
 */

export const BEAM_PATTERNS = ['plain', 'braid', 'beads', 'arc', 'wave', 'prism', 'flame', 'frost', 'void', 'fracture', 'shaft', 'ribbons'] as const;
export type BeamPattern = (typeof BEAM_PATTERNS)[number];

/** By roster id (a beam, a sweeping beam). A creature not named keeps the plain ribbon. */
export const BEAM_STYLES: Readonly<Record<string, BeamPattern>> = {
  azathoth: 'fracture', // the blind god's rays break into shifting, dithered facets
  colour_out_of_space: 'prism', // the colour that was not of this earth, in its bands
  algol_light_being: 'plain', // "my brother of light": plain light, nothing added (2026-12-06; it was the prism's bands)
  nodens: 'ribbons', // "ribbons of light" (The Dream-Quest): three flat bands that cross and part again (2026-12-24, Phase 21: it was the prism's colours)
  yog_sothoth: 'braid', // strands of the spheres' light, woven
  umr_at_tawil: 'braid',
  medusa_gorgon: 'braid', // her snakes, twined
  hastur: 'beads', // the Yellow Sign's marks pulsing out along it
  zann_window_thing: 'beads', // notes, one after another
  great_ones: 'beads',
  whisperer: 'plain', // the lens machine's two glass lenses: light, nothing added (2026-12-14, Phase 12: the scan is the lens's, not the voice's ripple)
  hypnos: 'shaft', // "a shaft of horrible red-gold light … which bore with it no glow to disperse the darkness" (2026-12-22, Phase 16c: it was the wave)
  ancient_ones: 'wave',
  joseph_curwen: 'flame', // the alchemist's fire
  charles_le_sorcier: 'flame',
  edward_hutchinson: 'frost', // dashes of ice
  zkauba: 'prism', // the light of Yaddith's five suns, "a blaze of diverse solar colour" (2026-12-23, Phase 19a: it was lightning)
  yithian: 'arc',
  mi_go: 'arc',
  nyarlathotep: 'arc', // "electrical" wonders
  black_man: 'void', // darkness with a bright rim
  high_priest: 'flame', // the merchant's "small clay lamp", the one light in its dark (2026-12-22, Phase 16c: it was the void)
};

/**
 * By roster id (2026-12-24, Phase 21): the named point of its model a beam is seen to leave it by (the blow's own line runs from its axis, to the
 * same end). Nodens turns his palm outward, and the ribbons go out of it.
 */
export const BEAM_FROM: Readonly<Record<string, string>> = __DEMO__ ? {} : { nodens: 'palmR' }; // (none in the demo, which has no Nodens)

/** A light that comes to a caster before its beam goes out of it. */
export interface BeamFall {
  east: number; // metres from the caster's head to where it comes from
  up: number;
  north: number;
  width: number; // metres
  after: number; // the frame of the wind-up it begins to fall on
}

/**
 * By roster id (2026-12-22, Phase 16c): while the beam winds up, and all through a sweep, its light falls on the caster's own head. Hypnos: "there
 * appeared from the black northeast corner a shaft of horrible red-gold light … which streamed only upon the recumbent head of the troubled sleeper".
 */
export const BEAM_FALLS: Readonly<Record<string, BeamFall>> = __DEMO__ ? {} : { hypnos: { east: 11.5, up: 11, north: 11.5, width: 0.42, after: 5 } }; // (from past his room's walls, so that no end of it is seen; none in the demo, which has not Hypnos)

/**
 * By roster id (2026-12-22, Phase 16d): a sweeping beam that is a look. It comes down out of the caster's eyes in rays on to the line it sweeps (which
 * runs at a man's breast, from the caster's own axis), and is drawn along that line only from where the nearest of them falls: how far out each
 * does, metres. The Great Ones' glance: "Stern and terrible shone that face that the sunset lit with fire."
 */
export const BEAM_GAZES: Readonly<Record<string, readonly number[]>> = __DEMO__ ? {} : { great_ones: [1.3, 3.4, 6.4, 10.5, 16] };

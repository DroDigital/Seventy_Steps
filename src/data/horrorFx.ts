/**
 * What each horror's blows, casts and change of phase are made of (docs/FX_FIDELITY.md, "Every horror"): two matters (data/matterKinds.ts),
 * the one its tale is full of first and what goes with it second, and how the limb that strikes draws them. The ground it stands on gives
 * its own besides: dust, soil, snow, water. No two horrors of one element share the pair, so that with the colours taken out they are
 * still told apart (tests/horrorFx.test.ts). Data only; drawn by render/bodyFx.ts, render/castFx.ts, render/shotFx.ts and
 * render/bossPhaseFx.ts.
 */

import type { Matter } from './matterKinds';

/** How a limb draws its matter: a sheet of it torn off the whole limb, three lines for a hand of claws, one clean smear, or a thread. */
export type Track = 'sheet' | 'claws' | 'blade' | 'lash';

/** (render/bodyTrails.ts `TrailGrain`: the lines it is drawn in, how clean they are; how broad it is, of the limb's own edge, and how long it lasts, against a sheet.) */
export const TRACKS: Readonly<Record<Track, { lines: number; clean: number; wide: number; life: number; alone?: boolean }>> = { // (`alone`: of the first of its matters only, for what lashes comes by the dozen)
  sheet: { lines: 0, clean: 0, wide: 1, life: 1 },
  claws: { lines: 3, clean: 0.55, wide: 1.5, life: 0.9 },
  blade: { lines: 0, clean: 0.5, wide: 1.3, life: 0.85 },
  lash: { lines: 1, clean: 0.45, wide: 0.9, life: 1, alone: true },
};

export interface HorrorFx { of: readonly [Matter, Matter] | readonly [Matter]; track: Track }

const fx = (track: Track, first: Matter, second?: Matter): HorrorFx => ({ of: second ? [first, second] : [first], track });

export const HORROR_FX: Readonly<Record<string, HorrorFx>> = {
  // the sea
  cthulhu: fx('sheet', 'water', 'ichor'), // "Its gelatinous green immensity": the slime of him comes away with the sea
  father_dagon: fx('sheet', 'water'), // the pilot
  mother_hydra: fx('sheet', 'water', 'spore'), // her spawn, thick in the water that she throws
  bokrug: fx('sheet', 'water', 'ash'), // the lake, and "the mists that rise above it", drawn out by the tail
  martins_beach_horror: fx('lash', 'water', 'gaze'), // the eye that held the rescuers to the rope
  // stone
  dunwich_horror: fx('sheet', 'dust', 'ichor'), // what it breaks, and the tar it leaves there
  colossus_pyramids: fx('claws', 'dust', 'ash'), // the desert, and the wind under the desert
  ghatanothoa: fx('sheet', 'dust', 'gaze'), // to look at it is to be stone
  great_ones: fx('blade', 'dust', 'star'), // Ngranek's rock, and the sunset on it
  // earth and what grows in it
  wilbur_whateley: fx('lash', 'ichor', 'glyph'), // "a foetid pool of greenish-yellow ichor", and the words of the book
  shunned_house_entity: fx('sheet', 'spore', 'shadow'), // "a vaporous corpse-light, yellow and diseased", out of the mould of the cellar
  shub_niggurath: fx('sheet', 'earth', 'shadow'), // the woods' floor under her hooves, and the cloud she is
  // fire
  keziah_mason: fx('claws', 'glyph', 'flame'), // lines and angles drawn in violet light, and the torch-lit rite
  brown_jenkin: fx('claws', 'dust', 'shadow'), // the dust between the walls
  joseph_curwen: fx('blade', 'flame', 'ash'), // his furnaces, and the "essential Saltes"
  charles_le_sorcier: fx('blade', 'flame', 'venom'), // the torch, and the phial
  // cold
  edward_hutchinson: fx('blade', 'frost', 'glyph'),
  dr_munoz: fx('blade', 'frost', 'venom'), // the cold he lives by, and what he is without it
  terrible_old_man: fx('blade', 'frost', 'sound'), // glass, and the "certain definite vibrations" that answer in the bottles
  // the coil
  medusa_gorgon: fx('lash', 'venom', 'dust'), // the hair, and what it leaves of a man
  yig: fx('lash', 'venom', 'earth'), // the plains' red soil under him
  daemon_pipers: fx('lash', 'sound', 'shadow'), // "the thin, monotonous whine of accursed flutes" in the dark
  // slime, blood and the dark
  shoggoth: fx('sheet', 'ichor', 'spore'), // "faintly self-luminous", its lights going with its slime
  ephraim_waite: fx('blade', 'gaze', 'shadow'), // the stare, and the mind behind it
  the_hound: fx('claws', 'earth', 'flame'), // the grave it was dug from; the "phosphorescent sockets"
  lilith: fx('claws', 'shadow', 'flame'), // "the Black Moon", over Red Hook's furnaces
  tsathoggua: fx('sheet', 'ichor', 'earth'), // the black fluid of N'kai, and its floor
  yeb: fx('sheet', 'shadow', 'ichor'),
  // spores and the alien light
  colour_out_of_space: fx('sheet', 'star', 'spore'), // a light that is no light, and the grey dust it leaves
  rhan_tegoth: fx('claws', 'ichor', 'frost'), // it drinks; the ice of the Noatak
  nug: fx('sheet', 'spore', 'flame'),
  // wind, dust and the tomb
  flying_polyp: fx('sheet', 'ash', 'sound'), // "great winds", and the whistling
  whisperer: fx('blade', 'sound', 'spore'), // the buzzing, and the Outer Ones' fungous dust
  the_unnamable: fx('claws', 'shadow', 'dust'), // "a gelatin—a slime", the attic's boards and bricks
  the_outsider: fx('claws', 'ash', 'earth'), // the mould of the vault it climbed out of
  // signs
  black_man: fx('claws', 'shadow', 'glyph'), // the book that he holds out
  simon_orne: fx('blade', 'ash', 'glyph'), // salts, and the formula
  high_priest: fx('lash', 'sound', 'flame'), // the flute, and the lamps
  zkauba: fx('claws', 'glyph', 'star'),
  hastur: fx('lash', 'glyph', 'ash'), // the Sign, and the tatters in the wind
  umr_at_tawil: fx('blade', 'star', 'glyph'),
  // eyes, dreams, the night
  haunter_of_the_dark: fx('claws', 'shadow', 'gaze'), // the dark, and the three-lobed eye in it
  zann_window_thing: fx('sheet', 'shadow', 'sound'),
  hypnos: fx('blade', 'star', 'shadow'), // the "shaft of horrible red-gold light", out of the dark corner
  other_gods: fx('sheet', 'shadow', 'star'), // the moon's eclipse over Hatheg-Kla
  nyarlathotep: fx('blade', 'ash', 'star'), // the sand of Egypt, and his "strange instruments of glass and metal"
  // what lies outside
  azathoth: fx('sheet', 'star', 'sound'), // the light of the nuclear chaos, to the pipes
  yog_sothoth: fx('sheet', 'star', 'gaze'), // the globes, and what looks out of them
  ancient_ones: fx('blade', 'star', 'dust'), // the light over the pedestals, and their stone
};

/** What the effects of roster id `id` are made of, if it is a horror: undefined for any other. */
export const horrorFx = (id: string | undefined): HorrorFx | undefined => (id && Object.hasOwn(HORROR_FX, id) ? HORROR_FX[id] : undefined);

/**
 * How a thrown thing is lit and what it leaves in the air and where it lands (2026-12-25, docs/FX_FIDELITY.md "The projectiles"). The matter
 * itself: render/shaders/shotMatter.ts; its wake and its landing: render/shotFx.ts. Data only.
 */

import type { Chip, Matter } from './matterKinds';
import type { ShotForm } from './shotForms';

/** The light on a shot, in shares of the world's own. */
export const SHOT_LIGHT = {
  self: 0.17, // what it shows of itself in the dark: a thing that can kill is never lost in it
  sky: 1.7,
  moon: 1.15,
  lamp: 1.15,
  shine: 0.9,
  rim: 0.2, // its caster's light along its edge
  white: 0.62, // a thing of light: how white its heart is...
  heart: 1.5, // ...how bright...
  halo: 0.85, // ...and how bright its edge
} as const;

/** What a shot leaves in the air and where it lands: its matters (data/matterKinds.ts), in colours of its own or in its caster's light, and how wide its wake is of its own radius, and how many seconds that hangs. */
export interface ShotMatter {
  of: readonly [Matter] | readonly [Matter, Matter];
  hue?: readonly [body: number, bright: number]; // 0xrrggbb: what the thing itself is made of (default: the matter's own, in its caster's light)
  hue2?: readonly [body: number, bright: number];
  chip?: Chip; // what it breaks into, where that is not its matter's
  chip2?: Chip;
  wide: number;
  life: number;
}
const m = (of: ShotMatter['of'], wide: number, life: number, o: Partial<ShotMatter> = {}): ShotMatter => ({ of, wide, life, ...o });
const STONE = [0x4a4843, 0x86827a] as const;
const SAND = [0x8a7048, 0xd8bc8c] as const;
const BONE = [0x857a5e, 0xe6dec4] as const;
const CLAY = [0x74452c, 0xc48c62] as const;
const GLASS = [0x5f757c, 0xe0f0f4] as const;
const IRON = [0x3a3c42, 0x9a9ea8] as const;
const PAPER = [0x9a8a64, 0xeadcb6] as const;
const EMBER = [0xd8400a, 0xffc24a] as const;
const GORE = [0x4a0a0e, 0xc8544c] as const;

export const SHOT_MATTER: Readonly<Record<ShotForm, ShotMatter>> = {
  shard: m(['dust'], 0.6, 0.3, { hue: STONE, chip: 'sliver' }),
  glob: m(['ichor'], 0.9, 0.4),
  // the sea
  blast: m(['water', 'sound'], 1.5, 0.4),
  bubbles: m(['water'], 0.9, 0.45),
  gout: m(['water'], 1.15, 0.45),
  // flesh, ichor, slime
  ooze: m(['ichor'], 1, 0.5, { hue: [0x0c0d0c, 0x545c52] }),
  eyeglob: m(['ichor'], 1, 0.5),
  viper: m(['venom', 'earth'], 0.8, 0.4),
  fang: m(['venom'], 0.6, 0.35, { chip: 'sliver' }),
  venom: m(['venom'], 0.9, 0.45, { hue: [0x4c6412, 0xcfe25a] }),
  hand: m(['shadow'], 1.6, 0.6),
  pod: m(['spore'], 1.5, 0.8, { hue: [0x84425e, 0xffb4cc] }),
  bone: m(['dust', 'earth'], 0.55, 0.3, { hue: BONE, chip: 'sliver' }),
  eyeball: m(['ichor'], 0.9, 0.45, { hue: GORE }),
  trilobe: m(['shadow', 'star'], 1.6, 0.6),
  // the cast and the conjured
  globes: m(['star', 'gaze'], 1.4, 0.45),
  pentastar: m(['star'], 1, 0.35),
  helix: m(['star'], 1.1, 0.35),
  crag: m(['dust', 'star'], 1, 0.45, { hue: STONE }),
  // what a sorcerer made or kept
  page: m(['glyph', 'ash'], 1, 0.5, { hue2: PAPER }),
  flask: m(['flame', 'frost'], 1, 0.4, { hue2: GLASS }),
  phial: m(['venom', 'frost'], 0.7, 0.4, { hue2: GLASS }),
  urn: m(['ash', 'dust'], 1.2, 0.55, { hue2: CLAY, chip2: 'flake' }),
  salts: m(['ash', 'star'], 1.6, 0.6),
  chainlink: m(['frost', 'dust'], 1, 0.45, { hue2: IRON, chip2: 'sliver' }),
  coin: m(['star'], 0.8, 0.35, { hue: [0x8a6420, 0xffd66e] }),
  cipherhook: m(['glyph'], 1.1, 0.45),
  cipherfork: m(['glyph'], 1.1, 0.45),
  ciphereye: m(['glyph'], 1.1, 0.45),
  brand: m(['flame'], 1, 0.35, { hue: EMBER }),
  // what a standard enemy throws
  masonry: m(['dust'], 0.8, 0.4, { hue: STONE }),
  cranium: m(['dust'], 0.6, 0.35, { hue: BONE, chip: 'flake' }),
  lantern: m(['flame', 'frost'], 0.7, 0.35, { hue: EMBER, hue2: GLASS }),
  carrion: m(['ichor', 'ash'], 0.9, 0.45, { hue: GORE, hue2: [0x14120f, 0x4a443c] }),
  loam: m(['earth'], 0.9, 0.4),
  ichor: m(['ichor'], 1, 0.5),
  ice: m(['frost'], 0.9, 0.45),
  blister: m(['ichor', 'spore'], 1.1, 0.5, { hue2: [0x2a5a2c, 0xa8ff9c] }),
  sandstone: m(['dust'], 0.9, 0.45, { hue: SAND }),
  canopic: m(['ash', 'dust'], 1, 0.5, { hue: [0x7c4e22, 0xe2b26c], hue2: CLAY, chip2: 'flake' }),
  squall: m(['ash', 'sound'], 1.9, 0.45),
  lozenge: m(['glyph'], 0.9, 0.35, { hue: [0xa87828, 0xffe08a] }),
  paving: m(['dust'], 0.7, 0.4, { hue: STONE }),
  splinter: m(['dust'], 0.45, 0.3, { hue: BONE, chip: 'sliver' }),
  fieldstone: m(['dust'], 0.7, 0.4, { hue: STONE }),
  javelin: m(['dust'], 0.35, 0.22, { hue: IRON, chip: 'sliver' }),
  muck: m(['earth', 'ichor'], 0.9, 0.45),
  meander: m(['dust'], 0.8, 0.4, { hue: [0x4a5648, 0x9cae96] }),
  flame: m(['flame'], 1, 0.4),
  menhir: m(['dust', 'earth'], 1, 0.5, { hue: STONE }),
  slime: m(['ichor'], 1.1, 0.55, { hue: [0x66665a, 0xe0e0cc] }),
  nitre: m(['frost'], 0.8, 0.4),
  blowdart: m(['venom'], 0.35, 0.22),
  spark: m(['star'], 0.8, 0.22),
  glint: m(['star'], 0.8, 0.3),
  // shapes of the night
  crescent: m(['shadow', 'flame'], 1.5, 0.5),
  note: m(['sound'], 1.7, 0.45),
  ripple: m(['sound'], 1.9, 0.45),
  skirl: m(['sound', 'shadow'], 1.6, 0.45),
  tone: m(['sound'], 1.5, 0.4),
  ankh: m(['ash', 'star'], 1.2, 0.5, { hue: SAND }),
  poppy: m(['spore', 'ash'], 1.2, 0.6, { hue2: [0x5a0a14, 0xc8283c] }),
  sign: m(['glyph'], 1.3, 0.5),
  tablet: m(['dust', 'glyph'], 1, 0.45, { hue: STONE }),
};

/** A shot as it is loosed, in the air and as it lands: `quiet` an ordinary enemy's, `loud` a horror's. */
export const SHOT_FX = {
  quiet: { wide: 0.75, life: 0.7, shed: 7, leaves: 5, lands: 0.35 },
  loud: { wide: 1.15, life: 1.25, shed: 20, leaves: 12, lands: 1 }, // (a wake's breadth and length, the pieces a second it lets go of, those it leaves with, and how loud it breaks: render/matterForms.ts `splash`)
  step: 0.16, // metres between two rows of a wake
  many: 10, // bolts in the air at once, past which each lets go of less
  light: 0.5, // the least glow of its matter by which a shot lights the ground that it crosses
} as const;

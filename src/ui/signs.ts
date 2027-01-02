/**
 * The interface's own marks by name (2026-12-23): characters of the symbol face Seventy Signs, drawn in tools/fonts/signs.py and
 * written here by tools/fonts/build_fonts.py. It stands first in every stack of `hudKit`, for these characters alone, so a mark is
 * the same on every system and beside whichever text face is chosen.
 */
export const SIGNS = {
  insight: '\u25C8',
  stone: '\u2605',
  echo: '\u2726',
  elder: '\uE000',
  shard: '\uE001',
  reagent: '\uE002',
  laudanum: '\uE003',
  oil: '\uE004',
  rounds: '\uE005',
  blade: '\uE006',
  revolver: '\uE007',
  relic: '\uE008',
  keepsake: '\uE009',
  lantern: '\uE00A',
  skull: '\uE00B',
  horror: '\uE00C',
  moon: '\uE00D',
  book: '\uE00E',
  chart: '\uE00F',
  laurel: '\uE010',
  pair: '\uE011',
  cog: '\uE012',
  quill: '\uE013',
  door: '\uE014',
  steps: '\uE015',
  body: '\uE016',
  breath: '\uE017',
  might: '\uE018',
  wheel: '\uE019',
  gate: '\uE01A',
  time: '\uE01B',
  key: '\uE01C',
  sound: '\uE01D',
  hand: '\uE01E',
  tentacle: '\uE01F',
  deep: '\uE020',
  light: '\uE021',
  nightmare: '\uE022',
  salts: '\uE023',
  coins: '\uE024',
  ruby: '\uE025',
  leaf: '\uE026',
  oiled: '\uE027',
  bleed: '\uE028',
  poison: '\uE029',
  burn: '\uE02A',
  frost: '\uE02B',
  delirium: '\uE02C',
} as const;
export type SignName = keyof typeof SIGNS;

/** The characters Seventy Signs is used for (CSS unicode-range): the marks above and those the game's words already have (arrows, lozenges, −, ✓). */
export const SIGN_RANGE = 'U+2190-2193, U+2197, U+2212, U+2264-2265, U+25A0-25A1, U+25B2-25B3, U+25BC, U+25BE, U+25C6-25C8, U+25CB, U+2605, U+2713, U+2715, U+2726, U+E000-E02C';

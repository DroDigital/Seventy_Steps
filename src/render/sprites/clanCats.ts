/**
 * The clan of Ulthar in the leap (2026-12-24, Phase 21b): the Dreamlands' small cats (critters.ts), drawn once more with their legs off
 * the ground. "Cats large and small, black, grey, striped, yellow, and white" ("The Cats of Ulthar"): the two coats of the streets and
 * three more. Two frames: thrown up and out, forepaws reaching; and coming down on them, the claws first and the back arched.
 */

import { BLACK_CAT, CRITTER_CELL, painter, TABBY, type Draw, type Palette } from './critters';
import { createCanvas } from './raster';

const GREY_CAT: Palette = { k: 0x262830, s: 0x474b56, m: 0x6d727c, l: 0x90959c, h: 0xb7bab9, a: 0xa3868a, b: 0x858389, g: 0xc0cb93 };
const YELLOW_CAT: Palette = { k: 0x3a2722, s: 0x6b4632, m: 0x9d6d42, l: 0xc0925a, h: 0xdab883, a: 0xbd8379, b: 0xb5946f, g: 0xc9cf8d };
const WHITE_CAT: Palette = { k: 0x3f3d42, s: 0x7c7a7b, m: 0xa9a59d, l: 0xcac5b8, h: 0xe6e1d1, a: 0xc99a94, b: 0xb7aaa1, g: 0xaebf96 };

export const CLAN_COATS: readonly Palette[] = [BLACK_CAT, GREY_CAT, TABBY, YELLOW_CAT, WHITE_CAT];
export const LEAP_FRAMES = 2;

/** Up and out: the body one long line, the hind legs still trailing from the push, the forepaws ahead of the nose. */
const thrown: Draw = (p) => {
  p(0, 8, ['m', 'ls', '.ls', '..ks']);
  p(1, 11, ['...sms', '..sms', '.sk', 'bb']);
  p(3, 7, ['......lml', '...lmllmmlm', '.lmlssmlmms', 'slmmsmssmsk', 'kssmkkkssk']);
  p(10, 9, ['ms', '.msm', '...bb']);
  p(10, 4, ['s..s', 'makms', 'klmls', '.sgls', '.mhbbk', '..msk']);
};

/** Coming down: the back arched, the hind legs swung forward under it, all four sets of claws first. */
const falling: Draw = (p) => {
  p(0, 3, ['.m', 'ls', 'ls', '.ks', '..ks']);
  p(2, 5, ['....mll', '..llmmmlm', '.lmssmlmml', 'smmsmmsssm', 'smmsks.kss', 'kmsk']);
  p(4, 10, ['ms', '.sms', '...sk', '....bb']);
  p(9, 9, ['.mss', '..msk', '...sb', '...bb']);
  p(10, 5, ['s..s', 'makms', 'klmls', '.sgls', '.mhbbk', '..msk']);
};

/** Every coat's two frames, one row: coat by coat, `thrown` then `falling`. */
export function clanAtlas(): { data: Uint8Array; width: number; height: number } {
  const [width, height] = [CLAN_COATS.length * LEAP_FRAMES * CRITTER_CELL, CRITTER_CELL];
  const data = new Uint8Array(width * height * 4);
  CLAN_COATS.forEach((palette, coat) => {
    [thrown, falling].forEach((draw, frame) => {
      const canvas = createCanvas(CRITTER_CELL, CRITTER_CELL);
      draw(painter(canvas, palette), frame);
      const left = (coat * LEAP_FRAMES + frame) * CRITTER_CELL;
      for (let y = 0; y < CRITTER_CELL; y++) data.set(canvas.px.subarray(y * CRITTER_CELL * 4, (y + 1) * CRITTER_CELL * 4), (y * width + left) * 4);
    });
  });
  return { data, width, height };
}

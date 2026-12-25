/**
 * The store page's moving pictures (2026-12-25): a shot of live.mjs's or list.mjs's kind (shoot.mjs lays it) and what goes on in it (`film`, there too):
 * `frames` of them, `ms` apart; `mind` his sanity through it; `push`, `pan` and `rise` the lens; `moves` the horror's blows.
 * The first two are the live page's own, taken again. A GIF is 480 x 270 and under the three megabytes that the shop allows a moving cover.
 */
export const GIFS = [
  { name: 'stars_over_the_ice', old: 'stars', pos: [-1878, 1.8, 2094], yaw: 0.36, up: 2.66, fov: 58, man: [0.645, 0.895, 0], tall: 0.32, phase: 0.05, sanity: 4, bright: 1.35, mist: { low: 0.55, bank: 0.1, haze: 0.45 }, frames: 53 },
  { name: 'stars_over_the_dreamlands', old: 'dream', pos: [-213.13, 1.8, 3636.43], yaw: -0.24, up: 1.75, fov: 58, man: [0.345, 0.82, 0], tall: 0.285, phase: 0.3, sanity: 4, bright: 1.35, mist: { low: 1.2, bank: 0.3 }, frames: 28, ms: 83 },
  { name: 'the_mind_goes', pos: [-71.345, 4.253, 255.482], at: [-81.057, 6.616, 255.18], fov: 62, man: [0.4, 0.88, 0], tall: 0.38, phase: 0.05, sanity: 100, bright: 1.25, mist: { low: 0.55, bank: 0, haze: 2 }, settle: 6, frames: 56, hold: 0.8, mind: [[0, 100], [0.4, 90], [3.2, 4], [4.5, 2]] },
  { name: 'azathoth', boss: 'azathoth', bright: 1.3, frames: 45, push: 1.7, sanity: 40, mind: [[0, 40], [3.6, 12]] },
  { name: 'yog_sothoth', boss: 'yog_sothoth', bright: 1.4, frames: 45, push: 2.5 },
  { name: 'cthulhu_rises', boss: 'cthulhu', rises: true, intro: 0.2, settle: 0.8, at: [2, -1], turn: -0.15, eye: [43, 9.5, 1.1], aim: [33, 9.5, 4.2], man: [37.6, 11.2], fov: 62, bright: 1.45, mist: { low: 0.7 }, frames: 52, ms: 100, hold: 1.2 },
  { name: 'shoggoth', boss: 'shoggoth', bright: 1.4, frames: 40, moves: [[0.5, 'shoggoth_pseudopods']] },
  { name: 'stars_over_hatheg_kla', pos: [2656, 0.9, 3650], up: 3.2, yaw: 0.21, fov: 58, man: [0.625, 0.885, 0], tall: 0.28, phase: 0.3, sanity: 4, frames: 45 },
  { name: 'stars_over_the_titan_arch', monument: 'beyond_titan_arch', phase: 0.3, side: -1, bright: 1.35, ahead: 7, mist: { low: 0.6, bank: 0.3 }, sanity: 4, frames: 45, push: 1.5 },
];

/** The page's cover (630 x 500), moving and still: `cut` = [x, y] of the 315 x 250 taken out of the picture, `still` the frame that the still one is, `hold` seconds that the last stays. */
export const COVER = { name: 'cover', boss: 'cthulhu', rises: true, intro: 0.2, settle: 1, at: [9, 0.3], turn: -0.15, eye: [46, 9.5, 1.3], aim: [36, 9.5, 2.2], man: [40, 12.4], fov: 70, bright: 1.55, mist: { low: 0.6, haze: 0.8 }, frames: 44, ms: 100, hold: 1.2, cut: [83, 4], still: 38 };

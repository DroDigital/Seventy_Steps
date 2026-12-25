/**
 * The fifteen stills that stood on the store page before the overhaul (2026-12-25), to be taken again from the very same places: each lens was
 * found by matching the old picture to the world as it is now (the ground, the stones and the far land in both), so these are positions in
 * the world, not laid about a subject.
 *   pos, at, fov  the lens; `man` [x, y, turn]: where his feet stood in the old frame (0..1 from its top left), and how far he is turned from
 *                 the lens's own way (+ to the left); `tall` the share of its height he took up; the rest as in shoot.mjs
 */
export const LIVE = [
  { name: 'black_wood_arches', old: 'A1', pos: [3781.715, 3.091, 3809.11], at: [3782.995, 4.936, 3818.855], fov: 61.15, man: [0.375, 0.87, 0], phase: 0.4, bright: 1.5, mist: { low: 0.25, bank: 0.2, haze: 0.8 }, settle: 1.2 },
  { name: 'dream_towers', old: 'A2', pos: [308.759, 10.786, 4264.215], at: [314.931, 9.82, 4256.407], fov: 51.23, man: [0.345, 0.83, 0], phase: 0.9, bright: 1.25, mist: { low: 1.15 }, settle: 1.2 },
  { name: 'pnakotus_desert', old: 'A3', pos: [-575.6, 6.636, 2138.394], at: [-583.906, 3.867, 2133.561], fov: 54.49, man: [0.32, 0.81, -1.2], phase: 0.3, signs: ['pnakotus_camp'], mist: { low: 1.8 }, bright: 1.3, settle: 4 },
  { name: 'dream_meadow', old: 'B1', pos: [293.34, 7.571, 3774.04], at: [290.28, 6.194, 3783.46], fov: 54.55, man: [0.31, 0.83, 0], phase: 0.05, bright: 1.35, mist: { low: 1.2, haze: 1.8 }, settle: 1.6 },
  { name: 'last_shore', old: 'B2', pos: [1863.702, 5.582, 3966.676], at: [1865.879, 5.252, 3976.431], fov: 51.74, man: [0.325, 0.78, -0.2], phase: 0.4, bright: 1.35, signs: ['beyond_shore'], settle: 5 },
  { name: 'stars_quad', old: 'B3', pos: [256.7, 1.6, 225.4], up: 1.8, yaw: 0.02, fov: 58, man: [0.615, 0.87, 0], tall: 0.32, phase: 0.3, sanity: 4, bright: 1.15, settle: 1 },
  { name: 'dream_hatheg_kla', old: 'B4', pos: [298.4, 7.111, 3779.57], at: [298.93, 7.615, 3789.54], fov: 48.7, man: [0.345, 0.895, 0], tall: 0.385, phase: 0.3, bright: 1.4, mist: { low: 0.8 }, settle: 8 },
  { name: 'arkham_carriage', old: 'C1', pos: [-111.356, 7.075, 294.59], at: [-121.079, 5.813, 296.557], fov: 62.6, carriage: [0.3, 0.66, -0.3], phase: 0.12, bright: 1.2, mist: { low: 0.4, bank: 0.1, haze: 1.2 } },
  { name: 'stars_arkham', old: 'C2', pos: [-71.345, 4.253, 255.482], at: [-81.057, 6.616, 255.18], fov: 62, man: [0.4, 0.88, 0], tall: 0.38, phase: 0.05, sanity: 4, mist: { low: 0.28, bank: 0, haze: 3 }, settle: 8 },
  { name: 'stars_cloud_summit', old: 'C3', pos: [2656, 0.9, 3650], up: 3.2, yaw: 0.21, fov: 58, man: [0.625, 0.885, 0], tall: 0.28, phase: 0.3, sanity: 4 },
  { name: 'threshold', old: 'C4', pos: [1791.439, 6.078, 3644.833], at: [1795.414, 4.256, 3635.839], fov: 55.28, man: [0.66, 0.84, -0.9], phase: 0.3, bright: 1.6, signs: ['beyond_threshold'], settle: 4 },
  { name: 'stars_beyond', old: 'D1', pos: [1842.4, 1.3, 3884.076], up: 2.8, yaw: 0.35, fov: 60, man: [0.36, 0.89, 0], tall: 0.33, phase: 0.3, sanity: 4, signs: ['beyond_shore'] },
  { name: 'devil_reef', old: 'D2', pos: [945.6, 4.7, 735.44], at: [955.2, 3.2, 738.05], fov: 49, man: [0.695, 0.8, 0.5], tall: 0.46, phase: 0.1, signs: ['innsmouth_reef'], bright: 1.2, settle: 1 },
  { name: 'rlyeh_door', old: 'D3', pos: [1369.483, 3.476, 2279.773], at: [1370.952, 5.725, 2289.405], fov: 55.73, man: [0.61, 0.89, 0], tall: 0.28, phase: 0.4, bright: 1.3, mist: { low: 1.3, bank: 1.4, haze: 0.9 }, settle: 2 },
  { name: 'cthulhu_in_the_mist', old: 'D4', boss: 'cthulhu', rises: true, intro: 2.4, settle: 1.9, at: [0, -1.6], turn: -0.15, eye: [43, 9.5, 1.1], aim: [33, 9.5, 2.9], man: [38, 10.7], fov: 55, bright: 1.35, mist: { low: 0.8, haze: 1.3 } },
];

/**
 * The shots of the living and the half-living (round 69; made anew 2026-12-25; data/shotForms.ts): what the sea throws, what slimes and
 * wriggles, bones, and the eyes. Each is in its own frame, flying toward +z, about two units long; what they are built of: render/shotKit.ts.
 * Render only: geometry.
 */

import type * as THREE from 'three';
import { around, ball, block, body, BREATHE, broken, cut, egg, FLAP, hoop, limbOf, mass, own, PAINT, rope, rough, sheet, SNAKE, solid, turned, wire, type V3 } from './shotKit';

const { cos, sin, PI } = Math;
/** Drops flung off behind a wet thing: `n` of them between two lengths of it, strewn `wide`. */
const drops = (n: number, from: number, to: number, wide: number, r: number, paint: Parameters<typeof ball>[1], seed = 0): THREE.BufferGeometry[] =>
  Array.from({ length: n }, (_, i) => {
    const a = own(i, seed) * PI * 2, d = wide * Math.sqrt(own(i, seed + 1)), s = r * (0.45 + 0.8 * own(i, seed + 2));
    return ball(s, paint, [cos(a) * d, sin(a) * d, from + (to - from) * ((i + own(i, seed + 3)) / n)], [1, 1, 1.35 + own(i, seed + 4)]);
  });

/** The fallback for a creature with no shot of its own: a splinter of dull crystal, broken all round, two lesser ones grown on it. */
export const shard = (): THREE.BufferGeometry =>
  body([
    mass(broken([0, 0, 0.05], [0.33, 0.29, 1.3], 13, 3, 0.7), PAINT.crystal, 0),
    mass(broken([0.2, 0.1, -0.35], [0.2, 0.18, 0.72], 11, 8, 0.7), PAINT.crystal, 0),
    mass(broken([-0.16, -0.12, -0.6], [0.16, 0.19, 0.5], 11, 14, 0.7), PAINT.basalt, 0),
  ], { cell: 0.055 });

/** The fallback for spit: a clot of it, sagging in the air, a string and its beads behind. */
export const glob = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rough(egg([0, 0, 0.35], [0.62, 0.54, 0.72]), 0.06, 2.6), PAINT.slime, 0, BREATHE),
      mass(egg([0.3, -0.22, 0.05], [0.34, 0.3, 0.42]), PAINT.slime, 0.3, BREATHE),
      mass(egg([-0.26, 0.2, -0.15], [0.32, 0.26, 0.4]), PAINT.slime, 0.3, BREATHE),
      mass(rope([[0, 0, -0.2], [0.05, -0.05, -0.75], [-0.04, 0.02, -1.2]], [0.3, 0.1, 0.05]), PAINT.slime, 0.24, BREATHE),
      mass(egg([-0.05, 0.02, -1.25], [0.13, 0.13, 0.19]), PAINT.slime, 0.1, BREATHE),
    ]),
    ...drops(5, 0.2, -1.6, 0.62, 0.075, PAINT.slime, 3),
  ]);

/** The blast of a triton's conch (2026-12-24, Phase 21: "the conches of the tritons gave weird blasts"): blown breath, made plain by the spray it
 * carries: three warped fronts of it, widening as they leave the shell, a core of it driven ahead, and drops flung all about. */
export const blast = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rough(turned([[-0.4, 0.05], [0.25, 0.2], [0.7, 0.24], [1.15, 0.1]]), 0.09, 3.2, 2), PAINT.breath, 0),
      mass(rough(hoop([0, 0, 0.45], 0.42, 0.09, [0.12, 0, 0]), 0.08, 3, 4), PAINT.breath, 0.05),
      mass(rough(hoop([0.03, 0, -0.1], 0.66, 0.08, [-0.16, 0.1, 0]), 0.08, 3, 7), PAINT.breath, 0.05),
      mass(rough(hoop([-0.03, 0.02, -0.72], 0.9, 0.07, [0.1, -0.14, 0]), 0.08, 3, 11), PAINT.breath, 0.05),
    ], { cell: 0.075 }),
    ...drops(22, 0.8, -1.35, 0.95, 0.06, PAINT.foam, 7),
    ...drops(8, 0.5, -1.2, 0.8, 0.1, PAINT.water, 13),
  ]);

/** Sea-water from a wide mouth (2026-12-07: Mother Hydra's, and the Deep One's): a slug of it torn at its head into foam, ropes of it drawn out behind, its drops. */
export const gout = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rough(egg([0, 0, 0.45], [0.56, 0.5, 0.7]), 0.14, 2.4, 1), PAINT.water, 0, BREATHE),
      mass(rough(egg([0.06, 0.2, 0.95], [0.38, 0.26, 0.26]), 0.12, 4, 5), PAINT.foam, 0.16, BREATHE),
      mass(rough(rope([[0.2, 0.12, 0.2], [0.3, 0.16, -0.55], [0.18, 0.05, -1.3]], [0.3, 0.17, 0.05]), 0.08, 3.4, 2), PAINT.water, 0.22, SNAKE),
      mass(rough(rope([[-0.22, -0.1, 0.1], [-0.26, -0.02, -0.5], [-0.34, 0.1, -1.05]], [0.28, 0.13, 0.04]), 0.08, 3.4, 9), PAINT.water, 0.22, SNAKE),
      mass(rough(rope([[0, -0.2, 0], [0.04, -0.3, -0.7], [0, -0.22, -1.55]], [0.26, 0.12, 0.03]), 0.07, 3.4, 13), PAINT.water, 0.2, SNAKE),
    ], { cell: 0.075 }),
    ...drops(14, 0.9, -1.75, 0.66, 0.07, PAINT.foam, 17),
    ...drops(7, 0.3, -1.6, 0.5, 0.11, PAINT.water, 23),
  ]);

/** The winged hybrid's retch (2026-12-07, Phase 10; invented, fitting: the buzzard's defence, "foetid darkness"): a clot of half-digested carrion, a rib
 * and a splinter sticking out of it, a black feather plastered on, strings of it behind. */
export const carrion = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rough(egg([0, 0, 0.25], [0.66, 0.5, 0.7]), 0.16, 3, 3), PAINT.gore, 0, BREATHE),
      mass(rough(egg([0.34, 0.16, 0.55], [0.36, 0.3, 0.34]), 0.1, 4, 6), PAINT.darkFlesh, 0.12, BREATHE),
      mass(rough(egg([-0.3, -0.18, 0], [0.34, 0.3, 0.42]), 0.12, 4, 9), PAINT.gore, 0.16, BREATHE),
      mass(rope([[0.1, 0, -0.2], [0.02, -0.08, -0.8], [0.1, 0.05, -1.35]], [0.24, 0.09, 0.03]), PAINT.gore, 0.2, SNAKE),
      mass(rope([[-0.2, 0, -0.2], [-0.28, 0.08, -0.6], [-0.2, 0.12, -1]], [0.16, 0.06, 0.03]), PAINT.darkFlesh, 0.14, SNAKE),
      mass(rope([[-0.55, 0.05, 0.55], [-0.35, 0.5, 0.45], [0.05, 0.68, 0.3], [0.42, 0.6, 0.05]], [0.06, 0.075, 0.07, 0.04]), PAINT.oldBone, 0.03),
      mass(rope([[0.2, -0.2, 0.7], [0.36, -0.5, 1.05]], [0.09, 0.02]), PAINT.oldBone, 0.02),
    ], { cell: 0.06 }),
    sheet((u, v): V3 => [-0.42 - 0.12 * sin(u * 2), 0.28 + (v - 0.5) * 0.36 * sin(PI * Math.min(1, u * 1.2 + 0.08)), 0.35 - 1.15 * u + 0.12 * Math.abs(v - 0.5)], 14, 4, PAINT.feather, FLAP),
    ...drops(7, -0.3, -1.55, 0.4, 0.08, PAINT.gore, 29),
  ]);

/** The Thousand Young's retch (2026-12-08, Phase 11; invented, fitting): a black rubbery gout, folded over itself, wet all over, ropes of it behind. */
export const ichor = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(egg([0, -0.05, 0.3], [0.68, 0.5, 0.72]), PAINT.tar, 0, BREATHE),
      mass(rope([[-0.55, 0.05, 0.5], [-0.2, 0.42, 0.72], [0.3, 0.36, 0.6], [0.55, 0.05, 0.2]], [0.16, 0.24, 0.22, 0.12]), PAINT.tar, 0.1, BREATHE),
      mass(rope([[0.4, -0.2, 0.7], [0, -0.42, 0.75], [-0.4, -0.3, 0.4]], [0.14, 0.2, 0.12]), PAINT.tar, 0.1, BREATHE),
      mass(rope([[0.05, 0, -0.1], [0.1, -0.08, -0.7], [-0.04, 0.02, -1.45]], [0.36, 0.15, 0.04]), PAINT.tar, 0.24, SNAKE),
      mass(rope([[-0.2, 0.1, -0.1], [-0.32, 0.16, -0.6], [-0.26, 0.1, -1.05]], [0.22, 0.08, 0.03]), PAINT.tar, 0.18, SNAKE),
    ]),
    ...drops(7, -0.4, -1.75, 0.36, 0.1, PAINT.tar, 31),
  ]);

/** Froth of brine: bubbles of every size that cling, clear but for the light that slides on them, wet foam where they meet. */
export const bubbles = (): THREE.BufferGeometry =>
  solid([
    ...([[0, 0, 0, 0.62], [0.66, 0.36, 0.1, 0.42], [-0.52, 0.5, -0.12, 0.36], [0.1, -0.6, 0.3, 0.34], [0.28, 0.72, -0.4, 0.26], [-0.55, -0.32, 0.36, 0.3], [0.5, -0.4, -0.42, 0.3], [-0.18, 0.2, 0.74, 0.24], [-0.4, 0.1, -0.74, 0.27]] as const)
      .map(([x, y, z, r]) => ball(r, PAINT.film, [x, y, z], [1, 1, 1], BREATHE)),
    body([
      mass(rough(limbOf([0.32, 0.18, 0.05], [0.42, 0.22, 0.08], 0.17, 0.17), 0.1, 5, 1), PAINT.foam, 0),
      mass(rough(limbOf([-0.3, 0.28, -0.08], [-0.34, 0.34, -0.1], 0.15, 0.15), 0.1, 5, 4), PAINT.foam, 0),
      mass(rough(limbOf([0.02, -0.35, 0.2], [0.1, -0.4, 0.2], 0.15, 0.13), 0.1, 5, 8), PAINT.foam, 0),
    ], { cell: 0.05 }),
    ...around(18, (a, i) => ball(0.05 + 0.05 * own(i, 5), PAINT.film, [cos(a) * (0.75 + 0.25 * own(i, 2)), sin(a) * (0.7 + 0.2 * own(i, 3)), 0.9 - 1.9 * own(i, 4)])),
  ]);

/** Tsathoggua's spawn: a black plastic mass that throws out stubs and feelers and draws them in, slick all over. */
export const ooze = (): THREE.BufferGeometry =>
  body([
    mass(egg([0, 0, 0], [0.66, 0.52, 0.66]), PAINT.tar, 0, BREATHE),
    mass(rope([[0.3, 0, 0.3], [0.75, 0.2, 0.55], [0.95, 0.5, 0.45]], [0.28, 0.14, 0.09]), PAINT.tar, 0.26, BREATHE),
    mass(rope([[-0.3, 0.1, 0], [-0.8, 0.12, -0.1], [-1.02, -0.18, 0.1]], [0.3, 0.16, 0.1]), PAINT.tar, 0.26, BREATHE),
    mass(rope([[0, 0.3, 0.2], [0.12, 0.72, 0.42], [-0.08, 0.98, 0.66]], [0.26, 0.13, 0.08]), PAINT.tar, 0.24, BREATHE),
    mass(rope([[0, -0.3, -0.3], [-0.1, -0.55, -0.75], [0.12, -0.5, -1.15]], [0.28, 0.16, 0.06]), PAINT.tar, 0.26, SNAKE),
    mass(rope([[0.1, 0, -0.4], [0.42, 0.1, -0.85], [0.3, 0.25, -1.3]], [0.26, 0.1, 0.03]), PAINT.tar, 0.26, SNAKE),
    mass(egg([0.24, 0.22, 0.58], 0.2), PAINT.tar, 0.12, BREATHE),
    mass(egg([-0.22, -0.1, 0.62], 0.24), PAINT.tar, 0.12, BREATHE),
  ]);

/** An eye in slime: its white, the slit of it, and the light in it. */
const slimeEye = (at: V3, r: number): THREE.BufferGeometry[] => {
  const l = Math.hypot(...at), k = (d: number): V3 => [at[0] * (1 + d / l), at[1] * (1 + d / l), at[2] * (1 + d / l)];
  return [ball(r, PAINT.white, at), ball(r * 0.66, PAINT.pore, k(r * 0.5)), ball(r * 0.36, PAINT.black, k(r * 0.88))];
};

/** The Shoggoth's slime-blister (2026-12-17, Phase 13b): "slime-spewing protoplasm", a bladder of fused bubbles in black iridescence, "myriads of temporary eyes" opening in it. */
export const blister = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(egg([0, 0, 0.12], [0.66, 0.54, 0.7]), PAINT.tar, 0, BREATHE),
      ...([[0.44, 0.24, 0.42, 0.32], [-0.46, 0.2, 0.3, 0.3], [0.1, 0.46, 0.1, 0.3], [-0.2, -0.4, 0.44, 0.28], [0.4, -0.34, 0.06, 0.3], [0, 0.1, 0.76, 0.26], [-0.42, -0.1, -0.3, 0.28], [0.3, 0.2, -0.42, 0.26]] as const).map(([x, y, z, r]) => mass(egg([x, y, z], r), PAINT.tar, 0.07, BREATHE)),
      mass(rope([[0, 0, -0.4], [0.06, -0.08, -0.95], [-0.02, 0.04, -1.5]], [0.34, 0.13, 0.04]), PAINT.tar, 0.24, SNAKE),
    ], { cell: 0.06 }),
    ...slimeEye([0.5, 0.36, 0.62], 0.13), ...slimeEye([-0.18, 0.12, 0.96], 0.11), ...slimeEye([-0.56, 0.36, 0.42], 0.1), ...slimeEye([0.12, -0.3, 0.76], 0.12), ...slimeEye([0.16, 0.72, 0.2], 0.09), ...slimeEye([0.66, -0.36, 0.2], 0.09),
    ...drops(6, -0.7, -1.7, 0.3, 0.08, PAINT.tar, 37),
  ]);

/** The toad-god's glob: a squat black thing with the look of him: heavy lids over sleepy eyes, a wide shut mouth, its legs trailing. */
export const eyeglob = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(egg([0, 0, 0], [0.86, 0.56, 0.76]), PAINT.tar, 0, BREATHE),
      ...[-1, 1].map((s) => mass(egg([s * 0.42, 0.44, 0.42], [0.31, 0.3, 0.31]), PAINT.tar, 0.12, BREATHE)),
      ...[-1, 1].map((s) => mass(rope([[s * 0.5, -0.2, -0.3], [s * 0.72, -0.34, -0.75], [s * 0.5, -0.2, -1.2]], [0.27, 0.14, 0.05]), PAINT.tar, 0.2, SNAKE)),
      mass(rope([[0, -0.1, -0.5], [0.05, -0.05, -1], [-0.03, 0, -1.4]], [0.3, 0.12, 0.04]), PAINT.tar, 0.2, SNAKE),
      cut(rope([[-0.7, 0.08, 0.36], [-0.4, -0.08, 0.72], [0, -0.12, 0.82], [0.4, -0.08, 0.72], [0.7, 0.08, 0.36]], [0.05, 0.06, 0.05]), PAINT.gore, 0.05),
    ], { cell: 0.06 }),
    ...[-1, 1].flatMap((s) => [ball(0.24, PAINT.pore, [s * 0.44, 0.42, 0.52]), ball(0.13, PAINT.black, [s * 0.45, 0.42, 0.7], [1.5, 0.5, 0.7])]),
  ]);

/** A rope of the bhole's slime (2026-12-21, Phase 16b): "bleached, viscous": lump after lump of it, drawing the next out after it in strings. */
export const slime = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rough(egg([0, 0, 0.75], [0.56, 0.44, 0.56]), 0.06, 2.6, 1), PAINT.pale, 0, BREATHE),
      mass(egg([0.26, 0.18, 0.95], [0.26, 0.22, 0.24]), PAINT.pale, 0.14, BREATHE),
      mass(rope([[0, -0.05, 0.6], [0.04, -0.14, 0], [0, -0.06, -0.5]], [0.34, 0.13, 0.3]), PAINT.pale, 0.24, SNAKE),
      mass(egg([0, -0.05, -0.55], [0.36, 0.3, 0.38]), PAINT.pale, 0.2, SNAKE),
      mass(rope([[0, -0.05, -0.6], [-0.05, -0.12, -1.1], [0.02, 0, -1.5]], [0.26, 0.07, 0.17]), PAINT.pale, 0.16, SNAKE),
      mass(rope([[0.3, 0.1, 0.5], [0.4, -0.12, 0], [0.2, -0.05, -0.5]], [0.12, 0.04, 0.1]), PAINT.pale, 0.1, SNAKE),
      mass(rope([[-0.3, -0.1, 0.5], [-0.42, -0.24, -0.05], [-0.2, -0.1, -0.55]], [0.1, 0.035, 0.08]), PAINT.pale, 0.1, SNAKE),
    ], { cell: 0.06 }),
    ...drops(6, 0.3, -1.75, 0.5, 0.075, PAINT.pale, 41),
  ]);

/** A wamp's clod of the graveyard (2026-12-21, Phase 16b; invented, fitting): black wet earth slumping apart, two joints of a finger standing out of it, roots. */
export const muck = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rough(broken([0, 0, 0.2], [0.74, 0.54, 0.76], 16, 5, 0.8), 0.17, 3.4, 2), PAINT.mud, 0),
      mass(rough(egg([-0.3, 0.2, 0.55], [0.36, 0.26, 0.34]), 0.14, 4.4, 6), PAINT.mud, 0.12),
      mass(rough(egg([0.1, -0.1, -0.62], [0.36, 0.3, 0.4]), 0.15, 4.4, 9), PAINT.mud, 0.12),
      mass(rope([[0.32, 0.25, 0.35], [0.5, 0.62, 0.55]], [0.1, 0.085]), PAINT.oldBone, 0.02),
      mass(egg([0.5, 0.64, 0.56], [0.115, 0.1, 0.115]), PAINT.oldBone, 0.03),
      mass(rope([[0.5, 0.66, 0.57], [0.44, 0.88, 0.86]], [0.075, 0.05]), PAINT.oldBone, 0.02),
    ], { cell: 0.055 }),
    ...around(5, (a, i) => wire([[cos(a) * 0.4, sin(a) * 0.3, 0], [cos(a) * 0.72, sin(a) * 0.6, -0.3], [cos(a + 0.4) * 0.7, sin(a + 0.4) * 0.62, -0.75 - 0.2 * own(i)]], 0.03, 0.008, PAINT.cord, SNAKE)),
    ...drops(8, -0.5, -1.5, 0.5, 0.12, PAINT.mud, 43),
  ]);

/** Yig's snake: a pit viper loosed head first, its jaws open and the fangs down, the diamonds along its back, its body whipping behind. */
export const viper = (): THREE.BufferGeometry => {
  const spine: V3[] = Array.from({ length: 12 }, (_, i) => [0.24 * sin(i * 1.05) * Math.min(1, i / 3), 0.05 * cos(i * 1.4), 0.75 - i * 0.215]);
  return solid([
    body([
      mass(rope(spine, [0.13, 0.2, 0.23, 0.22, 0.19, 0.14, 0.08, 0.03]), PAINT.scales, 0, SNAKE),
      mass(egg([0, 0.07, 1.02], [0.27, 0.13, 0.36], [-0.3, 0, 0]), PAINT.scales, 0.1, SNAKE), // the skull, thrown back
      ...[-1, 1].map((s) => mass(egg([s * 0.19, 0.03, 0.86], [0.13, 0.12, 0.17]), PAINT.scales, 0.08, SNAKE)), // the sacs of its poison
      mass(egg([0, -0.24, 0.98], [0.17, 0.055, 0.32], [0.55, 0, 0]), PAINT.belly, 0.05, SNAKE), // the jaw dropped
      cut(egg([0, -0.09, 1.12], [0.16, 0.075, 0.26]), PAINT.gore, 0.03),
    ], { cell: 0.048 }),
    ...[-1, 1].flatMap((s) => [
      ball(0.048, PAINT.pore, [s * 0.2, 0.16, 1.14]),
      wire([[s * 0.1, 0.05, 1.24], [s * 0.1, -0.09, 1.31], [s * 0.095, -0.22, 1.27]], 0.032, 0.005, PAINT.tooth, SNAKE),
      wire([[0, -0.17, 1.15], [0, -0.17, 1.4], [s * 0.08, -0.13, 1.56]], 0.016, 0.006, PAINT.gore, SNAKE),
    ]),
  ]);
};

/** The serpent-man's fang: curved, hollow, yellowed at its root where the gland still hangs, a bead of its venom at the point. */
export const fang = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rope([[0, 0.45, -0.95], [0, 0.5, -0.4], [0, 0.36, 0.2], [0, 0.02, 0.78], [0, -0.46, 1.18]], [0.3, 0.26, 0.2, 0.13, 0.02]), PAINT.tooth, 0),
      mass(rough(egg([0, 0.45, -1.02], [0.42, 0.38, 0.36]), 0.08, 4, 3), PAINT.gore, 0.05, BREATHE),
      mass(rough(egg([0.18, 0.26, -0.98], [0.24, 0.24, 0.28]), 0.08, 4, 6), PAINT.flesh, 0.1, BREATHE),
      mass(rope([[0, 0.45, -1.1], [0.1, 0.4, -1.4], [0.02, 0.32, -1.65]], [0.13, 0.06, 0.03]), PAINT.gore, 0.1, SNAKE),
      cut(rope([[0, 0.2, 0.72], [0, -0.16, 1.1]], [0.03, 0.02]), PAINT.venom, 0),
    ], { cell: 0.055 }),
    ball(0.12, PAINT.venom, [0, -0.5, 1.2], [0.85, 1.25, 0.85]),
    ball(0.05, PAINT.venom, [0.03, -0.48, 0.9]),
  ]);

/** Spat venom: two jets of it met in the air and flying as one, thin and bright, broken into beads behind. */
export const venom = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(egg([0, 0, 0.6], [0.36, 0.32, 0.58]), PAINT.venom, 0, BREATHE),
      ...[-1, 1].map((s) => mass(rope([[s * 0.1, 0, 0.4], [s * 0.26, 0.06, -0.2], [s * 0.2, 0, -0.85], [s * 0.3, 0.05, -1.25]], [0.28, 0.14, 0.08, 0.02]), PAINT.venom, 0.16, SNAKE)),
      mass(egg([0.24, 0.04, -0.62], [0.13, 0.12, 0.2]), PAINT.venom, 0.06, SNAKE),
      mass(egg([-0.22, 0.02, -0.98], [0.11, 0.1, 0.17]), PAINT.venom, 0.06, SNAKE),
    ], { cell: 0.06 }),
    ...drops(10, 0.7, -1.7, 0.44, 0.07, PAINT.venom, 47),
  ]);

/** A hand of Yeb: black, long in the finger, clutching as it comes, its wrist torn out into dark strings. */
export const hand = (): THREE.BufferGeometry => {
  const finger = (x: number, long: number, out: number): ReturnType<typeof mass>[] => [
    mass(rope([[x, 0.04, 0.05], [x * 1.35 + out * 0.5, 0.16, 0.48 * long], [x * 1.6 + out, 0.02, 0.88 * long], [x * 1.55 + out, -0.24, 1.12 * long]], [0.12, 0.098, 0.085, 0.05]), PAINT.darkFlesh, 0.07, FLAP),
    mass(egg([x * 1.35 + out * 0.5, 0.17, 0.48 * long], 0.112), PAINT.darkFlesh, 0.05, FLAP),
    mass(rope([[x * 1.56 + out, -0.22, 1.1 * long], [x * 1.5 + out, -0.42, 1.24 * long]], [0.05, 0.012]), PAINT.claw, 0.02, FLAP),
  ];
  return body([
    mass(block([0, 0, -0.25], [0.38, 0.13, 0.4], 0.12), PAINT.darkFlesh, 0),
    mass(egg([0.28, -0.08, -0.2], [0.2, 0.16, 0.34]), PAINT.darkFlesh, 0.14),
    mass(rope([[0, 0, -0.55], [0.02, 0.02, -0.95]], [0.24, 0.19]), PAINT.darkFlesh, 0.16),
    ...finger(-0.3, 0.86, -0.12), ...finger(-0.1, 1.05, -0.02), ...finger(0.11, 1.08, 0.03), ...finger(0.31, 0.95, 0.12),
    mass(rope([[0.32, -0.06, -0.35], [0.68, -0.02, 0], [0.76, -0.16, 0.36]], [0.15, 0.11, 0.065]), PAINT.darkFlesh, 0.1, FLAP),
    mass(rope([[0.76, -0.16, 0.36], [0.72, -0.3, 0.52]], [0.055, 0.012]), PAINT.claw, 0.02, FLAP),
    ...[0, 1, 2, 3].map((i) => mass(rope([[0.09 * cos(i * 1.6), 0.09 * sin(i * 1.6), -0.9], [0.2 * cos(i * 1.6 + 0.5), 0.2 * sin(i * 1.6 + 0.5), -1.25], [0.14 * cos(i * 1.6 + 1.2), 0.2 * sin(i * 1.6 + 1.2), -1.5 - 0.12 * i]], [0.1, 0.05, 0.015]), PAINT.tar, 0.08, SNAKE)),
  ], { cell: 0.05 });
};

/** The Mi-Go's puffball: a warted sac of their own fungoid flesh, its gills showing under it, its pores lit and open, the stalk it was plucked by. */
export const pod = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rough(egg([0, 0, 0.1], [0.74, 0.7, 0.76]), 0.07, 3, 2), PAINT.spore, 0, BREATHE),
      ...Array.from({ length: 15 }, (_, i) => {
        const y = 1 - (2 * (i + 0.5)) / 15, a = i * 2.4, s = Math.sqrt(1 - y * y), r = 0.12 + 0.1 * own(i, 3);
        return mass(egg([cos(a) * s * 0.72, y * 0.68, 0.1 + sin(a) * s * 0.74], r), PAINT.spore, 0.07, BREATHE);
      }),
      mass(rope([[0, -0.05, -0.55], [0.05, -0.12, -0.95], [-0.05, -0.05, -1.25]], [0.24, 0.13, 0.09]), PAINT.pale, 0.14),
      ...around(6, (a) => mass(rope([[cos(a) * 0.1, sin(a) * 0.1 - 0.06, -1.05], [cos(a) * 0.24, sin(a) * 0.24 - 0.05, -1.45]], [0.045, 0.012]), PAINT.pale, 0.04, SNAKE)),
    ], { cell: 0.06 }),
    ...Array.from({ length: 9 }, (_, i) => {
      const y = 1 - (2 * (i + 0.7)) / 9.6, a = i * 2.4 + 1, s = Math.sqrt(Math.max(0, 1 - y * y));
      return ball(0.055 + 0.03 * own(i, 9), PAINT.pore, [cos(a) * s * 0.79, y * 0.75, 0.1 + sin(a) * s * 0.81]);
    }),
  ]);

/** An eye that stares where it flies: wet, veined, the iris raised on it and the black well in it, its muscles and its nerve torn out behind. */
export const eyeball = (): THREE.BufferGeometry =>
  solid([
    ball(0.8, PAINT.white, [0, 0, 0.15]),
    body([
      mass(egg([0, 0, 0.78], [0.43, 0.43, 0.24]), PAINT.light, 0),
      cut(egg([0, 0, 1.08], [0.19, 0.19, 0.24]), PAINT.black, 0.02),
    ], { cell: 0.045 }),
    ball(0.19, PAINT.black, [0, 0, 0.94], [1, 1, 0.3]),
    ball(0.45, PAINT.film, [0, 0, 0.8], [1, 1, 0.62]),
    body([
      mass(rough(rope([[0, 0, -0.55], [0.04, -0.03, -1], [-0.06, 0.06, -1.6]], [0.22, 0.13, 0.05]), 0.05, 4, 3), PAINT.nerve, 0, SNAKE),
      ...around(5, (a, i) => mass(rope([[cos(a) * 0.68, sin(a) * 0.68, -0.18], [cos(a) * 0.52, sin(a) * 0.52, -0.62], [cos(a + 0.5) * 0.34, sin(a + 0.5) * 0.34, -1.05 - 0.25 * own(i)]], [0.11, 0.1, 0.02]), PAINT.gore, 0.08, SNAKE)),
    ], { cell: 0.055 }),
    ...around(9, (a, i) => wire([0, 1, 2, 3].map((k): V3 => { const t = 2.55 - k * 0.42, w = a + 0.22 * sin(k * 2 + i); return [sin(t) * cos(w) * 0.808, sin(t) * sin(w) * 0.808, 0.15 + cos(t) * 0.808]; }), 0.022, 0.006, PAINT.gore)),
  ]);

/** "The three-lobed burning eye": three slits of fire in one black hood of night, a ragged edge of it streaming. */
export const trilobe = (): THREE.BufferGeometry =>
  solid([
    body([
      ...around(3, (a) => mass(egg([cos(a + PI / 2) * 0.52, sin(a + PI / 2) * 0.52, 0], [0.43, 0.62, 0.3], [0, 0, a]), PAINT.dread, 0.16, BREATHE)),
      ...around(3, (a) => cut(egg([cos(a + PI / 2) * 0.55, sin(a + PI / 2) * 0.55, 0.32], [0.24, 0.47, 0.28], [0, 0, a]), PAINT.light, 0.04)),
    ], { cell: 0.055 }),
    ...around(3, (a) => ball(1, PAINT.light, [cos(a + PI / 2) * 0.55, sin(a + PI / 2) * 0.55, 0.1], [0.2 + 0.14 * Math.abs(cos(a + PI / 2)), 0.2 + 0.2 * Math.abs(sin(a + PI / 2)), 0.16])),
    ...around(3, (a) => ball(0.13, PAINT.black, [cos(a + PI / 2) * 0.5, sin(a + PI / 2) * 0.5, 0.27], [0.7, 0.7, 0.5])),
    ball(0.2, PAINT.spark, [0, 0, 0.16], [1, 1, 0.7]),
    ...around(9, (a, i) => sheet((u, v): V3 => [cos(a + (v - 0.5) * 0.5 * (1 - u)) * (0.9 - 0.25 * u), sin(a + (v - 0.5) * 0.5 * (1 - u)) * (0.9 - 0.25 * u), -0.05 - (0.9 + 0.7 * own(i)) * u], 7, 2, PAINT.dread, SNAKE)),
  ]);

/** The ghoul's thrown bone (2026-12-02): a thigh bone, the ball of its hip on its neck, the two knuckles of its knee, gnawed, the grave's clay still in it. */
export const bone = (): THREE.BufferGeometry =>
  body([
    mass(rope([[0, 0, -0.95], [0.05, 0.02, -0.3], [0.06, 0.03, 0.35], [0, 0, 0.92]], [0.18, 0.125, 0.12, 0.16]), PAINT.bone, 0),
    ...[-1, 1].map((s) => mass(egg([s * 0.17, 0, -1.08], [0.2, 0.2, 0.22]), PAINT.bone, 0.08)),
    mass(rope([[0, 0, 0.9], [-0.3, 0.02, 1.12]], [0.14, 0.11]), PAINT.bone, 0.1),
    mass(egg([-0.36, 0.02, 1.16], 0.2), PAINT.bone, 0.04),
    mass(egg([0.14, 0, 1.08], [0.15, 0.13, 0.19]), PAINT.bone, 0.1),
    ...[0, 1, 2, 3].map((i) => cut(egg([0.05 + 0.13 * cos(i * 1.9), 0.13 * sin(i * 1.9), -0.55 + i * 0.13], [0.05, 0.05, 0.035]), PAINT.oldBone, 0.02)), // teeth
    cut(egg([0.17, 0.12, -1.2], [0.11, 0.1, 0.1]), PAINT.marrow, 0.02),
    mass(rough(egg([0.1, 0.13, 0.2], [0.17, 0.12, 0.26]), 0.09, 6, 3), PAINT.loam, 0.03),
    mass(rough(egg([-0.08, -0.12, -0.75], [0.14, 0.1, 0.19]), 0.09, 6, 7), PAINT.loam, 0.03),
  ], { cell: 0.05 });

/** The ghast's kicked splinter (2026-12-21, Phase 16a): a long bone smashed, a spear of it left, open along its length on the dry comb of the marrow, grit on it. */
export const splinter = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(rope([[0.02, 0, -1.05], [0, 0.02, -0.2], [0, 0, 0.5], [0.03, -0.02, 1.4]], [0.27, 0.23, 0.17, 0.015]), PAINT.oldBone, 0),
      mass(rope([[0.16, 0.08, -0.7], [0.24, 0.12, 0], [0.2, 0.1, 0.62]], [0.12, 0.08, 0.01]), PAINT.oldBone, 0.05),
      mass(egg([0, 0, -1.15], [0.34, 0.27, 0.25]), PAINT.oldBone, 0.12),
      cut(rope([[0, 0.24, -0.9], [0, 0.2, 0], [0, 0.12, 0.9]], [0.13, 0.12, 0.05]), PAINT.marrow, 0),
      cut(broken([-0.26, -0.1, -1.4], [0.24, 0.3, 0.22], 11, 4), PAINT.marrow, 0),
      cut(broken([0.2, -0.2, 0.75], [0.12, 0.12, 0.3], 11, 9), PAINT.bone, 0),
    ], { cell: 0.05 }),
    ...drops(8, -0.6, -1.5, 0.4, 0.06, PAINT.ash, 53),
  ]);

/** The troglodyte's skull (2026-12-02): "lower than the Piltdown man": long and low, the brow one heavy bar over the dark sockets, the jaw gone, teeth above, gnawed along its crown. */
export const cranium = (): THREE.BufferGeometry =>
  solid([
    body([
      mass(egg([0, 0.12, -0.3], [0.56, 0.47, 0.8]), PAINT.bone, 0),
      mass(rope([[-0.5, 0.18, 0.32], [-0.24, 0.26, 0.56], [0, 0.22, 0.6], [0.24, 0.26, 0.56], [0.5, 0.18, 0.32]], [0.1, 0.13, 0.11, 0.13, 0.1]), PAINT.bone, 0.12), // the brow
      mass(egg([0, -0.14, 0.42], [0.34, 0.3, 0.3]), PAINT.bone, 0.14),
      ...[-1, 1].map((s) => mass(rope([[s * 0.32, -0.12, 0.5], [s * 0.53, -0.1, 0.28], [s * 0.5, -0.02, -0.2]], [0.1, 0.07, 0.06]), PAINT.bone, 0.06)), // the cheeks
      mass(block([0, -0.36, 0.58], [0.23, 0.11, 0.2], 0.08), PAINT.bone, 0.1), // the upper jaw
      ...[-1, 1].map((s) => cut(egg([s * 0.24, 0.03, 0.66], [0.17, 0.145, 0.24]), PAINT.marrow, 0.03)),
      cut(egg([0, -0.15, 0.76], [0.075, 0.12, 0.16]), PAINT.marrow, 0.02),
      ...[-0.6, -0.42, -0.26, -0.1].map((z, i) => cut(rope([[0.1, 0.64, z], [0.42, 0.46, z + 0.06]], [0.05, 0.03 + 0.01 * (i % 2)]), PAINT.oldBone, 0.02)),
      cut(broken([-0.44, 0.36, -0.7], [0.22, 0.2, 0.26], 11, 5), PAINT.marrow, 0),
    ], { cell: 0.048 }),
    ...[-0.17, -0.1, -0.034, 0.034, 0.1, 0.17].map((x, i) => ball(0.045, PAINT.tooth, [x, -0.48, 0.76 - 1.4 * x * x], [0.75, i === 1 ? 0.6 : 1.5, 0.75])),
  ]);

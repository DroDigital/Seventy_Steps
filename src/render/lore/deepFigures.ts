/**
 * The great images of the Deep package's places (2026-12-12; render/lore/deep*.ts stand them): each built at the origin, its feet on
 * y 0, facing +z, in metres at the size it is drawn here, as lists of closed solids by what they are made of (`stone`, and `glow` for
 * what is lit). A room's builder scales, turns and stands them (deepKit.ts `stand`). Render only: geometry.
 *
 *  - Tsathoggua, as "The Mound" and Clark Ashton Smith's tale that Lovecraft took him from have him: squat, pot-bellied, a toad's
 *    wide head with a bat's ears, sleepy lids half over the eyes;
 *  - Great Tulu, "the octopus-headed god" whose images K'n-yan keeps: squatting, the head a pulp of feelers, narrow wings behind,
 *    the claws on the knees, as the Call of Cthulhu's idol;
 *  - Yig's serpent, coiled, the hood raised;
 *  - a throne of the Great Ones: a seat no one sits in, its back a tall slab;
 *  - a man turned to stone and leather by Ghatanothoa's image, an arm thrown over his face;
 *  - one of the Ancient Ones on its pedestal: a cloaked, mitred shape with a sceptre.
 */

import type { Rgb } from '../palette';
import { scaleRgb } from '../palette';
import { ball, cube, cyl, limb, lathe, rnd, type G } from './deepKit';

export interface Figure {
  stone: G[];
  glow: G[];
}

/** Tsathoggua, about 11.6 m to the tips of his ears. */
export function toad(c: Rgb, eye: Rgb): Figure {
  const [dark, pale] = [scaleRgb(c, 0.7), scaleRgb(c, 1.25)];
  const stone: G[] = [
    ball(4, 0, 4.2, 0, c, 2, [1.25, 0.95, 1.1]), // the body
    ball(3.2, 0, 3.4, 2.3, pale, 2, [1.1, 1, 0.8]), // the belly, hung over the feet
    ball(2.6, 0, 8.3, 1.6, c, 2, [1.35, 0.7, 1.05]), // the head, wider than it is high
    cube(4.8, 0.24, 1, 0, 7.72, 3.55, scaleRgb(c, 0.3)), // the mouth, a line from ear to ear
    ball(0.5, 0, 8.25, 4.2, dark, 1, [1.6, 0.6, 0.7]), // the nostrils' boss
  ];
  for (const s of [-1, 1]) {
    stone.push(
      ball(2.9, s * 4.2, 2.6, -0.6, c, 2, [0.9, 0.9, 1.2]), // a haunch
      limb([s * 3.3, 5.4, 2], [s * 3.1, 0.6, 4.7], 1.3, 1, c, 10), // a foreleg, straight down to the paw
      ball(1.3, s * 3.1, 0.55, 5.3, pale, 1, [1.1, 0.5, 1.4]), // its paw
      ball(1.25, s * 4.6, 0.5, 2.4, pale, 1, [1, 0.45, 1.6]), // a hind foot, splayed
      ball(0.85, s * 1.5, 8.98, 3.55, dark, 1, [1.15, 0.5, 0.8]), // a heavy lid
      limb([s * 2.2, 9.2, 0.9], [s * 3.5, 11.6, 0.3], 0.7, 0.04, c, 6), // a bat's ear
      limb([s * 2.6, 9, 0.5], [s * 4.3, 10.4, -0.4], 0.5, 0.04, dark, 5), // and the lesser point behind it
    );
    for (let k = 0; k < 3; k++) stone.push(ball(0.34, s * (2.4 + k * 0.62), 0.3, 6.6, dark, 0, [0.8, 0.7, 1.5])); // the claws
  }
  return { stone, glow: [-1, 1].map((s) => cube(1.15, 0.16, 1, s * 1.5, 8.58, 3.62, eye)) }; // the eyes, all but shut
}

/** Great Tulu, squatting, about 9.4 m to the crown. */
export function tulu(c: Rgb, eye: Rgb, seed = 3): Figure {
  const [dark, pale] = [scaleRgb(c, 0.72), scaleRgb(c, 1.2)];
  const stone: G[] = [
    cube(5.6, 1, 5, 0, 0.5, 0, dark), // the block it squats on
    ball(2.3, 0, 3.6, -0.2, c, 2, [1.15, 1.15, 0.95]), // the bloated body
    ball(1.7, 0, 7.4, 0.3, c, 2, [1, 1.25, 1]), // the pulpy head
    ball(1.2, 0, 6.2, 0.2, c, 1, [1.1, 0.8, 1]), // its neck's swell
  ];
  for (const s of [-1, 1]) {
    stone.push(
      limb([s * 1.5, 2.2, 0.4], [s * 2.2, 3, 2.3], 0.95, 0.8, c, 8), // a thigh, drawn up
      limb([s * 2.2, 3, 2.3], [s * 2, 1, 2.6], 0.75, 0.6, c, 8), // the shin
      ball(0.7, s * 2, 1.15, 3, pale, 1, [1, 0.5, 1.5]), // the clawed foot on the block's edge
      limb([s * 2.2, 5.3, 0], [s * 2.5, 3.5, 1.6], 0.6, 0.5, c, 7), // an arm, down to the knee
      ball(0.55, s * 2.4, 3.4, 2, pale, 1, [1, 0.7, 1.3]), // its claw on the knee
      limb([s * 1.2, 5.6, -1.3], [s * 3.2, 8.6, -2.6], 0.5, 0.12, dark, 6), // a wing's arm, narrow, folded up behind
      limb([s * 3.2, 8.6, -2.6], [s * 2.6, 3.2, -2.2], 0.32, 0.06, dark, 5), // and its long finger, down again
      cube(0.14, 4.4, 1.7, s * 2.5, 5.6, -2.2, dark), // the membrane between
    );
  }
  for (let k = 0; k < 9; k++) { // the feelers, a beard of them over the breast
    const a = ((k - 4) / 4) * 1.1;
    const [x0, len] = [Math.sin(a) * 1.25, 2.6 + rnd(seed, k) * 2.2];
    stone.push(limb([x0, 6.9, 0.3 + Math.cos(a) * 1.3], [x0 * 1.5 + (rnd(seed, k + 20) - 0.5) * 0.8, 6.9 - len, 1.7 + Math.cos(a) * 0.9 + rnd(seed, k + 40) * 0.6], 0.34, 0.07, k % 2 ? c : pale, 6));
  }
  return { stone, glow: [-1, 1].map((s) => ball(0.2, s * 0.8, 7.9, 1.75, eye, 1, [1.3, 0.6, 0.6])) };
}

/** A serpent coiled, its hood raised: about 5.2 m. */
export function serpent(c: Rgb, eye: Rgb): Figure {
  const stone: G[] = [];
  const pale = scaleRgb(c, 1.25);
  let prev: [number, number, number] | null = null;
  for (let i = 0; i <= 46; i++) { // three coils narrowing as they rise, then the neck
    const t = i / 46;
    const a = t * Math.PI * 6.2;
    const r = 2.1 * (1 - t * 0.72);
    const p: [number, number, number] = t < 0.8 ? [Math.cos(a) * r, 0.36 + t * 2.4, Math.sin(a) * r] : [Math.cos(a) * r * (1 - (t - 0.8) * 4), 2.28 + (t - 0.8) * 12, Math.sin(a) * r * (1 - (t - 0.8) * 4) + (t - 0.8) * 2];
    if (prev) stone.push(limb(prev, p, 0.5 - t * 0.14, 0.5 - (t + 0.02) * 0.14, i % 2 ? c : pale, 7));
    stone.push(ball(0.5 - t * 0.14, p[0], p[1], p[2], c, 0));
    prev = p;
  }
  const [hx, hy, hz] = prev!;
  stone.push(ball(0.75, hx, hy + 0.1, hz - 0.1, c, 1, [1.5, 1.1, 0.35]), ball(0.42, hx, hy + 0.45, hz + 0.45, pale, 1, [0.9, 0.7, 1.5])); // the hood and the head
  return { stone, glow: [-1, 1].map((s) => ball(0.07, hx + s * 0.2, hy + 0.55, hz + 0.9, eye, 1)) };
}

/** A throne no one sits in: a seat between arms, its back a slab `h` high. About 3.2 m broad at `h` 9. */
export function throne(c: Rgb, h = 9): G[] {
  const k = h / 9;
  const dark = scaleRgb(c, 0.8);
  return [
    cube(3.2 * k, 2 * k, 2.6 * k, 0, 1 * k, 0, c), // the seat's block
    cube(3.4 * k, h, 0.7 * k, 0, h / 2, -1.5 * k, dark), // the back
    cube(2.4 * k, 0.5 * k, 0.9 * k, 0, h + 0.2 * k, -1.5 * k, c), // its head-stone
    ...[-1, 1].flatMap((s) => [cube(0.6 * k, 1.5 * k, 2.6 * k, s * 1.5 * k, 2.75 * k, 0, dark), cyl(0.45 * k, 0.3 * k, 0.6 * k, s * 1.5 * k, 3.5 * k, 1 * k, c, 8)]), // the arms, a boss at each end
    cube(3.8 * k, 0.5 * k, 1.4 * k, 0, 0.25 * k, 1.9 * k, dark), // the footstool
  ];
}

/** A man turned to stone where he stood, an arm thrown over his eyes: 1.8 m. `pose` 0..1 varies him. */
export function petrified(c: Rgb, pose: number): G[] {
  const dark = scaleRgb(c, 0.8);
  const lean = (pose - 0.5) * 0.5;
  const kneel = pose > 0.7;
  const hip = kneel ? 0.55 : 0.95;
  const out: G[] = kneel
    ? [limb([-0.14, hip, 0], [-0.16, 0.08, 0.42], 0.1, 0.08, c, 6), limb([0.14, hip, 0], [0.2, 0.3, 0.45], 0.1, 0.08, c, 6), limb([0.2, 0.3, 0.45], [0.2, 0.06, 0.05], 0.08, 0.07, c, 6), limb([-0.16, 0.08, 0.42], [-0.16, 0.07, -0.3], 0.08, 0.07, c, 6)]
    : [limb([-0.14, hip, 0], [-0.2, 0.04, 0.12 + lean], 0.11, 0.08, c, 6), limb([0.14, hip, 0], [0.22, 0.04, -0.2 - lean], 0.11, 0.08, c, 6)];
  const sh = hip + 0.58; // the shoulders
  out.push(
    limb([0, hip - 0.05, 0], [0, sh, -0.12 + lean * 0.3], 0.19, 0.21, dark, 7), // the trunk, flinching back
    limb([0, sh - 0.05, -0.12 + lean * 0.3], [0, sh + 0.14, -0.155 + lean * 0.3], 0.075, 0.06, c, 6),
    ball(0.12, 0, sh + 0.2, -0.16 + lean * 0.3, c, 1, [0.9, 1.1, 1]), // the head on its neck, turned away
    limb([0.2, sh, -0.1], [0.3, sh + 0.2, 0.18], 0.07, 0.06, c, 5), limb([0.3, sh + 0.2, 0.18], [0, sh + 0.26, 0.08], 0.06, 0.05, c, 5), // an arm over the eyes
    limb([-0.2, sh, -0.1], [-0.42, sh - 0.3 + pose * 0.5, 0.2], 0.07, 0.06, c, 5), limb([-0.42, sh - 0.3 + pose * 0.5, 0.2], [-0.5, sh - 0.1 + pose * 0.6, 0.48], 0.06, 0.05, c, 5), // the other warding it off
    cyl(0.34, 0.3, 0.06, 0, 0, 0, dark, 8), // the stone it has become one with
  );
  return out;
}

/** One of the Ancient Ones, cloaked and mitred, a sceptre in its hand: about 3.1 m, to stand on a pedestal. */
export function cloaked(c: Rgb, eye: Rgb): Figure {
  const dark = scaleRgb(c, 0.75);
  const stone: G[] = [
    lathe([[0.72, 0], [0.62, 0.5], [0.5, 1.4], [0.44, 1.95], [0.5, 2.1], [0.3, 2.3]], 0, 0, 0, c, 10), // the cloak, falling straight
    ball(0.26, 0, 2.42, 0.04, dark, 1, [1, 1.15, 1]), // the hooded head
    lathe([[0.27, 0], [0.3, 0.12], [0.2, 0.5], [0.04, 0.72]], 0, 2.56, 0, c, 8), // the tall mitre
    limb([0.5, 1.5, 0.3], [0.62, 3.05, 0.42], 0.035, 0.03, dark, 5), // the sceptre
    limb([0.36, 1.7, 0.1], [0.56, 1.75, 0.36], 0.1, 0.07, c, 5), // the sleeve that holds it
  ];
  return { stone, glow: [ball(0.11, 0.62, 3.12, 0.42, eye, 1)] }; // its carved head, which glows
}

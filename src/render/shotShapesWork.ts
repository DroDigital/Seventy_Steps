/**
 * The shots of made things and of the night (round 69; data/shotForms.ts): iron, brass and gold a sorcerer's hands once held,
 * and a moon, a note, a voice's ripple, reeds, an ankh and a poppy. Each is in its own frame, flying toward +z, about two units
 * long. Render only: geometry.
 */

import * as THREE from 'three';
import { around, ball, BODY, DARK, FLAP, gem, HOT, limb, PALE, part, plate, ring, rock, rod, slab, SNAKE, solid, STILL } from './shotKit';

/** Hutchinson's chain: two iron links, one turned on the other, rimed with frost. */
export const chainlink = (): THREE.BufferGeometry =>
  solid([
    ring(0.55, 0.15, BODY, [0, 0, -0.45], [0, 0, 0], [0.75, 1.3, 1]),
    ring(0.55, 0.15, PALE, [0, 0, 0.45], [0, Math.PI / 2, 0], [0.75, 1.3, 1]),
    ...[[0, 0.78, -0.45], [0, -0.78, -0.45], [0, 0.78, 0.45], [0.25, -0.78, 0.45]].map((p) => ball(0.12, HOT, p as [number, number, number])),
  ]);

/** The Terrible Old Man's Spanish gold: a thick coin, a milled rim, a cross struck on its face. */
export const coin = (): THREE.BufferGeometry =>
  solid([
    rod(0.9, 0.9, 0.18, BODY, [0, 0, 0], [0, 0, 0], 0, 10),
    ring(0.9, 0.07, PALE, [0, 0, 0], [0, 0, 0], [1, 1, 1], 10),
    slab(0.12, 0.6, 0.06, PALE, [0, 0, 0.1]),
    slab(0.6, 0.12, 0.06, PALE, [0, 0, 0.1]),
    ball(0.14, HOT, [0, 0, 0.13]),
  ]);

/** A stroke of a sign, bent through its points, and the bead of light at its end. */
const stroke = (pts: [number, number][], r: number, tone: number): THREE.BufferGeometry[] => [
  ...pts.slice(1).map((p, i) => limb([pts[i][0], pts[i][1], 0], [p[0], p[1], 0], r, r * 0.86, tone)),
  ball(r * 1.15, HOT, [...pts[pts.length - 1], 0] as [number, number, number]),
];

/** Of the signs cut in the Silver Key: a stem that curls over at its head into a hook, crossed twice, a spark in the hook. */
export const cipherhook = (): THREE.BufferGeometry =>
  solid([
    ...stroke([[-0.12, -1.1], [-0.2, -0.2], [-0.1, 0.6], [0.3, 1], [0.72, 0.72], [0.62, 0.28]], 0.13, BODY),
    ...stroke([[-0.62, -0.42], [0.34, -0.2]], 0.1, PALE),
    ...stroke([[0.4, -0.7], [-0.5, -0.82]], 0.09, PALE),
    ball(0.17, HOT, [0.26, 0.52, 0]),
    gem(0.14, HOT, [-0.16, 0.1, 0.18], [1, 1, 1.6]),
  ]);

/** Of the signs cut in the Silver Key: three tines on a bow, a ring hung under it, off its middle. */
export const cipherfork = (): THREE.BufferGeometry =>
  solid([
    ...stroke([[-0.72, 0.95], [-0.62, 0.3], [0, 0.02], [0.66, 0.34], [0.6, 1.02]], 0.12, BODY),
    ...stroke([[0.04, 1.15], [-0.02, 0.1], [0.1, -0.42]], 0.11, PALE),
    ring(0.32, 0.1, BODY, [0.2, -0.76, 0], [0, 0, 0], [1, 1.12, 1], 9),
    ball(0.12, HOT, [0.2, -0.76, 0]),
    gem(0.15, HOT, [0, 0.02, 0.18], [1, 1, 1.6]),
  ]);

/** Of the signs cut in the Silver Key: a lidless eye on its side, struck through, a tail running from its corner. */
export const ciphereye = (): THREE.BufferGeometry =>
  solid([
    ...stroke([[-0.95, 0.1], [-0.3, 0.56], [0.45, 0.46], [0.9, 0.02]], 0.12, BODY),
    ...stroke([[0.9, 0.02], [0.35, -0.38], [-0.4, -0.3], [-0.95, 0.1]], 0.1, BODY),
    ...stroke([[0.9, 0.02], [0.7, -0.6], [0.16, -0.98], [-0.3, -0.8]], 0.1, PALE),
    ...stroke([[-0.34, 0.95], [0.1, -0.62]], 0.08, PALE),
    ball(0.2, HOT, [-0.08, 0.08, 0.05]),
    gem(0.13, HOT, [0.9, 0.02, 0.16], [1, 1, 1.6]),
  ]);

/** A torch of the Cavern of Flame: a stick, a head of pitched rag bound to it with cord, charred, with fire in its folds (its flames: render/shotFire.ts). */
export const brand = (): THREE.BufferGeometry =>
  solid([
    rod(0.13, 0.11, 2.1, BODY, [0, 0, -0.6]),
    rod(0.2, 0.34, 0.55, DARK, [0, 0, 0.55], [0, 0, 0], STILL, 7),
    rock(0.4, DARK, [0, 0, 0.92], [1, 1, 1.05], 5, 0.2),
    ...[0.38, 0.6].map((z, i) => ring(0.25 + i * 0.07, 0.045, PALE, [0, 0, z], [0.12, 0.2 * (i ? 1 : -1), 0], [1, 1, 1], 9)),
    ...[0.4, 1.7, 2.9, 4.3, 5.4].map((a, i) => gem(0.13, HOT, [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.86 + 0.1 * (i % 3)], [0.6, 0.6, 1.5], [0, 0, a])),
  ]);

/** A javelin (2026-12-21, Phase 16a: the Men of Leng's, and the moon-beasts' from their slaves): a long dark shaft, a leaf of iron at its head, bright along the edge, a binding behind it. */
export const javelin = (): THREE.BufferGeometry =>
  solid([
    rod(0.05, 0.06, 2.6, DARK, [0, 0, -0.25]),
    gem(0.2, BODY, [0, 0, 1.22], [0.55, 0.18, 1.6]),
    gem(0.09, HOT, [0, 0, 1.38], [0.5, 0.3, 1.6]),
    ring(0.075, 0.03, PALE, [0, 0, 0.95]),
    ring(0.07, 0.025, PALE, [0, 0, -1.3]),
  ]);

/** A man-lizard's dart (2026-12-22, Phase 18a: "poison darts", blown from its tube): a sliver of dark wood, its head wet with a bead of the poison, a
 * tuft of down behind to stop the tube. */
export const blowdart = (): THREE.BufferGeometry =>
  solid([
    rod(0.1, 0.08, 2.1, DARK, [0, 0, -0.1]),
    rod(0.13, 0.02, 0.62, BODY, [0, 0, 1.2]),
    ball(0.15, BODY, [0, 0, 0.94], [1, 1, 1.5]),
    rod(0.27, 0.09, 0.42, PALE, [0, 0, -1.24], [0, 0, 0], 0, 7),
  ]);

/** Lilith's Black Moon: a crescent blade, its horns tipped with light. */
export const crescent = (): THREE.BufferGeometry => {
  const [e, c] = [0.6, 0.35];
  const [tx, ty] = [Math.cos(e), Math.sin(e)];
  const inner = Math.hypot(tx - c, ty);
  const lower = Math.atan2(-ty, tx - c);
  const shape = new THREE.Shape();
  for (let i = 0; i <= 12; i++) {
    const a = e + ((Math.PI * 2 - 2 * e) * i) / 12;
    if (i) shape.lineTo(Math.cos(a), Math.sin(a));
    else shape.moveTo(Math.cos(a), Math.sin(a));
  }
  const upper = Math.atan2(ty, tx - c) - Math.PI * 2;
  for (let i = 1; i <= 12; i++) {
    const a = lower + ((upper - lower) * i) / 12;
    shape.lineTo(c + Math.cos(a) * inner, Math.sin(a) * inner);
  }
  return solid([plate(shape, 0.3, BODY), ball(0.17, HOT, [tx, ty, 0]), ball(0.17, HOT, [tx, -ty, 0])]);
};

/** Zann's viol: two eighth notes, beamed. */
export const note = (): THREE.BufferGeometry =>
  solid([
    ball(0.46, BODY, [-0.65, -0.8, 0], [1, 0.75, 0.6]),
    ball(0.46, BODY, [0.55, -0.6, 0], [1, 0.75, 0.6]),
    slab(0.12, 1.75, 0.12, BODY, [-0.27, 0.05, 0]),
    slab(0.12, 1.75, 0.12, BODY, [0.83, 0.25, 0]),
    slab(1.25, 0.24, 0.12, HOT, [0.28, 0.95, 0], [0, 0, -0.12]),
  ]);

/** The Whisperer's voice (2026-12-14, Phase 12): three wave-fronts of a buzzing sound, the foremost widest, about a bright knot. */
export const ripple = (): THREE.BufferGeometry =>
  solid([
    ring(0.85, 0.09, PALE, [0, 0, 0.55], [0, 0, 0], [1, 1, 1], 12),
    ring(0.6, 0.09, BODY, [0, 0, 0], [0, 0, 0], [1, 1, 1], 10),
    ring(0.36, 0.08, BODY, [0, 0, -0.5], [0, 0, 0], [1, 1, 1], 8),
    ball(0.16, HOT, [0, 0, -0.85]),
  ]);

/** The High Priest's flute (2026-12-22, Phase 16c): a loathsome note, a sour thread that writhes as it flies, four warped rings of it strung unevenly along it, none round and none square to it, and a bright wet head. */
export const skirl = (): THREE.BufferGeometry => {
  const along = (t: number): [number, number, number] => [0.3 * Math.sin(t * 6 + 0.4) * (0.45 + 0.55 * t), 0.24 * Math.cos(t * 4.6), 1.2 - 2.6 * t];
  const warped = (t: number, big: number, small: number, tone: number, rot: [number, number, number], sc: [number, number, number]): THREE.BufferGeometry =>
    part(new THREE.TorusGeometry(big, small, 4, 9), tone, { at: along(t), rot, sc, move: SNAKE });
  return solid([
    ball(0.19, HOT, along(0), [1, 0.8, 1.5], SNAKE),
    ...Array.from({ length: 8 }, (_, i) => limb(along(i / 8), along((i + 1) / 8), 0.13 - 0.013 * i, 0.117 - 0.013 * i, i % 2 ? BODY : PALE, SNAKE)),
    warped(0.12, 0.8, 0.1, PALE, [0.4, -0.25, 0.3], [1, 0.78, 1]),
    warped(0.36, 0.42, 0.09, BODY, [-0.55, 0.3, 0], [0.8, 1.2, 1]),
    warped(0.54, 0.6, 0.08, BODY, [0.3, 0.6, 0.8], [1.15, 0.66, 1]),
    warped(0.8, 0.27, 0.06, DARK, [-0.3, -0.5, 0.4], [1.25, 0.8, 1]),
  ]);
};

/** The Daemon Pipers' note (2026-12-24, Phase 20c): "the thin, monotonous whine of accursed flutes", seen as breath is seen in the cold: one small pale ring, not quite round, a lesser one askew in its wake, and the thread of breath they are blown on. */
export const tone = (): THREE.BufferGeometry =>
  solid([
    ring(0.74, 0.085, PALE, [0, 0, 0.5], [0.14, 0.1, 0], [1, 0.86, 1], 14),
    ring(0.4, 0.06, BODY, [0.07, -0.05, -0.25], [-0.42, 0.3, 0], [0.86, 1.12, 1], 10),
    ring(0.2, 0.05, BODY, [-0.05, 0.04, -0.8], [0.35, -0.45, 0], [1.2, 0.8, 1], 8),
    limb([0, 0, 0.42], [0.06, -0.04, -0.3], 0.05, 0.04, HOT, SNAKE),
    limb([0.06, -0.04, -0.3], [-0.06, 0.05, -1.25], 0.04, 0.015, PALE, SNAKE),
  ]);

/** Nyarlathotep's ankh: a loop above a crossbar and a stem, a jewel in the loop. */
export const ankh = (): THREE.BufferGeometry =>
  solid([
    ring(0.42, 0.12, BODY, [0, 0.75, 0], [0, 0, 0], [1, 1.15, 1], 10),
    slab(1.2, 0.22, 0.18, BODY, [0, 0.15, 0]),
    slab(0.22, 1.4, 0.18, BODY, [0, -0.55, 0]),
    ball(0.17, HOT, [0, 0.75, 0]),
    gem(0.15, PALE, [0, -1.3, 0], [1, 1.4, 1]),
  ]);

/** Hypnos' poppy: two rings of petals about a dark seed-head ringed with stamens. */
export const poppy = (): THREE.BufferGeometry =>
  solid([
    ...around(5, (a) => ball(0.62, BODY, [Math.cos(a) * 0.62, Math.sin(a) * 0.62, -0.3], [1, 0.8, 0.26], FLAP)),
    ...around(5, (a) => ball(0.4, PALE, [Math.cos(a + 0.63) * 0.34, Math.sin(a + 0.63) * 0.34, -0.05], [1, 0.8, 0.3], FLAP)),
    ball(0.24, DARK, [0, 0, 0.08]),
    ...around(6, (a) => ball(0.07, HOT, [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.15])),
  ]);

/** Hastur's Yellow Sign: three arms curling out of a bright heart, each tipped with light. */
export const sign = (): THREE.BufferGeometry =>
  solid([
    ball(0.3, HOT, [0, 0, 0.05]),
    ...around(3, (a) => {
      const pts: [number, number, number][] = [0, 1, 2, 3, 4].map((i) => [Math.cos(a + i * 0.34) * (0.2 + i * 0.22), Math.sin(a + i * 0.34) * (0.2 + i * 0.22), 0]);
      return solid([...[0, 1, 2, 3].map((i) => limb(pts[i]!, pts[i + 1]!, 0.17 - i * 0.025, 0.14 - i * 0.025, i === 3 ? PALE : BODY)), ball(0.13, HOT, pts[4]!)]);
    }),
  ]);

/** The Ancient Ones' seal: a slab of cyclopean masonry, edged in dark, a rune burning on its face. */
export const tablet = (): THREE.BufferGeometry =>
  solid([
    slab(1.3, 1.8, 0.28, BODY),
    ...[-1, 1].map((s) => slab(0.12, 1.8, 0.32, DARK, [s * 0.7, 0, 0])),
    slab(0.12, 0.95, 0.05, HOT, [0, -0.05, 0.16]),
    slab(0.62, 0.12, 0.05, HOT, [0, 0.22, 0.16]),
    ring(0.2, 0.05, HOT, [0, 0.62, 0.16], [0, 0, 0], [1, 1, 1], 8),
    gem(0.2, PALE, [0.45, 0.95, 0], [1, 0.7, 0.6]),
  ]);

/** A block of the Gnorri's "singular labyrinths" (2026-12-21, Phase 16b; the throw invented, fitting): squared sea-stone, the labyrinth itself cut
 * small on its face as a square spiral, weed on one corner. */
export const meander = (): THREE.BufferGeometry =>
  solid([
    slab(1.3, 1, 1.5, BODY),
    slab(0.95, 0.08, 0.13, PALE, [0, 0.53, 0.52]),
    slab(0.13, 0.08, 1.04, PALE, [0.42, 0.53, 0]),
    slab(0.82, 0.08, 0.13, PALE, [0.06, 0.53, -0.46]),
    slab(0.13, 0.08, 0.66, PALE, [-0.3, 0.53, -0.17]),
    slab(0.45, 0.08, 0.13, PALE, [-0.1, 0.53, 0.1]),
    ball(0.09, HOT, [0.1, 0.57, 0.1]),
    rock(0.26, DARK, [-0.6, -0.4, 0.6], [1.2, 0.7, 1], 73),
  ]);

/** The reanimated dead's stone (2026-12-02): a block of the old wall, mortar left on two faces, a corner broken off and its dark bed showing. */
export const masonry = (): THREE.BufferGeometry =>
  solid([
    slab(1.05, 0.8, 1.6, BODY),
    slab(1.07, 0.12, 1.62, PALE, [0, 0.42, 0]),
    slab(0.12, 0.82, 1.62, PALE, [-0.55, 0, 0]),
    rock(0.36, DARK, [0.42, -0.3, 0.7], [1, 0.8, 0.9], 5),
    gem(0.14, HOT, [0.2, 0.43, -0.5], [1, 0.4, 1.4]),
  ]);

/** The Innsmouth hybrid's lantern (2026-12-07): "lanterns bobbing in the darkness": a ship's lantern, its iron frame and cap, the glass lit within, the bail it hung by. */
export const lantern = (): THREE.BufferGeometry =>
  solid([
    rod(0.42, 0.42, 1.0, HOT, [0, 0, 0], [0, 0, 0], 0, 8),
    ...[[0.32, 0.32], [-0.32, 0.32], [0.32, -0.32], [-0.32, -0.32]].map(([x, y]) => slab(0.08, 0.08, 1.05, DARK, [x, y, 0])),
    rod(0.5, 0.5, 0.16, BODY, [0, 0, -0.58], [0, 0, 0], 0, 8),
    rod(0.2, 0.5, 0.36, BODY, [0, 0, 0.72], [0, 0, 0], 0, 8),
    ring(0.32, 0.05, DARK, [0, 0, 1.08], [0, Math.PI / 2, 0], [1, 1, 1], 8),
  ]);

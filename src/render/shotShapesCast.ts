/**
 * The shots of the cast and the conjured, and of what a sorcerer made or kept (round 69; data/shotForms.ts): globes and stars and
 * coils of light, stone and crystal, a torn page, a crooked knife, a pen, a flask, a phial, an urn, a handful of salts. Each is in its own frame, flying toward
 * +z, about two units long. Render only: geometry.
 */

import * as THREE from 'three';
import { around, ball, BODY, BREATHE, DARK, FLAP, gem, HOT, limb, PALE, part, plate, ring, rock, rod, slab, solid } from './shotKit';

/** Yog-Sothoth's "congeries of iridescent globes": five that cling, no two of a size. */
export const globes = (): THREE.BufferGeometry =>
  solid([
    ball(0.62, BODY),
    ball(0.4, PALE, [0.78, 0.5, 0.3]),
    ball(0.42, BODY, [-0.72, 0.4, -0.35]),
    ball(0.36, PALE, [0.15, -0.8, 0.45]),
    ball(0.3, HOT, [-0.3, -0.45, -0.75]),
  ]);

/** The Elder Thing's head: a five-pointed star with a bright eye in the middle. */
export const pentastar = (): THREE.BufferGeometry => {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.55 : 1.2;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return solid([plate(shape, 0.4, BODY), ball(0.3, HOT, [0, 0, 0.22]), ...around(5, (a) => ball(0.13, PALE, [Math.cos(a + Math.PI / 2) * 1.05, Math.sin(a + Math.PI / 2) * 1.05, 0.15]))]);
};

/** The Yithians' weapon: a coil of rings tightening toward a lightning core. */
export const helix = (): THREE.BufferGeometry =>
  solid([
    rod(0.16, 0.16, 2.3, HOT),
    ...[0, 1, 2, 3, 4, 5].map((i) => ring(0.72 - i * 0.07, 0.1, i % 2 ? PALE : BODY, [0, 0, -0.95 + i * 0.38], [0, 0, i * 0.5])),
    gem(0.3, HOT, [0, 0, 1.3], [1, 1, 1.6]),
  ]);

/** The Light-Being of Algol: rays crossed through a white heart. */
export const flare = (): THREE.BufferGeometry =>
  solid([
    gem(1, BODY, [0, 0, 0], [0.14, 0.14, 1.5]),
    gem(1, BODY, [0, 0, 0], [1.5, 0.14, 0.14]),
    gem(1, BODY, [0, 0, 0], [0.14, 1.5, 0.14]),
    gem(1, PALE, [0, 0, 0], [1.1, 0.12, 0.12], [0, 0, Math.PI / 4]),
    gem(1, PALE, [0, 0, 0], [1.1, 0.12, 0.12], [0, 0, -Math.PI / 4]),
    ball(0.42, HOT),
  ]);

/** The Yekubian's lightning (2026-12-22, Phase 18a: the cubes' "threads of sapphire lightnings", lent to its box): one jagged thread, white where it
 * runs and blue where it forks, thinning to nothing behind; it rolls fast about its line, so no two moments of it are alike. */
export const spark = (): THREE.BufferGeometry => {
  const line: [number, number, number][] = [[0, 0, 1.4], [0.2, 0.11, 1], [-0.17, -0.06, 0.62], [0.26, -0.2, 0.2], [-0.12, 0.2, -0.16], [0.16, 0.06, -0.6], [-0.06, -0.12, -0.98], [0.02, 0, -1.4]];
  const forks: [number, [number, number, number]][] = [[1, [0.62, 0.3, 0.5]], [3, [0.6, -0.62, -0.28]], [4, [-0.6, 0.5, -0.6]], [5, [0.5, 0.36, -1.02]]];
  return solid([
    ...line.slice(1).map((p, i) => limb(line[i], p, 0.075 - 0.007 * i, 0.068 - 0.007 * i, i % 3 === 2 ? PALE : HOT)),
    ...forks.map(([i, to]) => limb(line[i], to, 0.05, 0.008, BODY)),
    gem(0.15, HOT, line[0], [0.8, 0.8, 1.8]),
  ]);
};

/** The glint of the archivist's mirror (2026-12-24, Phase 21d: "The central mirror was circular and convex"): one hard point of light, the thin
 * round of the glass about it with the dark between, and the four fine rays a hard glint throws, two long and two short. */
export const glint = (): THREE.BufferGeometry =>
  solid([
    ball(0.26, HOT, [0, 0, 0.06], [1, 1, 0.7]),
    ring(0.56, 0.035, BODY, [0, 0, 0], [0, 0, 0], [1, 1, 1], 16),
    ...around(4, (a, i) => {
      const [reach, tone] = i % 2 ? [0.92, PALE] : [1.42, HOT];
      return limb([Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.05], [Math.cos(a) * reach, Math.sin(a) * reach, -0.12], 0.075, 0.01, tone);
    }),
    ...around(3, (a) => gem(0.06, BODY, [Math.cos(a + 0.5) * 0.2, Math.sin(a + 0.5) * 0.2, -0.42 - 0.12 * a], [0.7, 0.7, 1.8])),
  ]);

/** A gods' stone: a rough boulder with a second and a third knocked against it. */
export const crag = (): THREE.BufferGeometry => solid([rock(0.85, BODY, [0, 0, 0], [1.1, 0.85, 1], 3), rock(0.5, PALE, [0.55, 0.35, 0.2], [1, 1, 1], 7), rock(0.4, DARK, [-0.5, -0.3, 0.3], [1, 1, 1], 11)]);

/** A Martense's clod (Phase 11): a lump of burrow-loam, two stones bedded in it and crumbs breaking off. */
export const loam = (): THREE.BufferGeometry =>
  solid([rock(0.8, DARK, [0, 0, 0], [1.15, 0.8, 1], 5), rock(0.32, PALE, [0.5, 0.25, 0.3], [1, 0.8, 1], 13), rock(0.26, BODY, [-0.45, -0.2, -0.35], [1, 1, 1], 17),
    ball(0.16, DARK, [0.2, -0.55, 0.6]), ball(0.12, DARK, [-0.6, 0.4, 0.2])]);

/** A Gnoph-keh's glacial ice chunk (Phase 13a): a jagged slab of rime-crusted ice with two sharp splinters jutting off it. */
export const ice = (): THREE.BufferGeometry =>
  solid([
    rock(0.82, BODY, [0, 0, 0], [1.05, 0.72, 1.25], 19),
    gem(0.75, PALE, [0.42, 0.28, 0.32], [0.26, 0.26, 0.95], [0.35, 0.45, 0.2]),
    gem(0.62, HOT, [-0.38, -0.18, -0.22], [0.24, 0.24, 0.82], [-0.4, -0.3, 0.5]),
    rock(0.34, DARK, [0.15, -0.38, -0.25], [1.1, 0.7, 0.9], 23),
  ]);

/** A Nameless City Reptile's sandstone block fragment (Phase 14a): a dressed sandstone corner chipped off a low passage, ochre grit breaking off. */
export const sandstone = (): THREE.BufferGeometry =>
  solid([
    slab(0.95, 0.56, 1.32, BODY, [0, 0, 0], [0.15, -0.25, 0.2]),
    rock(0.54, PALE, [-0.26, 0.2, 0.28], [1.1, 0.7, 0.9], 29),
    rock(0.36, DARK, [0.34, -0.18, -0.35], [0.9, 1, 0.9], 31),
    gem(0.18, HOT, [0.22, 0.28, 0.52], [0.8, 0.8, 1.1], [0.4, 0.2, 0.6]),
  ]);

/** A Hybrid Mummy's offering jar (Phase 14a): a squat twine-banded clay canopic vessel with a beast-snouted stopper and tomb dust spilling. */
export const canopic = (): THREE.BufferGeometry => {
  const profile = [[0.001, -0.82], [0.44, -0.82], [0.68, -0.2], [0.64, 0.35], [0.42, 0.62], [0.5, 0.74], [0.22, 1.02], [0.001, 1.02]].map(([x, y]) => new THREE.Vector2(x, y));
  return solid([
    part(new THREE.LatheGeometry(profile, 8), BODY),
    ring(0.67, 0.055, DARK, [0, 0.08, 0], [Math.PI / 2, 0, 0]),
    slab(0.16, 0.14, 0.44, PALE, [0, 0.84, 0.26], [0.2, 0, 0]),
    ball(0.14, HOT, [0.18, 0.1, 0.66]),
    ball(0.11, DARK, [-0.36, -0.18, 0.52]),
  ]);
};

/** A K'n-yan Dweller's thought (Phase 15a): a narrow gold lozenge cut as the trim of its robe, a bright core along its length. */
export const lozenge = (): THREE.BufferGeometry =>
  solid([
    gem(1.1, BODY, [0, 0, 0], [0.34, 0.12, 1.2], [0, 0, 0]),
    gem(0.8, HOT, [0, 0, 0.1], [0.16, 0.16, 1.05], [0, 0, 0]),
    ring(0.32, 0.04, PALE, [0, 0, -0.2], [0, 0, 0]),
  ]);

/** A Y'm-bhi's throw (Phase 15a): a chipped piece of dressed paving, flat, a corner broken off it and grit falling. */
export const paving = (): THREE.BufferGeometry =>
  solid([
    slab(1.2, 0.32, 0.95, BODY, [0, 0, 0], [0.08, 0.3, 0.05]),
    rock(0.34, DARK, [0.5, 0.12, -0.35], [1, 0.7, 1], 37),
    rock(0.22, PALE, [-0.45, -0.18, 0.4], [1, 1, 1], 41),
  ]);

/** A night-gaunt's dropped stone (2026-12-21, Phase 16a): a rough grey fieldstone, rounder than paving, lichen on its crown and a chip bright where it broke. */
export const fieldstone = (): THREE.BufferGeometry =>
  solid([
    rock(0.8, BODY, [0, 0, 0], [1, 0.82, 1.05], 53, 0.22),
    rock(0.32, PALE, [0.2, 0.52, 0.15], [1.3, 0.45, 1.1], 59, 0.3),
    rock(0.26, DARK, [-0.5, -0.3, -0.35], [1, 1, 1], 61),
    gem(0.16, HOT, [0.55, -0.1, 0.45], [1, 0.7, 1]),
  ]);

/** A stone of the circles the gugs once reared (2026-12-21, Phase 16b; the throw invented, fitting): tall and rough, its crown broken, an old
 * mark cut in its face, the earth it was torn from on its foot. */
export const menhir = (): THREE.BufferGeometry =>
  solid([
    rock(0.62, BODY, [0, 0, 0], [0.85, 1.75, 0.6], 79, 0.2),
    rock(0.36, BODY, [0.1, 0.72, 0.1], [0.9, 0.8, 0.7], 83),
    slab(0.5, 0.06, 0.06, HOT, [0, 0.15, 0.4], [0, 0, 0.35]),
    rock(0.34, DARK, [0, -1, 0], [1.3, 0.6, 1.1], 89, 0.35),
    ball(0.12, DARK, [0.4, -1.2, 0.2]),
  ]);

/** The rime and nitre off a shantak's wing (2026-12-21, Phase 16b; the throw invented, fitting): a thin flake of crust, needles standing out of it. */
export const nitre = (): THREE.BufferGeometry =>
  solid([
    slab(0.9, 0.12, 1.4, PALE, [0, 0, 0], [0, 0.2, 0.1]),
    gem(0.42, HOT, [0, 0.3, 0.3], [0.28, 1.2, 0.28], [0.3, 0, 0.2]),
    gem(0.36, PALE, [0.32, 0.28, -0.2], [0.28, 1.1, 0.28], [-0.2, 0, -0.4]),
    gem(0.32, BODY, [-0.3, 0.24, -0.38], [0.3, 1.1, 0.3], [-0.4, 0, 0.5]),
    gem(0.34, PALE, [0.1, -0.26, 0.45], [0.28, 1.1, 0.28], [0.5, 0, 0.1]),
    rock(0.22, DARK, [-0.15, -0.1, -0.55], [1.2, 0.6, 1], 97),
  ]);

/** The uncouth flame of an Ib platter (2026-12-21, Phase 16b): a tongue of fire tipped out whole, its heart ahead, its points streaming behind. It is fire
 * through and through (hot, but for a cinder at its tail), wreathed in the book's flames as whatever burns is (render/shotFire.ts). */
export const flame = (): THREE.BufferGeometry =>
  solid([
    ball(0.5, HOT, [0, 0, 0.55], [0.9, 0.9, 1.1], BREATHE),
    ball(0.62, HOT, [0, 0.05, 0.15], [0.95, 0.95, 1.35], BREATHE),
    gem(0.5, HOT, [0.16, 0.22, -0.75], [0.55, 0.55, 1.6], [0.2, 0.1, 0]),
    gem(0.4, HOT, [-0.22, 0.1, -0.6], [0.5, 0.5, 1.7], [0.1, -0.2, 0]),
    gem(0.3, HOT, [0.02, -0.18, -0.95], [0.5, 0.5, 1.5]),
    ball(0.12, DARK, [0.2, 0.4, -1.45]),
  ]);

/** A Flying Polyp's whistling wind-shear (Phase 14b): a spiraling ribbon-vortex of compressed pale mist-slate air and suction rings. */
export const squall = (): THREE.BufferGeometry =>
  solid([
    gem(0.95, HOT, [0, 0, 0.22], [0.58, 0.16, 1.25], [0, 0, 0.35]),
    ring(0.76, 0.09, PALE, [0, 0, 0.18], [0.2, 0, 0.4]),
    ring(0.54, 0.075, BODY, [0, 0, -0.35], [-0.25, 0, 1.1]),
    ring(0.32, 0.06, DARK, [0, 0, -0.85], [0.15, 0, 1.8]),
  ]);

/** A leaf torn from the Necronomicon: curled, ruled with lines of black writing, a sigil burning on it. */
export const page = (): THREE.BufferGeometry => {
  const sheet = new THREE.PlaneGeometry(1.7, 2.1, 4, 4);
  const pos = sheet.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.28 * Math.sin(pos.getX(i) * 2.4) + 0.12 * pos.getY(i) * pos.getY(i));
  return solid([
    part(sheet, PALE, { move: FLAP }),
    ...[0.3, -0.05, -0.4, -0.75].map((y) => slab(1.1, 0.07, 0.03, DARK, [0, y, 0.2 + 0.12 * y * y])),
    ring(0.3, 0.05, HOT, [0, 0.72, 0.17], [0, 0, 0], [1, 1, 1], 10),
  ]);
};

/** Curwen's alembic: a bulb of glowing salts in glass, a neck, a cork. */
export const flask = (): THREE.BufferGeometry =>
  solid([
    ball(0.68, HOT, [0, -0.3, 0]),
    ring(0.7, 0.07, BODY, [0, -0.3, 0], [Math.PI / 2, 0, 0]),
    ring(0.5, 0.1, PALE, [0, 0.38, 0], [Math.PI / 2, 0, 0]),
    rod(0.2, 0.2, 0.7, PALE, [0, 0.85, 0], [Math.PI / 2, 0, 0]),
    rod(0.26, 0.23, 0.28, DARK, [0, 1.3, 0], [Math.PI / 2, 0, 0]),
  ]);

/** Charles le Sorcier's "phial of colourless liquid" (2026-12-04, The Alchemist): a slender glass tube, round at the foot, the liquid
 * standing in its lower half, a lip and a stopper at its mouth. Nothing on it the tale does not give. */
export const phial = (): THREE.BufferGeometry =>
  solid([
    ball(0.25, BODY, [0, 0, -0.8]),
    rod(0.25, 0.25, 0.8, BODY, [0, 0, -0.4], [0, 0, 0], 0, 8),
    rod(0.24, 0.2, 0.62, PALE, [0, 0, 0.31], [0, 0, 0], 0, 8),
    ring(0.2, 0.05, PALE, [0, 0, 0.63]),
    rod(0.13, 0.16, 0.3, DARK, [0, 0, 0.8]),
  ]);

/** Orne's urn: banded, two handles, a lid, and the glow of what it holds showing in its cracks. */
export const urn = (): THREE.BufferGeometry => {
  const profile = [[0.001, -0.95], [0.45, -0.95], [0.7, -0.6], [0.82, 0], [0.7, 0.5], [0.4, 0.75], [0.38, 1.0], [0.5, 1.05], [0.001, 1.05]].map(([x, y]) => new THREE.Vector2(x, y));
  return solid([
    part(new THREE.LatheGeometry(profile, 8), BODY),
    ring(0.82, 0.06, DARK, [0, 0, 0], [Math.PI / 2, 0, 0]),
    ...[-1, 1].map((s) => ring(0.28, 0.07, PALE, [s * 0.88, 0.3, 0])),
    slab(0.06, 0.55, 0.05, HOT, [0.12, 0.05, 0.8], [0, 0, 0.3]),
    slab(0.06, 0.4, 0.05, HOT, [-0.2, 0.1, 0.74], [0, 0, -0.5]),
  ]);
};

/** Orne's salts (2026-12-07: his fan re-staged, "the Saltes"): a loose handful of grey grains strung out along its flight, each burning. */
export const salts = (): THREE.BufferGeometry =>
  solid(
    [
      [0, 0, 0.9], [0.3, 0.2, 0.5], [-0.35, 0.1, 0.4], [0.1, -0.3, 0.2], [-0.15, 0.35, 0], [0.35, -0.1, -0.2], [-0.3, -0.25, -0.3],
      [0.15, 0.3, -0.5], [-0.1, 0, -0.75], [0.25, -0.2, -1], [-0.2, 0.15, -1.2],
    ].map(([x, y, z], i) => gem(0.26 - i * 0.012, i % 3 ? PALE : HOT, [x, y, z], [1, 1, 1], [i, i * 0.7, 0])),
  );

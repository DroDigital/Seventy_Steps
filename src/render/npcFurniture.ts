/** Furniture set into the original NPC idle poses, in the figure's own frame. */
import * as THREE from 'three';
import type { ActKind } from '../data/npcActs';
import { bevel } from './bodyKit';
import { box } from './meshKit';
import { BASE, scaleRgb as shade } from './palette';
import { brass, disc, hide, hoop, ink, iron, join, maroon, paper, spun, strand, stud, volume, walnut } from './propCraft';

export function readerChair(simple: boolean): THREE.BufferGeometry {
  if (simple) {
    const pieces = [
      box(0.505, 0.09, 0.48, 0, 0.42, -0.08, hide),
      box(0.422, 0.45, 0.055, 0, 0.726, -0.29, maroon),
      box(0.48, 0.08, 0.063, 0, 0.94, -0.29, walnut),
    ];
    for (const sign of [-1, 1])
      pieces.push(
        box(0.052, 0.95, 0.05, 0.208 * sign, 0.475, -0.29, walnut),
        box(0.048, 0.64, 0.046, 0.213 * sign, 0.32, 0.115, walnut),
        box(0.068, 0.045, 0.41, 0.226 * sign, 0.64, -0.075, walnut),
      );
    return join(pieces);
  }
  const g = [
    bevel(0.515, 0.067, 0.5, 0, 0.395, -0.08, walnut, 0.011),
    bevel(0.466, 0.095, 0.46, 0, 0.454, -0.077, hide, 0.031),
    bevel(0.442, 0.419, 0.068, 0, 0.722, -0.292, maroon, 0.029),
    bevel(0.488, 0.078, 0.073, 0, 0.943, -0.294, walnut, 0.018),
    box(0.383, 0.008, 0.004, 0, 0.944, -0.256, brass),
  ];
  const leg = spun(
    [
      [0, 0],
      [0.025, 0],
      [0.035, 0.021],
      [0.031, 0.057],
      [0.02, 0.067],
      [0.023, 0.22],
      [0.036, 0.27],
      [0.027, 0.294],
      [0.034, 0.39],
      [0, 0.39],
    ],
    walnut,
    6,
  );
  for (const s of [-1, 1]) {
    for (const z of [-0.283, 0.122]) g.push(leg.clone().translate(s * 0.2, 0, z), disc(0.033, 0.014, brass, 6).translate(s * 0.2, 0.041, z));
    g.push(
      bevel(0.054, 0.53, 0.06, s * 0.213, 0.684, -0.295, walnut, 0.008),
      stud(0.036, hide, s * 0.213, 0.996, -0.295),
      bevel(0.068, 0.045, 0.399, s * 0.245, 0.636, -0.111, walnut, 0.011),
      bevel(0.057, 0.025, 0.253, s * 0.245, 0.667, -0.123, maroon, 0.009),
      disc(0.023, 0.2, walnut, 6).translate(s * 0.245, 0.525, 0.047),
      disc(0.028, 0.014, brass, 6).translate(s * 0.245, 0.585, 0.047),
    );
  }
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 3; j++) g.push(stud(0.008, shade(brass, 0.82), 0.076 * (i - 2), 0.602 + 0.1 * j + 0.034 * (i % 2), -0.257));
    g.push(stud(0.006, brass, 0.086 * (i - 2), 0.395, 0.171));
  }
  return join(g);
}

export function teaTable(simple: boolean): THREE.BufferGeometry {
  if (simple)
    return join([
      disc(0.27, 0.055, hide, 12).translate(0, 0.565, 0),
      spun(
        [
          [0, 0],
          [0.213, 0],
          [0.194, 0.047],
          [0.045, 0.097],
          [0.037, 0.475],
          [0.105, 0.54],
          [0, 0.54],
        ],
        walnut,
        8,
      ),
      box(0.2, 0.041, 0.15, -0.074, 0.613, 0, maroon),
      box(0.19, 0.035, 0.13, -0.071, 0.651, 0, paper),
      box(0.168, 0.04, 0.12, -0.08, 0.689, 0, hide),
      disc(0.042, 0.068, paper, 8).translate(0.12, 0.628, 0.073),
      hoop(0.018, 0.004, paper, 6).translate(0.16, 0.643, 0.073),
    ]);
  const g = [
    spun(
      [
        [0, 0.032],
        [0.074, 0.032],
        [0.082, 0.071],
        [0.045, 0.102],
        [0.038, 0.174],
        [0.06, 0.213],
        [0.048, 0.242],
        [0.028, 0.286],
        [0.038, 0.422],
        [0.067, 0.48],
        [0.108, 0.515],
        [0.108, 0.54],
        [0, 0.54],
      ],
      walnut,
      9,
    ),
    spun(
      [
        [0, 0.53],
        [0.232, 0.53],
        [0.236, 0.551],
        [0.266, 0.563],
        [0.273, 0.578],
        [0.264, 0.593],
        [0, 0.593],
      ],
      hide,
      16,
    ),
    disc(0.27, 0.005, brass, 16).translate(0, 0.578, 0),
    hoop(0.224, 0.003, brass, 10)
      .rotateX(Math.PI / 2)
      .translate(0, 0.593, 0),
  ];
  for (const y of [0.117, 0.258, 0.437]) g.push(disc(0.044, 0.014, brass, 8).translate(0, y, 0));
  for (let i = 0; i < 3; i++) {
    const foot = join([
      strand(
        [
          [0, 0.071, 0],
          [0, 0.064, 0.13],
          [0, 0.03, 0.175],
          [0, 0.02, 0.205],
        ],
        0.019,
        walnut,
        4,
      ),
      stud(0.022, brass, 0, 0.022, 0.202),
    ]);
    g.push(foot.rotateY((i * 2 * Math.PI) / 3));
  }
  g.push(
    volume(0.2, 0.046, 0.15, maroon).rotateY(-0.1).translate(-0.073, 0.617, -0.018),
    volume(0.174, 0.041, 0.134, BASE.seaGrey).rotateY(0.12).translate(-0.07, 0.662, -0.02),
    volume(0.153, 0.033, 0.116, hide).rotateY(-0.15).translate(-0.073, 0.701, -0.02),
    box(0.013, 0.003, 0.095, -0.08, 0.684, 0.07, maroon),
  );
  const tea = join([
    spun(
      [
        [0, 0],
        [0.052, 0],
        [0.074, 0.009],
        [0.074, 0.014],
        [0.048, 0.008],
        [0, 0.008],
      ],
      paper,
      10,
    ),
    spun(
      [
        [0, 0.008],
        [0.024, 0.008],
        [0.027, 0.014],
        [0.033, 0.022],
        [0.041, 0.061],
        [0.039, 0.07],
        [0.035, 0.07],
        [0.034, 0.05],
        [0, 0.05],
      ],
      paper,
      10,
    ),
    disc(0.034, 0.003, walnut, 10).translate(0, 0.058, 0),
    hoop(0.039, 0.002, brass, 10)
      .rotateX(Math.PI / 2)
      .translate(0, 0.069, 0),
    hoop(0.018, 0.004, paper).scale(0.9, 1, 1).translate(0.046, 0.044, 0),
  ]);
  g.push(tea.translate(0.119, 0.593, 0.073));
  return join(g);
}

// Travel of the hips behind the supporting boot on a crate or stump.
export const SEAT_SETBACK = 0.374;

export function seatOf(kind: ActKind): THREE.BufferGeometry {
  if (kind === 'brood' || kind === 'whittle') {
    const g = [
      spun(
        [
          [0, 0],
          [0.264, 0],
          [0.236, 0.11],
          [0.219, 0.31],
          [0.235, 0.41],
          [0, 0.41],
        ],
        walnut,
        11,
      ),
      disc(0.207, 0.012, shade(hide, 1.44), 11).translate(0, 0.414, 0),
    ];
    for (let i = 0; i < 11; i++) g.push(bevel(0.029, 0.398, 0.024, 0, 0.21, 0.23, i % 2 ? hide : shade(walnut, 0.77), 0.006).rotateY(i * 0.571));
    for (const r of [0.068, 0.142, 0.183])
      g.push(
        hoop(r, 0.003, hide)
          .rotateX(Math.PI / 2)
          .translate(0, 0.42, 0),
      );
    return join(g);
  }
  const g = [box(0.44, 0.404, 0.37, 0, 0.205, 0, ink)];
  for (let i = 0; i < 5; i++)
    g.push(
      box(0.089, 0.412, 0.397, (i - 2) * 0.092, 0.206, 0, shade(walnut, 1 + 0.11 * (i % 3))),
      box(0.091, 0.018, 0.42, (i - 2) * 0.094, 0.42, 0, shade(hide, 0.93 + 0.1 * (i % 2))),
    );
  for (const sign of [-1, 1]) {
    for (const y of [0.051, 0.364]) g.push(box(0.464, 0.052, 0.016, 0, y, 0.201 * sign, hide));
    for (const x of [-0.201, 0.201]) {
      g.push(box(0.035, 0.417, 0.016, x, 0.21, 0.21 * sign, iron));
      for (const y of [0.05, 0.36]) g.push(stud(0.007, brass, x, y, 0.219 * sign));
    }
    g.push(box(0.48, 0.018, 0.044, 0, 0.428, sign * 0.172, iron));
  }
  return join(g);
}

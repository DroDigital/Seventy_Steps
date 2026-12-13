/** Travelling gear fitted over the Studio coats. In the torso's frame except the cane and pipe. */
import * as THREE from 'three';
import { bevel } from './bodyKit';
import { box } from './meshKit';
import { BASE, scaleRgb as shade } from './palette';
import { brass, briar, disc, hide, hoop, ink, iron, join, paper, silver, spun, strand, stud, walnut } from './propCraft';

export function bag(doctor: boolean): THREE.BufferGeometry {
  const w = doctor ? 0.25 : 0.185;
  const h = doctor ? 0.17 : 0.155;
  const d = doctor ? 0.106 : 0.083;
  const leather = doctor ? iron : hide;
  const g = [
    bevel(w, h, d, 0, 0, 0, leather, 0.016),
    bevel(w + 0.005, 0.068, d + 0.012, 0, h * 0.32, 0, shade(leather, 1.22), 0.009),
    box(w - 0.012, 0.009, d + 0.004, 0, -h * 0.43, 0, ink),
    bevel(0.038, 0.031, 0.011, 0, 0.014, d / 2 + 0.011, brass, 0.004),
    box(0.019, 0.011, 0.004, 0, 0.014, d / 2 + 0.018, walnut),
  ];
  for (const sign of [-1, 1]) {
    const x = w * 0.32 * sign;
    g.push(box(0.016, h * 0.96, d + 0.014, x, 0, 0, walnut), stud(0.005, brass, x, -0.036, d / 2 + 0.008));
    if (doctor) g.push(disc(0.012, 0.017, brass).translate(sign * 0.047, 0.09, 0));
  }
  if (doctor) {
    g.push(
      strand(
        [
          [-0.046, 0.096, 0],
          [-0.038, 0.135, 0],
          [0.038, 0.135, 0],
          [0.046, 0.096, 0],
        ],
        0.01,
        walnut,
      ),
      strand(
        [
          [-0.117, 0.06, 0],
          [-0.08, 0.295, 0.018],
          [-0.115, 0.468, 0.096],
        ],
        0.012,
        walnut,
      ),
    );
    return join(g).translate(0.27, -0.28, 0);
  }
  g.push(
    strand(
      [
        [-0.071, 0.066, 0],
        [-0.028, 0.187, 0.052],
        [0.151, 0.41, 0.109],
        [0.392, 0.661, 0.037],
        [0.402, 0.69, -0.051],
        [0.213, 0.442, -0.164],
        [0.034, 0.23, -0.145],
        [0.07, 0.062, -0.018],
      ],
      0.016,
      walnut,
      16,
    ),
  );
  return join(g).translate(-0.204, -0.071, 0.043);
}

export function beltFlask(): THREE.BufferGeometry {
  return join([
    bevel(0.064, 0.12, 0.038, 0, 0, 0, silver, 0.009),
    bevel(0.067, 0.07, 0.041, 0, -0.006, 0, hide, 0.008),
    disc(0.014, 0.019, iron).translate(0, 0.067, 0),
    disc(0.016, 0.01, brass).translate(0, 0.079, 0),
    stud(0.008, brass, 0, 0.008, 0.021),
  ]).translate(-0.2, -0.048, 0.1);
}

export function walkingStick(): THREE.BufferGeometry {
  return join([
    spun(
      [
        [0, -0.825],
        [0.013, -0.825],
        [0.016, -0.773],
        [0.011, -0.76],
        [0.016, -0.094],
        [0.019, -0.063],
        [0.017, -0.015],
        [0, -0.015],
      ],
      walnut,
      9,
    ),
    strand(
      [
        [-0.051, -0.015, 0],
        [-0.033, 0.001, 0],
        [0.031, 0, 0],
        [0.056, -0.009, 0],
        [0.063, -0.034, 0],
      ],
      0.016,
      brass,
    ),
    disc(0.019, 0.017, silver).translate(0, -0.044, 0),
    disc(0.016, 0.032, iron).translate(0, -0.806, 0),
    disc(0.015, 0.006, brass).translate(0, -0.782, 0),
  ]).translate(0, -0.062, 0);
}

export function staff(): THREE.BufferGeometry {
  return (
    join([
      spun(
        [
          [0, -0.95],
          [0.022, -0.95],
          [0.014, -0.74],
          [0.019, 0.31],
          [0.024, 0.46],
          [0.018, 0.514],
          [0, 0.514],
        ],
        paper,
      ),
      disc(0.022, 0.065, brass).translate(0, -0.915, 0),
      disc(0.027, 0.019, brass).translate(0, 0.46, 0),
      hoop(0.057, 0.009, brass).translate(0, 0.567, 0),
      hoop(0.04, 0.004, BASE.seaGrey).translate(0, 0.567, 0),
      stud(0.019, silver, 0, 0.567, 0),
      disc(0.005, 0.11, brass).translate(0, 0.567, 0),
    ])
      // Kuranes clasps his hands behind his coat. Lay the staff through the left palm.
      .scale(1, 0.985, 1)
      .rotateZ(-0.29)
      .rotateX(0.038)
      .translate(0.109, 0.003, -0.226)
  );
}

export const mouthPipe = (height: number, depth: number) =>
  briar()
    .scale(0.84, 0.84, 0.84)
    .rotateY(0.6)
    .rotateX(0.3)
    .translate(0.023, height, depth);

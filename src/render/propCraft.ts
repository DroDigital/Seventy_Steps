/** Small turned, bound and cast objects for the people. One merged mesh per moving part. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lathe } from './furnitureKit';
import { box, tint } from './meshKit';
import { BASE, mixRgb, scaleRgb as shade, type Rgb } from './palette';

export const ink = BASE.charcoal;
export const iron = mixRgb(ink, BASE.seaGrey, 0.4);
export const silver = mixRgb(BASE.seaGrey, BASE.bone, 0.68);
export const paper = BASE.bone;
export const brass = mixRgb(BASE.bone, BASE.rust, 0.46);
export const walnut = mixRgb(BASE.rust, ink, 0.42);
export const hide = mixRgb(BASE.rust, ink, 0.22);
export const maroon: Rgb = [0.35, 0.105, 0.088];

type Point = [number, number, number];
export const join = (pieces: THREE.BufferGeometry[]) => mergeGeometries(pieces);
export const hoop = (r: number, tube: number, c: Rgb, n = 12) => tint(new THREE.TorusGeometry(r, tube, 4, n), c);
export const stud = (r: number, c: Rgb, x = 0, y = 0, z = 0) => tint(new THREE.SphereGeometry(r, 5, 2), c).translate(x, y, z);
export const disc = (r: number, h: number, c: Rgb, n = 10) => tint(new THREE.CylinderGeometry(r, r, h, n), c);
export const spun = (profile: readonly (readonly [number, number])[], c: Rgb, n = 10) => lathe(profile, n, c);

/** A bent span, such as a pipe stem or the slack end of the sailor's line. */
export function strand(points: Point[], r: number, c: Rgb, steps = 8): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return tint(new THREE.TubeGeometry(curve, steps, r, 5), c);
}

/** Raised boards, recessed pages, the ribs of the spine and a gilt cartouche. +Y is the top cover. */
export function volume(w: number, h: number, d: number, leather: Rgb): THREE.BufferGeometry {
  const g = [box(w - 0.012, h - 0.009, d - 0.012, 0, 0, 0, paper), box(0.016, h, d, -w / 2 + 0.006, 0, 0, shade(leather, 0.78))];
  for (const sign of [-1, 1]) {
    g.push(box(w, 0.005, d, 0, sign * (h / 2 - 0.0025), 0, leather));
    for (const band of [0.21, 0.38]) g.push(box(0.018, h + 0.002, 0.005, -w / 2 + 0.006, 0, d * sign * band, brass));
    g.push(
      box(0.002, 0.001, d * 0.78, sign * w * 0.39, h * 0.5 + 0.0004, 0, brass),
      box(w * 0.78, 0.001, 0.002, 0, h * 0.5 + 0.0004, sign * d * 0.39, brass),
    );
  }
  g.push(
    box(w * 0.28, 0.001, d * 0.25, 0, h * 0.5 + 0.0006, 0, brass).rotateY(0.6),
    box(w * 0.23, 0.001, d * 0.2, 0, h * 0.5 + 0.0012, 0, leather).rotateY(0.6),
  );
  return join(g);
}

/** A fanned spread in a reader's palm. */
export function ledger(): THREE.BufferGeometry {
  const all = [disc(0.013, 0.18, hide).translate(0.1, -0.06, 0.058)];
  for (const side of [-1, 1]) {
    const leaf = [
      box(0.122, 0.18, 0.009, side * 0.061, 0, 0, maroon),
      box(0.114, 0.166, 0.017, side * 0.057, 0, 0.012, paper),
      box(0.11, 0.002, 0.001, side * 0.056, 0.064, 0.021, hide),
      box(0.09, 0.002, 0.001, side * 0.058, -0.064, 0.021, hide),
      box(0.085, 0.003, 0.001, side * 0.061, 0.065, -0.005, brass),
      box(0.085, 0.003, 0.001, side * 0.061, -0.065, -0.005, brass),
    ];
    for (let k = 0; k < 10; k++) {
      const w = k === 4 || k === 9 ? 0.047 : 0.079 + 0.009 * Math.sin(k * 2);
      leaf.push(box(w, 0.003, 0.001, side * (0.015 + w / 2), 0.052 - k * 0.011, 0.021, shade(hide, 1.3)));
    }
    all.push(
      join(leaf)
        .rotateY(-side * 0.28)
        .translate(0.1, -0.06, 0.064),
    );
  }
  all.push(box(0.009, 0.108, 0.003, 0.104, -0.116, 0.088, maroon));
  return join(all);
}

/** The upper rim sits just below the smoke marker in npcProps.ts. +Z runs along the stem. */
export function briar(): THREE.BufferGeometry {
  const bowl = spun(
    [
      [0, 0.111],
      [0.014, 0.113],
      [0.025, 0.125],
      [0.029, 0.146],
      [0.028, 0.168],
      [0.033, 0.18],
      [0.031, 0.186],
      [0.021, 0.186],
      [0.018, 0.163],
      [0, 0.163],
    ],
    hide,
    12,
  ).translate(0, -0.133, 0.148);
  return join([
    bowl,
    hoop(0.026, 0.004, iron)
      .rotateX(Math.PI / 2)
      .translate(0, 0.051, 0.148),
    hoop(0.028, 0.002, brass)
      .rotateX(Math.PI / 2)
      .translate(0, 0.037, 0.148),
    disc(0.021, 0.004, ink).translate(0, 0.047, 0.148),
    strand(
      [
        [0, 0, 0.006],
        [0.003, 0.009, 0.05],
        [0, -0.009, 0.095],
        [0, -0.007, 0.128],
      ],
      0.008,
      ink,
    ),
    disc(0.011, 0.013, brass)
      .rotateX(Math.PI / 2)
      .translate(0, -0.009, 0.103),
    disc(0.013, 0.025, walnut)
      .rotateX(Math.PI / 2)
      .translate(0, -0.009, 0.12),
  ]);
}

export function pocketWatch(): THREE.BufferGeometry {
  const face = [
    disc(0.038, 0.013, brass, 16),
    disc(0.032, 0.015, paper, 16),
    hoop(0.034, 0.003, brass, 16)
      .rotateX(Math.PI / 2)
      .translate(0, 0.007, 0),
  ];
  for (let i = 0; i < 12; i++) face.push(box(0.002, 0.001, i % 3 ? 0.004 : 0.008, 0, 0.008, 0.026, ink).rotateY((i * Math.PI) / 6));
  face.push(
    box(0.003, 0.001, 0.024, 0, 0.009, 0.01, ink).rotateY(2.18),
    box(0.003, 0.001, 0.019, 0, 0.01, 0.008, ink).rotateY(-1.06),
    stud(0.003, brass, 0, 0.01, 0),
  );
  return join([
    join(face)
      .rotateX(Math.PI / 2)
      .translate(0, -0.04, 0.04),
    disc(0.006, 0.009, brass).translate(0, 0.002, 0.04),
    hoop(0.009, 0.002, brass).translate(0, 0.012, 0.04),
    strand(
      [
        [0, 0.014, 0.04],
        [0.035, -0.005, 0.064],
        [0.045, -0.06, 0.045],
        [0.02, -0.06, -0.018],
        [0, 0, -0.052],
      ],
      0.002,
      brass,
      12,
    ),
  ]);
}

export function silverKey(): THREE.BufferGeometry {
  const g = [
    disc(0.006, 0.092, silver).translate(0, -0.057, 0.03),
    hoop(0.022, 0.005, silver).translate(0, -0.12, 0.03),
    box(0.022, 0.025, 0.009, 0.011, -0.025, 0.03, silver),
    box(0.008, 0.006, 0.01, 0.025, -0.016, 0.03, brass),
    box(0.008, 0.008, 0.01, 0.025, -0.034, 0.03, silver),
  ];
  for (const y of [-0.092, -0.084, -0.044]) g.push(disc(0.009, 0.004, brass).translate(0, y, 0.03));
  for (const x of [-0.012, 0.012]) g.push(hoop(0.011, 0.003, silver, 8).translate(x, -0.133, 0.03));
  return join(g);
}

export function bottle(color: Rgb, open = false): THREE.BufferGeometry {
  const g = [
    spun(
      [
        [0, 0.022],
        [0.032, 0.022],
        [0.039, 0.03],
        [0.038, 0.164],
        [0.034, 0.184],
        [0.016, 0.204],
        [0.014, 0.259],
        [0.019, 0.264],
        [0.019, 0.276],
        [0.012, 0.278],
        [0.012, 0.262],
        [0, 0.261],
      ],
      color,
      12,
    ),
    ...(open ? [] : [disc(0.013, 0.02, walnut).translate(0, 0.28, 0)]),
    disc(0.017, 0.014, maroon).translate(0, 0.246, 0),
    disc(0.039, 0.075, shade(paper, 0.78), 12).translate(0, 0.102, 0),
  ];
  for (const y of [0.071, 0.132]) g.push(disc(0.0396, 0.004, maroon, 12).translate(0, y, 0));
  for (const a of [0, Math.PI]) g.push(box(0.02, 0.02, 0.002, 0, 0, 0.039, maroon).rotateZ(0.78).translate(0, 0.108, 0).rotateY(a));
  return join(g).rotateX(Math.PI / 2);
}

export function chart(): THREE.BufferGeometry {
  const g = [box(0.42, 0.006, 0.3, 0, 0, 0, paper)];
  for (const side of [-1, 1]) {
    g.push(
      disc(0.012, 0.305, shade(paper, 0.85))
        .rotateX(Math.PI / 2)
        .translate(side * 0.205, 0.004, 0),
    );
    const top = side * 0.004;
    for (const x of [-0.18, 0.18]) g.push(box(0.003, 0.001, 0.26, x, top, 0, hide));
    for (const z of [-0.13, 0.13]) g.push(box(0.36, 0.001, 0.003, 0, top, z, hide));
    // Two ridgelines, a steep approach marked in red and a small survey legend.
    for (const [i, ridge] of [
      [0, -3, -1, -6, -2, -4, 1, -1, 3, 0, 3, 1, -1],
      [4, 2, 4, 1, 3, 1, 4, 3, 6, 3, 6, 4, 2],
    ].entries()) {
      g.push(
        strand(
          ridge.map((z, j) => [-0.161 + 0.027 * j, top, z * 0.014]),
          0.0024,
          i ? BASE.seaGrey : iron,
          24,
        ),
      );
    }
    const route = [
      [0.125, 0.103],
      [0.065, 0.063],
      [0.089, 0.028],
      [0.024, 0.008],
      [-0.045, 0.019],
      [-0.069, -0.035],
    ];
    for (let i = 1; i < route.length; i++) {
      const [x, z] = route[i - 1],
        [xx, zz] = route[i];
      for (const t of [0.18, 0.68])
        g.push(
          box(0.32 * Math.hypot(xx - x, zz - z), 0.002, 0.005, 0, 0, 0, maroon)
            .rotateY(Math.atan2(z - zz, xx - x))
            .translate(x + t * (xx - x), top * 1.52, z + t * (zz - z)),
        );
    }
    for (const [x, z] of [route[0], route[5]]) g.push(stud(0.008, maroon, x, top, z));
    for (let j = 0; j < 3; j++) g.push(box(0.105 - 0.022 * j, 0.001, 0.005, 0.111 - 0.011 * j, top, -0.106 + 0.014 * j, hide));
    g.push(
      hoop(0.024, 0.002, hide)
        .rotateX(Math.PI / 2)
        .translate(-0.14, top, 0.089),
    );
    for (const a of [0, Math.PI / 2]) g.push(box(0.003, 0.001, 0.059, 0, 0, 0, ink).rotateY(a).translate(-0.14, top, 0.089));
  }
  return join(g).translate(-0.17, -0.05, 0.15);
}

/**
 * The form of one of the throng (2027-01-01; shaders/throng.ts moves it): a heavy cloak that hangs in folds to the ground, its two edges lapped before, a cowl with a cape to it and nothing in
 * it but dark, a wide sleeve, and a lantern of iron and horn hung by a ring. For one a metre tall, its front toward +z. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { skin } from '../growths';
import { THRONG_PART as P } from '../shaders/throng';

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Its rings from the hem up: how high, half as wide, half as deep, how far before its middle, how deep its folds are. */
const RINGS = [
  [0, 0.225, 0.25, -0.03, 0.17], [0.05, 0.212, 0.235, -0.026, 0.17], [0.13, 0.195, 0.212, -0.02, 0.16], [0.24, 0.178, 0.188, -0.012, 0.145], [0.36, 0.163, 0.168, -0.004, 0.125], [0.47, 0.152, 0.152, 0.002, 0.1],
  [0.55, 0.145, 0.138, 0.007, 0.08], [0.62, 0.138, 0.122, 0.01, 0.05], // (up under the cape of its cowl, and out to that one's edge)
  [0.574, 0.176, 0.158, 0.006, 0.07], [0.6, 0.174, 0.153, 0.008, 0.06], [0.655, 0.161, 0.138, 0.01, 0.045], [0.705, 0.137, 0.118, 0.012, 0.03], [0.745, 0.11, 0.102, 0.013, 0.015], [0.775, 0.094, 0.096, 0.015, 0], [0.795, 0.089, 0.1, 0.019, 0],
  [0.82, 0.09, 0.108, 0.024, 0], [0.85, 0.09, 0.113, 0.028, 0], [0.88, 0.086, 0.112, 0.027, 0], [0.91, 0.078, 0.104, 0.02, 0], [0.94, 0.064, 0.088, 0.006, 0], [0.965, 0.046, 0.064, -0.016, 0],
  [0.983, 0.026, 0.038, -0.042, 0], [0.99, 0, 0, -0.064, 0],
] as const;
const UNDER = 6; // which of them goes in under the cape; the cape's edge is the next but one
const SIDES = 30;

/** The folds of it at `a` round from its front: a few deep ones, no two alike, and the edges of it lapped one over the other before. */
const folds = (a: number): number => 0.5 * Math.cos(a * 7 + 0.8 * Math.sin(a * 2 + 0.5)) + 0.32 * Math.cos(a * 11 + 1.9) + 0.18 * Math.cos(a * 5 - 0.7);
const lap = (a: number): number => smooth(-0.1, 0.02, a) * (1 - smooth(0.02, 0.5, a));
/** How much of the cowl's opening is there. */
const mouth = (a: number, y: number): number => (1 - smooth(0.5, 0.82, Math.abs(a))) * smooth(0.787, 0.806, y) * (1 - smooth(0.905, 0.94, y));

const around = (a: number): number => (a > Math.PI ? a - Math.PI * 2 : a);

function cloak(): THREE.BufferGeometry {
  const at = (j: number, turn: number): readonly [number, number, number] => {
    const [y, wide, deep, on, fold] = RINGS[j]!;
    const a = around(turn);
    const r = 1 + fold * folds(a) + 0.09 * lap(a) * smooth(0.75, 0.1, y);
    const hollow = mouth(a, y);
    const z = Math.cos(a) * deep * r + on - hollow * (0.115 + 0.02 * Math.cos(a));
    const hem = j === UNDER + 2 ? 1 : j === UNDER + 3 ? 0.9 : j === UNDER + 4 ? 0.4 : 0; // (the cape hangs lower behind, and no two folds of it as low)
    return [Math.sin(a) * wide * r * (1 - 0.14 * hollow), y - hem * (0.03 * (0.5 - 0.5 * Math.cos(a)) + 0.02 * folds(a + 0.4) + 0.006), z];
  };
  return skin(RINGS.length, SIDES, at, (j, turn) => {
    const [y, , , , fold] = RINGS[j]!;
    const a = around(turn);
    const deep = 1 - 0.5 * smooth(0.3, -0.8, folds(a)) * Math.min(1, fold * 8);
    const shaded = j === UNDER ? 0.3 : j === UNDER - 1 ? 0.72 : 1 - 0.2 * smooth(0.8, 0.775, y) * smooth(0.72, 0.76, y);
    const open = Math.max(0, deep * (1 - 1.05 * mouth(a, y)) * shaded);
    return [open, 0, 0];
  });
}

/** A wide sleeve: how far along it a ring is, and the ring about that. */
function sleeve(): THREE.BufferGeometry {
  const rings = [[0, 0.046, 0], [0.3, 0.046, 0.008], [0.6, 0.05, 0.018], [0.85, 0.052, 0.035], [1, 0.05, 0.05], [1.0, 0.03, 0.03], [0.9, 0, 0.01]] as const;
  const geo = skin(rings.length, 10, (j, a) => {
    const [, r, hangs] = rings[j]!;
    return [Math.cos(a) * r, Math.sin(a) * r * 0.9 - (Math.sin(a) < 0 ? hangs : 0), 0];
  }, (j) => [j > 4 ? 0.1 : 0.9, rings[j]![0], 0]);
  // (its rings stand one in another, for the shader lays them along the arm: so its sides' way out is told it)
  const n = geo.getAttribute('normal');
  for (let i = 0; i < n.count; i++) {
    const a = ((i % 11) / 10) * Math.PI * 2;
    n.setXYZ(i, Math.cos(a) * 0.9, Math.sin(a), 0.25);
  }
  return geo;
}

/** The lantern, hung from nought: a ring, a peaked cap, six panes of horn between iron, a foot. */
function lantern(): { iron: THREE.BufferGeometry[]; pane: THREE.BufferGeometry } {
  const iron = [
    new THREE.TorusGeometry(0.018, 0.0045, 4, 8).translate(0, -0.016, 0),
    new THREE.ConeGeometry(0.05, 0.036, 6).translate(0, -0.052, 0),
    new THREE.CylinderGeometry(0.046, 0.05, 0.016, 6).translate(0, -0.198, 0),
    ...[0, 1, 2].map((k) => new THREE.BoxGeometry(0.009, 0.125, 0.009).translate(Math.sin((k * 2 * Math.PI) / 3 + 0.5) * 0.041, -0.13, Math.cos((k * 2 * Math.PI) / 3 + 0.5) * 0.041)),
  ];
  return { iron, pane: new THREE.CylinderGeometry(0.036, 0.04, 0.122, 6, 3, true).translate(0, -0.13, 0) };
}

/** One of them, a metre tall: `aPart` as shaders/throng.ts has it. */
export function throngForm(): THREE.BufferGeometry {
  const dressed = (geo: THREE.BufferGeometry, kind: number, of: (i: number) => readonly [number, number]): THREE.BufferGeometry => {
    const n = geo.getAttribute('position').count;
    const part = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) part.set([kind, ...of(i), 0], i * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', geo.getAttribute('position'));
    g.setAttribute('normal', geo.getAttribute('normal'));
    g.setAttribute('aPart', new THREE.BufferAttribute(part, 4));
    g.setIndex(geo.index);
    return g;
  };
  const [body, arm, { iron, pane }] = [cloak(), sleeve(), lantern()];
  const [bodyShade, armShade, paneAt] = [body.getAttribute('color'), arm.getAttribute('color'), pane.getAttribute('position')];
  return mergeGeometries([
    dressed(body, P.cloak, (i) => [0, bodyShade.getX(i)]),
    dressed(arm, P.sleeve, (i) => [armShade.getY(i), armShade.getX(i)]),
    ...iron.map((geo) => dressed(geo, P.iron, () => [0, 1])),
    dressed(pane, P.pane, (i) => [1 - Math.min(1, Math.abs(paneAt.getY(i) + 0.145) / 0.075), 1]), // (brightest at the flame's own height)
  ])!;
}

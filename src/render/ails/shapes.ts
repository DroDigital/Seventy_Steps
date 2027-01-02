/** The shapes of what grows on a body (render/ails/growths.ts): small, and each drawn some hundreds of times. `aShape` holds their corners. Render only. */

import * as THREE from 'three';
import { dice } from './growths';

function shapeOf(at: readonly number[], faces: readonly number[]): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('aShape', new THREE.BufferAttribute(new Float32Array(at), 3));
  geo.setIndex([...faces]);
  return geo;
}

/** So many crystals from one root, the first the longest and the others leaning off it: four sides each, widest a third of the way up, cut to a point. */
export function clusterShape(many: number): THREE.BufferGeometry {
  const roll = dice(41);
  const [at, faces]: [number[], number[]] = [[], []];
  for (let i = 0; i < many; i++) {
    const turn = (i * 2.4) % (Math.PI * 2);
    const lean = i === 0 ? 0.06 : 0.28 + 0.5 * roll();
    const long = i === 0 ? 1 : 0.35 + 0.45 * roll();
    const wide = (i === 0 ? 0.088 : 0.06 + 0.03 * roll()) * (0.7 + 0.3 * long);
    const [ax, az] = [Math.cos(turn) * Math.sin(lean), Math.sin(turn) * Math.sin(lean)];
    const ay = Math.cos(lean);
    const first = at.length / 3;
    for (const [up, k] of [[0, 0.75], [0.36, 1]] as const) {
      for (let s = 0; s < 4; s++) {
        const a = turn + (s + 0.5) * (Math.PI / 2);
        at.push(ax * up * long + Math.cos(a) * wide * k, ay * up * long, az * up * long + Math.sin(a) * wide * k);
      }
    }
    at.push(ax * long, ay * long, az * long);
    for (let s = 0; s < 4; s++) {
      const [a, b] = [first + s, first + ((s + 1) % 4)];
      faces.push(a, b + 4, b, a, a + 4, b + 4, a + 4, first + 8, b + 4);
    }
  }
  return shapeOf(at, faces);
}

/** Half a ball, its top at y 1. */
export function domeShape(round = 8, rings = 4): THREE.BufferGeometry {
  const [at, faces]: [number[], number[]] = [[], []];
  for (let r = 0; r < rings; r++) {
    const a = (r / rings) * (Math.PI / 2);
    for (let s = 0; s < round; s++) at.push(Math.cos(a) * Math.cos((s / round) * Math.PI * 2), Math.sin(a), Math.cos(a) * Math.sin((s / round) * Math.PI * 2));
  }
  at.push(0, 1, 0);
  for (let r = 0; r < rings; r++) for (let s = 0; s < round; s++) {
    const [a, b] = [r * round + s, r * round + ((s + 1) % round)];
    if (r < rings - 1) faces.push(a, a + round, b, b, a + round, b + round);
    else faces.push(a, rings * round, b);
  }
  return shapeOf(at, faces);
}

/** A thread: across in x, along in y, its last fifth the drop that hangs at its end. */
export function threadShape(): THREE.BufferGeometry {
  const [at, faces]: [number[], number[]] = [[], []];
  [0, 0.25, 0.5, 0.79, 0.81, 0.87, 0.95, 1].forEach((y, i) => {
    at.push(-1, y, 0, 1, y, 0);
    if (i > 0) faces.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  return shapeOf(at, faces);
}

/** A lens lying on the skin: x and y across it, z how far it bulges. */
export function lensShape(): THREE.BufferGeometry {
  const [at, faces]: [number[], number[]] = [[], []];
  const n = 5;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [x, y] = [(i / (n - 1)) * 2 - 1, (j / (n - 1)) * 2 - 1];
    at.push(x, y, Math.max(0, 1 - (x * x + y * y) / 2));
    if (i && j) faces.push((j - 1) * n + i - 1, (j - 1) * n + i, j * n + i - 1, j * n + i - 1, (j - 1) * n + i, j * n + i);
  }
  return shapeOf(at, faces);
}

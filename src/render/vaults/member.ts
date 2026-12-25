/** A member of a roof (render/vaults/shape.ts Rib) as a body: a moulded section carried along its line, mitred where the line turns. */

import * as THREE from 'three';
import type { P3, Rib } from './shape';

type V = [number, number, number];
const sub = (a: P3, b: P3): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: P3, b: P3): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: P3): V => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Its section, across (of half its breadth) and down (of its depth), from one side of its back round under it to the other. */
const SECTIONS: Record<Rib['of'], readonly (readonly [number, number])[]> = {
  stone: [[-1, 0], [-1, 0.42], [-0.62, 0.56], [-0.62, 0.74], [-0.3, 1], [0.3, 1], [0.62, 0.74], [0.62, 0.56], [1, 0.42], [1, 0]],
  timber: [[-1, 0], [-1, 0.86], [-0.84, 1], [0.84, 1], [1, 0.86], [1, 0]],
  iron: [[-1, 0], [-1, 0.24], [-0.3, 0.34], [-0.3, 1], [0.3, 1], [0.3, 0.34], [1, 0.24], [1, 0]],
};
const SMALL: readonly (readonly [number, number])[] = [[-1, 0], [-1, 1], [1, 1], [1, 0]];

/** The body of a member, in the hall's frame, its texture along it in metres. */
export function memberGeometry(rib: Rib): THREE.BufferGeometry {
  const { pts, wide, deep, of } = rib;
  const profile = wide < 0.12 ? SMALL : SECTIONS[of];
  const section = [...profile, profile[0]!]; // (its back too: a hoop or a post stands free of the roof behind it)
  const n = pts.length;
  const round = n > 3 && Math.hypot(...sub(pts[0]!, pts[n - 1]!)) < 1e-4;
  const seg = pts.slice(1).map((p, i) => unit(sub(p, pts[i]!)));
  const upright = seg.every((t) => Math.abs(t[2]) > 0.96);
  const mid = pts[n >> 1]!;
  const outward: P3 = Math.abs(mid[0]) > Math.abs(mid[1]) ? [Math.sign(mid[0]) || 1, 0, 0] : [0, Math.sign(mid[1]) || 1, 0];
  const over = rib.over ?? (upright ? outward : [0, 0, 1]);
  const rings: V[][] = pts.map((p, i) => {
    const [before, after] = [seg[i - 1] ?? (round ? seg[n - 2]! : seg[0]!), seg[i] ?? (round ? seg[0]! : seg[n - 2]!)];
    const t = unit([before[0] + after[0], before[1] + after[1], before[2] + after[2]]);
    const side = unit(cross(t, over));
    const back = cross(side, t);
    const bend = Math.max(0.45, dot(t, after)); // (a mitre is as long as the turn asks, to a point)
    const inPlane = Math.hypot(...cross(before, after)) < 1e-4 ? 1 : 1 / bend;
    const turn = unit(sub(after, before));
    const [ks, kb] = [1 + (inPlane - 1) * Math.abs(dot(turn, side)), 1 + (inPlane - 1) * Math.abs(dot(turn, back))];
    return section.map(([x, y]): V => {
      const [a, b] = [x * wide * 0.5 * ks, -y * deep * kb];
      return [p[0] + side[0] * a + back[0] * b, p[1] + side[1] * a + back[1] * b, p[2] + side[2] * a + back[2] * b];
    });
  });
  const [pos, nor, uv]: [number[], number[], number[]] = [[], [], []];
  const m = section.length;
  const girth = section.reduce<number[]>((s, q, i) => [...s, i ? s[i - 1]! + Math.hypot((q[0] - section[i - 1]![0]) * wide * 0.5, (q[1] - section[i - 1]![1]) * deep) : 0], []);
  let run = 0;
  const face = (c: readonly V[], w: readonly (readonly [number, number])[], out: P3): void => {
    let norm = unit(cross(sub(c[1]!, c[0]!), sub(c[2]!, c[0]!)));
    const flip = dot(norm, out) < 0;
    if (flip) norm = [-norm[0], -norm[1], -norm[2]];
    for (const i of flip ? [0, 2, 1] : [0, 1, 2]) {
      pos.push(...c[i]!);
      nor.push(...norm);
      uv.push(w[i]![0] / 2, w[i]![1] / 2);
    }
  };
  for (let i = 0; i + 1 < n; i++) {
    const len = Math.hypot(...sub(pts[i + 1]!, pts[i]!));
    const [a, b] = [rings[i]!, rings[i + 1]!];
    const side = unit(cross(seg[i]!, over));
    const back = cross(side, seg[i]!);
    for (let q = 0; q + 1 < m; q++) {
      const [c, w] = [[a[q]!, a[q + 1]!, b[q + 1]!, b[q]!], [[girth[q]!, run], [girth[q + 1]!, run], [girth[q + 1]!, run + len], [girth[q]!, run + len]]] as const;
      const [across, down] = [(section[q + 1]![0] - section[q]![0]) * wide * 0.5, (section[q + 1]![1] - section[q]![1]) * deep];
      const out: V = [0, 1, 2].map((k) => -side[k]! * down - back[k]! * across) as V; // (the section goes round one way, so its outside is always on the same hand: an iron's flange looks down past its own web)
      face([c[0], c[1], c[2]], [w[0], w[1], w[2]], out);
      face([c[0], c[2], c[3]], [w[0], w[2], w[3]], out);
    }
    run += len;
  }
  if (!round) for (const [ring, way] of [[rings[0]!, seg[0]!.map((x) => -x) as V], [rings[n - 1]!, seg[n - 2]!]] as const) for (let q = 1; q + 2 < m; q++) face([ring[0]!, ring[q]!, ring[q + 1]!], [[0, 0], [girth[q]!, 0], [girth[q]!, 0.3]], way);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

/**
 * What winds about the one who is held (2027-01-02, docs/AFFLICTIONS.md §5): the Gorgon's braids and the rope of Martin's Beach. Each is drawn on its maker's own bones as far as him
 * (models/modelGrip.ts), and those are too long and too stiff to go round a man. From where its end lies on him the coil goes on: about his ribs and his waist as he is posed, its tip running
 * round him as it takes hold, closer when he is hurt and looser as he wrenches at it, never quite still, and slack and gone as he comes free. Which grip winds, and how: `HOLD_COILS`, data/holdTuning.ts.
 */

import * as THREE from 'three';
import { closesOn, GRIPS } from '../data/grips';
import type { HeldPose, HoldPoint } from '../data/holdStyles';
import { COILED, HOLD_COILS, type HoldCoil } from '../data/holdTuning';
import { part, type Figure } from './figures';
import { holdPoints, type HoldPlaces } from './playerHeld';

const { lerp, smoothstep } = THREE.MathUtils;
const RINGS = 60;
const SIDES = 8;

interface Wound {
  kind: HoldCoil;
  point: HoldPoint; // where on him its strand lies
  mesh: THREE.Mesh;
  live: boolean; // it is about him, or on its way there or off
  k: number; // how far it has gone round him, 0..1; less than nothing before its strand is there
  slack: number; // 0..1: how far it has let go
  t: number;
  root: THREE.Vector3; // where its strand ends, in the figure's own frame
}

let slack: HoldPlaces | undefined;
const wound = new WeakMap<Figure, Map<string, Wound>>();

/** A coil's faces, and its strands laid on in light and dark: they run round it as they run along it. Its points are laid by `wind`. */
function tube({ tint, strands, twist }: HoldCoil): THREE.BufferGeometry {
  const colours = new Float32Array(RINGS * SIDES * 3);
  const uvs = new Float32Array(RINGS * SIDES * 2);
  const faces: number[] = [];
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SIDES; j++) {
    const v = i * SIDES + j;
    const lay = 0.5 + 0.5 * Math.cos(strands * ((j / SIDES) * Math.PI * 2 + (i / (RINGS - 1)) * twist));
    for (let c = 0; c < 3; c++) colours[v * 3 + c] = tint[0][c] + (tint[1][c] - tint[0][c]) * lay;
    uvs.set([j / SIDES, (i / (RINGS - 1)) * 9], v * 2);
    if (i === RINGS - 1) continue;
    const next = i * SIDES + ((j + 1) % SIDES);
    faces.push(v, next, v + SIDES, next, next + SIDES, v + SIDES);
  }
  const geo = new THREE.BufferGeometry();
  for (const name of ['position', 'normal']) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(RINGS * SIDES * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(faces);
  return geo;
}

const inward = new THREE.Matrix4();
const [low, high, side, up, ahead, middle, from, at, along, out, over, was, spoke] = Array.from({ length: 13 }, () => new THREE.Vector3());

/** The body it lies about, from his own points: the middle of his waist and of his ribs, which way his left is, and which way is before him. In the figure's own frame. */
function bodyOf(f: Figure, on: HoldPlaces): void {
  inward.copy(f.root.matrixWorld).invert();
  low.copy(on.waistL).add(on.waistR).multiplyScalar(0.5).applyMatrix4(inward);
  high.copy(on.ribsL).add(on.ribsR).multiplyScalar(0.5).applyMatrix4(inward);
  side.copy(on.ribsL).applyMatrix4(inward).sub(high);
  up.copy(high).sub(low).normalize();
  side.addScaledVector(up, -side.dot(up)).normalize();
  ahead.crossVectors(side, up);
}

/** Where the coil is `s` of the way along it, on `body` as it was last taken; `k` of it is round him. */
function place({ kind, slack: loose, t }: Wound, k: number, pose: HeldPose | null, s: number, into: THREE.Vector3): THREE.Vector3 {
  const turned = s * k * kind.turns * Math.PI * 2;
  const angle = kind.from === 'L' ? -turned : Math.PI + turned; // (from that side of him it goes on behind his back)
  const tip = smoothstep(s, 1 - kind.free, 1);
  const wrench = pose?.wrench ?? 0;
  const wide = 1 + COILED.gives * wrench - COILED.bites * (pose ? Math.exp(-pose.hurt / 9) : 0) + COILED.opens * loose + 0.2 * tip;
  const out = kind.thick * 0.7 + kind.off + Math.sin(turned * 2.6 - t * kind.crawls) * kind.stirs;
  const [aside, fore, before] = COILED.girth;
  middle.copy(low).addScaledVector(up, lerp(kind.height[0], kind.height[1], s * k) - COILED.falls * loose * s);
  return into
    .copy(middle)
    .addScaledVector(side, Math.cos(angle) * (aside * wide + out))
    .addScaledVector(ahead, Math.sin(angle) * (fore * wide + out) + before)
    .addScaledVector(up, 0.06 * tip * wrench);
}

/** Its points, ring by ring: each ring square to the way it goes, its strands standing a little out of it; it comes off the strand it goes on from. */
function wind(w: Wound, k: number, pose: HeldPose | null): void {
  const { kind, mesh, root } = w;
  const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  const nrm = mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
  const join = place(w, k, pose, 0, from).sub(root).multiplyScalar(w.slack - 1);
  const ring = (s: number, into: THREE.Vector3): THREE.Vector3 => place(w, k, pose, s, into).addScaledVector(join, 1 - smoothstep(s, 0, COILED.joins));
  const step = 0.4 / RINGS;
  for (let i = 0; i < RINGS; i++) {
    const s = i / (RINGS - 1);
    ring(s + step, along).sub(ring(s - step, was)).normalize();
    ring(s, at);
    out.copy(at).sub(middle).addScaledVector(up, -out.dot(up)).normalize();
    over.crossVectors(along, out).normalize();
    out.crossVectors(over, along);
    const thick = lerp(kind.root, kind.thick, smoothstep(s, 0, COILED.swells)) * (1 - 0.72 * smoothstep(s, 1 - kind.tapers, 1)) * (i === RINGS - 1 ? 0.15 : 1);
    for (let j = 0; j < SIDES; j++) {
      const a = (j / SIDES) * Math.PI * 2;
      const lobe = thick * (1 + 0.13 * Math.cos(kind.strands * (a + s * kind.twist)));
      spoke.copy(out).multiplyScalar(Math.cos(a)).addScaledVector(over, Math.sin(a));
      const v = i * SIDES + j;
      pos.setXYZ(v, at.x + spoke.x * lobe, at.y + spoke.y * lobe, at.z + spoke.z * lobe);
      nrm.setXYZ(v, spoke.x, spoke.y, spoke.z);
    }
  }
  pos.needsUpdate = nrm.needsUpdate = true;
}

/** The coils of `move` about `f`, who is posed for this frame: his places are `on`, and the ways out of him at each `ways`. Without a grip those that were about him fall slack. */
export function windAbout(f: Figure, move: string | null, pose: HeldPose | null, on: HoldPlaces | null, ways: HoldPlaces | null, dt: number): void {
  const kinds = move ? HOLD_COILS[move] : undefined;
  let mine = wound.get(f);
  if (!kinds && !mine) return;
  if (!mine) wound.set(f, (mine = new Map()));
  kinds?.forEach((kind, i) => {
    const key = `${move}:${i}`;
    const had = mine.get(key);
    if (had) {
      if (!had.live) Object.assign(had, { live: true, k: -COILED.waits / COILED.winds, slack: 0 });
      return;
    }
    const mesh = part(f, f.root, tube(kind), 'cloth');
    mesh.name = 'coil';
    mesh.frustumCulled = false; // (its points are written as it goes)
    const grip = GRIPS[move!];
    const point = grip.hands.map((_, h) => closesOn(grip, h)).find((p) => p?.endsWith(kind.from)) ?? `waist${kind.from}`;
    mine.set(key, { kind, point, mesh, live: true, k: -COILED.waits / COILED.winds, slack: 0, t: i * 7, root: new THREE.Vector3() });
  });
  if (![...mine.values()].some((w) => w.live)) return;
  bodyOf(f, on ?? (slack = holdPoints(f, slack)));
  for (const [key, w] of mine) {
    if (!w.live) continue;
    const holds = !!kinds && !!on && !!ways && key.startsWith(`${move}:`);
    w.t += dt;
    if (holds) {
      w.root.copy(on[w.point]).addScaledVector(ways[w.point], w.kind.root).applyMatrix4(inward);
      w.k = Math.min(1, w.k + dt / COILED.winds);
    } else w.slack = Math.min(1, w.slack + dt / COILED.slips);
    w.live = w.slack < 1;
    const k = smoothstep(w.k, 0, 1) * (1 - smoothstep(w.slack, 0, 1));
    w.mesh.visible = w.live && k > 0.01; // (nothing of it before its strand is there)
    if (w.mesh.visible) wind(w, k, holds ? pose : null);
  }
}

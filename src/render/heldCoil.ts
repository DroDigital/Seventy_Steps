/**
 * What winds about the one who is held (2027-01-02, docs/AFFLICTIONS.md §5): the Gorgon's braids and the rope of Martin's Beach. Each is drawn on its maker's own bones as far as him
 * (models/modelGrip.ts), and those are too long and too stiff to go round a man. From where its end lies on him the coil goes on: about his ribs and his waist as he is posed, its tip running
 * round him as it takes hold, closer when he is hurt and looser as he wrenches at it, never quite still, and slack and gone as he comes free. Which grip winds, and how: `HOLD_COILS`, data/holdTuning.ts.
 */

import * as THREE from 'three';
import type { HeldPose } from '../data/holdStyles';
import { HOLD_COILS, type HoldCoil } from '../data/holdTuning';
import { part, type Figure } from './figures';
import { holdPoints, type HoldPlaces } from './playerHeld';

const { lerp, smoothstep } = THREE.MathUtils;
const RINGS = 60;
const SIDES = 8;

interface Wound {
  kind: HoldCoil;
  mesh: THREE.Mesh;
  k: number; // 0..1: how far it has gone round him
  slack: number; // 0..1: how far it has let go
  t: number;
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
const [low, high, side, up, ahead, middle, at, along, out, over, was, spoke] = Array.from({ length: 12 }, () => new THREE.Vector3());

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

/** Where the coil is `s` of the way along it, on `body` as it was last taken. */
function place(w: Wound, pose: HeldPose | null, s: number, into: THREE.Vector3): THREE.Vector3 {
  const { kind, k, slack: loose, t } = w;
  const turned = s * k * kind.turns * Math.PI * 2;
  const way = kind.from === 'L' ? -1 : 1; // (it comes from before him to that side of him, and goes on behind his back)
  const angle = (kind.from === 'L' ? 0 : Math.PI) + way * (turned - kind.before);
  const tip = smoothstep(s, 1 - kind.free, 1);
  const wrench = pose?.wrench ?? 0;
  const bite = pose ? Math.exp(-pose.hurt / 9) : 0;
  const ripple = Math.sin(turned * 2.6 - t * kind.crawls) * kind.stirs;
  const wide = 1 + 0.07 * wrench - 0.05 * bite + 0.9 * loose + 0.22 * tip;
  const rise = lerp(kind.height[0], kind.height[1], s * k) - 0.35 * loose * s;
  middle.copy(low).addScaledVector(up, rise);
  return into
    .copy(middle)
    .addScaledVector(side, Math.cos(angle) * (kind.girth[0] * wide + ripple))
    .addScaledVector(ahead, Math.sin(angle) * (kind.girth[1] * wide + ripple) + kind.girth[2])
    .addScaledVector(up, ripple + 0.06 * tip * wrench);
}

/** Its points, ring by ring: each ring square to the way it goes, its strands standing a little out of it. */
function wind(w: Wound, pose: HeldPose | null): void {
  const { kind, mesh } = w;
  const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  const nrm = mesh.geometry.getAttribute('normal') as THREE.BufferAttribute;
  const step = 0.4 / RINGS;
  for (let i = 0; i < RINGS; i++) {
    const s = i / (RINGS - 1);
    place(w, pose, s, at);
    place(w, pose, s + step, along).sub(place(w, pose, s - step, was)).normalize();
    out.copy(at).sub(middle).addScaledVector(up, -out.dot(up)).normalize();
    over.crossVectors(along, out).normalize();
    out.crossVectors(over, along);
    const thick = kind.thick * (1 - 0.72 * smoothstep(s, 1 - kind.tapers, 1)) * (i === RINGS - 1 ? 0.15 : 1);
    for (let j = 0; j < SIDES; j++) {
      const a = (j / SIDES) * Math.PI * 2;
      const lobe = 1 + 0.13 * Math.cos(kind.strands * (a + s * kind.twist));
      spoke.copy(out).multiplyScalar(Math.cos(a)).addScaledVector(over, Math.sin(a));
      const v = i * SIDES + j;
      pos.setXYZ(v, at.x + spoke.x * thick * lobe, at.y + spoke.y * thick * lobe, at.z + spoke.z * thick * lobe);
      nrm.setXYZ(v, spoke.x, spoke.y, spoke.z);
    }
  }
  pos.needsUpdate = nrm.needsUpdate = true;
}

/** The coils of `move` about `f`, who is posed for this frame and whose places are `on`; without a grip those that were about them fall slack. */
export function windAbout(f: Figure, move: string | null, pose: HeldPose | null, on: HoldPlaces | null, dt: number): void {
  const kinds = move ? HOLD_COILS[move] : undefined;
  let mine = wound.get(f);
  if (!kinds && !mine) return;
  if (!mine) wound.set(f, (mine = new Map()));
  kinds?.forEach((kind, i) => {
    const key = `${move}:${i}`;
    const had = mine.get(key);
    if (had) return void (had.mesh.visible ||= ((had.k = had.slack = 0), true));
    const mesh = part(f, f.root, tube(kind), 'cloth');
    mesh.name = 'coil';
    mesh.frustumCulled = false; // (its points are written as it goes)
    mine.set(key, { kind, mesh, k: 0, slack: 0, t: i * 7 });
  });
  if (![...mine.values()].some((w) => w.mesh.visible)) return;
  bodyOf(f, on ?? (slack = holdPoints(f, slack)));
  for (const [key, w] of mine) {
    if (!w.mesh.visible) continue;
    const holds = !!kinds && key.startsWith(`${move}:`);
    w.t += dt;
    if (holds) [w.k, w.slack] = [Math.min(1, w.k + dt / w.kind.winds), Math.max(0, w.slack - dt / w.kind.winds)];
    else w.slack = Math.min(1, w.slack + dt / w.kind.slips);
    w.mesh.visible = w.slack < 1;
    if (w.mesh.visible) wind({ ...w, k: smoothstep(w.k, 0, 1) * (1 - w.slack * w.slack) }, holds ? pose : null);
  }
}

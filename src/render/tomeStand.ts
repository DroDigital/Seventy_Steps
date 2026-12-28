/**
 * A tome's book standing in the world (2026-11-29): a lectern of dark wood, and over it the book, hanging open in the air. Two boards
 * of oxblood hide hinged on a spine, a block of leaves on each, gilt at the corners and the Elder Sign tooled on the front board (seen
 * when it shuts), lines of writing on its open pages, and a few leaves of one dynamic geometry that turn by themselves
 * (render/tomeKit.ts says how). Three materials: the wood, the hide, and what is lit from within (leaves, gilt, glyphs). Seven draws.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TOME, TOME_LOOK, type Hue } from '../data/tomeTuning';
import { box } from './meshKit';
import { bookPose, gaze, HALF, leafLine, leafTurn, turnRate, type BookPose } from './tomeKit';
import { trueUv } from './trueUv';
import { casting } from './moonShadow';
import { createWorldMaterial } from './worldMaterial';

export interface Book {
  readonly root: THREE.Group; // at the tome's place, turned as it was set down: the lectern stands in it
  readonly book: THREE.Group; // the book over it: turned, leaned and rolled
  readonly inner: THREE.Group; // its parts, drawn down as it shuts so that it turns about its middle
  readonly left: THREE.Group;
  readonly right: THREE.Group;
  readonly leaves: THREE.BufferGeometry;
  readonly leafPos: Float32Array;
  readonly mats: readonly THREE.ShaderMaterial[];
  readonly lit: THREE.ShaderMaterial;
  readonly geos: readonly THREE.BufferGeometry[];
  readonly name: string;
  readonly phase: number;
  readonly yaw: number;
  look: number; // how far it has turned toward the investigator
  turns: number; // its own clock: the leaves turn by it, faster while its page is read
  held: number; // 0 to 1: how far its page is being read
  time: number; // the render time it last moved at
  glyph: number; // seconds until the next glyph lifts off it
  glow: number; // how brightly it burns now
  taken: boolean; // it has been picked up: its page is read, and it hangs until the page is put away
}

const [W, H] = TOME.board;
const SPINE = 0.05; // half the spine's width: where the boards hinge
const BLOCK = 0.04; // a block of leaves' thickness
const LEAF_W = W - 0.045;
const LEAF_H = H - 0.05;
const INK: Hue = [0.24, 0.17, 0.13];

const dim = (c: Hue, k: number): [number, number, number] => [c[0] * k, c[1] * k, c[2] * k];

/** The lectern: a stepped foot, a post, a collar and a desk that slopes toward the reader, with a lip to its lower edge. */
function lectern(): THREE.BufferGeometry {
  const wood = dim(TOME_LOOK.wood, 1);
  const dark = dim(TOME_LOOK.wood, 0.72);
  const desk = mergeGeometries([box(0.66, 0.05, 0.48, 0, 0, 0, wood), box(0.66, 0.05, 0.04, 0, 0.04, 0.22, dark)]).rotateX(0.45).translate(0, 1.08, 0);
  return mergeGeometries([
    box(0.52, 0.07, 0.42, 0, 0.035, 0, dark),
    box(0.34, 0.08, 0.28, 0, 0.11, 0, wood),
    box(0.13, 0.86, 0.13, 0, 0.56, 0, wood),
    box(0.22, 0.05, 0.22, 0, 0.97, 0, dark),
    box(0.05, 0.3, 0.05, -0.2, 0.3, 0, dim(TOME_LOOK.iron, 1)).rotateZ(-0.5).translate(0.03, 0.02, 0), // two iron stays to the foot
    box(0.05, 0.3, 0.05, 0.2, 0.3, 0, dim(TOME_LOOK.iron, 1)).rotateZ(0.5).translate(-0.03, 0.02, 0),
    desk,
  ]);
}

/** One board, hinged at x 0 and reaching `s` × W: the hide. */
const board = (s: 1 | -1): THREE.BufferGeometry => box(W, 0.02, H, (s * W) / 2, 0, 0, dim(TOME_LOOK.leather, 1));

/** What is lit on a board: its block of leaves with lines of writing on its face, the gilt at its corners, and on the front board's back the Sign. */
function boardLit(s: 1 | -1): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [box(LEAF_W, BLOCK, LEAF_H, s * (LEAF_W / 2 + 0.008), 0.01 + BLOCK / 2, 0, dim(TOME_LOOK.edge, 1))];
  parts.push(box(LEAF_W - 0.004, 0.002, LEAF_H - 0.004, s * (LEAF_W / 2 + 0.008), 0.011 + BLOCK, 0, dim(TOME_LOOK.page, 1))); // its face: the open page
  for (let row = 0; row < 8; row++) { // lines of writing
    const short = row === 7 || (s < 0 && row === 3) ? 0.55 : 1;
    const len = (LEAF_W - 0.07) * short;
    parts.push(box(len, 0.002, 0.012, s * (0.045 + len / 2), 0.0125 + BLOCK, -LEAF_H / 2 + 0.05 + row * 0.04, dim(INK, 1)));
  }
  if (s < 0) parts.push(box(0.05, 0.003, 0.05, 0, 0, 0, dim(TOME_LOOK.glow, 1)).rotateY(Math.PI / 4).translate(-(LEAF_W - 0.05), 0.013 + BLOCK, -LEAF_H / 2 + 0.07)); // a lit initial in the corner
  for (const z of [-1, 1]) parts.push(box(0.07, 0.024, 0.07, s * (W - 0.03), 0, z * (H / 2 - 0.03), dim(TOME_LOOK.gilt, 0.8))); // the corners' brass
  if (s > 0) { // the Elder Sign tooled into the front board's back: five strokes of a star
    const r = 0.1;
    for (let i = 0; i < 5; i++) {
      const [a, b] = [(i * 2 * Math.PI) / 5, ((i + 2) * 2 * Math.PI) / 5];
      const [ax, az, bx, bz] = [Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r];
      const len = Math.hypot(bx - ax, bz - az);
      parts.push(box(len, 0.006, 0.012, 0, 0, 0, dim(TOME_LOOK.gilt, 1)).rotateY(-Math.atan2(bz - az, bx - ax)).translate(W / 2 + (ax + bx) / 2, -0.012, (az + bz) / 2));
    }
    parts.push(box(0.03, 0.006, 0.03, W / 2, -0.012, 0, dim(TOME_LOOK.glow, 1.2)).rotateY(0)); // and its eye
  }
  return mergeGeometries(parts);
}

/** The turning leaves: `TOME.leaves` strips of `TOME.segments` quads, both faces drawn, moved every frame. */
function leafGeometry(): { geo: THREE.BufferGeometry; pos: Float32Array } {
  const n = TOME.segments + 1;
  const total = TOME.leaves * n * 2;
  const pos = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  const index: number[] = [];
  for (let k = 0; k < TOME.leaves; k++) {
    for (let i = 0; i < n; i++) {
      for (let side = 0; side < 2; side++) {
        const v = (k * n + i) * 2 + side;
        col.set(dim(TOME_LOOK.page, 0.92 + 0.08 * ((k + i) % 2)), v * 3);
        uv.set([(i / (n - 1)) * 0.2, side * 0.2], v * 2);
      }
      if (i === n - 1) continue;
      const a = (k * n + i) * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(total * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.1, 0), 0.6);
  return { geo, pos };
}

/** Builds the book of the tome `name` at the world position `at`, its lectern turned to `yaw`. */
export function buildBook(name: string, at: { x: number; y: number; z: number }, yaw: number, phase: number): Book {
  const wood = createWorldMaterial({ texture: 'wood', vertexColors: true });
  const hide = createWorldMaterial({ texture: 'hide', emissive: 0.25, vertexColors: true, coat: false });
  const lit = createWorldMaterial({ texture: 'cloth', emissive: 0.8, vertexColors: true, coat: false });
  lit.side = THREE.DoubleSide;
  const root = new THREE.Group();
  root.position.set(at.x, at.y, at.z);
  root.rotation.y = yaw;
  root.userData.tome = name;
  const geos: THREE.BufferGeometry[] = [];
  const mesh = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh => {
    geos.push(geo);
    const m = casting(new THREE.Mesh(geo, mat));
    parent.add(m);
    return m;
  };
  mesh(root, trueUv(lectern(), 1), wood);
  const book = new THREE.Group();
  book.rotation.order = 'YXZ';
  const inner = new THREE.Group();
  book.add(inner);
  root.add(book);
  mesh(inner, box(SPINE * 2 + 0.02, 0.02, H, 0, 0, 0, [TOME_LOOK.spine[0], TOME_LOOK.spine[1], TOME_LOOK.spine[2]]), hide);
  const hinge = (s: 1 | -1): THREE.Group => {
    const g = new THREE.Group();
    g.position.x = s * SPINE;
    inner.add(g);
    mesh(g, board(s), hide);
    mesh(g, boardLit(s), lit);
    return g;
  };
  const [left, right] = [hinge(-1), hinge(1)];
  const { geo: leaves, pos: leafPos } = leafGeometry();
  mesh(inner, leaves, lit).position.y = 0.058;
  const b: Book = { root, book, inner, left, right, leaves, leafPos, mats: [wood, hide, lit], lit, geos, name, phase, yaw, look: 0, turns: 0, held: 0, time: 0, glyph: 0.6, glow: 0.7, taken: false };
  pose(b, bookPose(0, phase), true);
  return b;
}

const line = new Float32Array((TOME.segments + 1) * 2);

/** Puts the book in a pose; `still`: its leaves lie at rest (it is shutting, or not yet seen). */
export function pose(b: Book, p: BookPose, still = false): void {
  b.book.position.set(0, p.y, 0.06);
  b.book.rotation.set(p.pitch, b.look + p.yaw, p.roll);
  const lifted = HALF - p.open;
  b.left.rotation.z = -lifted;
  b.right.rotation.z = lifted;
  b.inner.position.y = -(W / 2) * (1 - p.open / HALF) ** 3; // a shut book turns about its middle
  const n = TOME.segments + 1;
  for (let k = 0; k < TOME.leaves; k++) {
    const t = still ? -1 : leafTurn(b.turns, b.phase, k);
    if (t >= 0) leafLine(t, p.open, LEAF_W, n, line);
    for (let i = 0; i < n; i++) {
      const [x, y] = t < 0 ? [0, 0] : [line[i * 2], line[i * 2 + 1]]; // at rest: drawn in to its root, and not seen
      const o = (k * n + i) * 6;
      b.leafPos.set([x, y, -LEAF_H / 2, x, y, LEAF_H / 2], o);
    }
  }
  b.leaves.attributes.position.needsUpdate = true;
  b.leaves.computeVertexNormals();
  for (const m of b.mats) m.uniforms.uGhost.value = p.ghost;
  b.glow = p.glow;
}

const angleDiff = (a: number, b: number): number => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Moves a standing book to `t`; `eye` is where the investigator is (x, z), `reading` whether its own page is open. The distance to the eye. */
export function animate(b: Book, t: number, dt: number, eye: { x: number; z: number }, reading: boolean): number {
  const [dx, dz] = [eye.x - b.root.position.x, eye.z - b.root.position.z];
  const near = Math.hypot(dx, dz);
  b.look = gaze(b.look, near < TOME.gazeReach && near > 0.3 ? angleDiff(Math.atan2(dx, dz), b.yaw) : 0, dt);
  b.held += ((reading ? 1 : 0) - b.held) * (1 - Math.exp(-dt * 4));
  b.turns += dt * turnRate(b.held);
  b.time = t;
  pose(b, bookPose(t, b.phase, b.held));
  return near;
}

const at = new THREE.Vector3();

/** A point of the book's open face in the world: `u` across it (-1 the left page's edge to 1 the right's), `v` up it. */
export function pageAt(b: Book, u: number, v: number, into: { x: number; y: number; z: number }): void {
  b.root.updateMatrixWorld(true);
  at.set(u * W * 0.8, 0.1, v * H * 0.4);
  b.book.localToWorld(at);
  into.x = at.x;
  into.y = at.y;
  into.z = at.z;
}

export function disposeBook(scene: THREE.Scene, b: Book): void {
  scene.remove(b.root);
  for (const g of b.geos) g.dispose();
  for (const m of b.mats) m.dispose();
}

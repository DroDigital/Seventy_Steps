/**
 * The door of somebody shut in, as the journal and the field guide show it (2026-12-28; showpieces.ts `person`): for of whoever is behind it
 * there is nothing to show ("you cant see the people in any way"), and what one is sent to look for is the door. A piece out of the front of
 * their own house, of what it is built of, broken off along its courses: the chalked sign, the step, the lantern burning on its iron arm, which
 * lights the rest, and their window with the curtains drawn. The very pieces the town has (houseDetail.ts, shutInFront.ts, shutPane.ts), in the
 * showcase's own light. Render only.
 */

import * as THREE from 'three';
import { hash2 } from '../core/rng';
import { SHUT_INS, type ShutIn } from '../data/shutIns';
import type { HouseStyle } from '../data/townTypes';
import { SHUT_FRONT, type ShutFront } from '../world/shutInHouse';
import { casing, doorCase, DOOR_DEEPER, DOOR_OPENING, recessOf, WINDOW_OPENING } from './houseDetail';
import { lathe, merge } from './lootKit';
import { box } from './meshKit';
import { BASE, scaleRgb, type Rgb } from './palette';
import { layAt } from './showLay';
import { NOISE_GLSL } from './shaders/common';
import { exhibit, showMaterial, type Exhibit, type Matter } from './showcase';
import { ringOf, shutInFront, shutLeaf } from './shutInFront';
import { SHUT_PANE, SHUT_PANE_GLSL, shutSeed } from './shutPane';
import type { TextureKind } from './textures';
import { createTexture } from './worldMaterial';

const TRIM: Rgb = scaleRgb(BASE.bone, 1.1); // as houseMesh.ts has it
const STONE: Rgb = [0.69, 0.68, 0.67]; // as the towns' is, near enough (propMeshes.ts regionStone)
const METRES = 2; // to a repeat of a wall's texture, about as the world lays them
/** What a wall is drawn in: its texture, the seed the towns have it by, and how high a course of it is, for the way it breaks. */
const WALLS: Readonly<Record<HouseStyle, readonly [TextureKind, number, number]>> = { brick: ['brick', 3, 0.19], clapboard: ['clapboard', 3, 0.25], stone: ['stone', 6, 0.36], hovel: ['wood', 6, 0.27] };
const TOP = 3.02; // metres up, where the piece ends
const NIGHT = 0.62; // how much of the showcase's own light it is seen by: the lantern is to do the rest
const NEAR = 0.95; // and on the small picture beside a name, where all there is to see is the sign
const LAMP = 5.2; // and how strongly that burns there
const FLAME: Rgb = [1, 0.74, 0.36];

/** Whether a board lies level: its grain runs along it. */
function lies(g: THREE.BufferGeometry): boolean {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  return max.x - min.x > 1.6 * (max.y - min.y);
}

/** The light about the flame, which faces whoever looks. */
function halo(size: number): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({
    uniforms: { uBurn: { value: 1 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0) + vec4(position.xy, 0.12, 0.0)); }`,
    fragmentShader: /* glsl */ `varying vec2 vUv; uniform float uBurn; void main() { float r = length(vUv); float k = uBurn * (0.5 * pow(max(1.0 - r, 0.0), 2.2) + 0.75 * pow(max(1.0 - r * 3.2, 0.0), 1.6)); gl_FragColor = vec4(vec3(1.0, 0.66, 0.3) * k, 0.55 * k); }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, // (it is laid on the page as well, past the wall's edge: so it carries an alpha of its own, as nothing of the world's may: blend.ts)
  }));
  m.renderOrder = 3;
  return m;
}

/** The wall about the door and their window, course by course, each broken off where it will. */
function wall(style: HouseStyle, f: ShutFront, deep: number, c: Rgb, n: number): THREE.BufferGeometry[] {
  const course = WALLS[style][2];
  const holes = [
    { x0: -DOOR_OPENING.w / 2, x1: DOOR_OPENING.w / 2, y0: 0, y1: 0.4 + DOOR_OPENING.h },
    { x0: f.window.x - WINDOW_OPENING.w / 2, x1: f.window.x + WINDOW_OPENING.w / 2, y0: f.window.y - WINDOW_OPENING.h / 2, y1: f.window.y + WINDOW_OPENING.h / 2 },
  ];
  const cuts = new Set<number>([0.4, TOP, ...holes.flatMap((h) => [h.y0, h.y1])]);
  for (let y = 0.4 + course; y < TOP; y += course) cuts.add(y);
  const ys = [...cuts].filter((y) => y >= 0.4 && y <= TOP).sort((a, b) => a - b);
  const ends = [f.side * (Math.abs(f.window.x) + 0.95), -f.side * 1.5].sort((a, b) => a - b); // past the window on the one side, past the lantern on the other
  const out: THREE.BufferGeometry[] = [];
  for (let i = 0; i + 1 < ys.length; i++) {
    const [y0, y1] = [ys[i]!, ys[i + 1]!];
    if (y1 - y0 < 1e-3) continue;
    const mid = (y0 + y1) / 2;
    const k = Math.floor((mid - 0.4) / course);
    const over = Math.max(0, (mid - 2.35) / (TOP - 2.35)); // it is broken the further in the higher it goes
    const bite = (e: number): number => 0.34 * hash2(k, e, 61 + n) + 0.5 * over * over * hash2(k >> 1, e, 7 + n);
    let from = ends[0]! + bite(1);
    const to = ends[1]! - bite(2);
    for (const h of [...holes.filter((q) => mid > q.y0 && mid < q.y1)].sort((a, b) => a.x0 - b.x0)) {
      if (h.x0 > from) out.push(box(h.x0 - from, y1 - y0, deep, (from + h.x0) / 2, mid, -deep / 2, c));
      from = Math.max(from, h.x1);
    }
    if (to > from) out.push(box(to - from, y1 - y0, deep, (from + to) / 2, mid, -deep / 2, c));
  }
  return out;
}

/** The drawn curtains, by the shader the town's own are drawn by, with nobody behind them. */
function curtains(n: number, f: ShutFront, z: number): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const material = new THREE.ShaderMaterial({
    uniforms: { uShutIn: { value: new THREE.Vector4(-1, 0, 0, 0) }, uTime: { value: 0 }, uSeed: { value: shutSeed(n, f.side) } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `${NOISE_GLSL}${SHUT_PANE_GLSL}
varying vec2 vUv;
uniform float uTime;
uniform float uSeed;
void main() {
  vec3 c = shutPane(uSeed, vUv, vec3(0.0), uTime) * 1.5;
  gl_FragColor = vec4(min(c, vec3(1.0) - exp(-c * 1.35)), 1.0);
}`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(SHUT_PANE.w, SHUT_PANE.h), material);
  m.position.set(f.window.x, f.window.y, z);
  return m;
}

/** What the journal shows for `s`: the front of their house, or (`face`, small, beside their name) the sign on the door in the lantern's light. */
export function theirDoor(s: ShutIn, frame: 'bust' | 'face'): Exhibit {
  const n = SHUT_INS.indexOf(s);
  const { of: style, side, window: x, wall: tint } = s.front;
  const leaf = shutLeaf(n);
  const f: ShutFront = { window: { x: side * x, y: SHUT_FRONT.eye }, lamp: { ...SHUT_FRONT.lamp, x: -side * SHUT_FRONT.lamp.x }, side, rows: { low: [side * x], high: [] } };
  const deep = recessOf(style) + DOOR_DEEPER;
  const root = new THREE.Group();
  const add = (to: THREE.Object3D, geos: readonly THREE.BufferGeometry[], matter: Matter, texture: TextureKind, seed: number, o: { glow?: number; own?: boolean } = {}): void => {
    const geo = merge(geos.map((g) => (o.own ? g : layAt(g, 1 / METRES, texture === 'wood' && lies(g)))));
    const m = showMaterial(createTexture(texture, seed), matter, { glow: o.glow, uv: 1 });
    m.uniforms.uPaint!.value = frame === 'face' ? NEAR : NIGHT;
    m.uniforms.uRim!.value = matter === 'metal' ? 0.5 : 0.12; // (it would lie on every step and sill like moonlight on snow)
    const mesh = new THREE.Mesh(geo, m);
    if (matter === 'glass') mesh.renderOrder = 2;
    to.add(mesh);
  };

  const cased = doorCase(0, style, leaf, TRIM, scaleRgb(STONE, 1.12));
  const at = (w: number, h: number, d: number, dx: number, dy: number, dz: number, c: Rgb): THREE.BufferGeometry => box(w, h, d, f.window.x + dx, f.window.y + dy, dz, c);
  const theirs = shutInFront({ front: f, seed: shutSeed(n, side), dim: [0, 0, 0], leaf }, 0, style);
  add(root, wall(style, f, deep, tint, n), 'stone', WALLS[style][0], WALLS[style][1]);
  add(root, [...casing(at, style, TRIM, scaleRgb(STONE, 1.12)), ...theirs.trim], 'wood', 'wood', 6);
  add(root, cased.door, 'wood', 'joinery', 1, { own: true });
  add(root, cased.metal, 'metal', 'cloth', 1, { own: true });
  const mid = (Math.abs(x) + 0.95 - 1.5) / 2;
  const long = Math.abs(x) + 0.95 + 1.5;
  add(root, [
    ...cased.stone,
    box(long - 0.35, 0.2, deep + 0.2, side * mid, 0.3, (0.2 - deep) / 2, scaleRgb(STONE, 0.7)), // the footing it stands on, broken off as the wall is
    box(long - 0.95, 0.2, deep + 0.2, side * (mid - 0.1), 0.1, (0.2 - deep) / 2, scaleRgb(STONE, 0.62)),
    box(1.8, 0.25, 1.1, 0, 0.125, 0.35, scaleRgb(STONE, 0.75)),
  ], 'stone', 'hewn', 6);

  const ring = ringOf(f);
  const lantern = new THREE.Group();
  lantern.position.set(...ring);
  root.add(lantern);
  for (const q of theirs.pieces) {
    const geo = q.mat === 'glow' ? q.geo : q.geo.translate(-ring[0], -ring[1], -ring[2]);
    if (q.mat === 'glow') add(root, [geo], 'glow', 'cloth', 1, { own: true });
    else if (q.mat === 'glassware') add(lantern, [geo], 'glass', 'cloth', 1, { own: true });
    else add(lantern, [geo], q.mat === 'wax' ? 'bone' : 'metal', 'cloth', 1, { own: true });
  }
  const flame = new THREE.Mesh(lathe([[0, 0], [0.02, 0.018], [0.024, 0.04], [0.014, 0.078], [0, 0.115]], FLAME, 9), showMaterial(createTexture('cloth', 1), 'glow', { uv: 1, glow: 1 }));
  flame.position.set(f.lamp.x - ring[0], f.lamp.y - ring[1], f.lamp.z - ring[2]);
  (flame.material as THREE.ShaderMaterial).uniforms.uPaint!.value = 2.6;
  const about = halo(1.5);
  about.position.set(0, 0.05, 0);
  flame.add(about);
  lantern.add(flame);
  const pane = curtains(n, f, -recessOf(style) + 0.05);
  root.add(pane);

  const bounds = frame === 'face' ? new THREE.Box3(new THREE.Vector3(-0.58, 1.0, -0.2), new THREE.Vector3(0.58, 2.16, 0.1)) : undefined;
  const shown = exhibit(root, { way: 'stand', spin: 'sway', from: -side * 0.14, pitch: 0.03, fill: 0.97 }, bounds);
  const lit = new THREE.Vector4();
  const where = new THREE.Vector3();
  shown.lit = lit;
  shown.tick = (time) => {
    lantern.rotation.z = 0.045 * Math.sin(time * 1.1 + n * 1.7);
    flame.scale.set(1, 1 + 0.12 * Math.sin(time * 9.3 + n) * Math.sin(time * 3.7), 1);
    pane.material.uniforms.uTime!.value = time;
    flame.updateWorldMatrix(true, false);
    flame.localToWorld(where.set(0, 0.05, 0));
    about.material.uniforms.uBurn!.value = 0.95 + 0.05 * Math.sin(time * 9.7) * Math.sin(time * 3.1);
    lit.set(where.x, where.y, where.z, LAMP * (0.94 + 0.06 * Math.sin(time * 9.7) * Math.sin(time * 3.1)));
  };
  return shown;
}

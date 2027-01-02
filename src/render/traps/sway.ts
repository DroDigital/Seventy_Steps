/**
 * How the heavy traps carry their weight (2026-12-31): a spring that overshoots and settles, a strand of cloth, cord or weed that hangs from what moves and comes
 * after it, a chain or a rope laid link by link between two points and paid out of a ceiling, the dark a hung thing lays on the floor under it, and the faint
 * smear of a blade's pass. For blades.ts, slabs.ts and rollers.ts. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { raycast } from '../../world/colliders';
import type { LiveTrap } from '../../systems/dungeonTraps';
import { LAYERS } from '../groundLayers';
import type { Rgb } from '../palette';
import { mesh, type Geo } from './kit';
import type { TrapStage } from './made';

export interface Spring { at: number; v: number; step(goal: number, dt: number): number }
/** What follows its goal `hz` times a second and overshoots it: `damp` 1 not at all, 0.1 for long. */
export function spring(hz: number, damp: number, at = 0): Spring {
  const w = hz * Math.PI * 2;
  const s: Spring = {
    at, v: 0,
    step(goal, dt) {
      const n = Math.max(1, Math.ceil(dt * hz * 12));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        s.v += (w * w * (goal - s.at) - 2 * damp * w * s.v) * h;
        s.at += s.v * h;
      }
      return s.at;
    },
  };
  return s;
}

export interface StrandLook {
  joints: number;
  long: number;
  wide: number | ((t: number) => number); // half its breadth, or its radius, at each share of the way down
  color: (t: number, side: number) => Rgb;
  round?: boolean; // a cord; else a ribbon seen from both sides
  across?: readonly [number, number, number]; // which way a ribbon's breadth lies
  curl?: number; // radians a ribbon turns about itself as it goes down
  drag?: number; // how much of its speed the air takes, 0..1 a step
  weight?: number; // m/s² it falls by
  floor?: number; // it lies on it
}
export interface Strand {
  mesh: THREE.Mesh;
  /** Hangs it from `pin` (in its parent's metres), and moves the rest of it after; `blow` is the air's push, m/s². */
  step(pin: THREE.Vector3, dt: number, blow?: THREE.Vector3, foot?: THREE.Vector3): void;
  /** Where joint `i` is. */
  joint(i: number, out: THREE.Vector3): THREE.Vector3;
  shove(by: (i: number) => readonly [number, number, number]): void;
}
const [A, B, C, N, T, W] = Array.from({ length: 6 }, () => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];

export function strand(o: StrandLook, m: THREE.Material): Strand {
  const { joints: n, long, round = false, curl = 0, drag = 0.03, weight = 9.8 } = o;
  const link = long / n;
  const sides = round ? 5 : 4; // (a ribbon's front pair and its back pair)
  const verts = (n + 1) * sides;
  const [pos, nor, col] = [new Float32Array(verts * 3), new Float32Array(verts * 3), new Float32Array(verts * 3)];
  const index: number[] = [];
  const wide = (t: number): number => (typeof o.wide === 'number' ? o.wide : o.wide(t));
  for (let i = 0; i <= n; i++) for (let k = 0; k < sides; k++) col.set(o.color(i / n, round ? k / sides : k % 2), (i * sides + k) * 3);
  for (let i = 0; i < n; i++) {
    const [a, b] = [i * sides, (i + 1) * sides];
    if (round) for (let k = 0; k < sides; k++) index.push(a + k, a + ((k + 1) % sides), b + k, a + ((k + 1) % sides), b + ((k + 1) % sides), b + k);
    else index.push(a, b, a + 1, a + 1, b, b + 1, a + 2, a + 3, b + 2, a + 3, b + 3, b + 2);
  }
  const g = new THREE.BufferGeometry();
  const [ap, an] = [new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage)];
  g.setAttribute('position', ap);
  g.setAttribute('normal', an);
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(Array.from({ length: verts }, (_, i) => [((i % sides) / sides) * 0.3, (Math.floor(i / sides) * link) / 2]).flat()), 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  const body = mesh(g, m);
  body.frustumCulled = false; // (its points move, and it is small)
  const now = Array.from({ length: n + 1 }, () => new THREE.Vector3());
  const was = Array.from({ length: n + 1 }, () => new THREE.Vector3());
  const side = new THREE.Vector3(...(o.across ?? [1, 0, 0])).normalize();
  let hung = false;
  const draw = (): void => {
    for (let i = 0; i <= n; i++) {
      T.subVectors(now[Math.min(n, i + 1)]!, now[Math.max(0, i - 1)]!).normalize();
      W.copy(side).applyAxisAngle(T, (curl * i) / n);
      W.addScaledVector(T, -W.dot(T)).normalize();
      N.crossVectors(T, W).normalize();
      const r = wide(i / n);
      const p = now[i]!;
      for (let k = 0; k < sides; k++) {
        const v = (i * sides + k) * 3;
        if (round) {
          const a = (k / sides) * Math.PI * 2;
          C.copy(W).multiplyScalar(Math.cos(a)).addScaledVector(N, Math.sin(a));
          pos.set([p.x + C.x * r, p.y + C.y * r, p.z + C.z * r], v);
        } else {
          C.copy(N).multiplyScalar(k < 2 ? 1 : -1);
          const e = k % 2 ? r : -r;
          pos.set([p.x + W.x * e, p.y + W.y * e, p.z + W.z * e], v);
        }
        nor.set([C.x, C.y, C.z], v);
      }
    }
    ap.needsUpdate = true;
    an.needsUpdate = true;
  };
  return {
    mesh: body,
    joint: (i, out) => out.copy(now[Math.min(n, i)]!),
    shove: (by) => now.forEach((_p, i) => { if (i) { const [x, y, z] = by(i); was[i]!.x -= x; was[i]!.y -= y; was[i]!.z -= z; } }),
    step(pin, dt, blow, foot) {
      if (!hung || pin.distanceTo(now[0]!) > 1.6) { // it begins as it would hang
        hung = true;
        for (let i = 0; i <= n; i++) was[i]!.copy(now[i]!.set(pin.x, pin.y - i * link, pin.z));
      }
      const steps = Math.min(4, Math.max(dt > 0 ? 1 : 0, Math.round(dt * 60)));
      A.copy(now[0]!);
      for (let s = 1; s <= steps; s++) {
        now[0]!.lerpVectors(A, pin, s / steps);
        for (let i = 1; i <= n; i++) {
          const [p, q] = [now[i]!, was[i]!];
          B.copy(p);
          const keep = 1 - drag * (0.6 + (0.8 * i) / n);
          p.x += (p.x - q.x) * keep + (blow ? blow.x / 3600 : 0);
          p.y += (p.y - q.y) * keep + ((blow ? blow.y : 0) - weight) / 3600;
          p.z += (p.z - q.z) * keep + (blow ? blow.z / 3600 : 0);
          q.copy(B);
        }
        for (let pass = 0; pass < 7; pass++) {
          if (foot) now[n]!.copy(foot);
          for (let i = 1; i <= n; i++) {
            const [a, b] = [now[i - 1]!, now[i]!];
            C.subVectors(b, a);
            const d = C.length() || 1e-6;
            C.multiplyScalar((d - link) / d);
            if (i === 1) b.sub(C);
            else {
              a.addScaledVector(C, 0.5);
              b.addScaledVector(C, -0.5);
            }
            if (o.floor !== undefined && b.y < o.floor) b.y = o.floor;
          }
        }
      }
      now[0]!.copy(pin);
      if (foot) now[n]!.copy(foot);
      draw();
    },
  };
}

/** A chain or a rope laid from `foot` up to `head` in lengths of `seg`, bowed by `bow` in its middle; what is past its head is drawn in and gone. */
export function hanging(geo: Geo, seg: number, most: number, m: THREE.Material): { root: THREE.Group; lay(foot: THREE.Vector3, head: THREE.Vector3, bow: THREE.Vector3, second?: number): void } {
  const root = new THREE.Group();
  const links = Array.from({ length: most }, () => {
    const b = mesh(geo, m);
    root.add(b);
    return b;
  });
  const up = new THREE.Vector3(0, 1, 0);
  const [p, q, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    root,
    lay(foot, head, bow, second = 0) {
      const long = foot.distanceTo(head) || 1e-3;
      const put = (s: number, out: THREE.Vector3): THREE.Vector3 => {
        const u = s / long;
        return out.lerpVectors(foot, head, u).addScaledVector(bow, u < 1 ? Math.sin(Math.PI * u) + second * Math.sin(Math.PI * 2 * u) : 0);
      };
      links.forEach((b, i) => {
        b.visible = i * seg < long;
        if (!b.visible) return;
        put(i * seg, p);
        put((i + 1) * seg, q);
        d.subVectors(q, p);
        b.position.copy(p);
        b.scale.y = d.length() / seg;
        b.quaternion.setFromUnitVectors(up, d.normalize());
      });
    },
  };
}

const SHADE_VERT = /* glsl */ `
varying vec2 vP;
void main() {
  vP = position.xz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SHADE_FRAG = /* glsl */ `
varying vec2 vP;
uniform float uHalf;
uniform float uSoft;
uniform float uDark;
void main() {
  vec2 q = abs(vP) - (uHalf - uSoft);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float a = uDark * (1.0 - smoothstep(0.0, uSoft * 1.35, d));
  if (a < 0.004) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}`;
/** The dark a thing hung overhead lays on the floor: `half` metres either way, its edge as soft as the thing is high. */
export function shadeUnder(half: number, y: number): { mesh: THREE.Mesh; set(dark: number, soft: number): void; drop(): void } {
  const uniforms = { uHalf: { value: half }, uSoft: { value: 0.5 }, uDark: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms, vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG, transparent: false, depthWrite: false, // (it is blended all the same: render/groundLayers.ts)
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
  const size = half * 2 + 1.4;
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), m);
  patch.position.y = y;
  patch.renderOrder = LAYERS.shadow;
  return {
    mesh: patch,
    set(dark, soft) {
      uniforms.uDark.value = dark;
      uniforms.uSoft.value = soft;
      patch.visible = dark > 0.004;
    },
    drop: () => m.dispose(),
  };
}

const SMEAR_VERT = /* glsl */ `
attribute vec2 aAt;
varying vec2 vAt;
void main() {
  vAt = aAt;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SMEAR_FRAG = /* glsl */ `
varying vec2 vAt;
uniform vec3 uTone;
uniform float uThere;
void main() {
  float edge = smoothstep(0.0, 0.3, vAt.y) * (1.0 - smoothstep(0.78, 1.0, vAt.y));
  float lines = 0.72 + 0.28 * sin(vAt.y * 41.0 + sin(vAt.y * 13.0) * 3.0);
  float a = uThere * (1.0 - vAt.x) * (1.0 - vAt.x) * edge * lines;
  if (a < 0.004) discard;
  gl_FragColor = vec4(uTone, a);
}`;
/** The smear a blade leaves on the air behind it: a part of a ring `span` radians long between `r0` and `r1` metres from the pivot, its head at the blade. */
export function smear(r0: number, r1: number, span: number, tone: Rgb): { mesh: THREE.Mesh; set(there: number, way: number): void; drop(): void } {
  const n = 14;
  const [at, uv, index]: [number[], number[], number[]] = [[], [], []];
  for (let i = 0; i <= n; i++) for (const k of [0, 1]) {
    const [a, r] = [(-span * i) / n, k ? r1 : r0];
    at.push(Math.sin(a) * r, -Math.cos(a) * r, 0);
    uv.push(i / n, k);
  }
  for (let i = 0; i < n; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  const uniforms = { uTone: { value: new THREE.Vector3(...tone) }, uThere: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms, vertexShader: SMEAR_VERT, fragmentShader: SMEAR_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const body = new THREE.Mesh(g, m);
  return {
    mesh: body,
    set(there, way) {
      uniforms.uThere.value = there;
      body.scale.x = way < 0 ? -1 : 1;
      body.visible = there > 0.01;
    },
    drop: () => m.dispose(),
  };
}

/** How far it is from over `at` to the wall along `way`, `up` metres over its floor; `most` where there is none. */
export function toWall(l: LiveTrap, s: TrapStage, at: V3, way: { x: number; z: number }, up: number, most = 4): number {
  const from = { x: at.x, y: at.y + up, z: at.z };
  return most * Math.min(1, raycast(s.g.world, from, { x: from.x + way.x * most, y: from.y, z: from.z + way.z * most }, (c) => c !== l.collider && !c.fall && !c.lightPass));
}

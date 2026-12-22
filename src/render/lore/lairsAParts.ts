/**
 * Parts the rooms of package LairsA's seven lairs share (2026-12-12): a lamp, a censer, a cage or a shackle hung on its chain and
 * swinging, a blot on a floor or a ceiling, a cobweb in a corner, a picture in its frame, a cornice, pipes along a wall, icicles, a
 * heap of bones against a wall's foot. Each is built in a `Frame` of lairsAKit.ts. Render only: geometry.
 */

import * as THREE from 'three';
import { tint } from '../meshKit';
import type { Rgb } from '../palette';
import { BONE, BRASS, GILT, IRON, bx, chain, cone, cy, k, lying, merged, mix, ring, rnd, sp, spike, tube, type Frame, type G, type Loc, type Side } from './lairsAKit';

/** An irregular blot lying flat at `y`, facing up (a stain, a pool, a patch of mould) or down (a stain on a ceiling). */
export function blot(r: number, x: number, y: number, z: number, c: Rgb, seed: number, up = true, rough = 0.35, sx = 1, sz = 1): G {
  const g = new THREE.CircleGeometry(r, 18);
  const p = g.getAttribute('position');
  for (let i = 1; i < p.count; i++) {
    const f = 1 - rough + rough * 2 * rnd(seed, (i - 1) % 18);
    p.setXY(i, p.getX(i) * f, p.getY(i) * f);
  }
  return tint(g.rotateX(up ? -Math.PI / 2 : Math.PI / 2).scale(sx, 1, sz).translate(x, y, z), c);
}

/** A lamp on a chain from the roof, swaying: an iron cap, a shade, its glass lit. The light stands where it hangs at rest. */
export function pendant(F: Frame, x: number, z: number, top: number, drop: number, o: { shade?: Rgb; glass?: Rgb; phase?: number; swing?: number } = {}): void {
  const y = top - drop;
  const m = { pivot: [x, top, z] as const, axis: [0.4, 0, 1] as const, swing: o.swing ?? 0.045, rate: 0.9, phase: o.phase ?? 0 };
  F.mov('trim', m, chain(x, top, z, drop - 0.3), cone(0.26, 0.2, x, y + 0.12, z, o.shade ?? IRON, 8), cy(0.05, 0.05, 0.12, x, y + 0.3, z, IRON, 6));
  F.mov('glow', m, sp(0.1, x, y + 0.08, z, o.glass ?? [0.95, 0.78, 0.48], 1, 1.25, 1, 6));
}

/** A censer on three chains, swinging slow: a brass bowl, its pierced lid, the ember's glow through it. */
export function censer(F: Frame, x: number, z: number, top: number, drop: number, phase: number): void {
  const y = top - drop;
  const m = { pivot: [x, top, z] as const, axis: [1, 0, 0.3] as const, swing: 0.09, rate: 0.7, phase };
  const parts: G[] = [sp(0.2, x, y, z, BRASS, 1, 0.8, 1, 8), cone(0.17, 0.26, x, y + 0.1, z, k(BRASS, 0.8), 8), ring(0.2, 0.02, x, y + 0.06, z, k(BRASS, 1.2), 'y', 10)];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    parts.push(tube([x + Math.sin(a) * 0.19, y + 0.08, z + Math.cos(a) * 0.19], [x, y + 0.7, z], 0.012, IRON, 4));
  }
  F.mov('trim', m, chain(x, top, z, drop - 0.7), ...parts);
  F.mov('glow', m, sp(0.07, x, y + 0.12, z, [0.9, 0.42, 0.16], 1, 0.6, 1, 6));
}

/** A cobweb across a corner under the roof: a fan of threads from the corner out along both walls, and the sag between. */
export function cobweb(F: Frame, x: number, z: number, top: number, sx: 1 | -1, sz: 1 | -1, size: number, seed: number): void {
  const c: Rgb = [0.5, 0.5, 0.48];
  const parts: G[] = [];
  const n = 5;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const [ex, ez] = [x + sx * size * (1 - t), z + sz * size * t];
    parts.push(tube([x + sx * 0.04, top - 0.05, z + sz * 0.04], [ex + sx * 0.03 * 0, top - 0.3 - size * 0.5 * (0.5 + rnd(seed, i)), ez], 0.006, c, 3));
    if (i) for (const f of [0.4, 0.7, 1]) {
      const p = (tt: number): [number, number, number] => {
        const u = (i - 1 + tt) / n;
        return [x + sx * 0.04 + (sx * size * (1 - u) - sx * 0.04) * f, top - 0.05 - (0.25 + size * 0.5 * (0.5 + rnd(seed, i - 1 + Math.round(tt)))) * f * 1.02, z + sz * 0.04 + (sz * size * u - sz * 0.04) * f];
      };
      parts.push(tube(p(0), p(1), 0.005, k(c, 0.9), 3));
    }
  }
  F('faint', merged(parts));
}

/** A picture hung on the wall the frame looks at (`at` along it, `y` its middle): a gilt frame, a dark canvas. */
export function picture(F: Frame, inner: number, at: number, y: number, w: number, h: number, canvas: Rgb, gilt: Rgb = GILT, tilt = 0): void {
  const z = inner - 0.05;
  const t = 0.09;
  const parts = [bx(w + t * 2, t, 0.07, 0, h / 2 + t / 2, 0, gilt), bx(w + t * 2, t, 0.07, 0, -h / 2 - t / 2, 0, gilt), bx(t, h, 0.07, -w / 2 - t / 2, 0, 0, gilt), bx(t, h, 0.07, w / 2 + t / 2, 0, 0, gilt)];
  F('trim', merged(parts).rotateZ(tilt).translate(at, y, z), bx(w, h, 0.03, 0, 0, 0, canvas).rotateZ(tilt).translate(at, y, z + 0.01));
}

/** A stepped cornice round a hall under its roof, and a picture rail below it. */
export function cornice(L: Loc, c: Rgb, rail = true): void {
  for (const s of ['far', 'entry', 'right', 'left'] as Side[]) {
    const F = L.to(s);
    const [w, z] = [L.inner * 2, L.inner];
    F('trim', bx(w, 0.22, 0.34, 0, L.H - 0.11, z - 0.17, c), bx(w, 0.16, 0.2, 0, L.H - 0.3, z - 0.1, k(c, 0.9)), bx(w, 0.1, 0.1, 0, L.H - 0.43, z - 0.05, k(c, 1.08)));
    for (let i = -Math.floor(w / 1.2 / 2); i <= w / 1.2 / 2; i++) F('trim', bx(0.2, 0.2, 0.26, i * 1.2, L.H - 0.56, z - 0.13, k(c, 0.94))); // its modillions
    if (rail && !L.open[s]) F('trim', bx(w, 0.07, 0.06, 0, L.H - 1.5, z - 0.03, k(c, 0.8)));
  }
}

/** A run of pipe along the wall the frame looks at, from `s0` to `s1` at height `y`, `d` off the wall, on brackets; frosted with icicles if asked. */
export function pipeRun(F: Frame, inner: number, s0: number, s1: number, y: number, r: number, c: Rgb, o: { d?: number; frost?: number; seed?: number } = {}): void {
  const z = inner - (o.d ?? 0.25);
  const len = Math.abs(s1 - s0);
  const mid = (s0 + s1) / 2;
  F('wall', lying(r, len, mid, y, z, c, 'x', 8));
  const n = Math.max(1, Math.round(len / 2.4));
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    F('wall', bx(0.06, 0.06, inner - z + 0.02, s, y, (z + inner) / 2, IRON), lying(r * 1.35, 0.08, s + Math.sign(s1 - s0) * (i < n ? 0.12 : -0.12), y, z, k(c, 0.8), 'x', 8)); // (the last on the pipe too, not past its end)
  }
  if (o.frost) {
    const ice: G[] = [];
    const m = Math.round(len * o.frost);
    for (let i = 0; i < m; i++) {
      const s = Math.min(s0, s1) + rnd(o.seed ?? 1, i) * len;
      ice.push(spike(0.035 + 0.03 * rnd(o.seed ?? 1, i + 50), 0.18 + 0.5 * rnd(o.seed ?? 1, i + 90), s, y - r * 0.8, z, k([0.72, 0.86, 0.94], 0.5 + 0.3 * rnd(o.seed ?? 1, i + 7)), 4 + (i % 3)));
    }
    if (ice.length) F('faint', merged(ice));
    F('faint', lying(r * 1.16, len * 0.999, mid, y + r * 0.12, z, k([0.72, 0.86, 0.94], 0.55), 'x', 8)); // the rime along its top
  }
}

/** A valve's handwheel on a pipe, turning a little to and fro. */
export function valve(F: Frame, x: number, y: number, z: number, r: number, phase: number, c: Rgb = [0.5, 0.16, 0.12]): void {
  const parts: G[] = [ring(r, r * 0.14, x, y, z, c, 'z', 12)];
  for (let i = 0; i < 3; i++) parts.push(tube([x - Math.cos((i / 3) * Math.PI) * r, y - Math.sin((i / 3) * Math.PI) * r, z], [x + Math.cos((i / 3) * Math.PI) * r, y + Math.sin((i / 3) * Math.PI) * r, z], r * 0.09, c, 4));
  F.mov('trim', { pivot: [x, y, z], axis: [0, 0, 1], swing: 0.5, rate: 0.35, phase }, ...parts);
  F('wall', lying(r * 0.16, 0.2, x, y, z + 0.08, IRON, 'z', 6));
}

/** Bones heaped at a spot: long bones, ribs, a skull or two. Low: under a knee. */
export function bones(F: Frame, x: number, z: number, r: number, seed: number, skulls = 1, tone: Rgb = BONE): void {
  const parts: G[] = [];
  const n = Math.round(6 + r * 8);
  for (let i = 0; i < n; i++) {
    const [a, d, t] = [rnd(seed, i) * Math.PI * 2, rnd(seed, i + 30) * r, rnd(seed, i + 60) * Math.PI];
    const [px, pz] = [x + Math.cos(a) * d, z + Math.sin(a) * d];
    const len = 0.25 + 0.3 * rnd(seed, i + 90);
    const h = 0.022 + 0.16 * rnd(seed, i + 120) * (1 - d / (r + 0.01)); // one end on the floor, the other propped up on the heap (2026-12-22: some lay on the air)
    parts.push(tube([px - Math.cos(t) * len / 2, 0.022, pz - Math.sin(t) * len / 2], [px + Math.cos(t) * len / 2, h, pz + Math.sin(t) * len / 2], 0.022, k(tone, 0.75 + 0.3 * rnd(seed, i + 5)), 4));
    if (i % 3 === 0) parts.push(sp(0.035, px + Math.cos(t) * len / 2, h, pz + Math.sin(t) * len / 2, tone, 1, 1, 1, 5));
  }
  for (let i = 0; i < skulls; i++) {
    const [a, d] = [rnd(seed, i + 200) * Math.PI * 2, rnd(seed, i + 230) * r * 0.6];
    parts.push(...skull(x + Math.cos(a) * d, 0.1 + 0.02 * rnd(seed, i + 260), z + Math.sin(a) * d, rnd(seed, i + 290) * 6.28, tone));
  }
  F('wall', merged(parts));
}

/** A skull: a cranium, a jaw, two dark sockets; its face toward `yaw`. */
export function skull(x: number, y: number, z: number, yaw: number, tone: Rgb = BONE, s = 1): G[] {
  const dark: Rgb = [0.08, 0.07, 0.07];
  const g = [sp(0.105 * s, 0, 0.03 * s, 0, tone, 0.92, 1, 1.08, 7), bx(0.11 * s, 0.07 * s, 0.09 * s, 0, -0.07 * s, 0.045 * s, k(tone, 0.9)), bx(0.04 * s, 0.045 * s, 0.02, -0.038 * s, 0.02 * s, 0.105 * s, dark), bx(0.04 * s, 0.045 * s, 0.02, 0.038 * s, 0.02 * s, 0.105 * s, dark)];
  return g.map((p) => p.rotateY(yaw).translate(x, y, z));
}

/** A candle on whatever is at (x, y, z): a wax stub and the glow of its flame (a room's own pieces give no light: the kit's sconces light a room). */
export function candle(F: Frame, x: number, y: number, z: number, h: number): void {
  F('wall', cy(0.028, 0.024, h, x, y, z, [0.86, 0.82, 0.68], 6));
  F('glow', sp(0.022, x, y + h + 0.03, z, [1, 0.8, 0.45], 1, 1.7, 1, 5));
}

/** A shackle hung on a wall by its chain, swinging a little: for the wall the frame looks at. */
export function shackle(F: Frame, inner: number, at: number, y: number, len: number, phase: number): void {
  const z = inner - 0.12;
  F('trim', ring(0.07, 0.02, at, y, z + 0.04, IRON, 'z', 8), bx(0.16, 0.16, 0.04, at, y, inner - 0.03, k(IRON, 0.8)));
  F.mov('trim', { pivot: [at, y, z], axis: [0, 0, 1], swing: 0.12, rate: 0.8, phase }, chain(at, y, z, len), ring(0.08, 0.022, at, y - len - 0.06, z, mix(IRON, [0.42, 0.27, 0.2], 0.5), 'z', 8));
}

/** An irregular blot on the wall the frame looks at, its middle (x, y), facing back into the room from `z` (a stain, a crust of nitre, mould, frost). */
export function wallBlot(r: number, x: number, y: number, z: number, c: Rgb, seed: number, rough = 0.35, sx = 1, sy = 1): G {
  const g = new THREE.CircleGeometry(r, 18);
  const p = g.getAttribute('position');
  for (let i = 1; i < p.count; i++) {
    const f = 1 - rough + rough * 2 * rnd(seed, (i - 1) % 18);
    p.setXY(i, p.getX(i) * f, p.getY(i) * f);
  }
  return tint(g.scale(sx, sy, 1).rotateY(Math.PI).translate(x, y, z), c);
}

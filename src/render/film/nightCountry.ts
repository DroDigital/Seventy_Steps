/**
 * What goes by the windows of a train at night (2026-12-26, asked for: "the train shot", its window a blank pane with toy trees; shaders/filmCountry.ts): salt levels under the moon with the woods beyond
 * them. The woods, the trees and the hedge are drawn on long strips, each blurred as far as it goes while a film's shutter is open; the rest is worked out where it is seen. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { COUNTRY_FRAG, COUNTRY_VERT } from '../shaders/filmCountry';

type Rng = () => number;
type Ctx = CanvasRenderingContext2D;

const [WIDE, TALL] = [4096, 512];
const SHUTTER = 1 / 48; // seconds it is open

/** A tree that has lost most of its leaves: its limbs, theirs, and the twigs, lit a little from where the moon is. */
function bare(ctx: Ctx, rng: Rng, x: number, foot: number, tall: number, leaves: number): void {
  const limb = (px: number, py: number, way: number, long: number, thick: number, left: number): void => {
    const bend = (rng() - 0.5) * 0.35;
    const [mx, my] = [px + Math.sin(way) * long * 0.5, py - Math.cos(way) * long * 0.5];
    const [ex, ey] = [mx + Math.sin(way + bend) * long * 0.5, my - Math.cos(way + bend) * long * 0.5];
    ctx.lineWidth = Math.max(0.6, thick);
    ctx.strokeStyle = 'rgba(9,11,15,1)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
    if (thick > 1.4) {
      ctx.lineWidth = thick * 0.3;
      ctx.strokeStyle = 'rgba(54,64,84,.6)';
      ctx.beginPath();
      ctx.moveTo(px - thick * 0.28, py);
      ctx.quadraticCurveTo(mx - thick * 0.26, my, ex - thick * 0.2, ey);
      ctx.stroke();
    }
    if (left <= 0 || long < 2) {
      for (let i = 0; i < 4; i++) {
        if (rng() > leaves) continue;
        ctx.fillStyle = rng() < 0.35 ? 'rgba(40,46,58,.7)' : 'rgba(13,15,18,.85)';
        ctx.beginPath();
        ctx.ellipse(ex + (rng() - 0.5) * tall * 0.05, ey + (rng() - 0.5) * tall * 0.05, tall * 0.011, tall * 0.007, rng() * 3, 0, 7);
        ctx.fill();
      }
      return;
    }
    const n = rng() < 0.35 ? 3 : 2;
    for (let i = 0; i < n; i++) limb(ex, ey, way * 0.86 + (i - (n - 1) / 2) * (0.62 + 0.3 * rng()) + (rng() - 0.5) * 0.3, long * (0.66 + 0.18 * rng()), thick * 0.64, left - 1);
    if (rng() < 0.6) limb(mx, my, way + (rng() < 0.5 ? -1 : 1) * (0.6 + 0.4 * rng()), long * 0.55, thick * 0.42, left - 2);
  };
  limb(x, foot + 2, (rng() - 0.5) * 0.12, tall * 0.27, tall * 0.045, tall > 150 ? 6 : 5);
}

/** A pine: a mast, and its boughs hanging from it, each by itself. */
function pine(ctx: Ctx, rng: Rng, x: number, foot: number, tall: number): void {
  ctx.fillStyle = 'rgba(8,10,13,1)';
  ctx.fillRect(x - tall * 0.012, foot - tall * 0.98, tall * 0.024, tall);
  const slim = 0.15 + 0.07 * rng();
  for (let y = 0.02; y < 0.93; y += 0.018 + 0.012 * rng()) {
    for (const s of [-1, 1]) {
      const reach = tall * slim * (0.06 + y ** 0.85) * (0.62 + 0.6 * rng());
      const [from, hangs] = [foot - tall * (1 - y), reach * (0.24 + 0.3 * y)];
      ctx.fillStyle = s < 0 && rng() < 0.45 ? 'rgba(30,37,49,.95)' : 'rgba(9,12,15,1)';
      ctx.beginPath();
      ctx.moveTo(x, from - tall * 0.016);
      ctx.quadraticCurveTo(x + s * reach * 0.5, from + hangs * 0.2, x + s * reach, from + hangs);
      ctx.lineTo(x + s * reach * 0.78, from + hangs * 1.18);
      ctx.lineTo(x + s * reach * 0.6, from + hangs * 0.86 + tall * 0.02);
      ctx.lineTo(x + s * reach * 0.34, from + hangs * 0.8 + tall * 0.022);
      ctx.lineTo(x, from + tall * 0.03);
      ctx.fill();
    }
  }
}

function brush(ctx: Ctx, rng: Rng, x: number, foot: number, wide: number, tall: number): void {
  for (let i = 0; i < 90; i++) {
    const [px, way] = [x + (rng() - 0.5) * wide, (rng() - 0.5) * 1.3];
    const long = tall * (0.5 + 0.7 * rng()) * (1 - ((px - x) / wide) ** 2 * 2.4);
    ctx.lineWidth = 1 + 2 * rng();
    ctx.strokeStyle = rng() < 0.25 ? 'rgba(38,45,58,.8)' : 'rgba(10,13,16,.95)';
    ctx.beginPath();
    ctx.moveTo(px, foot + 2);
    ctx.quadraticCurveTo(px + Math.sin(way) * long * 0.4, foot - long * 0.6, px + Math.sin(way) * long, foot - Math.cos(way) * long);
    ctx.stroke();
  }
}

/** A strip `long` metres by an eighth of that, `lay`ing what stands on it (twice, so that it comes round again), blurred by the way it goes at `speed`. */
function strip(long: number, speed: number, lay: (ctx: Ctx, x: (metres: number) => number, metre: number, foot: number) => void): THREE.CanvasTexture {
  const metre = WIDE / long;
  const sheet = (): [HTMLCanvasElement, Ctx] => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [WIDE, TALL];
    return [c, c.getContext('2d')!];
  };
  const [sharp, ctx] = sheet();
  ctx.lineCap = 'round';
  for (const turn of [-WIDE, 0, WIDE]) lay(ctx, (m) => m * metre + turn, metre, TALL);
  const [out, to] = sheet();
  const way = speed * SHUTTER * metre;
  const n = Math.max(1, Math.min(24, Math.round(way / 1.5)));
  to.globalCompositeOperation = 'lighter';
  to.globalAlpha = 1 / n;
  for (let i = 0; i < n; i++) for (const turn of [-WIDE, 0, WIDE]) to.drawImage(sharp, turn + ((i + 0.5) / n - 0.5) * way, 0);
  const t = new THREE.CanvasTexture(out);
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 16;
  return t;
}

/** Salt hay, cut on the levels and heaped on a ring of stakes, over the reach of the tide, until the frost bears a sledge: high-shouldered, a little to one side, combed down by the rain, with a pole out of its top. */
function stack(ctx: Ctx, rng: Rng, x: number, foot: number, m: number, size: number): void {
  const [wide, tall, legs, leans] = [1.95 * size * m, 4.5 * size * m, 0.6 * m, (rng() - 0.5) * 0.5 * m];
  ctx.strokeStyle = 'rgba(7,9,12,1)';
  ctx.lineWidth = Math.max(1, 0.15 * m);
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (i / 3.4) * wide * 0.96, foot + 2);
    ctx.lineTo(x + (i / 3.4) * wide * 0.9, foot - legs - 2);
    ctx.stroke();
  }
  /** Its outline on one side (-1, 1), `k` of the way from its foot to its top. */
  const edge = (s: number, k: number): [number, number] => [x + s * wide * (1 + 0.1 * Math.sin(k * 3.1) - 0.02 * Math.sin(k * 17 + s + size * 9)) * (1 - k ** 2.3) ** 0.72 + leans * k * k, foot - legs - k * (tall - legs)];
  ctx.fillStyle = 'rgba(7,9,12,1)';
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) ctx.lineTo(...edge(i < 30 ? -1 : 1, i < 30 ? i / 30 : (60 - i) / 30));
  ctx.fill();
  ctx.lineWidth = Math.max(1, 0.05 * m); // (and what stands off it, and hangs over its edge)
  for (let i = 0; i < 260; i++) {
    const [s, k] = [rng() < 0.5 ? -1 : 1, rng() ** 1.2];
    const [px, py] = edge(s, k);
    const long = (0.14 + 0.24 * rng()) * m;
    ctx.beginPath();
    ctx.moveTo(px - s * 0.1 * m, py - long * 0.5);
    ctx.lineTo(px + s * long * (0.1 + 0.3 * rng()), py + long * 0.8);
    ctx.stroke();
  }
  for (let i = 0; i < 60; i++) {
    const px = (rng() * 2 - 1) * wide;
    ctx.beginPath();
    ctx.moveTo(x + px * 0.97, foot - legs - 3);
    ctx.lineTo(x + px, foot - legs + (0.1 + 0.34 * rng()) * m);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x + leans, foot - tall + 2);
  ctx.lineTo(x + leans * 1.15, foot - tall - 0.6 * m);
  ctx.stroke();
  for (let i = 0; i < 90; i++) { // the moon on the ends of it
    const k = 0.45 + 0.55 * rng();
    const [px, py] = edge(rng() < 0.72 ? -1 : 1, k);
    ctx.strokeStyle = `rgba(98,114,146,${0.25 + 0.5 * rng() * k})`;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + (px < x ? -0.06 : 0.06) * m, py + 0.16 * m);
    ctx.stroke();
  }
}

/** A farm of that country, black before the night: a house with its gambrel end to the line and its one great chimney, a long low ell behind it, a barn, an elm over them, and a light left on. */
function farm(ctx: Ctx, rng: Rng, x: number, foot: number, m: number): void {
  const DARK = 'rgba(7,9,13,1)';
  const shape = (points: readonly (readonly [number, number])[]): void => {
    ctx.fillStyle = DARK;
    ctx.beginPath();
    for (const [i, [dx, dy]] of points.entries()) {
      if (i) ctx.lineTo(x + dx * m, foot - dy * m);
      else ctx.moveTo(x + dx * m, foot - dy * m);
    }
    ctx.fill();
  };
  const moonlit = (from: readonly [number, number], to: readonly [number, number], k = 1): void => {
    ctx.strokeStyle = `rgba(104,120,152,${0.8 * k})`;
    ctx.lineWidth = Math.max(1, 0.075 * m);
    ctx.beginPath();
    ctx.moveTo(x + from[0] * m, foot - from[1] * m);
    ctx.lineTo(x + to[0] * m, foot - to[1] * m);
    ctx.stroke();
  };
  const gambrel = (x0: number, wide: number, wall: number, knee: number, ridge: number): void => {
    const c = x0 + wide / 2;
    shape([[x0, 0], [x0, wall], [x0 - 0.3, wall - 0.1], [x0 + wide * 0.17, knee], [c, ridge], [x0 + wide * 0.83, knee], [x0 + wide + 0.3, wall - 0.1], [x0 + wide, wall], [x0 + wide, 0]]);
    moonlit([x0 - 0.3, wall - 0.1], [x0 + wide * 0.17, knee], 0.7);
    moonlit([x0 + wide * 0.17, knee], [c, ridge]);
  };
  bare(ctx, rng, x + 13.6 * m, foot, 13 * m, 0.5);
  shape([[7.6, 0], [7.6, 2.5], [8.4, 4.1], [14.6, 4.1], [15.5, 2.5], [15.5, 0]]); // the ell
  moonlit([8.4, 4.1], [14.6, 4.1]);
  shape([[10.9, 3.9], [10.9, 5.1], [11.6, 5.1], [11.6, 3.9]]);
  shape([[3.3, 6], [3.3, 9.1], [3.15, 9.1], [3.15, 9.35], [4.75, 9.35], [4.75, 9.1], [4.6, 9.1], [4.6, 6]]); // the chimney
  moonlit([3.15, 9.35], [4.75, 9.35]);
  gambrel(0, 8, 3, 5.7, 7.5);
  gambrel(20, 9.6, 4, 7.4, 9.6); // the barn
  shape([[29.5, 0], [29.5, 3.3], [33.2, 2.1], [33.2, 0]]);
  moonlit([29.5, 3.3], [33.2, 2.1], 0.6);
  const pane = (dx: number, dy: number, w: number, h: number, light: string): void => {
    ctx.fillStyle = light;
    ctx.fillRect(x + dx * m, foot - dy * m, w * m, h * m);
    ctx.fillStyle = 'rgba(24,19,15,1)';
    ctx.fillRect(x + (dx + w / 2 - 0.04) * m, foot - dy * m, 0.08 * m, h * m);
    for (const k of [1 / 3, 2 / 3]) ctx.fillRect(x + dx * m, foot - (dy - h * k + 0.03) * m, w * m, 0.06 * m);
  };
  pane(5.4, 2.4, 0.85, 1.35, 'rgba(255,184,92,1)');
  pane(9.7, 1.9, 0.6, 0.85, 'rgba(196,112,44,1)');
  for (let i = 0; i < 9; i++) brush(ctx, rng, x + (-4 + 40 * rng()) * m, foot, (2 + 3 * rng()) * m, (0.6 + 0.7 * rng()) * m);
}

export interface NightCountry {
  readonly mesh: THREE.Mesh;
  /** How far out of focus it is, 0 to 1. */
  soft: number;
  /** Lays it as it is at `time`: where a tunnel's mouth is (far ahead: none), how light its wall, and a lamp beside the line with how bright it is. */
  tick(time: number, gone: number, mouth: number, wall: number, lamp: readonly [x: number, y: number, z: number, power: number]): void;
  dispose(): void;
}

export function nightCountry(speed: number, moon: readonly [number, number, number], tone: readonly [number, number, number], wallAt: number): NightCountry {
  const far = strip(420, speed, (ctx, x, m, foot) => {
    const rng = createRng(1928);
    for (let i = 0; i < 520; i++) {
      const [at, tall] = [rng() * 420, 7 + 9 * rng() * rng()];
      const open = Math.sin(at * 0.03) + 0.6 * Math.sin(at * 0.071 + 2); // (clearings, through which the hills are seen)
      if (open > 0.9 || (open > 0.5 && rng() < 0.6)) continue;
      pine(ctx, rng, x(at), foot, tall * m);
    }
    for (let i = 0; i < 16; i++) stack(ctx, rng, x(rng() * 420), foot, m, 0.9 + 0.3 * rng());
  });
  const mid = strip(150, speed, (ctx, x, m, foot) => {
    const rng = createRng(1692);
    for (let i = 0; i < 34; i++) {
      const [at, kind, tall] = [rng() * 150, rng(), 5 + 9 * rng()];
      if ((at > 56 && at < 116) || (at > 22 && at < 38)) continue; // (the farm, and open water with hay before it)
      if (kind < 0.5) bare(ctx, rng, x(at), foot, tall * m, 0.35);
      else if (kind < 0.85) pine(ctx, rng, x(at), foot, tall * m * 1.1);
      brush(ctx, rng, x(at + 3 * rng()), foot, (3 + 4 * rng()) * m, (0.8 + rng()) * m);
    }
    farm(ctx, createRng(1690), x(62), foot, m);
    for (const [at, size] of [[101, 1], [107.5, 0.82], [30, 1.05], [143, 0.9]]) stack(ctx, rng, x(at), foot, m, size);
  });
  const near = strip(76, speed, (ctx, x, m, foot) => {
    const rng = createRng(1771);
    for (let i = 0; i < 26; i++) brush(ctx, rng, x(rng() * 76), foot, (2 + 4 * rng()) * m, (0.7 + 1.2 * rng()) * m);
    for (const at of [25, 41, 47]) bare(ctx, rng, x(at), foot, (7 + 2 * rng()) * m, 0.4); // (none of them before the moon in the film's first second and a half: setTrain.ts `beacon`)
  });
  const uniforms = {
    uTime: { value: 0 },
    uGone: { value: 0 },
    uMoon: { value: new THREE.Vector3(...moon).normalize() },
    uMoonTone: { value: new THREE.Vector3(...tone) },
    tFar: { value: far },
    tMid: { value: mid },
    tNear: { value: near },
    uTunnel: { value: new THREE.Vector4(wallAt, -1e3, 0.1, 1) },
    uLamp: { value: new THREE.Vector4(-2.7, 2, 0, 0) },
    uSoft: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: COUNTRY_VERT, fragmentShader: COUNTRY_FRAG, side: THREE.BackSide, depthWrite: false, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10; // (first of all, and under all of it: a pane before it says how far off it is itself, filmPane.ts)
  const country: NightCountry = {
    mesh,
    soft: 0,
    tick(time, gone, mouth, wall, lamp) {
      uniforms.uTime.value = time;
      uniforms.uGone.value = gone;
      uniforms.uTunnel.value.set(wallAt, mouth, wall, 1);
      uniforms.uLamp.value.set(...lamp);
      uniforms.uSoft.value = country.soft;
    },
    dispose() {
      for (const t of [far, mid, near]) t.dispose();
      material.dispose();
    },
  };
  return country;
}

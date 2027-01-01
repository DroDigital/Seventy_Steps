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

/** A farm of that country: a gambrel roof and its chimney, a lean-to, a barn further on, and a light left on under the eaves. */
function farm(ctx: Ctx, x: number, foot: number, m: number): void {
  const block = (x0: number, wide: number, wall: number, roof: number, broken: boolean): void => {
    ctx.fillStyle = 'rgba(17,20,27,1)';
    ctx.fillRect(x + x0 * m, foot - wall * m, wide * m, wall * m + 2);
    ctx.fillStyle = 'rgba(31,38,52,1)';
    const eave = foot - (wall - 0.12) * m;
    ctx.beginPath();
    ctx.moveTo(x + (x0 - 0.35) * m, eave);
    if (broken) ctx.lineTo(x + (x0 + 0.25) * m, eave - roof * 0.62 * m);
    ctx.lineTo(x + (x0 + 1.15) * m, eave - roof * m);
    ctx.lineTo(x + (x0 + wide - 1.15) * m, eave - roof * m);
    if (broken) ctx.lineTo(x + (x0 + wide - 0.25) * m, eave - roof * 0.62 * m);
    ctx.lineTo(x + (x0 + wide + 0.35) * m, eave);
    ctx.fill();
    ctx.strokeStyle = 'rgba(74,88,116,.7)'; // the moon along its ridge
    ctx.lineWidth = Math.max(1, 0.07 * m);
    ctx.beginPath();
    ctx.moveTo(x + (x0 + 1.15) * m, eave - roof * m);
    ctx.lineTo(x + (x0 + wide - 1.15) * m, eave - roof * m);
    ctx.stroke();
  };
  ctx.fillStyle = 'rgba(17,20,27,1)';
  ctx.fillRect(x + 3.2 * m, foot - 8.1 * m, 0.95 * m, 3.4 * m);
  block(0, 8.4, 3.1, 3.7, true);
  block(8.2, 3.4, 2.2, 1.1, false);
  block(17, 11, 3.4, 4.4, true);
  const pane = (dx: number, dy: number, w: number, h: number, light: string): void => {
    ctx.fillStyle = light;
    ctx.fillRect(x + dx * m, foot - dy * m, w * m, h * m);
    ctx.fillStyle = 'rgba(24,19,15,1)';
    ctx.fillRect(x + (dx + w / 2 - 0.04) * m, foot - dy * m, 0.08 * m, h * m);
    ctx.fillRect(x + dx * m, foot - (dy - h / 2 + 0.04) * m, w * m, 0.08 * m);
  };
  pane(5.7, 2.35, 0.9, 1.3, 'rgba(255,184,92,1)');
  pane(9.3, 1.75, 0.6, 0.75, 'rgba(196,112,44,1)');
  for (const [dx, dy] of [[1.2, 2.35], [3.4, 2.35], [2, 5], [5.8, 5]]) pane(dx, dy, 0.85, 1.2, 'rgba(9,11,16,1)');
}

export interface NightCountry {
  readonly mesh: THREE.Mesh;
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
  });
  const mid = strip(150, speed, (ctx, x, m, foot) => {
    const rng = createRng(1692);
    for (let i = 0; i < 34; i++) {
      const [at, kind, tall] = [rng() * 150, rng(), 5 + 9 * rng()];
      if (at > 62 && at < 96) continue;
      if (kind < 0.5) bare(ctx, rng, x(at), foot, tall * m, 0.35);
      else if (kind < 0.85) pine(ctx, rng, x(at), foot, tall * m * 1.1);
      brush(ctx, rng, x(at + 3 * rng()), foot, (3 + 4 * rng()) * m, (0.8 + rng()) * m);
    }
    farm(ctx, x(66), foot, m);
    bare(ctx, rng, x(80.5), foot, 12 * m, 0.5);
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
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: COUNTRY_VERT, fragmentShader: COUNTRY_FRAG, side: THREE.BackSide, depthWrite: false, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10; // (first of all, and under all of it: a pane before it says how far off it is itself, filmPane.ts)
  return {
    mesh,
    tick(time, gone, mouth, wall, lamp) {
      uniforms.uTime.value = time;
      uniforms.uGone.value = gone;
      uniforms.uTunnel.value.set(wallAt, mouth, wall, 1);
      uniforms.uLamp.value.set(...lamp);
    },
    dispose() {
      for (const t of [far, mid, near]) t.dispose();
      material.dispose();
    },
  };
}

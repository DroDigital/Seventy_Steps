/**
 * The clothes of two men of the films in a cloth of their own (2026-12-27, asked for: "fitting HQ cloth texture on his and armitages clothing, websourced", and "the colors should stay the
 * same"): what is wool on them is woven of a real one (data/filmMatter.ts `WOOLS`, tools/film/scans.py), whose threads the shader lays over their page (shaders/playerShade.ts
 * `figureGrain`). So the page need no longer be the cloth: the specks and the folds that were painted on it go, and what stays is the colour all of it had together, a part of the
 * light and dark that lay broad on it, and what is no cloth. Its alpha says how little wool there is. Render only.
 */

import * as THREE from 'three';
import type { FigureSkin } from '../figureSkin';
import type { Rgb } from '../palette';
import { BARE, clothOf, flesh, lightOf, repaint } from './redress';
import { web } from './yoke';

const BROAD = { over: 0.05, rounds: 30 }; // metres what is painted is evened over, along the cloth
const KEPT = { broad: 0.42, dark: 0.55, specks: 0.1, under: 0.62 } as const; // how much is left of what lies broad on it; and of what is finer: of what is darker than `under` of its surroundings (a button, a slit), and of the rest
const FRONT = { wide: 0.085, before: 0.04, from: 0.98, soft: 0.03 }; // a waistcoat, a tie, a shirt: they keep their own colours, and have half of the weave
const LINEN = { tone: [0.78, 0.76, 0.71], light: 0.74, under: 1.51 } as const; // a shirt's: the light that lay on it as it was painted had left it blotches of the colour of skin; as light as that is as light as it is; and a beard begins over it, metres
const LINING = 1.05; // under this height a coat's inside is seen
const SPOT = 7; // texels: a square of the page that is all one cloth, for what is sewn on (cuffs.ts)

/** Which of their clothes a place is of, by the joints it goes with: the coat, or what is under it on the legs. */
const LEGS = /^(leg|knee|foot|toe)/;

/** Weaves what is cloth on somebody. */
export function woollen(skin: FigureSkin | undefined): void {
  if (!skin?.fitted) return;
  const g = skin.mesh.geometry;
  const { width, height, data } = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value.image as { width: number; height: number; data: Uint8Array };
  const cloth = clothOf(skin);
  const clothed = (bare: readonly number[], face: readonly number[]): boolean => face.every((v, k) => bare[k] < 0.5 || cloth(v)); // (a collar was bound to the head, and is cloth)
  const [bones, weights] = [g.getAttribute('aSkinIndex'), g.getAttribute('aSkinWeight')];
  const legs = (v: number): number => [0, 1, 2, 3].reduce((sum, k) => sum + (LEGS.test(skin.names[bones.getComponent(v, k)]) ? weights.getComponent(v, k) : 0), 0);
  const { corners, from, to, long } = web(g);
  const placeOf = new Int32Array(bones.count);
  corners.forEach((its, i) => its.forEach((v) => (placeOf[v] = i)));
  const { smoothstep } = THREE.MathUtils;
  const n = new THREE.Vector3();

  /** How much of a texel is the coat's or the trousers' wool, 0 what is none: skin, linen. */
  const wool = (was: Rgb, x: number, y: number, z: number): number => {
    const [most, least] = [Math.max(...was), Math.min(...was)];
    if (y < 0.09) return 0; // shoes
    if (y > 1.4 && Math.hypot(x, z) < 0.12 && flesh(was)) return 0;
    const pale = smoothstep(lightOf(was), 0.3, 0.42) * smoothstep(least / Math.max(most, 1e-3), 0.62, 0.74) * smoothstep(z, -0.02, 0.03) * smoothstep(y, 1.2, 1.28) * (1 - smoothstep(Math.abs(x), 0.16, 0.2)); // (and what is pale on a sleeve is a crease in the light)
    return 1 - pale;
  };
  const front = (x: number, y: number, z: number): number =>
    (1 - smoothstep(Math.abs(x), FRONT.wide, FRONT.wide + FRONT.soft)) * smoothstep(z, FRONT.before, FRONT.before + FRONT.soft) * smoothstep(y, FRONT.from - FRONT.soft, FRONT.from);
  const lining = (x: number, y: number, z: number): boolean => y < LINING && n.x * x + n.z * z < 0 && Math.hypot(x, z) > 0.06;

  // what was painted about each place, and what a coat and a pair of trousers are like all in all
  const about = new Float64Array(corners.length * 4);
  const all = { coat: [0, 0, 0, 0], legs: [0, 0, 0, 0] };
  repaint(skin, clothed, BARE, (was, x, y, z, way, _, { face, u, v }) => {
    way(n);
    const share = wool(was, x, y, z);
    if (share < 0.5) return null;
    const parts = [u, v, 1 - u - v];
    const leg = face.reduce((sum, c, k) => sum + legs(c) * parts[k], 0) > 0.5;
    face.forEach((c, k) => {
      const w = Math.max(0, parts[k]);
      for (let i = 0; i < 3; i++) about[placeOf[c] * 4 + i] += was[i] * w;
      about[placeOf[c] * 4 + 3] += w;
    });
    if (front(x, y, z) < 0.05 && !lining(x, y, z)) {
      const sum = leg ? all.legs : all.coat;
      was.forEach((c, i) => (sum[i] += c));
      sum[3]++;
    }
    return null;
  });
  const mean = (sum: number[]): Rgb => sum.slice(0, 3).map((c) => c / Math.max(1, sum[3])) as unknown as Rgb;
  const tones = { coat: mean(all.coat), legs: mean(all.legs) };
  // evened along the cloth
  let tone = Float64Array.from({ length: corners.length * 4 }, (_, i) => (i % 4 < 3 ? about[i] / Math.max(1e-6, about[(i >> 2) * 4 + 3]) : Math.min(1, about[i])));
  const near = long.map((far) => Math.exp(-((far / (BROAD.over / 3)) ** 2) / 2));
  for (let round = 0; round < BROAD.rounds; round++) {
    const next = tone.slice();
    for (let i = 0; i < corners.length; i++) {
      let whole = 0.02 + tone[i * 4 + 3];
      for (let k = 0; k < 3; k++) next[i * 4 + k] = tone[i * 4 + k] * whole;
      let most = 0;
      for (let e = from[i]; e < from[i + 1]; e++) {
        const o = to[e] * 4;
        const w = tone[o + 3] * near[e];
        for (let k = 0; k < 3; k++) next[i * 4 + k] += tone[o + k] * w;
        whole += w;
        most = Math.max(most, tone[o + 3]);
      }
      for (let k = 0; k < 3; k++) next[i * 4 + k] /= whole;
      next[i * 4 + 3] = Math.max(tone[i * 4 + 3], 0.5 * most); // (what had no wool of its own takes its neighbours')
    }
    tone = next;
  }
  // a texel with those beside it, or a speck passes for a button
  const softly = (texel: number): number => {
    const [x0, y0] = [texel % width, Math.floor(texel / width)];
    let sum = 0;
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
      const i = (Math.min(height - 1, Math.max(0, y0 + y)) * width + Math.min(width - 1, Math.max(0, x0 + x))) * 4;
      sum += lightOf([data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]) / 9;
    }
    return sum;
  };
  const { image } = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value;
  image.data = (image.data as Uint8Array).map((x, i) => (i % 4 === 3 ? 255 : x)); // (what is not painted here is none: skin, hair)
  repaint(skin, clothed, BARE, (was, x, y, z, way, _, { face, u, v, texel }) => {
    way(n);
    const share = wool(was, x, y, z);
    if (share <= 0) return null;
    const parts = [u, v, 1 - u - v];
    const at = [0, 1, 2].map((k) => face.reduce((sum, c, i) => sum + tone[placeOf[c] * 4 + k] * parts[i], 0)) as unknown as Rgb;
    const leg = smoothstep(face.reduce((sum, c, k) => sum + legs(c) * parts[k], 0), 0.4, 0.6);
    const mine = [0, 1, 2].map((k) => tones.coat[k] + (tones.legs[k] - tones.coat[k]) * leg);
    const [own, broad, fine] = [lightOf(mine as unknown as Rgb), Math.max(0.004, lightOf(at)), softly(texel)];
    const less = fine / broad;
    const light = (broad / own) ** KEPT.broad * Math.min(1.4, less) ** (KEPT.specks + (KEPT.dark - KEPT.specks) * (1 - smoothstep(less, KEPT.under * 0.7, KEPT.under)));
    const inside = lining(x, y, z);
    const keeps = inside ? 1 : front(x, y, z);
    const shirt = keeps * (1 - smoothstep(y, LINEN.under - 0.006, LINEN.under)) * smoothstep(lightOf(was), 0.3, 0.42);
    const fall = Math.min(1.1, lightOf(was) / LINEN.light) ** 0.8;
    const to = mine.map((c, k) => (c * light * (1 - keeps) + (at[k] + (was[k] - at[k]) * 0.8) * keeps) * share + (was[k] + (LINEN.tone[k] * fall - was[k]) * shirt) * (1 - share));
    return [...to, 1 - share * (1 - 0.5 * keeps)];
  });
}

/** A spot of somebody's page that is nothing but sleeve, for what is sewn on it to be painted with: the evenest there is. */
export function sleeveSpot(skin: FigureSkin, side: 'R' | 'L'): [u: number, v: number] {
  const { width, height } = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uMap.value.image as { width: number; height: number };
  const light = new Float32Array(width * height);
  const arm = new RegExp(`^(elbow|fore|arm|upper)\\w*${side}(~\\d)?$`);
  repaint(skin, (shares) => shares.every((s) => s > 0.7), arm, (was, _x, _y, _z, _way, _gloss, { texel }) => {
    light[texel] = Math.max(1e-4, lightOf(was));
    return null;
  });
  let [sum, count] = [0, 0];
  for (const l of light) if (l) [sum, count] = [sum + l, count + 1];
  const mean = sum / Math.max(1, count);
  let [best, where] = [Infinity, 0];
  for (let y = SPOT; y < height - SPOT; y += 2) for (let x = SPOT; x < width - SPOT; x += 2) {
    if (!light[y * width + x]) continue;
    let off = 0;
    for (let j = -SPOT; j <= SPOT && off < best; j++) for (let i = -SPOT; i <= SPOT; i++) {
      const l = light[(y + j) * width + x + i];
      off += l ? Math.abs(l / mean - 1) : 4;
    }
    if (off < best) [best, where] = [off, y * width + x];
  }
  return [((where % width) + 0.5) / width, (Math.floor(where / width) + 0.5) / height];
}

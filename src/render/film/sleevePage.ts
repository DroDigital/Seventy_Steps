/**
 * The insides of the sleeves of the world's people (2026-12-27): the pictures they were modelled after show them with their arms down, so what a sleeve turns to the ribs was painted in
 * its own dark, two to four times as dark as the rest, and somebody who lifts an arm or lies on it shows a black patch. Each sleeve is evened round the arm: where it is darker all about
 * than the lit half of it at that height, it takes that half's colour, and keeps its own threads and creases. Render only.
 */

import * as THREE from 'three';
import type { FigureSkin } from '../figureSkin';
import type { Rgb } from '../palette';
import { lightOf, repaint } from './redress';

const [TALL, ROUND, STEP, LOW] = [64, 32, 0.01, -0.32]; // the sleeve in fields a centimetre high, from so far under the elbow
const LIT = 0.6; // of the fields round the arm at a height, the lightest: they are what the cloth is like
const SPREAD = { up: 2, round: 1.6, tone: 5 }; // fields a texel's surroundings are, and a height's own colour is taken over
const DARKER = [1.12, 1.7] as const; // so many times darker than those: a shade; and nothing that was ever cloth
const DEPTH = 0.9; // it stays a little the darker side

const near = (x: number, wide: number): number => Math.exp(-0.5 * (x / wide) ** 2);

export function unshaded(skin: FigureSkin | undefined): void {
  if (!skin?.fitted) return;
  const p = new THREE.Vector3();
  for (const side of ['R', 'L']) {
    const into = skin.inverseBind[skin.names.indexOf('elbow' + side)];
    const out = side === 'R' ? -1 : 1;
    const arm = new RegExp(`^(elbow|fore|arm|upper)\\w*${side}(~\\d)?$`);
    const wanted = (shares: readonly number[]): boolean => shares.every((s) => s > 0.6);
    const sums = new Float64Array(TALL * ROUND * 4);
    const field = (x: number, y: number, z: number): [number, number] => {
      p.set(x, y, z).applyMatrix4(into);
      return [Math.min(TALL - 1, Math.max(0, (p.y - LOW) / STEP)), (Math.atan2(p.z, out * p.x) / (2 * Math.PI) + 1) * ROUND];
    };
    repaint(skin, wanted, arm, (was, x, y, z) => {
      const [h, a] = field(x, y, z);
      const n = (Math.floor(h) * ROUND + (Math.floor(a) % ROUND)) * 4;
      was.forEach((c, k) => (sums[n + k] += c));
      sums[n + 3]++;
      return null;
    });
    // what is all about each field, and what the lit ones at each height are like
    const about = new Float32Array(TALL * ROUND);
    const own: { light: number; tone: Rgb }[][] = [];
    for (let h = 0; h < TALL; h++) {
      own.push([]);
      for (let a = 0; a < ROUND; a++) {
        const got = [0, 0, 0, 0];
        for (let i = Math.max(0, h - 5); i <= Math.min(TALL - 1, h + 5); i++) for (let j = -4; j <= 4; j++) {
          const n = (i * ROUND + ((a + j + ROUND) % ROUND)) * 4;
          const w = near(i - h, SPREAD.up) * near(j, SPREAD.round);
          for (let k = 0; k < 4; k++) got[k] += sums[n + k] * w;
        }
        if (got[3] < 1e-3) continue;
        const tone: Rgb = [got[0] / got[3], got[1] / got[3], got[2] / got[3]];
        about[h * ROUND + a] = lightOf(tone);
        own[h].push({ light: lightOf(tone), tone });
      }
    }
    const lit = own.map((its) => {
      const best = its.sort((x, y) => y.light - x.light).slice(0, Math.ceil(its.length * (1 - LIT)));
      return best.length ? ([0, 1, 2].map((k) => best.reduce((s, b) => s + b.tone[k], 0) / best.length) as unknown as Rgb) : null;
    });
    const tones = lit.map((_, h) => {
      const sum = [0, 0, 0, 0];
      lit.forEach((t, i) => {
        const w = t ? near(i - h, SPREAD.tone) : 0;
        t?.forEach((c, k) => (sum[k] += c * w));
        sum[3] += w;
      });
      return sum[3] ? ([sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]] as Rgb) : null;
    });
    repaint(skin, wanted, arm, (was, x, y, z) => {
      const [h, a] = field(x, y, z);
      const [i, j] = [Math.floor(h), Math.floor(a - 0.5)];
      const [kh, ka] = [h - i, a - 0.5 - j];
      const at = (r: number, c: number): number => about[Math.min(TALL - 1, r) * ROUND + (((c % ROUND) + ROUND) % ROUND)];
      const low = (at(i, j) * (1 - ka) + at(i, j + 1) * ka) * (1 - kh) + (at(i + 1, j) * (1 - ka) + at(i + 1, j + 1) * ka) * kh;
      const tone = tones[i];
      if (!tone || low <= 0) return null;
      const share = THREE.MathUtils.smoothstep(lightOf(tone) / low, ...DARKER);
      if (share <= 0) return null;
      const thread = Math.min(1.5, Math.max(0.6, lightOf(was) / low)) * DEPTH;
      return was.map((c, k) => c + (tone[k] * thread - c) * share);
    });
  }
}

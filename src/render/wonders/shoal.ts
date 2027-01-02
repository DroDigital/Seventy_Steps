/**
 * A shoal driven up off Innsmouth (2027-01-01; data/waterLives.ts SHOAL; The Shadow over Innsmouth: "the fish are always thick off Innsmouth Harbour"). The sea boils in one place, no wind on it,
 * and it goes along; out of it they come clear, turning over, silver where the moon is, and go in again with a splash. What drives them is not seen. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { SHOAL as S } from '../../data/waterLives';
import { WORLD } from '../../data/tuning';
import { seaHeight } from '../../world/seaSurface';
import { strandAt } from '../../world/terrain';
import { regionAt } from '../../world/worldMap';
import type { GameAudio } from '../audio/gameAudio';
import { lifeModel } from '../models/lifeLoad';
import { createLentKind, leanPose, type LentBody, type LentKind } from '../models/lentBodies';
import { sampleClip } from '../models/modelPose';
import { SEA } from '../sea';
import type { SplashFx } from '../splashFx';
import { worldUniforms } from '../worldMaterial';
import { FLECK, type Flecks } from './flecks';
import type { Wonder } from './wonder';

interface Leap { at: number; from: V3; vx: number; vz: number; up: number; turns: number; size: number; takes: number; body: LentBody; out: boolean }
interface Shoal { x: number; z: number; vx: number; vz: number; wide: number; t: number; lasts: number; leaps: Leap[] }

const TAU = Math.PI * 2;
const GRAVITY = 9.8;
const between = ([lo, hi]: readonly [number, number]): number => lo + (hi - lo) * Math.random();

const SEED = 0x5f0a1;

/** A chance of its own for the `k`th broken place the `n`th time, 0..1. */
const chance = (k: number, n: number): number => hash2(k, n, SEED);

/** Whether the sea at (x, z) is deep enough for them. */
const wet = (x: number, z: number): boolean => {
  if (regionAt(x, z)) return false;
  const bed = strandAt(x, z);
  return !bed || (!bed.face && bed.y < WORLD.seaLevel - S.deep);
};

export function createShoal(scene: THREE.Scene, water: Pick<SplashFx, 'plop' | 'seethe'>, flecks: Pick<Flecks, 'put'>, audio: Pick<GameAudio, 'beast'>): Wonder {
  /** Their body, once it is read: made with the world, so that nothing is built as they are first seen. */
  const made = (): LentKind | undefined => {
    const model = lifeModel('fish');
    return model && createLentKind(scene, model, S.most, { tone: { key: 'life:fish', share: 0.2 }, night: S.night });
  };
  let kind = made();
  let up: Shoal | null = null;
  let wait = between(S.first);
  let next: V3 | null = null; // where it is to come up
  let looked = 0;
  const level = (x: number, z: number): number => WORLD.seaLevel + seaHeight(x, z, worldUniforms.uTime.value as number, SEA.chop.value);

  /** A place off the shore he stands on, ahead of him by choice. */
  const place = (me: V3, ahead: number): V3 | null => {
    for (let k = 0; k < 14; k++) {
      const a = ahead + (Math.random() - 0.5) * (k < 9 ? 1.5 : TAU);
      const d = between(S.off);
      const [x, z] = [me.x + Math.sin(a) * d, me.z + Math.cos(a) * d];
      if ([[0, 0], [3.5, 0], [-3.5, 0], [0, 3.5], [0, -3.5]].every(([i, j]) => wet(x + i!, z + j!))) return { x, y: WORLD.seaLevel, z };
    }
    return null;
  };

  const rise = (at: V3): void => {
    const way = Math.random() * TAU;
    const pace = between(S.goes);
    const lasts = between(S.lasts);
    up = { x: at.x, z: at.z, vx: Math.sin(way) * pace, vz: Math.cos(way) * pace, wide: between(S.wide), t: 0, lasts, leaps: [] };
    for (let t = 0.5; t < lasts - 1; t += 1 / (between(S.leaps) * (0.35 + Math.sin((Math.PI * t) / lasts)))) {
      const [a, r] = [Math.random() * TAU, up.wide * Math.sqrt(Math.random())];
      const go = way + (Math.random() - 0.5) * 2.2;
      const on = between(S.on);
      const v = between(S.up);
      const takes = (2 * v) / GRAVITY;
      if (t + takes >= lasts) continue; // (it would be in the air yet as the sea goes still)
      up.leaps.push({
        at: t, from: { x: at.x + up.vx * t + Math.sin(a) * r, y: 0, z: at.z + up.vz * t + Math.cos(a) * r }, vx: Math.sin(go) * on, vz: Math.cos(go) * on, up: v,
        turns: (Math.random() < 0.5 ? -1 : 1) * S.turns * (0.35 + 0.65 * Math.random()), size: between(S.size), takes, body: kind!.raise(Math.random()), out: false,
      });
    }
  };

  const leap = (l: Leap, t: number, dt: number, time: number): void => {
    const k = kind!;
    const s = t - l.at;
    const through = s / l.takes;
    if (!l.out) {
      l.out = true;
      l.from.y = level(l.from.x, l.from.z);
      water.plop(l.from, 0.16 * l.size, 0);
    }
    const [x, y, z] = [l.from.x + l.vx * s, l.from.y + l.up * s - 0.5 * GRAVITY * s * s, l.from.z + l.vz * s];
    const over = l.turns * TAU * through * (0.4 + 0.6 * through);
    const flash = Math.max(0, Math.cos(over * 2 + l.at * 7)) ** 6; // (either side of it as it comes round)
    if (flash > 0.05 && y > l.from.y + 0.08) flecks.put(FLECK.pip, x, y, z, S.glint.half * l.size, S.glint.rgb, S.glint.strong * flash, l.at % 1);
    const clip = k.model.clips.get('leap')!;
    sampleClip(clip, Math.min(clip.frames, through * clip.frames), k.pose);
    leanPose(k.pose, Math.atan2(l.up - GRAVITY * s, Math.hypot(l.vx, l.vz)) * 0.92, over);
    k.put(l.body, { x, y, z, yaw: Math.atan2(l.vx, l.vz), scale: l.size }, 1, dt, time);
  };

  return {
    names: ['shoal'],
    regions: [S.region],
    heard: ['fish'],
    places: () => (up ? [{ x: up.x, y: WORLD.seaLevel, z: up.z }] : next ? [next] : []),
    call: () => void (wait = 0),
    update(f, here) {
      if (!here) {
        if (up) kind?.clear();
        [up, next] = [null, null];
        return;
      }
      if (!(kind ??= made())) return;
      if (!up) {
        if ((looked -= f.dt) <= 0) {
          looked = 0.5;
          const off = next ? Math.hypot(next.x - f.seen.me.x, next.z - f.seen.me.z) : Infinity;
          if (off > S.off[1] + 8 || off < S.off[0] * 0.6) next = place(f.seen.me, f.ahead);
        }
        if (!next || f.seen.peace < 0.5) return;
        if ((wait -= f.dt) > 0) return;
        rise(next);
      }
      const u = up!;
      u.t += f.dt;
      u.x += u.vx * f.dt;
      u.z += u.vz * f.dt;
      const hard = Math.sin(Math.PI * Math.min(1, u.t / u.lasts)) ** 0.6;
      if (f.dt > 0) water.seethe({ x: u.x, y: level(u.x, u.z), z: u.z }, u.wide * (0.6 + 0.4 * hard), hard, f.dt);
      for (let k = 0; k < S.broken.spots; k++) { // the sea over them, broken: here and there, and never in one place long
        const lasts = S.broken.each[0] + (S.broken.each[1] - S.broken.each[0]) * chance(k, 0);
        const n = u.t / lasts + chance(k, 1);
        const [a, r] = [chance(k, Math.floor(n)) * TAU, u.wide * chance(k + 31, Math.floor(n)) ** 0.6];
        const [x, z] = [u.x + Math.sin(a) * r, u.z + Math.cos(a) * r * 0.8];
        const half = S.broken.half[0] + (S.broken.half[1] - S.broken.half[0]) * chance(k + 7, Math.floor(n));
        flecks.put(FLECK.sheen, x, level(x, z) + 0.05, z, half, S.broken.rgb, S.broken.strong * hard * Math.sin(Math.PI * (n % 1)), chance(k, 3));
      }
      kind.begin(new THREE.Vector3(f.eye.x, f.eye.y, f.eye.z));
      for (const l of u.leaps) {
        if (u.t < l.at || u.t > l.at + l.takes) continue;
        leap(l, u.t, f.dt, f.time);
        if (u.t + f.dt <= l.at + l.takes) continue;
        const end = { x: l.from.x + l.vx * l.takes, z: l.from.z + l.vz * l.takes };
        const wet = { ...end, y: level(end.x, end.z) };
        water.plop(wet, 0.34 * l.size, l.size > S.loud ? 0.4 : 0);
        if (l.size > S.loud) audio.beast('fish', 'go', wet, S.heard); // (the great ones are heard as they fall back; the rest are the water's own boiling)
      }
      kind.finish();
      if (u.t >= u.lasts) {
        kind.clear();
        [up, next, wait] = [null, null, between(S.every)];
      }
    },
  };
}

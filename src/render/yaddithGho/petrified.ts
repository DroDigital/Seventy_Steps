/**
 * Those he has looked at (2026-12-22): the people of K'naa, who were sent up the mountain to him, and T'yog, who went of his own accord,
 * left as the look left them: "cast in a peculiar crouching posture. The face, half shielded by claw-like hands, had its under jaw thrust
 * far forward" ("Out of the Aeons"). Bodies of stone (sculpt.ts), rags of cloth turned with them; five postures, each skinned once.
 */

import { fbm } from '../../core/noise';
import { hash2 } from '../../core/rng';
import { finish } from '../../core/slicer';
import type { V3 } from '../../core/geom';
import type { Vec3 } from '../../data/tuning';
import { CRYPT } from '../../data/yaddithGho';
import { blend, times, v, type Stonework } from './mason';
import { bone, egg, joined, skinning, type At, type Field, type Skin } from './sculpt';

export const POSTURES = ['crouch', 'kneel', 'recoil', 'fallen', 'tyog'] as const;
export type Posture = (typeof POSTURES)[number];

interface Joints {
  hip: At;
  chest: At;
  neck: At;
  head: At;
  jaw: At; // where the under jaw is thrust
  /** Left (+x), then right. */
  knee: [At, At];
  foot: [At, At];
  elbow: [At, At];
  hand: [At, At];
  /** Which way the fingers reach from the hand. */
  reach: [At, At];
  robe?: number; // how far down their cloth hangs, metres over the floor
}

const BODY: Record<Posture, Joints> = {
  crouch: { hip: [0, 0.27, -0.16], chest: [0, 0.6, 0.02], neck: [0, 0.76, 0.1], head: [0, 0.87, 0.2], jaw: [0, 0.79, 0.33], knee: [[0.2, 0.5, 0.26], [-0.19, 0.47, 0.28]], foot: [[0.17, 0.05, 0.1], [-0.18, 0.05, 0.14]], elbow: [[0.27, 0.6, 0.31], [-0.28, 0.63, 0.29]], hand: [[0.1, 0.83, 0.41], [-0.09, 0.9, 0.4]], reach: [[-0.05, 0.13, -0.03], [0.05, 0.12, -0.02]] },
  kneel: { hip: [0, 0.36, -0.12], chest: [0.02, 0.76, -0.1], neck: [0.03, 0.96, -0.09], head: [0.05, 1.08, -0.02], jaw: [0.06, 1.01, 0.12], knee: [[0.17, 0.09, 0.2], [-0.16, 0.09, 0.22]], foot: [[0.15, 0.07, -0.28], [-0.15, 0.07, -0.27]], elbow: [[0.33, 0.86, 0.14], [-0.31, 0.92, 0.16]], hand: [[0.16, 1.12, 0.27], [-0.11, 1.2, 0.25]], reach: [[-0.06, 0.13, -0.03], [0.06, 0.12, -0.03]], robe: 0.1 },
  recoil: { hip: [0, 0.86, -0.08], chest: [-0.04, 1.22, -0.2], neck: [-0.06, 1.4, -0.25], head: [-0.08, 1.52, -0.2], jaw: [-0.07, 1.44, -0.07], knee: [[0.17, 0.48, 0.12], [-0.15, 0.45, -0.1]], foot: [[0.17, 0.05, 0.16], [-0.2, 0.05, -0.36]], elbow: [[0.3, 1.24, 0.08], [-0.36, 1.32, 0.02]], hand: [[0.06, 1.46, 0.12], [-0.2, 1.56, 0.12]], reach: [[-0.11, 0.08, 0.0], [0.06, 0.13, -0.03]], robe: 0.42 },
  fallen: { hip: [0, 0.13, 0.02], chest: [-0.03, 0.47, -0.2], neck: [-0.04, 0.65, -0.25], head: [-0.03, 0.78, -0.22], jaw: [-0.02, 0.71, -0.09], knee: [[0.17, 0.44, 0.34], [-0.15, 0.2, 0.42]], foot: [[0.16, 0.05, 0.56], [-0.24, 0.06, 0.8]], elbow: [[0.3, 0.28, -0.36], [-0.3, 0.66, 0.02]], hand: [[0.34, 0.04, -0.42], [-0.12, 0.85, 0.1]], reach: [[0.04, -0.01, -0.1], [0.06, 0.12, -0.02]] }, // gone back on one hand, an arm flung up
  tyog: { hip: [0, 0.27, -0.16], chest: [0, 0.6, 0.0], neck: [0, 0.77, 0.08], head: [0, 0.89, 0.17], jaw: [0.01, 0.79, 0.31], knee: [[0.21, 0.5, 0.24], [-0.21, 0.5, 0.24]], foot: [[0.16, 0.05, 0.06], [-0.16, 0.05, 0.08]], elbow: [[0.29, 0.5, 0.2], [-0.28, 0.66, 0.27]], hand: [[0.05, 0.47, 0.34], [-0.07, 0.88, 0.38]], reach: [[-0.12, 0.02, 0.03], [0.07, 0.13, -0.02]] },
};

/** The stick man fleshed: lean, dried bodies. */
function bodyOf(p: Posture): Field {
  const j = BODY[p];
  const parts: Field[] = [
    bone(j.hip, j.chest, 0.115, 0.135),
    egg([j.chest[0], j.chest[1] + 0.02, j.chest[2]], [0.185, 0.15, 0.125]),
    bone(j.chest, j.neck, 0.1, 0.055),
    bone(j.neck, j.head, 0.055, 0.06),
    egg(j.head, [0.085, 0.112, 0.105]),
    bone([j.head[0], j.head[1] - 0.05, j.head[2] + 0.03], j.jaw, 0.052, 0.032),
  ];
  for (const s of [0, 1] as const) {
    const f = s ? -1 : 1;
    const shoulder: At = [j.chest[0] + f * 0.17, j.chest[1] + 0.08, j.chest[2] + 0.01];
    const socket: At = [j.hip[0] + f * 0.09, j.hip[1], j.hip[2] + 0.01];
    parts.push(bone(socket, j.knee[s], 0.088, 0.055), bone(j.knee[s], j.foot[s], 0.055, 0.036), bone(j.foot[s], p === 'fallen' ? [j.foot[s][0], 0.17, j.foot[s][2] + 0.05] : [j.foot[s][0], 0.035, j.foot[s][2] + 0.13], 0.04, 0.028));
    parts.push(bone(shoulder, j.elbow[s], 0.054, 0.038), bone(j.elbow[s], j.hand[s], 0.037, 0.026));
    const [h, r] = [j.hand[s], j.reach[s]];
    const across: At = [Math.abs(r[1]) > Math.abs(r[0]) ? 0.03 : 0.006, Math.abs(r[1]) > Math.abs(r[0]) ? 0.004 : 0.03, 0.004];
    for (const k of [-1, 0, 1]) { // the fingers, hooked
      const knuckle: At = [h[0] + r[0] * 0.5 + across[0] * k * 1.1, h[1] + r[1] * 0.5 + across[1] * k * 1.1, h[2] + r[2] * 0.5 + 0.018];
      parts.push(bone(h, knuckle, 0.024, 0.015), bone(knuckle, [h[0] + r[0] + across[0] * k * 1.5, h[1] + r[1] + across[1] * k * 1.5, h[2] + r[2] - 0.03], 0.015, 0.009));
    }
  }
  if (p === 'tyog') parts.push(bone([-0.2, 0.42, 0.33], [0.18, 0.5, 0.37], 0.05)); // the cylinder with the scroll in it
  const body = joined(0.055, ...parts);
  const low = j.robe;
  if (low === undefined) return body;
  const cloth: Field = (x, y, z) => { // what they wore, hanging from the waist in stiff folds
    const down = (j.hip[1] + 0.12 - y) / (j.hip[1] + 0.12 - low);
    const turn = Math.atan2(x - j.hip[0], z - j.hip[2]);
    const r = 0.15 + 0.2 * Math.max(0, down) + 0.026 * Math.sin(turn * 7 + down * 2) * Math.max(0, down);
    const mid = p === 'recoil' ? -0.05 * down : 0.05 * down;
    return Math.max(Math.hypot(x - j.hip[0], z - j.hip[2] - mid) - r, down - 1 - 0.12 * Math.sin(turn * 3 + 1) - 0.07 * Math.sin(turn * 8), -down) * 0.8;
  };
  return joined(0.05, body, cloth);
}

const skins = new Map<Posture, Skin>();
const { stone } = CRYPT;

const CELL = 0.06; // metres: how finely they are cut

/** The skin of a posture, made once, a layer at a time. */
export function* cutPosture(p: Posture): Generator<void, Skin> {
  const made = skins.get(p);
  if (made) return made;
  const f = bodyOf(p);
  const rough: Field = (x, y, z) => f(x, y, z) + (fbm(x * 13 + 40, y * 13 + z * 9 + 40, 5, 2) - 0.5) * 0.024;
  const skin = yield* skinning(rough, [-0.52, -0.06, -0.62], [0.52, p === 'recoil' ? 1.8 : p === 'kneel' ? 1.5 : 1.12, p === 'fallen' ? 0.98 : 0.72], CELL);
  skins.set(p, skin);
  return skin;
}

/** Which posture a piece of the hall's set has: T'yog his own, the others one by where they are. */
export const postureOf = (p: { x: number; z: number; set?: { id: string } }): Posture => (p.set?.id === 'tyog' ? 'tyog' : POSTURES[Math.floor(hash2(Math.round(p.x * 4), Math.round(p.z * 4), 1935) * (POSTURES.length - 1))]);

/** Sets one of them at `at`, turned to `yaw`, `size` times a person. */
export function setPetrified(w: Stonework, p: Posture, at: V3, yaw: number, size: number, tone: Vec3): void {
  const s = finish(cutPosture(p));
  const [sin, cos] = [Math.sin(yaw) * size, Math.cos(yaw) * size];
  const put = (q: V3): V3 => v(at.x + q.x * cos + q.z * sin, at.y + q.y * size, at.z - q.x * sin + q.z * cos);
  const pts = s.at.map(put);
  const turned = s.normal.map((n): V3 => v((n.x * cos + n.z * sin) / size, n.y, (-n.x * sin + n.z * cos) / size));
  const tones = s.at.map((q, i): Vec3 => {
    const lit = times(tone, (0.42 + 0.58 * s.open[i]) * (0.9 + 0.2 * fbm(q.x * 9 + 20, q.y * 9 + q.z * 7 + 20, 11, 2)));
    const up = Math.max(0, s.normal[i].y - 0.35);
    return blend(lit, stone.ash, Math.min(0.55, up * 0.8));
  });
  for (const q of s.quads) w.face(q.map((i) => pts[i]), q.map((i) => tones[i]), undefined, q.map((i) => turned[i]));
}

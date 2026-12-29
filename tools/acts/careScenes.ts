/**
 * The scenes of the light table for two bodies (tools/care_sheet.mjs): who is there, what stands about them, and a script that says at each step what the systems would say
 * (docs/IN_YOUR_CARE.md 3 and 4). Nothing here is in the game. Development only.
 */

import * as THREE from 'three';
import type { Entity } from '../../src/core/ecs';
import { careBeat, dropHand, endBeat, holdHand } from '../../src/systems/careBeat';
import type { Game } from '../../src/systems/components';
import type { Rgb } from './raster';

export interface Solid {
  geometry: THREE.BufferGeometry;
  colour: Rgb;
}
export interface CareStage {
  g: Game;
  ids: Record<string, Entity>;
  t: number;
  dt: number;
  place(name: string, at: readonly [x: number, z: number, yaw: number]): void;
  of(name: string): { pos: { x: number; y: number; z: number }; yaw: number };
  play(name: string, clip: string, frame: number): void;
}
export interface CareScene {
  care: string; // who is in care
  cast: Record<string, { is?: string; beast?: string; at: readonly [x: number, z: number, yaw: number] }>;
  solids?: Solid[];
  ground?: (x: number, z: number) => number;
  origin?: { x: number; y: number; z: number };
  look?: readonly [number, number, number]; // the middle of the views
  follows?: boolean; // ...or whoever is in care, or `middle`
  middle?: string;
  pitch?: number;
  script(s: CareStage): void;
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number, colour: Rgb): Solid => ({ geometry: new THREE.BoxGeometry(w, h, d).translate(x, y, z), colour });
/** Says beats at their seconds. */
const beats = (who: string, rows: readonly (readonly [t: number, is: string | null, withWhom?: string])[]) => (s: CareStage): void => {
  const now = [...rows].reverse().find(([t]) => s.t >= t);
  if (!now) return;
  if (now[1] === null) endBeat(s.g, s.ids[who]!);
  else careBeat(s.g, s.ids[who]!, now[1], now[2] ? s.ids[now[2]] : undefined);
};
/** The hand held out between those seconds. */
const hands = (rows: readonly (readonly [from: number, to: number, kind: 'hand' | 'arm'])[]) => (s: CareStage): void => {
  const now = rows.find(([a, b]) => s.t >= a && s.t < b);
  if (now) holdHand(s.g, s.g.player.id, now[2]);
  else dropHand(s.g);
};
const both = (...all: ((s: CareStage) => void)[]) => (s: CareStage): void => all.forEach((f) => f(s));
const H = Math.PI;

export const SCENES: Readonly<Record<string, () => CareScene>> = {
  /** Zadok alone, through his whole night. */
  zadok: () => ({
    care: 'zadok', look: [0, 0.6, -0.2],
    cast: { zadok: { is: 'zadok', at: [0, 0, 0] } },
    script: beats('zadok', [[0.5, 'sits'], [7, 'lies'], [18, 'sits_up'], [24, 'lies'], [34, 'wakes'], [42, 'laughs'], [48, 'whistle'], [56, null]]),
  }),
  hand_stand: () => ({
    care: 'zadok', look: [0, 0.9, 0.5], cast: { zadok: { is: 'zadok', at: [0, 0, 0] }, me: { at: [0.1, 1.2, H] } },
    script: hands([[1, 3.2, 'hand'], [6, 7.1, 'arm']]),
  }),
  hand_sit: () => ({
    care: 'zadok', look: [0, 0.6, 0.4], cast: { zadok: { is: 'zadok', at: [0, 0, 0] }, me: { at: [0.7, 0.95, H + 0.65] } },
    script: both(beats('zadok', [[0, 'sits']]), hands([[6, 8.2, 'hand'], [12, 13.1, 'arm']])),
  }),
  hand_lie: () => ({
    care: 'zadok', look: [0, 0.5, 0.1], cast: { zadok: { is: 'zadok', at: [0, 0, 0] }, me: { at: [-0.95, -0.35, H / 2] } },
    script: both(beats('zadok', [[0, 'lies']]), hands([[8, 10.2, 'hand']])),
  }),
  /** He sleeps, and one of the six bends over him: the grip, and once more, and then two of them have him by the heels, to the bollard; let go; and one picks up his cap. */
  taken: () => ({
    care: 'zadok', look: [0.4, 0.5, 0.3], cast: { zadok: { is: 'zadok', at: [0, 0, 0] }, one: { beast: 'innsmouth_hybrid', at: [0.8, 0.74, -H / 2] }, two: { beast: 'innsmouth_hybrid', at: [1.9, 2.4, -H * 0.8] } },
    solids: [{ geometry: new THREE.CylinderGeometry(0.13, 0.15, 0.62, 10).translate(-0.0, 0.31, 3.35), colour: [0.25, 0.25, 0.28] }], follows: true,
    script: (s) => {
      const T = { grip: 2, haul: 6, hang: 8.4, freed: 14 };
      const f = (from: number): number => Math.round((s.t - from) * 60);
      const say = beats('zadok', [[0, 'lies'], [T.grip, 'hands', 'one'], [T.haul, 'hauled', 'one'], [T.hang, 'hangs', 'one'], [T.freed, 'freed']]);
      if (s.t < T.haul) {
        say(s);
        const at = f(T.grip) + 72;
        s.play('one', at >= 0 && at <= 100 ? 'hybrid_take_hold' : 'idle', at >= 0 && at <= 100 ? at : f(0));
        s.play('two', 'idle', f(0));
        return;
      }
      if (s.t >= T.freed) {
        say(s);
        s.play('one', f(T.freed) < 130 ? 'hybrid_hat' : 'idle', f(T.freed));
        s.play('two', 'idle', f(T.freed));
        return;
      }
      const hangs = s.t >= T.hang;
      const z = Math.min(1.68, (s.t - T.haul) * 0.7) + (hangs ? 2.12 : 0);
      careBeat(s.g, s.ids.zadok!, hangs ? 'hangs' : 'hauled', s.ids.one, false, s.ids.two);
      const yaw = hangs ? H : 0;
      s.place('zadok', [0, hangs ? 3.8 : z, yaw]);
      const base = hangs ? 3.8 : z;
      s.place('one', [0, base + 1.15, H]);
      s.place('two', [0.72, base + 1.06, H + Math.atan2(0.72, 1.06)]);
      for (const who of ['one', 'two']) s.play(who, hangs ? 'hybrid_heave' : 'hybrid_haul', hangs ? f(T.hang) % 102 : (f(T.haul) + (who === 'two' ? 0 : 0)) % 60);
    },
  }),
  /** ...as he stands. */
  hybrid_idle: () => ({
    care: 'zadok', look: [0, 0.9, 0.2], cast: { zadok: { is: 'zadok', at: [0, -30, 0] }, six: { beast: 'innsmouth_hybrid', at: [0, 0, 0] } },
    script: (s) => s.play('six', 'idle', Math.round(s.t * 60)),
  }),
  /** One of the six alone, at each of his four clips one after the other. */
  hybrid: () => ({
    care: 'zadok', look: [0, 0.9, 0.2], cast: { zadok: { is: 'zadok', at: [0, -30, 0] }, six: { beast: 'innsmouth_hybrid', at: [0, 0, 0] } },
    script: (s) => {
      const f = Math.round(s.t * 60);
      const rows = [['hybrid_take_hold', 100], ['hybrid_haul', 120], ['hybrid_heave', 204], ['hybrid_hat', 130]] as const;
      let from = 0;
      for (const [clip, long] of rows) {
        if (f < from + long) return s.play('six', clip, f - from);
        from += long;
      }
      s.play('six', 'idle', f - from);
    },
  }),
};

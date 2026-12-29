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
  /** The man at the shore end: he comes, takes his hat off, asks, puts it on, and goes. */
  civil: () => ({
    care: 'civil', look: [0, 0.95, 0], follows: true, cast: { civil: { is: 'civil_man', at: [0, -4, 0] }, me: { at: [0.5, 3, H] } },
    script: (s) => {
      const walk = (z: number, to: number, from: number): number => z + Math.sign(to - z) * Math.min(Math.abs(to - z), Math.max(0, s.t - from) * 1.35);
      if (s.t < 13.4) s.place('civil', [0, walk(-4, 0, 0), 0]);
      else if (s.t > 15.6) s.place('civil', [0, walk(0, -6, 16.2), H * Math.min(1, (s.t - 15.6) / 1.2)]);
      if (s.t < 2.97) endBeat(s.g, s.ids.civil!);
      else careBeat(s.g, s.ids.civil!, s.t < 13.2 ? 'stands' : 'hat_on');
    },
  }),
  hand_stand: () => ({
    care: 'zadok', look: [0, 0.9, 0.5], cast: { zadok: { is: 'zadok', at: [0, 0, 0] }, me: { at: [0.1, 1.2, H] } },
    script: hands([[1, 3.2, 'hand'], [6, 7.1, 'arm']]),
  }),
  hand_sit: () => ({
    care: 'zadok', look: [0, 0.6, 0.4], cast: { zadok: { is: 'zadok', at: [0, 0, 0] }, me: { at: [0.7, 0.95, H + 0.65] } },
    script: both(beats('zadok', [[0, 'sits']]), hands([[6, 8.2, 'hand'], [12, 13.7, 'arm']])),
  }),
  hand_lie: () => ({
    care: 'zadok', look: [0, 0.5, 0.1], cast: { zadok: { is: 'zadok', at: [0, 0, 0] }, me: { at: [-0.95, -0.35, H / 2] } },
    script: both(beats('zadok', [[0, 'lies']]), hands([[8, 10.2, 'hand']])),
  }),
  /** One of them has had enough: his cap. */
  hat: () => ({
    care: 'one', look: [0, 0.9, 0.1], cast: { one: { beast: 'innsmouth_hybrid', at: [0, 0, 0] } }, script: (s) => s.play('one', 'hybrid_hat', Math.min(130, s.t * 60)),
  }),
  /** He sleeps, and one of the six bends over him: the grip, and once more, and then two of them have him by the heels, to the bollard; let go; and one picks up his cap. */
  taken: () => {
    const T = { grip: 7.5, haul: 11.5, hang: 13.9, freed: 20 };
    const end = 1.68; // metres he is hauled
    return {
      care: 'zadok', look: [0, 0.4, 0.3], follows: true,
      cast: { zadok: { is: 'zadok', at: [0, 0, 0] }, one: { beast: 'innsmouth_hybrid', at: [0.8, 0.74, -H / 2] }, two: { beast: 'innsmouth_hybrid', at: [1.9, 2.4, -H * 0.8] } },
      solids: [{ geometry: new THREE.CylinderGeometry(0.13, 0.15, 0.62, 12).translate(-0.5, 0.31, end - 0.45), colour: [0.5, 0.5, 0.55] }],
      script: (s) => {
        const f = (from: number): number => Math.round((s.t - from) * 60);
        if (s.t < T.haul || s.t >= T.freed) {
          beats('zadok', [[0, 'lies'], [T.grip, 'hands', 'one'], [T.freed, 'freed'], [T.freed + 4, null]])(s);
          const [clip, at] = s.t >= T.freed ? ['hybrid_hat', f(T.freed) - 20] as const : ['hybrid_take_hold', f(T.grip) + 72] as const;
          const plays = at >= 0 && at <= (clip === 'hybrid_hat' ? 130 : 100);
          s.play('one', plays ? clip : 'idle', plays ? at : f(0));
          s.play('two', 'idle', f(0));
          return;
        }
        const hangs = s.t >= T.hang;
        const z = Math.min(end, (s.t - T.haul) * 0.7);
        const x = hangs ? -0.5 * (1 - Math.exp(-5 * (s.t - T.hang))) : 0;
        careBeat(s.g, s.ids.zadok!, hangs ? 'hangs' : 'hauled', s.ids.one, false, s.ids.two);
        s.place('zadok', [x, z, hangs ? H : 0]);
        s.place('one', [x, z + 1.15, H]);
        s.place('two', [x + 0.72, z + 1.06, H + Math.atan2(0.72, 1.06)]);
        for (const who of ['one', 'two']) s.play(who, hangs ? 'hybrid_heave' : 'hybrid_haul', hangs ? f(T.hang) % 102 : f(T.haul) % 60);
      },
    };
  },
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

  /** The surveyor on the way: comes, slows, goes back; the well is behind them. */
  walks: () => ({
    care: 'surveyor', follows: true, look: [0, 0.95, 0],
    cast: { surveyor: { is: 'surveyor', at: [0, 0, 0] }, me: { at: [-0.9, 0.5, 0] } },
    script: (s) => {
      const { t } = s;
      const way = (a: number, b: number): number => Math.min(Math.max(t - a, 0), b - a);
      // up the slope at a walk; the pace runs out over two seconds from the ninth on; round, and back
      const out = 1.5 * way(0.5, 9) + (t > 9 ? 1.5 * (way(9, 11) - way(9, 11) ** 2 / 4) : 0);
      const back = 1.15 * way(13, 30);
      const round = Math.PI * Math.min(1, way(12.4, 13.6) / 1.2);
      s.place('surveyor', [0, out - back, round]);
      s.place('me', [-0.95, out + 0.35, 0]);
      const well = { x: 1.5, z: -9 };
      careBeat(s.g, s.ids.surveyor!, t < 9 ? 'comes' : t < 12.4 ? 'slows' : 'goes_back', well);
    },
  }),
  /** At his side in the orchard: he argues, a word reaches him, and he goes. */
  orchard: () => ({
    care: 'surveyor', look: [0, 0.95, 0.3], cast: { surveyor: { is: 'surveyor', at: [0, 0, 0] }, me: { at: [-0.5, 1.5, H - 0.3] } },
    script: beats('surveyor', [[0.5, 'argues'], [14, 'word'], [19, null], [20.5, 'argues'], [26, 'good_lord', 'me'], [27.7, null]]),
  }),
  /** Good Lord, is that the time: he makes for the lamp so fast that one must hurry, and goes in at the door sideways. */
  home: () => ({
    care: 'surveyor', follows: true, look: [0, 0.95, 0.3], cast: { surveyor: { is: 'surveyor', at: [0, 0, 0] }, me: { at: [-0.7, -0.8, 0] } },
    script: (s) => {
      const t = Math.max(0, s.t - 5);
      const goes = Math.min(t, 5) - (1 - Math.exp(-3 * Math.min(t, 5))) / 3;
      const slow = Math.max(0, t - 5);
      const z = 2.2 * goes + 0.5 * slow + 0.5 * (1 - Math.exp(-3 * slow));
      careBeat(s.g, s.ids.surveyor!, s.t < 2 ? 'argues' : s.t < 4.6 ? 'good_lord' : s.t < 10.2 ? 'hurries' : 'goes_in');
      s.place('surveyor', [0, z, 0]);
      s.place('me', [-0.7, z - 0.8, 0]);
    },
  }),
  stays: () => ({
    care: 'surveyor', follows: true, look: [0, 0.95, 0.3], cast: { surveyor: { is: 'surveyor', at: [0, 0, 0] }, me: { at: [-0.4, 1.5, H] } },
    script: (s) => {
      const since = Math.max(0, s.t - 14.2);
      const goes = since - (1 - Math.exp(-3 * since)) / 3; // (nobody has his pace at once)
      careBeat(s.g, s.ids.surveyor!, s.t < 13 ? 'stays' : 'after_book', s.t < 13 ? undefined : s.ids.me!);
      if (goes > 0) {
        s.place('surveyor', [0, 2.4 * goes, 0]);
        s.place('me', [-0.4, 1.5 + 2.5 * goes, 0]);
      }
    },
  }),
  curb: () => ({
    care: 'surveyor', look: [0, 0.7, 0], cast: { surveyor: { is: 'surveyor', at: [0, 0, 0] }, me: { at: [-0.15, 0.95, H] } },
    solids: [{ geometry: new THREE.CylinderGeometry(1.1, 1.2, 0.47, 14).translate(0, 0.235, -1.3), colour: [0.42, 0.42, 0.44] }],
    script: beats('surveyor', [[0.5, 'curb_stop'], [3.5, 'curb_sits'], [12, 'helped_up'], [18, 'curb_sits'], [24, 'wind']]),
  }),
  lamp: () => ({
    care: 'surveyor', look: [0, 0.95, 0], cast: { surveyor: { is: 'surveyor', at: [0, 0, 0] }, me: { at: [-0.7, 1.1, H + 0.5] } },
    script: beats('surveyor', [[0.5, 'lamp'], [9, 'leaf'], [13, 'wipes'], [22, null]]),
  }),
  /** Taken by the arm where he stands, and he comes. */
  arm: () => ({
    care: 'surveyor', look: [0, 0.95, 0.4], cast: { surveyor: { is: 'surveyor', at: [0, 0, 0] }, me: { at: [-0.55, 0.95, H + 0.55] } },
    script: both(beats('surveyor', [[0.5, 'argues'], [5, null]]), hands([[4, 5, 'arm']])),
  }),
};

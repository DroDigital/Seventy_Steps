/**
 * Going down the stair (2026-12-26, asked for: "avoid stiffness in characters"; "less crude or underdeveloped"): the sleepers of St. Mary's themselves, in their linen, eyes shut, one behind another, each with
 * a candle in the fist. A foot comes down on its own step, toes first, and stays there while the body goes on over it; the knee behind gives, the body sinks on to the step below and is
 * carried level over it, as people do on a stair. Render only.
 */

import * as THREE from 'three';
import type { Actor, Cast } from './filmCast';
import { alive } from './filmLife';
import { reach } from './filmMotion';
import { bend, hang, lids, rest } from './filmPoses';
import { hold, plant, type V3 } from './filmReach';
import { turned } from './furnish';
import type { Kit } from './setKit';
import { CHILD, sleeper, type Sleeper } from './sleepers';
import { walkers, type Well, type Walkers } from './wellStair';

const BOTH = 0.2; // of a step's time: how long both feet are down
const WIDE = 0.085; // metres from the line they walk on to a foot
const CANDLE = { x: -0.15, y: 1.13, z: 0.35 }; // where the fist is, before the breast of someone of a man's height
const TALL = 0.21; // metres of candle

const near = (x: number): number => Math.min(1, Math.max(0, x));

interface Walker {
  a: Actor;
  candle: THREE.Group;
  size: number;
  at: number; // steps down it is when they are first seen
  pace: number;
  off: number; // metres from the middle of the tread
  way: 'plain' | 'shields' | 'bowed';
  seed: number;
}

/** `who` of the sleepers, `apart` steps from one to the next, the first `ahead` steps down already; `lit`: whose flames are drawn with the set's lamps. */
function descent(cast: Cast, kit: Kit, w: Well, who: readonly Sleeper[], apart: number, ahead: number, lit: readonly number[] = []): Walkers {
  const each = (2 * Math.PI) / w.round;
  const middle = w.inner + 0.4 * (w.outer - w.inner); // (where a tread is as deep as a slow step)
  const all = who.map((s, i): Walker => {
    const a = cast.on(`down${i}`, () => sleeper(s));
    const candle = new THREE.Group();
    kit.root.add(candle);
    const wax = turned([[0, -0.055], [0.0105, -0.054], [0.0112, 0], [0.0108, TALL - 0.062], [0.0122, TALL - 0.057], [0.0085, TALL - 0.059], [0, TALL - 0.064]], [0.84, 0.79, 0.66], 16);
    kit.thing('wax', wax, candle);
    if (!lit.includes(i)) {
      const flame = kit.thing('glow', turned([[0, 0], [0.0065, 0.009], [0.0088, 0.022], [0.006, 0.044], [0, 0.068]], [1.0, 0.74, 0.36], 12), candle);
      flame.position.y = TALL - 0.058;
      flame.rotation.x = -0.1; // (they walk, and it leans back)
      flame.name = 'flame';
    }
    const size = s.child ? CHILD : 0.97 + 0.05 * Math.sin(i * 2.3);
    return { a, candle, size, at: ahead + i * apart + 0.8 * Math.sin(i * 5.3), pace: 1 + 0.03 * Math.sin(i * 3.1), off: 0.12 * Math.sin(i * 5.1), way: (['shields', 'plain', 'bowed'] as const)[i % 3], seed: i * 1.7 };
  });

  /** A place `u` steps on, `out` metres from the line they walk on, in the well's own frame. */
  const on = (u: number, r: number, into: THREE.Vector3): THREE.Vector3 => into.set(Math.cos(-each * u) * r, 0, -Math.sin(-each * u) * r);
  const at = new THREE.Vector3();

  /** One foot, `u` steps down: `odd`: the left's steps are the odd ones. */
  const foot = (p: Walker, u: number, side: 'R' | 'L'): void => {
    const odd = side === 'L' ? 1 : 0;
    const j = Math.floor((u - odd) / 2) * 2 + odd; // the step it came down on last
    const q = near((u - (j + 1 + BOTH)) / (1 - BOTH)); // on its way to the next but one
    const gone = j + 2 * reach(near(q * 1.06));
    const down = w.rise * (j + 2 * reach(near((q - 0.26) / 0.72))) - 0.08 * Math.sin(Math.PI * Math.sqrt(q)) * (1 - q * 0.4);
    const laid = 1 - reach((u - j) / 0.24); // toes first...
    const off = 0.62 * reach(near((u - j - 0.72) / (0.3 + BOTH))); // ...and off them last
    const heel = q > 0 ? 0.62 + (0.4 - 0.62) * reach(q) - 0.3 * Math.sin(Math.PI * q) : Math.max(0.4 * laid, off);
    const r = middle + p.off + (side === 'L' ? WIDE : -WIDE) * Math.min(1, p.size * 1.1);
    on(gone + 0.1, r, at); // (the toes to the edge: the step over it stands out over its back)
    at.y = w.top - down;
    const { place } = p.a;
    place.worldToLocal(place.parent!.localToWorld(at));
    plant(p.a, side, at.x, at.y, at.z, 0.1 + (side === 'L' ? 1 : -1) * (-each * gone - place.rotation.y), heel);
  };

  return {
    tick(time) {
      for (const p of all) {
        const { a, size, seed } = p;
        const u = p.at + time * p.pace;
        const f = rest(a, time);
        a.place.visible = true;
        const s = u - 0.5 + 0.045 * Math.sin(2 * Math.PI * u + 0.5); // (the body hangs back over the foot that bears it, then goes)
        on(s, middle + p.off, a.place.position);
        a.place.position.y = w.top - w.rise * (u - 0.5);
        a.place.rotation.set(0, -each * s, 0);
        a.place.scale.setScalar(size);
        a.place.updateWorldMatrix(true, false);
        const swing = Math.cos(Math.PI * (u - 0.5)); // 1 over the right foot, -1 over the left
        const low = 0.5 + 0.5 * Math.cos(2 * Math.PI * (u + 0.035 * Math.sin(2 * Math.PI * u))); // 1 as a foot comes down
        f.root.position.set(0, 0, 0);
        f.root.rotation.set(0, 0, 0);
        f.body.position.set(-0.032 * swing, f.hip - 0.014 - (0.062 / size ** 0.6) * low, 0.01);
        bend(f.body, [0.05, 0.07 * Math.sin(Math.PI * (u - 0.5)), -0.03 * swing]);
        bend(f.torso, [0.05 + 0.02 * low, -0.04 * Math.sin(Math.PI * (u - 0.5)), 0.035 * swing]);
        if (f.chest) bend(f.chest, [0.03, 0, 0]);
        bend(f.head, [(p.way === 'bowed' ? 0.3 : 0.12) + 0.03 * low, 0.1 * Math.sin(seed), 0.04 * Math.sin(seed * 2.3)]);
        lids(a, 1);
        foot(p, u, 'R');
        foot(p, u, 'L');
        f.skirt.forEach((panel, i) => bend(panel, [Math.max(-1.2, (i % 2 ? f.legL : f.legR).rotation.x * 0.8)]));
        const back = Math.sin(Math.PI * (u - 0.35));
        hang(a, 'R', { out: 0.15, bent: 0.5 });
        hang(a, 'L', { out: 0.17, back: 0.12 * back - 0.03, turn: 0.4, bent: 0.24 + 0.1 * (0.5 - 0.5 * back), hand: 0.05 * back });
        alive(a, time, seed, { head: 0.5, hands: 0.4, back: 0.5 });
        lids(a, 1);
        // what they carry: it is held level, whatever the body does
        const by = (x: number, y: number, z: number): THREE.Vector3 => a.place.localToWorld(new THREE.Vector3(x, y, z));
        const to = (x: number, y: number, z: number): V3 => new THREE.Vector3(x, y, z).applyQuaternion(a.place.getWorldQuaternion(new THREE.Quaternion())).toArray();
        const lift = -0.05 * low + 0.008 * Math.sin(time * 1.7 + seed);
        const held = by(CANDLE.x + 0.012 * Math.sin(time * 1.3 + seed), CANDLE.y + lift, CANDLE.z);
        a.hands.R.shape('ring');
        hold(a, 'R', { at: held, by: 'palm', palm: to(1, 0, 0.12), along: to(0.1, 0.16, 1) });
        const wrist = a.hands.R.wrist;
        wrist.updateWorldMatrix(true, false);
        p.candle.position.copy(p.candle.parent!.worldToLocal(a.hands.R.at('palm').applyMatrix4(wrist.matrixWorld)));
        p.candle.rotation.set(0.03 + 0.02 * Math.sin(time * 1.1 + seed), -each * s, 0.03 * Math.sin(seed));
        p.candle.getObjectByName('flame')?.scale.set(1, 1 + 0.03 * Math.sin(time * 13 + seed * 5), 1);
        if (p.way === 'shields') {
          a.hands.L.shape('open');
          hold(a, 'L', { at: by(CANDLE.x + 0.05, CANDLE.y + 0.2 + lift, CANDLE.z + 0.1), by: 'palm', palm: to(-0.35, -0.1, -1), along: to(-0.75, 0.5, 0.2) });
        }
      }
    },
    light(i, into) {
      const { candle } = all[i % all.length];
      candle.updateWorldMatrix(true, false);
      return kit.root.worldToLocal(into.set(0, TALL - 0.02, 0).applyMatrix4(candle.matrixWorld));
    },
  };
}

/** All who are on it: `who` of them near enough to be seen for who they are, and `more` below them, where they are little but their lights. */
export function procession(cast: Cast, kit: Kit, w: Well, who: readonly Sleeper[], more: number, apart: number, ahead: number, lit: readonly number[] = []): Walkers {
  const near = descent(cast, kit, w, who, apart, ahead, lit);
  const far = walkers(kit, w, more, apart, ahead + who.length * apart);
  return {
    tick(time) {
      near.tick(time);
      far.tick(time);
    },
    light: (i, into) => (i < who.length ? near.light(i, into) : far.light(i - who.length, into)),
  };
}

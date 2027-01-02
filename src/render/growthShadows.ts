/**
 * Shadows Came Out (docs/OUTSIDENESS.md 7.3, "The Nameless City": "forms of nameless things"): what comes up about a foe when the investigator
 * bids them. His own limbs go down into the dark at his feet (growthBlows.ts), and others of the same flesh come up out of the dark at the
 * other's: behind it and at its sides, never between it and him, so that he sees what they do. They rise one after another without a sound,
 * stand over its head a moment, as long as it takes to look up, and come down on it on the frame the blow lands; what they have struck down they
 * lie across until it may get up, and then draw back into the ground. Each is led along a curve of its own, as a worm goes up out of
 * its hole: what is still under the ground is simply under it. They are as thick and as long as what they are to hold asks for.
 * Nothing of them is in the simulation; it says when (systems/limbs.ts). Read-only on it.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { hash2 } from '../core/rng';
import { LIMB_BLOWS } from '../data/limbBlows';
import type { Game } from '../systems/components';
import { isHeldDown, limbActs, type LimbAct } from '../systems/limbs';
import { createFlesh } from './growthFlesh';
import { limbsOf } from './growthLimbs';
import { LIMBS_ASSET, SIX } from './growthSix';
import type { CreatureModel } from './models/modelFormat';
import { loadedModel } from './models/modelLoad';

/** The ones that come: which of the six it is, where about the foe (degrees from the way to him, on either side), how far out of its body, and how many frames after the first. */
const RISE = [
  { limb: 4, about: 152, off: 0.55, late: 0 },
  { limb: 3, about: -118, off: 0.4, late: 3 },
  { limb: 5, about: 96, off: 0.7, late: 5 },
  { limb: 2, about: -166, off: 0.95, late: 7 },
] as const;
export const SHADOWS = {
  begins: 7, // the frame of his move on which the first breaks the ground
  stands: 7, // frames before the blow in which they stand over it
  falls: 5, // ...and in which they come down
  lets: 12, // frames after the blow at which one that held nothing lets go
  sinks: 30, // frames in which they are gone again
  over: [1.25, 0.7] as const, // how high they stand: of its height, and metres more
  girth: [1.15, 0.5] as const, // how thick: of their own, for a man's height, and how much more for each metre past it
  most: 3.6,
} as const;

const DOWN = LIMB_BLOWS.shadows.lands[0]![0];
const POINTS = 24;
const smooth = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const own = (seed: number, k: number): number => hash2(seed, k, 79) * 2 - 1;

interface Risen {
  seed: number;
  target: Entity;
  at: number; // frames since his move began
  gone: number; // frames since they began to sink, -1 while they have not
  lets: number; // the frame on which they let go
  roots: { x: number; y: number; z: number; ox: number; oz: number }[]; // where each breaks the ground, and the way out from the foe there
  head: THREE.Vector3; // what they come down upon, as it stood when last seen
  ground: number;
  high: number;
}

export interface GrowthShadows {
  /** After the limbs on him have been led: `dt` is nought while a blow stops him. */
  follow(dt: number, stone: number): void;
  hide(): void;
  /** For the measure of it: the end of the `k`th that came, null while there is none. */
  tip(k: number, into: THREE.Vector3): THREE.Vector3 | null;
}

export function createGrowthShadows(scene: THREE.Scene, g: Game): GrowthShadows | null {
  const model = loadedModel(LIMBS_ASSET);
  return model ? shadowsOf(scene, g, model) : null;
}

export function shadowsOf(scene: THREE.Scene, g: Game, model: CreatureModel): GrowthShadows {
  const flesh = createFlesh(scene, model, SIX.length);
  const cuts = limbsOf(model);
  const joints = RISE.map(({ limb }) => new Float32Array((cuts[limb]!.joints + 1) * 3));
  const line = new Float32Array((POINTS + 1) * 3);
  const far = new Float32Array(POINTS + 1);
  const shown = new Set<number>();
  const from = [0, 0, 0];
  const [p1, p2, tip] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let up: Risen | null = null;
  let clock = 0;

  function look(r: Risen): boolean {
    const c = g.ecs.c;
    const [to, body] = [c.transform.get(r.target)?.pos, c.body.get(r.target)];
    if (!to || !body) return false;
    r.head.set(to.x, to.y + Math.min(body.height * 0.92, 7), to.z);
    r.ground = to.y;
    return true;
  }

  function begin(x: LimbAct): Risen | null {
    if (x.target === null) return null;
    const c = g.ecs.c;
    const [me, to, body] = [c.transform.get(g.player.id)?.pos, c.transform.get(x.target)?.pos, c.body.get(x.target)];
    if (!me || !to || !body) return null;
    const toHim = Math.atan2(me.x - to.x, me.z - to.z);
    const roots = RISE.map(({ about, off }, k) => {
      const a = toHim + ((about + 13 * own(x.seed, k)) * Math.PI) / 180;
      const [ox, oz] = [Math.sin(a), Math.cos(a)];
      const out = body.radius + off * (1 + 0.15 * body.height) + 0.15 * own(x.seed, k + 9);
      const [rx, rz] = [to.x + ox * out, to.z + oz * out];
      const ground = g.world.ground(rx, rz);
      return { x: rx, y: Math.abs(ground - to.y) < 2.5 ? ground : to.y, z: rz, ox, oz };
    });
    const r: Risen = { seed: x.seed, target: x.target, at: x.at, gone: -1, lets: Infinity, roots, head: new THREE.Vector3(), ground: to.y, high: Math.min(7, body.height) };
    look(r);
    return r;
  }

  /** The joints of the `k`th at its frame: up out of its hole, along a curve that ends where its end is to be. */
  function lead(r: Risen, k: number): boolean {
    const { limb, late } = RISE[k]!;
    const root = r.roots[k]!;
    const cut = cuts[limb]!;
    const p = joints[k]!;
    const [a, b] = [own(r.seed, k + 20), own(r.seed, k + 30)];
    const stand = DOWN - SHADOWS.stands - 2 + late * 0.35;
    const rise = smooth((r.at - SHADOWS.begins - late) / (stand - SHADOWS.begins - late)) * (r.gone < 0 ? 1 : 1 - smooth((r.gone - late) / SHADOWS.sinks));
    if (rise <= 0.002) return false;
    const fell = Math.min(1, Math.max(0, (r.at - (DOWN - SHADOWS.falls)) / SHADOWS.falls)) ** 1.8; // (slow off the top, and quickest as it lands)
    const bow = Math.min(1, Math.max(0, (r.at + 2 - (DOWN - SHADOWS.falls)) / SHADOWS.falls)); // (the middle of it is down before its end is: it is thrown, and the end whips after)
    const press = smooth((r.at - DOWN) / 9);
    const jolt = r.at >= DOWN ? Math.exp(-(r.at - DOWN) / 5) * Math.cos((r.at - DOWN) * 1.1) : 0;
    const sway = (1 - fell) * 0.16 + 0.03;
    const t = clock * (1.5 + 0.3 * a) + k * 1.9;
    const high = r.head.y - r.ground;
    const top = high * SHADOWS.over[0] + SHADOWS.over[1] + 0.28 * a;
    const [sx, sz] = [-root.oz, root.ox]; // across the way out
    const out = Math.hypot(root.x - r.head.x, root.z - r.head.z);
    // where its end is: over its head, leaning out; then on it; then over it and down its other side
    const lie = 0.5 * press;
    tip.set(
      r.head.x + root.ox * (out * 0.62 * (1 - fell) - (0.25 + 0.3 * r.high * 0.3) * lie * 2) + sx * (sway * Math.sin(t) + 0.16 * b * fell),
      r.ground + top * (1 - fell) + (high - 0.34 * r.high * lie + 0.1 * jolt) * fell,
      r.head.z + root.oz * (out * 0.62 * (1 - fell) - (0.25 + 0.3 * r.high * 0.3) * lie * 2) + sz * (sway * Math.sin(t) + 0.16 * b * fell),
    );
    p1.set(root.x + root.ox * (0.35 + 0.2 * b), root.y + top * 0.62, root.z + root.oz * (0.35 + 0.2 * b));
    p2.set(r.head.x + root.ox * out * (1.15 - 0.75 * bow) + sx * sway * 1.6 * Math.sin(t - 0.9), r.ground + top * (1.02 + 0.16 * bow * (1 - press)) + 0.06 * jolt - 0.1 * top * press, r.head.z + root.oz * out * (1.15 - 0.75 * bow) + sz * sway * 1.6 * Math.sin(t - 0.9));
    let long = 0;
    for (let i = 0; i <= POINTS; i++) {
      const u = i / POINTS;
      const v = 1 - u;
      const [w0, w1, w2, w3] = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
      const o = i * 3;
      line[o] = w0 * root.x + w1 * p1.x + w2 * p2.x + w3 * tip.x;
      line[o + 1] = w0 * root.y + w1 * p1.y + w2 * p2.y + w3 * tip.y;
      line[o + 2] = w0 * root.z + w1 * p1.z + w2 * p2.z + w3 * tip.z;
      if (i) long += Math.hypot(line[o]! - line[o - 3]!, line[o + 1]! - line[o - 2]!, line[o + 2]! - line[o - 1]!);
      far[i] = long;
    }
    const whole = long * 1.12;
    const n = cut.joints;
    for (let i = 0; i <= n; i++) {
      const at = long * rise - (whole * (n - i)) / n; // how far up its curve this joint has come; below nought, it is down its hole
      const o = i * 3;
      if (at <= 0) {
        [p[o], p[o + 1], p[o + 2]] = [root.x - root.ox * at * 0.1, root.y + at, root.z - root.oz * at * 0.1];
        continue;
      }
      let j = 1;
      while (j < POINTS && far[j]! < at) j++;
      const q = (at - far[j - 1]!) / Math.max(1e-5, far[j]! - far[j - 1]!);
      for (let m = 0; m < 3; m++) p[o + m] = line[j * 3 - 3 + m]! + (line[j * 3 + m]! - line[j * 3 - 3 + m]!) * q;
    }
    const thick = Math.min(SHADOWS.most, SHADOWS.girth[0] + SHADOWS.girth[1] * Math.max(0, r.high - 1.75)) * (1 + 0.12 * b);
    from[0] = root.ox; from[1] = 0.2; from[2] = root.oz;
    flesh.lay(cut, p, from, clock, -1, (i) => thick * (1.3 - (0.4 * i) / n) * Math.max(1, Math.sqrt(whole / n / cut.step) * 0.8));
    return true;
  }

  return {
    follow(dt, stone) {
      clock += dt;
      const x = limbActs(g).find((q) => q.kind === 'shadows');
      if (x && up?.seed !== x.seed) up = begin(x);
      if (!up) return void flesh.batch.begin(), void flesh.batch.finish();
      if (x) {
        up.at = x.at;
      } else {
        if (up.at < DOWN && up.gone < 0) up.gone = 0; // called off before they came down
        up.at += dt * 60;
      }
      const there = look(up);
      if (up.at >= DOWN && up.lets === Infinity) up.lets = DOWN + SHADOWS.lets;
      if (up.gone < 0 && up.at >= up.lets && !(there && isHeldDown(g, up.target))) up.gone = 0;
      if (up.gone >= 0) up.gone += dt * 60;
      shown.clear();
      RISE.forEach(({ limb }, k) => void (lead(up!, k) && shown.add(limb)));
      flesh.batch.begin();
      if (shown.size) flesh.row(0, { x: up.head.x, y: up.ground, z: up.head.z, yaw: 0, scale: 1 }, (k) => shown.has(k), stone);
      flesh.batch.finish();
      if (up.gone > SHADOWS.sinks + 10) up = null;
    },
    hide() {
      up = null;
      flesh.batch.begin();
      flesh.batch.finish();
    },
    tip: (k, into) => (up && shown.has(RISE[k]!.limb) ? into.fromArray(joints[k]!, cuts[RISE[k]!.limb]!.joints * 3) : null),
  };
}

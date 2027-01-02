/**
 * The dolphins about R'lyeh (2027-01-01; data/waterLives.ts PACK; docs/FAUNA_REALMS.md). The Temple: "I watched one of the swimmers closely for
 * two hours, and did not see him alter his submerged condition". Here they go round the island one behind the other, always the same way, at one pace: a back, a fin through the water, and under again. None
 * blows. There is no end to the line, for it is a ring. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { createRng } from '../../core/rng';
import { REGIONS } from '../../data/regions';
import { WORLD } from '../../data/tuning';
import { PACK as P } from '../../data/waterLives';
import { seaHeight } from '../../world/seaSurface';
import { strandAt } from '../../world/terrain';
import { regionAt, regionRect } from '../../world/worldMap';
import { lifeModel } from '../models/lifeLoad';
import { createLentKind, leanPose, loopFrame, type LentBody, type LentKind } from '../models/lentBodies';
import { sampleClip } from '../models/modelPose';
import { SEA } from '../sea';
import { addRipple } from '../seaRipples';
import { worldUniforms } from '../worldMaterial';
import { FLECK, type Flecks } from './flecks';
import type { Wonder } from './wonder';

const TAU = Math.PI * 2;

/** The ring they keep to, worked out a few places at a time: at each way out from the island's middle, the last of its land and so far beyond it. */
export function ringWalk(): { next(n: number): boolean; ring(): { x: number; z: number; s: number }[] } {
  const r = regionRect(REGIONS.find((q) => q.id === P.region)!);
  const [cx, cz] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
  const half = (r.x1 - r.x0) / 2;
  const far: number[] = [];
  const shallow = (x: number, z: number): boolean => {
    if (regionAt(x, z)) return true;
    const bed = strandAt(x, z);
    return !!bed && bed.y > WORLD.seaLevel - P.deep;
  };
  let done: { x: number; z: number; s: number }[] | null = null;
  return {
    next(n) {
      for (let k = 0; k < n && far.length < P.points; k++) {
        const a = (far.length / P.points) * TAU;
        const [s, c] = [Math.sin(a), Math.cos(a)];
        const edge = half / Math.max(Math.abs(s), Math.abs(c)); // the land's own border, that way
        let d = edge + 90;
        while (d > edge && !shallow(cx + s * d, cz + c * d)) d -= 3;
        far.push(d + P.out);
      }
      if (far.length < P.points || done) return !!done;
      const wide = far.map((_, i) => { // as far out as its neighbours are, and then evened
        let most = 0;
        for (let q = -3; q <= 3; q++) most = Math.max(most, far[(i + q + far.length) % far.length]!);
        return most;
      });
      const even = wide.map((_, i) => {
        let sum = 0;
        for (let q = -5; q <= 5; q++) sum += wide[(i + q + wide.length) % wide.length]!;
        return sum / 11;
      });
      let long = 0;
      done = [];
      for (let i = 0; i <= even.length; i++) {
        const a = (i / even.length) * TAU;
        const at = { x: cx + Math.sin(a) * even[i % even.length]!, z: cz + Math.cos(a) * even[i % even.length]!, s: 0 };
        const last = done[done.length - 1];
        if (last) long += Math.hypot(at.x - last.x, at.z - last.z);
        done.push({ ...at, s: long });
      }
      return true;
    },
    ring: () => done ?? [],
  };
}

/** Where a length `s` along the ring is, and the way it goes there. */
export function onRing(ring: readonly { x: number; z: number; s: number }[], s: number): { x: number; z: number; yaw: number } {
  const long = ring[ring.length - 1]!.s;
  const at = ((s % long) + long) % long;
  let [lo, hi] = [0, ring.length - 1];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (ring[mid]!.s <= at) lo = mid;
    else hi = mid;
  }
  const [a, b] = [ring[lo]!, ring[hi]!];
  const k = (at - a.s) / Math.max(1e-6, b.s - a.s);
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}

interface Dolphin { s: number; aside: number; each: number; size: number; seed: number; body: LentBody; yaw: number | null; through: boolean }

export function createPack(scene: THREE.Scene, flecks: Pick<Flecks, 'put'>): Wonder {
  const walk = ringWalk();
  const eye = new THREE.Vector3();
  /** Their body, once it is read: made with the world, so that nothing is built as they are first seen. */
  const made = (): LentKind | undefined => {
    const model = lifeModel('dolphin');
    return model && createLentKind(scene, model, P.most, { tone: { key: 'life:dolphin', share: 0.2 }, night: P.night });
  };
  let kind = made();
  const all: Dolphin[] = [];
  const near: V3[] = [];
  let shown = false;
  return {
    names: ['dolphins'],
    regions: [P.region],
    places: () => near,
    update(f, here) {
      if (!here) {
        if (shown) kind?.finish();
        [shown, near.length] = [false, 0];
        return;
      }
      if (!walk.next(3)) return;
      const ring = walk.ring();
      const long = ring[ring.length - 1]!.s;
      if (!(kind ??= made())) return;
      if (!all.length) {
        const rng = createRng(40719);
        for (let s = 0; s < long - P.apart[0]; s += P.apart[0] + (P.apart[1] - P.apart[0]) * rng()) {
          const seed = rng();
          all.push({ s, aside: (rng() - 0.5) * 2 * P.aside, each: P.each[0] + (P.each[1] - P.each[0]) * rng(), size: P.size[0] + (P.size[1] - P.size[0]) * rng(), seed, body: kind.raise(seed), yaw: null, through: false });
        }
      }
      const clock = worldUniforms.uTime.value as number;
      const swim = kind.model.clips.get('swim')!;
      kind.begin(eye.set(f.eye.x, f.eye.y, f.eye.z));
      near.length = 0;
      let n = 0;
      for (const q of all) {
        const at = onRing(ring, q.s + f.time * P.speed);
        const d = Math.hypot(at.x - f.eye.x, at.z - f.eye.z);
        if (d > P.near || n >= P.most) {
          q.yaw = null;
          continue;
        }
        n++;
        const off = q.yaw === null ? 0 : Math.atan2(Math.sin(at.yaw - q.yaw), Math.cos(at.yaw - q.yaw));
        q.yaw = q.yaw === null ? at.yaw : q.yaw + off * Math.min(1, f.dt * 0.9);
        const [x, z] = [at.x + Math.cos(q.yaw) * q.aside, at.z - Math.sin(q.yaw) * q.aside];
        const w = (f.time * TAU) / q.each + q.seed * 60;
        const up = -P.under + P.rises * Math.sin(w);
        const swell = seaHeight(x, z, clock, SEA.chop.value);
        sampleClip(swim, loopFrame(swim, q.body, f.time), kind.pose);
        leanPose(kind.pose, 0.17 * Math.cos(w), 0.05 * Math.sin(w * 0.7 + 1));
        kind.put(q.body, { x, y: WORLD.seaLevel + swell + up * q.size, z, yaw: q.yaw, scale: q.size }, Math.min(1, (P.near - d) / 18), f.dt, f.time);
        const through = up > -P.under + P.rises * 0.35;
        if (through && !q.through && d < P.rings) addRipple(x, z, clock, 0.34);
        q.through = through;
        const [W, sx, cx] = [P.wake, Math.sin(q.yaw), Math.cos(q.yaw)];
        const far = Math.max(0, Math.min(1, (d - W.lies[0]) / (W.lies[1] - W.lies[0]))); // (what lies flat on the sea is thinner than a point of the picture from there, and is not drawn: it glints instead)
        const heaves = P.over.strong * Math.max(0, Math.min(1, Math.sin(w) * 0.9 + 0.45)) * Math.min(1, (W.far - d) / 20);
        for (const [on, half] of [[0.62, 0.7], [0.1, 1], [-0.5, 0.85]] as const) {
          const [px, pz] = [x + sx * on * q.size, z + cx * on * q.size];
          flecks.put(FLECK.sheen, px, WORLD.seaLevel + seaHeight(px, pz, clock, SEA.chop.value) + 0.03, pz, P.over.half * half * q.size, W.rgb, heaves, (q.seed * 5 + on) % 1);
        }
        for (let back = 0.1; d < W.far && back < W.long; back += W.every) { // (where it was a moment ago its fin was so far through)
          const was = Math.sin(w - ((back / P.speed) * TAU) / q.each);
          const strong = W.strong * Math.max(0, Math.min(1, was * 1.6 + 0.35)) * (1 - back / W.long) ** 1.5 * Math.min(1, (W.far - d) / 20);
          for (const side of back < 0.3 ? [0] : [-1, 1]) {
            const wide = side * (0.05 + back * W.opens + 0.05 * Math.sin(back * 7 + q.seed * 40));
            const [px, pz] = [x - sx * back * q.size + cx * wide, z - cx * back * q.size - sx * wide];
            const py = WORLD.seaLevel + seaHeight(px, pz, clock, SEA.chop.value) + 0.04;
            flecks.put(FLECK.sheen, px, py, pz, W.half * (1 + back * 0.35), W.rgb, strong * (1 - 0.6 * far), (q.seed * 9 + back) % 1);
            if (far > 0) flecks.put(FLECK.pip, px, py + 0.05, pz, W.half, W.rgb, W.glints * far * strong * (0.35 + 0.65 * Math.max(0, Math.sin(f.time * 2.3 + back * 5.1 + side * 2 + q.seed * 90))), q.seed);
          }
        }
        near.push({ x, y: WORLD.seaLevel + swell, z });
      }
      kind.finish();
      shown = true;
    },
  };
}

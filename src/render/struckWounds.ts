/**
 * What blows have left on the investigator (docs/IMPACT.md §4; data/struckWounds.ts; drawn by shaders/figureWounds.ts): each blow that lands is found on his skin as it is posed (the point of his
 * model nearest it) and kept as that point is at rest, so it goes with his body and his coat. Blood comes through and runs down and dries; drops fall from an open one, each with its spot on the
 * ground. A companion has its own. They go as he rests or rises; in water their blood and dirt go, and the rents stay. Render only.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { STRUCK_WOUNDS as W } from '../data/struckWounds';
import type { Game } from '../systems/components';
import { GORE_SETTING, type Blood } from './blood';
import { bonesNow } from './figureBones';
import type { Figure } from './figures';
import type { FigureSkin } from './figureSkin';
import { BONE_FLOATS, skinPoint, turn } from './figureSkinMath';
import { WOUND_FLOATS } from './figureWounds';
import type { StruckHim } from './struckHim';
import { waterOver } from '../systems/wet';

interface Wound {
  vertex: number; // of his model's first level
  at: THREE.Vector3; // at rest
  looks: THREE.Vector3;
  along: THREE.Vector3;
  size: number;
  kind: number; // 1..3 rents; 4: crushed
  far: number; // how far its blood comes in the end
  since: number;
  clean: number; // 0..1: washed of its blood and dirt
  bleeds: number; // till when drops fall
  next: number;
}

export interface StruckWounds {
  /** A blow has landed on him: `f` posed as he was struck. */
  mark(id: Entity, f: Figure, s: StruckHim, time: number): void;
  /** Once a frame, with his figure posed for it: the blood comes on, drops fall by `drop`. */
  update(id: Entity, f: Figure, time: number, drop?: (at: V3, size: number, time: number) => void): void;
  /** Those on him now (for a tool, and the tests). */
  of(id: Entity): readonly Readonly<Wound>[];
}

const mix = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k;
const [p, n, q] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const rest = new THREE.Matrix4();

const four = (a: THREE.BufferAttribute, i: number): [number, number, number, number] => [a.getX(i), a.getY(i), a.getZ(i), a.getW(i)];

/** Where a point of his model is now, in the world, and which way it looks. */
function pointNow(skin: FigureSkin, bones: Float32Array, i: number, at: THREE.Vector3, looks?: THREE.Vector3): void {
  const { position, normal, aSkinIndex, aSkinWeight } = skin.mesh.geometry.attributes as Record<string, THREE.BufferAttribute>;
  const now = skinPoint(bones, four(aSkinIndex, i), four(aSkinWeight, i), [position.getX(i), position.getY(i), position.getZ(i)], looks ? [normal.getX(i), normal.getY(i), normal.getZ(i)] : undefined);
  at.fromArray(now.at).applyMatrix4(skin.root.matrixWorld);
  looks?.fromArray(now.normal).transformDirection(skin.root.matrixWorld);
}

/** Whether a point of him at rest is his face. */
const bare = (y: number, z: number): boolean => y > W.bare.from && y < W.bare.to && z > W.bare.ahead;

/** The points of a model at rest, and the bone that carries each the most: read once, so that a blow finds its own among them in no time. */
interface Points { at: Float32Array; bone: Uint16Array }
const known = new WeakMap<THREE.BufferGeometry, Points>();
function pointsOf(geometry: THREE.BufferGeometry): Points {
  const old = known.get(geometry);
  if (old) return old;
  const { position, aSkinIndex, aSkinWeight } = geometry.attributes as Record<string, THREE.BufferAttribute>;
  const made: Points = { at: new Float32Array(position.count * 3), bone: new Uint16Array(position.count) };
  for (let i = 0; i < position.count; i++) {
    made.at.set([position.getX(i), position.getY(i), position.getZ(i)], i * 3);
    let most = 0;
    for (let k = 1; k < 4; k++) if (aSkinWeight.getComponent(i, k) > aSkinWeight.getComponent(i, most)) most = k;
    made.bone[i] = aSkinIndex.getComponent(i, most);
  }
  known.set(geometry, made);
  return made;
}

/** The point of his model that a blow came to: the nearest of those that look toward where it came from. The blow is brought to each bone's rest, and only the points near it there are posed. */
function nearest(skin: FigureSkin, bones: Float32Array, s: StruckHim): number {
  const { at, bone } = pointsOf(skin.mesh.geometry);
  const eyes = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uEyes?.value as THREE.Vector4 | undefined;
  const brow = eyes ? eyes.y - W.bare.eyes : Infinity;
  q.set(s.at.x, s.at.y, s.at.z).applyMatrix4(rest.copy(skin.root.matrixWorld).invert());
  const come = new Float32Array((bones.length / BONE_FLOATS) * 3); // where the blow would have been on each bone, at rest
  for (let b = 0; b < bones.length / BONE_FLOATS; b++) {
    const i = b * BONE_FLOATS;
    come.set(turn([-bones[i], -bones[i + 1], -bones[i + 2], bones[i + 3]], [q.x - bones[i + 4], q.y - bones[i + 5], q.z - bones[i + 6]]), b * 3);
  }
  const about = new Float32Array(bone.length); // squared
  let least = Infinity;
  for (let i = 0; i < bone.length; i++) {
    const [y, z] = [at[i * 3 + 1], at[i * 3 + 2]];
    if (y > brow && bare(y, z)) {
      about[i] = Infinity;
      continue;
    }
    const b = bone[i] * 3;
    about[i] = (at[i * 3] - come[b]) ** 2 + (y - come[b + 1]) ** 2 + (z - come[b + 2]) ** 2;
    if (about[i] < least) least = about[i];
  }
  if (least > W.reach ** 2) return -1;
  const within = (Math.sqrt(least) + 0.04) ** 2;
  let best = -1;
  let score = Infinity;
  for (let i = 0; i < bone.length; i++) {
    if (about[i] > within) continue;
    pointNow(skin, bones, i, p, n);
    const d = Math.hypot(p.x - s.at.x, p.y - s.at.y, p.z - s.at.z) + 0.05 * (1 + n.x * s.dir.x + n.y * s.dir.y + n.z * s.dir.z);
    if (d < score) [best, score] = [i, d];
  }
  return best;
}

export function createStruckWounds(g: Game): StruckWounds {
  const all = new Map<Entity, Wound[]>();
  const last = new Map<Entity, number>();
  g.events.on('Rested', () => all.clear());
  g.events.on('Respawned', () => all.clear());
  g.events.on('Companion', ({ entity, change }) => void (change === 'returned' && all.delete(entity))); // (who bled out comes back whole: systems/coopLife.ts)

  function lay(m: THREE.ShaderMaterial, list: readonly Wound[], time: number): void {
    const shown = GORE_SETTING.on ? list : [];
    m.uniforms.uWoundCount.value = shown.length;
    const marks = m.uniforms.uWounds.value as THREE.DataTexture;
    const data = marks.image.data as Float32Array;
    const put = (i: number, ...v: number[]): void => v.forEach((k, j) => {
      if (Math.abs(data[i + j] - k) < 1e-4) return;
      data[i + j] = k;
      marks.needsUpdate = true;
    });
    shown.forEach((w, i) => {
      const t = Math.max(0, time - w.since);
      const come = (1 - Math.exp((-3 * t) / W.soak.seconds)) * (1 - w.clean);
      const fresh = Math.max(0, 1 - t / W.soak.dry) * (1 - w.clean);
      const kind = w.kind === 4 && w.clean >= 1 ? 0 : w.kind;
      const at = i * WOUND_FLOATS;
      put(at, w.at.x, w.at.y, w.at.z, kind ? w.size : 0);
      put(at + 4, w.along.x, w.along.y, w.along.z, w.kind + Math.min(0.96, (0.96 * w.far * come) / W.soak.far[1]));
      put(at + 8, w.looks.x, w.looks.y, w.looks.z, w.kind === 4 ? Math.max(fresh, 0.2 * (1 - w.clean)) : fresh);
    });
  }

  return {
    of: (id) => all.get(id) ?? [],
    mark(id, f, s, time) {
      const skin = f.skin;
      if (!skin?.fitted || s.guarded || s.weight < W.from) return;
      const bones = bonesNow(skin);
      const vertex = nearest(skin, bones, s);
      if (vertex < 0) return;
      const { position, normal } = skin.mesh.geometry.attributes;
      const at = new THREE.Vector3().fromBufferAttribute(position, vertex);
      const looks = new THREE.Vector3(normal.getX(vertex), normal.getY(vertex), normal.getZ(vertex)).normalize();
      const skinned = bare(at.y, at.z);
      const list = all.get(id) ?? [];
      all.set(id, list);
      const drip = s.edged && s.weight >= W.drip.from ? time + mix(W.drip.seconds, s.weight) : -1;
      const old = list.find((w) => w.at.distanceTo(at) < W.near && (w.kind < 4) === s.edged);
      if (old) {
        old.size = Math.min(W.size[1] * 1.25, old.size * 1.15);
        old.far = Math.min(W.soak.far[1], old.far + 0.35);
        Object.assign(old, { clean: 0, since: Math.max(old.since, time - W.soak.seconds * 0.4), bleeds: Math.max(old.bleeds, drip) });
        return;
      }
      // the way it runs over him: with the blow, as far as that goes along his skin; else aslant
      pointNow(skin, bones, vertex, p, n);
      q.set(s.dir.x, s.dir.y, s.dir.z).addScaledVector(n, -n.dot(q));
      const slid = q.length();
      const lean = (vertex % 7) / 7 - 0.5; // (no two quite alike, and the same each time)
      const down = new THREE.Vector3(lean, -1, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(looks.x, looks.z));
      const along = slid > 0.3 ? q.clone().applyQuaternion(skin.root.getWorldQuaternion(new THREE.Quaternion()).invert()).lerp(down, 0.35) : down;
      along.addScaledVector(looks, -along.dot(looks));
      if (along.lengthSq() < 1e-4) along.set(looks.y, -looks.x, 0.01);
      list.push({
        vertex,
        at,
        looks,
        along: along.normalize(),
        size: mix(W.size, s.weight) * (skinned ? W.bare.size : 1),
        clean: 0,
        since: time,
        next: time + 0.12,
        bleeds: drip,
        kind: s.edged ? Math.round(mix(W.rents, Math.min(1, s.weight * 1.3))) : 4,
        far: s.edged ? mix(W.soak.far, s.weight) * (skinned ? W.bare.soak : 1) : Math.max(0, s.weight - 0.45) * W.soak.far[1],
      });
      if (list.length > W.most) list.shift();
    },
    update(id, f, time, drop) {
      const dt = Math.min(0.1, Math.max(0, time - (last.get(id) ?? time)));
      last.set(id, time);
      const skin = f.skin;
      if (!skin?.fitted) return;
      pointsOf(skin.mesh.geometry); // (read before he is ever struck)
      const m = skin.mesh.material as THREE.ShaderMaterial;
      const list = all.get(id);
      if (!list?.length) {
        if (m.uniforms.uWoundCount?.value) m.uniforms.uWoundCount.value = 0;
        return;
      }
      const { x, y, z } = f.root.position;
      const deep = (waterOver(g, x, z, y) ?? -Infinity) - y;
      let bones: Float32Array | undefined;
      for (const w of list) {
        if (deep > 0.05 && w.at.y < deep) {
          w.clean = Math.min(1, w.clean + dt / W.wash);
          w.bleeds = Math.min(w.bleeds, time);
        }
        if (!drop || !GORE_SETTING.on || time >= w.bleeds || time < w.next) continue;
        const left = (w.bleeds - time) / Math.max(0.1, w.bleeds - w.since);
        w.next = time + W.drip.every[0] + (W.drip.every[1] - W.drip.every[0]) * (1 - left) ** 1.5 * (0.6 + 0.8 * Math.random());
        pointNow(skin, (bones ??= bonesNow(skin)), w.vertex, p, n);
        drop({ x: p.x + n.x * 0.015, y: p.y - 0.02, z: p.z + n.z * 0.015 }, mix(W.drip.size, left), time);
      }
      for (let i = list.length - 1; i >= 0; i--) if (list[i].kind === 4 && list[i].clean >= 1) list.splice(i, 1);
      lay(m, list, time);
    },
  };
}

/** His own blood: a drop let fall from an open wound, with the spot it leaves, and what a blow throws out of him where it met him. */
export interface HisBlood {
  drop(at: V3, size: number, time: number): void;
  burst(id: Entity, s: StruckHim, time: number): void;
}

export function bloodOfHim(g: Game, blood: Blood): HisBlood {
  return {
    drop: (at, size, time) => blood.drop(at, { x: 0, y: -0.2, z: 0 }, blood.kindOf(g.player.id), { size, mark: mix(W.drip.spot, Math.random()) }, time),
    burst(id, s, time) {
      const pos = g.ecs.c.transform.get(id)?.pos;
      if (!pos || s.guarded || s.weight < W.from) return;
      const [x, z] = [s.at.x - pos.x, s.at.z - pos.z];
      const l = Math.hypot(x, z);
      const out = l > 0.04 ? { x: x / l, y: 0.15, z: z / l } : { x: -s.dir.x, y: 0.15, z: -s.dir.z };
      const { cut, crush, head } = W.burst;
      blood.burst({ at: s.at, way: s.dir, out, how: s.edged ? 'cut' : 'crush', weight: s.weight, share: s.edged ? cut : s.zone === 'head' ? head : crush }, blood.kindOf(id), time);
    },
  };
}

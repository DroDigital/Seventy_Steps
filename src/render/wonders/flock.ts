/**
 * The watchers over Miskatonic's library (2027-01-01; data/wondersTown.ts FLOCK; docs/SKIES.md, Part II). The Dunwich Horror: "Outside the window the shrilling of the whippoorwills had
 * suddenly ceased, and above the murmurs of the gathering crowd there came the sound of a panic-struck whirring and fluttering. Against the moon vast clouds of feathery watchers rose and
 * raced from sight, frantic at that which they had sought for prey." So, every few minutes of the night: they are heard calling about the library; they fall silent; and they go up, turn
 * before the moon as it stands then for whoever is looking, and are gone. They wait a while for him to look their way, and do not go up in rain, or while there is a fight. How they fly is
 * flockLife.ts's. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { FLOCK } from '../../data/wondersTown';
import { phaseOf } from '../../systems/clock';
import type { Game } from '../../systems/components';
import { worldLayout } from '../../world/placements';
import type { GameAudio } from '../audio/gameAudio';
import { moonDir } from '../nightFx';
import { FLOCK_FRAG, FLOCK_VERT } from '../shaders/flock';
import { worldUniforms } from '../worldMaterial';
import { fly, makeOff, newFlock, type Flock, type Sky } from './flockLife';
import type { Wonder } from './wonder';

const F = FLOCK;
const between = ([lo, hi]: readonly [number, number]): number => lo + (hi - lo) * Math.random();
const turned = (a: number): number => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

/** Where they sit: the middle of what stands of the library over the ground, its roof, and the land there. */
export function roostAt(): { home: V3; land: number } | null {
  const d = worldLayout().dungeons.find(({ layout }) => layout.def.id === F.house && layout.region === F.region)?.layout;
  const rooms = d?.rooms.filter((r) => r.level > d.base - 1) ?? [];
  if (!d || !rooms.length) return null;
  const mean = (of: (r: (typeof rooms)[number]) => number): number => rooms.reduce((s, r) => s + of(r), 0) / rooms.length;
  return { home: { x: mean((r) => r.x), y: d.base + F.roof, z: mean((r) => r.z) }, land: d.base };
}

/** One bird: its body and tail, its wings in three strips each, and the speck it is at the least. Along z it flies, x is out to its side. */
export function birdGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const part: number[] = [];
  const index: number[] = [];
  const point = (x: number, y: number, z: number, out: number, kind: number, pale: number): number => {
    pos.push(x, y, z);
    part.push(out, kind, pale);
    return pos.length / 3 - 1;
  };
  const four = (a: number, b: number, c: number, d: number): void => void index.push(a, b, c, a, c, d);
  // the body, a keel and a back; the tail is as long as it, and broad at its end
  const body = ([[0.2, 0, 0], [0.1, 0.05, 0.035], [-0.1, 0.045, 0.03], [-0.2, 0.03, 0.01], [-0.44, 0.075, 0.005]] as const).map(([z, w, h]) => [point(-w, 0, z, 0, 0, 0), point(0, h, z, 0, 0, 0), point(w, 0, z, 0, 0, 0), point(0, -h, z, 0, 0, 0.15)] as const);
  for (let k = 1; k < body.length; k++) for (let s = 0; s < 4; s++) four(body[k - 1]![s]!, body[k - 1]![(s + 1) % 4]!, body[k]![(s + 1) % 4]!, body[k]![s]!);
  // a wing: how far out, its fore edge, its hind edge, how pale it is there
  const wing = [[0, 0.1, -0.1, 0], [0.42, 0.13, -0.085, 0], [0.74, 0.07, -0.08, 0.1], [0.84, 0.035, -0.08, 1], [1, -0.07, -0.1, 0]] as const;
  for (const side of [-1, 1]) {
    const edges = wing.map(([out, fore, hind, pale]) => [point(0, 0, fore, side * Math.max(out, 1e-4), 1, pale), point(0, 0, hind, side * Math.max(out, 1e-4), 1, pale)] as const);
    for (let k = 1; k < edges.length; k++) four(edges[k - 1]![0], edges[k]![0], edges[k]![1], edges[k - 1]![1]);
  }
  four(point(-1, 0, 0, 0, 2, 0), point(0, 0.8, 0, 0, 2, 0), point(1, 0, 0, 0, 2, 0), point(0, -0.8, 0, 0, 2, 0));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 3));
  geo.setIndex(index);
  return geo;
}

export function createFlock(scene: THREE.Object3D, g: Game, audio: Pick<GameAudio, 'sampleAt'>): Wonder {
  const geo = new THREE.InstancedBufferGeometry();
  const bird = birdGeometry();
  geo.index = bird.index;
  for (const [name, a] of Object.entries(bird.attributes)) geo.setAttribute(name, a);
  const many = (name: string, size: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(F.of * size), size).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const [at, go, wing] = [many('aAt', 4), many('aGo', 4), many('aWing', 3)];
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uSize: { value: new THREE.Vector2(F.size, F.least) }, uSkin: { value: new THREE.Vector3(...F.skin) }, uBar: { value: new THREE.Vector3(...F.bar) }, uCaught: { value: F.sheen }, uCatches: { value: new THREE.Vector2(...F.catches) } },
    vertexShader: FLOCK_VERT, fragmentShader: FLOCK_FRAG, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);

  const roost = roostAt();
  const moon = new THREE.Vector3();
  let wait = between(F.first); // seconds until they next go up
  let patience = 0; // how long they have waited for him to look
  let heard = -Infinity; // the moment of this time's sounds, seconds from their going up, that has been played
  let up: Flock | null = null;
  const places: V3[] = [];

  /** What is heard between two moments of it. */
  const sound = (from: number, to: number): void => {
    if (!roost) return;
    for (const c of F.calls) if (c.at > from && c.at <= to) audio.sampleAt('whippoorwill', roost.home, { gain: c.gain, range: F.range });
    for (const w of F.wings) if (w.at >= from && w.at < to) audio.sampleAt('wings', up?.middle ?? roost.home, { gain: w.gain, pitch: w.pitch, range: F.range });
  };
  const draw = (f: Flock, eye: V3): void => {
    let n = 0;
    for (let i = 0; i < f.n; i++) {
      if (f.starts[i]! > f.t) continue;
      const q = i * 3;
      const off = Math.hypot(f.at[q]! - eye.x, f.at[q + 2]! - eye.z);
      const show = Math.min(1, (f.t - f.starts[i]!) * 3, (F.gone - off) / 70);
      if (show <= 0) continue;
      at.setXYZW(n, f.at[q]!, f.at[q + 1]!, f.at[q + 2]!, f.seed[i]!);
      go.setXYZW(n, f.go[q]!, f.go[q + 1]!, f.go[q + 2]!, f.bank[i]!);
      wing.setXYZ(n, f.beat[i]!, f.flap[i]!, show);
      n++;
    }
    geo.instanceCount = n;
    mesh.visible = n > 0;
    if (n) at.needsUpdate = go.needsUpdate = wing.needsUpdate = true;
  };
  const rest = (): void => {
    up = null;
    heard = -Infinity;
    patience = 0;
    wait = between(F.every);
    geo.instanceCount = 0;
    mesh.visible = false;
  };

  return {
    names: ['flock'],
    regions: [F.region],
    places: () => (up ? [up.middle] : roost ? [roost.home] : places),
    call() {
      if (!up) [wait, patience, heard] = [0, F.waits, 0];
    },
    update(f, here) {
      if (!here || !roost) {
        if (up) rest();
        else if (wait <= 0 || heard > -Infinity) [wait, heard] = [between(F.first), -Infinity];
        return;
      }
      moonDir(phaseOf(f.time), moon);
      const sky: Sky = { eye: f.eye, moon };
      if (up) {
        if (f.seen.peace < 0.5) makeOff(up);
        sound(up.t, up.t + f.dt);
        if (!fly(up, f.dt, sky)) return rest();
        draw(up, f.eye);
        return;
      }
      // they wait, and are heard
      const [dx, dz] = [roost.home.x - f.eye.x, roost.home.z - f.eye.z];
      const off = Math.hypot(dx, dz);
      const lead = -F.calls[0]!.at;
      const fit = off > F.near && off < F.far && f.seen.peace > 0.9 && (g.overworld?.weather.amount ?? 0) < 0.25;
      if (!fit && wait < lead + 1 && heard === -Infinity) { // (not now: they stay where they are a while)
        wait = lead + 1;
        return;
      }
      if (wait > lead) {
        wait -= f.dt;
        return;
      }
      if (heard === -Infinity) { // all is ready: they wait for him to look toward them, or toward the moon
        const yaw = g.camera.yaw;
        const looks = Math.min(turned(yaw - Math.atan2(dx, dz)), turned(yaw - Math.atan2(moon.x, moon.z))) < F.sees;
        patience += f.dt;
        if (!looks && patience < F.waits) return;
        heard = -lead - 1;
      }
      const next = heard + f.dt;
      sound(heard, Math.min(next, 0)); // (the wings that go up at the first moment are the flight's, above)
      heard = next;
      if (heard >= 0) {
        up = newFlock(roost.home, roost.land, Math.floor(Math.random() * 2 ** 31));
        wait = Infinity;
      }
    },
  };
}

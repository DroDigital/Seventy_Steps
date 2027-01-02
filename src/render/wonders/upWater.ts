/**
 * R'lyeh's water falls upward (2027-01-01; docs/SKIES.md, Part II; data/wondersDeep.ts UP_WATER). The Call of Cthulhu: the geometry of the place "was all wrong. One could not be sure that the
 * sea and the ground were horizontal". No tale says this of its water: it is invented to fit that. Whatever is wet drips up. Drops gather on the stones and the sills, swell, let go and go up
 * into the dark, slowly at first and then quicker; some stones run with it, and have threads of it standing on their crests, as an eave has under it in a thaw; the pools and the shore let it go
 * with a ring. Each place has an up of its own, a little off ours. Here and there a drop stops in the air, and then goes on. A fight has little of it. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { UP_WATER } from '../../data/wondersDeep';
import { WORLD } from '../../data/tuning';
import type { Game } from '../../systems/components';
import { chunkContent } from '../../world/chunks';
import { holdAt } from '../../world/puddles';
import { SEA } from '../sea';
import { UP_DROP_FRAG, UP_DROP_VERT, UP_FILM_FRAG, UP_FILM_VERT, UP_THREAD_FRAG, UP_THREAD_VERT } from '../shaders/upWater';
import { LAID, laidOverMist, OVER_MIST } from '../overMist';
import { drawnSoftly } from '../softParticles';
import { worldUniforms } from '../worldMaterial';
import { chunksWithin } from './beds';
import { dripsUp, FROM, groundSprings, leanAt, type Spring, SQUARE, type Stone, stoneOf } from './upSprings';
import type { Wonder } from './wonder';

const U = UP_WATER;
const DROPS = 3600;
const THREADS = 800;
/** What the card is told of a drop that leaves the ground itself, and no stone's crest: the ground is wet there (shaders/upWater.ts aFrom). */
const SOIL = 0.25;

/** Four squares for a drop: itself, two that come after it, and its ring (shaders/upWater.ts UP_PART). */
function dropGeometry(): THREE.InstancedBufferGeometry {
  const at: number[] = [];
  const index: number[] = [];
  for (let part = 0; part < 4; part++) {
    index.push(...[0, 1, 2, 1, 3, 2].map((k) => part * 4 + k));
    for (const y of [-1, 1]) for (const x of [-1, 1]) at.push(x, y, part);
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setIndex(index);
  return geo;
}

function threadGeometry(): THREE.InstancedBufferGeometry {
  const LONG = 44;
  const at: number[] = [];
  const index: number[] = [];
  for (let k = 0; k <= LONG; k++) at.push(-1, k / LONG, 0, 1, k / LONG, 0);
  for (let k = 0; k < LONG; k++) index.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
  index.push(...[0, 1, 2, 1, 3, 2].map((k) => at.length / 3 + k)); // (and a square for the wet ground it stands on)
  for (const y of [-1, 1]) for (const x of [-1, 1]) at.push(x, y, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setIndex(index);
  return geo;
}

export function createUpWater(scene: THREE.Object3D, g: Game): Wonder {
  const W = worldUniforms;
  const shared = {
    uTime: W.uTime, uRes: W.uRes, uCamPos: W.uCamPos, uAmbient: W.uAmbient, uLightDir: W.uLightDir, uLightColor: W.uLightColor, uMoonRound: W.uMoonRound, uFogColor: W.uFogColor,
    uLanternPos: W.uLanternPos, uLanternColor: W.uLanternColor, uLanternRange: W.uLanternRange, uLanternDecay: W.uLanternDecay, uLamps: W.uLamps, uLampColors: W.uLampColors,
    uSpriteTints: W.uSpriteTints, uGradeShare: W.uGradeShare, uChop: SEA.chop, uSoftDepth: { value: null }, uSoft: { value: 0 }, ...OVER_MIST,
    uLeft: { value: 1 }, uNear: { value: new THREE.Vector2(U.near, U.rise) },
  };
  const laid = (vertexShader: string, fragmentShader: string): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: shared, vertexShader, fragmentShader, ...LAID });
  const ofFilm = new THREE.ShaderMaterial({
    uniforms: shared, vertexShader: UP_FILM_VERT, fragmentShader: UP_FILM_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const sheetOn = (geo: THREE.BufferGeometry): THREE.Mesh => {
    const mesh = drawnSoftly(new THREE.Mesh(geo, ofFilm));
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const batch = (geo: THREE.InstancedBufferGeometry, most: number): readonly THREE.InstancedBufferAttribute[] => [['aFrom', 4], ['aOwn', 4], ['aLean', 2]].map(([name, n]) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(most * (n as number)), n as number).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name as string, a);
    return a;
  });
  const [dropGeo, threadGeo] = [dropGeometry(), threadGeometry()];
  const [dropFrom, dropOwn, dropLean] = batch(dropGeo, DROPS) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  const [threadFrom, threadOwn, threadLean] = batch(threadGeo, THREADS) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  dropGeo.instanceCount = threadGeo.instanceCount = 0;
  const [drops, threads] = [new THREE.Mesh(dropGeo, laid(UP_DROP_VERT, UP_DROP_FRAG)), new THREE.Mesh(threadGeo, laid(UP_THREAD_VERT, UP_THREAD_FRAG))].map(laidOverMist) as [THREE.Mesh, THREE.Mesh];
  drops.visible = threads.visible = drops.frustumCulled = threads.frustumCulled = false;
  const speck = new THREE.BufferGeometry(); // (so that the sheet's program is made with the others, before the first stone that runs is met)
  speck.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  speck.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
  sheetOn(speck);

  const stones = new Map<string, { at: Stone; film: THREE.Mesh | null; x: number; z: number }>();
  const squares = new Map<string, Spring[]>();
  let [looked, stale] = [0, true];
  let from = { x: NaN, z: NaN };
  const between = ([lo, hi]: readonly [number, number], t: number): number => lo + (hi - lo) * t;
  const number = (seed: number, k: number): number => (seed * (97.13 + 31.7 * k) + 0.37 * k) % 1;

  const drop = (id: string): void => {
    const s = stones.get(id)!;
    if (s.film) {
      s.film.geometry.dispose();
      scene.remove(s.film);
    }
    stones.delete(id);
  };
  /** Reads the stones about the eye, one at a time, and the ground, a square at a time; the nearest first. */
  const look = (eye: V3): void => {
    const keep = new Set<string>();
    let next: { id: string; d: number; make: () => void } | null = null;
    for (const [cx, cz] of chunksWithin(eye.x, eye.z, U.near)) chunkContent(cx, cz).props.forEach((p, i) => {
      const d = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (d > U.near || !dripsUp(p)) return;
      const id = `${cx},${cz},${i}`;
      keep.add(id);
      if (stones.has(id) || (next && next.d < d)) return;
      next = { id, d, make: () => {
        const at = stoneOf(p, U.region, (Math.abs(p.seed) * 7919 + i) % 2147483647);
        stones.set(id, { at, film: at.film && sheetOn(at.film), x: p.x, z: p.z });
      } };
    });
    for (const id of [...stones.keys()]) if (!keep.has(id)) drop(id), (stale = true);
    const n = Math.ceil(U.sea.near / SQUARE);
    const [ci, cj] = [Math.floor(eye.x / SQUARE), Math.floor(eye.z / SQUARE)];
    const held = new Set<string>();
    let square: { key: string; i: number; j: number; d: number } | null = null;
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
      const d = Math.hypot((i + 0.5) * SQUARE - eye.x, (j + 0.5) * SQUARE - eye.z);
      if (d > U.sea.near + SQUARE) continue;
      const key = `${i},${j}`;
      held.add(key);
      if (!squares.has(key) && (!square || d < square.d)) square = { key, i, j, d };
    }
    for (const key of [...squares.keys()]) if (!held.has(key)) squares.delete(key), (stale = true);
    const todo = next as { make: () => void } | null;
    const ground = square as { key: string; i: number; j: number } | null;
    if (todo) todo.make(), (stale = true);
    if (ground) squares.set(ground.key, groundSprings(ground.i, ground.j, (x, y, z) => holdAt(g, x, y, z))), (stale = true);
  };
  /** Hands the card all that is within reach of `eye`. */
  const lay = (eye: V3): void => {
    let n = 0;
    const put = (s: Spring, near: number, off = 0): void => {
      if (n >= DROPS || Math.hypot(s.x - eye.x, s.z - eye.z) > near) return;
      const lean = leanAt(s.x, s.z);
      dropFrom.setXYZW(n, s.x, s.y, s.z, s.from || off);
      dropOwn.setXYZW(n, between(U.size, number(s.seed, 1)), between(U.every, number(s.seed, 2)), s.seed, number(s.seed, 3));
      dropLean.setXY(n, lean[0], lean[1]);
      n++;
    };
    const near = [...squares.values()].flat().sort((p, q) => Math.hypot(p.x - eye.x, p.z - eye.z) - Math.hypot(q.x - eye.x, q.z - eye.z));
    let m = 0;
    const thread = (s: Spring, side: 1 | -1): void => {
      if (m >= THREADS) return;
      const lean = leanAt(s.x, s.z);
      threadFrom.setXYZW(m, s.x, s.y - 0.01, s.z, side * U.thread.width * (0.7 + 0.8 * number(s.seed, 1)));
      threadOwn.setXYZW(m, between(U.high, number(s.seed, 2)), s.seed, between(U.thread.breaks, number(s.seed, 4)), number(s.seed, 3));
      threadLean.setXY(m, lean[0], lean[1]);
      m++;
    };
    for (const { at } of stones.values()) {
      for (const s of at.springs) put(s, U.near);
      for (const s of at.threads) thread(s, 1);
    }
    for (const s of near) {
      if (s.from !== FROM.thread) put(s, s.from === FROM.sea ? U.sea.near : s.from === FROM.pool ? U.pool.near : U.ground.near, SOIL);
      else if (Math.hypot(s.x - eye.x, s.z - eye.z) < U.eaves.near) thread(s, -1);
    }
    [dropGeo.instanceCount, threadGeo.instanceCount] = [n, m];
    for (const a of [dropFrom, dropOwn, dropLean, threadFrom, threadOwn, threadLean]) a.needsUpdate = true;
  };
  return {
    names: ['upwater', 'uppool'],
    regions: [U.region],
    places: (name) => (name === 'uppool' ? [...squares.values()].map((l) => l.filter((s) => s.from === FROM.pool && s.y > WORLD.seaLevel)).filter((l) => l.length > 5).map((l) => l[0]!) : [...stones.values()].filter((s) => s.at.threads.length > 1).map((s) => ({ x: s.x, y: s.at.top.y, z: s.z }))),
    update(f, here) {
      if (!here) {
        if (!stones.size && !squares.size) return;
        for (const id of [...stones.keys()]) drop(id);
        squares.clear();
        [drops.visible, threads.visible, stale, from] = [false, false, true, { x: NaN, z: NaN }];
        return;
      }
      if ((looked -= f.dt) <= 0) {
        looked = 0.06;
        look(f.eye);
      }
      if (stale || Math.hypot(f.eye.x - from.x, f.eye.z - from.z) > 3) {
        lay(f.eye);
        [stale, from] = [false, { x: f.eye.x, z: f.eye.z }];
      }
      shared.uLeft.value = U.fight + (1 - U.fight) * f.seen.peace;
      [drops.visible, threads.visible] = [dropGeo.instanceCount > 0, threadGeo.instanceCount > 0];
      for (const s of stones.values()) if (s.film) s.film.visible = Math.hypot(s.x - f.eye.x, s.z - f.eye.z) < U.film.near + 3;
    },
  };
}

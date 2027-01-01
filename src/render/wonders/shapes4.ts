/**
 * The Shapes over the Shore Beyond (2027-01-01; docs/SKIES.md, Part II; data/wondersDeep.ts SHAPES). Through the Gates of the Silver Key has the Shapes on their pedestals and the truth that what we
 * see is a cut through something of more dimensions; The Dreams in the Witch House has bubbles and a small polyhedron that take notice of a dreamer. So: bodies of four dimensions
 * (polytopes.ts), of films as thin as a bubble's (shaders/shapes4.ts), that turn in two planes at once and never the same way again, going slower through each figure the eye can hold. Two of them are
 * vast, far out behind the towers, and faint; one hangs over the water and one over the sand; and small ones are about the land, over his head, each at a height of its own. And a cluster of bubbles
 * with a small quick body after it keeps its distance, goes where he goes, and comes nearer if he stands still. Those that are near lay a little light on the sand and the mist under them, and are seen in
 * the wet of it. A fight dims them. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { createRng } from '../../core/rng';
import { getRegion } from '../../data/regions';
import { SHAPES, type ShapeDef, type ShapeForm } from '../../data/wondersDeep';
import { chunkContent } from '../../world/chunks';
import { worldLayout } from '../../world/placements';
import { inDungeon, surface } from '../../world/terrain';
import { regionAt, toWorld } from '../../world/worldMap';
import { LAID, laidOverMist, OVER_MIST } from '../overMist';
import { BUBBLE4_FRAG, BUBBLE4_VERT, FILM4_FRAG, FILM4_VERT, SEAM4_FRAG, SEAM4_VERT, UNDER4_FRAG, UNDER4_VERT } from '../shaders/shapes4';
import { worldUniforms } from '../worldMaterial';
import { chunksWithin } from './beds';
import type { GlowLights } from './glowLights';
import { after, type Body4, type Bubble4, cell16, cell24, cell5, cell8, duocylinder, type M4, sliceOf, turn, type V4 } from './polytopes';
import type { Wonder } from './wonder';

const TAU = Math.PI * 2;
const FORMS: Record<ShapeForm, () => Body4> = { cell24, cell8, cell16, cell5, duocylinder };
const CUTS = 7; // pieces to a side of a film: it is bent, and its edge is seen against the sky
const minus = (a: V4, b: V4): V4 => [a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]];
const blend = (all: readonly (readonly [V4, number])[]): V4 => [0, 1, 2, 3].map((i) => all.reduce((sum, [p, k]) => sum + p[i]! * k, 0)) as unknown as V4;

/** Its seams as ribbons. */
export function seamGeometry4(b: Body4): THREE.InstancedBufferGeometry {
  const geo = new THREE.InstancedBufferGeometry();
  const at: number[] = [];
  const index: number[] = [];
  const cuts = CUTS + 3;
  for (let k = 0; k <= cuts; k++) at.push(-1, k / cuts, 0, 1, k / cuts, 0);
  for (let k = 0; k < cuts; k++) index.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setIndex(index);
  geo.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(b.edges.flatMap(([i]) => [...b.points[i]!])), 4));
  geo.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(b.edges.flatMap(([, j]) => [...b.points[j]!])), 4));
  geo.setAttribute('aOwn', new THREE.InstancedBufferAttribute(new Float32Array(b.edges.map((_, k) => (k * 0.6180339 + 0.1) % 1)), 1));
  geo.instanceCount = b.edges.length;
  return geo;
}

/** Its films, each cut small; the two ways a film goes from a point are its sides there (round a round body, as that bends, which has no seams). */
export function filmGeometry4(b: Body4): THREE.BufferGeometry {
  const [p, u, v, side, own]: [number[], number[], number[], number[], number[]] = [[], [], [], [], []];
  b.faces.forEach((face, n) => {
    const c = face.map((i) => b.points[i]!);
    const chance = b.edges.length ? (n * 0.6180339 + 0.1) % 1 : Math.floor((n * 3) / b.faces.length) / 3;
    const put = (at: V4, across: V4, along: V4, sides: readonly number[]): void => {
      p.push(...at);
      u.push(...across);
      v.push(...along);
      side.push(...sides);
      own.push(chance);
    };
    if (!b.edges.length) {
      for (const k of [0, 1, 2, 0, 2, 3]) put(c[k]!, [-c[k]![1], c[k]![0], 0, 0], [0, 0, -c[k]![3], c[k]![2]], [1, 1, 1, 1]);
    } else if (c.length === 3) {
      const [A, B, C] = c as [V4, V4, V4];
      const at = (i: number, j: number): void => {
        const [s, t] = [i / CUTS, j / CUTS];
        put(blend([[A, 1 - s - t], [B, s], [C, t]]), minus(B, A), minus(C, A), [1 - s - t, s, t, 1]);
      };
      for (let i = 0; i < CUTS; i++) for (let j = 0; i + j < CUTS; j++) {
        at(i, j), at(i + 1, j), at(i, j + 1);
        if (i + j + 1 < CUTS) at(i + 1, j), at(i + 1, j + 1), at(i, j + 1);
      }
    } else {
      const [A, B, C, D] = c as [V4, V4, V4, V4];
      const at = (i: number, j: number): void => {
        const [s, t] = [i / CUTS, j / CUTS];
        put(blend([[A, (1 - s) * (1 - t)], [B, s * (1 - t)], [C, s * t], [D, (1 - s) * t]]), minus(B, A), minus(D, A), [s, 1 - s, t, 1 - t]);
      };
      for (let i = 0; i < CUTS; i++) for (let j = 0; j < CUTS; j++) at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((p.length / 4) * 3), 3));
  for (const [name, all] of [['aP', p], ['aU', u], ['aV', v], ['aSide', side]] as const) geo.setAttribute(name, new THREE.Float32BufferAttribute(all, 4));
  geo.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 1));
  return geo;
}

/** A small one about the land: always the same, and in the same place. */
export interface SmallShape { x: number; y: number; z: number; floor: number; def: Omit<ShapeDef, 'at' | 'high'>; own: number }
/** That of the square (i, j) of the land, if it has one. None hangs in a horror's court, nor where something taller stands in it. */
export function smallShapeOf(i: number, j: number): SmallShape | null {
  const { small } = SHAPES;
  const rng = createRng(((i + 4096) * 8192 + (j + 4096)) ^ 0x346421);
  rng();
  const r = Array.from({ length: 12 }, () => rng());
  if (r[0]! > small.share) return null;
  const between = ([lo, hi]: readonly [number, number], t: number): number => lo + (hi - lo) * t;
  const size = between(small.size, r[3]! ** 1.6);
  const most = size * 1.45;
  for (let k = 0; k < 6; k++) { // the first of a few places in its square where it hangs free
    const [x, z] = [(i + ((r[1]! + k * 0.37) % 1)) * small.cell, (j + ((r[2]! + k * 0.61) % 1)) * small.cell];
    if (regionAt(x, z)?.id !== SHAPES.region || inDungeon(x, z) || worldLayout().arenas.some((a) => Math.hypot(a.x - x, a.z - z) < a.radius + 12)) continue;
    let floor = surface(x, z);
    for (let a = 0; a < 6; a++) floor = Math.max(floor, surface(x + Math.sin(a) * most, z + Math.cos(a) * most));
    const y = floor + most + between(small.clear, r[4]! ** 1.5);
    if (!chunksWithin(x, z, 12).every(([cx, cz]) => chunkContent(cx, cz).props.every((p) => p.y + p.h < y - most - 0.5 || Math.hypot(p.x - x, p.z - z) > most + Math.max(p.w, p.d)))) continue;
    return {
      x, y, z, floor, own: r[5]!,
      def: {
        form: small.forms[Math.floor(r[6]! * small.forms.length)]!, size, eye: between(small.eye, r[7]!), round: between(small.round, r[8]!), turns: [between(small.turns, r[9]!), between(small.turns, r[10]!)],
        lingers: 1, thread: size * small.thread, tone: r[11]!, strong: small.strong,
      },
    };
  }
  return null;
}

/** How far round it is at `time`, `round` seconds to a turn, slower through each of the `lingers` figures of it. */
export const angleAt = (time: number, round: number, lingers: number): number => {
  const a = (time / round) * TAU;
  return a - (0.86 * Math.sin(lingers * a)) / lingers;
};

const LEANS = after(turn(1, 2, 0.42), turn(0, 1, 0.27)); // (so that none stands square to us)
/** How a body is turned at `time`. */
export const turnAt = (time: number, turns: readonly [number, number], lingers: number, own: number): M4 =>
  after(LEANS, after(turn(0, 3, angleAt(time + own * turns[0], turns[0], lingers) + 0.35 * own), after(turn(1, 2, angleAt(time + own * turns[1], turns[1], lingers)), turn(0, 2, own * 3))));

interface Shown {
  at: THREE.Vector3;
  meshes: readonly THREE.Mesh[];
  wear(def: Omit<ShapeDef, 'at' | 'high'>): void;
  turned(m: M4): void;
  strong(x: number): void;
  sand(level: number): void;
}

const MOST_LIGHTS = 24;

export function createShapes4(scene: THREE.Object3D, lights: Pick<GlowLights, 'put'>): Wonder {
  const W = worldUniforms;
  const shared = { ...OVER_MIST, uCamPos: W.uCamPos, uRes: W.uRes, uTime: W.uTime };
  type Own = Record<string, THREE.IUniform>;
  const laid = (vertexShader: string, fragmentShader: string, own: Own): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: { ...shared, ...own }, vertexShader, fragmentShader, ...LAID });
  /** With the sky, before the far silhouettes (as those are drawn: render/skyline.ts). */
  const farOut = (vertexShader: string, fragmentShader: string, own: Own): THREE.ShaderMaterial => new THREE.ShaderMaterial({
    uniforms: { ...shared, ...own }, vertexShader, fragmentShader, defines: { FAR_OUT: '' }, transparent: false, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const meshOf = (geo: THREE.BufferGeometry, m: THREE.ShaderMaterial, order: number, far = false): THREE.Mesh => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.visible = mesh.frustumCulled = false;
    mesh.renderOrder = order;
    if (far) scene.add(mesh);
    else laidOverMist(mesh);
    return mesh;
  };
  /** Its own numbers, and those of its image in the sand. */
  const twice = (own: Own): [Own, Own, THREE.Vector2] => {
    const sand = new THREE.Vector2(1, 0);
    return [{ ...own, uShore: { value: new THREE.Vector2() } }, { ...own, uShore: { value: sand } }, sand];
  };
  const made = new Map<ShapeForm, readonly [THREE.BufferGeometry, THREE.BufferGeometry]>();
  const geometries = (form: ShapeForm): readonly [THREE.BufferGeometry, THREE.BufferGeometry] => {
    const b = made.has(form) ? null : FORMS[form]();
    if (b) made.set(form, [filmGeometry4(b), seamGeometry4(b)]);
    return made.get(form)!;
  };
  const stand = (far = false): Shown => {
    const [at, m, strong, size, tone] = [new THREE.Vector3(), new THREE.Matrix4(), { value: 1 }, new THREE.Vector4(), { value: 0 }];
    const [it, image, sand] = twice({ uAt: { value: at }, uTurn: { value: m }, uBody: { value: size }, uStrong: strong, uTone: tone });
    const [film, seams] = geometries('cell24');
    const make = far ? farOut : laid;
    const meshes = (far ? [it] : [image, it]).flatMap((own, k) => [meshOf(film, make(FILM4_VERT, FILM4_FRAG, own), far ? -999.6 : k * 2, far), meshOf(seams, make(SEAM4_VERT, SEAM4_FRAG, own), far ? -999.5 : k * 2 + 1, far)]);
    return {
      at, meshes,
      wear(def) {
        size.set(def.size, def.eye, def.thread, def.round);
        tone.value = def.tone;
        meshes.forEach((mesh, k) => (mesh.geometry = geometries(def.form)[k % 2]!));
      },
      turned: ([a, b, c, d]) => void m.set(...a, ...b, ...c, ...d),
      strong: (x) => void (strong.value = x),
      sand: (level) => void (sand.y = level),
    };
  };
  const show = (meshes: readonly THREE.Mesh[], on: boolean): void => {
    for (const mesh of meshes) mesh.visible = on && (mesh.geometry as THREE.InstancedBufferGeometry).instanceCount !== 0;
  };

  const region = getRegion(SHAPES.region)!;
  const fixed = [...SHAPES.vast, ...SHAPES.bodies].map((def, k) => {
    const shown = stand(k < SHAPES.vast.length);
    const at = toWorld(region, def.at);
    shown.wear(def);
    shown.at.set(at.x, region.biome.base + def.high, at.z);
    return { def, own: (k * 0.618 + 0.21) % 1, shown };
  });
  const squares = new Map<string, SmallShape | null>();
  const slots = Array.from({ length: SHAPES.small.most }, () => ({ shown: stand(), holds: null as SmallShape | null }));

  // The two of the other tale: the bubbles, and the small one after them.
  const { pair } = SHAPES;
  const rng = createRng(0x77697463);
  const among = (lo: number, hi: number): number => lo + (hi - lo) * rng();
  const bubbles: Bubble4[] = Array.from({ length: pair.bubbles }, () => {
    const breadth = pair.breadth[0] + (pair.breadth[1] - pair.breadth[0]) * rng() ** 1.7; // (more small than large)
    const away = pair.size * Math.sqrt(rng());
    const [a, b] = [rng() * TAU, Math.acos(2 * rng() - 1)];
    const w = among(-0.75, 0.75) * pair.size;
    return {
      at: [away * Math.sin(b) * Math.cos(a), 0.75 * away * Math.cos(b), away * Math.sin(b) * Math.sin(a), w],
      half: [breadth, breadth * pair.long, breadth, breadth * pair.long * 1.5], // (longest along the fourth way: it is long in coming and going)
      lies: after(turn(0, 1, among(-1.4, 1.4)), after(turn(1, 2, among(-1.4, 1.4)), turn(2, 3, among(-0.8, 0.8)))),
    };
  });
  const ball = new THREE.IcosahedronGeometry(1, 4);
  const bubbleGeo = new THREE.InstancedBufferGeometry();
  bubbleGeo.setAttribute('position', ball.getAttribute('position'));
  bubbleGeo.setAttribute('normal', ball.getAttribute('position')); // (of a ball of one, the same)
  const batch = (geo: THREE.InstancedBufferGeometry, many: number, name: string, n: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(many * n), n).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const [ax, ay, az, mid, share] = [['aX', 3], ['aY', 3], ['aZ', 3], ['aMid', 4], ['aShare', 1]].map(([name, n]) => batch(bubbleGeo, pair.bubbles, name as string, n as number)) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  const [pairAt, pairStrong] = [new THREE.Vector3(), { value: 0 }];
  const [bubbleIt, bubbleImage, bubbleSand] = twice({ uAt: { value: pairAt }, uStrong: pairStrong, uTone: { value: 0.1 } });
  const cluster = [bubbleImage, bubbleIt].map((own, k) => meshOf(bubbleGeo, laid(BUBBLE4_VERT, BUBBLE4_FRAG, own), 4 + k));
  const small = stand();
  small.wear({ ...pair.small, form: 'cell24', lingers: 1, tone: 0.35, strong: 1 });

  // Their light in the mist under them.
  const underGeo = new THREE.InstancedBufferGeometry();
  underGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  underGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const [underAt, underTint] = [batch(underGeo, MOST_LIGHTS, 'aAt', 4), batch(underGeo, MOST_LIGHTS, 'aTint', 3)];
  underGeo.instanceCount = 0;
  const under = meshOf(underGeo, laid(UNDER4_VERT, UNDER4_FRAG, {}), -2);
  const cold = SHAPES.tints[0];
  const warm = SHAPES.tints[1];
  /** One of `size` at `at` lights what is under it: the sand, and the mist there. */
  const light = (at: V3, floor: number, size: number, tone: number, strong: number): void => {
    const n = underGeo.instanceCount;
    const t = 0.5 + 0.5 * Math.cos(tone * TAU);
    const tint = [0, 1, 2].map((k) => warm[k]! + (cold[k]! - warm[k]!) * t);
    const over = Math.max(0, at.y - floor - size);
    const reach = size * SHAPES.lays.reach + SHAPES.lays.more + over * 0.5;
    const near = strong / (1 + over * 0.12);
    lights.put(at.x, Math.min(at.y, floor + reach * 0.5), at.z, reach, tint, SHAPES.lays.gain * near);
    if (n >= MOST_LIGHTS) return;
    underAt.setXYZW(n, at.x, floor + 1.1, at.z, size * 2.2 + 2.5 + over * 0.3);
    underTint.setXYZ(n, tint[0]! * SHAPES.lays.mist * near, tint[1]! * SHAPES.lays.mist * near, tint[2]! * SHAPES.lays.mist * near);
    underGeo.instanceCount = n + 1;
  };

  const go = { x: 0, z: 0, y: 0, vx: 0, vz: 0, bear: 2.1, here: 0, placed: false };
  /** Where they go: round him at their distance, each way a little, never in haste; left far behind, they are found again farther on. */
  const follow = (me: V3, still: number, peace: number, dt: number): void => {
    let [dx, dz] = [go.x - me.x, go.z - me.z];
    let off = Math.hypot(dx, dz);
    if (!go.placed || off > 125) {
      go.bear += go.placed ? 0.7 : 0;
      const b = go.bear;
      Object.assign(go, { x: me.x + Math.sin(b) * (pair.off + 24), z: me.z + Math.cos(b) * (pair.off + 24), vx: 0, vz: 0, here: 0, y: NaN, placed: true });
      [dx, dz] = [go.x - me.x, go.z - me.z];
      off = Math.hypot(dx, dz);
    }
    const wants = still > pair.still && peace > 0.9 ? pair.comes : pair.off;
    const pull = Math.max(-1, Math.min(1, (wants - off) / 12));
    const haste = pair.pace * (1 + Math.max(0, off - pair.off) / 14 + Math.max(0, pair.comes - off) / 5);
    const [ux, uz] = [dx / Math.max(off, 0.1), dz / Math.max(off, 0.1)];
    const [wx, wz] = [(ux * pull + uz * 0.34) * haste, (uz * pull - ux * 0.34) * haste];
    const ease = 1 - Math.exp(-dt * 0.5);
    go.vx += (wx - go.vx) * ease;
    go.vz += (wz - go.vz) * ease;
    go.x += go.vx * dt;
    go.z += go.vz * dt;
    go.here = Math.min(1, go.here + dt / 6);
  };
  const put = (time: number, dt: number): void => {
    const floor = surface(go.x, go.z) + pair.high;
    go.y = Number.isNaN(go.y) ? floor : go.y + (floor - go.y) * (1 - Math.exp(-dt * 0.4));
    pairAt.set(go.x, go.y + 0.5 * Math.sin(time * 0.31), go.z);
    const m = after(turn(0, 3, (time / pair.turns[0]) * TAU), turn(1, 2, (time / pair.turns[1]) * TAU));
    bubbles.forEach((b, k) => {
      const s = sliceOf(b, m);
      share.setX(k, s?.share ?? 0);
      if (!s) {
        for (const a of [ax, ay, az]) a.setXYZ(k, 0, 0, 0);
        return;
      }
      ax.setXYZ(k, ...s.cols[0]!);
      ay.setXYZ(k, ...s.cols[1]!);
      az.setXYZ(k, ...s.cols[2]!);
      mid.setXYZW(k, s.at[0], s.at[1], s.at[2], (k * 0.618) % 1);
    });
    for (const a of [ax, ay, az, mid, share]) a.needsUpdate = true;
    const lap = (time / pair.small.lap) * TAU;
    small.at.set(pairAt.x + Math.cos(lap) * pair.small.about, pairAt.y + 1.3 * Math.sin(lap * 2.3), pairAt.z + Math.sin(lap) * pair.small.about);
    small.turned(turnAt(time, pair.small.turns, 1, 0.3));
  };

  let [shown, level] = [false, NaN];
  /** Each small one within sight has a slot; one whose slot it was is out of it by then. */
  const choose = (eye: V3, time: number, calm: number): void => {
    const { near, rise, cell } = SHAPES.small;
    const [n, ci, cj] = [Math.ceil(near / cell), Math.floor(eye.x / cell), Math.floor(eye.z / cell)];
    let next: [string, number, number, number] | null = null; // (the land is asked about one square at a time, the nearest first)
    const want: SmallShape[] = [];
    const off = (p: { x: number; z: number }): number => Math.hypot(p.x - eye.x, p.z - eye.z);
    for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
      const key = `${i},${j}`;
      const it = squares.get(key);
      if (it && off(it) < near) want.push(it);
      if (it !== undefined) continue;
      const d = off({ x: (i + 0.5) * cell, z: (j + 0.5) * cell });
      if (d < near + cell && (!next || d < next[3])) next = [key, i, j, d];
    }
    if (next) squares.set(next[0], smallShapeOf(next[1], next[2]));
    want.sort((p, q) => off(p) - off(q)).splice(slots.length);
    for (const s of slots) if (s.holds && !want.includes(s.holds)) s.holds = null;
    const last = want.length === slots.length ? off(want[want.length - 1]!) : near; // (if there are more than slots, the farthest is as good as gone)
    for (const p of want) {
      let slot = slots.find((s) => s.holds === p);
      if (!slot) {
        slot = slots.find((s) => !s.holds)!;
        slot.holds = p;
        slot.shown.wear(p.def);
      }
      const bob = 0.25 * Math.sin(time * 0.23 + p.own * 40);
      slot.shown.at.set(p.x, p.y + bob, p.z);
      slot.shown.turned(turnAt(time, p.def.turns, p.def.lingers, p.own));
      const seen = Math.min(1, Math.max(0, (Math.min(near, last + 1) - off(p)) / rise)) * calm;
      slot.shown.strong(p.def.strong * seen);
      slot.shown.sand(p.floor);
      light(slot.shown.at, p.floor, p.def.size, p.def.tone, seen);
    }
    for (const s of slots) show(s.shown.meshes, s.holds !== null);
  };
  return {
    names: ['shapes', 'bubbles', 'smallshapes'],
    regions: [SHAPES.region],
    places: (name) => (!shown ? [] : name === 'bubbles' ? [pairAt] : name === 'smallshapes' ? slots.flatMap((s) => (s.holds ? [s.shown.at] : [])) : fixed.slice(SHAPES.vast.length).map((b) => b.shown.at)),
    update(f, here) {
      underGeo.instanceCount = 0;
      if (here !== shown) {
        for (const b of fixed) show(b.shown.meshes, here);
        show([...cluster, ...small.meshes], here);
        for (const s of slots) show(s.shown.meshes, false), (s.holds = null);
        under.visible = false;
        [shown, level, go.placed] = [here, NaN, false];
      }
      if (!here) return;
      const sand = surface(f.seen.me.x, f.seen.me.z);
      level = Number.isNaN(level) ? sand : level + (sand - level) * (1 - Math.exp(-f.dt * 1.5));
      const calm = SHAPES.fight + (1 - SHAPES.fight) * f.seen.peace;
      for (const { def, own, shown: s } of fixed) {
        s.turned(turnAt(f.time, def.turns, def.lingers, own));
        s.strong(def.strong * calm);
        s.sand(level);
      }
      choose(f.eye, f.time, calm);
      follow(f.seen.me, f.seen.still, f.seen.peace, f.dt);
      put(f.time, f.dt);
      const near = Math.hypot(go.x - f.eye.x, go.z - f.eye.z);
      const seen = go.here * f.seen.peace * Math.min(1, Math.max(0, (near - 7) / 8));
      pairStrong.value = seen * pair.strong;
      small.strong(seen);
      small.sand(surface(go.x, go.z));
      bubbleSand.y = surface(go.x, go.z);
      light(pairAt, surface(go.x, go.z), pair.size * 0.7, 0.1, seen * 0.8);
      under.visible = underGeo.instanceCount > 0;
      underAt.needsUpdate = underTint.needsUpdate = true;
    },
  };
}

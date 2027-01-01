/**
 * The Shapes over the Shore Beyond (2027-01-01; docs/SKIES.md, Part II; data/wondersDeep.ts SHAPES). Through the Gates of the Silver Key has the Shapes on their pedestals and the truth that what we
 * see is a cut through something of more dimensions; The Dreams in the Witch House has bubbles and a small polyhedron that take notice of a dreamer. So: bodies of four dimensions
 * (polytopes.ts), very large and far out, that turn in two planes at once and never the same way again, going slower through each figure the eye can hold; and a cluster of bubbles with a small quick
 * body after it that keeps its distance, goes where he goes, and comes nearer if he stands still. They are lit as the realm's own motes are, and seen in the wet sand. A fight dims them.
 * Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { createRng } from '../../core/rng';
import { getRegion } from '../../data/regions';
import { SHAPES, type ShapeDef } from '../../data/wondersDeep';
import { surface } from '../../world/terrain';
import { toWorld } from '../../world/worldMap';
import { LAID, laidOverMist, OVER_MIST } from '../overMist';
import { BUBBLE4_FRAG, BUBBLE4_VERT, FILM4_FRAG, FILM4_VERT, THREAD4_FRAG, THREAD4_VERT } from '../shaders/shapes4';
import { worldUniforms } from '../worldMaterial';
import { after, type Body4, type Bubble4, cell16, cell24, cell8, duocylinder, type M4, sliceOf, turn, type V4 } from './polytopes';
import type { Wonder } from './wonder';

const TAU = Math.PI * 2;
const RINGS = 8; // lines of the round one's sheet from one of its threads to the next
const FORMS: Record<ShapeDef['form'], () => Body4> = { cell24, cell8, cell16, duocylinder: () => duocylinder(56, RINGS) };
const minus = (a: V4, b: V4): number[] => [a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]];

/** Its edges as ribbons, `cuts` pieces long. */
export function threadGeometry4(b: Body4, cuts: number): THREE.InstancedBufferGeometry {
  const geo = new THREE.InstancedBufferGeometry();
  const at: number[] = [];
  const index: number[] = [];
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

/** Its faces; the two ways a face goes from a point are its sides there (round a round thing, as it bends, whose threads stand `every` lines apart). */
export function filmGeometry4(b: Body4, every = 0): THREE.BufferGeometry {
  const [p, u, v, side]: [number[], number[], number[], number[]] = [[], [], [], []];
  const many = Math.round(Math.sqrt(b.faces.length));
  b.faces.forEach((face, n) => {
    for (let k = 2; k < face.length; k++) for (const i of [0, k - 1, k]) {
      const q = b.points[face[i]!]!;
      p.push(...q);
      u.push(...(every ? [-q[1], q[0], 0, 0] : minus(b.points[face[1]!]!, b.points[face[0]!]!)));
      v.push(...(every ? [0, 0, -q[3], q[2]] : minus(b.points[face[2]!]!, b.points[face[0]!]!)));
      if (face.length === 3) side.push(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0, 1);
      else {
        const [x, y] = [i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0];
        const [s, t] = every ? [((Math.floor(n / many) % every) + x) / every, ((n % many % every) + y) / every] : [x, y];
        side.push(s, 1 - s, t, 1 - t);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((p.length / 4) * 3), 3));
  for (const [name, all] of [['aP', p], ['aU', u], ['aV', v], ['aSide', side]] as const) geo.setAttribute(name, new THREE.Float32BufferAttribute(all, 4));
  return geo;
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
  turned(m: M4): void;
  strong(x: number): void;
  sand(level: number): void;
}

export function createShapes4(): Wonder {
  const W = worldUniforms;
  const shared = { ...OVER_MIST, uCamPos: W.uCamPos, uRes: W.uRes, uTime: W.uTime, uLightDir: W.uLightDir };
  const material = (vertexShader: string, fragmentShader: string, own: Record<string, THREE.IUniform>): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: { ...shared, ...own }, vertexShader, fragmentShader, ...LAID });
  const meshOf = (geo: THREE.BufferGeometry, m: THREE.ShaderMaterial, order: number): THREE.Mesh => {
    const mesh = laidOverMist(new THREE.Mesh(geo, m));
    mesh.visible = mesh.frustumCulled = false;
    mesh.renderOrder = order;
    return mesh;
  };
  /** Its own numbers, and those of its image in the sand. */
  const twice = (own: Record<string, THREE.IUniform>): [Record<string, THREE.IUniform>, Record<string, THREE.IUniform>, THREE.Vector2] => {
    const sand = new THREE.Vector2(1, 0);
    return [{ ...own, uShore: { value: new THREE.Vector2() } }, { ...own, uShore: { value: sand } }, sand];
  };
  const made = new Map<string, readonly [THREE.BufferGeometry, THREE.BufferGeometry]>();
  const geometries = (form: ShapeDef['form']): readonly [THREE.BufferGeometry, THREE.BufferGeometry] => {
    const had = made.get(form);
    if (had) return had;
    const b = FORMS[form]();
    const both = [filmGeometry4(b, form === 'duocylinder' ? RINGS : 0), threadGeometry4(b, form === 'duocylinder' ? 1 : 6)] as const;
    made.set(form, both);
    return both;
  };
  const stand = (form: ShapeDef['form'], size: number, eye: number, thread: number, near: readonly number[], far: readonly number[]): Shown => {
    const [film, threads] = geometries(form);
    const [at, m, strong] = [new THREE.Vector3(), new THREE.Matrix4(), { value: 1 }];
    const [it, image, sand] = twice({
      uAt: { value: at }, uTurn: { value: m }, uBody: { value: new THREE.Vector3(size, eye, thread) }, uStrong: strong,
      uNearer: { value: new THREE.Vector3(...near) }, uFarther: { value: new THREE.Vector3(...far) },
    });
    const meshes = [image, it].flatMap((own, k) => [meshOf(film, material(FILM4_VERT, FILM4_FRAG, own), k * 2), meshOf(threads, material(THREAD4_VERT, THREAD4_FRAG, own), k * 2 + 1)]);
    return {
      at, meshes,
      turned: ([a, b, c, d]) => void m.set(...a, ...b, ...c, ...d),
      strong: (x) => void (strong.value = x),
      sand: (level) => void (sand.y = level),
    };
  };
  const show = (meshes: readonly THREE.Mesh[], on: boolean): void => {
    for (const mesh of meshes) mesh.visible = on;
  };

  const bodies = SHAPES.bodies.map((def, k) => ({ def, own: (k * 0.618 + 0.21) % 1, shown: stand(def.form, def.size, def.eye, def.thread, def.near, def.far) }));
  const region = getRegion(SHAPES.region)!;
  for (const { def, shown } of bodies) {
    const at = toWorld(region, def.at);
    shown.at.set(at.x, region.biome.base + def.high, at.z);
  }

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
  const attr = (name: string, n: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(pair.bubbles * n), n).setUsage(THREE.DynamicDrawUsage);
    bubbleGeo.setAttribute(name, a);
    return a;
  };
  const [ax, ay, az, mid, share] = [attr('aX', 3), attr('aY', 3), attr('aZ', 3), attr('aMid', 4), attr('aShare', 1)];
  const [pairAt, pairStrong] = [new THREE.Vector3(), { value: 0 }];
  const [bubbleIt, bubbleImage, bubbleSand] = twice({ uAt: { value: pairAt }, uStrong: pairStrong });
  const cluster = [bubbleImage, bubbleIt].map((own, k) => meshOf(bubbleGeo, material(BUBBLE4_VERT, BUBBLE4_FRAG, own), 4 + k));
  const small = stand('cell24', pair.small.size, pair.small.eye, pair.small.thread, [1, 0.86, 0.7], [0.56, 0.9, 1]);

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

  const all = [...bodies.flatMap((b) => b.shown.meshes), ...cluster, ...small.meshes];
  let [shown, level] = [false, NaN];
  return {
    names: ['shapes', 'bubbles'],
    regions: [SHAPES.region],
    places: (name) => (!shown ? [] : name === 'bubbles' ? [pairAt] : bodies.map((b) => b.shown.at)),
    update(f, here) {
      if (here !== shown) {
        show(all, here);
        [shown, level, go.placed] = [here, NaN, false];
      }
      if (!here) return;
      const sand = surface(f.seen.me.x, f.seen.me.z);
      level = Number.isNaN(level) ? sand : level + (sand - level) * (1 - Math.exp(-f.dt * 1.5));
      const calm = SHAPES.fight + (1 - SHAPES.fight) * f.seen.peace;
      for (const { def, own, shown: s } of bodies) {
        s.turned(turnAt(f.time, def.turns, def.lingers, own));
        s.strong(def.strong * calm);
        s.sand(level);
      }
      follow(f.seen.me, f.seen.still, f.seen.peace, f.dt);
      put(f.time, f.dt);
      const near = Math.hypot(go.x - f.eye.x, go.z - f.eye.z);
      const seen = go.here * f.seen.peace * Math.min(1, Math.max(0, (near - 7) / 8));
      pairStrong.value = seen;
      small.strong(seen);
      small.sand(level);
      bubbleSand.y = level;
    },
  };
}

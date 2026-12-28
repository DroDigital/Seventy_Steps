/**
 * 2026-12-21, the surface displaced up close (docs/SURFACE_MAPS.md): the near field, the scene's side of it. Every mesh whose material has a
 * form (worldMaterial.ts `userData.nearRelief`) is drawn near the eye as patches, fine grids whose points the world shader's vertex stage
 * moves into the face by its form (shaders/displace.ts); its flat face is drawn only past them (`aNearCut`, `uNearRelief`).
 *  - What the patches are is worked out off the frame (nearEngine.ts, in a worker: nearWorker.ts): it is told of the meshes about the eye,
 *    their arrays copied one a frame, and where the eye is each time it has moved a step or turned; it hands back the table's rows and a
 *    picture, the patches of one look, which takes the last one's place whole, in one frame.
 *  - What stands still and has no form (`userData.nearHolds`: a pane, a rug, iron) is told of too, and never drawn by it: what lies right before
 *    it goes in no further than it (displaceRoom.ts).
 *  - A mesh that moves, changes or goes is dropped at once (its owner's texel, in the table's first row, which is written here alone) and drawn
 *    flat; it is taken again once it has stood still. One that is only hidden keeps its patches, drawn by none until it is shown.
 *  - The field spreads out from the eye as it is first drawn; a mesh that joins it later grows to its depth.
 *  - 2026-12-22, `draw`, before the picture's own drawing (render/pipeline.ts): of the picture's patches those the camera sees (nearSight.ts) are
 *    drawn, one draw for each material and grid, to two targets of the field's own, which say of each pixel only which patch it shows and where
 *    on it; in the scene stands a rectangle for each material, about what is seen of it, and the world shader lights each of its pixels once.
 *  - Nothing of it casts a shadow (it is only on layer 0: the flat faces cast theirs), and it is not drawn in the sea's mirror or a hall's
 *    (`aside`), a picture a half the size and less, where a joint's depth is under a pixel: the flat faces are, whole.
 */
import * as THREE from 'three';
import { SNOW } from '../data/snowTuning';
import { SURFACE_RELIEF } from '../data/surfaceRelief';
import type { DisplaceSource } from './displaceMesh';
import { SHAPES, TABLE_WIDTH, shapeSides } from './displaceTess';
import { createNearEngine, type NearEngine, type NearPicture, type NearTold } from './nearEngine';
import { SIGHT, newSight, readPatch, seePatches, setSight } from './nearSight';
import { NEAR_NONE, nearUniforms, tableTexture } from './nearUniforms';
import type { FromWorker, ToWorker } from './nearWorker';
import { reliefUniforms } from './reliefAtlas';
import { NEAR_SHADE_VERT, NEAR_TOLD_FRAG } from './shaders/displace';

const D = SURFACE_RELIEF.displace;
const RAD = Math.PI / 180;
const ROW = TABLE_WIDTH * 4;
const BAND = 8; // the cells across a strip of a grid's triangles, so that the GPU still has the last row's points at hand
const IDLE = 60; // pictures a draw may go unused before it is let go
const NOTHING = new Uint32Array(4);
const FAR = new Float32Array([1]);
const box = new Float64Array(4);

/** What the field draws and what it has cost (`?debug` `window.near.stats`). */
export const nearStats = {
  on: false, threaded: false, patches: 0, triangles: 0, draws: 0, meshes: 0, reach: 0, whole: false, // the picture on show
  seen: 0, drawn: 0, lit: 0, seeMs: 0, // of its patches those the camera saw in the last frame, their triangles, the materials they were lit with, and how long finding them took
  known: 0, read: 0, cells: 0, short: 0, rows: 0, // the meshes told of and read, their cells in the table, those with more creases near than they may carry, the table's rows in use
  chooseMs: 0, lagMs: 0, tickMs: 0, tickMost: 0, pictures: 0, // how long the last picture took to choose and to come, the last frame's work here and the most of any, the pictures so far
};

/**
 * The cone the eye can come to see before the patches are chosen again: the picture's corner and `view.margin` degrees past it, its apex
 * drawn back so that it holds everything within `view.near` of the eye (null: a camera with no field of view, all about the eye).
 */
export function viewOf(camera: THREE.Camera): { axis: THREE.Vector3; half: number; behind: number } | null {
  const cam = camera as THREE.PerspectiveCamera;
  if (!cam.isPerspectiveCamera) return null;
  const tv = Math.tan((cam.fov / 2) * RAD);
  const half = Math.atan(Math.hypot(tv, tv * cam.aspect)) + D.view.margin * RAD;
  if (half >= Math.PI / 2 - 0.01) return null;
  return { axis: camera.getWorldDirection(new THREE.Vector3()), half, behind: D.view.near / Math.sin(half) };
}

const grids = new Map<number, THREE.BufferGeometry>();
const ones = new WeakMap<THREE.BufferGeometry, THREE.BufferAttribute>();

/** The grid of a shape (displaceTess.ts `shapeSides`): (i, j, both its counts) at each point, its cells parted as the faces are, in strips. */
export function gridOf(shape: number): THREE.BufferGeometry {
  let g = grids.get(shape);
  if (g) return g;
  const [A, B] = shapeSides(shape);
  const pos: number[] = [];
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) pos.push(i, j, A * 64 + B);
  const index: number[] = [];
  const at = (i: number, j: number): number => j * (A + 1) + i;
  for (let from = 0; from < A; from += BAND) {
    for (let j = 0; j < B; j++) {
      for (let i = from; i < Math.min(from + BAND, A); i++) index.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1));
    }
  }
  g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  grids.set(shape, g);
  return g;
}

/** The two materials the near field draws a material's faces with, both by its very uniforms (each shared, not copied: whatever eases one eases all three) and a few of their own. */
export interface NearMaterial {
  told: THREE.ShaderMaterial; // the patches, to the targets that say what each pixel shows
  lit: THREE.ShaderMaterial; // and those pixels in the picture, in the material's own look
}
const nearMaterials = new WeakMap<THREE.ShaderMaterial, NearMaterial>();

/** What every `lit` material reads: the targets as they were last drawn. */
const TOLD = { uNearTold: { value: null as THREE.Texture | null }, uNearBeside: { value: null as THREE.Texture | null } };

export function nearMaterial(src: THREE.ShaderMaterial): NearMaterial {
  let m = nearMaterials.get(src);
  if (m) return m;
  const uNearId = { value: 0 };
  const has = (src.defines ?? {}) as Record<string, string>;
  const told = new THREE.ShaderMaterial({
    name: `${src.name}:near`, vertexShader: src.vertexShader, fragmentShader: NEAR_TOLD_FRAG, glslVersion: THREE.GLSL3, side: src.side, blending: THREE.NoBlending,
    uniforms: { ...src.uniforms, uNearId, uNearLaid: { value: new THREE.Vector2(src.polygonOffsetFactor, src.polygonOffsetUnits) } },
    defines: { NEAR_RELIEF: '', ...('SWAY' in has && { SWAY: '' }), ...('LAID_GROUND' in has && { LAID_GROUND: '' }), ...('SNOW' in has && { SNOW: '' }), ...(src.uniforms.uNearOn?.value > 0.5 && { NEAR_FADES: '' }), ...(src.polygonOffset && { NEAR_LAID: '' }) }, // (those its vertex stage is made by, and no others: a few programs draw every material's)
  });
  const lit = new THREE.ShaderMaterial();
  THREE.Material.prototype.copy.call(lit, src);
  lit.side = THREE.FrontSide;
  lit.polygonOffset = false;
  lit.uniforms = { ...src.uniforms, ...TOLD, uNearId, uNearRect: { value: new THREE.Vector4() } };
  lit.vertexShader = NEAR_SHADE_VERT;
  lit.fragmentShader = src.fragmentShader;
  const defines: Record<string, string> = { ...has, NEAR_SHADE: '' };
  delete defines.NEAR_CUT;
  lit.defines = defines;
  lit.name = `${src.name}:lit`;
  nearMaterials.set(src, (m = { told, lit }));
  src.addEventListener('dispose', () => (told.dispose(), lit.dispose()));
  return m;
}

/** A patch's mesh: its material, its grid (shared with every draw of that shape) and room for `room` patches. */
function patchMesh(material: THREE.ShaderMaterial, shape: number, room: number): THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> {
  const g = new THREE.InstancedBufferGeometry();
  const base = gridOf(shape);
  g.setIndex(base.index);
  g.setAttribute('position', base.attributes.position);
  g.setAttribute('nearCell', cellsOf(room));
  g.instanceCount = 0;
  return still(new THREE.Mesh(g, material));
}

const RECT = new THREE.BufferGeometry();
RECT.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
RECT.setIndex([0, 1, 2, 0, 2, 3]);

/** The rectangle of the picture a material's pixels are lit in. */
function litMesh(material: THREE.ShaderMaterial): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const mesh = still(new THREE.Mesh(RECT, material));
  mesh.renderOrder = -1; // before the world behind it, after the sky
  mesh.visible = false; // (until something is seen of it)
  return mesh;
}

/** One of each mesh `material`'s faces are drawn with near the eye, to ask the driver for their programs by (here as they are first met; before the menu for all that will be: render/stage.ts). */
export function nearAhead(material: THREE.ShaderMaterial): { told: THREE.Mesh; lit: THREE.Mesh } {
  const m = nearMaterial(material);
  return { told: patchMesh(m.told, 0, 1), lit: Object.assign(litMesh(m.lit), { visible: true }) };
}

/** What the patches are drawn to: what each pixel shows of them, as whole numbers. */
export const toldPictures = (width: number, height: number): THREE.WebGLRenderTarget =>
  new THREE.WebGLRenderTarget(width, height, { count: 2, format: THREE.RGBAIntegerFormat, type: THREE.UnsignedIntType, internalFormat: 'RGBA32UI', minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true });

/** A mesh with no place of its own, drawn wherever the camera looks (what is drawn of it is chosen for the view already). */
function still<T extends THREE.Mesh>(mesh: T): T {
  mesh.matrixAutoUpdate = false;
  mesh.frustumCulled = false;
  return mesh;
}

function cellsOf(room: number): THREE.InstancedBufferAttribute {
  const a = new THREE.InstancedBufferAttribute(new Uint32Array(room * 2), 2);
  a.gpuType = THREE.IntType; // whole numbers, as they are
  a.setUsage(THREE.DynamicDrawUsage);
  return a;
}

function plain(attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, size: number): ArrayLike<number> {
  if (!(attr as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && attr.itemSize === size && !attr.normalized) return attr.array as ArrayLike<number>;
  const out = new Float32Array(attr.count * size);
  for (let i = 0; i < attr.count; i++) for (let c = 0; c < size; c++) out[i * size + c] = attr.getComponent(i, c);
  return out;
}

/** A mesh's arrays as the analysis reads them, its draw range alone (where its material has no form, where it is alone); null where it has no normals or uv. */
export function sourceOf(mesh: THREE.Mesh, material: THREE.ShaderMaterial): DisplaceSource | null {
  const g = mesh.geometry;
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  if (!p || !n || !uv) return null;
  const color = g.attributes.color;
  const range = g.drawRange;
  let index: ArrayLike<number> | null = g.index ? (g.index.array as ArrayLike<number>) : null;
  if (range.start > 0 || range.count < (g.index ? g.index.count : p.count)) {
    const all = index ?? Uint32Array.from({ length: p.count }, (_, i) => i);
    index = Uint32Array.prototype.slice.call(all, range.start, Math.min(all.length, range.start + range.count));
  }
  const { uReliefSlot, uUvScale, uUvScroll, uPatternOffset, uBomb } = material.uniforms;
  const slots = uReliefSlot.value as Float32Array;
  let deep = 0, forms = 0;
  for (let i = 0; i < slots.length; i += 4) if (slots[i] >= 0 || slots[i] < -1.5) {
    deep = Math.max(deep, slots[i] >= 0 ? slots[i + 2] : SNOW.field.down); // (snow, 2026-12-23: as deep as it may be pressed)
    forms++;
  }
  const tile = (uUvScale.value as THREE.Vector2).toArray();
  const { aSway, aWind } = 'SWAY' in (material.defines ?? {}) ? g.attributes : ({} as typeof g.attributes); // (what the wind bends its flat faces by; its bytes as they are)
  return {
    position: plain(p, 3),
    normal: plain(n, 3),
    uv: plain(uv, 2),
    color: forms > 0 && color && material.vertexColors ? plain(color, color.itemSize) : null,
    colorSize: color?.itemSize,
    splat: forms > 0 && g.attributes.aSplat ? plain(g.attributes.aSplat, 1) : null,
    edge: forms > 0 && g.attributes.aEdge ? plain(g.attributes.aEdge, 1) : null,
    sway: aSway ? plain(aSway, 1) : null,
    wind: aSway && aWind ? (aWind.array as ArrayLike<number>) : null,
    index,
    matrix: Float64Array.from(mesh.matrixWorld.elements),
    deep,
    laid: material.polygonOffset,
    form: forms === 1 && slots[0] >= 0 ? [slots[0], slots[2], ...tile, ...(uUvScroll.value as THREE.Vector2).toArray(), ...(uPatternOffset.value as THREE.Vector2).toArray(), uBomb.value].join() : null,
    tile,
  };
}

/** The same with every array copied, one a step, so that they can be given to another thread (`buffers`; null: as they are). */
function* copied(src: DisplaceSource, buffers: ArrayBuffer[] | null): Generator<void, DisplaceSource> {
  if (!buffers) return src;
  const out: DisplaceSource = { ...src };
  for (const key of ['position', 'normal', 'uv', 'color', 'splat', 'edge', 'sway', 'wind', 'index'] as const) {
    const a = src[key];
    if (!a) continue;
    const b = ArrayBuffer.isView(a) ? (a as Float32Array<ArrayBuffer>).slice() : Float32Array.from(a);
    out[key] = b;
    buffers.push(b.buffer);
    yield;
  }
  return out;
}

const versionOf = (g: THREE.BufferGeometry): number => ((g.attributes.position as THREE.BufferAttribute | undefined)?.version ?? 0) + (g.index?.version ?? 0) * 7919;

function sameMatrix(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** How far a failing mind's warp may have a point over that lies within `reach` of the eye (shaders/common.ts `displace`: metres). */
function warpOf(u: THREE.ShaderMaterial['uniforms'], reach: number): number {
  if (!(u.uDisplace.value > 0)) return 0;
  const w = THREE.MathUtils.smoothstep(reach, u.uDispSafe.value, u.uDispFull.value) * u.uDisplace.value;
  return w * (1.5 * u.uDispAmp.value + u.uLean.value * (reach + 2) ** 2 + u.uTwist.value * reach);
}

/** Whether a mesh is in the scene, and is shown with all above it. */
function standing(o: THREE.Object3D, root: THREE.Object3D): { there: boolean; shown: boolean } {
  let shown = true;
  for (let x: THREE.Object3D | null = o; x; x = x.parent) {
    if (!x.visible) shown = false;
    if (x === root) return { there: true, shown };
  }
  return { there: false, shown: false };
}

/** A mesh's one material: a large streamed mesh carries it in a list of one, for the groups it is culled by (render/streamCulling.ts); null where it has several. */
export function materialOf(mesh: THREE.Mesh): THREE.ShaderMaterial | null {
  const m = mesh.material;
  return (Array.isArray(m) ? (m.length === 1 ? m[0] : null) : m) as THREE.ShaderMaterial | null;
}

/** A mesh with a form that the field has seen near the eye, as it was then; or a `flat` one, without, that only holds back what is before it. */
interface Known {
  mesh: THREE.Mesh;
  flat: boolean;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  matrix: Float64Array;
  version: number;
  since: number; // when it was first seen so (seconds)
  at: THREE.Sphere; // the ball it fills
  box: THREE.Box3 | null; // and the box, once it has been asked after
  distance: number;
  key: number; // its number, once the engine has been told of it (0: not yet; -1: it never will be), and its texel in the table's first row (-1: none)
  slot: number;
  drawn: boolean; // whether the picture on show draws it, and how far it has grown to its depth
  sunk: number;
  shown: boolean; // whether it is shown, with all above it
}

/** The patches of one material and grid: all the picture has of them, and in the mesh those the camera sees. */
interface Draw {
  mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial; // the one they stand in for
  triangles: number; // a patch's
  room: number;
  idle: number;
  count: number;
  cells: Uint32Array;
  facts: Float32Array; // what is asked of each to find whether it is seen (nearSight.ts)
}

export interface NearField {
  /** One frame: what has moved or gone is dropped, the engine told of what is new and where the eye is, its latest picture drawn (`now`: seconds). */
  tick(eye: THREE.Vector3, camera: THREE.Camera, now: number): void;
  /** Nothing drawn by the field and nothing kept, every face flat (the relief switched off). */
  clear(): void;
  /** Everything about `eye` displaced at once, whatever it costs, and resolved when it is (the photo tools, the tests; with no worker, by the time this returns). */
  finish(eye: THREE.Vector3, camera: THREE.Camera, now: number): Promise<void>;
  /** The patches the camera sees drawn for a picture of this size, so that the scene, drawn next with the same camera, lights them (render/pipeline.ts). */
  draw(renderer: THREE.WebGLRenderer, camera: THREE.Camera, width: number, height: number): void;
  /** Which patches the camera sees found, and each material's rectangle about them (`draw`'s first half): how many. */
  see(camera: THREE.Camera): number;
  /** While the scene is drawn for another eye (true): every face flat and whole. */
  aside(on: boolean): void;
  /** Whether the field is drawn (`?debug` `window.near.hold`: the same frame with and without it); it is unless held off. */
  hold(on: boolean): void;
  /** Lets the worker go. */
  dispose(): void;
  /** What stands in the scene: a rectangle for each material whose patches are drawn. */
  readonly group: THREE.Group;
  /** The patches, drawn by `draw` alone. */
  readonly patches: THREE.Scene;
}

export interface NearFieldOptions {
  threaded?: boolean; // worked out in a worker (false: here, `budget` milliseconds a frame)
  compile?: (o: THREE.Object3D) => Promise<unknown>; // makes the programs that draw `o` ready off the frame; a mesh waits for its material's
  rows?: () => number; // the picture's: a smaller one shows less, so the field reaches less far in it, by coarser grids (data/surfaceRelief.ts `picture`, unless told)
}

export function createNearField(scene: THREE.Scene, options: NearFieldOptions = {}): NearField {
  const group = new THREE.Group();
  group.name = 'near field';
  group.matrixAutoUpdate = false;
  scene.add(group);
  const patches = new THREE.Scene();
  patches.name = 'near field patches';
  patches.matrixWorldAutoUpdate = false;
  const lit = new Map<THREE.ShaderMaterial, THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>();
  const sight = newSight();
  let target: THREE.WebGLRenderTarget | null = null; // what each pixel shows, and what lies beside it

  // the engine, in its worker or here
  let worker: Worker | null = null;
  let engine: NearEngine | null = null;
  let era = 0;
  const said: FromWorker[] = [];
  let rested = -1; // the last look all was made ready for
  let heard: (() => void) | null = null;

  // the table and what of it the GPU has yet to be given
  let data = new Uint32Array(0);
  let floats = new Float32Array(0);
  let texture: THREE.DataTexture | null = null;
  const dirty = new Set<number>();

  const known = new Map<THREE.Mesh, Known>();
  const byKey = new Map<number, Known>();
  let keys = 0;
  let slots: number[] = [];
  let forgotten = 0;
  let leaving: { slot: number; after: number }[] = []; // texels to be given to another mesh once no picture on show can read them
  let sending: { k: Known; job: Generator<void, DisplaceSource>; buffers: ArrayBuffer[] } | null = null;
  const materials: THREE.ShaderMaterial[] = [];
  const numbers = new Map<THREE.ShaderMaterial, number>();
  const compiled = new Map<THREE.ShaderMaterial, Promise<unknown> | true>();
  let asked = false; // whether a program was asked for this frame
  const draws = new Map<number, Draw>();
  const cut = new Set<THREE.BufferGeometry>();

  let pictures = 0;
  let looks = 0;
  let look: { eye: THREE.Vector3; axis: THREE.Vector3 | null; half: number; size: number; at: number } | null = null;
  let picture: { eye: THREE.Vector3; reach: number } | null = null;
  let spread = 0; // how far of its reach the picture is drawn to
  let scanned = -Infinity;
  const scannedAt = new THREE.Vector3(Infinity, 0, 0);
  const walk: THREE.Object3D[] = []; // what a look through the scene has still to come to
  let last = 0;
  let held = false;
  let apart = false; // (the scene drawn for another eye)

  const off = (): boolean => reliefUniforms.uReliefOn.value.x <= 0;

  function begin(threaded: boolean): void {
    era++;
    said.length = 0;
    rested = -1;
    slots = Array.from({ length: TABLE_WIDTH - 1 }, (_, i) => TABLE_WIDTH - 1 - i); // (never the first texel: what an unwritten block would name)
    leaving = [];
    forgotten = 0;
    dirty.clear();
    if (threaded && !worker) {
      try {
        worker = new Worker(new URL('./nearWorker.ts', import.meta.url), { type: 'module' });
        worker.onmessage = (e: MessageEvent<FromWorker>) => {
          if (e.data.era !== era) return;
          if (e.data.kind === 'rest') rested = e.data.n;
          else said.push(e.data);
          heard?.();
        };
        worker.onerror = (e) => { // it cannot be had (its script refused, or it threw): the same work here, a little each frame
          console.warn('near field: no worker', e.message);
          letWorkerGo();
          if (!engine && data.length > 0) clear();
        };
      } catch {
        worker = null;
      }
    }
    if (threaded && worker) {
      engine = null;
      data = new Uint32Array(D.rows * ROW);
      worker.postMessage({ kind: 'begin', era, tuning: D } satisfies ToWorker);
    } else {
      engine = createNearEngine(D);
      data = engine.table.u as Uint32Array<ArrayBuffer>;
    }
    floats = new Float32Array(data.buffer);
    texture?.dispose();
    texture = tableTexture(data, TABLE_WIDTH, D.rows, 'near:table');
    texture.onUpdate = () => dirty.clear();
    dirty.add(0);
    nearStats.threaded = !engine;
  }

  let threaded = options.threaded !== false && typeof Worker !== 'undefined';
  function letWorkerGo(): void {
    worker?.terminate();
    worker = null;
    threaded = false;
  }

  function tell(m: NearTold, transfer: ArrayBuffer[] = []): void {
    if (engine) engine.told(m);
    else worker!.postMessage(m satisfies ToWorker, transfer);
  }

  /** How far a mesh's faces are sunk, for its patches to read: 0, and none of them is drawn, while it is hidden. */
  function sink(k: Known, by: number): void {
    k.sunk = by;
    floats[k.slot * 4] = k.shown ? by : 0;
    dirty.add(0);
  }

  function setCut(g: THREE.BufferGeometry, on: boolean): void {
    if (!on) {
      if (cut.delete(g)) g.deleteAttribute('aNearCut');
      return;
    }
    if (cut.has(g)) return;
    let a = ones.get(g);
    const count = g.attributes.position.count;
    if (!a || a.count !== count) ones.set(g, (a = new THREE.BufferAttribute(new Float32Array(count).fill(1), 1)));
    g.setAttribute('aNearCut', a);
    cut.add(g);
  }

  /** The meshes with a geometry drawn flat again at once: it says for all of them whether they are cut. */
  function flatten(g: THREE.BufferGeometry): void {
    setCut(g, false);
    for (const o of byKey.values()) if (o.drawn && o.geometry === g) {
      o.drawn = false;
      sink(o, 0);
    }
  }

  const shareOf = (m: THREE.ShaderMaterial): number => m.uniforms.uNearReach.value as number;
  /** The box a mesh fills in the world, to the point: its ball holds a door's frame a metre and more past its posts. */
  function boxOf(k: Known): THREE.Box3 {
    if (k.box) return k.box;
    const a = k.geometry.attributes.position, p = new THREE.Vector3();
    k.box = new THREE.Box3();
    for (let i = 0; i < a.count; i++) k.box.expandByPoint(p.fromBufferAttribute(a, i).applyMatrix4(k.mesh.matrixWorld));
    return k.box;
  }
  /** Whether a mesh comes within the picture's reach, where its flat faces would be left out were its geometry cut (shaders/displace.ts NEAR_LEFT_GLSL): asked of what shares one that is. */
  const inReach = (k: Known): boolean => !!picture && boxOf(k).distanceToPoint(picture.eye) < picture.reach * shareOf(k.material) - D.overlap;

  function forget(k: Known): void {
    known.delete(k.mesh);
    if (sending?.k === k) sending = null;
    if (k.key <= 0) return;
    if (k.drawn) flatten(k.geometry);
    byKey.delete(k.key);
    forgotten++;
    if (!k.flat) leaving.push({ slot: k.slot, after: forgotten });
    tell({ kind: 'forget', key: k.key });
  }

  const changed = (k: Known): boolean => k.mesh.geometry !== k.geometry || materialOf(k.mesh) !== k.material || versionOf(k.geometry) !== k.version || !sameMatrix(k.matrix, k.mesh.matrixWorld.elements);

  /** A mesh with a form noted, or one that stands still without, if it comes within reading distance of the eye. */
  function note(mesh: THREE.Mesh, eye: THREE.Vector3, since: number): void {
    const material = materialOf(mesh);
    const flat = !material?.userData?.nearRelief;
    if (!material || (flat && !material.userData?.nearHolds) || (mesh as unknown as THREE.InstancedMesh).isInstancedMesh || (mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) return;
    const geometry = mesh.geometry;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const at = geometry.boundingSphere!.clone().applyMatrix4(mesh.matrixWorld);
    const distance = Math.max(at.distanceToPoint(eye), 0);
    if (distance > D.radius + D.read) return;
    const k: Known = { mesh, flat, geometry, material, matrix: Float64Array.from(mesh.matrixWorld.elements), version: versionOf(geometry), since, at, box: null, distance, key: 0, slot: -1, drawn: false, sunk: 0, shown: standing(mesh, scene).shown };
    known.set(mesh, k);
    if (!flat && cut.has(geometry) && inReach(k)) flatten(geometry); // (it would be drawn with holes)
  }

  /** What has moved, changed or gone since the last frame dropped; what is hidden drawn by none of its patches until it is shown. */
  function watch(eye: THREE.Vector3, now: number): void {
    for (const k of [...known.values()]) {
      const { there, shown } = standing(k.mesh, scene);
      if (!there || changed(k)) {
        forget(k);
        if (there && !k.flat) note(k.mesh, eye, now); // (at once: whatever shares its geometry must not be cut while it is drawn flat)
      } else if (k.shown !== shown) {
        k.shown = shown; // (known of every mesh, drawn yet or not: a picture may come to draw one that is hidden)
        if (k.drawn) sink(k, k.sunk);
      }
    }
  }

  /** The scene looked through for the meshes with a form about the eye, until `late` says so: the new ones noted, and at its end those left far behind let go. */
  function scan(eye: THREE.Vector3, camera: THREE.Camera, now: number, late: () => boolean): void {
    if (walk.length === 0) {
      scanned = now;
      scannedAt.copy(eye);
      walk.push(scene);
    }
    for (let n = 1; walk.length > 0; n++) {
      const o = walk.pop()!;
      if (!o.visible || o === group) continue;
      for (const c of o.children) walk.push(c);
      const mesh = o as THREE.Mesh;
      let measured = false; // (every point of a mesh read for the ball it fills, the first time it is noted)
      if (mesh.isMesh && !known.has(mesh) && o.layers.test(camera.layers)) {
        measured = !mesh.geometry.boundingSphere;
        note(mesh, eye, now);
      }
      if ((measured || n % 256 === 0) && late()) return;
    }
    for (const k of known.values()) {
      k.distance = Math.max(k.at.distanceToPoint(eye), 0);
      if (k.distance > D.radius + 1.5 * D.read) forget(k);
    }
  }

  /** A material's near programs asked for. */
  function ask(material: THREE.ShaderMaterial): void {
    const { told, lit } = nearAhead(material);
    const done = (): void => (compiled.set(material, true), told.geometry.setIndex(null), told.geometry.dispose()) as unknown as void;
    compiled.set(material, options.compile!(new THREE.Group().add(told, lit)).then(done, done));
  }

  /** Whether a material's near programs are ready to draw with; it is asked for the first time this is, one a frame (each takes some milliseconds to put together). */
  function ready(material: THREE.ShaderMaterial): boolean {
    if (!options.compile) return true;
    const c = compiled.get(material);
    if (!c && !asked) {
      asked = true;
      ask(material);
    }
    return c === true;
  }

  /** The engine told of the nearest mesh it has not been told of, a piece a call; false: there is none. */
  function tellNext(now: number): boolean {
    if (!sending) {
      let k: Known | null = null;
      for (const x of known.values()) if (x.key === 0 && now - x.since >= D.settle && (!k || x.distance < k.distance) && (x.flat || ready(x.material))) k = x;
      if (!k || (!k.flat && slots.length === 0)) return false;
      const src = sourceOf(k.mesh, k.material);
      if (!src) { // (nothing to displace it by: never asked after again)
        k.key = -1;
        return true;
      }
      const buffers: ArrayBuffer[] = [];
      sending = { k, job: copied(src, engine ? null : buffers), buffers };
    }
    const r = sending.job.next();
    if (!r.done) return true;
    const { k, buffers } = sending;
    sending = null;
    k.key = ++keys;
    byKey.set(k.key, k);
    let material = -1;
    if (!k.flat) {
      k.slot = slots.pop()!;
      sink(k, 0);
      material = numbers.get(k.material) ?? materials.push(k.material) - 1;
      numbers.set(k.material, material);
    }
    const c = k.at.center;
    tell({ kind: 'mesh', src: r.value, mesh: { key: k.key, slot: k.slot, material, share: k.flat ? 0 : shareOf(k.material), twoSided: k.material.side !== THREE.FrontSide, ball: [c.x, c.y, c.z, k.at.radius] } }, buffers);
    return true;
  }

  /** The engine told where the eye is, where it has moved a step, turned, or sees wider than when it last was. */
  function lookFrom(eye: THREE.Vector3, camera: THREE.Camera, now: number, anyway = false): void {
    const cone = viewOf(camera);
    const size = Math.min(Math.max((options.rows?.() ?? D.picture) / D.picture, 0.25), 1); // (no less than a quarter: a picture not yet sized)
    if (look && !anyway) {
      const moved = eye.distanceTo(look.eye) > D.moved || size !== look.size;
      const turned = !!cone !== !!look.axis || (!!cone && (cone.axis.angleTo(look.axis!) > D.view.turn * RAD || Math.abs(cone.half - look.half) > 3 * RAD));
      if (!moved && !turned) return;
    }
    look = { eye: eye.clone(), axis: cone?.axis ?? null, half: cone?.half ?? 0, size, at: now };
    tell({
      kind: 'look',
      look: {
        n: ++looks, eye: [eye.x, eye.y, eye.z], reach: D.radius * size, coarse: 1 / size,
        cone: cone && { apex: [eye.x - cone.axis.x * cone.behind, eye.y - cone.axis.y * cone.behind, eye.z - cone.axis.z * cone.behind], axis: [cone.axis.x, cone.axis.y, cone.axis.z], half: cone.half },
      },
    });
  }

  function dropDraw(id: number, d: Draw): void {
    draws.delete(id);
    patches.remove(d.mesh);
    d.mesh.geometry.setIndex(null); // (its grid is every draw's of that shape: kept)
    d.mesh.geometry.deleteAttribute('position');
    d.mesh.geometry.dispose();
  }

  /** A picture put in the last one's place. */
  function show(p: NearPicture, now: number): void {
    const { eye, cone } = p.look;
    const at = new THREE.Vector3(...eye);
    if (!picture || at.distanceTo(picture.eye) > D.radius / 2) spread = 0; // the first, or a jump
    picture = { eye: at, reach: p.reach };

    const seen = new Set<number>();
    for (const { material, shape, cells } of p.draws) {
      const id = material * SHAPES + shape;
      seen.add(id);
      let d = draws.get(id);
      const count = cells.length / 2;
      if (!d || d.room < count) {
        const room = Math.ceil(count * 1.5) + 8;
        if (d) dropDraw(id, d);
        const [a, b] = shapeSides(shape), src = materials[material], m = nearMaterial(src);
        draws.set(id, (d = { mesh: patchMesh(m.told, shape, room), material: src, triangles: 2 * a * b, room, idle: 0, count, cells, facts: new Float32Array(room * SIGHT) }));
        d.mesh.name = `near ${src.name || 'world'} ${a}x${b}`;
        patches.add(d.mesh);
        if (!lit.has(src)) {
          const mesh = litMesh(m.lit);
          mesh.name = `near ${src.name || 'world'}`;
          lit.set(src, mesh);
          group.add(mesh);
        }
      }
      d.idle = 0;
      d.count = count;
      d.cells = cells;
      const sways = 'SWAY' in (d.material.defines ?? {});
      for (let i = 0; i < count; i++) readPatch(data, floats, cells[i * 2], sways, d.facts, i * SIGHT);
    }
    for (const [id, d] of draws) if (!seen.has(id)) {
      d.count = 0;
      if (++d.idle > IDLE) dropDraw(id, d);
    }
    if (++pictures % IDLE === 0) { // the rectangles of materials no draw is left of
      const drawn = new Set([...draws.values()].map((d) => d.material));
      for (const [src, mesh] of lit) if (!drawn.has(src)) {
        lit.delete(src);
        group.remove(mesh);
      }
    }

    // whose faces they are: a geometry two meshes share is cut for both or for neither, but for one that stands wholly past the reach, which is
    // drawn flat there either way
    const drawn = new Set<Known>();
    for (const m of p.meshes) {
      const k = byKey.get(m.key);
      if (k) drawn.add(k);
    }
    const shared = new Set<THREE.BufferGeometry>();
    for (const k of drawn) shared.add(k.geometry);
    for (const k of known.values()) {
      if (k.flat || drawn.has(k) || !shared.has(k.geometry) || !inReach(k)) continue;
      for (const o of drawn) if (o.geometry === k.geometry) drawn.delete(o);
      shared.delete(k.geometry);
    }
    for (const k of byKey.values()) if (k.drawn && !drawn.has(k)) {
      if (!shared.has(k.geometry)) flatten(k.geometry);
      else { // (the eye has left it behind: the others with its geometry stay as deep as they are)
        k.drawn = false;
        sink(k, 0);
      }
    }
    for (const m of p.meshes) {
      const k = byKey.get(m.key);
      if (!k || !drawn.has(k) || k.drawn) continue;
      k.drawn = true;
      setCut(k.geometry, true);
      sink(k, m.distance >= spread * 0.8 * shareOf(k.material) ? 1 : 0.02); // (one the field comes to at its rim is whole at once)
    }
    while (leaving.length > 0 && leaving[0].after <= p.forgotten) slots.push(leaving.shift()!.slot);

    nearUniforms.uNearData.value = texture!;
    nearUniforms.uNearStep.value.set(D.spacing[1] * p.look.coarse, D.ridge * p.look.coarse);
    if (cone) nearUniforms.uNearCone.value.set(eye[0] - cone.apex[0], eye[1] - cone.apex[1], eye[2] - cone.apex[2], cone.half);
    else nearUniforms.uNearCone.value.set(0, 0, 0, 10);
    const { triangles, cells, short, rows, read, chooseMs } = p.stats;
    Object.assign(nearStats, { patches: p.stats.patches, triangles, draws: seen.size, meshes: drawn.size, whole: p.whole, cells, short, rows, read, chooseMs, pictures: nearStats.pictures + 1, ...(p.look.n === looks && look && { lagMs: Math.max(now - look.at, 0) * 1000 }) });
  }

  /** What the worker has said, in the order it said it: rows into the table, `most` at the most, and the last picture whose rows are all there shown. */
  function hear(now: number, most: number): void {
    let latest: NearPicture | null = null;
    let rows = 0;
    while (said.length > 0 && rows < most) {
      const m = said.shift()!;
      if (m.kind === 'rows') {
        m.at.forEach((r, i) => {
          if (r > 0) data.set(m.rows.subarray(i * ROW, (i + 1) * ROW), r * ROW);
          dirty.add(r);
        });
        rows += m.at.length;
      } else if (m.kind === 'picture') latest = m.picture;
    }
    if (latest) show(latest, now);
  }

  /** The engine worked here until `late` says so. */
  function work(now: number, late: () => boolean): void {
    do {
      const p = engine!.step(late);
      if (p) show(p, now);
    } while (!engine!.resting && !late());
    for (const r of engine!.table.dirty) dirty.add(r);
    engine!.table.dirty.clear();
  }

  /** The field spread and grown a frame's worth, and what was written of the table marked for the GPU. */
  function settle(dt: number): void {
    if (picture) {
      spread = Math.min(spread + dt * D.spread, picture.reach);
      nearUniforms.uNearRelief.value.set(picture.eye.x, picture.eye.y, picture.eye.z, held || apart ? 0 : spread);
      nearStats.reach = spread;
      for (const k of byKey.values()) if (k.drawn && k.shown && k.sunk < 1) sink(k, Math.min(k.sunk + dt / D.grow, 1));
    }
    group.visible = !held && !apart;
    if (dirty.size === 0 || !texture) return;
    texture.clearUpdateRanges(); // (one a row: a range over two is refused; `dirty` is emptied as they are sent)
    if (dirty.size < D.rows / 2) for (const r of dirty) texture.addUpdateRange(r * ROW, ROW);
    texture.needsUpdate = true;
  }

  function see(camera: THREE.Camera): number {
    const t0 = performance.now();
    for (const mesh of lit.values()) mesh.visible = false;
    let [seen, triangles, id] = [0, 0, 0];
    if (picture && !held) {
      const at = camera.matrixWorld.elements;
      setSight(sight, camera.projectionMatrix.elements, camera.matrixWorldInverse.elements, at[12], at[13], at[14]);
      for (const d of draws.values()) {
        const { uniforms } = d.material, mesh = lit.get(d.material)!;
        const rect = mesh.material.uniforms.uNearRect.value as THREE.Vector4;
        if (mesh.visible) rect.toArray(box);
        else box.set([1, 1, -1, -1]);
        sight.wind = uniforms.uWind.value;
        sight.warp = warpOf(uniforms, picture.reach + 1);
        const a = d.mesh.geometry.attributes.nearCell as THREE.InstancedBufferAttribute;
        const n = seePatches(sight, d.cells, d.facts, d.count, floats, d.material.side === THREE.FrontSide, a.array as Uint32Array, box);
        d.mesh.geometry.instanceCount = n;
        d.mesh.visible = n > 0;
        if (n === 0) continue;
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * 2);
        a.needsUpdate = true;
        rect.fromArray(box);
        if (!mesh.visible) mesh.material.uniforms.uNearId.value = ++id; // (its number in this frame alone)
        mesh.visible = true;
        seen += n;
        triangles += n * d.triangles;
      }
    } else for (const d of draws.values()) d.mesh.visible = false;
    Object.assign(nearStats, { seen, drawn: triangles, lit: id, seeMs: performance.now() - t0 });
    return seen;
  }

  function draw(renderer: THREE.WebGLRenderer, camera: THREE.Camera, width: number, height: number): void {
    if (see(camera) === 0) return;
    if (!target) {
      target = toldPictures(width, height);
      [TOLD.uNearTold.value, TOLD.uNearBeside.value] = target.textures;
    }
    target.setSize(width, height);
    const [was, clears] = [renderer.getRenderTarget(), renderer.autoClear];
    renderer.setRenderTarget(target);
    const gl = renderer.getContext() as WebGL2RenderingContext;
    gl.clearBufferuiv(gl.COLOR, 0, NOTHING);
    gl.clearBufferuiv(gl.COLOR, 1, NOTHING);
    gl.clearBufferfv(gl.DEPTH, 0, FAR);
    renderer.autoClear = false;
    renderer.render(patches, camera);
    renderer.autoClear = clears;
    renderer.setRenderTarget(was);
  }

  function clear(): void {
    for (const [id, d] of [...draws]) dropDraw(id, d);
    lit.clear();
    group.clear();
    for (const g of [...cut]) setCut(g, false);
    known.clear();
    byKey.clear();
    sending = null;
    look = picture = null;
    spread = 0;
    scanned = -Infinity;
    walk.length = 0;
    era++; // (whoever waits for this one's pictures waits no more)
    heard?.();
    materials.length = 0;
    numbers.clear();
    nearUniforms.uNearRelief.value.set(0, 0, 0, 0);
    nearUniforms.uNearCone.value.set(0, 0, 0, 10);
    nearUniforms.uNearData.value = NEAR_NONE;
    Object.assign(nearStats, { on: false, patches: 0, triangles: 0, draws: 0, seen: 0, drawn: 0, lit: 0, meshes: 0, reach: 0, whole: false, known: 0, read: 0, cells: 0, short: 0, rows: 0 });
    if (data.length > 0 && !off()) begin(threaded);
    else {
      worker?.terminate();
      worker = engine = null;
      texture?.dispose();
      texture = null;
      data = new Uint32Array(0);
      floats = new Float32Array(0);
    }
  }

  function start(): boolean {
    if (off()) {
      if (data.length > 0) clear();
      return false;
    }
    if (data.length === 0) begin(threaded);
    nearStats.on = true;
    return true;
  }

  async function finish(eye: THREE.Vector3, camera: THREE.Camera, now: number): Promise<void> {
    if (!start()) return;
    watch(eye, now);
    const made = (): void => {
      for (const k of byKey.values()) if (k.drawn && k.sunk < 1) sink(k, 1);
      spread = picture?.reach ?? 0;
      settle(0);
      nearStats.known = byKey.size;
    };
    walk.length = 0;
    scan(eye, camera, now, () => false);
    for (const k of known.values()) k.since = now - D.settle - 1; // (what is there has stood still long enough)
    if (options.compile) {
      const materials = new Set([...known.values()].filter((k) => !k.flat).map((k) => k.material));
      for (const m of materials) if (!compiled.has(m)) ask(m);
      const waits = [...materials].map((m) => compiled.get(m)).filter((c) => c !== true);
      if (waits.length > 0) await Promise.all(waits);
    }
    while (tellNext(now));
    lookFrom(eye, camera, now, true);
    if (engine) {
      work(now, () => false);
      return made();
    }
    const n = looks, of = era;
    await new Promise<void>((done) => {
      heard = () => {
        if (era === of && rested < n) return;
        heard = null;
        done();
      };
    });
    if (era !== of) return finish(eye, camera, now); // (begun again meanwhile: the worker lost, the relief thrown)
    hear(now, Infinity);
    made();
  }

  return {
    group,
    patches,
    clear,
    finish,
    see,
    draw,
    aside(on) {
      apart = on;
      nearUniforms.uNearRelief.value.w = held || apart ? 0 : spread;
      group.visible = !held && !apart;
    },
    tick(eye, camera, now) {
      if (!start()) return;
      const t0 = performance.now();
      const late = (): boolean => performance.now() - t0 > D.budget;
      const dt = Math.min(Math.max(now - last, 0), 0.1);
      last = now;
      asked = false;
      watch(eye, now);
      if (walk.length > 0 || now - scanned > D.scan || eye.distanceTo(scannedAt) > 1) scan(eye, camera, now, late);
      while (tellNext(now) && !late());
      lookFrom(eye, camera, now);
      if (engine) work(now, late);
      else hear(now, D.sent);
      settle(dt);
      nearStats.known = byKey.size;
      nearStats.tickMs = performance.now() - t0;
      nearStats.tickMost = Math.max(nearStats.tickMost, nearStats.tickMs);
    },
    hold(on) {
      held = !on;
      settle(0);
    },
    dispose() {
      letWorkerGo();
      clear();
      target?.dispose();
      target = null;
      scene.remove(group);
    },
  };
}

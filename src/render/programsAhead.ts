/**
 * Shader programs made wholly ready before they are wanted (2026-12-28; docs/TITLE.md: the phase before the menu, render/stage.ts). A program costs its
 * first sight more than once. Its source is put together, and the driver compiles and links it: `pipeline.compile` pays that. But what it draws to, how
 * its vertices lie and how it blends are known only when it is first drawn with, and many drivers then build it again for those. So each is drawn with
 * here as well, by a twin with three points, all in one place: it covers no pixel, and it is drawn into a picture of the very kind the real one will be.
 * A twin wears the real material, or, where that has pages of megabytes (a creature's), a copy with a speck in the place of each, so that none of them is
 * sent to the graphics card for this. What is asked for first is ready first. Render only.
 *
 * Only a few are under way at a time (2026-12-30). A driver makes them on a handful of threads, in the order they were asked for, and the page's own
 * pictures need those threads too: with all 170 asked for at once, a menu opened over them stood on the page and was not seen until the last was made.
 */

import * as THREE from 'three';
import type { Hearing } from '../core/jobs';
import { toldPictures } from './displaceField';
import { lampMap } from './lampShadows';
import { lanternMap } from './lanternShadow';
import { moonMap } from './moonShadow';
import { worldPicture } from './pipeline';
import { mirrorPicture } from './reflection';

/** What a thing is drawn to: the world's picture, a mirror's, the maps of the moon, the lantern and the lamps, and what the near field is told by. */
export type Into = 'world' | 'mirror' | 'moon' | 'lantern' | 'lamps' | 'near';

export type Drawn = THREE.Mesh | THREE.LineSegments | THREE.Points;

export interface Ask {
  /** What the program will draw, for how its points lie: it is not drawn itself. */
  readonly like: Drawn;
  /** What it wears then (its own material, unsaid). */
  readonly wears?: THREE.Material;
  /** Where; nowhere: it is compiled, and drawn with by whoever has it. */
  readonly into: readonly Into[];
}

const GREAT = 1 << 18; // bytes: a texture that holds more is not sent for a twin's sake
const TOLD_EVERY = 4; // twins drawn before the graphics card is waited for
const LOOK_MS = 12; // how often it is asked how far it is
const ASKED = 0.9; // the share of the whole that is done once the last is asked for (they are thought of one at a time: about how many there will be, whoever asks says)

const small = 4; // pixels a side, of the pictures the twins are drawn to
const PICTURES: Record<Into, (renderer: THREE.WebGLRenderer) => THREE.WebGLRenderTarget> = {
  world: (renderer) => worldPicture(renderer, small, small),
  mirror: () => mirrorPicture(small, small),
  moon: () => moonMap(small),
  lantern: () => lanternMap(small),
  lamps: () => lampMap(small, small),
  near: () => toldPictures(small, small),
};

/** How a thing's points lie: what it is, and each number a point of it has (not whether an index counts them: nothing is built anew for that). */
export function lies(o: Drawn): string {
  const g = o.geometry;
  const numbers = Object.keys(g.attributes).sort().map((name) => {
    const a = g.attributes[name] as THREE.BufferAttribute;
    return `${name} ${a.array.constructor.name} ${a.itemSize}${a.normalized ? ' n' : ''}${(a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute ? ' i' : ''} ${a.gpuType ?? ''}`;
  });
  const crowd = (o as THREE.InstancedMesh).isInstancedMesh ? `crowd${(o as THREE.InstancedMesh).instanceColor ? ' coloured' : ''}` : o.type;
  return [crowd, ...numbers].join('|');
}

const shapes = new Map<string, THREE.BufferGeometry>();

/** Three points that lie as `o`'s do, all in one place. */
function speckLike(o: Drawn, key: string): THREE.BufferGeometry {
  const known = shapes.get(key);
  if (known) return known;
  const from = o.geometry;
  const g = (from as THREE.InstancedBufferGeometry).isInstancedBufferGeometry ? Object.assign(new THREE.InstancedBufferGeometry(), { instanceCount: 1 }) : new THREE.BufferGeometry();
  const few = (a: THREE.BufferAttribute, count: number): THREE.TypedArray => new (a.array.constructor as new (length: number) => THREE.TypedArray)(count * a.itemSize);
  for (const [name, any] of Object.entries(from.attributes)) {
    const a = any as THREE.InstancedBufferAttribute;
    const b = a.isInstancedBufferAttribute ? new THREE.InstancedBufferAttribute(few(a, 1), a.itemSize, a.normalized, a.meshPerAttribute) : new THREE.BufferAttribute(few(a, 3), a.itemSize, a.normalized);
    b.gpuType = a.gpuType;
    g.setAttribute(name, b);
  }
  if (from.index) g.setIndex(new THREE.BufferAttribute(few(from.index, 3), 1));
  shapes.set(key, g);
  return g;
}

const BYTES = new THREE.DataTexture(new Uint8Array(4), 1, 1);
const FLOATS = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType);
BYTES.needsUpdate = FLOATS.needsUpdate = true;
const isGreat = (v: unknown): v is THREE.DataTexture => (v as THREE.DataTexture | null)?.isDataTexture === true && ((v as THREE.DataTexture).image.data?.byteLength ?? 0) >= GREAT;

/** `m`, or a copy that asks for the same program with a speck for each of its great pages. */
export function lightly(m: THREE.Material): THREE.Material {
  const from = m as THREE.ShaderMaterial;
  const great = from.isShaderMaterial ? Object.entries(from.uniforms).filter(([, u]) => isGreat(u.value)) : [];
  if (great.length === 0) return m;
  const copy = new THREE.ShaderMaterial();
  THREE.Material.prototype.copy.call(copy, from);
  copy.vertexShader = from.vertexShader;
  copy.fragmentShader = from.fragmentShader;
  copy.glslVersion = from.glslVersion;
  copy.defines = { ...from.defines };
  copy.defaultAttributeValues = from.defaultAttributeValues;
  copy.uniforms = { ...from.uniforms };
  for (const [name, u] of great) copy.uniforms[name] = { value: (u.value as THREE.DataTexture).type === THREE.FloatType ? FLOATS : BYTES };
  return copy;
}

/** What stands for `like` in `material`. */
export function twinOf(like: Drawn, material: THREE.Material, key = lies(like)): Drawn {
  const g = speckLike(like, key);
  const crowd = like as THREE.InstancedMesh;
  const twin = crowd.isInstancedMesh ? new THREE.InstancedMesh(g, material, 1)
    : (like as THREE.LineSegments).isLineSegments ? new THREE.LineSegments(g, material)
    : (like as THREE.Points).isPoints ? new THREE.Points(g, material)
    : new THREE.Mesh(g, material);
  if (crowd.isInstancedMesh && crowd.instanceColor) (twin as THREE.InstancedMesh).instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
  twin.frustumCulled = false;
  twin.matrixAutoUpdate = false;
  return twin;
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Resolves once the graphics card has done all it has been told, so that it never has more than a little to do, and what else is drawn on the page goes on moving. */
export async function settled(renderer: THREE.WebGLRenderer, on: () => boolean): Promise<void> {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const told = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!told) return;
  gl.flush();
  do await wait(0);
  while (on() && !gl.isContextLost() && gl.getSyncParameter(told, gl.SYNC_STATUS) !== gl.SIGNALED);
  gl.deleteSync(told);
}

type Program = { isReady(): boolean; getUniforms(): unknown };
interface Twin {
  readonly twin: Drawn;
  readonly into: readonly Into[];
}

/** Whatever of a material a driver may build a program anew for, beyond the program itself and how its points lie. */
const state = (m: THREE.Material): string => [m.side, m.transparent, m.blending, m.blendSrc, m.blendDst, m.blendEquation, m.blendSrcAlpha, m.blendDstAlpha, m.premultipliedAlpha, m.depthTest, m.depthWrite, m.depthFunc, m.colorWrite].join();

const sources = new Map<string, number>(); // every source met, by a number of its own
const numberOf = (source: string): number => sources.get(source) ?? (sources.set(source, sources.size), sources.size - 1);
/** What tells one material's program from another's: the same for the many that differ in their textures and their numbers alone. */
export function programOf(m: THREE.Material): string {
  const s = m as THREE.ShaderMaterial;
  if (!s.isShaderMaterial) return m.uuid;
  return [numberOf(s.vertexShader), numberOf(s.fragmentShader), s.glslVersion, s.vertexColors, m.customProgramCacheKey(), ...Object.entries(s.defines ?? {}).map((d) => d.join('=')), state(m)].join();
}

export interface ProgramMaker {
  /** Makes the programs of all that is asked for, what is asked for first the first; done once they can be drawn with. It may be asked again while it is at it. */
  make(asks: Iterable<Ask>, hearing: Hearing, about: number): Promise<void>;
  /** Lets go of the pictures it drew into. The programs stay. */
  end(): void;
}

/** `most`: how many may be under way at a time, by now. */
export function programMaker(renderer: THREE.WebGLRenderer, most: () => number): ProgramMaker {
  const gl = renderer.getContext();
  const camera = new THREE.PerspectiveCamera();
  const stage = new THREE.Scene();
  stage.matrixWorldAutoUpdate = false;
  const met = new Set<string>();
  const ways = new Map<Program, Set<string>>(); // each program, and in what ways it has been drawn with, or will have been
  const making = new Set<Program>(); // those under way, whoever asked for them
  const pictures = new Map<Into, THREE.WebGLRenderTarget>();
  let since = 0;

  const draw = (twin: Drawn, into: Into): void => {
    let picture = pictures.get(into);
    if (!picture) pictures.set(into, (picture = PICTURES[into](renderer)));
    const [was, clears] = [renderer.getRenderTarget(), renderer.autoClear];
    stage.children = [twin];
    renderer.autoClear = false;
    renderer.setRenderTarget(picture);
    renderer.render(stage, camera);
    renderer.setRenderTarget(was);
    renderer.autoClear = clears;
    stage.children = [];
  };
  return {
    async make(asks, { rest, say, on }, about) {
      const alive = (): boolean => on() && !gl.isContextLost();
      const waiting = new Map<Program, Twin[]>(); // what was asked for here and is not ready, with what it is to be drawn with
      const use = async (program: Program, twins: readonly Twin[]): Promise<void> => {
        program.getUniforms(); // (what is left of its making is waited for here, not when it is first drawn with)
        for (const { twin, into } of twins) for (const place of into) {
          draw(twin, place);
          if (++since % TOLD_EVERY === 0) await settled(renderer, on);
          if (!alive()) return;
        }
      };
      /** Takes those that are ready into use, or waits a little if none is; false: there is no more to do here. */
      const some = async (): Promise<boolean> => {
        let any = false;
        for (const [program, twins] of waiting) {
          if (!program.isReady()) continue;
          any = true;
          waiting.delete(program);
          making.delete(program);
          await use(program, twins);
          const pause = rest();
          if (pause) await pause;
          if (!alive()) return false;
        }
        if (!any) await wait(LOOK_MS);
        return alive();
      };
      let asked = 0;
      try {
        for (const { like, wears = like.material as THREE.Material, into } of asks) {
          const pause = rest();
          if (pause) await pause;
          if (!alive()) return;
          say(ASKED * Math.min(1, ++asked / about));
          const key = lies(like);
          const once = `${programOf(wears)} ${into.join()} ${key}`;
          if (met.has(once)) continue;
          met.add(once);
          while (making.size >= most()) if (!await some()) return;
          const twin = twinOf(like, lightly(wears), key);
          renderer.compile(twin, camera, stage);
          const program = (renderer.properties.get(twin.material as THREE.Material) as { currentProgram?: Program }).currentProgram;
          if (!program) continue;
          let drawn = ways.get(program);
          if (!drawn) {
            ways.set(program, (drawn = new Set()));
            waiting.set(program, []);
            making.add(program);
          }
          const places = into.filter((place) => {
            const way = `${place} ${key} ${state(wears)}`;
            return !drawn.has(way) && drawn.add(way);
          });
          if (places.length === 0) continue;
          const twins = waiting.get(program) ?? [];
          twins.push({ twin, into: places });
          waiting.set(program, twins);
        }
        const last = waiting.size;
        while (waiting.size > 0 && await some()) say(ASKED + (1 - ASKED) * (1 - waiting.size / last));
      } finally {
        for (const program of waiting.keys()) making.delete(program); // (the stage was taken, or the picture lost: nobody waits for them here any more)
      }
    },
    end() {
      for (const picture of pictures.values()) picture.dispose();
      pictures.clear();
    },
  };
}

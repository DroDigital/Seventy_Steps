/**
 * A place as tools/claim_studio.mjs keeps it: one frame of the running game taken apart, so that the thing in the sky can be drawn into it without
 * the game. Everything before the sky is laid over it (or, in water, added to what the sky gives), so three drawings of one frame hold it whole:
 * with the sky black, with it white, and with each of its points saying which way it lies (a fourth is the frame as it was, for the thing's own folds). What the last pass is told (post uniforms) and
 * what the night's shader is told come with it. `take` runs in the game's page, `store` and `load` are the file's two ends.
 */

import * as THREE from 'three';
import type { ClaimState } from '../../src/data/claimScene';
import type { Pipeline } from '../../src/render/pipeline';
import type { Sky } from '../../src/render/sky';

type Told = number | number[] | number[][];

export interface Still {
  width: number;
  height: number;
  black: Float32Array<ArrayBuffer>; // rgba, what stands before a black sky whose alpha is 0
  white: Float32Array<ArrayBuffer>; // and before a white one whose alpha is 1
  ways: Float32Array<ArrayBuffer>; // and before one coloured by direction (0.5 + 0.5 d)
  seen: Float32Array<ArrayBuffer>; // and the frame as the game drew it, before the last pass
  depth: Float32Array<ArrayBuffer>;
  water: Float32Array<ArrayBuffer>; // rgba, where water lies (the last pass thins the mist over it)
  waterSize: number;
  camera: { world: number[]; projection: number[] };
  post: Record<string, Told>;
  sky: Record<string, Told>;
  palette: number[];
  flow: number[]; // the current of the low mist about the investigator (render/mistCurrent.ts), rgba in bytes, a square
  truths: { t: number; picture: Uint8Array<ArrayBuffer> }[]; // the same frame as the game shows it at some seconds of the scene
}

const VERT = 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const COPY = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

function told(uniforms: Record<string, THREE.IUniform>): Record<string, Told> {
  const flat = (v: unknown): Told | undefined => {
    if (typeof v === 'number') return v;
    if (v && typeof (v as THREE.Vector3).toArray === 'function') return (v as THREE.Vector3).toArray();
    if (ArrayBuffer.isView(v)) return Array.from(v as Float32Array);
    if (Array.isArray(v) && v.length) return v.map(flat) as number[] | number[][];
    return undefined;
  };
  const out: Record<string, Told> = {};
  for (const [name, u] of Object.entries(uniforms)) {
    const v = (u.value as THREE.Texture | null)?.isTexture ? undefined : flat(u.value);
    if (v !== undefined) out[name] = v;
  }
  return out;
}

/** Lays what was told back into a material's uniforms. */
export function tell(uniforms: Record<string, THREE.IUniform>, what: Record<string, Told>, but: (name: string) => boolean = () => false): void {
  const lay = (to: unknown, v: Told): unknown => {
    if (typeof v === 'number') return v;
    if (to && typeof (to as THREE.Vector3).fromArray === 'function') return (to as THREE.Vector3).fromArray(v as number[]);
    if (Array.isArray(to)) return to.map((x, i) => (v[i] === undefined ? x : lay(x, v[i] as Told)));
    if (ArrayBuffer.isView(to)) (to as Float32Array).set(v as number[]);
    return to;
  };
  for (const [name, v] of Object.entries(what)) if (uniforms[name] && !but(name)) uniforms[name].value = lay(uniforms[name].value, v);
}

function reader(renderer: THREE.WebGLRenderer): (from: THREE.Texture, w: number, h: number) => Float32Array<ArrayBuffer> {
  const scene = new THREE.Scene();
  const material = new THREE.ShaderMaterial({ uniforms: { t: { value: null as THREE.Texture | null } }, vertexShader: COPY, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main() { gl_FragColor = textureLod(t, vUv, 0.0); }', depthTest: false, depthWrite: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  scene.add(quad);
  const camera = new THREE.Camera();
  return (from, w, h) => {
    const target = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    material.uniforms.t!.value = from;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    const out = new Float32Array(w * h * 4);
    renderer.readRenderTargetPixels(target, 0, 0, w, h, out);
    renderer.setRenderTarget(null);
    target.dispose();
    return out;
  };
}

/** Takes the frame the page now stands before apart, all in one go: nothing in the game moves between its drawings. `states` are the seconds also kept as the game shows them. */
export function take(pipeline: Pipeline, sky: Sky, scene: THREE.Scene, camera: THREE.PerspectiveCamera, me: { x: number; y: number; z: number }, states: { t: number; state: ClaimState }[]): Still {
  const { renderer, post } = pipeline;
  const [width, height] = [pipeline.size.x, pipeline.size.y];
  const read = reader(renderer);
  const own = sky.mesh.material as THREE.ShaderMaterial;
  const plain = new THREE.ShaderMaterial({ uniforms: { uWhat: { value: 0 } }, vertexShader: VERT, fragmentShader: 'uniform float uWhat; varying vec3 vDir; void main() { gl_FragColor = uWhat < 0.5 ? vec4(0.0) : uWhat < 1.5 ? vec4(1.0) : vec4(0.5 + 0.5 * normalize(vDir), 1.0); }', side: own.side, depthTest: own.depthTest, depthWrite: own.depthWrite });
  const draw = (): void => pipeline.render(scene, camera, me);
  sky.claim.update(null, 0);
  draw();
  const seen = read(post.uniforms.tScene.value, width, height);
  sky.claim.update(states.at(-1)!.state, 0); // (it is there: the far land covers whole pixels)
  sky.mesh.material = plain;
  const raw = (what: number): Float32Array<ArrayBuffer> => {
    plain.uniforms.uWhat!.value = what;
    draw();
    return read(post.uniforms.tScene.value, width, height);
  };
  const [black, white, ways] = [raw(0), raw(1), raw(2)];
  const deep = read(post.uniforms.tDepth.value!, width, height);
  sky.mesh.material = own;
  const truths = states.map(({ t, state }) => {
    sky.claim.update(state, 0);
    sky.claim.gaze(camera, 0, true);
    draw();
    draw(); // (twice, for what reads the frame before)
    const c = pipeline.shot();
    return { t, picture: new Uint8Array(c.getContext('2d')!.getImageData(0, 0, width, height).data) };
  });
  const waterMap = post.uniforms.tWaterMap.value as THREE.Texture | null;
  const waterSize = (waterMap?.image as { width?: number } | undefined)?.width ?? 0;
  return {
    width, height, black, white, ways, seen, waterSize, truths,
    depth: deep.filter((_, i) => i % 4 === 0),
    water: waterMap && waterSize ? read(waterMap, waterSize, waterSize) : new Float32Array(0),
    camera: { world: camera.matrixWorld.toArray(), projection: camera.projectionMatrix.toArray() },
    post: told(post.uniforms),
    sky: told(own.uniforms),
    palette: Array.from((post.uniforms.tPalette.value as THREE.DataTexture).image.data as Uint8Array),
    flow: Array.from((post.uniforms.tFlow.value as THREE.DataTexture).image.data as Uint8Array),
  };
}

const BIG = ['black', 'white', 'ways', 'seen', 'depth', 'water'] as const;

/** The file: how long its head is, the head (JSON), and the pictures one after another, the large ones in half floats but for the depth. */
export function store(s: Still): Uint8Array<ArrayBuffer> {
  const parts = BIG.map((k) => (k === 'depth' ? new Uint8Array(s[k].buffer) : new Uint8Array(Uint16Array.from(s[k], (v) => THREE.DataUtils.toHalfFloat(Math.max(-65000, Math.min(65000, v)))).buffer)));
  const { black: _b, white: _w, ways: _y, seen: _s, depth: _d, water: _a, truths, ...rest } = s;
  const head = new TextEncoder().encode(JSON.stringify({ ...rest, sizes: parts.map((p) => p.length), truths: truths.map((t) => t.t) }).padEnd(8, ' '));
  const all = [new Uint8Array(new Uint32Array([head.length]).buffer), head, ...parts, ...truths.map((t) => t.picture)];
  const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of all) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

export function load(file: ArrayBuffer): Still {
  const length = new Uint32Array(file.slice(0, 4))[0]!;
  const { sizes, truths, ...head } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, length))) as Omit<Still, 'truths'> & { sizes: number[]; truths: number[] };
  let at = 4 + length;
  const next = (n: number): ArrayBuffer => file.slice(at, (at += n));
  const big = Object.fromEntries(BIG.map((k, i) => [k, k === 'depth' ? new Float32Array(next(sizes[i]!)) : Float32Array.from(new Uint16Array(next(sizes[i]!)), (v) => THREE.DataUtils.fromHalfFloat(v))]));
  return { ...head, ...big, truths: truths.map((t) => ({ t, picture: new Uint8Array(next(head.width * head.height * 4)) })) } as Still;
}

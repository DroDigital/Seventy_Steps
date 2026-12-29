/**
 * The page of tools/claim_studio.mjs: the thing in the night sky drawn into stills of the places it is seen from (tools/claim/still.ts), in seconds and
 * without the game. Nothing of it is a copy: its square is drawn by render/claimSky.ts, the sky by the game's own night shader on its own sphere,
 * the glow by render/bloom.ts and the picture by the last pass (render/postPass.ts); only what stands before the sky is a still. What moves in the game besides
 * (the grass, the mist, the water's ripples, the wheel of the stars) stands still here.
 */

import * as THREE from 'three';
import { claimAgainAt, claimAt, claimRestAt, type ClaimState } from '../../src/data/claimScene';
import { LOOKS } from '../../src/data/looks';
import { createBloom } from '../../src/render/bloom';
import { CLAIM_MIRRORED, CLAIM_SQUARE } from '../../src/render/claimSky';
import { mistNoise } from '../../src/render/mistNoise';
import { MINUTES } from '../../src/render/moments';
import { createPostPass, paletteTexture } from '../../src/render/postPass';
import { SKY_FRAG } from '../../src/render/shaders/sky';
import type { RealmLook } from '../../src/render/realmLook';
import { createSky } from '../../src/render/sky';
import { compared, counter, png, sheet, type Counts, type Picture, type Shot } from './sheet';
import { load, tell, type Still } from './still';

const FLAT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/** Where the ground, the walls and the water stand before the sky, and what comes through them. */
const LAID = `
uniform sampler2D tBlack;
uniform sampler2D tWhite;
uniform sampler2D tAway;
uniform sampler2D tSky;
uniform sampler2D tPool;
varying vec2 vUv;
void main() {
  vec4 a = textureLod(tBlack, vUv, 0.0);
  vec4 through = textureLod(tWhite, vUv, 0.0) - a;
  bool open = textureLod(tAway, vUv, 0.0).r > 0.999999;
  vec4 sky = open ? textureLod(tSky, vUv, 0.0) : vec4(textureLod(tPool, vUv, 0.0).rgb, 1.0);
  gl_FragColor = vec4(a.rgb + through.rgb * sky.rgb, a.a + through.a * sky.a);
}`;

/** The night's shader by the way each of the water's pixels sees the sky. */
const poolFrag = (): string => {
  const read = 'vec3 d = normalize(vDir);';
  if (!SKY_FRAG.includes(read) || !SKY_FRAG.includes('varying vec3 vDir;')) throw new Error('the night\'s shader reads its direction another way: tools/claim/studio.ts');
  return SKY_FRAG.replace('varying vec3 vDir;', 'varying vec2 vUv;\nuniform sampler2D tBlack;\nuniform sampler2D tWhite;\nuniform sampler2D tWays;\nuniform sampler2D tAway;')
    .replace(read, `vec3 black = textureLod(tBlack, vUv, 0.0).rgb;
  vec3 through = textureLod(tWhite, vUv, 0.0).rgb - black;
  if (textureLod(tAway, vUv, 0.0).r > 0.999999 || max(max(through.r, through.g), through.b) < 0.004) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec3 d = normalize((textureLod(tWays, vUv, 0.0).rgb - black) / max(through, vec3(0.001)) * 2.0 - 1.0);`);
};

const texture = (data: Float32Array<ArrayBuffer>, w: number, h: number, format: THREE.PixelFormat = THREE.RGBAFormat): THREE.DataTexture => {
  const t = new THREE.DataTexture(data, w, h, format, THREE.FloatType);
  t.needsUpdate = true;
  return t;
};

THREE.ColorManagement.enabled = false;
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setClearColor(0, 0);
const sky = createSky({ now: LOOKS.hub } as RealmLook); // (its colours are the still's own, told below)
const night = sky.mesh.material as THREE.ShaderMaterial;
sky.mesh.onBeforeRender = () => {};
const dome = new THREE.Scene();
dome.add(sky.mesh);

interface Place { still: Still; draw(state: ClaimState | null): Picture }

function place(still: Still): Place {
  const { width: w, height: h } = still;
  const half = { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const;
  const [open, pooled, laid] = [new THREE.WebGLRenderTarget(w, h, half), new THREE.WebGLRenderTarget(w, h, half), new THREE.WebGLRenderTarget(w, h, half)];
  const picture = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
  const away = texture(still.depth, w, h, THREE.RedFormat);
  const maps = { tBlack: { value: texture(still.black, w, h) }, tWhite: { value: texture(still.white, w, h) }, tWays: { value: texture(still.ways, w, h) }, tAway: { value: away } };
  const flat = new THREE.Camera();
  const pass = (material: THREE.ShaderMaterial): THREE.Scene => {
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    const s = new THREE.Scene();
    s.add(quad);
    return s;
  };
  const pool = pass(new THREE.ShaderMaterial({ defines: { ...night.defines }, uniforms: { ...night.uniforms, ...maps }, vertexShader: FLAT, fragmentShader: poolFrag(), depthTest: false, depthWrite: false }));
  const over = pass(new THREE.ShaderMaterial({ uniforms: { ...maps, tSky: { value: open.texture }, tPool: { value: pooled.texture } }, vertexShader: FLAT, fragmentShader: LAID, depthTest: false, depthWrite: false }));
  const wet = still.ways.some((v, i) => i % 4 === 2 && still.depth[i >> 2]! < 0.999999 && Math.abs(v - still.black[i]!) > 0.02);
  const eye = new THREE.PerspectiveCamera();
  eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false;
  eye.matrixWorld.fromArray(still.camera.world);
  eye.matrix.copy(eye.matrixWorld);
  eye.matrixWorldInverse.copy(eye.matrixWorld).invert();
  eye.projectionMatrix.fromArray(still.camera.projection);
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
  const post = createPostPass(laid.texture, away);
  const bloom = createBloom(w, h, THREE.HalfFloatType);
  tell(post.uniforms, still.post);
  // (the shafts of the moon and the lantern in the mist are cut by depth maps that a still does not keep)
  const lit = new THREE.DataTexture(new Uint8Array(4).fill(255), 1, 1); // the shadows' depth maps are not kept: the moon and the lantern light the mist as if nothing stood in their way
  lit.needsUpdate = true;
  for (const map of ['uShadowMap', 'uShadowFarMap', 'uLShadowMap'] as const) post.uniforms[map].value = lit;
  if (still.flow) {
    (post.uniforms.tFlow.value as THREE.DataTexture).image.data!.set(still.flow);
    post.uniforms.tFlow.value.needsUpdate = true;
  } else post.uniforms.uFlow.value.w = 0;
  const palette: [number, number, number][] = [];
  for (let i = 0; i < still.palette.length; i += 4) palette.push([still.palette[i]! / 255, still.palette[i + 1]! / 255, still.palette[i + 2]! / 255]);
  post.uniforms.tPalette.value = paletteTexture(palette);
  post.uniforms.tMist.value = mistNoise();
  post.uniforms.tBloom.value = bloom.texture;
  post.uniforms.tBloomWide.value = bloom.wide;
  if (still.waterSize) {
    const water = texture(still.water, still.waterSize, still.waterSize);
    water.minFilter = water.magFilter = THREE.LinearFilter;
    post.uniforms.tWaterMap.value = water;
  }
  return {
    still,
    draw(state) {
      tell(night.uniforms, still.sky, (name) => /^uClaim/.test(name));
      sky.claim.update(state, 0);
      sky.claim.gaze(eye, 0, true);
      sky.claim.march(renderer);
      sky.mesh.position.setFromMatrixPosition(eye.matrixWorld);
      sky.mesh.updateMatrixWorld();
      renderer.setRenderTarget(open);
      renderer.clear();
      renderer.render(dome, eye);
      if (wet) {
        CLAIM_MIRRORED.value = 1;
        renderer.setRenderTarget(pooled);
        renderer.render(pool, eye); // (its clouds drift by where the eye stands)
        CLAIM_MIRRORED.value = 0;
      }
      renderer.setRenderTarget(laid);
      renderer.render(over, flat);
      bloom.render(renderer, laid.texture, { depth: away, projInv: eye.projectionMatrixInverse });
      renderer.setRenderTarget(picture);
      renderer.render(post.scene, post.camera);
      const data = new Uint8Array(w * h * 4);
      renderer.readRenderTargetPixels(picture, 0, 0, w, h, data);
      renderer.setRenderTarget(null);
      const up = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y++) up.set(data.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      return { data: up, width: w, height: h };
    },
  };
}

const places = new Map<string, Place>();

/** His last minutes for the folds: pieces of the places themselves, dark as the lens drew them; or, for a comparison with the game, one place eight times over, as a page of the game that has stood nowhere else holds them. */
function minutes(of: Place[], whole: boolean): void {
  const [w, h] = [160, 90];
  const tiles = new Float32Array(w * 4 * h * 2 * 4);
  for (let k = 0; k < 8; k++) {
    const p = of[k % of.length]!;
    const zoom = whole ? 1 : 0.8 - 0.05 * Math.floor(k / of.length);
    const [ox, oy] = whole ? [0, 0] : [((k * 0.37) % 1) * (1 - zoom), 0];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const from = (Math.floor((oy + ((y + 0.5) / h) * zoom) * p.still.height) * p.still.width + Math.floor((ox + ((x + 0.5) / w) * zoom) * p.still.width)) * 4;
        const to = ((Math.floor(k / 4) * h + y) * w * 4 + (k % 4) * w + x) * 4;
        tiles.set(p.still.seen.subarray(from, from + 4), to);
      }
    }
  }
  const t = texture(tiles, w * 4, h * 2);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  MINUTES.shown.uMoments.value?.dispose();
  MINUTES.shown.uMoments.value = t;
}

export interface Ask { views: string[]; t: number[]; still?: boolean; big?: number; cols?: number; square?: number; with?: Partial<ClaimState>; stage?: number; phase?: number; again?: boolean }

const stateAt = (ask: Ask, t: number): ClaimState | null => {
  const rest = claimRestAt(ask.phase ?? 0.8, ask.stage ?? 1);
  if (ask.stage) sky.claim.rest(rest, t);
  else sky.claim.rest(t > 70 ? claimRestAt(0.735, 1, true) : null, t);
  if (ask.stage && !ask.again) return null;
  const s = ask.again ? claimAgainAt(t, rest, ask.still) : claimAt(t, ask.still);
  return { ...s, ...ask.with };
};

const studio = {
  async open(names: string[]): Promise<void> {
    for (const name of names) if (!places.has(name)) places.set(name, place(load(await (await fetch(`/place/${name}`)).arrayBuffer())));
    minutes([...places.values()], false);
  },
  /** Every second asked for in every view: each picture, and all on one sheet. */
  shoot(ask: Ask): { pictures: { name: string; url: string }[]; sheet: string } {
    if (ask.square) CLAIM_SQUARE.forEach((q) => Object.assign(q, { texels: ask.square }));
    const shots: (Shot & { name: string })[] = [];
    for (const view of ask.views) for (const t of ask.t) shots.push({ name: `${view}-${String(t).padStart(2, '0')}`, label: `${view} ${t} s`, picture: places.get(view)!.draw(stateAt(ask, t)) });
    return { pictures: shots.map((s) => ({ name: s.name, url: png(s.picture, ask.big ?? 1) })), sheet: sheet(shots, ask.cols ?? ask.t.length) };
  },
  /** A row of n pictures from one second to another, and what is counted over twelve pictures a second between them. */
  strip(ask: Ask, from: number, to: number, n: number, perSecond = 12): { url: string; counts: Counts }[] {
    return ask.views.map((view) => {
      const count = counter(perSecond);
      const p = places.get(view)!;
      for (let i = 0; i <= Math.round((to - from) * perSecond); i++) count.add(p.draw(stateAt(ask, from + i / perSecond)));
      const shots = Array.from({ length: n }, (_, i) => { const t = from + ((to - from) * i) / Math.max(1, n - 1); return { label: `${view} ${t.toFixed(2)} s`, picture: p.draw(stateAt(ask, t)) }; });
      return { url: sheet(shots, ask.cols ?? Math.min(n, 5)), counts: count.counts() };
    });
  },
  /** The studio's picture beside the game's own of the same frame, and how far they lie apart. */
  truth(view: string): { t: number; mean: number; share: number; pixels: number; url: string }[] {
    const p = places.get(view)!;
    minutes([p], true);
    const out = p.still.truths.map(({ t, picture }) => {
      const mine = p.draw(stateAt({ views: [view], t: [t] }, t));
      const games: Picture = { data: new Uint8ClampedArray(picture), width: p.still.width, height: p.still.height };
      const { apart, ...far } = compared(mine, games);
      return { t, ...far, url: sheet([{ label: `${view} ${t} s, the game`, picture: games }, { label: 'the studio', picture: mine }, { label: `apart, eight times over: ${far.mean} of 255`, picture: apart }], 3) };
    });
    minutes([...places.values()], false);
    return out;
  },
  /** What the GPU says of it: programs and draws of one picture, and whether a shader failed. */
  info: () => ({ programs: renderer.info.programs?.length ?? 0, textures: renderer.info.memory.textures }),
};

declare global { interface Window { studio: typeof studio } }
window.studio = studio;

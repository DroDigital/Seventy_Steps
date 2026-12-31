/**
 * Render pipeline (spec §2): the world renders into a low-res target (400×225 scaled by the
 * resolution setting: 640×360 by default (2026-11-03, as in round 56: a whole number of times over on the common screens; 800×450 from round 58)), then the one post pass draws into a picture of the same
 * size, and the last pass (present.ts, 2026-11-03) puts it on the canvas: with even pixels, a canvas as many pixels as the screen gives
 * its letterboxed 16:9 box, every picture pixel drawn the same size (evenPixels.ts); without, a canvas of the picture's size, which CSS
 * upscales nearest-neighbour (`image-rendering: pixelated`), as before.
 * The shaders a scene needs are compiled ahead, out of sight (playtest round 10: compiled on the
 * first frame drawn, they held the page on black): in parallel, where the browser can.
 */

import * as THREE from 'three';
import { FX, LIGHTING, RENDER, SETTINGS } from '../data/tuning';
import { createBloom } from './bloom';
import { createLanternShadow, type LanternShadow } from './lanternShadow';
import { createLampShadows, type LampShadows } from './lampShadows';
import type { NearField } from './displaceField';
import { createMirrorView, type MirrorView } from './mirrorView';
import { createMoments } from './moments';
import { createReflection, type Reflection } from './reflection';
import { createMoonShadow, type MoonShadow } from './moonShadow';
import { createPostPass, type PostPass } from './postPass';
import { createPresent } from './present';
import { castSilhouettes } from './silhouetteCasters';
import { halosIn } from './halos';
import { createSoftDepth, drawSoft, softenedIn } from './softParticles';
import { worldUniforms } from './worldMaterial';

/** A scene as it has been drawn. */
export interface Drawn {
  scene: THREE.Texture;
  depth: THREE.Texture;
  width: number;
  height: number;
}

/** What finishes a picture in place of the world's own post pass, and what it is then shown as (render/film/filmFinish.ts). */
export interface Finish {
  readonly target: THREE.WebGLRenderTarget;
  /** What must be drawn before the scene is, a picture `width` by `height`: its lights' shadows are there by then. */
  first?(camera: THREE.Camera, renderer: THREE.WebGLRenderer, width: number, height: number): void;
  /** Told the scene's depth alone, before it is lit (shaders/filmLook.ts). */
  before(from: Drawn, camera: THREE.Camera, renderer: THREE.WebGLRenderer): void;
  /** Made from the scene as it was lit. */
  finish(from: Drawn, camera: THREE.Camera, renderer: THREE.WebGLRenderer): void;
}

/** How much finer than the game's a picture is drawn: so many times the player's own scale, and at most so many lines (and never more than the screen has); `edges`: at how many points of a pixel an edge is asked for. */
export interface Finer {
  times: number;
  lines: number;
  edges: number;
}

export interface Pipeline {
  renderer: THREE.WebGLRenderer;
  post: PostPass;
  /** The moon's shadows (round 34): `render` says where and whether, and draws the map before the world. */
  shadow: MoonShadow;
  /** The lantern's shadows (round 34): drawn from the investigator in the way the camera looks, in the open night and under a roof alike. */
  lantern: LanternShadow;
  /** The lamps' shadows (round 35): `update` is told the lamps that may cast before the frame is drawn. */
  lamps: LampShadows;
  /** The sea's mirror (round 35): drawn before the frame when there is water about. */
  reflection: Reflection;
  mirror: MirrorView;
  /** Internal render size in pixels (low-res target, or full canvas when pixelation is off). */
  size: THREE.Vector2;
  /** `scale` multiplies the low-res target (the settings menu's resolution scale); `even`: the picture is spread over the screen's own pixels, each of its pixels drawn the same size (Settings › Display), or else blown up nearest-neighbour by the browser. */
  resize(lowRes: boolean, scale?: number, even?: boolean): void;
  /** The device pixel ratio the canvas was last sized for: when the window moves to another screen it can change with no resize. */
  readonly dpr: number;
  /** The last frame as shown, before it is spread over the screen: a canvas the picture's size (P keeps it). */
  shot(): HTMLCanvasElement;
  /** `shadowAt`: where the shadow maps are centred (the investigator), or null for none (the setting off, not in the world: round 34); `moon`: the moon is drawn over the open ground too, and not under a roof or in a dungeon. */
  render(scene: THREE.Scene, camera: THREE.Camera, shadowAt?: { x: number; y: number; z: number } | null, moon?: boolean): void;
  /** Softens the picture as it is put on the canvas, behind an open menu: the radius, as a share of its height (0: sharp). */
  soften(share: number): void;
  /** Puts the last picture on the canvas again, the world undrawn (render/heldPicture.ts): only its softening may have changed. */
  again(): void;
  /** The particles' batch, drawn after the world and softened where they meet it (round 113: render/softParticles.ts); none: drawn with the world. */
  softParticles(mesh: THREE.Mesh | undefined): void;
  /** The faces near the eye displaced (2026-12-22: render/displaceField.ts): what the camera sees of them drawn before the world is, for it to light. */
  nearField(field: NearField): void;
  /** Sets the world's own particles, near field, sea and mirrors aside, for a scene that is none of the world's (render/film), and has its picture finished by a pass of its own; the answer brings them back. */
  alone(finish?: Finish, shadows?: { sun: MoonShadow; lamps: LampShadows }, finer?: Finer): () => void;
  /** Draws such a scene with that share of the lines it would have (ui/filmEase.ts). The world's own picture is not touched by it. */
  finely(share: number): void;
  /** Starts compiling every shader the scene and the post pass need; resolves once they can be drawn without a stall. */
  compile(scene: THREE.Scene, camera: THREE.Camera): Promise<void>;
  /** The same for what draws `o` alone, whatever scene it comes to stand in (three's lights and fog are used by none; 2026-12-21: the near field's programs, render/displaceField.ts). */
  prepare(o: THREE.Object3D, camera: THREE.Camera): Promise<void>;
  /** Compiles, then draws a frame (sending the GPU what the scene holds), so the next one shown comes at once. */
  warm(scene: THREE.Scene, camera: THREE.Camera): Promise<void>;
  /** The last frame's low-res picture as the world drew it, before the post pass: RGBA bytes, rows from the bottom (the glitch hunts read it: round 21). */
  grab(): { data: Uint8Array; width: number; height: number };
}

export function createPipeline(parent: HTMLElement): Pipeline {
  // Shaders work directly in display sRGB, so no colour-space conversions anywhere.
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.setClearColor(new THREE.Color(...FX.fogColor));
  renderer.info.autoReset = false;
  parent.appendChild(renderer.domElement);

  // 2026-12-12: the world is drawn into a target that holds more than white (half floats), so a flame, a lit pane and the moon are brighter than
  // what they light, the bloom is gathered from their true brightness and the post pass rolls the highlights off with their hue kept
  // (shaders/tone.ts). A device that cannot draw into one keeps the bytes it had: the picture is the same but for what is clipped at white.
  const hdr = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  const sceneType = hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const target = new THREE.WebGLRenderTarget(RENDER.width, RENDER.height, {
    type: sceneType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
    depthBuffer: true,
    depthTexture: new THREE.DepthTexture(RENDER.width, RENDER.height), // read by the volumetric fog (round 16)
  });
  const post = createPostPass(target.texture, target.depthTexture);
  const bloom = createBloom(RENDER.width, RENDER.height, sceneType);
  post.uniforms.tBloom.value = bloom.texture;
  post.uniforms.tBloomWide.value = bloom.wide;
  const softDepth = createSoftDepth(target.depthTexture!, RENDER.width, RENDER.height); // the world's depth for the particles to meet softly (round 113)
  let soft: THREE.Mesh | null = null;
  let near: NearField | null = null;
  let finish: Finish | null = null;
  const picture = new THREE.WebGLRenderTarget(RENDER.width, RENDER.height, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false }); // what the post pass draws, at the low-res size (the last pass filters it bilinearly where two of its pixels share a screen pixel)
  const present = createPresent(picture.texture);
  const canvasSize = new THREE.Vector2(RENDER.width, RENDER.height);
  let dpr = 1;
  const shadow = createMoonShadow();
  const lantern = createLanternShadow();
  const lamps = createLampShadows();
  let cast = { sun: shadow, lamps }; // the maps drawn now: the world's, or a film's
  const reflection = createReflection();
  const mirror = createMirrorView();
  const moments = createMoments();
  const drawn = (): Drawn => ({ scene: target.texture, depth: target.depthTexture!, width: target.width, height: target.height });
  worldUniforms.uMarkCharacters.value = 1; // the post pass reads characters from the target's alpha
  const size = new THREE.Vector2(RENDER.width, RENDER.height);
  const shown = new THREE.Vector2();
  let spread = false; // the picture over the whole of the screen's own pixels

  const render = (scene: THREE.Scene, camera: THREE.Camera, shadowAt: { x: number; y: number; z: number } | null = null, moon = true): void => {
    renderer.info.reset();
    // Every pass sees the same pose. Three would otherwise rebuild the entire hierarchy
    // for every shadow layer, reflection and the main camera. Each camera still updates.
    const auto = scene.matrixWorldAutoUpdate;
    if (auto) scene.updateMatrixWorld();
    scene.matrixWorldAutoUpdate = false;
    try {
      if (shadowAt) cast.sun.focus.set(shadowAt.x, shadowAt.y, shadowAt.z);
      cast.sun.enabled = !!shadowAt && moon;
      cast.sun.render(renderer, scene);
      lantern.enabled = !!shadowAt;
      lantern.render(renderer, scene, camera, shadowAt ?? cast.sun.focus);
      cast.lamps.enabled = !!shadowAt;
      cast.lamps.render(renderer, scene, shadowAt ?? cast.sun.focus);
      near?.aside(true);
      reflection.render(renderer, scene, camera);
      const watered = worldUniforms.uReflectOn.value; // (the water's picture is the eye's: a hall's mirror, which sees from another place, does without it)
      worldUniforms.uReflectOn.value = 0;
      mirror.render(renderer, scene, camera);
      worldUniforms.uReflectOn.value = watered;
      near?.aside(false);
      const pu = post.uniforms;
      pu.uContact.value.x = shadowAt ? LIGHTING.contact.strength : 0; // fine shadows go with the shadows (round 113)
      camera.updateMatrixWorld();
      // Capture the final camera after shake, breathing and projection skew.
      pu.uCamPos.value.setFromMatrixPosition(camera.matrixWorld);
      pu.uCamWorld.value.copy(camera.matrixWorld);
      pu.uProjInv.value.copy(camera.projectionMatrixInverse);
      pu.uProj.value.copy(camera.projectionMatrix);
      pu.uView.value.copy(camera.matrixWorldInverse);
      near?.draw(renderer, camera, target.width, target.height);
      finish?.first?.(camera, renderer, target.width, target.height);
      renderer.setRenderTarget(target);
      drawSoft(renderer, target, softDepth, [...halosIn(scene), ...softenedIn(scene), ...(soft ? [soft] : [])], camera, () => {
        if (finish) { // twice: its depth, and then, lit by what is found from that, what is nearest and no more
          worldUniforms.uDepthOnly.value = 1;
          renderer.render(scene, camera);
          worldUniforms.uDepthOnly.value = 0;
          finish.before(drawn(), camera, renderer);
          renderer.setRenderTarget(target);
          renderer.autoClearDepth = false;
        }
        renderer.render(scene, camera);
        renderer.autoClearDepth = true;
      });
    } finally {
      scene.matrixWorldAutoUpdate = auto;
    }
    if (finish) {
      finish.finish(drawn(), camera, renderer);
      present.set(shown.set(finish.target.width, finish.target.height), canvasSize, spread); // (it may be finer than what was drawn: the screen's own)
    } else {
      moments.take(renderer, target.texture);
      bloom.render(renderer, target.texture, { depth: target.depthTexture, projInv: camera.projectionMatrixInverse }); // (2026-12-15: with the depth, so the mist scatters a far light's glow alone)
      renderer.setRenderTarget(picture);
      renderer.render(post.scene, post.camera);
    }
    renderer.setRenderTarget(null);
    renderer.render(present.scene, present.camera);
  };
  /** Every program is also taken into use (its uniforms read) once compiled: that waits on the GPU, and would stall the first frame that draws it. */
  const use = (root: THREE.Object3D): void =>
    root.traverse((o) => {
      for (const m of [(o as Partial<THREE.Mesh>).material ?? []].flat()) (renderer.properties.get(m) as { currentProgram?: THREE.WebGLProgram }).currentProgram?.getUniforms();
    });
  const compile = async (scene: THREE.Scene, camera: THREE.Camera): Promise<void> => {
    await Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(post.scene, post.camera), renderer.compileAsync(present.scene, present.camera), renderer.compileAsync(castSilhouettes.scene, camera)]); // (round 94: the foes' shapes in the shadow maps too)
    for (const root of [scene, post.scene, present.scene, castSilhouettes.scene]) use(root);
  };

  let finer: Finer | null = null;
  let eased = 1; // the share of a film's lines that are drawn
  /** The world is drawn with one point to a pixel; its edges are its pixels'. */
  const points = (n: number): void => {
    if (target.samples === n) return;
    target.samples = hdr ? Math.min(n, renderer.capabilities.maxSamples) : 0;
    target.dispose(); // (it is made anew, with as many)
  };
  let asked: Parameters<Pipeline['resize']> | null = null; // the size the game last asked for
  const self: Pipeline = {
    renderer,
    post,
    shadow,
    lantern,
    lamps,
    reflection,
    mirror,
    size,
    get dpr() {
      return dpr;
    },
    render,
    soften: present.soften,
    again() {
      renderer.setRenderTarget(null);
      renderer.render(present.scene, present.camera);
    },
    compile,
    prepare: (o, camera) => renderer.compileAsync(o, camera).then(() => use(o)),
    softParticles(mesh) {
      soft = mesh ?? null;
    },
    nearField(field) {
      near = field;
    },
    alone(finishing, shadows, detail) {
      const [particles, field, sea] = [soft, near, reflection.enabled];
      [soft, near, reflection.enabled] = [null, null, false];
      finish = finishing ?? null;
      cast = shadows ?? { sun: shadow, lamps };
      finer = detail ?? null;
      points(finer?.edges ?? 0);
      if (finer && asked) self.resize(...asked);
      present.show(finish?.target.texture ?? picture.texture);
      return () => {
        [soft, near, reflection.enabled] = [particles, field, sea];
        finish = null;
        points(0);
        cast = { sun: shadow, lamps };
        if (finer && ((finer = null), asked)) self.resize(...asked);
        present.set(size, canvasSize, spread);
        present.show(picture.texture);
      };
    },
    finely(share) {
      if (share === eased) return;
      eased = share;
      if (finer && asked) self.resize(...asked);
    },
    async warm(scene, camera) {
      await compile(scene, camera);
      render(scene, camera);
    },
    grab() {
      const [width, height] = [target.width, target.height];
      const data = new Uint8Array(width * height * 4);
      if (!hdr) {
        renderer.readRenderTargetPixels(target, 0, 0, width, height, data);
        return { data, width, height };
      }
      const half = new Uint16Array(width * height * 4); // (the target holds half floats: read as such, and clipped to the bytes the glitch hunts read)
      renderer.readRenderTargetPixels(target, 0, 0, width, height, half);
      for (let i = 0; i < half.length; i++) data[i] = Math.round(Math.min(1, Math.max(0, THREE.DataUtils.fromHalfFloat(half[i]))) * 255);
      return { data, width, height };
    },
    shot() {
      const from = finish?.target ?? picture;
      const { width, height } = from;
      const data = new Uint8Array(width * height * 4);
      renderer.readRenderTargetPixels(from, 0, 0, width, height, data);
      const image = new ImageData(width, height);
      for (let y = 0; y < height; y++) image.data.set(data.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * width * 4); // (its rows come from the bottom)
      const canvas = Object.assign(document.createElement('canvas'), { width, height });
      canvas.getContext('2d')!.putImageData(image, 0, 0);
      return canvas;
    },
    resize(lowRes, scale = SETTINGS.resolution[3], even = true) {
      asked = [lowRes, scale, even];
      const aspect = RENDER.width / RENDER.height;
      const cssW = Math.min(innerWidth, innerHeight * aspect);
      const cssH = cssW / aspect;
      dpr = devicePixelRatio || 1;
      const screenW = Math.max(1, Math.round(cssW * dpr)); // the screen's pixels in the box
      const screenH = Math.max(1, Math.round(cssH * dpr));
      const fine = finer ? Math.max(scale, eased * Math.min(scale * finer.times, finer.lines / RENDER.height, screenH / RENDER.height)) : scale;
      const w = lowRes ? Math.round(RENDER.width * fine) : screenW;
      const h = lowRes ? Math.round(RENDER.height * fine) : screenH;
      spread = lowRes && even;
      canvasSize.set(spread ? screenW : w, spread ? screenH : h);
      renderer.setSize(canvasSize.x, canvasSize.y, false);
      renderer.domElement.style.width = `${spread ? screenW / dpr : cssW}px`; // spread: one canvas pixel to each of the screen's
      renderer.domElement.style.height = `${spread ? screenH / dpr : cssH}px`;
      target.setSize(w, h);
      softDepth.setSize(w, h);
      picture.setSize(w, h);
      bloom.setSize(w, h);
      reflection.setSize(w, h); // the sea's mirror and a hall's are sized from the picture, as the picture is
      mirror.setSize(w, h);
      size.set(w, h);
      present.set(size, canvasSize, spread);
    },
  };
  return self;
}

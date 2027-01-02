/**
 * Render pipeline (spec §2): the world renders into a low-res target (400×225 scaled by the
 * resolution setting: 640×360 by default (2026-11-03, as in round 56: a whole number of times over on the common screens; 800×450 from round 58)), then the one post pass draws into a picture of the same
 * size, and the last pass (present.ts, 2026-11-03) puts it on the canvas: with even pixels, a canvas as many pixels as the screen gives
 * its letterboxed 16:9 box, every picture pixel drawn the same size (evenPixels.ts); without, a canvas of the picture's size, which CSS
 * upscales nearest-neighbour (`image-rendering: pixelated`), as before.
 * Between the two, while a journey is made, the picture comes apart or together (2026-12-28: render/passage.ts): it is clear where nothing stands, and
 * the page shows the water that lies under the canvas.
 * The shaders a scene needs are compiled ahead, out of sight (playtest round 10: compiled on the
 * first frame drawn, they held the page on black): in parallel, where the browser can.
 */

import * as THREE from 'three';
import { FX, RENDER, SETTINGS } from '../data/tuning';
import { createBloom } from './bloom';
import { createGrounding, type Grounding } from './grounding';
import { createLanternShadow, type LanternShadow } from './lanternShadow';
import { createCasterMotion } from './casterMotion';
import { castersIn, solidAhead } from './casterScene';
import { createLampShadows, type LampShadows } from './lampShadows';
import type { NearField } from './displaceField';
import { createMirrorView, type MirrorView } from './mirrorView';
import { createMoments } from './moments';
import { drawEyeLights, eyeLightsIn, lightsInMist, sizeEyeLights } from './eyeLights';
import { createRainPass, type RainPass } from './rainPass';
import { createReflection, type Reflection } from './reflection';
import { createMoonShadow, type MoonShadow } from './moonShadow';
import { createSkyMap } from './skyMap';
import { createPassage, type Passage } from './passage';
import { createPostPass, type PostPass } from './postPass';
import { createPresent } from './present';
import { castSilhouettes } from './silhouetteCasters';
import { halosIn } from './halos';
import { createSoftDepth, drawSoft, softenedIn } from './softParticles';
import { veilsInMist } from './veilDepth';
import type { StepThrough } from './stepThrough';
import { worldUniforms } from './worldMaterial';

export interface Pipeline {
  renderer: THREE.WebGLRenderer;
  post: PostPass;
  /** The moon's shadows (round 34): `render` says where and whether, and draws the map before the world. */
  shadow: MoonShadow;
  /** The lantern's shadows (round 34): drawn from the investigator in the way the camera looks, in the open night and under a roof alike. */
  lantern: LanternShadow;
  /** The lamps' shadows (round 35): `update` is told the lamps that may cast before the frame is drawn. */
  lamps: LampShadows;
  /** What seats things on their ground (2026-12-27): the dark where they meet and the shadows at their feet, laid on the world as it is drawn. */
  grounding: Grounding;
  /** The sea's mirror (round 35): drawn before the frame when there is water about. */
  reflection: Reflection;
  mirror: MirrorView;
  /** The world coming apart between two places, and together again (2026-12-28): what of it stands is said here, by the veil (ui/veil.ts). */
  passage: Passage;
  /** The rain, in a picture of its own laid over the mist (2026-12-31): told of the dungeons' roofs. */
  rain: RainPass;
  /** What it draws over the world's picture and out of it: scenes of its own. */
  readonly passes: readonly THREE.Object3D[];
  /** Internal render size in pixels (low-res target, or full canvas when pixelation is off). */
  size: THREE.Vector2;
  /** `scale` multiplies the low-res target (the settings menu's resolution scale); `even`: the picture is spread over the screen's own pixels, each of its pixels drawn the same size (Settings › Display), or else blown up nearest-neighbour by the browser. */
  resize(lowRes: boolean, scale?: number, even?: boolean): void;
  /** The device pixel ratio the canvas was last sized for: when the window moves to another screen it can change with no resize. */
  readonly dpr: number;
  /** The last frame as shown, before it is spread over the screen: a canvas the picture's size (P keeps it). */
  shot(): HTMLCanvasElement;
  /** `shadowAt`: where the shadow maps are centred (the investigator), or null for none (the setting off, not in the world: round 34); `moon`: how far the moon's shadows are laid too (0..1), or null for no map of it: deep in a dungeon. */
  render(scene: THREE.Scene, camera: THREE.Camera, shadowAt?: { x: number; y: number; z: number } | null, moon?: number | null): void;
  /** Softens the picture as it is put on the canvas, behind an open menu: the radius, as a share of its height (0: sharp). */
  soften(share: number): void;
  /** Puts the last picture on the canvas again, the world undrawn (render/heldPicture.ts): only its softening may have changed, and what stands of it. */
  again(): void;
  /** Shows `picture` in place of the world's from the next `again` on, whatever its size (a film's: render/film/filmPicture.ts), on a canvas of the screen's own pixels; null: the world's. */
  instead(picture: THREE.WebGLRenderTarget | null): void;
  /** What such a picture is measured by: the canvas, in its own pixels, and how many times over the world's is drawn (0: as finely as the screen shows). */
  readonly canvas: THREE.Vector2;
  readonly scale: number;
  /** The particles' batch, drawn after the world and softened where they meet it (round 113: render/softParticles.ts); none: drawn with the world. */
  softParticles(mesh: THREE.Mesh | undefined): void;
  /** The faces near the eye displaced (2026-12-22: render/displaceField.ts): what the camera sees of them drawn before the world is, for it to light. */
  nearField(field: NearField): void;
  /** Who walks into a gate (2026-12-29: render/stepThrough.ts): what of them is past its pane is pictured before the world is drawn, for the gate's window to show. */
  stepThrough(step: StepThrough): void;
  /** Starts compiling every shader the scene and the post pass need; resolves once they can be drawn without a stall. */
  compile(scene: THREE.Scene, camera: THREE.Camera): Promise<void>;
  /** The same for what draws `o` alone, whatever scene it comes to stand in (three's lights and fog are used by none; 2026-12-21: the near field's programs, render/displaceField.ts). */
  prepare(o: THREE.Object3D, camera: THREE.Camera): Promise<void>;
  /** Compiles, then draws a frame (sending the GPU what the scene holds), so the next one shown comes at once. */
  warm(scene: THREE.Scene, camera: THREE.Camera): Promise<void>;
  /** The last frame's low-res picture as the world drew it, before the post pass: RGBA bytes, rows from the bottom (the glitch hunts read it: round 21). */
  grab(): { data: Uint8Array; width: number; height: number };
}

/**
 * What the world is drawn to. 2026-12-12: it holds more than white (half floats), so a flame, a lit pane and the moon are brighter than what they
 * light, the bloom is gathered from their true brightness and the post pass rolls the highlights off with their hue kept (shaders/tone.ts). A device
 * that cannot draw into one keeps the bytes it had: the picture is the same but for what is clipped at white.
 */
export function worldPicture(renderer: THREE.WebGLRenderer, width: number, height: number): THREE.WebGLRenderTarget {
  const hdr = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  return new THREE.WebGLRenderTarget(width, height, {
    type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
    depthBuffer: true,
    depthTexture: new THREE.DepthTexture(width, height), // read by the volumetric fog (round 16)
  });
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

  const target = worldPicture(renderer, RENDER.width, RENDER.height);
  const sceneType = target.texture.type;
  const hdr = sceneType === THREE.HalfFloatType;
  const post = createPostPass(target.texture, target.depthTexture);
  const bloom = createBloom(RENDER.width, RENDER.height, sceneType);
  const grounding = createGrounding(RENDER.width, RENDER.height, sceneType);
  post.uniforms.tBloom.value = bloom.texture;
  post.uniforms.tBloomWide.value = bloom.wide;
  const softDepth = createSoftDepth(target.depthTexture!, RENDER.width, RENDER.height); // the world's depth for the particles to meet softly (round 113)
  let soft: THREE.Mesh | null = null;
  let near: NearField | null = null;
  let step: StepThrough | null = null;
  const picture = new THREE.WebGLRenderTarget(RENDER.width, RENDER.height, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false }); // what the post pass draws, at the low-res size (the last pass filters it bilinearly where two of its pixels share a screen pixel)
  const present = createPresent(picture.texture);
  const passage = createPassage(picture.texture, target.depthTexture, post.uniforms, RENDER.width, RENDER.height);
  const canvasSize = new THREE.Vector2(RENDER.width, RENDER.height);
  let dpr = 1;
  const shadow = createMoonShadow();
  const skyMap = createSkyMap(hdr);
  const lantern = createLanternShadow();
  const lamps = createLampShadows();
  const apart = createCasterMotion();
  const reflection = createReflection();
  const mirror = createMirrorView();
  const moments = createMoments();
  const rain = createRainPass(target.depthTexture!, post.uniforms, RENDER.width, RENDER.height);
  post.uniforms.tRain.value = rain.texture;
  lightsInMist(post.uniforms);
  veilsInMist(post.uniforms);
  worldUniforms.uMarkCharacters.value = 1; // the post pass reads characters from the target's alpha
  const size = new THREE.Vector2(RENDER.width, RENDER.height);
  let other: THREE.WebGLRenderTarget | null = null; // what is shown in place of the world's picture
  const otherSize = new THREE.Vector2();
  let asked: Parameters<Pipeline['resize']> = [true]; // the size the game last asked for

  const render = (scene: THREE.Scene, camera: THREE.Camera, shadowAt: { x: number; y: number; z: number } | null = null, moon: number | null = 1): void => {
    renderer.info.reset();
    // Every pass sees the same pose. Three would otherwise rebuild the entire hierarchy
    // for every shadow layer, reflection and the main camera. Each camera still updates.
    const auto = scene.matrixWorldAutoUpdate;
    if (auto) scene.updateMatrixWorld();
    scene.matrixWorldAutoUpdate = false;
    try {
      if (shadowAt) shadow.focus.set(shadowAt.x, shadowAt.y, shadowAt.z);
      shadow.enabled = !!shadowAt && moon !== null;
      shadow.share = moon ?? 0; // A sealed room has no outdoor light for clouds to attenuate.
      shadow.render(renderer, scene);
      skyMap.render(renderer, scene, shadow.focus, shadow.enabled ? shadow.share : 0); // (2026-12-31: how much of the sky each place sees, and the clouds' shadows)
      lantern.enabled = !!shadowAt;
      const casters = castersIn(scene);
      lantern.render(renderer, casters, camera, shadowAt ?? shadow.focus);
      lamps.enabled = !!shadowAt;
      if (lamps.enabled) lamps.render(renderer, apart(casters), camera);
      rain.shelter(renderer, scene, camera);
      near?.aside(true);
      reflection.render(renderer, scene, camera);
      const watered = worldUniforms.uReflectOn.value; // (the water's picture is the eye's: a hall's mirror, which sees from another place, does without it)
      worldUniforms.uReflectOn.value = 0;
      mirror.render(renderer, scene, camera);
      worldUniforms.uReflectOn.value = watered;
      near?.aside(false);
      const pu = post.uniforms;
      camera.updateMatrixWorld();
      // Capture the final camera after shake, breathing and projection skew.
      pu.uCamPos.value.setFromMatrixPosition(camera.matrixWorld);
      pu.uCamWorld.value.copy(camera.matrixWorld);
      pu.uProjInv.value.copy(camera.projectionMatrixInverse);
      pu.uProj.value.copy(camera.projectionMatrix);
      pu.uView.value.copy(camera.matrixWorldInverse);
      near?.draw(renderer, camera, target.width, target.height);
      step?.draw(renderer, camera, target.width, target.height);
      const eyes = eyeLightsIn(scene); // (2027-01-01: laid over the mist with the rain, not under it with the world)
      sizeEyeLights(camera, target.height);
      for (const m of eyes) m.visible = false;
      renderer.setRenderTarget(target);
      drawSoft(renderer, target, softDepth, [...halosIn(scene), ...softenedIn(scene), ...(soft ? [soft] : [])], camera, () => {
        renderer.render(scene, camera);
        grounding.render(renderer, target, camera, !!shadowAt); // (before the halos and the particles, which float before what it darkens; the shadows at things' feet go with the shadows)
      });
      for (const m of eyes) m.visible = true;
      rain.draw(renderer, camera as THREE.PerspectiveCamera, eyes.length ? () => drawEyeLights(renderer, eyes, camera) : null);
    } finally {
      scene.matrixWorldAutoUpdate = auto;
    }
    moments.take(renderer, target.texture);
    bloom.render(renderer, target.texture, { depth: target.depthTexture, projInv: camera.projectionMatrixInverse }); // (2026-12-15: with the depth, so the mist scatters a far light's glow alone)
    renderer.setRenderTarget(picture);
    renderer.render(post.scene, post.camera);
    show();
  };
  const show = (): void => {
    if (other) present.set(otherSize.set(other.width, other.height), canvasSize, true);
    present.shows(other ? other.texture : passage.render(renderer));
    renderer.setRenderTarget(null);
    renderer.render(present.scene, present.camera);
  };
  /** Every program is also taken into use (its uniforms read) once compiled: that waits on the GPU, and would stall the first frame that draws it. */
  const use = (root: THREE.Object3D): void =>
    root.traverse((o) => {
      for (const m of [(o as Partial<THREE.Mesh>).material ?? []].flat()) (renderer.properties.get(m) as { currentProgram?: THREE.WebGLProgram }).currentProgram?.getUniforms();
    });
  const passes = [lamps.scene, ...skyMap.scenes, ...grounding.scenes, ...rain.scenes, post.scene, ...passage.scenes, present.scene];
  const compile = async (scene: THREE.Scene, camera: THREE.Camera): Promise<void> => {
    const roots = [scene, castSilhouettes.scene, solidAhead(), ...passes]; // (round 94: the foes' shapes in the shadow maps too)
    await Promise.all(roots.map((root) => renderer.compileAsync(root, camera)));
    for (const root of roots) use(root);
  };

  const self: Pipeline = {
    renderer,
    post,
    shadow,
    lantern,
    lamps,
    grounding,
    reflection,
    mirror,
    rain,
    passage,
    passes,
    size,
    get dpr() {
      return dpr;
    },
    render,
    soften: present.soften,
    again: show,
    instead(picture) {
      other = picture;
      self.resize(...asked);
    },
    canvas: canvasSize,
    get scale() {
      const [lowRes, scale = SETTINGS.resolution[3]] = asked;
      return lowRes ? scale : 0;
    },
    compile,
    prepare: (o, camera) => renderer.compileAsync(o, camera).then(() => use(o)),
    softParticles(mesh) {
      soft = mesh ?? null;
    },
    nearField(field) {
      near = field;
    },
    stepThrough(who) {
      step = who;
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
      const from = other ?? picture;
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
      const w = lowRes ? Math.round(RENDER.width * scale) : screenW;
      const h = lowRes ? Math.round(RENDER.height * scale) : screenH;
      const spread = (lowRes && even) || !!other;
      canvasSize.set(spread ? screenW : w, spread ? screenH : h);
      renderer.setSize(canvasSize.x, canvasSize.y, false);
      renderer.domElement.style.width = `${spread ? screenW / dpr : cssW}px`; // spread: one canvas pixel to each of the screen's
      renderer.domElement.style.height = `${spread ? screenH / dpr : cssH}px`;
      target.setSize(w, h);
      softDepth.setSize(w, h);
      picture.setSize(w, h);
      bloom.setSize(w, h);
      grounding.setSize(w, h);
      rain.setSize(w, h);
      reflection.setSize(w, h); // the sea's mirror and a hall's are sized from the picture, as the picture is
      mirror.setSize(w, h);
      passage.setSize(w, h);
      size.set(w, h);
      present.set(size, canvasSize, spread);
    },
  };
  return self;
}

/**
 * WebGL fixture for groundedWebGL.test.ts: a pillar on a flat floor, through the game's own pipeline (the shadow maps, the world shader, the grounding laid over it), in
 * each light there is by itself. A point of the floor is measured against the same point with the pillar gone, so neither the floor's own grain nor the light's falling off counts.
 * And five more: a dais far off, its steps a few pixels high; a slab that turns of itself (render/motion.ts), half a turn on; a still post, after a lamp has met it; a stand of grass; and what shines of
 * itself, standing against the pillar as in a doorway.
 */
import * as THREE from 'three';
import { createRng } from '../src/core/rng';
import { FOG_THEMES } from '../src/data/fogThemes';
import { LAMP_SHADOWS } from '../src/data/fxTuning';
import { LIGHTING } from '../src/data/tuning';
import { fogCurtain } from '../src/render/bossFog';
import { createDecals } from '../src/render/decals';
import { Builder } from '../src/render/groundCover';
import { casting } from '../src/render/moonShadow';
import { moving } from '../src/render/motion';
import { MOON_OUT } from '../src/render/moonOut';
import { createPipeline, type Pipeline } from '../src/render/pipeline';
import { clump } from '../src/render/plantForms';
import { createWorldMaterial, worldUniforms as w } from '../src/render/worldMaterial';

const HALF = 0.3; // the pillar's half width
const FROM = { x: -2.2, z: 1.2 }; // where the light comes from: the shadow falls to the right and away from the eye
/** Metres out from the pillar's foot, down the middle of its shadow, the first of them a finger's breadth from the stone. */
export const OUT = [0.025, 0.05, 0.1, 0.2, 0.4, 0.8] as const;
/** The same in the light that comes from all round. */
export const ABOUT = [0.04, 0.12, 0.3, 0.7, 2.6] as const;

export interface Grounded {
  /** The share of its light that a point of the floor keeps with the pillar there, `OUT` from its foot in its shadow... */
  shadow: Record<'moon' | 'lantern' | 'lamp', number[]>;
  /** ...and beside it, in the light. */
  beside: Record<'moon' | 'lantern' | 'lamp', number>;
  /** The same in the light from all round, `ABOUT` from its foot. */
  hollow: number[];
  /** The most that a pixel of the bare floor is changed by what seats things on it: nothing stands there. */
  bare: number;
  /** How many pixels of a dais far off, its steps two or three pixels high, are far darker than those two rows or columns either side of them. */
  lone: number;
  /** The share of its light the floor keeps under a slab that has turned half about its post since it was built: where it is now, and where it was made. */
  turned: Record<'moon' | 'lamp', { now: number; before: number }>;
  /** The same in the moon's shadow of a still post that stands well away from the middle of its own mesh, once a lamp's map has drawn that mesh for the first time. */
  still: number;
  /**
   * A stand of grass with the dark where things meet laid on it, against the same without: the light its leaves keep, how far they still stand out from one another, and the light the ground among them keeps.
   * `lit`: the light they keep where the way to the lantern alone is followed; `under`: what the ground among them does.
   */
  grass: { leaves: number; relief: number; ground: number; lit: number; under: number; seen: number };
  /** The share of its light that a thing in a doorway keeps a hand's breadth from the jamb, once the dark where things meet is laid on it: a horror's wall of mist, a pane lit from behind, and a slab of stone. */
  door: Record<'mist' | 'pane' | 'stone', number>;
  disc: number[];
  /** The same of the brightest there is on the floor within a hand's breadth of the pillar's foot: with the mark of a coming blow drawn there, and with none. */
  warned: Record<'mark' | 'floor', number>;
}

export function renderGrounded(): Grounded {
  const pipe = createPipeline(document.body);
  const { width, height } = pipe.grab();
  const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 200);
  camera.position.set(0.8, 2.6, 5);
  camera.lookAt(0.5, 0.2, 0);
  camera.updateMatrixWorld();
  const stone = createWorldMaterial({ texture: 'cloth', neutralCloth: true });
  const floor = casting(new THREE.Mesh(new THREE.BoxGeometry(40, 0.5, 40).translate(0, -0.25, 0), stone));
  const pillar = casting(new THREE.Mesh(new THREE.BoxGeometry(HALF * 2, 3, HALF * 2).translate(0, 1.5, 0), stone));
  const dais = new THREE.Group().add(...[0, 1, 2].map((i) => casting(new THREE.Mesh(new THREE.BoxGeometry(16 - 1.2 * i, 0.18, 12 - 1.2 * i).rotateY(0.1).translate(0, 0.09 + 0.18 * i, -13), stone))));
  const SLAB = { out: 1.2, up: 1.2 };
  const slab = casting(new THREE.Mesh(moving(new THREE.BoxGeometry(0.8, 0.1, 0.8).translate(SLAB.out, SLAB.up, 0), { pivot: [0, SLAB.up, 0], spin: 1 }), createWorldMaterial({ texture: 'cloth', neutralCloth: true, move: true })));
  slab.frustumCulled = false;
  const POST = { x: 1.6, high: 2, half: 0.25 };
  const post = casting(new THREE.Mesh(new THREE.BoxGeometry(POST.half * 2, POST.high, POST.half * 2).translate(POST.x, POST.high / 2, 0), stone));
  const [stand, rng] = [new Builder(true), createRng(11)];
  for (let i = 0; i < 48; i++) clump(stand, rng, (i % 8) * 0.34 - 0.6, 0, Math.floor(i / 8) * 0.34 - 0.6, 0.55, 0.6, [1, 1, 1], ['grass', 'grass3'], 3, 0.5);
  const grass = new THREE.Mesh(stand.geometry()!, createWorldMaterial({ texture: 'grass', foliage: true, vertexColors: true, sway: true }));
  dais.visible = slab.visible = post.visible = grass.visible = false;
  const scene = new THREE.Scene().add(floor, pillar, dais, slab, post, grass);

  const draw = (stands: boolean): ((x: number, z: number, y?: number) => number) => {
    pillar.visible = stands;
    const frames = w.uLamps.value[0]!.w > 0 ? LAMP_SHADOWS.every[0]! + 1 : 1; // (the moon's near map and the lantern's are drawn at every frame, the nearest lamp's every few)
    for (let frame = 0; frame < frames; frame++) pipe.render(scene, camera, { x: FROM.x, y: 0, z: FROM.z }, 1);
    const { data } = pipe.grab(); // (its rows from the bottom)
    return (x, z, y = 0) => {
      const p = new THREE.Vector3(x, y, z).project(camera);
      const i = (Math.floor((p.y * 0.5 + 0.5) * height) * width + Math.floor((p.x * 0.5 + 0.5) * width)) * 4;
      return data[i + 1]! / 255;
    };
  };
  const dark = (): void => {
    w.uAmbient.value.set(0, 0, 0);
    w.uLightColor.value.set(0, 0, 0);
    w.uLanternColor.value.set(0, 0, 0);
    for (const l of w.uLamps.value) l.set(0, 0, 0, 0);
  };
  const lights = {
    moon: () => { w.uLightDir.value.set(FROM.x, 2.6, FROM.z).normalize(); w.uLightColor.value.setScalar(0.9); },
    lantern: () => { w.uLanternPos.value.set(FROM.x, 1.25, FROM.z); w.uLanternColor.value.setScalar(1.6); },
    lamp: () => { w.uLamps.value[0]!.set(FROM.x, 1.6, FROM.z, 12); w.uLampColors.value[0]!.setScalar(1.6); },
  };
  const run = Math.hypot(FROM.x, FROM.z);
  const way = { x: -FROM.x / run, z: -FROM.z / run };
  const foot = HALF / Math.max(Math.abs(way.x), Math.abs(way.z)); // where a line from the pillar's middle down its shadow leaves the stone
  const shadow = {} as Grounded['shadow'];
  const beside = {} as Grounded['beside'];
  for (const name of ['moon', 'lantern', 'lamp'] as const) {
    dark();
    lights[name]();
    draw(true); // (a first frame: the shadows are on, and a lamp may be given its place among them)
    pipe.lamps.update(name === 'lamp' ? [{ slot: 0, x: FROM.x, y: 1.6, z: FROM.z, key: 'lamp' }] : [], 1);
    const [with_, without] = [draw(true), draw(false)];
    const share = (x: number, z: number): number => with_(x, z) / without(x, z);
    shadow[name] = OUT.map((d) => share(way.x * (foot + d), way.z * (foot + d)));
    beside[name] = share(way.x * 0.6 + way.z * -1.6, way.z * 0.6 + way.x * 1.6);
  }
  // The post: the moon and a lamp both draw it, then the moon again. (Farther out than the contact shadow looks, so it is the moon's map that is judged.)
  dark();
  lights.moon();
  lights.lamp();
  pipe.lamps.update([{ slot: 0, x: FROM.x, y: 1.6, z: FROM.z, key: 'met' }], 1);
  post.visible = true;
  draw(false);
  dark();
  lights.moon();
  pipe.lamps.update([], 1);
  const stood = draw(false);
  post.visible = false;
  const off = draw(false);
  const out = POST.half / Math.max(Math.abs(way.x), Math.abs(way.z)) + 1.2;
  const still = stood(POST.x + way.x * out, way.z * out) / off(POST.x + way.x * out, way.z * out);

  dark();
  pipe.lamps.update([], 1);
  w.uAmbient.value.setScalar(0.7);
  const [with_, without] = [draw(true), draw(false)];
  const hollow = ABOUT.map((d) => with_(HALF + d, 0) / without(HALF + d, 0));

  lights.lantern();
  const seated = draw(false);
  const [contact, seat, given] = [LIGHTING.contact.strength, pipe.grounding.uniforms.uSeat.value.clone(), pipe.grounding.uniforms.uHollow.value.w];
  LIGHTING.contact.strength = 0;
  pipe.grounding.uniforms.uSeat.value.set(0, 0, 1);
  pipe.grounding.uniforms.uHollow.value.w = 0;
  const plain = draw(false);
  let bare = 0;
  for (let x = -2; x <= 3; x += 0.05) for (let z = -4; z <= 2; z += 0.05) bare = Math.max(bare, Math.abs(seated(x, z) / plain(x, z) - 1));

  // The dais, with nothing seated yet, then as it is in the game.
  dais.visible = true;
  camera.position.set(0, 1.9, 5);
  camera.lookAt(0, 0.5, -15);
  camera.updateMatrixWorld();
  draw(false);
  const unseated = new Uint8ClampedArray(pipe.grab().data);
  LIGHTING.contact.strength = contact;
  pipe.grounding.uniforms.uSeat.value.copy(seat);
  pipe.grounding.uniforms.uHollow.value.w = given;
  draw(false);
  const { data: stepped } = pipe.grab();
  const kept = (x: number, y: number): number => (stepped[(y * width + x) * 4 + 1]! + 1) / (unseated[(y * width + x) * 4 + 1]! + 1);
  let lone = 0;
  for (let y = 2; y < height - 2; y++) for (let x = 2; x < width - 2; x++) {
    const about = Math.max(Math.min(kept(x, y - 2), kept(x, y + 2)), Math.min(kept(x - 2, y), kept(x + 2, y)));
    if (kept(x, y) < about - 0.25) lone++;
  }
  dais.visible = false;
  camera.position.set(0.8, 2.6, 5);
  camera.lookAt(0.5, 0.2, 0);
  camera.updateMatrixWorld();

  w.uTime.value = Math.PI; // (half a turn)
  const turned = {} as Grounded['turned'];
  const over = { moon: 1, lamp: 4 / (4 - SLAB.up) }; // (how much farther out than itself its shadow falls)
  for (const name of ['moon', 'lamp'] as const) {
    dark();
    if (name === 'moon') { w.uLightDir.value.set(0.001, 1, 0).normalize(); w.uLightColor.value.setScalar(0.9); }
    else { w.uLamps.value[0]!.set(0, 4, 0, 12); w.uLampColors.value[0]!.setScalar(1.6); }
    draw(false);
    pipe.lamps.update(name === 'lamp' ? [{ slot: 0, x: 0, y: 4, z: 0, key: 'over' }] : [], 1);
    slab.visible = true;
    const hung = draw(false);
    slab.visible = false;
    const gone = draw(false);
    const at = (x: number): number => hung(x, -0.3 * over[name]) / gone(x, -0.3 * over[name]); // (a little back from the middle, where the slab itself does not stand before it)
    turned[name] = { now: at(-SLAB.out * over[name]), before: at(SLAB.out * over[name]) };
  }

  // What stands in a doorway, the pillar its jamb, in the light from all round.
  dark();
  pipe.lamps.update([], 1);
  w.uAmbient.value.setScalar(0.5);
  const DOOR = { wide: 1.2, high: 2.2 };
  const middle = HALF + DOOR.wide / 2;
  const mist = fogCurtain({ x: middle, y: 0, z: 0, yaw: 0, width: DOOR.wide, height: DOOR.high }, FOG_THEMES.grey);
  mist.material.uniforms.uVis!.value = 1;
  const sheet = (material: THREE.Material): THREE.Mesh => new THREE.Mesh(new THREE.BoxGeometry(DOOR.wide, DOOR.high, 0.02).translate(middle, DOOR.high / 2, 0), material);
  const door = {} as Grounded['door'];
  for (const [name, mesh] of Object.entries({ mist, pane: sheet(createWorldMaterial({ texture: 'cloth', neutralCloth: true, emissive: 0.9 })), stone: sheet(stone) })) {
    scene.add(mesh);
    draw(true);
    const shaded = draw(true)(HALF + 0.12, 0, 0.9);
    LIGHTING.contact.strength = 0;
    pipe.grounding.uniforms.uSeat.value.set(0, 0, 1);
    pipe.grounding.uniforms.uHollow.value.w = 0;
    door[name as keyof typeof door] = shaded / draw(true)(HALF + 0.12, 0, 0.9);
    LIGHTING.contact.strength = contact;
    pipe.grounding.uniforms.uSeat.value.copy(seat);
    pipe.grounding.uniforms.uHollow.value.w = given;
    scene.remove(mesh);
  }

  // The mark of a coming blow at the pillar's foot, as a horror stands on its own.
  const blows = createDecals(scene);
  const brightest = (at: (x: number, z: number, y?: number) => number): number => {
    let most = 0;
    for (let x = HALF + 0.03; x < HALF + 0.12; x += 0.01) for (let z = -HALF; z <= HALF; z += 0.01) most = Math.max(most, at(x, z));
    return most;
  };
  const warned = {} as Grounded['warned'];
  for (const name of ['mark', 'floor'] as const) {
    blows.begin();
    if (name === 'mark') blows.disc(HALF, 0, 0, 1, 1, [0.2, 0.9, 0.2]);
    blows.end(0);
    const shaded = brightest(draw(true));
    LIGHTING.contact.strength = 0;
    pipe.grounding.uniforms.uSeat.value.set(0, 0, 1);
    pipe.grounding.uniforms.uHollow.value.w = 0;
    warned[name] = shaded / brightest(draw(true));
    LIGHTING.contact.strength = contact;
    pipe.grounding.uniforms.uSeat.value.copy(seat);
    pipe.grounding.uniforms.uHollow.value.w = given;
  }
  blows.begin();
  blows.end(0);

  // The grass, in the light from all round and the lantern's: the dark where things meet alone, then neither, then the way to the lantern alone.
  dark();
  w.uTime.value = 0;
  w.uAmbient.value.setScalar(0.5);
  lights.lantern();
  grass.visible = true;
  LIGHTING.contact.strength = 0;
  draw(false);
  const shaded = new Uint8ClampedArray(pipe.grab().data);
  const marks = markedLeaves(pipe, width, height);
  pipe.grounding.uniforms.uSeat.value.set(0, 0, 1);
  pipe.grounding.uniforms.uHollow.value.w = 0;
  draw(false);
  const unshaded = new Uint8ClampedArray(pipe.grab().data);
  LIGHTING.contact.strength = contact;
  draw(false);
  const { data: cut } = pipe.grab();
  const sums = { leaf: [0, 0, 0, 0], ground: [0, 0], cut: [0, 0], n: 0 };
  const [low, high] = [new THREE.Vector3(-0.6, 0, 1.1).project(camera), new THREE.Vector3(1.8, 0, -0.6).project(camera)]; // (the ground the stand is on, as it is seen)
  for (let y = Math.floor((low.y * 0.5 + 0.5) * height); y < (high.y * 0.5 + 0.5) * height; y++) for (let x = Math.floor((low.x * 0.5 + 0.5) * width); x < (high.x * 0.5 + 0.5) * width; x++) {
    const i = (y * width + x) * 4;
    const [a, b] = [shaded[i + 1]!, unshaded[i + 1]!];
    sums.cut[marks[i]! > 127 ? 0 : 1]! += cut[i + 1]!;
    if (marks[i]! > 127) {
      sums.n++;
      for (const [k, v] of [a, a * a, b, b * b].entries()) sums.leaf[k]! += v;
    } else {
      sums.ground[0]! += a;
      sums.ground[1]! += b;
    }
  }
  const spread = (one: number, two: number): number => Math.sqrt(Math.max(0, two / sums.n - (one / sums.n) ** 2)) / (one / sums.n);
  const [a, aa, b, bb] = sums.leaf as [number, number, number, number];
  // With the outdoor map already warm, cross a sill into a sealed room and back under a hidden moon.
  const casts = MOON_OUT.casts;
  MOON_OUT.casts = 0;
  const disc = [1, 0.5, null, 1].map((moon) => {
    pipe.render(scene, camera, { x: FROM.x, y: 0, z: FROM.z }, moon);
    return w.uShadowFar.value.x - 1; // moonDisc() with the far map initialized
  });
  MOON_OUT.casts = casts;
  return { disc, shadow, beside, hollow, bare, lone, turned, still, door, warned, grass: { leaves: a / b, relief: spread(a, aa) / spread(b, bb), ground: sums.ground[0]! / sums.ground[1]!, lit: sums.cut[0]! / b, under: sums.cut[1]! / sums.ground[1]!, seen: sums.n } };
}

/** Which pixels of the last picture are marked a leaf's (red: 255), rows from the bottom. */
function markedLeaves(pipe: Pipeline, width: number, height: number): Uint8Array {
  const to = new THREE.WebGLRenderTarget(width, height, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const all = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { t: pipe.grounding.uniforms.tScene }, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D t; void main() { gl_FragColor = vec4(vec3(abs(texelFetch(t, ivec2(gl_FragCoord.xy), 0).a - 1.25) < 0.1 ? 1.0 : 0.0), 1.0); }',
  }));
  all.frustumCulled = false;
  pipe.renderer.setRenderTarget(to);
  pipe.renderer.render(new THREE.Scene().add(all), new THREE.Camera());
  const out = new Uint8Array(width * height * 4);
  pipe.renderer.readRenderTargetPixels(to, 0, 0, width, height, out);
  pipe.renderer.setRenderTarget(null);
  return out;
}

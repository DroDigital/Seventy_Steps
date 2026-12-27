/**
 * WebGL fixture for groundedWebGL.test.ts: a pillar on a flat floor, through the game's own pipeline (the shadow maps, the world shader, the grounding laid over it), in
 * each light there is by itself. A point of the floor is measured against the same point with the pillar gone, so neither the floor's own grain nor the light's falling off counts.
 * And two more: a dais far off, its steps a few pixels high; and a slab that turns of itself (render/motion.ts), half a turn on.
 */
import * as THREE from 'three';
import { LAMP_SHADOWS } from '../src/data/fxTuning';
import { LIGHTING } from '../src/data/tuning';
import { casting } from '../src/render/moonShadow';
import { moving } from '../src/render/motion';
import { createPipeline } from '../src/render/pipeline';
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
  dais.visible = slab.visible = false;
  const scene = new THREE.Scene().add(floor, pillar, dais, slab);

  const draw = (stands: boolean): ((x: number, z: number) => number) => {
    pillar.visible = stands;
    for (let frame = 0; frame <= Math.max(...LAMP_SHADOWS.every); frame++) pipe.render(scene, camera, { x: FROM.x, y: 0, z: FROM.z }, true); // (a lamp's shadows are drawn every few frames)
    const { data } = pipe.grab(); // (its rows from the bottom)
    return (x, z) => {
      const p = new THREE.Vector3(x, 0, z).project(camera);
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
  return { shadow, beside, hollow, bare, lone, turned };
}

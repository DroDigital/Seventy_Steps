/**
 * The gulf of sleep about the Stairs of Slumber (2027-01-02, asked: "include the seventy steps of light and deeper slumber, and cavern of flames area into the whole plan"; docs/SLUMBER.md): what is seen where the
 * stair's own walls and roof were. It is there only for one who stands on the stairs, and is made when they first come there. Render only.
 */

import * as THREE from 'three';
import { GULF, shedAt, shownAt } from '../../data/gulf';
import type { Game } from '../../systems/components';
import { descentAt, SLUMBER_ID } from '../../world/descent';
import { worldLayout } from '../../world/placements';
import { worldUniforms } from '../worldMaterial';
import { GULF_SCULPTS, loadSculpts } from '../wonders/sculpts';
import { createDreams } from './dreams';
import { createGulfLight } from './light';
import { createGallery } from './gallery';
import { createPillar } from './pillar';
import { gulfPlan } from './places';
import { createRoots } from './roots';
import { createSpheres } from './spheres';
import { createStatues } from './statues';
import { createStoneView } from './stoneView';
import { createVoid } from './void';
import { createWings, type Laugh } from './wings';

export interface GulfFrame {
  time: number;
  dt: number;
  eye: THREE.Vector3;
  lens: THREE.Camera;
  /** Where the investigator is, and how far down. */
  me: { x: number; y: number; z: number };
  share: number;
  /** They stand in the gulf, and not in the rock or behind a door. */
  out: boolean;
}

export interface GulfUniforms {
  uTime: THREE.IUniform<number>;
  uShare: THREE.IUniform<number>;
  uEye: THREE.IUniform<THREE.Vector3>;
  uOver: THREE.IUniform<THREE.Vector3>;
  uLevel: THREE.IUniform<THREE.Vector3>;
  uUnder: THREE.IUniform<THREE.Vector3>;
  uMoonAt: THREE.IUniform<THREE.Vector3>;
  uMoonlight: THREE.IUniform<number>;
  uMoonTone: THREE.IUniform<THREE.Vector3>;
  uWheelAt: THREE.IUniform<THREE.Vector3>;
  uWheelTone: THREE.IUniform<THREE.Vector3>;
  uLightDir: THREE.IUniform<THREE.Vector3>;
  uLightColor: THREE.IUniform<THREE.Vector3>;
}

export interface Gulf {
  update(camera: THREE.Camera, time: number): void;
  /** Has the winged ones come now (for the photographs). */
  call(): void;
  readonly group: THREE.Group;
}

const SHED = new THREE.Vector3();
const v3 = (c: readonly [number, number, number]): THREE.Vector3 => new THREE.Vector3(...c);

export function createGulf(scene: THREE.Object3D, g: Game, laugh: Laugh): Gulf {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const shared: GulfUniforms = {
    uTime: { value: 0 }, uShare: { value: 0 }, uEye: { value: new THREE.Vector3() },
    uOver: { value: v3(GULF.dark.over) }, uLevel: { value: v3(GULF.dark.level) }, uUnder: { value: v3(GULF.dark.under) },
    uMoonAt: { value: new THREE.Vector3(0, 1, 0) }, uMoonlight: { value: 0 }, uMoonTone: { value: v3(GULF.moon.colour) },
    uWheelAt: { value: new THREE.Vector3(0, 0, 1) }, uWheelTone: { value: new THREE.Vector3() },
    uLightDir: worldUniforms.uLightDir, uLightColor: worldUniforms.uLightColor,
  };
  let parts: { update(f: GulfFrame): void; call?(): void }[] | null = null;
  let moon = new THREE.Vector3(), hub = new THREE.Vector3(), rift = new THREE.Vector3();
  const oneLight = createGulfLight(), toRift = new THREE.Vector3();
  let last = -1;
  const lit = new THREE.Vector3(-1, 0, 0);
  let sea: THREE.Object3D | null | undefined; // (there is no land under the stairs, and the sea that lies where no land is had shown beneath them)

  function make(): NonNullable<typeof parts> {
    const layout = worldLayout().dungeons.find((d) => d.layout.def.id === SLUMBER_ID)!.layout;
    const plan = gulfPlan(layout);
    moon = new THREE.Vector3(plan.head.x + GULF.moon.at[0], plan.head.y + GULF.moon.at[1], plan.head.z + GULF.moon.at[2]);
    hub = new THREE.Vector3(plan.wheel.x, plan.wheel.y, plan.wheel.z);
    rift = new THREE.Vector3(plan.gate.x, plan.gate.level + 20, plan.gate.z - plan.gate.half - GULF.rift.beyond);
    void loadSculpts(GULF_SCULPTS);
    const gallery = createGallery(group, shared, layout, plan.cavern);
    return [createVoid(group, shared, plan), createStoneView(group, shared, plan), gallery, createStatues(group, shared, layout, plan, gallery), createRoots(group, shared, plan), createPillar(group, shared, plan), createDreams(group, shared, plan), createSpheres(group, shared, plan), createWings(group, shared, plan, laugh)];
  }

  const frame: GulfFrame = { time: 0, dt: 0, eye: shared.uEye.value, lens: new THREE.Camera(), me: { x: 0, y: 0, z: 0 }, share: 0, out: false };
  return {
    group,
    call: () => parts?.forEach((p) => p.call?.()),
    update(camera, time) {
      const me = g.ecs.c.transform.get(g.player.id)?.pos;
      const share = me ? descentAt(me.x, me.y, me.z) : null;
      group.visible = share !== null;
      if (sea === undefined || (share !== null && !sea)) sea = scene.getObjectByName('sea') ?? null;
      if (sea) sea.visible = share === null;
      if (share === null || !me) {
        last = -1;
        return oneLight.gone();
      }
      parts ??= make();
      frame.dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      [last, frame.time, frame.share] = [time, time, share];
      Object.assign(frame.me, { x: me.x, y: me.y, z: me.z });
      frame.lens = camera;
      frame.out = camera.position.y < 0 || share > 0;
      shared.uEye.value.copy(camera.position);
      [shared.uTime.value, shared.uShare.value] = [time, share];
      shared.uMoonAt.value.subVectors(moon, camera.position).normalize();
      const [first, last_] = GULF.moon.light;
      shared.uMoonlight.value = first + (last_ - first) * share;
      shared.uWheelAt.value.subVectors(hub, camera.position).normalize();
      shared.uWheelTone.value.set(...GULF.wheel.hub).multiplyScalar(shownAt(GULF.wheel.shown, share));
      oneLight.set(share, me, shared.uMoonAt.value, shared.uWheelAt.value, toRift.subVectors(rift, camera.position).normalize(), frame.dt);
      const shed = shedAt(share);
      const light = worldUniforms.uAmbient.value;
      if (frame.out && !light.equals(lit)) lit.copy(light.add(SHED.set(...shed))); // (it is set anew before each picture, render/realmLook.ts: where it was not, this lies on it already)
      for (const p of parts) p.update(frame);
    },
  };
}

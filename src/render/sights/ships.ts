/**
 * The ships (2026-12-31; docs/HORIZON.md): each a body of the far land (public/far) sailed along its course (courses.ts) out where the far sea is drawn, so it
 * stands in the water by its own depth, is mirrored in it, and goes behind what it goes behind. Its oars are its joints. Render only.
 */

import * as THREE from 'three';
import { FAR, farMistOf } from '../../data/farLooks';
import { FAR_MOTION } from '../../data/farMotion';
import { GLOWS, type FarBody } from '../../data/skylines';
import { FAR_ORDER } from '../far/curtain';
import { farBodyMesh, type FarBodyMesh } from '../far/farBodyMesh';
import { farShape, fetchFar } from '../far/farLibrary';
import { glowBehind } from '../far/farLights';
import { farPose } from '../far/farPose';
import { farEye, farSeen, type FarEye } from '../far/farSight';
import { createMoonBridge } from './bridge';
import { BLACK_GALLEY, blackGalley, bridgeLit, DERELICT, derelict, GALLEYS, galley, WHITE_SHIP, whiteShip, type Sailing } from './courses';
import { placed, SEA_LEVEL, turned, type Sight, type SightAir, type SightPlace } from './kit';
import { createFarSpray } from './spray';

const LOOK = { yaw: 0, nod: 0 };

export interface Vessel {
  readonly ready: boolean;
  readonly mesh: THREE.Mesh | null;
  readonly u: Record<string, THREE.IUniform> | null;
  begin(region: string): void;
  /** Sets it where a course has it, before this eye. */
  sail(p: SightPlace, s: Sailing, air: SightAir): void;
  hide(): void;
}

/** One hull, made when it is first wanted: `def.clear`: the share of the air it is seen through; `mist`: how thick and how high its own low mist lies. */
export function createVessel(scene: THREE.Scene, def: FarBody, mist: readonly [number, number] = [0.3, 5]): Vessel {
  let body: FarBodyMesh | null = null;
  let of = '';
  const alpha = { value: 0 };
  const eye: FarEye = { at: new THREE.Vector3(), ahead: new THREE.Vector3(), half: 1 };
  const own = { value: new THREE.Vector4(mist[0], mist[1], 0, 0) };
  return {
    get ready() {
      void fetchFar([def.id]);
      return !!farShape(def.id);
    },
    get mesh() {
      return body?.mesh ?? null;
    },
    get u() {
      return body?.u ?? null;
    },
    begin(region) {
      const shape = farShape(def.id);
      if (!shape || of === region) return;
      if (body) {
        scene.remove(body.mesh);
        (body.mesh.material as THREE.Material).dispose();
      }
      body = farBodyMesh(region, SEA_LEVEL, own, def, shape, alpha);
      own.value.x = mist[0] * farMistOf(region).thick;
      body.mesh.rotation.order = 'YXZ';
      body.mesh.scale.setScalar(def.size ?? 1);
      scene.add(body.mesh);
      of = region;
    },
    sail(p, s, { time, camera }) {
      if (!body) return;
      const [x, z] = placed(p, s.x, s.z);
      body.mesh.position.set(x, SEA_LEVEL + s.y, z);
      body.mesh.rotation.set(-s.pitch, turned(p, s.heading), s.roll);
      body.mesh.updateMatrixWorld(true);
      alpha.value = s.there;
      body.mesh.renderOrder = s.there < FAR.starCover ? FAR_ORDER.light - 2.5 : FAR_ORDER.body; // (while she is hardly there, what stands behind her shows through, and so is drawn before her)
      body.mesh.visible = s.there > 0.01 && farSeen(farEye(camera, eye), body.mesh.geometry.boundingSphere!, body.mesh.matrixWorld);
      const motion = FAR_MOTION[def.id];
      if (body.mesh.visible && body.pose && motion) farPose(farShape(def.id)!.model.bones, motion, time, LOOK, body.pose);
    },
    hide() {
      if (body) body.mesh.visible = false;
    },
  };
}

const course = (f: (age: number) => Sailing, whole: number) => (p: SightPlace): [number, number][] => Array.from({ length: 13 }, (_, k) => {
  const s = f((whole * k) / 12);
  return placed(p, s.x, s.z);
});

export function createWhiteShip(scene: THREE.Scene): Sight {
  const ship = createVessel(scene, { id: 'white_ship', at: [0, 0], clear: 0.42, glow: 'amber' }, [0.25, 4]);
  const bridge = createMoonBridge();
  scene.add(bridge.group);
  let at: SightPlace | null = null;
  const [from, to] = [new THREE.Vector3(), new THREE.Vector3()];
  return {
    get ready() {
      return ship.ready;
    },
    course: (p) => course((a) => whiteShip(a, p.side), WHITE_SHIP.whole)(p),
    begin(p) {
      at = p;
      ship.begin(p.region);
      if (ship.u) ship.u.uShine!.value = 3.2;
    },
    update(age, air: SightAir) {
      if (!at) return false;
      const s = whiteShip(age, at.side);
      ship.sail(at, s, air);
      const laid = bridgeLit(age);
      if (laid > 0) { // from the water before the shore to under her side
        const me = air.camera.position;
        const [sx, sz] = placed(at, s.x, s.z);
        const far = Math.hypot(sx - me.x, sz - me.z);
        let d = 7;
        while (d < far * 0.5 && !air.water(me.x + ((sx - me.x) / far) * d, me.z + ((sz - me.z) / far) * d)) d += 2;
        from.set(me.x + ((sx - me.x) / far) * d, SEA_LEVEL + 0.35, me.z + ((sz - me.z) / far) * d);
        to.set(sx - ((sx - me.x) / far) * 6, SEA_LEVEL + 3.2, sz - ((sz - me.z) / far) * 6);
      }
      bridge.set(from, to, laid, air.time);
      return age < WHITE_SHIP.whole;
    },
    end() {
      ship.hide();
      bridge.group.visible = false;
    },
  };
}

export function createGalleys(scene: THREE.Scene): Sight {
  const ships = Array.from({ length: GALLEYS.count }, (_, k) => createVessel(scene, { id: 'galley', at: [0, 0], clear: 0.42, glow: 'gold', size: 1.15 - 0.06 * k }));
  const spray = createFarSpray(60);
  scene.add(spray.mesh);
  let at: SightPlace | null = null;
  return {
    get ready() {
      return ships[0]!.ready;
    },
    course: (p) => ships.flatMap((_, k) => course((a) => galley(a, k, p.side), GALLEYS.whole)(p)),
    begin(p) {
      at = p;
      for (const s of ships) s.begin(p.region);
      for (const s of ships) if (s.u) s.u.uShine!.value = 2;
    },
    update(age, air) {
      const p = at;
      if (!p) return false;
      ships.forEach((ship, k) => {
        const s = galley(age, k, p.side);
        ship.sail(p, s, air);
        const t = age - k * GALLEYS.apart - GALLEYS.lift;
        if (t < 1 || t > 17 || s.there <= 0) return;
        for (let i = 0; i < 16; i++) { // the sea she takes up with her, falling off her keel
          const f = (((age * 0.55 + i / 16) % 1) + 1) % 1;
          const [x, z] = placed(p, s.x - Math.sin(s.heading) * ((i % 8) * 5.4 - 19), s.z - Math.cos(s.heading) * ((i % 8) * 5.4 - 19));
          const drop = Math.min(s.y, 16) * f * f;
          spray.lay(x, SEA_LEVEL + Math.max(0, s.y - 1.5 - drop - Math.min(s.y, 6) * 0.6), z, 2.6 + 3 * f, 3 + 5 * f, (1 - f) * (1 - t / 17) * 0.75 * Math.min(1, t / 3), i + k * 20);
        }
      });
      spray.show();
      return age < GALLEYS.whole;
    },
    end() {
      for (const s of ships) s.hide();
      spray.show();
    },
  };
}

export function createBlackGalley(scene: THREE.Scene): Sight {
  const ship = createVessel(scene, { id: 'black_galley', at: [0, 0], clear: 0.5, glow: 'ember' }, [0.9, 8]);
  let at: SightPlace | null = null;
  return {
    get ready() {
      return ship.ready;
    },
    course: (p) => course((a) => blackGalley(a, p.side), BLACK_GALLEY.whole)(p),
    begin(p) {
      at = p;
      ship.begin(p.region);
    },
    update(age, air) {
      if (!at) return false;
      ship.sail(at, blackGalley(age, at.side), air);
      if (ship.u) ship.u.uKindle!.value = 0.8 + 0.2 * Math.sin(air.time * 0.9);
      return age < BLACK_GALLEY.whole;
    },
    end: () => ship.hide(),
  };
}

export function createDerelict(scene: THREE.Scene): Sight {
  const ship = createVessel(scene, { id: 'derelict', at: [0, 0], size: DERELICT.size, clear: 0.4, glow: 'pale', light: 0.5 }, [0.5, 5]);
  const there = { value: 0 };
  const { glow } = DERELICT;
  const shining = glowBehind(GLOWS.pale, glow.across, glow.high, glow.behind, there); // the light of what rots: it lies on the mist about her
  shining.mesh.visible = false;
  scene.add(shining.mesh);
  const foot = new THREE.Vector3();
  let at: SightPlace | null = null;
  return {
    get ready() {
      return ship.ready;
    },
    course: (p) => course((a) => derelict(a, p.side), DERELICT.whole)(p),
    begin(p) {
      at = p;
      ship.begin(p.region);
      if (ship.u) ship.u.uShine!.value = 2;
    },
    update(age, air) {
      if (!at) return false;
      const s = derelict(age, at.side);
      ship.sail(at, s, air);
      const burns = 0.62 + 0.24 * Math.sin(air.time * 7.3) * Math.sin(air.time * 3.1 + 1) + 0.14 * Math.sin(air.time * 17); // the corpse-lights
      if (ship.u) ship.u.uKindle!.value = burns;
      const [x, z] = placed(at, s.x, s.z);
      there.value = s.there;
      shining.mesh.visible = !!ship.mesh?.visible;
      shining.set(foot.set(x, SEA_LEVEL - 2, z), s.z, glow.strength * (0.8 + 0.12 * Math.sin(air.time * 0.7) + 0.13 * burns)); // it breathes, and starts a little as they do
      return age < DERELICT.whole;
    },
    end() {
      ship.hide();
      shining.mesh.visible = false;
    },
  };
}

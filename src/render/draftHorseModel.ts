/**
 * The chariot's horse as it was modelled (docs/MOUNTS.md): a chestnut draft horse in working harness, one skin on forty-four bones
 * (mountModels.ts), moved by horsePose.ts. It draws the wagon by its traces and stands between the shafts, which lie in the tugs of its
 * saddle: the wagon asks where those are once the horse is posed (mountCarriageModel.ts). With no model read, draftHorse.ts builds the
 * horse in code.
 */
import * as THREE from 'three';
import { createDraftEyes } from './draftEyes';
import type { DraftHorse } from './draftHorse';
import { createHorsePose } from './horsePose';
import { swingAbout, type MountBuilder } from './mountKit';
import { mountSkin, type MountSkin } from './mountModels';
import type { CreatureModel } from './models/modelFormat';

export interface ModelledHorse extends DraftHorse {
  skin: MountSkin;
  /** The places a rein runs through on one side, from the bit back: the bit's ring, the hame's terret, the saddle's. */
  terrets: Readonly<Record<'L' | 'R', readonly THREE.Object3D[]>>;
  /** Hitches the traces' ends to `ends` (left, right), places in the mount's frame. After `update`. */
  hitch(ends: readonly [THREE.Vector3, THREE.Vector3]): void;
}

const HIDE_GLOSS = [0.5, 22, 0.7] as const; // of what the page says shines: brass, and less the leather and a brushed coat
const PACE = 1.1; // rad/s a whole `turn` is (mountViews.ts)

/** `place`: where it stands in the mount's frame; `pivot`: the upright its shafts come round about, there. */
export function modelledHorse(b: MountBuilder, parent: THREE.Object3D, model: CreatureModel, place: { x: number; z: number }, pivot: { x: number; z: number }): ModelledHorse {
  const root = new THREE.Group();
  root.name = 'draft-horse';
  root.position.set(place.x, 0, place.z);
  parent.add(root);
  const skin = mountSkin(b, root, model, HIDE_GLOSS);
  const { bones, anchors, at } = skin;
  const pose = createHorsePose(bones, at);
  const eyes = createDraftEyes();
  parent.add(eyes.mesh); // beside the horse, not in its bounds: a halo batch is a unit square at its origin
  const inverse = new THREE.Matrix4();
  const end = new THREE.Vector3();
  const upright = new THREE.Quaternion();
  let before = { time: Number.NaN, bend: 0 };

  return {
    root, skin, bit: anchors.bitL,
    terrets: { L: [anchors.bitL, anchors.hameL, anchors.saddleL], R: [anchors.bitR, anchors.hameR, anchors.saddleR] },
    update(time, cycle, speed, turn, ground, bend = 0, reins = { check: 0, urge: 0 }, idleToss) {
      swingAbout(root, place, pivot, bend); // the horse leads a turn with its shafts, about the king pin; the wagon follows
      const [s, c] = [Math.sin(bend), Math.cos(bend)];
      const [x, z] = [root.position.x, root.position.z];
      const floor = ground?.(x, z) ?? 0;
      root.position.y = floor;
      const dt = time - before.time;
      const yaw = turn * PACE + (dt > 1e-4 && dt < 0.2 ? Math.max(-1, Math.min(1, (bend - before.bend) / dt)) : 0);
      before = { time, bend };
      pose.update({
        time, cycle, speed, turn, reins, idleToss, pivot: yaw,
        // the land, turned into the horse's own frame
        ground: (hx, hz) => (ground?.(x + hx * c + hz * s, z - hx * s + hz * c) ?? 0) - floor,
        drift: speed * s - yaw * z * c, // the ground under it goes back with the ride and round with the turn
      });
      eyes.update([anchors.eyeL, anchors.eyeR], time, speed, 1 - (skin.material.uniforms.uGhost?.value ?? 0));
    },
    hitch(ends) {
      root.updateMatrixWorld(true);
      inverse.copy(bones.trunk.matrixWorld).invert();
      upright.setFromRotationMatrix(inverse).multiply(root.getWorldQuaternion(new THREE.Quaternion()));
      (['L', 'R'] as const).forEach((side, i) => {
        const bone = bones[`trace${side}`];
        parent.localToWorld(end.copy(ends[i])).applyMatrix4(inverse);
        bone.position.copy(end);
        bone.quaternion.copy(upright);
      });
    },
  };
}

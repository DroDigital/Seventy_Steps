/**
 * The collar of the investigator's coat, which gives to his neck (2027-01-02). It stands close about his nape and was carried by his ribs alone: as he ran, his trunk bent forward and his head up,
 * his hair and the back of his neck went out through it by five centimetres. Now the part of it that stands behind and beside him leans as his neck does, from its seam up. It leans only: turned to
 * look aside his head turns within it, and when he bows it the collar hardly follows, as wool that stands of itself would not. Its front edges and the scarf lie on his chest, and stay there.
 * One bone more, laid as he is drawn; which points go with it is found on the model as it is read, so a body built anew needs nothing done.
 */

import * as THREE from 'three';
import type { CreatureModel, ModelLod } from './models/modelFormat';

/** The file's part (tools/player/body/build.py `PIECES`): the coat above the belt. */
const COAT = 1;
export const COLLAR = {
  seam: [1.53, 1.625], // metres up him as he is bound: it gives nothing below the first of these, and goes with his neck from the second up
  front: [0.015, 0.075], // metres before his neck's middle: all of it gives behind the first, and nothing before the second
  bowed: 0.25, // the share it has of his neck's lean forward
} as const;
export const COLLAR_BONE = 'collar';

interface Carried { bones: Uint16Array; weights: Uint8Array; places: Float32Array }

/** How much of a point of the coat goes with the collar's bone, 0 to 1. */
function gives(level: ModelLod, v: number): number {
  if (level.part[v] !== COAT) return 0;
  const { smoothstep } = THREE.MathUtils;
  return smoothstep(level.pos[3 * v + 1], ...COLLAR.seam) * (1 - smoothstep(level.pos[3 * v + 2], ...COLLAR.front));
}

const kept = new WeakMap<CreatureModel, Carried[]>();
/** The points of each level as `carried` has them, the collar's given their share of the bone `index`. */
export function collared(model: CreatureModel, carried: readonly Carried[], index: number): Carried[] {
  const old = kept.get(model);
  if (old) return old;
  const made = carried.map((w, l) => {
    const level = model.lods[l], to: Carried = { places: w.places, bones: w.bones.slice(), weights: w.weights.slice() };
    for (let v = 0; v < level.verts; v++) {
      const share = Math.round(255 * gives(level, v));
      if (!share) continue;
      const at = 4 * v;
      let least = at; // (a point has four bones at most: the least of them makes room)
      for (let k = at + 1; k < at + 4; k++) if (to.weights[k] < to.weights[least]) least = k;
      to.weights[least] = 0;
      let whole = 0;
      for (let k = at; k < at + 4; k++) whole += to.weights[k];
      let left = 255 - share, most = least;
      for (let k = at; k < at + 4; k++) {
        if (k === least) continue;
        left -= to.weights[k] = Math.floor((to.weights[k] * (255 - share)) / whole);
        if (most === least || to.weights[k] > to.weights[most]) most = k;
      }
      to.bones[least] = index;
      to.weights[least] = share;
      to.weights[most] += left;
    }
    return to;
  });
  kept.set(model, made);
  return made;
}

const [chest, head, twist] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const [place, size] = [new THREE.Vector3(), new THREE.Vector3()];

export interface CollarRig {
  bone: THREE.Bone;
  inverseBind: THREE.Matrix4;
  /** Lays it by his ribs and his head as they are now in the world. */
  lay(): void;
}

/** `bone`, `bind`: his joints, and where each was as he was bound (both upright there). */
export function collarRig(bone: (name: string) => THREE.Object3D, bind: (name: string) => THREE.Matrix4): CollarRig {
  const collar = new THREE.Bone();
  collar.name = COLLAR_BONE;
  collar.matrixAutoUpdate = collar.matrixWorldAutoUpdate = false; // laid in the world
  const ribs = bone('chest'), neck = bone('head');
  return {
    bone: collar,
    inverseBind: bind('head').clone().invert(),
    lay() {
      ribs.matrixWorld.decompose(place, chest, size);
      neck.matrixWorld.decompose(place, head, size);
      head.premultiply(twist.copy(chest).invert()); // his head on his ribs: a turn about his neck's own line, and then a lean
      const turn = Math.hypot(head.y, head.w);
      if (turn > 1e-6) head.multiply(twist.set(0, -head.y / turn, 0, head.w / turn));
      if (head.w < 0) head.set(-head.x, -head.y, -head.z, -head.w);
      if (head.x > 0) head.x *= COLLAR.bowed;
      head.y = 0;
      head.w = Math.sqrt(Math.max(0, 1 - head.x * head.x - head.z * head.z));
      collar.matrixWorld.compose(place, chest.multiply(head), size);
    },
  };
}

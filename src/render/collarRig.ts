/**
 * The collar of the investigator's coat, which gives to his neck (2027-01-02). It stands close about his nape and was carried by his ribs alone: as he ran, his trunk bent forward and his head up,
 * his hair and the back of his neck went out through it by five centimetres. Now the part of it that stands behind and beside him leans as his neck does, from its seam up. Turned to look
 * aside, his head turns mostly within it, and when he bows it the collar hardly follows, as wool that stands of itself would not. Its front edges and the scarf lie on his chest, and stay there.
 * One bone more, laid as he is drawn; which points go with it is found on the model as it is read, so a body built anew needs nothing done.
 */

import * as THREE from 'three';
import type { CreatureModel, ModelLod } from './models/modelFormat';

/** The file's parts (tools/player/body/build.py `PIECES`): his head with his neck, and the coat above the belt. */
const HEAD = 0, COAT = 1;
export const COLLAR = {
  seam: [1.53, 1.625], // metres up him as he is bound: it gives nothing below the first of these, and goes with his neck from the second up
  front: [0.015, 0.075], // metres before his neck's middle: all of it gives behind the first, and nothing before the second
  round: [0.095, 0.12], // metres out from his neck's line: all of it gives within the first, and nothing beyond the second, where his shoulders rise as high and the strap lies on them
  bowed: 0.25, // the share it has of his neck's lean forward
  turned: 0.34, // and of its turn, as he looks aside: wool about a neck goes some of the way with it
} as const;
/** His neck within it: what stands there leans with the collar, and the turn of his head begins above, or the wide of his throat would come round through the cloth as he looks aside. */
export const NECK = {
  turns: [1.63, 1.69], // metres up him: below the first his neck does not turn with his head, from the second up all of it does
  round: [0.07, 0.09], // metres out from its line: his neck, and his jaw, which goes with his head
} as const;
export const COLLAR_BONE = 'collar';

interface Carried { bones: Uint16Array; weights: Uint8Array; places: Float32Array }

const { smoothstep } = THREE.MathUtils;
/** How much of a point goes with the collar's bone, 0 to 1: of the coat's points, of all they are; of his head's, of what goes with his head. */
function gives(level: ModelLod, v: number): number {
  const [x, y, z] = level.pos.subarray(3 * v, 3 * v + 3), out = Math.hypot(x, z);
  if (level.part[v] === HEAD) return (1 - smoothstep(y, ...NECK.turns)) * (1 - smoothstep(out, ...NECK.round));
  if (level.part[v] !== COAT) return 0;
  return smoothstep(y, ...COLLAR.seam) * (1 - smoothstep(z, ...COLLAR.front)) * (1 - smoothstep(out, ...COLLAR.round));
}

/** Hands `share` of what a point has of his head's bone to the bone `index`. */
function fromHead(to: Carried, at: number, share: number, index: number, head: number): void {
  let [own, free] = [-1, -1];
  for (let k = at; k < at + 4; k++) {
    if (to.bones[k] === head && to.weights[k]) own = k;
    else if (!to.weights[k]) free = k;
  }
  if (own < 0) return;
  const gone = Math.min(share, to.weights[own]);
  if (gone === to.weights[own]) to.bones[own] = index;
  else if (free >= 0) {
    to.weights[own] -= gone;
    to.bones[free] = index;
    to.weights[free] = gone;
  }
}

const kept = new WeakMap<CreatureModel, Carried[]>();
/** The points of each level as `carried` has them, the collar's and his neck's given their share of the bone `index`. `head`: his head's bone. */
export function collared(model: CreatureModel, carried: readonly Carried[], index: number, head: number): Carried[] {
  const old = kept.get(model);
  if (old) return old;
  const made = carried.map((w, l) => {
    const level = model.lods[l], to: Carried = { places: w.places, bones: w.bones.slice(), weights: w.weights.slice() };
    for (let v = 0; v < level.verts; v++) {
      const at = 4 * v;
      let of = 255;
      if (level.part[v] === HEAD) {
        of = 0;
        for (let k = at; k < at + 4; k++) if (to.bones[k] === head) of += to.weights[k];
      }
      const share = Math.round(of * gives(level, v));
      if (!share) continue;
      if (level.part[v] === HEAD) {
        fromHead(to, at, share, index, head);
        continue;
      }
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
      const turn = 2 * Math.atan2(head.y, head.w), aside = (turn > Math.PI ? turn - 2 * Math.PI : turn < -Math.PI ? turn + 2 * Math.PI : turn) / 2;
      head.multiply(twist.set(0, -Math.sin(aside), 0, Math.cos(aside)));
      if (head.w < 0) head.set(-head.x, -head.y, -head.z, -head.w);
      if (head.x > 0) head.x *= COLLAR.bowed;
      head.y = 0;
      head.w = Math.sqrt(Math.max(0, 1 - head.x * head.x - head.z * head.z));
      twist.set(0, Math.sin(aside * COLLAR.turned), 0, Math.cos(aside * COLLAR.turned));
      collar.matrixWorld.compose(place, chest.multiply(head).multiply(twist), size);
    },
  };
}

/**
 * Where a skinned figure's joints are, for its vertex stage (2026-12-06, Phase 6c, render/figureSkin.ts): a small float texture of the
 * figure's own, laid out as a creature's row is (shaders/skin.ts: SKIN_HEADER texels of state, unused here but for the investigator's lantern, then two texels a joint: its turn,
 * and where it carries the figure's origin), so the creatures' blend of dual quaternions reads it as it is. It is written as the mesh is
 * about to be drawn, which is after every poser of the frame (the pose, its easing, the gait, a blow's rock, a mount's seat, the life of a
 * person) and after the scene has placed every joint: each joint from the figure's root, times its rest pose inverted. The root's own place
 * and size (a person's build) stay in the mesh's model matrix. A figure's texture is its own, freed with its material: figures are built and
 * let go by the views, the galleries and the tools alike, and none has a row to give back.
 */

import * as THREE from 'three';
import { TOP_NODES } from './coatTop';
import { TOP_TEXELS } from './coatTopRig';
import type { PlacedBlend } from './figureJoints';
import { madeShares } from './figureSwing';
import type { FigureSkin } from './figureSkin';
import { HANGS } from './lanternBulk';
import { BONE_FLOATS, skinInto, writeBone } from './figureSkinMath';
import { SKIN_HEADER } from './shaders/skin';

const HEADER = SKIN_HEADER * 4; // floats before the first joint

const fromWorld = new THREE.Matrix4();
const m = new THREE.Matrix4();

/** The joints' places now into `out` (eight floats a joint, from the first: figureSkinMath.ts). The joints' world matrices must be current. Whether anything changed. */
export function writeBones(skin: FigureSkin, out: Float32Array): boolean {
  skin.grip?.();
  skin.sleeves?.lay(); // (after his hands are closed: the cuffs lie about them)
  fromWorld.copy(skin.root.matrixWorld).invert();
  let changed = false;
  for (let i = 0; i < skin.bones.length; i++) {
    m.multiplyMatrices(fromWorld, skin.bones[i].matrixWorld).multiply(skin.inverseBind[i]);
    if (writeBone(out, i, m.elements)) changed = true;
  }
  for (const j of skin.blends) if (j.made && writeMade(skin, j, out)) changed = true;
  return changed;
}

const [above, below] = [new THREE.Matrix4(), new THREE.Matrix4()];
const [turn, swing, part] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const [line, now, pivot, back] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const ONE = new THREE.Vector3(1, 1, 1);

/**
 * The joints made at a joint that swings (figureSwing.ts): the limb's turn from what it hangs on is its roll about its own length, then
 * the least swing that carries its length from rest to where it lies (one answer, and a smooth one, short of a swing right about: the tests
 * hold every pose under `MOST_TURN`). Each made joint is the parent's turned about the pivot by its share of the swing.
 */
function writeMade(skin: FigureSkin, j: PlacedBlend, out: Float32Array): boolean {
  above.multiplyMatrices(fromWorld, skin.bones[j.parentIndex].matrixWorld).multiply(skin.inverseBind[j.parentIndex]);
  below.multiplyMatrices(fromWorld, skin.bones[j.childIndex].matrixWorld).multiply(skin.inverseBind[j.childIndex]);
  turn.setFromRotationMatrix(m.copy(above).invert().multiply(below));
  line.fromArray(j.line);
  swing.setFromUnitVectors(line, now.copy(line).applyQuaternion(turn));
  const angle = 2 * Math.atan2(Math.hypot(swing.x, swing.y, swing.z), swing.w);
  line.set(swing.x, swing.y, swing.z).normalize(); // (the swing's axis: nothing, for no swing, and then no turn about it either)
  pivot.fromArray(j.pivot);
  let changed = false;
  madeShares().forEach((share, k) => {
    part.setFromAxisAngle(line, angle * share);
    m.compose(now.copy(pivot).sub(back.copy(pivot).applyQuaternion(part)), part, ONE).premultiply(above);
    if (writeBone(out, j.made![k], m.elements)) changed = true;
  });
  return changed;
}

/** The joints of a figure posed as it is, as the vertex stage would read them (for the tests, and for anything that asks where the skin is). */
export function bonesNow(skin: FigureSkin): Float32Array {
  skin.root.updateMatrixWorld(true);
  const out = new Float32Array(skin.names.length * BONE_FLOATS);
  writeBones(skin, out);
  return out;
}

/** Where every corner of a form of that skin is, posed as it is: three numbers a corner, in the figure's frame. */
export function placesNow(skin: FigureSkin, g: THREE.BufferGeometry): Float32Array {
  const bones = bonesNow(skin);
  const [at, joint, share] = ['position', 'aSkinIndex', 'aSkinWeight'].map((name) => g.getAttribute(name));
  const out = new Float32Array(at.count * 3);
  const [ids, weights] = [[0, 0, 0, 0], [0, 0, 0, 0]];
  for (let v = 0; v < at.count; v++) {
    for (let k = 0; k < 4; k++) {
      ids[k] = joint.getComponent(v, k);
      weights[k] = share.getComponent(v, k);
    }
    skinInto(bones, ids, weights, 0, at.getX(v), at.getY(v), at.getZ(v), out, v * 3);
  }
  return out;
}

/** Gives the skin's material its texture of joints and writes it whenever the mesh is drawn. */
export function attachBones(skin: FigureSkin): void {
  const joined = SKIN_HEADER + skin.names.length * 2, rows = skin.top ? 2 : 1; // (his joints; and the cloth of his coat above the belt: shaders/looseCoat.ts)
  const width = Math.max(joined, skin.top ? TOP_NODES * TOP_TEXELS : 0);
  const data = new Float32Array(width * rows * 4);
  const joints = data.subarray(HEADER, joined * 4);
  for (let i = 0; i < skin.names.length; i++) [joints[i * BONE_FLOATS + 3], joints[i * BONE_FLOATS + 7]] = [1, 1]; // at rest until first drawn
  const texture = new THREE.DataTexture(data, width, rows, THREE.RGBAFormat, THREE.FloatType);
  texture.magFilter = texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  const material = skin.mesh.material as THREE.ShaderMaterial;
  material.uniforms.uBones.value = texture;
  const hangs = new Float32Array(HANGS);
  skin.mesh.onBeforeRender = () => {
    if (writeBones(skin, joints)) texture.needsUpdate = true;
    if (skin.hangs) { // (in the texels of state, of which a figure has no other: the lantern that lies on his coat, shaders/looseCoat.ts)
      const on = Number(skin.hangs(hangs));
      let moved = data[3] !== on;
      data[3] = on;
      for (let i = 0; i < HANGS; i++) {
        const to = i + Math.floor(i / 3); // (three to a texel)
        moved ||= data[to] !== hangs[i];
        data[to] = hangs[i];
      }
      if (moved) texture.needsUpdate = true; // (it swings on while a blow holds every joint of him)
    }
    if (skin.top?.write(data, width * 4)) texture.needsUpdate = true;
  };
  material.addEventListener('dispose', () => texture.dispose());
}

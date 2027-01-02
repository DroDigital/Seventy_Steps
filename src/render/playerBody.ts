/**
 * The investigator's body (2026-12-22, docs/PLAYER.md "The body"; public/people/investigator.s7m, built by tools/player/body/): one skin on a hundred-odd bones. The first twenty-three
 * are his joints, and turn as the clips turn them; the rest hang from those and are set here as the skin is drawn: the gloves and the sleeves (playerHands.ts), the hat, the scarf, the
 * satchel, the holster and the oil flask's loop (playerCloth.ts turns them), and the coat below the belt, two cloths of seven columns that lap in front and part behind, whose nodes the cloth lays (coatCloth.ts), or, where none
 * has run (a preview, a test, the first frame), stand as the clip's own two coat joints have them. The file gives each bone's place and turn as he was bound, arms away from his
 * sides: what hangs keeps that place in its joint, whatever the joint does.
 */

import * as THREE from 'three';
import { attachBones } from './figureBones';
import { COLUMNS, layLaps, NODES } from './coatCloth'; // (a bone between each two nodes of a column)
import { coatTopRig, looseOf } from './coatTopRig';
import type { FigureSkin } from './figureSkin';
import { takesWounds } from './figureWounds';
import { partMaterial, type Figure } from './figures';
import { hangsNow } from './lanternSwing';
import type { CreatureModel, ModelBone, ModelLod } from './models/modelFormat';
import { MODEL_LOD } from './models/modelSwitch';
import { glovesOf } from './playerHands';
import { sleeveNames, sleeveRig, sleevesOf } from './sleeveRig';

type Side = 'R' | 'L';
type V3 = readonly [number, number, number];
interface BoundBone extends ModelBone {
  turn: readonly [number, number, number, number];
}

/** The coat below the belt: its two cloths' nodes where they are now, in the world, and where they hang at rest. */
export interface CoatRig {
  /** Rest places in the body's frame: [side R then L][column][node] flattened, xyz. */
  rest: Float32Array;
  /** Where they are, in the world; `live` once a cloth has laid them for the pose now standing. */
  now: Float32Array;
  live: boolean;
  bones: THREE.Bone[];
}

const ONE = new THREE.Vector3(1, 1, 1);
const [p, q, r, s] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const [x, y, z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const [m, n] = [new THREE.Matrix4(), new THREE.Matrix4()];

/** How far down a column follows the clip's coat joint: nothing at the belt, all of it from the hem of the pockets on. */
const FOLLOW = [0, 0.25, 0.75, 1, 1];

/** The coat as the clip's own two joints swing it: no cloth. In the world, from the body's place there. */
export function hangCoat(f: Figure, coat: CoatRig): void {
  for (let side = 0; side < 2; side++) {
    const skirt = f.skirt[side];
    for (let c = 0; c < COLUMNS; c++)
      for (let k = 0; k < NODES; k++) {
        const i = 3 * ((side * COLUMNS + c) * NODES + k);
        p.fromArray(coat.rest, i);
        q.copy(p).applyQuaternion(skirt.quaternion);
        p.lerp(q, FOLLOW[k]).applyMatrix4(f.body.matrixWorld).toArray(coat.now, i);
      }
  }
  for (let i = 0; i < 6; i++) layLaps(coat.now); // (each skirt is turned by its own joint: the two would go through one another in front)
}

/** The frame of a bone of the coat: along its length, and across the cloth to its neighbours. */
function clothFrame(places: Float32Array, side: number, c: number, k: number, out: THREE.Matrix4): void {
  const at = (column: number, node: number): number => 3 * ((side * COLUMNS + column) * NODES + node);
  const [before, after] = [Math.max(0, c - 1), Math.min(COLUMNS - 1, c + 1)];
  y.fromArray(places, at(c, k)).sub(r.fromArray(places, at(c, k + 1))).normalize(); // up the cloth
  x.fromArray(places, at(after, k + 1)).sub(r.fromArray(places, at(before, k + 1)));
  x.add(r.fromArray(places, at(after, k))).sub(r.fromArray(places, at(before, k)));
  x.addScaledVector(y, -x.dot(y)).normalize();
  z.crossVectors(x, y);
  out.makeBasis(x, y, z);
}

/** How much larger than his measure somebody is drawn. */
const tall = (root: THREE.Object3D): number => {
  const e = root.matrixWorld.elements;
  const size = Math.hypot(e[0], e[1], e[2]);
  return Math.abs(size - 1) < 1e-4 ? 1 : size;
};

/** The bones of the coat from its nodes: each at its upper node, turned as the cloth there is turned from rest. `restFrames`: the same frames at rest, inverted. */
function layCoat(coat: CoatRig, restFrames: readonly THREE.Matrix4[], size: number): void {
  for (let side = 0, i = 0; side < 2; side++)
    for (let c = 0; c < COLUMNS; c++)
      for (let k = 0; k < NODES - 1; k++, i++) {
        clothFrame(coat.now, side, c, k, m);
        m.multiply(restFrames[i]);
        if (size !== 1) m.scale(r.setScalar(size)); // (the tall man is drawn larger than he was cut)
        coat.bones[i].matrixWorld.copy(m).setPosition(s.fromArray(coat.now, 3 * ((side * COLUMNS + c) * NODES + k)));
      }
}

/** The file's parts the coat lies over (tools/player/body/build.py `PIECES`): his trousers' two legs, above the knee, and their seat; the skirts' linings; and the first of what lies over the coat. */
const UNDER = [2, 3, 4], LINING = [9, 10], OVER = 13;

/** `carried`: its points as his sleeves have them (sleeveRig.ts): where each is, and the bones it goes with; `loose`: how those of his coat above the belt go with its cloth (coatTopRig.ts). */
function geometry(level: ModelLod, hip: number, carried: { places: Float32Array; bones: Uint16Array; weights: Uint8Array }, loose: Uint16Array): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(carried.places, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(level.nrm, 4, true));
  geo.setAttribute('uv', new THREE.BufferAttribute(level.uv, 2, true));
  const shade = new Float32Array(level.verts * 3);
  for (let v = 0; v < level.verts; v++) shade.fill(level.ao[v] / 255, v * 3, v * 3 + 3);
  geo.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  const under = new Float32Array(level.verts);
  for (let v = 0; v < level.verts; v++) {
    if (UNDER.includes(level.part[v])) under[v] = THREE.MathUtils.smoothstep(level.pos[3 * v + 1], 0.47, 0.56);
    else if (LINING.includes(level.part[v])) under[v] = 0.4; // (24 mm: where the skirts are crushed, on a seat or under a knee, their lining does not come through them)
    else if (level.part[v] >= OVER) under[v] = -0.2; // (a strap a few millimetres thick: drawn as if 12 mm nearer, or the coat's coarser faces would show through it)
  }
  geo.setAttribute('aUnder', new THREE.BufferAttribute(under, 1));
  geo.setAttribute('aLoose', new THREE.BufferAttribute(loose, 4, true));
  geo.setAttribute('aSkinIndex', new THREE.BufferAttribute(carried.bones, 4));
  geo.setAttribute('aSkinWeight', new THREE.BufferAttribute(carried.weights, 4, true));
  geo.setIndex(new THREE.BufferAttribute(level.index, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, hip, 0), 3);
  return geo;
}

/**
 * The page of his forms (shaders/playerShade.ts): for each texel which way it looks in the bind (rgb), and how glossy it is (a), from the file's two pages: the ways as two bytes
 * folded on an octahedron, the gloss as one at half the size. Unfolded here, for neither a texel's neighbours nor its mips may be mixed across the fold.
 */
export function formPage(model: CreatureModel): { size: number; data: Uint8Array } {
  if (model.meta.forms) return model.meta.forms as { size: number; data: Uint8Array }; // (a body cut from another's: tallManBody.ts)
  const { form, sheen } = model.meta.maps as Record<'form' | 'sheen', { size: number; at: number }>;
  const size = form.size, half = sheen.size;
  const ways = new Uint8Array(model.slice(form.at, size * size * 2)), gloss = new Uint8Array(model.slice(sheen.at, half * half));
  const data = new Uint8Array(size * size * 4);
  for (let row = 0, from = 0; row < size; row++) {
    let to = (size - 1 - row) * size * 4; // (the file's rows run top first, a texture's from v = 0 up)
    const g = (row >> 1) * half;
    for (let c = 0; c < size; c++, from += 2, to += 4) {
      let a = ways[from] / 127.5 - 1, b = ways[from + 1] / 127.5 - 1;
      const up = 1 - Math.abs(a) - Math.abs(b);
      if (up < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)];
      const k = 127.5 / Math.sqrt(a * a + b * b + up * up);
      data[to] = Math.round(a * k + 127.5);
      data[to + 1] = Math.round(b * k + 127.5);
      data[to + 2] = Math.round(up * k + 127.5);
      data[to + 3] = gloss[g + (c >> 1)];
    }
  }
  return { size, data };
}

const forms = new WeakMap<CreatureModel, THREE.DataTexture>();
/** ...as a texture, the same for everyone who wears this body, smooth between its texels. */
export function formTexture(model: CreatureModel): THREE.DataTexture {
  let tex = forms.get(model);
  if (tex) return tex;
  const { size, data } = formPage(model);
  forms.set(model, (tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType)));
  tex.name = 'player:form';
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/** Why this file does not fit his joints, or nothing. */
export function misfit(model: CreatureModel, joints: ReadonlyMap<string, THREE.Object3D>): string | undefined {
  const bones = model.bones as readonly BoundBone[];
  for (const b of bones) {
    const joint = joints.get(b.name);
    if (!joint) continue;
    const above = bones[b.parent];
    const parent = above && joints.get(above.name);
    if (above ? joint.parent !== parent : joint.parent === null) return `${b.name} hangs elsewhere`;
    const length = above ? p.set(...b.at).distanceTo(q.set(...above.at)) : p.set(...b.at).length();
    if (Math.abs(length - joint.position.length()) > 0.0015) return `${b.name} is ${length.toFixed(4)} m from what it hangs on, not ${joint.position.length().toFixed(4)}`;
  }
  return undefined;
}

/** Puts his body on the figure's joints. Nothing where the file was made for another frame: he is drawn from his parts then (figureSkin.ts). */
export function playerSkin(f: Figure, model: CreatureModel, rig: Omit<FigureSkin, 'mesh' | 'own'>, page: THREE.DataTexture): FigureSkin | undefined {
  const joints = new Map<string, THREE.Object3D>(rig.names.map((name, i) => [name, rig.bones[i]]));
  const wrong = misfit(model, joints);
  if (wrong) {
    console.warn('Rebuild the investigator’s body for his skeleton:', wrong);
    return;
  }
  const file = model.bones as readonly BoundBone[];
  const bind = file.map((b) => new THREE.Matrix4().compose(new THREE.Vector3(...b.at), new THREE.Quaternion(...b.turn), ONE));
  const inverseBind = bind.map((b) => b.clone().invert());
  const bones: THREE.Object3D[] = [];
  const coatBones: THREE.Bone[] = [];
  file.forEach((b, i) => {
    const own = joints.get(b.name);
    if (own) return void bones.push(own);
    const bone = new THREE.Bone();
    bone.name = b.name;
    if (b.name.startsWith('coat')) {
      bone.matrixAutoUpdate = bone.matrixWorldAutoUpdate = false; // laid in the world (layCoat)
      coatBones.push(bone);
    } else {
      m.multiplyMatrices(inverseBind[b.parent], bind[i]).decompose(bone.position, bone.quaternion, s);
      bones[b.parent].add(bone);
    }
    bones.push(bone);
  });
  const named = new Map(file.map((b, i) => [b.name, bones[i]]));
  const bone = (name: string): THREE.Object3D => named.get(name)!;
  // what hangs at his belt and is a part of its own goes with the leather that holds it
  const place = (name: string): number => file.findIndex((b) => b.name === name);
  for (const [thing, on] of [[f.holstered, 'holster'], [f.beltOil, 'flask']] as const) {
    if (!thing || !named.has(on)) continue;
    thing.updateMatrix();
    m.multiplyMatrices(inverseBind[place(on)], bind[place('torso')]).multiply(thing.matrix).decompose(thing.position, thing.quaternion, s);
    bone(on).add(thing);
  }

  // the coat's nodes, right then left, in the body's own frame
  const nodes = model.meta.coat as Record<Side, V3[][]>;
  const flat = [nodes.R, nodes.L].flat(3);
  const rest = new Float32Array(flat);
  for (let i = 1; i < rest.length; i += 3) rest[i] -= f.body.position.y;
  const coat: CoatRig = { rest, now: rest.slice(), live: false, bones: coatBones };
  const restFrames: THREE.Matrix4[] = [];
  for (let side = 0; side < 2; side++)
    for (let c = 0; c < COLUMNS; c++) for (let k = 0; k < NODES - 1; k++) (clothFrame(rest, side, c, k, (restFrames[restFrames.length] = new THREE.Matrix4())), restFrames[restFrames.length - 1].invert());

  const material = partMaterial(f, 'cloth', 0, true);
  material.uniforms.uMap.value = page;
  material.uniforms.uUvScale.value.set(1, 1);
  material.defines.FITTED_FIGURE = material.defines.UNDER_COAT = material.defines.LOOSE_COAT = '';
  material.defines.FIGURE_BIND = material.defines.FIGURE_EYES = material.defines.PLAYER_EYES = ''; // (where a point is on him at rest: for his eyes, and for the stone that climbs him)
  material.defines.FIGURE_FORM = '';
  takesWounds(material); // what blows leave on his clothes (docs/IMPACT.md §4)
  material.uniforms.uMap2.value = formTexture(model); // (`uForm`: shaders/playerShade.ts)
  const gaze = new THREE.Vector2();
  material.uniforms.uEyes = { value: new THREE.Vector4().fromArray(model.meta.eyes as number[]).multiplyScalar(0.001) };
  material.uniforms.uBlink = { value: 0 };
  material.uniforms.uGaze = { value: gaze };
  material.addEventListener('dispose', () => page.dispose());

  const levels = new THREE.LOD();
  const meshes = model.lods.map((level, i) => {
    const mesh = new THREE.Mesh(geometry(level, f.hip, sleevesOf(model).lods[i], looseOf(model, level)), material);
    mesh.name = i ? 'skin' + i : 'skin';
    levels.addLevel(mesh, i ? MODEL_LOD[i - 1] : 0);
    mesh.visible = !i;
    return mesh;
  });
  const armBind = (side: Side): THREE.Quaternion => new THREE.Quaternion().setFromRotationMatrix(n.multiplyMatrices(inverseBind[place('clav' + side)], bind[place('arm' + side)]));
  const gloves = glovesOf(f, bone, { R: armBind('R'), L: armBind('L') });
  const top = coatTopRig(model, bone, (name) => bind[place(name)]);
  const sleeves = sleeveRig(model, bone, (name) => bind[place(name)], gloves, top);
  const skin: FigureSkin = {
    ...rig, names: [...file.map((b) => b.name), ...sleeveNames()], bones: [...bones, ...sleeves.bones], inverseBind: [...inverseBind, ...sleeves.inverseBind], blends: [], gaze, coat, sleeves, top, hangs: (into) => hangsNow(f, into, f.root.matrixWorld), mesh: meshes[0], own: model.lods[0].part, fitted: true,
    grip: () => {
      gloves();
      if (!coat.live) hangCoat(f, coat);
      layCoat(coat, restFrames, tall(f.root));
    },
  };
  skin.mesh.skin = skin;
  attachBones(skin);
  const update = skin.mesh.onBeforeRender;
  for (const mesh of meshes)
    mesh.onBeforeRender = function (...args) {
      material.uniforms.uBlink.value = skin.blink ?? 0;
      update.apply(this, args);
    };
  f.root.add(levels);
  f.skin = skin;
  return skin;
}

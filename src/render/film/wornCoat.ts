/**
 * A coat on somebody in a film, as one cloth from its collar to its hem (2026-12-27, asked for: "weird bulge and unnatural shoulder bending and texture stretching on his right arm", "everything should
 * have cloth sim"): its net (coatNets.ts) is laid each frame as a solver laid it ahead of time (clothTrack.ts), and whatever of the body's skin is of the coat, its outer side, its lining, its lapels and
 * pockets, goes with the net (clothFaces.ts; shaders/cloth.ts, CLOTH_FACES), in the picture and in every shadow. What is under it stays skin. Where nothing was laid for a moment, the net goes as the
 * skin under it would. Render only.
 */

import * as THREE from 'three';
import { writeBones } from '../figureBones';
import { BONE_FLOATS, skinInto } from '../figureSkinMath';
import type { Figure } from '../figures';
import { bindFaces, facing, layFaces, paged, POINT_FLOATS, type OnFaces } from './clothFaces';
import type { CoatNet } from './coatNets';
import type { Clothes, Stuffs } from './filmCloth';

const looksOf = ({ quads, rest }: CoatNet): Float32Array => {
  const looks = new Float32Array(rest.length);
  facing(quads, rest, looks);
  return looks;
};
const numbers = (a: THREE.BufferAttribute, corners: ArrayLike<number>): Float32Array => Float32Array.from({ length: corners.length * 3 }, (_, i) => a.getComponent(corners[Math.floor(i / 3)], i % 3));

/**
 * Marks each corner of a figure's skin (`aWorn`): how much it goes with the cloth of its coat, and how much of it is of the coat at all: the collar that stands about the neck past the cloth is, and goes with the
 * trunk. And how far it stands out of the smooth cloth (`aFar`): whatever is cut between them after goes by it, and no broad face stays flat.
 */
export function marked(g: THREE.BufferGeometry, net: CoatNet): void {
  const [pos, nrm] = ['position', 'normal'].map((n) => g.getAttribute(n) as THREE.BufferAttribute);
  if (net.share.length !== pos.count) throw new Error('a coat cut for another body');
  const corners = [...net.share.keys()].filter((v) => net.share[v] > 0);
  const far = new Float32Array(pos.count);
  bindFaces(net.quads, net.rest, looksOf(net), numbers(pos, corners), numbers(nrm, corners), (c, off) => [(far[corners[c]] = off), 1]);
  g.setAttribute('aWorn', new THREE.BufferAttribute(Float32Array.from({ length: pos.count * 2 }, (_, i) => (i % 2 ? Math.min(1, net.share[i >> 1] + net.collar[i >> 1]) : net.share[i >> 1])), 2));
  g.setAttribute('aFar', new THREE.BufferAttribute(far, 1));
}

const FACET = { from: 0.004, to: 0.011, off: 0.3 }; // metres out of the smooth cloth: nearer than the one it is a facet, of which so much is kept; farther than the other a lapel, a flap, a button, and stays as it was made
const COLLAR = { up: [1.42, 1.46], wide: [0.14, 0.2], before: [0.05, 0.09] } as const; // ...and so does all there is about the neck: metres up, to each side, and before the spine
const SIDES = [0.15, 0.19] as const; // metres out to each side: there and on the arms a coat has neither lapels nor flaps, and what is no farther out of it than a facet is only crumpled
const TURNED = { from: 0.93, to: 0.75, way: 0.4 }; // how far it looks as the cloth does: more than the one, so much is kept of its own way; less than the other it is an edge, and keeps it
const WIDE = 128; // points to a row of the page
const [MOUTH, SHIRT_UP, UPPER] = [0.012, 0.068, 0.55]; // metres of a sleeve that are its mouth; as far as a shirt is drawn back with it, at the most: a lent hand has no more of an arm than that; and how much more than the middle of that mouth the side of it that lies highest tells how far

/** Which corners of a skin go with its coat's net, and how they are bound to it. */
export interface OnNet {
  readonly corners: Uint32Array;
  readonly bound: OnFaces;
}

/** Binds a skin to its coat's net, and tells the vertex stage so. `sewn`: from which of its corners on they are what was sewn to it (cuffs.ts). */
export function onNet(g: THREE.BufferGeometry, net: CoatNet, sewn: number): OnNet {
  const [pos, nrm, worn, stands] = ['position', 'normal', 'aWorn', 'aFar'].map((n) => g.getAttribute(n) as THREE.BufferAttribute);
  const looks = looksOf(net);
  const corners = Uint32Array.from([...new Set(g.index!.array as Iterable<number>)].filter((v) => worn.getX(v) > 0));
  const { smoothstep } = THREE.MathUtils;
  const bound = bindFaces(net.quads, net.rest, looks, numbers(pos, corners), numbers(nrm, corners), (c, far, agrees) => {
    if (corners[c] >= sewn) return [far, 1];
    const v = corners[c];
    const off = stands.getX(v);
    const collar = smoothstep(pos.getY(v), ...COLLAR.up) * (1 - smoothstep(Math.abs(pos.getX(v)), ...COLLAR.wide)) * (1 - smoothstep(pos.getZ(v), ...COLLAR.before));
    const stood = smoothstep(Math.abs(off), FACET.from, FACET.to);
    const k = Math.max(collar, stood);
    const plain = (1 - collar) * (1 - stood) * smoothstep(Math.abs(pos.getX(v)), ...SIDES);
    const way = TURNED.way + (1 - TURNED.way) * Math.max(collar, 1 - smoothstep(Math.abs(agrees), TURNED.to, TURNED.from));
    return [off * (FACET.off + (1 - FACET.off) * k), way * (1 - 0.8 * plain)];
  });
  const all = pos.count;
  const [face, on, off, way] = [new Uint16Array(all * 4), new Float32Array(all * 4), new Float32Array(all * 4), new Float32Array(all * 3)];
  for (let v = 0; v < all; v++) on[v * 4 + 3] = 1;
  corners.forEach((v, i) => {
    face.set(bound.mesh.subarray(i * 4, i * 4 + 4), v * 4);
    on.set([bound.at[i * 2], bound.at[i * 2 + 1], 0, 1 - worn.getX(v)], v * 4);
    off.set(bound.off.subarray(i * 3, i * 3 + 3), v * 4);
    way.set(bound.way.subarray(i * 3, i * 3 + 3), v * 3);
  });
  g.setAttribute('aFace', new THREE.BufferAttribute(face, 4));
  g.setAttribute('aCloth', new THREE.BufferAttribute(on, 4));
  g.setAttribute('aOff', new THREE.BufferAttribute(off, 4));
  g.setAttribute('aWay', new THREE.BufferAttribute(way, 3));
  return { corners, bound };
}

/** Puts a figure's coat on it, whose skin was bound to its net so. */
export function coated(f: Figure, net: CoatNet, { corners, bound }: OnNet, stuff: Stuffs): Clothes {
  const skin = f.skin!;
  const worn = skin.mesh.geometry.getAttribute('aWorn');
  const { rest, quads, count } = net;
  const looks = new Float32Array(rest.length);
  const page = new Float32Array(WIDE * Math.ceil(count / WIDE) * POINT_FLOATS);
  const texture = new THREE.DataTexture(page, WIDE, Math.ceil(count / WIDE), THREE.RGBAFormat, THREE.FloatType);
  texture.name = 'film:coat';
  const material = skin.mesh.material as THREE.ShaderMaterial;
  Object.assign(material.defines, { FIGURE_CLOTH: '', CLOTH_FACES: '' });
  material.uniforms.uCloth = { value: texture };
  material.side = THREE.DoubleSide; // (one may look up under a hem, and into a fold)
  material.needsUpdate = true;
  material.addEventListener('dispose', () => texture.dispose());

  const bones = new Float32Array(skin.names.length * BONE_FLOATS);
  const places = new Float32Array(count * 3);
  const parts = net.parts.map(({ name, points: its }) => ({ name, its, off: new Float32Array(its.length * 3) }));
  const one = [1, 0, 0, 0];
  const joint = [0];
  const [m, p] = [new THREE.Matrix4(), new THREE.Vector3()];
  /** The shirts' sleeves under the coat's, and the points about the mouth of each of those, with how high over the wrist they rest. */
  const mouths = (['R', 'L'] as const).flatMap((side) => {
    const at = skin.names.indexOf(`forearmRoll${side}`);
    const shirt = skin.bones[at]?.children.find((o) => o.userData.shirt);
    if (!shirt) return [];
    const sleeve = net.parts.find(({ name }) => name === `sleeve${side}`)!.points;
    const high = Array.from(sleeve, (i) => p.fromArray(rest, i * 3).applyMatrix4(skin.inverseBind[at]).y);
    const low = Math.min(...high) + MOUTH;
    const about = [...sleeve.keys()].filter((k) => high[k] < low).map((k) => [sleeve[k], high[k]] as const);
    return [{ bone: skin.bones[at], shirt, about }];
  });
  return {
    nets: [],
    coat: net,
    stuff,
    lay(as) {
      f.root.updateWorldMatrix(true, true);
      writeBones(skin, bones);
      for (const { name, its, off: far } of parts) {
        if (as?.(name, far)) {
          for (let k = 0; k < its.length; k++) {
            const o = its[k] * 3;
            joint[0] = net.joint[its[k]];
            skinInto(bones, joint, one, 0, rest[o] + far[k * 3], rest[o + 1] + far[k * 3 + 1], rest[o + 2] + far[k * 3 + 2], places, o);
          }
        } else for (const i of its) skinInto(bones, net.ids, net.weights, i * 4, rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2], places, i * 3);
      }
      facing(quads, places, looks);
      paged(places, looks, page);
      texture.needsUpdate = true;
      for (const { bone, shirt, about } of mouths) { // (2027-01-02, the review: an arm held out draws its sleeve back, and a hand's breadth of white shirt was left behind by it)
        m.copy(bone.matrixWorld).invert().multiply(f.root.matrixWorld);
        const drawn = about.map(([i, high]) => p.fromArray(places, i * 3).applyMatrix4(m).y - high);
        const mean = drawn.reduce((sum, d) => sum + d, 0) / drawn.length;
        shirt.userData.up = Math.min(SHIRT_UP, Math.max(-0.006, mean + UPPER * (Math.max(...drawn) - mean)));
      }
    },
    over(to) {
      const [at, turned] = [new Float32Array(bound.count * 3), new Float32Array(bound.count * 3)];
      layFaces(bound, places, looks, at, turned);
      corners.forEach((v, i) => {
        for (let k = 0; k < 3; k++) to[v * 3 + k] += (at[i * 3 + k] - to[v * 3 + k]) * worn.getX(v);
      });
    },
  };
}

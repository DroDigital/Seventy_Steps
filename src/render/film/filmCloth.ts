/**
 * What hangs on somebody in a film lies as cloth does (2026-12-27, asked for: "the coat on his lower arm is bulging up", "everything should have cloth sim in the cinematics"): the nets
 * it is cut into (clothCut.ts) are laid each frame as a solver laid them ahead of time (clothTrack.ts), on a page of their points, and what is drawn of them, in the picture and in every
 * shadow, goes by that page (shaders/cloth.ts). Where nothing was laid for a moment, a net goes as the skin under it would. Render only.
 */

import * as THREE from 'three';
import { writeBones } from '../figureBones';
import { BONE_FLOATS, skinInto } from '../figureSkinMath';
import type { Figure } from '../figures';
import { bind, layOver, rim, rowsOf, wideOf, type Bound, type NetShape, type Rim } from './clothNet';
import { sleeveOfSkin, type Net, type Side } from './clothCut';
import type { CoatNet } from './coatNets';
import { castsAsItLies } from './filmShadow';

/** How a net, or a piece of one, was laid for a moment: how far each of its points is from its rest, told in the frame of its joint, into `out`. False: it was not. */
export type Laying = (name: string, out: Float32Array) => boolean;

/** What it is made of (tools/film/cloth/solver.ts). */
export type Stuffs = 'coat' | 'tweed' | 'linen';

export interface Clothes {
  /** Sleeves that are nets of their own; and a coat that is one with its sleeves (wornCoat.ts). */
  readonly nets: readonly Net[];
  readonly coat?: CoatNet;
  readonly stuff: Stuffs;
  /** Lays all of it for the pose that stands. */
  lay(as?: Laying | null): void;
  /** Puts the skin's corners that are cloth where they lie, of all its places in the figure's frame, three numbers a corner: for who must know it out of the picture. */
  over(places: Float32Array): void;
}

/** The points of some nets, each with its rim, one under the other: what the shaders read. */
export interface ClothPage {
  readonly uCloth: THREE.IUniform<THREE.DataTexture>;
  readonly rims: readonly Rim[];
}
export function clothPage(nets: readonly NetShape[]): ClothPage {
  const wide = Math.max(...nets.map(wideOf));
  const tall = nets.reduce((sum, n) => sum + rowsOf(n), 0);
  const data = new Float32Array(wide * tall * 4);
  const texture = new THREE.DataTexture(data, wide, tall, THREE.RGBAFormat, THREE.FloatType);
  texture.name = 'film:cloth';
  let at = 0;
  const rims = nets.map((n) => {
    const its = { data, at, wide };
    at += rowsOf(n);
    return its;
  });
  return { uCloth: { value: texture }, rims };
}

/** Gives a form what it needs to go by its nets: `of`, which of its corners each of them has, and how much each corner still goes as it did (1: all). */
export function clothForm(g: THREE.BufferGeometry, of: readonly { bound: Bound; rim: Rim; corners: ArrayLike<number>; still?: ArrayLike<number> }[]): void {
  const count = g.getAttribute('position').count;
  const [on, off, way] = [new Float32Array(count * 4), new Float32Array(count * 4), new Float32Array(count * 3)];
  for (let v = 0; v < count; v++) on[v * 4 + 3] = 1;
  for (const { bound, rim: r, corners, still } of of) {
    for (let i = 0; i < bound.count; i++) {
      const v = corners[i];
      on.set([bound.on[i * 2], bound.on[i * 2 + 1], r.at, still?.[i] ?? 0], v * 4);
      off.set(bound.off.subarray(i * 4, i * 4 + 4), v * 4);
      way.set(bound.way.subarray(i * 3, i * 3 + 3), v * 3);
    }
  }
  g.setAttribute('aCloth', new THREE.BufferAttribute(on, 4));
  g.setAttribute('aOff', new THREE.BufferAttribute(off, 4));
  g.setAttribute('aWay', new THREE.BufferAttribute(way, 3));
}

/** Has a mesh of the kit's drawn by its nets, by a material no other mesh has, and its shadow with it. */
export function clothMesh(mesh: THREE.Mesh, page: ClothPage): void {
  const material = mesh.material as THREE.ShaderMaterial;
  material.defines.FILM_CLOTH = '';
  material.uniforms.uCloth = page.uCloth;
  mesh.frustumCulled = false;
  castsAsItLies(mesh, page.uCloth);
}

const SEAM = [0.84, 0.99]; // of the way up a sleeve: from where to where it is the skin's own again
const KEEPS = { own: 0.8, made: 0.35 }; // of what stands out from the smooth cloth: on the investigator, whose creases are sculpted, and on the rest, who have facets

/** Gives a figure its clothes. `nets`: its sleeves, cut before anything was taken off them; `sewn`: from which of its skin's corners on they are what was sewn to those (cuffs.ts). */
export function clothed(f: Figure, nets: readonly Net[], sewn: number, stuff: Stuffs): Clothes {
  const skin = f.skin!;
  const made = skin.names.includes('forearmRollR');
  const g = skin.mesh.geometry;
  const [pos, nrm] = ['position', 'normal'].map((n) => g.getAttribute(n) as THREE.BufferAttribute);
  const used = new Set(g.index!.array as Iterable<number>);
  const page = clothPage(nets);
  const p = new THREE.Vector3();
  const pieces = nets.flatMap((net, n) => {
    const side = net.name.slice(-1) as Side;
    const { is, at } = sleeveOfSkin(f, g, side);
    const place = placeOn(f, net, side);
    const corners = Uint32Array.from([...used].filter((v) => is(v) && place(at(v, p))[1] < net.rows - 1));
    if (!corners.length) return []; // (taken off them)
    const [rest, ways] = [pos, nrm].map((a) => Float32Array.from({ length: corners.length * 3 }, (_, i) => a.getComponent(corners[Math.floor(i / 3)], i % 3)));
    const near = Array.from(corners, (v) => place(at(v, p)));
    rim(net, net.rest, page.rims[n]);
    const bound = bind(net, page.rims[n], rest, ways, (i) => near[i], (i) => (corners[i] >= sewn ? 1 : made ? KEEPS.made : KEEPS.own));
    const still = Float32Array.from(near, ([, row]) => THREE.MathUtils.smoothstep(row / (net.rows - 1), SEAM[0], SEAM[1]));
    return [{ net, rim: page.rims[n], bound, corners, still, places: new Float32Array(net.rest.length) }];
  });
  clothForm(g, pieces);
  const material = skin.mesh.material as THREE.ShaderMaterial;
  material.defines.FIGURE_CLOTH = '';
  material.uniforms.uCloth = page.uCloth;
  material.needsUpdate = true;
  material.addEventListener('dispose', () => page.uCloth.value.dispose());

  const bones = new Float32Array(skin.names.length * BONE_FLOATS);
  const one = [1, 0, 0, 0];
  const joint = [0];
  return {
    nets: pieces.map((piece) => piece.net),
    stuff,
    lay(as) {
      f.root.updateWorldMatrix(true, true);
      writeBones(skin, bones);
      for (const { net, places, rim: its } of pieces) {
        const { rest, joint: joints, ids, weights } = net;
        const points = rest.length / 3;
        if (as?.(net.name, places)) {
          for (let i = 0; i < points; i++) {
            joint[0] = joints[i];
            const o = i * 3;
            skinInto(bones, joint, one, 0, rest[o] + places[o], rest[o + 1] + places[o + 1], rest[o + 2] + places[o + 2], places, o);
          }
        } else for (let i = 0; i < points; i++) skinInto(bones, ids, weights, i * 4, rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2], places, i * 3);
        rim(net, places, its);
      }
      page.uCloth.value.needsUpdate = true;
    },
    over(places) {
      for (const { bound, rim: its, corners, still } of pieces) {
        const [at, way] = [new Float32Array(bound.count * 3), new Float32Array(bound.count * 3)];
        layOver(bound, its, at, way);
        corners.forEach((v, i) => {
          for (let k = 0; k < 3; k++) places[v * 3 + k] += (at[i * 3 + k] - places[v * 3 + k]) * (1 - still[i]);
        });
      }
    },
  };
}

/** About where on a sleeve's net a place of the elbow's own frame is, in columns and rows. */
function placeOn(f: Figure, net: Net, side: Side): (p: THREE.Vector3) => [col: number, row: number] {
  const into = f.skin!.inverseBind[f.skin!.names.indexOf('elbow' + side)];
  const q = new THREE.Vector3();
  const mids = Array.from({ length: net.rows }, (_, r) => {
    const sum = new THREE.Vector3();
    for (let c = 0; c < net.cols; c++) sum.addScaledVector(q.fromArray(net.rest, (r * net.cols + c) * 3).applyMatrix4(into), 1 / net.cols);
    return sum;
  });
  const step = (mids[net.rows - 1].y - mids[0].y) / (net.rows - 1);
  const out = side === 'R' ? -1 : 1;
  return (p) => {
    const row = (p.y - mids[0].y) / step;
    const mid = mids[Math.min(net.rows - 1, Math.max(0, Math.round(row)))];
    return [(Math.atan2(p.z - mid.z, out * (p.x - mid.x)) / (2 * Math.PI)) * net.cols, row];
  };
}

/**
 * The points of a figure's skin (2026-12-06, Phase 6c, render/figureSkin.ts): its parts' triangles carried into the figure's frame at rest,
 * ringed where they bend (figureSlice.ts) and each point given its joints and their shares (figureJoints.ts). Cutting and weighing a
 * figure's fifteen thousand points takes tens of milliseconds, and the same figure is built over and over (the investigator at every start,
 * the companion, a person each time the world streams them in), so what is made is kept by what it was made of: the parts' points, colours
 * and places, the joints' names and the bends. A figure built again finds its points made; nothing in them is written to after
 * (figureSkin.ts gives each mesh its own copy of the colours, which a tint does write to).
 */

import * as THREE from 'three';
import { blendsOf, patchAt, weightsAt, type PlacedBlend } from './figureJoints';
import { joinSoup, mend, partSoup, pieces, slice, type Soup } from './figureSlice';
import { swingCuts } from './figureSwing';

/** A part of a skin: its triangles, where it stands in the figure's frame at rest, and which of the figure's joints carries it. */
export interface SkinPart {
  geometry: THREE.BufferGeometry;
  toRoot: THREE.Matrix4;
  bone: number;
}

export interface SkinData {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  uv: Float32Array;
  index: Float32Array; // four joints a point (two used), and
  weight: Float32Array; // their shares
  own: Uint8Array; // the joint of the part each point came from
}

const SIZES = { position: 3, normal: 3, color: 3, uv: 2 } as const;
const CUTS = [-1, -0.5, 0, 0.5, 1]; // where a bending part is ringed, in radii along the limb from the middle of the bend

/** A part's triangles in the figure's frame at rest. */
function soupOf(part: SkinPart): Soup {
  const geo = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
  const data = Object.fromEntries(Object.keys(SIZES).map((n) => [n, Array.from(geo.getAttribute(n).array as ArrayLike<number>)])) as Record<string, number[]>;
  const turn = new THREE.Matrix3().setFromMatrix4(part.toRoot); // (rigid: a figure's joints are not scaled)
  const v = new THREE.Vector3();
  for (let i = 0; i < data.position.length; i += 3) {
    v.fromArray(data.position, i).applyMatrix4(part.toRoot).toArray(data.position, i);
    v.fromArray(data.normal, i).applyMatrix3(turn).normalize().toArray(data.normal, i);
  }
  return { size: SIZES, data };
}

/** `bones`: how many joints are the figure's own (those past them are made: figureSwing.ts). */
export function buildSkinData(parts: readonly SkinPart[], placed: readonly PlacedBlend[], bones: number): SkinData {
  const all: Record<string, number[]> = { position: [], normal: [], color: [], uv: [] };
  const [index, weight, own]: number[][] = [[], [], []];
  for (const part of parts) {
    const b = part.bone;
    let soup = soupOf(part);
    const mine = blendsOf(b, placed);
    if (mine.length) {
      // a patch is held at its middle (figureJoints.ts): each of its points carries where, through the cuts
      const [p, held] = [soup.data.position, new Array<number>(soup.data.position.length).fill(NaN)];
      for (const piece of pieces(soup)) {
        const at = patchAt(piece.map((i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]] as const), mine);
        if (at) for (const i of piece) [held[i * 3], held[i * 3 + 1], held[i * 3 + 2]] = at;
      }
      soup = { size: { ...soup.size, held: 3 }, data: { ...soup.data, held } };
    }
    for (const j of mine) {
      if (j.swing) {
        if (b !== j.parentIndex) continue; // (the sleeve stays whole)
        if (!soup.data.shell) {
          // the chest gives at the armhole in its own shell alone (its piece of most points): what is laid on it keeps its place
          const most = pieces(soup).reduce((a, c) => (c.length > a.length ? c : a));
          const shell = new Array<number>(soup.data.position.length / 3).fill(0);
          for (const i of most) shell[i] = 1;
          soup = { size: { ...soup.size, shell: 1 }, data: { ...soup.data, shell } };
        }
        // only what the swing may reach is cut (a triangle of the shell that enters the box about the armhole): the chest away from it stays as built
        const reach = j.swing.chest[1];
        const out = (p: number[], c: number): boolean => [0, 1, 2].some((x) => Math.min(p[c * 3 + x], p[c * 3 + 3 + x], p[c * 3 + 6 + x]) >= j.pivot[x] + reach || Math.max(p[c * 3 + x], p[c * 3 + 3 + x], p[c * 3 + 6 + x]) <= j.pivot[x] - reach);
        let [near, rest] = [soup, { size: soup.size, data: Object.fromEntries(Object.keys(soup.size).map((n) => [n, [] as number[]])) } as Soup];
        const [lo, hi] = [[...j.pivot], [...j.pivot]]; // the box of every triangle cut
        for (const [point, normal] of swingCuts(j)) {
          const [p, shell] = [near.data.position, near.data.shell];
          const [still, gone] = partSoup(near, (c) => shell[c] > 0.5 && !out(p, c)); // (a piece cut off beyond the box is cut no more)
          still.data.position.forEach((y, i) => ((lo[i % 3] = Math.min(lo[i % 3], y)), (hi[i % 3] = Math.max(hi[i % 3], y))));
          [near, rest] = [slice(still, point, normal), joinSoup(rest, gone)];
        }
        soup = mend(joinSoup(near, rest), lo, hi); // (and no corner of a cut triangle is left within an uncut neighbour's edge)
        continue;
      }
      for (const k of CUTS) {
        const s = (j.at ?? 0) + j.radius * k;
        soup = slice(soup, [j.pivot[0] + j.line[0] * s, j.pivot[1] + j.line[1] * s, j.pivot[2] + j.line[2] * s], j.line);
      }
    }
    for (const n of Object.keys(all)) for (const x of soup.data[n]) all[n].push(x);
    const [p, held, shell] = [soup.data.position, soup.data.held, soup.data.shell];
    const rigid = mine.filter((j) => !j.swing); // (what the swing's chest side does not reach: a piece laid on the chest)
    for (let i = 0; i < p.length; i += 3) {
      const at = held && held[i] === held[i] ? held : p;
      const w = mine.length ? weightsAt(b, [at[i], at[i + 1], at[i + 2]], shell && shell[i / 3] < 0.5 ? rigid : mine) : null; // (a part no joint bends is wholly its own joint's)
      const swung = !!w && ((w.weight[0] > 0 && w.index[0] >= bones) || (w.weight[1] > 0 && w.index[1] >= bones));
      index.push(w ? w.index[0] : b, w ? w.index[1] : b, swung ? b : -1, 0); // (the third: the joint whose turn lights a point of a shoulder's bend, shaders/figureSkin.ts)
      weight.push(w ? w.weight[0] : 1, w ? w.weight[1] : 0, 0, 0);
      own.push(b);
    }
  }
  const f = (a: number[]): Float32Array => Float32Array.from(a);
  return { position: f(all.position), normal: f(all.normal), color: f(all.color), uv: f(all.uv), index: f(index), weight: f(weight), own: Uint8Array.from(own) };
}

/** What a skin's points are made of, as a key: the bits of every part's points, colours, corners and place, with the joints and the bends. */
export function skinKey(parts: readonly SkinPart[], names: readonly string[], placed: readonly PlacedBlend[]): string {
  let [a, b] = [0x811c9dc5, 0x9747b28c];
  const mix = (array: ArrayLike<number>): void => {
    const floats = array instanceof Float32Array ? array : Float32Array.from(array);
    const bits = new Uint32Array(floats.buffer, floats.byteOffset, floats.length);
    for (let i = 0; i < bits.length; i++) {
      a = Math.imul(a ^ bits[i], 0x01000193);
      b = Math.imul(b + bits[i], 0x85ebca6b) ^ (b >>> 13);
    }
    a = Math.imul(a ^ bits.length, 0x01000193);
  };
  for (const part of parts) {
    mix([part.bone]);
    mix(part.toRoot.elements);
    for (const n of ['position', 'color', 'uv']) mix(part.geometry.getAttribute(n).array);
    if (part.geometry.index) mix(part.geometry.index.array);
  }
  return `${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}.${names.join()}.${JSON.stringify(placed)}`;
}

const KEPT = 48; // skins: the investigator's, the companion's and the people of a few towns (a megabyte each)
const kept = new Map<string, SkinData>();

/** The skin made of `key`, made now if it was not kept; the longest unused is let go past `KEPT`. */
export function keptSkin(key: string, make: () => SkinData): SkinData {
  let data = kept.get(key);
  if (data) kept.delete(key);
  else data = make();
  kept.set(key, data);
  if (kept.size > KEPT) kept.delete(kept.keys().next().value as string);
  return data;
}

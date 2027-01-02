/**
 * Where each thing that can be broken is drawn (docs/IMPACT.md §5). It is merged with all else of its material about it, as everything in the
 * world is, so that what nobody has struck costs no draw of its own: render/propMeshes.ts and render/siteMeshes.ts say which of a mesh's
 * faces are whose (`markThings`), and render/worldScene.ts says here when such a mesh comes into the scene and when it leaves it. Who shows
 * the breaking (breakView.ts) asks for a thing's parts by its key (world/breakables.ts), takes its faces out of them (`hideThing`), and hears
 * of each thing as it comes, before it is drawn: what was broken an hour ago must not stand there for a frame.
 */

import * as THREE from 'three';

/** A thing's faces in a mesh it shares: `count` corners of the mesh's index from `from`. */
export interface ThingPart {
  readonly mesh: THREE.Mesh;
  readonly mat: string; // the material's name; `shadow` what it casts with, `foot` the dark under what is clear
  readonly from: number;
  readonly count: number;
}

interface Range { key: string; from: number; count: number }

/** What a thing is not cut out of: its shadow's body and the dark under its foot. */
export const isUnder = (p: ThingPart): boolean => p.mat === 'foot' || p.mat === 'shadow';

/** Notes whose faces are where in `mesh`, which was merged of `geos` in their order; `keyOf` says which thing one is of, if of any. */
export function markThings(mesh: THREE.Mesh, mat: string, geos: readonly THREE.BufferGeometry[], keyOf: (g: THREE.BufferGeometry) => string | undefined): void {
  const things: Range[] = [];
  let from = 0;
  for (const g of geos) {
    const count = g.index?.count ?? g.getAttribute('position').count;
    const key = keyOf(g);
    const last = things.at(-1);
    if (key && last?.key === key && last.from + last.count === from) last.count += count;
    else if (key) things.push({ key, from, count });
    from += count;
  }
  if (!things.length) return;
  if (!mesh.geometry.index) mesh.geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: from }, (_, i) => i), 1)); // (its faces are taken out by their index)
  Object.assign(mesh.userData, { things, breakMat: mat });
}

const drawn = new Map<string, ThingPart[]>();
const taken = new WeakMap<ThingPart, THREE.TypedArray>(); // the index of what is hidden, as it was
let hears: ((key: string) => void) | undefined;
const news = new Set<string>();

/** A mesh came into the scene. */
export function thingStood(mesh: THREE.Mesh): void {
  for (const { key, from, count } of (mesh.userData.things as Range[] | undefined) ?? []) {
    const part: ThingPart = { mesh, mat: mesh.userData.breakMat as string, from, count };
    drawn.get(key)?.push(part) ?? drawn.set(key, [part]);
    news.add(key);
  }
}

/** ...and left it. */
export function thingGone(mesh: THREE.Mesh): void {
  for (const { key } of (mesh.userData.things as Range[] | undefined) ?? []) {
    const left = (drawn.get(key) ?? []).filter((p) => p.mesh !== mesh);
    if (left.length) drawn.set(key, left);
    else drawn.delete(key);
    news.add(key);
  }
}

/** The parts a thing stands in the scene by; none, where it is not drawn now. */
export const drawnThing = (key: string): readonly ThingPart[] => drawn.get(key) ?? [];

/** Takes a thing's faces out of the meshes it shares: every one of them becomes a point. */
export function hideThing(parts: readonly ThingPart[]): void {
  for (const p of parts) {
    if (taken.has(p)) continue;
    const index = p.mesh.geometry.index!;
    taken.set(p, index.array.slice(p.from, p.from + p.count) as THREE.TypedArray);
    index.array.fill(index.array[p.from], p.from, p.from + p.count);
    index.addUpdateRange(p.from, p.count);
    index.needsUpdate = true;
  }
}

/** The corners of a part's faces, by their places in its mesh, hidden or not. */
export const cornersOf = (p: ThingPart): THREE.TypedArray => taken.get(p) ?? (p.mesh.geometry.index!.array.subarray(p.from, p.from + p.count) as THREE.TypedArray);

/** Who is told of every thing whose meshes came or went, once a frame (`tellThings`). */
export const hearThings = (f: (key: string) => void): void => void (hears = f);

export function tellThings(): void {
  if (!news.size) return;
  const now = [...news];
  news.clear();
  for (const key of now) hears?.(key);
}

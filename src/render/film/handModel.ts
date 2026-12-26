/**
 * The hands the people of the films have (2026-12-25; made by tools/film/hand.py into public/film), bare or gloved: a form with bones, and two pages, its colour and which
 * way its surface looks. Right ones are kept; a left one is it in a mirror (filmHands.ts). They are waited for before a set is built, for whoever stands in one is built with them.
 */

import * as THREE from 'three';

export interface HandBone {
  name: string;
  parent: number;
  /** Where it is at rest, in the wrist's frame, and its three axes there, one after the other. */
  at: readonly [number, number, number];
  axes: readonly number[];
}

export interface HandModel {
  /** The mean colour of its skin. */
  tone: readonly [number, number, number];
  bones: readonly HandBone[];
  pos: Float32Array;
  nrm: Float32Array;
  uv: Float32Array;
  joint: Uint8Array;
  weight: Uint8Array;
  index: Uint32Array;
}

export function readHand(file: ArrayBuffer): HandModel {
  const head = new DataView(file);
  if (new TextDecoder().decode(new Uint8Array(file, 0, 4)) !== 'HAND') throw new Error('not a hand');
  const long = head.getUint32(4, true);
  const { verts, faces, tone, bones } = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 8, long)));
  let at = 8 + long;
  const next = <T>(make: new (b: ArrayBuffer, at: number, n: number) => T, n: number, bytes: number): T => {
    const part = new make(file, at, n);
    at += n * bytes;
    return part;
  };
  return {
    tone, bones,
    pos: next(Float32Array, verts * 3, 4),
    nrm: next(Float32Array, verts * 3, 4),
    uv: next(Float32Array, verts * 2, 4),
    joint: next(Uint8Array, verts * 4, 1),
    weight: next(Uint8Array, verts * 4, 1),
    index: next(Uint32Array, faces * 3, 4),
  };
}

/** Bare, or in the investigator's glove. */
export type HandKind = 'hand' | 'glove';
const KINDS: readonly HandKind[] = ['hand', 'glove'];
const models = new Map<HandKind, HandModel>();
let coming: Promise<void> | null = null;

export const giveHand = (kind: HandKind, m: HandModel): void => void models.set(kind, m);

export function handModel(kind: HandKind): HandModel {
  const m = models.get(kind);
  if (!m) throw new Error(`no ${kind} has come`);
  return m;
}

const bring = async (kind: HandKind): Promise<void> => {
  const r = await fetch(`${import.meta.env.BASE_URL}film/${kind}.bin`);
  if (!r.ok) throw new Error(`the films’ ${kind}: ${r.status}`);
  giveHand(kind, readHand(await r.arrayBuffer()));
};

/** Sends for both, once. */
export function bringHands(): Promise<void> {
  if (KINDS.every((k) => models.has(k))) return Promise.resolve();
  coming ??= Promise.all(KINDS.map(bring)).then(() => undefined).finally(() => (coming = null));
  return coming;
}

/** One side's geometry, its skin `tint` times its page's. */
export function handGeometry(m: HandModel, left: boolean, tint: readonly [number, number, number]): THREE.BufferGeometry {
  const n = m.pos.length / 3;
  const mirrored = (v: Float32Array): Float32Array => (left ? v.map((x, i) => (i % 3 ? x : -x)) : v);
  const color = new Float32Array(n * 3);
  for (let i = 0; i < color.length; i++) color[i] = tint[i % 3];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(mirrored(m.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(mirrored(m.nrm), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(m.uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('aSkinIndex', new THREE.BufferAttribute(m.joint, 4));
  g.setAttribute('aSkinWeight', new THREE.BufferAttribute(m.weight, 4, true));
  g.setIndex(new THREE.BufferAttribute(left ? m.index.map((_, i, all) => all[i - (i % 3) + [0, 2, 1][i % 3]]) : m.index, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.1, 0), 0.4);
  return g;
}

/** Where a bone is at rest, for one side. */
export function handBind(b: HandBone, left: boolean): THREE.Matrix4 {
  const s = left ? -1 : 1;
  const [x, y, z] = [0, 1, 2].map((k) => new THREE.Vector3(...b.axes.slice(k * 3, k * 3 + 3)));
  for (const v of [x, y, z]) v.x *= s;
  return new THREE.Matrix4().makeBasis(x.multiplyScalar(s), y, z).setPosition(b.at[0] * s, b.at[1], b.at[2]);
}

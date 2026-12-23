/**
 * Models built in code that stand among the baked ones (render/modelKit.ts), by the same names in the arenas' and places' lists: each face with its
 * class and the colour it is drawn in, so that a place's tint, dye and wear lie over it as over the rest. The rowing boats (2026-12-23, asked: "improve
 * the boats model"): drawn up on a shore she lies heeled on her bilge, an oar aboard and one run out to the ground; afloat, upright and down to her
 * marks. Their length lies along x, as the model's before them did.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BUILT_INFO, ROWBOAT } from '../../data/models/builtIndex';
import { luma } from '../palette';
import { boatShell, rowboatParts } from './rowboat';

export interface Faces {
  points: Float32Array;
  faces: Uint16Array;
  kind: Uint8Array;
  both: Uint8Array;
  colour: Uint8Array;
  height: number;
}

const WOOD = 1; // (modelKit.ts KIND)
const PLAIN = 9; // iron, and paint: no grain over it
const DIM = 0.72; // the parts are coloured for a dark wood's texture, over 1; a face's colour here is a byte

function facesOf(g: THREE.BufferGeometry, height: number, painted: number): Faces {
  const [pos, col] = [g.getAttribute('position'), g.getAttribute('color')];
  const n = pos.count / 3;
  const out: Faces = { points: new Float32Array(pos.array), faces: Uint16Array.from({ length: pos.count }, (_, i) => i), kind: new Uint8Array(n), both: new Uint8Array(n), colour: new Uint8Array(n * 3), height };
  for (let t = 0; t < n; t++) {
    const mean = (k: 0 | 1 | 2): number => (col.getComponent(t * 3, k) + col.getComponent(t * 3 + 1, k) + col.getComponent(t * 3 + 2, k)) / 3;
    const c = [mean(0), mean(1), mean(2)] as [number, number, number];
    out.kind[t] = t < painted || luma(c) < 0.24 ? PLAIN : WOOD;
    out.colour.set(c.map((v) => Math.min(255, Math.round(v * DIM * 255))), t * 3);
  }
  return out;
}

/** The boat laid along x: `heel` radians over on her bilge, her lowest `down` metres under the origin. */
function laid(id: string, heel: number, down: number, oarOut: boolean): Faces {
  const whole = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p))).rotateZ(heel).rotateY(Math.PI / 2);
  const hull = whole(boatShell(ROWBOAT)); // (the first of her parts: what is painted, and what she lies on)
  hull.computeBoundingBox();
  const g = whole(rowboatParts({ ...ROWBOAT, oarOut })).translate(0, -hull.boundingBox!.min.y - down, 0);
  return facesOf(g, BUILT_INFO[id]!.y1, hull.getAttribute('position').count / 3);
}

const BUILT: Readonly<Record<string, () => Faces>> = {
  rowboat: () => laid('rowboat', 0.24, 0.05, true),
  rowboat_afloat: () => laid('rowboat_afloat', 0.03, 0.17, false),
};

/** The faces of a model built in code, or null when it is a baked one. */
export const builtModel = (id: string): Faces | null => BUILT[id]?.() ?? null;
/** How much of its own paint such a model keeps at the least, whatever the piece says. */
export const BUILT_KEEP = 0.85;

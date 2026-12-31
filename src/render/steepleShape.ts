/**
 * A church's tower (2026-11-28: the towns by the text; world/civics.ts stands one before a nave's gable, or alone): a square shaft in
 * the town's own material with its door and a window over it, a belfry stage with a louvre on each face, and a spire; or broken off
 * above the shaft (Dunwich's, and one of Innsmouth's three: "crumbling down at the top"); or with "black gaping holes where clock-dials
 * should have been" (Innsmouth's other two); or the "venerable circular tower of ivied stone" that is the Temple of the Elder Ones on
 * Ulthar's hill. In the prop's own frame: feet at the origin, the door toward +z.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../core/rng';
import { houseLookOf } from '../data/houseLooks';
import type { Prop } from '../world/props';
import { doorLeaf } from './houseDoor';
import { box, tileUv, tint, worldUv } from './meshKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Piece, PropMat } from './propShapes';

const TRIM: Rgb = scaleRgb(BASE.bone, 1.1);
const DARK: Rgb = scaleRgb(BASE.charcoal, 0.5);
const DOOR: Rgb = scaleRgb(mixRgb(BASE.rust, BASE.charcoal, 0.5), 1.4);

/** A framed slit of dark glass on the face at (x, y), `out` metres from the middle along `axis`, the glass before the wall and the bars about it. */
function slit(x: number, y: number, out: number, axis: 'x' | 'z', sign: number, w: number, h: number): THREE.BufferGeometry[] {
  const at = (bw: number, bh: number, bd: number, dx: number, dy: number, dz: number, c: Rgb): THREE.BufferGeometry =>
    axis === 'z' ? box(bw, bh, bd, x + dx, y + dy, sign * (out + dz), c) : box(bd, bh, bw, sign * (out + dz), y + dy, x + dx, c);
  return [
    at(w, h, 0.06, 0, 0, 0.04, DARK),
    ...[-1, 1].map((s) => at(w + 0.26, 0.12, 0.12, 0, s * (h / 2 + 0.06), 0.065, TRIM)),
    ...[-1, 1].map((s) => at(0.12, h, 0.12, s * (w / 2 + 0.06), 0, 0.065, TRIM)),
  ];
}

/** A steeple's pieces, in its town's look (data/houseLooks.ts). */
export function steeplePieces(p: Prop, c: Rgb, region?: string): Piece[] {
  const rng = createRng(p.seed);
  const look = houseLookOf(region);
  const style = p.style ?? 'clapboard';
  const form = p.civic ?? 'spire';
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(rng() * list.length)]!;
  const mat: PropMat = style === 'clapboard' ? 'clapboard' : style === 'brick' ? 'brick' : style === 'stone' ? 'stone' : 'wood';
  const tone: Rgb = style === 'brick' ? scaleRgb(pick(look.bricks), 1.25) : style === 'stone' ? scaleRgb(c, 0.95) : scaleRgb(mixRgb(pick(look.paints), BASE.bone, style === 'hovel' ? 0.1 : 0.4), style === 'hovel' ? 0.95 : 1.2);
  const roofC = scaleRgb(pick(look.roofs), 1.1);
  const [w, H] = [p.w, p.h];
  const stoneC = scaleRgb(c, 0.72);
  const body: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [];
  const roofs: THREE.BufferGeometry[] = [];
  const stones: THREE.BufferGeometry[] = [];
  const [doors, irons, dressed]: THREE.BufferGeometry[][] = [[], [], []];

  /** Its door (2026-12-31: it was one bare slab): oak on iron straps, within a case of stone that stands out of the wall at `out`, on a sill. */
  const churchDoor = (dw: number, dh: number, out: number, of: Rgb): void => {
    const leaf = doorLeaf({ kind: 'studded', tone: scaleRgb(DOOR, 1.15), peeled: look.peeled, brass: false, dressed: false, seed: p.seed & 4095 }, dw, dh);
    const move = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.translate(0, 0.4, out + 0.05);
    doors.push(...leaf.wood.map(move));
    irons.push(...leaf.metal.map(move));
    for (const s of [-1, 1]) dressed.push(tileUv(box(0.22, dh + 0.06, 0.24, s * (dw / 2 + 0.11), 0.4 + (dh + 0.06) / 2, out + 0.08, of), 1, 1));
    dressed.push(tileUv(box(dw + 0.62, 0.3, 0.3, 0, 0.4 + dh + 0.13, out + 0.1, scaleRgb(of, 1.08)), 1, 1), tileUv(box(dw + 0.5, 0.05, 0.36, 0, 0.425, out + 0.12, scaleRgb(of, 0.92)), 1, 1));
  };

  if (form === 'round') { // the round tower of ivied stone: a tapering drum, a belt, a low conical roof
    const [seg, hb] = [20, H * 0.78];
    const flat = Math.cos(Math.PI / seg);
    body.push(tileUv(tint(new THREE.CylinderGeometry(w * 0.92, w, hb, seg).rotateY(Math.PI / seg).translate(0, hb / 2, 0), tone), Math.PI * 2 * w, hb));
    stones.push(tileUv(tint(new THREE.CylinderGeometry(w * 1.08, w * 1.12, 0.6, seg).rotateY(Math.PI / seg).translate(0, 0.1, 0), stoneC), 2, 1));
    trim.push(tint(new THREE.CylinderGeometry(w * 1.0, w * 1.0, 0.22, seg).rotateY(Math.PI / seg).translate(0, hb - 0.2, 0), scaleRgb(c, 0.8)));
    roofs.push(tint(new THREE.ConeGeometry(w * 1.18, H - hb, seg).rotateY(Math.PI / seg).translate(0, hb + (H - hb) / 2, 0), roofC));
    const face = w * flat + 0.16; // 2026-12-12: its door in a case of dressed stone built out of the drum, flat-faced (the drum has twenty sides now, and a flat door a metre wide stood off a wall that turns under it)
    stones.push(tileUv(box(1.56, 2.5, 0.7, 0, 0.4 + 1.25, face - 0.35, stoneC), 1.56, 2.5));
    churchDoor(1.1, 2.1, face, scaleRgb(c, 0.8));
    for (const [k, y] of [[0, hb * 0.5], [1, hb * 0.74]] as const) for (const s of [-1, 1]) trim.push(...slit(0, y, w * (0.97 - 0.04 * k) * flat - 0.02, k ? 'x' : 'z', s, 0.34, 1.1));
    stones.push(tileUv(box(1.8, 0.25, 1, 0, 0.125, face + 0.35, scaleRgb(c, 0.75)), 1, 1));
  } else {
    const hb = H * (form === 'broken' ? 0.6 : 0.56);
    const stage = H * 0.15;
    const bw = w * 0.84;
    body.push(tileUv(box(w * 2, hb, w * 2, 0, hb / 2, 0, tone), w * 2, hb));
    stones.push(worldUv(box(w * 2 + 0.4, 0.7, w * 2 + 0.4, 0, 0.05, 0, stoneC), { x: 0, z: 0 }), tileUv(box(1.9, 0.25, 1, 0, 0.125, w + 0.35, scaleRgb(c, 0.75)), 1, 1));
    churchDoor(1.2, 2.3, w, stoneC);
    trim.push(...slit(0, hb * 0.5, w, 'z', 1, 0.6, 1.4));
    for (const s of [-1, 1]) trim.push(...slit(0, hb * 0.5, w, 'x', s, 0.5, 1.2));
    if (form === 'holed') for (const [axis, s] of [['z', 1], ['z', -1], ['x', 1], ['x', -1]] as const) { // where the clock dials were
      trim.push(axis === 'z' ? box(1.3, 1.3, 0.08, 0, hb * 0.84, s * (w + 0.04), DARK) : box(0.08, 1.3, 1.3, s * (w + 0.04), hb * 0.84, 0, DARK));
    }
    if (form === 'broken') { // the belfry gone but for two posts and a leaning beam; the shaft's top ragged
      for (const [sx, sz, k] of [[-1, -1, 0.9], [1, -1, 0.55], [-1, 1, 0.3]] as const) body.push(tileUv(box(0.5, stage * k, 0.5, sx * (bw - 0.25), hb + (stage * k) / 2, sz * (bw - 0.25), scaleRgb(tone, 0.85)), 0.5, stage));
      body.push(tileUv(box(bw * 1.2, 0.5, 0.3, -bw * 0.2, hb + 0.25, -bw + 0.15, scaleRgb(tone, 0.8)), 1, 0.5), tileUv(box(0.3, 0.9, bw * 0.9, bw - 0.15, hb + 0.45, -bw * 0.3, scaleRgb(tone, 0.8)), 1, 0.9));
      trim.push(box(0.2, 0.2, bw * 2.2, 0, 0, 0, DOOR).rotateX(0.32).translate(-bw * 0.3, hb + 0.62, 0.1)); // (2026-12-12: turned about its own middle; turned about the ground, it hung in the air metres off the tower) its low end on the shaft's top, its high end on the tallest post
    } else {
      trim.push(box(w * 2 + 0.3, 0.2, w * 2 + 0.3, 0, hb + 0.1, 0, TRIM));
      body.push(tileUv(box(bw * 2, stage, bw * 2, 0, hb + 0.2 + stage / 2, 0, tone), bw * 2, stage));
      for (const s of [-1, 1]) trim.push(box(bw * 1.1, stage * 0.6, 0.08, 0, hb + 0.2 + stage * 0.48, s * (bw + 0.04), DARK), box(0.08, stage * 0.6, bw * 1.1, s * (bw + 0.04), hb + 0.2 + stage * 0.48, 0, DARK));
      const top = hb + 0.2 + stage;
      trim.push(box(bw * 2 + 0.3, 0.18, bw * 2 + 0.3, 0, top + 0.09, 0, TRIM));
      const sp = Math.max(2, H - top - 0.18);
      roofs.push(tint(new THREE.ConeGeometry(bw * 1.44, sp, 4).rotateY(Math.PI / 4).translate(0, top + 0.18 + sp / 2, 0), roofC));
      trim.push(tint(new THREE.CylinderGeometry(0.03, 0.06, 1.3, 4).translate(0, top + 0.18 + sp + 0.6, 0), TRIM));
    }
  }
  const pieces: Piece[] = [{ mat, geo: mergeGeometries(body) }, { mat: 'stone', geo: mergeGeometries(stones) }, { mat: 'trim', geo: tileUv(mergeGeometries(trim), 1, 1) },
    { mat: 'door', geo: mergeGeometries(doors) }, { mat: 'metal', geo: mergeGeometries(irons) }, { mat: 'dressing', geo: mergeGeometries(dressed) }];
  if (roofs.length) pieces.push({ mat: style === 'stone' && form !== 'round' ? 'stone' : 'shingle', geo: mergeGeometries(roofs) });
  return pieces;
}

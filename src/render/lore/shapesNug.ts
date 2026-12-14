/**
 * The twin temples' own pieces (Nug and Yeb: "The Mound", "Out of the Aeons", "The Last Test"; 2026-12-12; world/places/nug.ts stands
 * them). The tales give the twins no form: only that they have temples in K'n-yan, that their rites sickened Zamacona, that a litany is
 * said to them, and that K'n-yan's works are of basalt and of the gold that was common there. So the twins are shown as their priests
 * would dare: two colossi of basalt enthroned side by side, each face hidden behind a mask of gold with one slit in it, Nug's head
 * before the disc of the eclipse and Yeb's before a star (the signs their banners already bear), a bowl of fire in each lap, and from
 * each one's outstretched fist a great censer of gold swinging slowly on its chain over the court; and the Black Litany cut on steles
 * of basalt, its lines laid in with gold. In each piece's own frame, feet at the origin, front toward +z. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { fireSpot, flameSize } from '../fireSpot';
import { tileUv, tint } from '../meshKit';
import { moving } from '../motion';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { stem } from '../propKit';
import { block, prism } from '../workKit';
import { ball, BASALT, blade, chain, fuse, GOLD, rnd, type V3 } from './kitPlacesC';

const basalt = (p: Prop, k = 1): Rgb => scaleRgb(p.set?.tint ? mixRgb(BASALT, p.set.tint, 0.5) : BASALT, k * 2.1); // (the stone texture is dark: its colour is laid on bright)
const gold = (k = 1): Rgb => scaleRgb(GOLD, k);
const lathe = (pts: readonly (readonly [number, number])[], sides: number, c: Rgb): THREE.BufferGeometry =>
  tint(tileUv(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), sides), 2, 2), c);
const rect = (w: number, d: number): [number, number][] => [[w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]];
/** Rows of short strokes of gold standing 4 cm out of a face at z, from (x0, y0) to (x1, y1): the litany's lines. */
function script(x0: number, x1: number, y0: number, y1: number, z: number, rows: number, seed: number, face = 1): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  for (let r = 0; r < rows; r++) {
    const y = y0 + ((y1 - y0) * (r + 0.5)) / rows;
    let x = x0;
    for (let i = 0; x < x1 - 0.05; i++) {
      const w = (0.08 + rnd(seed, r * 31 + i) * 0.22) * Math.max(1, (x1 - x0) / 3);
      const tall = rnd(seed, r * 17 + i + 5) > 0.7;
      const h = ((y1 - y0) / rows) * (tall ? 0.62 : 0.3);
      if (x + w < x1) out.push(tint(tileUv(new THREE.BoxGeometry(w, h, 0.1), 1, 1), gold(0.8 + rnd(seed, i + r) * 0.3)).translate(x + w / 2, y + (tall ? 0 : ((i % 2) - 0.5) * h), z + face * 0.01));
      x += w + (0.05 + rnd(seed, r * 7 + i + 2) * 0.08) * Math.max(1, (x1 - x0) / 3);
    }
  }
  return out;
}

/** One of the twins enthroned: `v` 0 Nug (the eclipse behind his head, his censer hand his left), 1 Yeb (a star, his right). `p.h` to the crown. */
export function nugTwin(p: Prop): Piece[] {
  const k = p.h / 24;
  const v = p.set?.v ?? 0;
  const s = v === 0 ? -1 : 1; // the side the censer's arm is on
  const B = (x = 1): Rgb => basalt(p, x);
  const sc = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.scale(k, k, k);
  const stone: THREE.BufferGeometry[] = [];
  const metal: THREE.BufferGeometry[] = [];
  // the throne: two steps, the seat, a back that rises behind the head in three setbacks
  stone.push(block(11, 1.6, 13, 0, 0.8, 0, B(0.72)), block(9.8, 1.4, 11.4, 0, 2.3, -0.4, B(0.8)), block(8.6, 7.6, 6.4, 0, 6.8, -2.6, B(0.86)));
  stone.push(block(9.4, 10, 1.6, 0, 15.6, -5.4, B(0.7)), block(7.4, 2.2, 1.5, 0, 21.7, -5.4, B(0.74)), block(5, 1.4, 1.4, 0, 23.3, -5.4, B(0.78)));
  for (const e of [-1, 1]) stone.push(block(1.3, 9.4, 7.2, e * 4.75, 7.7, -2.4, B(0.78)), block(1.6, 1.1, 1.6, e * 4.75, 12.95, 0.6, B(0.95))); // the arms of the seat, a boss on each
  // the body: shins, knees, thighs, a trunk that narrows to the shoulders, a neck, a block of a head
  for (const e of [-1, 1]) {
    stone.push(block(2.5, 7.4, 2.7, e * 2.15, 6.7, 4.2, B(1)), block(2.9, 1.2, 4.3, e * 2.15, 3.6, 4.9, B(0.92)), block(2.7, 2.7, 6.6, e * 2.15, 11.5, 1.4, B(1.04)));
    metal.push(tint(tileUv(new THREE.BoxGeometry(2.7, 0.5, 2.9), 2, 1), gold(0.9)).translate(e * 2.15, 4.6, 4.2), tint(tileUv(new THREE.BoxGeometry(2.72, 0.9, 0.5), 2, 1), gold()).translate(e * 2.15, 11.6, 4.76)); // anklets, and a plate on each knee
  }
  stone.push(prism(rect(7.6, 4.2), 10.2, 18.2, 0.84, B(1.02)).translate(0, 0, -1.9), block(9.2, 1.7, 3.7, 0, 18.5, -1.9, B(1.08)), block(1.9, 1.3, 1.9, 0, 19.8, -1.8, B(0.9)), block(3.1, 3.5, 3.1, 0, 22.1, -1.7, B(1.05)));
  // the mask: a plate of gold with no face on it but one slit; the pectoral, the collar
  metal.push(tint(tileUv(new THREE.BoxGeometry(2.9, 3.3, 0.5), 2, 2), gold(1.05)).translate(0, 22.05, -0.1), tint(tileUv(new THREE.BoxGeometry(3.3, 0.5, 0.7), 2, 1), gold(0.85)).translate(0, 23.75, -0.15));
  metal.push(tint(tileUv(new THREE.TorusGeometry(1.6, 0.34, 6, 14).rotateX(Math.PI / 2), 4, 1), gold(0.9)).translate(0, 19.55, -1.8));
  metal.push(prism([[2.6, 0], [0, 3.6], [-2.6, 0]], 0, 0.36, 1, gold(0.95), true).rotateX(Math.PI / 2).translate(0, 17.9, -0.1)); // the pectoral, its point down
  const slit = v === 0
    ? [tint(new THREE.BoxGeometry(0.42, 2.6, 0.12), [0.55, 0.72, 1]).translate(0, 22.0, 0.2)]
    : [tint(new THREE.BoxGeometry(2.4, 0.4, 0.12), [1, 0.36, 0.14]).translate(0, 22.3, 0.2)];
  // the sign behind the head: the disc of the eclipse ringed with gold, or a star of gold
  // (the sign is lit from within, a dull gold: across the court's mist and the dark it is what the eye finds of the twins first)
  const [ny, nz] = [22.2, -4.3];
  const halo: THREE.BufferGeometry[] = [];
  const HALO: Rgb = [0.86, 0.6, 0.26];
  if (v === 0) {
    stone.push(tint(tileUv(new THREE.CylinderGeometry(3.3, 3.3, 0.5, 28).rotateX(Math.PI / 2), 3, 3), B(0.25)).translate(0, ny, nz));
    halo.push(tint(tileUv(new THREE.TorusGeometry(3.3, 0.26, 6, 36), 6, 1), HALO).translate(0, ny, nz + 0.1));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      halo.push(tint(tileUv(new THREE.ConeGeometry(0.24, i % 2 ? 1.5 : 2.5, 4).rotateZ(a - Math.PI / 2), 1, 1), scaleRgb(HALO, i % 2 ? 0.8 : 1)).translate(Math.cos(a) * (3.5 + (i % 2 ? 0.75 : 1.25)), ny + Math.sin(a) * (3.5 + (i % 2 ? 0.75 : 1.25)), nz));
    }
  } else {
    halo.push(tint(tileUv(new THREE.CylinderGeometry(1.5, 1.5, 0.5, 16).rotateX(Math.PI / 2), 2, 2), scaleRgb(HALO, 1.1)).translate(0, ny, nz));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const L = i % 2 ? 3.2 : 4.9;
      halo.push(tint(tileUv(new THREE.ConeGeometry(0.62, L, 4).scale(1, 1, 0.4).rotateZ(a - Math.PI / 2), 1, 2), scaleRgb(HALO, i % 2 ? 0.8 : 1)).translate(Math.cos(a) * (1.2 + L / 2), ny + Math.sin(a) * (1.2 + L / 2), nz));
    }
  }
  // the arms: one laid along the thigh to the knee, the other held out over the court with the censer's chain in its fist
  const o = -s;
  stone.push(stem([o * 4.3, 18.6, -1.9], [o * 4.1, 13.3, -0.6], 1.2, 1.05, 4, B(0.98)), stem([o * 4.1, 13.3, -0.6], [o * 2.6, 13.1, 4.6], 1.05, 0.9, 4, B(1.02)), block(2.3, 1.2, 2.1, o * 2.5, 13.45, 5.0, B(1.1)));
  const fist: V3 = [s * 3.5, 17.4, 7.6];
  stone.push(stem([s * 4.3, 18.6, -1.9], [s * 4.6, 15.6, 2.4], 1.2, 1.05, 4, B(0.98)), stem([s * 4.6, 15.6, 2.4], fist, 1.05, 0.9, 4, B(1.02)), block(2.2, 2.0, 2.2, fist[0], fist[1], fist[2] + 0.5, B(1.1)));
  for (const [a, b] of [[[o * 4.2, 15.2, -1.2], [o * 4.15, 14.2, -0.9]], [[s * 4.5, 16.6, 0.9], [s * 4.56, 16.0, 1.8]]] as const) metal.push(stem(a, b, 1.34, 1.3, 4, gold(0.9))); // an armlet on each
  // the lap's bowl, where the fire is fed
  const bowlY = 12.9;
  metal.push(lathe([[0.3, 0], [1.2, 0.25], [1.9, 0.9], [2.1, 1.5], [1.95, 1.56], [1.7, 1.0], [1.0, 0.5], [0.05, 0.42]], 16, gold(0.95)).translate(0, bowlY, 2.3));
  const coals = [ball(1.5, 0, bowlY + 1.0, 2.3, [1, 0.42, 0.14], [1, 0.3, 1], 1)];
  // the throne's foot: the litany's lines in gold along its front
  metal.push(...script(-4.6, 4.6, 0.25, 1.45, 6.5, 2, p.seed + v * 13), ...script(-4.1, 4.1, 1.75, 2.85, 5.3, 2, p.seed + 5 + v * 13));
  // the censer: a chain from the fist, a pierced globe of gold with the coals seen through it, tassels of chain under it
  const drop = 7.4;
  const [cx, cy, cz] = [fist[0], fist[1] - 1.0 - drop, fist[2] + 0.5];
  const censer: THREE.BufferGeometry[] = [chain([fist[0], fist[1] - 1.0, fist[2] + 0.5], drop - 1.7, 0.62, 0.075, gold(0.7))];
  censer.push(lathe([[0.05, -1.5], [0.55, -1.42], [1.15, -1.0], [1.5, -0.3], [1.52, -0.05]], 14, gold(1)).translate(cx, cy, cz)); // the bowl
  censer.push(lathe([[1.52, 0.05], [1.45, 0.4], [1.05, 1.0], [0.5, 1.45], [0.2, 1.7], [0.12, 2.0], [0.3, 2.14], [0.05, 2.3]], 14, gold(0.92)).translate(cx, cy, cz)); // the lid and its finial
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    censer.push(stem([cx + Math.cos(a) * 1.5, cy - 0.06, cz + Math.sin(a) * 1.5], [cx + Math.cos(a) * 1.5, cy + 0.06, cz + Math.sin(a) * 1.5], 0.1, 0.1, 5, gold(0.8))); // the posts between bowl and lid: the fire shows between them
  }
  for (const e of [-1, 0, 1]) censer.push(chain([cx + e * 0.5, cy - 1.42 + Math.abs(e) * 0.3, cz], 1.5 - Math.abs(e) * 0.5, 0.3, 0.04, gold(0.7)));
  const ember = [tint(new THREE.CylinderGeometry(1.36, 1.36, 0.1, 14), v === 0 ? [0.5, 0.68, 1] : [1, 0.4, 0.14]).translate(cx, cy, cz)];
  const swing = { pivot: [fist[0] * k, (fist[1] - 1.0) * k, (fist[2] + 0.5) * k] as V3, axis: [0, 0, 1] as const, swing: 0.3, rate: 0.52, phase: v * Math.PI + p.seed * 0.01 };
  const out: Piece[] = [
    { mat: 'stone', geo: sc(fuse(stone)) },
    { mat: 'metal', geo: sc(fuse(metal)) },
    { mat: 'glow', geo: sc(fuse([...slit, ...coals, ...halo])) },
    { mat: 'metal', geo: moving(sc(fuse(censer)), swing) },
    { mat: 'glow', geo: moving(sc(fuse(ember)), swing) },
  ];
  if (p.set?.lit) out.push({ mat: 'glow', ...fireSpot(p.set.lit, [0, (bowlY + 1.3) * k, 2.3 * k], flameSize(p.set.flame ?? 0.6)) });
  return out;
}

/** A stele of the Black Litany: a slab of basalt that narrows to a cap of gold, its two faces cut with the lines and the lines laid in with gold. */
export function nugStele(p: Prop): Piece[] {
  const [W, D, H] = [p.w * 2, p.d * 2, p.h];
  const B = (x = 1): Rgb => basalt(p, x);
  const stone: THREE.BufferGeometry[] = [block(W * 1.16, H * 0.07, D * 1.5, 0, H * 0.035, 0, B(0.75)), prism(rect(W, D), H * 0.07, H * 0.9, 0.82, B(1))];
  const metal: THREE.BufferGeometry[] = [prism(rect(W * 0.86, D * 0.86), H * 0.9, H, 0.1, gold(1))];
  const rows = 9;
  for (const face of [1, -1]) {
    for (let r = 0; r < rows; r++) {
      const y = H * (0.16 + (0.68 * (r + 0.5)) / rows);
      const half = (W / 2) * (1 - 0.18 * ((y - H * 0.07) / (H * 0.83))) - 0.12;
      const z = face * (D / 2) * (1 - 0.18 * ((y - H * 0.07) / (H * 0.83)));
      metal.push(...script(-half, half, y - (H * 0.68) / rows / 2, y + (H * 0.68) / rows / 2, z, 1, p.seed + r * 3 + (face > 0 ? 0 : 50), face));
    }
  }
  return [{ mat: 'stone', geo: fuse(stone) }, { mat: 'metal', geo: fuse(metal) }];
}

void blade;

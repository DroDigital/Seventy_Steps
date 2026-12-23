/**
 * Carcosa built (Hastur, the Lake of Hali and the Yellow Sign are only named by Lovecraft, "The Whisperer in Darkness"; the place is
 * Chambers's, "The King in Yellow", whom he took them from; 2026-12-12; world/places/hastur.ts stands these): "the scalloped tatters of
 * the King in Yellow" and "the Pallid Mask", hung over the stage of the play as the play's own effigy, an empty robe with a mask for a
 * face and a diadem over it; "the twin suns sink behind the lake"; "black stars rise"; "the towers of Carcosa rose behind the moon"
 * (the moon is before them: that is the horror of the line); "along the shore the cloud waves break". What moves: every tatter, the mask
 * on its cords, the suns' coronas, the black stars turning, the cloud waves rolling in. Each in its own frame, front toward +z. Render only.
 */

import * as THREE from 'three';
import { tileUv, tint } from '../meshKit';
import { moving, type Move } from '../motion';
import { scaleRgb, type Rgb } from '../palette';
import { roughen } from '../propKit';
import type { Piece } from '../propShapes';
import { cord, merged, rag, rnd, star, tube } from './placesDKit';
import type { ShapeFn } from './types';

const YELLOW: Rgb = [0.92, 0.74, 0.24]; // the King's, weathered
const PALLID: Rgb = [0.92, 0.92, 1.0];
const MAST: Rgb = [0.2, 0.18, 0.24];
const GOLD: Rgb = [0.7, 0.56, 0.22];
const BRUISE: Rgb = [0.34, 0.3, 0.42]; // "a wall the colour of an old bruise"

/** The Yellow Sign as the game's banner has it (three hooked strokes from a ring), `r` its measure, on the plane z = 0 facing +z. */
function yellowSign(r: number, c: Rgb): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [tint(new THREE.TorusGeometry(r * 0.28, r * 0.07, 5, 18), c)];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
    out.push(tint(new THREE.BoxGeometry(r * 0.12, r * 0.8, 0.05).translate(0, r * 0.66, 0).rotateZ(a), c));
    out.push(tint(new THREE.BoxGeometry(r * 0.42, r * 0.12, 0.05).translate(r * 0.2, r * 1.02, 0).rotateZ(a), c));
  }
  return out;
}

/**
 * The King's effigy over the stage: two masts and a yard, and hung from the yard the Pallid Mask in its hood under a diadem, a yoke for
 * shoulders, and from the yoke the tatters, long and scalloped, the Sign worked in the broadest. Nothing is in the robe.
 */
export const king: ShapeFn = (p) => {
  const [W, H] = [p.w, p.h];
  const wood: THREE.BufferGeometry[] = [];
  const yard = H * 0.95;
  for (const e of [-1, 1]) {
    wood.push(tube([[e * W * 0.94, 0, 0], [e * W * 0.94, H * 0.5, 0], [e * W * 0.92, H, 0]], [0.42, 0.34, 0.2], 8, MAST));
    wood.push(tube([[e * W * 0.94, H * 0.62, 0], [e * W * 0.52, yard, 0]], 0.13, 5, scaleRgb(MAST, 0.9))); // a brace to the yard
    wood.push(tint(tileUv(new THREE.ConeGeometry(0.3, 1.6, 6).translate(e * W * 0.92, H + 0.7, 0), 1, 1), GOLD));
  }
  wood.push(tint(tileUv(new THREE.BoxGeometry(W * 1.96, 0.42, 0.42).translate(0, yard, 0), W, 0.4), MAST));
  // the mask's place: its cords come down from the yard
  const [my, mh, mw] = [H * 0.72, H * 0.17, H * 0.062]; // the mask's middle, its height, its half breadth
  const yoke = my - mh * 0.95;
  for (const e of [-1, 1]) {
    wood.push(cord(e * mw * 0.7, yard, 0.3, yard - (my + mh * 0.3), 0.07, scaleRgb(MAST, 1.3)));
    wood.push(tube([[e * W * 0.62, yard, 0], [e * W * 0.6, yoke + 0.1, 0]], 0.06, 4, scaleRgb(MAST, 1.3))); // and the yoke's
  }
  wood.push(tint(tileUv(new THREE.BoxGeometry(W * 1.36, 0.3, 0.3).translate(0, yoke, 0), W, 0.3), MAST));
  wood.push(cord(0, my - mh * 0.42, -0.1, my - mh * 0.42 - yoke, 0.1, scaleRgb(MAST, 1.3))); // the mask's foot tied to the yoke
  const sway: Move = { pivot: [0, yard, 0], axis: [1, 0, 0], swing: 0.012, rate: 0.4, phase: p.seed };

  // the Pallid Mask: a long smooth face with no mouth, the eyes two hollows, a brow and nothing else
  const face = new THREE.SphereGeometry(1, 18, 14, 0, Math.PI * 2, 0, Math.PI).scale(mw, mh / 2, mw * 0.42);
  const fp = face.getAttribute('position');
  for (let i = 0; i < fp.count; i++) { // a chin drawn long and narrow, a back cut flat
    const t = fp.getY(i) / (mh / 2);
    const k = t < 0 ? 1 + t * 0.42 : 1 - t * t * 0.12;
    fp.setXYZ(i, fp.getX(i) * k, fp.getY(i), Math.max(fp.getZ(i), -mw * 0.08));
  }
  face.computeVertexNormals();
  const mask: THREE.BufferGeometry[] = [tint(tileUv(face, 2, 2), PALLID).translate(0, my, 0.3)];
  mask.push(tint(tileUv(new THREE.BoxGeometry(mw * 1.5, mh * 0.035, mw * 0.2).translate(0, my + mh * 0.2, 0.3 + mw * 0.36), 1, 1), scaleRgb(PALLID, 0.9)));
  mask.push(tint(tileUv(new THREE.BoxGeometry(mw * 0.14, mh * 0.3, mw * 0.2).translate(0, my + mh * 0.02, 0.3 + mw * 0.38), 1, 1), scaleRgb(PALLID, 0.95)));
  const eyes = [-1, 1].map((e) => tint(new THREE.SphereGeometry(mw * 0.26, 10, 8).scale(1.25, 0.55, 0.4).rotateZ(-e * 0.2).translate(e * mw * 0.44, my + mh * 0.1, 0.3 + mw * 0.33), [0.02, 0.02, 0.03]));
  // the hood about it, and the diadem
  const hood = new THREE.SphereGeometry(1, 16, 12).scale(mw * 1.5, mh * 0.66, mw * 1.2);
  const hp = hood.getAttribute('position');
  for (let i = 0; i < hp.count; i++) if (hp.getZ(i) > 0) hp.setZ(i, hp.getZ(i) * 0.12); // (open to the front, where the mask is)
  hood.computeVertexNormals();
  const cloth: THREE.BufferGeometry[] = [tint(tileUv(hood, 3, 3), scaleRgb(YELLOW, 0.72)).translate(0, my + mh * 0.06, 0)];
  const crown: THREE.BufferGeometry[] = [tint(tileUv(new THREE.TorusGeometry(mw * 1.02, mw * 0.12, 6, 20).rotateX(Math.PI / 2).translate(0, my + mh * 0.5, 0.2), 3, 1), GOLD)];
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    crown.push(tint(tileUv(new THREE.ConeGeometry(mw * 0.13, mh * (k % 2 ? 0.26 : 0.4), 4).translate(Math.cos(a) * mw * 1.02, my + mh * 0.5 + mh * (k % 2 ? 0.13 : 0.2), 0.2 + Math.sin(a) * mw * 1.02), 1, 1), GOLD));
  }
  const out: Piece[] = [
    { mat: 'wood', geo: merged(wood) },
    { mat: 'bone', geo: moving(merged(mask), sway) },
    { mat: 'trim', geo: moving(merged(eyes), sway) },
    { mat: 'cloth', geo: moving(merged(cloth), sway) },
    { mat: 'metal', geo: moving(merged(crown), sway) },
  ];
  // the tatters from the yoke: the middle ones longest, the broadest with the Sign; a sleeve at either end
  const n = 9;
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1) - 0.5;
    const wide = (W * 1.36) / n * (k === 4 ? 1.7 : 1.15);
    const len = (yoke - H * 0.13) * (1 - Math.abs(t) * 0.75) * (0.82 + 0.18 * rnd(p.seed, k));
    const z = (k % 2 ? 0.16 : -0.1) + (k === 4 ? 0.2 : 0);
    const flap: Move = { pivot: [t * W * 1.3, yoke, z], axis: [1, 0, 0.3 * t], swing: 0.05 + 0.04 * rnd(p.seed, 20 + k), rate: 0.4 + 0.3 * rnd(p.seed, 30 + k), phase: k * 1.9 + p.seed };
    out.push({ mat: 'cloth', geo: moving(rag(wide, len, p.seed + k * 5, scaleRgb(YELLOW, 0.66 + 0.34 * rnd(p.seed, 40 + k)), { flare: 0.25, torn: 0.34, fold: 0.16 }).translate(t * W * 1.3, yoke, z), flap) });
    if (k === 4) out.push({ mat: 'cloth', geo: moving(merged(yellowSign(wide * 0.3, [0.16, 0.1, 0.04])).translate(t * W * 1.3, yoke - len * 0.3, z + 0.1), flap) });
  }
  for (const e of [-1, 1]) { // the sleeves: long, narrow, hung from the yard's ends, empty
    const flap: Move = { pivot: [e * W * 0.8, yard, 0.2], axis: [1, 0, 0], swing: 0.07, rate: 0.5, phase: e + p.seed };
    out.push({ mat: 'cloth', geo: moving(rag(W * 0.2, H * 0.52, p.seed + 77 + e, scaleRgb(YELLOW, 0.6), { flare: 0.7, torn: 0.4, fold: 0.2, teeth: 3 }).translate(e * W * 0.8, yard, 0.2), flap) });
  }
  return out;
};

/**
 * One of the twin suns, sinking: a disc `p.h` across, dull at the rim, with a corona of long rays that turns. `v` 1 is the paler twin.
 * It is stood with more than half of it under the horizon.
 */
export const sun: ShapeFn = (p) => {
  const r = p.h / 2;
  const pale = p.set?.v === 1;
  const t = p.set?.tint; // (a sun of another sky in a colour of its own: Yaddith's five)
  const [core, limb]: [Rgb, Rgb] = t ? [[Math.min(1, t[0] * 0.7 + 0.3), Math.min(1, t[1] * 0.7 + 0.3), Math.min(1, t[2] * 0.7 + 0.3)], scaleRgb(t, 0.45)] : pale ? [[0.82, 0.8, 0.9], [0.4, 0.38, 0.56]] : [[0.98, 0.8, 0.46], [0.62, 0.3, 0.1]];
  const disc = new THREE.SphereGeometry(r, 40, 24).scale(1, 1, 0.12);
  const pos = disc.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.hypot(pos.getX(i), pos.getY(i)) / r) ** 2.4;
    col.set([core[0] + (limb[0] - core[0]) * t, core[1] + (limb[1] - core[1]) * t, core[2] + (limb[2] - core[2]) * t], i * 3);
  }
  disc.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const rays: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const len = r * (k % 2 ? 0.34 : 0.62) * (0.8 + 0.4 * rnd(p.seed, k));
    rays.push(tint(tileUv(new THREE.ConeGeometry(r * 0.035, len, 3).scale(1, 1, 0.2).translate(0, r * 1.04 + len / 2, 0).rotateZ(a), 1, 1), scaleRgb(limb, 0.75)));
  }
  return [
    { mat: 'glow', geo: tileUv(disc, 1, 1).translate(0, r, 0) },
    { mat: 'glow', geo: moving(merged(rays).translate(0, r, -r * 0.05), { pivot: [0, r, 0], axis: [0, 0, 1], spin: pale ? -0.03 : 0.022 }) },
  ];
};

/** A black star: blacker than the sky, a pale rim about it so that it is seen, turning. `p.h` across. */
export const blackStar: ShapeFn = (p) => {
  const r = p.h / 2;
  const n = 5 + (p.seed % 3) * 2;
  const turn: Move = { pivot: [0, r, 0], axis: [0, 0, 1], spin: (p.seed % 2 ? 1 : -1) * (0.03 + 0.03 * rnd(p.seed, 1)), phase: p.seed };
  const body = star(n, r, 0.42, r * 0.08, [0.012, 0.012, 0.02]).rotateZ(rnd(p.seed, 2) * 6);
  const rim = star(n, r * 1.13, 0.47, 0.04, [0.42, 0.38, 0.56]).rotateZ(rnd(p.seed, 2) * 6);
  body.computeBoundingBox();
  const lift = -body.boundingBox!.min.y; // (its lowest point on its foot: it is stood aloft by its place)
  return [
    { mat: 'slab', geo: moving(body.translate(0, lift, 0), { ...turn, pivot: [0, lift, 0] }) },
    { mat: 'glow', geo: moving(rim.translate(0, lift, -r * 0.08), { ...turn, pivot: [0, lift, 0] }) },
  ];
};

/** A geometry lit from `a` at its foot to `b` at its head, along +y. */
function fading(g: THREE.BufferGeometry, a: Rgb, b: Rgb): THREE.BufferGeometry {
  const pos = g.getAttribute('position');
  g.computeBoundingBox();
  const [lo, hi] = [g.boundingBox!.min.y, g.boundingBox!.max.y];
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const t = (pos.getY(i) - lo) / (hi - lo); for (let k = 0; k < 3; k++) col[i * 3 + k] = a[k]! + (b[k]! - a[k]!) * t; }
  return g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/**
 * The black sun the way's omen names (2026-12-23): a disc blacker than the sky it hangs in, its limb alight and swollen to one side as an eclipse's is before the end of it, and a ragged corona in
 * two layers that turn against one another. `p.h` across the disc, its face toward +z. (A ring of the lamps' own white stood for it: a hoop, and no sun.)
 */
export const blackSun: ShapeFn = (p) => {
  const r = p.h / 2;
  const WAN: Rgb = [0.92, 0.8, 0.5];
  const DUSK: Rgb = [0.4, 0.24, 0.22];
  const disc = tint(new THREE.SphereGeometry(r, 64, 24).scale(1, 1, 0.06), [0.006, 0.006, 0.01]);
  const limb = new THREE.TorusGeometry(r, 1, 8, 112);
  const pos = limb.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const a = Math.atan2(y, x);
    const swell = (0.5 + 0.5 * Math.cos(a - 2.3)) ** 4; // the side the light comes round
    const tube = r * (0.014 + 0.05 * swell) * (1 + 0.16 * Math.sin(a * 7 + 1) * Math.sin(a * 3));
    const out = Math.hypot(x, y) - r;
    pos.setXYZ(i, Math.cos(a) * (r + out * tube), Math.sin(a) * (r + out * tube), z * tube * 0.5);
    for (let k = 0; k < 3; k++) col[i * 3 + k] = DUSK[k]! + (WAN[k]! - DUSK[k]!) * (0.35 + 0.65 * swell);
  }
  limb.computeVertexNormals();
  limb.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const corona = (n: number, salt: number, reach: number, z: number): THREE.BufferGeometry => merged(Array.from({ length: n }, (_, k) => {
    const len = r * (0.12 + reach * rnd(p.seed + salt, k) ** 2);
    const g = new THREE.ConeGeometry(r * (0.05 + 0.05 * rnd(p.seed + salt, k + 40)), len, 5).scale(1, 1, 0.2).translate(0, r * 0.98 + len / 2, 0);
    return tileUv(fading(g, scaleRgb(WAN, 0.42), [0.05, 0.03, 0.05]), 1, 1).rotateZ(((k + rnd(p.seed + salt, k + 80) * 0.7) / n) * Math.PI * 2).translate(0, 0, z);
  }));
  const turn = (spin: number): Move => ({ pivot: [0, r, 0], axis: [0, 0, 1], spin });
  return [
    { mat: 'glow', geo: merged([tileUv(disc, 1, 1), tileUv(limb, 1, 1)]).translate(0, r, 0) },
    { mat: 'glow', geo: moving(corona(41, 1, 0.75, -r * 0.05).translate(0, r, 0), turn(0.018)) },
    { mat: 'glow', geo: moving(corona(27, 2, 0.45, -r * 0.09).translate(0, r, 0), turn(-0.012)) },
  ];
};

/**
 * The towers of Carcosa: slender, spired, bridged high up, no two of a height, a few slits lit; `v` 1 hangs the moon before them (they
 * "rose behind the moon"). `p.w` the cluster's half breadth, `p.h` its tallest.
 */
export const towers: ShapeFn = (p) => {
  const [W, D, H] = [p.w, p.d, p.h];
  const stone: THREE.BufferGeometry[] = [];
  const lit: THREE.BufferGeometry[] = [];
  const n = 9;
  const tops: [number, number, number, number][] = [];
  for (let k = 0; k < n; k++) {
    const x = ((k + 0.5) / n - 0.5) * W * 1.9 + (rnd(p.seed, k) - 0.5) * W * 0.1;
    const z = (rnd(p.seed, k + 10) - 0.5) * D * 1.4;
    const h = H * (0.38 + 0.62 * rnd(p.seed, k + 20) ** 0.7) * (k === 4 ? 1.02 / (0.38 + 0.62 * rnd(p.seed, k + 20) ** 0.7) : 1);
    const r = Math.max(1.1, W * 0.045 * (0.7 + 0.6 * rnd(p.seed, k + 30)));
    const sides = k % 3 === 0 ? 4 : 8;
    const shaft = h * 0.74;
    stone.push(tint(tileUv(new THREE.CylinderGeometry(r * 0.62, r, shaft, sides, 4).rotateY(rnd(p.seed, k + 40)).translate(x, shaft / 2, z), r * 4, shaft), scaleRgb(BRUISE, 0.7 + 0.3 * rnd(p.seed, k + 50))));
    stone.push(tint(tileUv(new THREE.CylinderGeometry(r * 0.95, r * 0.6, h * 0.035, sides).translate(x, shaft + h * 0.017, z), r * 4, 1), scaleRgb(BRUISE, 1.05))); // a gallery
    if (k % 4 === 1) { // twin horns
      for (const e of [-1, 1]) stone.push(tint(tileUv(new THREE.ConeGeometry(r * 0.3, h * 0.24, 5).translate(x + e * r * 0.5, shaft + h * 0.035 + h * 0.12, z), 1, 2), scaleRgb(BRUISE, 0.9)));
    } else stone.push(tint(tileUv(new THREE.ConeGeometry(r * 0.72, h * 0.225, sides).translate(x, shaft + h * 0.035 + h * 0.1125, z), r * 3, h * 0.2), scaleRgb(BRUISE, 0.86))); // a spire
    for (let i = 0; i < 3; i++) if (rnd(p.seed, k * 7 + i) < 0.6) lit.push(tint(new THREE.BoxGeometry(r * 0.16, h * 0.05, 0.1).translate(x + (i - 1) * r * 0.2, shaft * (0.45 + 0.16 * i), z + r * (0.82 - 0.1 * i)), [0.6, 0.5, 0.26]));
    tops.push([x, shaft * 0.8, z, r]);
  }
  for (let k = 0; k + 1 < n; k += 2) { // a bridge from one to the next, high up, not level
    const [a, b] = [tops[k]!, tops[k + 1]!];
    const y = Math.min(a[1], b[1]) * (0.7 + 0.2 * rnd(p.seed, 60 + k));
    stone.push(tube([[a[0], y, a[2]], [(a[0] + b[0]) / 2, y - 1.2, (a[2] + b[2]) / 2], [b[0], y + 1.5, b[2]]], 0.5, 4, scaleRgb(BRUISE, 0.8)));
  }
  const out: Piece[] = [{ mat: 'stone', geo: merged(stone) }, { mat: 'glow', geo: merged(lit.length ? lit : [tint(new THREE.BoxGeometry(0.1, 0.1, 0.1).translate(0, H * 0.4, D), [0.6, 0.5, 0.26])]) }];
  if (p.set?.v === 1) {
    const mr = H * 0.13;
    const moon = new THREE.SphereGeometry(mr, 28, 18).scale(1, 1, 0.3);
    const pos = moon.getAttribute('position');
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const t = 0.72 + 0.28 * rnd(Math.round(pos.getX(i) * 3) + Math.round(pos.getY(i) * 3) * 17, 3); col.set([PALLID[0] * t * 0.8, PALLID[1] * t * 0.8, PALLID[2] * t * 0.84], i * 3); }
    moon.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.push({ mat: 'glow', geo: tileUv(moon, 1, 1).translate(W * 0.1, H * 0.42, D + mr * 0.6) });
  }
  return out;
};

/** The cloud waves of Hali, breaking along the shore: rows of long pale rolls that rise and sink one after another toward +z, where the shore is. `p.w`, `p.d` the water they lie on. */
export const waves: ShapeFn = (p) => {
  const [W, D] = [p.w, p.d];
  const out: Piece[] = [];
  const rows = 5;
  for (let j = 0; j < rows; j++) {
    const z = D * (0.9 - (j / (rows - 1)) * 1.8);
    const rolls: THREE.BufferGeometry[] = [];
    let x = -W * 0.96;
    for (let k = 0; x < W * 0.9; k++) {
      const len = 5 + 8 * rnd(p.seed + j * 13, k);
      const r = (0.5 + 0.5 * rnd(p.seed + j * 17, k)) * (j === 0 ? 1.35 : 1);
      const g = roughen(new THREE.SphereGeometry(1, 10, 7).scale(len / 2, r, r * 1.5), 0.16, p.seed + j * 31 + k).translate(x + len / 2, r * 0.1, z + (rnd(p.seed + j, k + 40) - 0.5) * 1.4);
      const shade = (j === 0 ? 0.34 : 0.2) + 0.1 * rnd(p.seed + j * 5, k);
      rolls.push(tint(tileUv(g, 2, 1), [shade, shade, shade * 1.14]));
      x += len * (0.8 + 0.5 * rnd(p.seed + j * 7, k + 80));
    }
    out.push({ mat: 'glow', geo: moving(merged(rolls), { pivot: [0, 0, z], bob: 0.3 + (j === 0 ? 0.2 : 0), bobRate: 0.55, phase: j * 0.75 }) });
  }
  return out;
};

export const CARCOSA: Readonly<Record<string, ShapeFn>> = { car_king: king, car_sun: sun, car_blackstar: blackStar, car_blacksun: blackSun, car_towers: towers, car_waves: waves };

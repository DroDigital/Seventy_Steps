/**
 * Yaddith built ("Through the Gates of the Silver Key", VI and VII; 2026-12-12; world/places/zkauba.ts stands these): "the bleached,
 * viscous bholes" that the wizards' spells keep "in their burrows" in "the primal tunnels that honeycombed the planet", one of them
 * risen through the city's floor and rearing over its wall, as it will when Yaddith is "a dead world dominated by triumphant bholes";
 * the "light-wave envelope" of "abnormally toughened metal" in which Zkauba's body crossed the aeons, hooped with the light that carries
 * it and a beam going up from its point; the "cryptical floating cylinders"; the tablets of the wizards' lore, binned close. What moves:
 * the bhole, swaying as it feels for the city; the hoops of light, each on its own axis; the cylinders, turning as they hang. Each in its
 * own frame, front toward +z. Render only.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { tileUv, tint } from '../meshKit';
import { moving, type Move } from '../motion';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import { roughen } from '../propKit';
import type { Piece } from '../propShapes';
import { hoop, merged, rnd, tube, wrongBlock, type V3 } from './placesDKit';
import type { ShapeFn } from './types';

const BLEACHED: Rgb = [0.88, 0.86, 0.78];
const METAL: Rgb = [0.6, 0.63, 0.6];
const DARK_METAL: Rgb = [0.3, 0.33, 0.33];
const LIGHT: Rgb = [0.4, 0.82, 0.6]; // the horror's green, as the place's bolts are
const ICE: Rgb = [0.6, 0.74, 0.9];
const metalOf = (p: Prop, k = 1): Rgb => scaleRgb(p.set?.tint ? mixRgb(METAL, p.set.tint, 0.5) : METAL, k);

/**
 * A bhole risen through the floor: the burst ground about its foot, and the worm, ringed, bleached and viscous, reared `p.h` high and
 * bent over toward +z with its head hung, a round mouth of teeth, slime hanging from it in ropes. It sways from its foot.
 */
export const bhole: ShapeFn = (p) => {
  const [W, H] = [p.w, p.h];
  const n = 44;
  const path: V3[] = [];
  const radii: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    path.push([Math.sin(t * 4.4 + p.seed) * W * 0.3 * t, -1 + (H + 1) * Math.sin(t * Math.PI * 0.69), H * 0.62 * t ** 2.1]);
    const ring = i % 2 ? 1 : 0.9; // its rings
    const lip = t > 0.955 ? 1.16 : 1;
    radii.push(W * (0.5 - 0.15 * t) * ring * lip);
  }
  const body = tube(path, radii, 16, BLEACHED);
  const col = body.getAttribute('color');
  const pos = body.getAttribute('position');
  for (let i = 0; i < pos.count; i++) { // its belly dark with the wet, its rings' furrows shaded
    const k = 0.62 + 0.38 * Math.min(1, Math.max(0, 0.55 + scatterBand(pos.getX(i), pos.getY(i), pos.getZ(i))));
    col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k * 0.98);
  }
  const end = new THREE.Vector3(...path[n - 1]!);
  const dir = end.clone().sub(new THREE.Vector3(...path[n - 2]!)).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const seat = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.applyQuaternion(q).translate(end.x, end.y, end.z);
  const r1 = radii[n - 1]!;
  const teeth: THREE.BufferGeometry[] = [];
  for (const [ring, count, len] of [[0.86, 16, 0.5], [0.6, 11, 0.38], [0.34, 7, 0.26]] as const) {
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + ring;
      teeth.push(seat(tint(tileUv(new THREE.ConeGeometry(r1 * 0.085, r1 * len, 5).translate(0, r1 * len * 0.5 - 0.1, 0).rotateZ(-Math.cos(a) * 0.5 * ring).rotateX(Math.sin(a) * 0.5 * ring).translate(Math.cos(a) * r1 * ring, 0, Math.sin(a) * r1 * ring), 1, 1), [0.95, 0.92, 0.8])));
    }
  }
  const gullet = seat(tint(tileUv(new THREE.CylinderGeometry(r1 * 0.9, r1 * 0.9, 0.2, 16).translate(0, 0.06, 0), 1, 1), [0.1, 0.03, 0.04]));
  const ropes: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 9; k++) { // slime in ropes from its belly and its mouth
    const at = path[Math.round(n * (0.5 + 0.055 * k))] ?? path[n - 1]!;
    const len = 2 + 5 * rnd(p.seed, k);
    const x = at[0] + (rnd(p.seed, k + 10) - 0.5) * W * 0.4;
    ropes.push(tube([[x, at[1] - W * 0.2, at[2]], [x + 0.1, at[1] - W * 0.3 - len * 0.6, at[2] + 0.1], [x, at[1] - W * 0.3 - len, at[2]]], [0.16, 0.07, 0.11], 5, scaleRgb(BLEACHED, 0.9)));
  }
  const sway: Move = { pivot: [0, 0, 0], axis: [1, 0, 0.35], swing: 0.03, rate: 0.26, phase: p.seed };
  // the ground it broke: slabs of the city's floor heaved up about it, and what fell from them
  const ground: THREE.BufferGeometry[] = [];
  const c = metalOf(p, 0.55);
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2 + rnd(p.seed, 20 + k);
    const rr = W * (0.72 + 0.2 * rnd(p.seed, 31 + k));
    const [sw, sh] = [W * (0.3 + 0.2 * rnd(p.seed, 42 + k)), W * (0.35 + 0.5 * rnd(p.seed, 53 + k))];
    ground.push(wrongBlock(sw, sh, W * 0.12, 0, -0.3, 0, scaleRgb(c, 0.8 + 0.4 * rnd(p.seed, 64 + k)), { sz: sh * (0.25 + 0.25 * rnd(p.seed, 75 + k)), twist: 0.2, taper: 0.7 }).rotateY(Math.PI / 2 - a).translate(Math.cos(a) * rr, 0, Math.sin(a) * rr));
  }
  ground.push(tint(tileUv(roughen(new THREE.CylinderGeometry(W * 0.62, W * 1.02, W * 0.22, 14, 1).translate(0, W * 0.1, 0), 0.08, p.seed, [0, 0, 0], true), W * 4, 1), scaleRgb(c, 0.6)));
  return [
    { mat: 'rock', geo: merged(ground) },
    { mat: 'bone', geo: moving(merged([body, ...ropes]), sway) },
    { mat: 'bone', geo: moving(merged(teeth), sway) },
    { mat: 'trim', geo: moving(gullet, sway) },
  ];
};
/** A shade for the worm's skin from where a point is: bands along it, darker under. */
const scatterBand = (x: number, y: number, z: number): number => Math.sin(y * 1.1 + z * 0.9) * 0.2 + Math.sin(x * 2.3 + y * 0.4) * 0.12;

/**
 * The light-wave envelope: a spindle of toughened metal held in three claws on its dais, three hoops of the light that carries it
 * turning about it, each on an axis of its own, and a beam going up from its point. `p.w` the dais's radius, `p.h` the spindle's point.
 */
export const envelope: ShapeFn = (p) => {
  const [W, H] = [p.w, p.h];
  const c = metalOf(p);
  const metal: THREE.BufferGeometry[] = [];
  for (const [r, y0, h, k] of [[1, 0, 0.3, 0.5], [0.84, 0.3, 0.3, 0.62], [0.6, 0.6, 0.35, 0.75]] as const) metal.push(tint(tileUv(new THREE.CylinderGeometry(W * r * 0.94, W * r, h, 6).translate(0, y0 + h / 2, 0), W * 4, 1), scaleRgb(DARK_METAL, k * 2)));
  const [y0, mid, rad] = [1.5, H * 0.46, W * 0.44];
  const profile: [number, number][] = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    profile.push([Math.max(0.001, rad * Math.sin(Math.PI * t ** 0.8) ** 0.75), y0 + (H - y0) * t]);
  }
  metal.push(tint(tileUv(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 20), 3, H / 2), c));
  const bands: THREE.BufferGeometry[] = [];
  for (const t of [0.2, 0.34, 0.5, 0.66]) {
    const r = rad * Math.sin(Math.PI * t ** 0.8) ** 0.75;
    bands.push(tint(tileUv(new THREE.TorusGeometry(r + 0.02, 0.05, 5, 24).rotateX(Math.PI / 2).translate(0, y0 + (H - y0) * t, 0), 2, 1), scaleRgb(DARK_METAL, 0.9)));
  }
  for (let k = 0; k < 3; k++) { // the claws that hold it
    const a = (k / 3) * Math.PI * 2 + 0.5;
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    metal.push(tube([[cx * W * 0.56, 0.9, cz * W * 0.56], [cx * W * 0.66, 2.1, cz * W * 0.66], [cx * rad * 1.3, y0 + (H - y0) * 0.2, cz * rad * 1.3], [cx * rad * 0.82, y0 + (H - y0) * 0.3, cz * rad * 0.82]], [0.2, 0.17, 0.13, 0.07], 6, scaleRgb(DARK_METAL, 1.4)));
  }
  const lit: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 8; k++) { // its ports, lit from within
    const a = (k / 8) * Math.PI * 2;
    const r = rad * Math.sin(Math.PI * 0.42 ** 0.8) ** 0.75;
    lit.push(tint(new THREE.SphereGeometry(0.09, 6, 5).translate(Math.cos(a) * r, y0 + (H - y0) * 0.42, Math.sin(a) * r), LIGHT));
  }
  // the beam from its point: a thread of light going up out of sight
  const beam = new THREE.CylinderGeometry(0.04, 0.2, 70, 6, 8, true).translate(0, H + 35, 0);
  const bp = beam.getAttribute('position');
  const bc = new Float32Array(bp.count * 3);
  for (let i = 0; i < bp.count; i++) { const t = 1 - (bp.getY(i) - H) / 70; bc.set([LIGHT[0] * t, LIGHT[1] * t, LIGHT[2] * t], i * 3); }
  beam.setAttribute('color', new THREE.BufferAttribute(bc, 3));
  lit.push(beam, tint(new THREE.SphereGeometry(0.32, 10, 8).translate(0, H + 0.1, 0), scaleRgb(LIGHT, 1.2)));
  const out: Piece[] = [{ mat: 'metal', geo: merged(metal) }, { mat: 'trim', geo: merged(bands) }, { mat: 'glow', geo: merged(lit) }];
  const centre: V3 = [0, mid + 0.4, 0];
  for (const [k, [r, axis, tip, rate]] of ([[W * 0.98, [1, 0, 0.2], [0, 0, 1], 0.42], [W * 0.84, [0.2, 0, 1], [1, 0, 0], -0.31], [W * 0.7, [0, 1, 0.12], [1, 0, 0], 0.23]] as const).entries()) {
    const g = hoop(r, 0.07, scaleRgb(LIGHT, 1 - k * 0.12), 48, 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...tip).normalize())); // (its plane holds the axis it turns on, so it tumbles)
    out.push({ mat: 'glow', geo: moving(g.translate(centre[0], centre[1], centre[2]), { pivot: centre, axis, spin: rate, phase: k }) });
  }
  return out;
};

/** A band turned about z: its section a rectangle from `r0` to `r1` out and `d` to either side, each of its four faces flat and its corners sharp. */
function band(r0: number, r1: number, d: number, c: Rgb): THREE.BufferGeometry {
  const at: readonly (readonly [number, number])[] = [[r1, -d], [r1, d], [r0, d], [r0, -d], [r1, -d]];
  return merged([0, 1, 2, 3].map((i) => tint(tileUv(new THREE.LatheGeometry([at[i]!, at[i + 1]!].map(([r, y]) => new THREE.Vector2(r, y)), 96).rotateX(Math.PI / 2), 6.28 * r1, Math.max(d * 2, 0.2)), i === 0 || i === 2 ? c : scaleRgb(c, 0.85))));
}

/**
 * The ring of light the envelope stands in (2026-12-23: it was a bare hoop of light of twenty sides, and the envelope's own hoops turned through it): two bands of the
 * toughened metal, a tube of light held between them, twelve clamps astride, their studs lit. `p.w` its radius, `p.h` twice that, `p.d` half its breadth. It stands on
 * edge, its foot sunk in the envelope's step.
 */
export const ringOfLight: ShapeFn = (p) => {
  const [R, D] = [p.w, p.d];
  const c = metalOf(p, 0.8);
  const metal: THREE.BufferGeometry[] = [band(R - 0.16, R, D, c), band(R - 0.5, R - 0.38, D * 0.8, scaleRgb(c, 0.9))];
  const lit: THREE.BufferGeometry[] = [tint(new THREE.TorusGeometry(R - 0.27, 0.085, 10, 120).scale(1, 1, (D * 0.62) / 0.085), LIGHT)];
  for (let k = 0; k < 12; k++) {
    const turn = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.translate(0, R - 0.26, 0).rotateZ((k / 12) * Math.PI * 2 + Math.PI / 12);
    metal.push(turn(tint(tileUv(new THREE.BoxGeometry(0.34, 0.66, D * 2.3), 0.34, 0.66), scaleRgb(DARK_METAL, 1.15))), turn(tint(tileUv(new THREE.BoxGeometry(0.2, 0.42, D * 2.62), 0.2, 0.42), scaleRgb(DARK_METAL, 1.5))));
    for (const side of [-1, 1]) lit.push(turn(tint(new THREE.SphereGeometry(0.05, 12, 8).translate(0, 0, side * D * 1.31), scaleRgb(LIGHT, 0.9))));
  }
  const up = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.translate(0, R, 0);
  return [{ mat: 'metal', geo: up(merged(metal)) }, { mat: 'glow', geo: up(merged(lit)) }];
};

/** A floating cylinder: plain metal, round-ended, a seam of pale light about its middle; it turns on its axis and rides the air. Stood aloft by its place; `v` 1 lies over on its side. */
export const cylinder: ShapeFn = (p) => {
  const [r, H] = [p.w, p.h];
  const c = metalOf(p, 0.95);
  const len = H - r * 2;
  const body: THREE.BufferGeometry[] = [
    tint(tileUv(new THREE.CylinderGeometry(r, r, len, 32, 1).translate(0, 0, 0), r * 6, len), c),
    tint(tileUv(new THREE.SphereGeometry(r, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, len / 2, 0), 2, 1), scaleRgb(c, 0.92)),
    tint(tileUv(new THREE.SphereGeometry(r, 32, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, -len / 2, 0), 2, 1), scaleRgb(c, 0.8)),
  ];
  for (const y of [-len * 0.3, len * 0.3]) body.push(tint(tileUv(new THREE.CylinderGeometry(r * 1.04, r * 1.04, 0.14, 32, 1).translate(0, y, 0), 2, 1), scaleRgb(DARK_METAL, 1.2)));
  const seam = tint(tileUv(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.07, 32, 1, true), 2, 1), ICE);
  const tilt = p.set?.v === 1 ? 1.2 : 0.06 + 0.1 * rnd(p.seed, 1);
  const lift = Math.abs(Math.cos(tilt)) * (H / 2) + Math.abs(Math.sin(tilt)) * r;
  const axis: V3 = [Math.sin(tilt), Math.cos(tilt), 0];
  const move: Move = { pivot: [0, lift, 0], axis, spin: 0.12 + 0.1 * rnd(p.seed, 2), bob: 0.35 + 0.3 * rnd(p.seed, 3), bobRate: 0.4 + 0.2 * rnd(p.seed, 4), phase: p.seed * 1.1 };
  const metal = merged(body).rotateZ(-tilt);
  metal.computeBoundingBox();
  const seat = lift - (metal.boundingBox!.min.y + lift); // (its lowest point on its foot)
  const stand = (g: THREE.BufferGeometry): THREE.BufferGeometry => moving(g.translate(0, seat, 0), { ...move, pivot: [0, seat, 0] });
  return [{ mat: 'metal', geo: stand(metal) }, { mat: 'glow', geo: stand(seam.rotateZ(-tilt)) }];
};

/** A bin of the wizards' tablets: thin leaves of metal stood close in three tiers of a frame, a line of characters lit on one here and there. */
export const tablets: ShapeFn = (p) => {
  const [W, D, H] = [p.w, p.d, p.h];
  const c = metalOf(p, 0.9);
  const frame: THREE.BufferGeometry[] = [];
  const leaves: THREE.BufferGeometry[] = [];
  const lit: THREE.BufferGeometry[] = [];
  for (const e of [-1, 1]) for (const f of [-1, 1]) frame.push(tint(tileUv(new THREE.BoxGeometry(0.12, H - 0.04, 0.12).translate(e * (W - 0.06), (H - 0.04) / 2, f * (D - 0.06)), 0.2, H), scaleRgb(DARK_METAL, 1.3)));
  const tiers = 3;
  for (let t = 0; t < tiers; t++) {
    const y = 0.25 + (t * (H - 0.3)) / tiers;
    frame.push(tint(tileUv(new THREE.BoxGeometry(W * 2 - 0.04, 0.08, D * 2 - 0.04).translate(0, y, 0), W * 2, D * 2), scaleRgb(DARK_METAL, 1.1)));
    const room = (H - 0.3) / tiers - 0.16;
    const count = Math.floor((W * 2 - 0.3) / 0.11);
    for (let k = 0; k < count; k++) {
      if (rnd(p.seed + t * 7, k) < 0.08) continue; // one drawn out, here and there
      const h = room * (0.78 + 0.2 * rnd(p.seed + t * 11, k));
      const x = -W + 0.2 + k * 0.11;
      leaves.push(tint(tileUv(new THREE.BoxGeometry(0.06, h, D * 1.7).translate(x, y + 0.04 + h / 2, 0), 0.1, h), scaleRgb(c, 0.75 + 0.4 * rnd(p.seed + t * 13, k))));
      if (rnd(p.seed + t * 17, k) < 0.14) lit.push(tint(new THREE.BoxGeometry(0.075, h * 0.6, 0.05).translate(x, y + 0.04 + h * 0.55, D * 0.86), scaleRgb(LIGHT, 0.8)));
    }
  }
  frame.push(tint(tileUv(new THREE.BoxGeometry(W * 2.06, 0.12, D * 2.06).translate(0, H - 0.06, 0), W * 2, D * 2), scaleRgb(DARK_METAL, 1.4)));
  const out: Piece[] = [{ mat: 'metal', geo: merged([...frame, ...leaves]) }];
  if (lit.length) out.push({ mat: 'glow', geo: merged(lit) });
  return out;
};

export const YADDITH: Readonly<Record<string, ShapeFn>> = { yad_bhole: bhole, yad_envelope: envelope, yad_ring: ringOfLight, yad_cylinder: cylinder, yad_tablets: tablets };

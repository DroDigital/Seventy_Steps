/**
 * The Elder Things' dead city ("At the Mountains of Madness", 2026-12-12): the foot of one of its towers, "a five-pointed star" in
 * plan, terraced, of the dark cyclopean stone (the hall's builder raises the rest of it into the sky); a cone of the city's, terraced;
 * a table of their five-pointed kind; one of the slain Elder Things as Dyer and Danforth found them by the abyss, "headless", its
 * barrel of a body slimed black where the shoggoth took its head; and a fallen slab of the bas-reliefs, its band of carvings with
 * their dotted cartouches. Each in its own frame, front toward +z. Render only.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { tint } from '../meshKit';
import { ball, bx, dr, fit, hsh, mul, Parts, rod, type Geo } from './wakingBKit';

const SLATE: Rgb = [0.34, 0.36, 0.4]; // the city's dark stone, rimed
const HIDE: Rgb = [0.3, 0.33, 0.28]; // an Elder Thing's leathery grey-green
const SLIME: Rgb = [0.03, 0.035, 0.04]; // the shoggoth's black slime

/** A prism whose plan is a five-pointed star (`r` its points, `ri` its notches), from `y0` to `y1`, its points turned by `turn`. */
type V3 = [number, number, number];

/** A thin sheet over the triangle a, b, c, `t` thick (a membrane). */
function sheet(a: V3, b: V3, c: V3, t: number, col: Rgb): Geo {
  const A = new THREE.Vector3(...a);
  const e1 = new THREE.Vector3(...b).sub(A);
  const L = e1.length();
  e1.normalize();
  const C = new THREE.Vector3(...c).sub(A);
  const n = new THREE.Vector3().crossVectors(e1, C).normalize();
  const e2 = new THREE.Vector3().crossVectors(n, e1);
  const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(L, 0), new THREE.Vector2(C.dot(e1), C.dot(e2))]);
  const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(e1, e2, n).setPosition(A));
  g.computeVertexNormals();
  return tint(g.toNonIndexed(), col);
}

export function star(r: number, ri: number, y0: number, y1: number, c: Rgb, turn = 0, r1 = r, ri1 = ri): Geo {
  const sh = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + turn;
    const q = k % 2 ? ri : r;
    if (k === 0) sh.moveTo(Math.sin(a) * q, Math.cos(a) * q);
    else sh.lineTo(Math.sin(a) * q, Math.cos(a) * q);
  }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2); // (the shape's y becomes −z: a star, its first point toward −z)
  const p = g.getAttribute('position');
  if (r1 !== r || ri1 !== ri) for (let i = 0; i < p.count; i++) { // tapered: its top drawn in toward its axis
    const t = p.getY(i) / (y1 - y0);
    const k = 1 + (r1 / r - 1) * t;
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  g.translate(0, y0, 0);
  g.computeVertexNormals();
  return tint(g.toNonIndexed(), c);
}

/** The foot of a tower: a terraced star of dark stone five metres high, its courses marked, a doorway's dark in one notch. */
function towerFoot(p: Prop, c: Rgb): Piece[] {
  const s = mul(SLATE, 0.9 + 0.2 * hsh(p.seed, 1));
  const out = new Parts();
  out.add('stone', star(2.4, 1.35, 0, 2.6, s), star(2.2, 1.25, 2.56, 2.9, mul(s, 1.15), Math.PI / 5), star(2.05, 1.15, 2.86, 5, mul(s, 0.95), 0, 1.95, 1.1)); // (each terrace sunk a little into the one below: no two faces in one plane)
  for (let k = 0; k < 5; k++) { // the courses' joints round each point
    const a = (k / 5) * Math.PI * 2;
    out.add('stone', bx(0.04, 2.5, 0.04, Math.sin(a) * 2.38, 0.05, -Math.cos(a) * 2.38, mul(s, 0.6)));
  }
  void c;
  return fit(out.done(), p.w / 2.4, p.h / 5, p.d / 2.4);
}

/** A cone of the city's: three terraces of drum, a cone over them, its stone pitted, rime on its ledges. */
function cone(p: Prop): Piece[] {
  const s = mul(SLATE, 0.95 + 0.15 * hsh(p.seed, 2));
  const rime: Rgb = [0.78, 0.82, 0.88];
  const out = new Parts();
  out.add('stone', dr(1.5, 1.42, 1.4, 0, 0, 0, s, 10), dr(1.2, 1.12, 1.24, 0, 1.36, 0, mul(s, 1.05), 10), dr(0.9, 0.82, 1.04, 0, 2.56, 0, s, 10), dr(0.7, 0.04, 1.44, 0, 3.56, 0, mul(s, 1.1), 10));
  out.add('stone', dr(1.45, 1.21, 0.06, 0, 1.37, 0, rime, 10), dr(1.15, 0.91, 0.06, 0, 2.57, 0, rime, 10), dr(0.85, 0.71, 0.06, 0, 3.57, 0, rime, 10)); // the rime on each ledge
  return fit(out.done(), p.w / 1.5, p.h / 5, p.d / 1.5);
}

/** A table of their kind: a five-pointed slab on a fluted foot, a little higher than a man's waist (they stood eight feet). */
function table(p: Prop): Piece[] {
  const s = mul(SLATE, 1.05);
  const out = new Parts();
  out.add('stone', star(0.7, 0.4, 0, 0.12, mul(s, 0.9)), dr(0.36, 0.3, 1.04, 0, 0.1, 0, s, 5), star(1.2, 0.62, 1.12, 1.28, mul(s, 1.15)));
  for (let k = 0; k < 5; k++) { // a dotted cartouche cut on each point's top
    const a = (k / 5) * Math.PI * 2;
    for (let d = 0; d < 3; d++) out.add('stone', ball(0.03, Math.sin(a) * (0.55 + d * 0.13), 1.29, -Math.cos(a) * (0.55 + d * 0.13), mul(s, 0.55), 0.5, 0));
  }
  return fit(out.done(), p.w / 1.2, p.h / 1.3, p.d / 1.2);
}

/** One of the Elder Things slain by the abyss: the barrel of its body lying on its side, five ridges, its membranous wings half spread, the starfish of its feet, and where its head was a stump in a pool of the shoggoth's slime. */
function body(p: Prop): Piece[] {
  const out = new Parts();
  const hide = mul(HIDE, 0.85 + 0.25 * hsh(p.seed, 3));
  const barrel = dr(0.42, 0.42, 1.8, 0, -0.9, 0, hide, 10).scale(1, 1, 1);
  for (let k = 0; k < 5; k++) out.add('cloth', rod([Math.sin((k / 5) * Math.PI * 2) * 0.43, -0.85, Math.cos((k / 5) * Math.PI * 2) * 0.43], [Math.sin((k / 5) * Math.PI * 2) * 0.43, 0.85, Math.cos((k / 5) * Math.PI * 2) * 0.43], 0.05, mul(hide, 0.8), 5).rotateZ(Math.PI / 2).translate(0, 0.42, 0)); // its five ridges
  out.add('cloth', barrel.rotateZ(Math.PI / 2).translate(0, 0.42, 0)); // the body, lying along x
  out.add('cloth', dr(0.32, 0.24, 0.34, 0, 0, 0, mul(hide, 1.1), 10).rotateZ(Math.PI / 2).translate(-0.86, 0.42, 0)); // the neck's stump
  out.add('cloth', dr(0.2, 0.2, 0.05, 0, 0, 0, [0.12, 0.05, 0.05], 10).rotateZ(Math.PI / 2).translate(-1.18, 0.42, 0)); // the wound
  for (let k = 0; k < 5; k++) { // the starfish of its feet at the other end, its arms lying out over the stone
    const a = (k / 5) * Math.PI * 2 + 0.3;
    out.add('cloth', rod([0.95, 0.42, 0], [1.05 + Math.abs(Math.cos(a)) * 0.3, 0.42 + Math.sin(a) * 0.5, Math.cos(a) * 0.5], 0.07, mul(hide, 0.95), 5));
  }
  for (const e of [-1, 1]) { // a wing, its ribs and the membrane between, half spread over the floor
    const [a, b, tip]: V3[] = [[-0.4, 0.62, e * 0.3], [0.4, 0.6, e * 0.3], [0.2, 0.06, e * 1.5]];
    out.add('cloth', rod(a, tip, 0.03, mul(hide, 0.7), 4), rod(b, tip, 0.03, mul(hide, 0.7), 4));
    out.add('cloth', sheet(a, b, tip, 0.012, mul(hide, 0.55)));
  }
  out.add('metal', dr(1, 1, 0.03, -1.6, 0, 0.1, SLIME, 14).scale(1, 1, 0.7), dr(0.5, 0.5, 0.045, -2.3, 0, -0.3, SLIME, 12)); // the slime pooled where its head was, glistening
  return fit(out.done(), p.w / 1.3, p.h / 0.9, p.d / 0.7);
}

/** A slab of the bas-reliefs fallen out of a wall and stood where it came down: its band of carving, figures of the Elder Things in it between dotted cartouches, a border of arabesque. Front +z. */
function slab(p: Prop): Piece[] {
  const s = mul(SLATE, 1.1);
  const out = new Parts();
  out.add('stone', bx(2.4, 1.8, 0.4, 0, 0, 0, s));
  const lean = (g: Geo): Geo => g;
  out.add('stone', lean(bx(2.3, 0.1, 0.06, 0, 1.55, 0.22, mul(s, 1.15))), lean(bx(2.3, 0.1, 0.06, 0, 0.15, 0.22, mul(s, 1.15)))); // the band's borders
  for (let k = 0; k < 4; k++) {
    const x = -0.85 + k * 0.57;
    if (k % 2) for (let d = 0; d < 5; d++) out.add('stone', lean(ball(0.035, x + (d % 2 ? 0.08 : -0.08), 0.55 + d * 0.15, 0.22, mul(s, 0.6), 0.6, 0))); // a cartouche's dots
    else out.add('stone', lean(star(0.22, 0.1, 0, 0.05, mul(s, 1.25)).rotateX(Math.PI / 2).translate(x, 0.95, 0.2)), lean(bx(0.18, 0.55, 0.05, x, 0.3, 0.22, mul(s, 1.2)))); // an Elder Thing: its star of a head over its barrel
  }
  return fit(out.done(), p.w / 1.2, p.h / 1.8, p.d / 0.2);
}

export const EC_SHAPES = { ec_tower: towerFoot, ec_cone: cone, ec_table: table, ec_body: body, ec_slab: slab };

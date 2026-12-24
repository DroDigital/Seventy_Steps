/**
 * The Black Pharaoh's hall's own pieces (2026-12-12; world/places/nyarlathotep.ts stands them, data/lore/kitsPlacesE.ts sizes them). From
 * The Dream-Quest of Unknown Kadath: "two columns of giant black slaves with loin-cloths of iridescent silk", "upon their heads were strapped
 * vast helmet-like torches of glittering metal", in their right hands "crystal wands", in their left "long, thin silver trumpets which they
 * blew in turn"; and down the lane between them "a tall, slim figure with the young face of an antique Pharaoh, gay with prismatic robes and
 * crowned with a golden pshent that glowed with inherent light". So: the slave, a giant of black flesh in his silk, his helmet a bowl of fire,
 * his trumpet raised to his lips and lowered again on his own beat, so that down the column they blow in turn; and the Pharaoh, stood
 * colossal in the gate of his temple, slim in robes banded in every colour of a film of oil, arms crossed with crook and flail, a broad
 * collar of gold and blue, a young face, and on his head the double crown, the white within the red, its cobra rearing, all of it of gold
 * that gives its own light. Render only.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { bowlFire } from '../fireSpot';
import { insideOut, tileUv, tint } from '../meshKit';
import { moving } from '../motion';
import type { Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { merged, sheen, sweep, type P3 } from './placesEKit';

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const GOLD: Rgb = [0.86, 0.66, 0.3];
const SILVER: Rgb = [0.8, 0.82, 0.88];
const tube = (a: P3, b: P3, r0: number, r1: number, c: Rgb, sides = 10): THREE.BufferGeometry => sweep([a, b], (t) => r0 + (r1 - r0) * t, sides, () => c);
const ball = (r: number, x: number, y: number, z: number, c: Rgb, sx = 1, sy = 1, sz = 1, seg = 12): THREE.BufferGeometry => tint(tileUv(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 3)).scale(sx, sy, sz).translate(x, y, z), r * 4, r * 4), c);
const boxAt = (w: number, h: number, d: number, x: number, y: number, z: number, c: Rgb): THREE.BufferGeometry => tint(tileUv(new THREE.BoxGeometry(w, h, d).translate(x, y, z), Math.max(w, d), h), c);
function paintBy(g: THREE.BufferGeometry, fn: (p: THREE.Vector3) => Rgb): THREE.BufferGeometry {
  const geo = g.index ? g.toNonIndexed() : g;
  const pos = geo.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) col.set(fn(v.fromBufferAttribute(pos, i)), i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/**
 * A giant black slave of the column, `p.h` tall, facing +z: legs apart, loin-cloth of iridescent silk at a belt of gold, a black torso and
 * head, a helmet of glittering metal strapped on with a bowl of fire over it (lit), a wand of crystal upright in his right hand, and in his
 * left a long thin trumpet of silver at his lips; the left arm and the trumpet rise and fall about his shoulder on a beat of his own.
 */
export function nyaSlave(p: Prop): Piece[] {
  const u = p.h / 8.6; // a head's height
  const FLESH: Rgb = p.set?.tint ?? [0.075, 0.065, 0.07];
  const sheenFlesh = (y: number): Rgb => mix(FLESH, [0.2, 0.17, 0.16], 0.1 + 0.08 * Math.sin(y * 3));
  const flesh: THREE.BufferGeometry[] = [];
  for (const x of [-1, 1]) {
    flesh.push(tube([x * 0.42 * u, 4.1 * u, 0], [x * 0.5 * u, 2.2 * u, 0.06 * u], 0.36 * u, 0.26 * u, sheenFlesh(3)), tube([x * 0.5 * u, 2.2 * u, 0.06 * u], [x * 0.55 * u, 0.35 * u, -0.04 * u], 0.25 * u, 0.15 * u, sheenFlesh(1)));
    flesh.push(ball(0.27 * u, x * 0.5 * u, 2.2 * u, 0.06 * u, sheenFlesh(2)), boxAt(0.36 * u, 0.24 * u, 0.8 * u, x * 0.56 * u, 0.12 * u, 0.16 * u, sheenFlesh(0)));
  }
  // the torso: hips to shoulders, broad, and the neck and head
  flesh.push(paintBy(new THREE.CylinderGeometry(0.95 * u, 0.62 * u, 2.5 * u, 14, 3).scale(1, 1, 0.62).translate(0, 5.25 * u, 0), (q) => sheenFlesh(q.y + q.x)));
  flesh.push(ball(0.72 * u, 0, 4.15 * u, 0, sheenFlesh(4), 1, 0.55, 0.7), ball(0.5 * u, -0.42 * u, 6.35 * u, 0, sheenFlesh(6), 1, 0.7, 0.9), ball(0.5 * u, 0.42 * u, 6.35 * u, 0, sheenFlesh(6), 1, 0.7, 0.9));
  flesh.push(tube([0, 6.4 * u, 0], [0, 7.1 * u, 0.05 * u], 0.24 * u, 0.22 * u, sheenFlesh(7)), ball(0.42 * u, 0, 7.45 * u, 0.08 * u, sheenFlesh(7), 0.9, 1.15, 1));
  // the right arm hangs, the forearm brought forward to hold the wand upright
  const rS: P3 = [-1.0 * u, 6.35 * u, 0];
  const rE: P3 = [-1.15 * u, 4.95 * u, 0.1 * u];
  const rH: P3 = [-1.05 * u, 4.6 * u, 1.05 * u];
  flesh.push(tube(rS, rE, 0.24 * u, 0.2 * u, sheenFlesh(5)), tube(rE, rH, 0.2 * u, 0.16 * u, sheenFlesh(5)), ball(0.2 * u, rH[0], rH[1], rH[2], sheenFlesh(5)));
  // the silk: a front and a back fall from the belt, banded in the film's colours, and the belt of gold
  const silk: THREE.BufferGeometry[] = [];
  for (const z of [1, -1]) {
    const fall = new THREE.PlaneGeometry(1.1 * u, 1.6 * u, 1, 6).translate(0, 3.55 * u, 0);
    if (z < 0) fall.rotateY(Math.PI); // (the back's faces the back)
    const pos = fall.getAttribute('position');
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); pos.setZ(i, z * (0.5 * u + (4.3 * u - y) * 0.12)); pos.setX(i, pos.getX(i) * (1 + (4.3 * u - y) * 0.06)); }
    fall.computeVertexNormals();
    silk.push(paintBy(fall, (q) => sheen(q.y * 0.35 + z * 0.2, 0.62, 0.55)));
  }
  const metal: THREE.BufferGeometry[] = [paintBy(new THREE.CylinderGeometry(0.72 * u, 0.7 * u, 0.24 * u, 16).scale(1, 1, 0.7).translate(0, 4.35 * u, 0), () => GOLD)];
  // the helmet of glittering metal and its bowl of fire, strapped under the chin
  metal.push(ball(0.47 * u, 0, 7.62 * u, 0.06 * u, GOLD, 1, 0.8, 1.05), tube([0, 7.95 * u, 0.04 * u], [0, 8.25 * u, 0.04 * u], 0.12 * u, 0.12 * u, mix(GOLD, [0.3, 0.24, 0.12], 0.3)));
  metal.push(paintBy(new THREE.LatheGeometry([[0.1, 0], [0.42, 0.06], [0.62, 0.32], [0.66, 0.42], [0.6, 0.44]].map(([r, y]) => new THREE.Vector2(r * u, y * u)), 16).translate(0, 8.22 * u, 0.04 * u), (q) => mix(GOLD, [1, 0.88, 0.6], 0.3 + 0.3 * Math.sin(Math.atan2(q.z, q.x) * 8))));
  metal.push(paintBy(new THREE.LatheGeometry([[0.6, 0.44], [0.55, 0.38], [0.1, 0.12]].map(([r, y]) => new THREE.Vector2(r * u, y * u)), 16).translate(0, 8.22 * u, 0.04 * u), () => [0.2, 0.12, 0.06])); // (the bowl's inside, black with burning)
  for (const x of [-1, 1]) metal.push(tube([x * 0.42 * u, 7.5 * u, 0.12 * u], [x * 0.3 * u, 7.05 * u, 0.3 * u], 0.035 * u, 0.035 * u, mix(GOLD, [0.2, 0.15, 0.08], 0.4), 6)); // the straps
  // the wand of crystal: upright in the right hand, a point at each end
  const wand = [paintBy(new THREE.CylinderGeometry(0.06 * u, 0.06 * u, 2.1 * u, 6).translate(rH[0], rH[1] + 0.35 * u, rH[2]), (q) => mix([0.55, 0.62, 0.72], [0.9, 0.94, 1], 0.5 + 0.5 * Math.sin(q.y * 4))),
    paintBy(new THREE.OctahedronGeometry(0.2 * u, 0).scale(1, 1.8, 1).translate(rH[0], rH[1] + 1.55 * u, rH[2]), () => [0.85, 0.9, 1])];
  // the left arm: shoulder to elbow out and forward, forearm up to the mouth; the trumpet from the lips forward and up, its bell flared
  const lS: P3 = [1.0 * u, 6.35 * u, 0];
  const lE: P3 = [1.25 * u, 5.55 * u, 0.85 * u];
  const lH: P3 = [0.3 * u, 7.05 * u, 0.62 * u];
  const arm = [tube(lS, lE, 0.24 * u, 0.2 * u, sheenFlesh(5)), tube(lE, lH, 0.2 * u, 0.16 * u, sheenFlesh(5)), ball(0.2 * u, lE[0], lE[1], lE[2], sheenFlesh(5)), ball(0.19 * u, lH[0], lH[1], lH[2], sheenFlesh(5))];
  const lips: P3 = [0.05 * u, 7.25 * u, 0.48 * u];
  const dir = new THREE.Vector3(0.05, 0.42, 1).normalize();
  const len = 3.3 * u;
  const bellAt: P3 = [lips[0] + dir.x * len, lips[1] + dir.y * len, lips[2] + dir.z * len];
  const horn = [sweep(Array.from({ length: 16 }, (_, i) => { const t = i / 15; return [lips[0] + dir.x * len * t, lips[1] + dir.y * len * t, lips[2] + dir.z * len * t] as const; }), (t) => 0.045 * u + 0.5 * u * Math.max(0, (t - 0.72) / 0.28) ** 2.4, 12, (t) => mix(SILVER, [1, 1, 1], 0.3 * t))];
  horn.push(paintBy(new THREE.TorusGeometry(0.54 * u, 0.04 * u, 6, 20).lookAt(dir).translate(bellAt[0], bellAt[1], bellAt[2]), () => SILVER));
  const blow = { pivot: lS, axis: [1, 0, 0] as const, swing: 0.2, rate: 0.55 + (p.seed % 5) * 0.06, phase: (p.seed % 8) * 0.8 };
  return [
    { mat: 'stone', geo: merged(flesh) },
    { mat: 'cloth', geo: merged(silk) },
    { mat: 'metal', geo: merged(metal) },
    { mat: 'glow', geo: merged(wand) },
    { mat: 'stone', geo: moving(merged(arm), blow) },
    { mat: 'metal', geo: moving(merged(horn), blow) },
    { mat: 'glow', ...bowlFire(p.set?.lit ?? 'torch', [0, 8.63 * u, 0.04 * u], 0.52 * u) }, // (the bowl on his helmet full of fire: it was one torch's flame over the middle of it)
  ];
}

/**
 * The Pharaoh, stood colossal in his temple's gate, `p.h` tall to the crown's knob, on a plinth of onyx: slim, in robes banded in every
 * colour of a film of oil and pleated, arms crossed on the breast with crook and flail, a broad collar of gold and lapis, the young face of an
 * antique Pharaoh with the plaited beard, and the pshent: the red crown's band and tall back, its curl, the white crown rising within it, the
 * cobra rearing at the brow, all of gold that glows of itself; a warm light on him from it.
 */
export function nyaPharaoh(p: Prop): Piece[] {
  const H = p.h;
  const plinth = H * 0.05;
  const u = (H - plinth) / 9.3; // a head's height: slim, nine heads to the crown's top
  const y0 = plinth;
  const stone: THREE.BufferGeometry[] = [boxAt(2.4 * u, plinth, 1.9 * u, 0, plinth / 2, 0, [0.07, 0.07, 0.09]), boxAt(2.55 * u, plinth * 0.3, 2.05 * u, 0, plinth * 0.15, 0, [0.05, 0.05, 0.07])];
  // the robe: a lathe, flattened front to back, its bands the film's colours, its pleats every other column darker
  const prof: [number, number][] = [[1.05, 0], [1.12, 0.4], [0.98, 2.2], [0.82, 3.6], [0.74, 4.3], [0.86, 5.4], [1.08, 6.1], [1.12, 6.35], [0.5, 6.7], [0.32, 6.85]];
  const robe = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * u, y0 + y * u)), 32).scale(1, 1, 0.62);
  const robeGeo = paintBy(robe, (q) => { const a = Math.atan2(q.z, q.x); const pleat = Math.cos(a * 16) > 0 ? 1 : 0.78; const c = sheen((q.y - y0) / u * 0.26 + 0.1 * Math.sin(a * 2), 0.74, 0.7); return [c[0] * pleat, c[1] * pleat, c[2] * pleat]; });
  // the arms crossed on the breast: upper arms down the sides, forearms across to the opposite shoulder, in the robe's sleeves
  const cloth: THREE.BufferGeometry[] = [robeGeo];
  const sleeve = (y: number): Rgb => sheen(y * 0.26 + 0.4, 0.7, 0.66);
  for (const x of [-1, 1]) {
    const S: P3 = [x * 1.05 * u, y0 + 6.2 * u, 0];
    const E: P3 = [x * 1.0 * u, y0 + 4.6 * u, 0.45 * u];
    const W: P3 = [-x * 0.5 * u, y0 + 5.7 * u + (x > 0 ? 0.25 * u : 0), 0.82 * u];
    cloth.push(tube(S, E, 0.34 * u, 0.3 * u, sleeve(5.4)), tube(E, W, 0.3 * u, 0.24 * u, sleeve(5)), ball(0.3 * u, E[0], E[1], E[2], sleeve(4.6)));
  }
  const SKIN: Rgb = p.set?.tint ?? [0.34, 0.25, 0.18];
  const skin: THREE.BufferGeometry[] = [];
  for (const x of [-1, 1]) skin.push(ball(0.24 * u, -x * 0.5 * u, y0 + 5.7 * u + (x > 0 ? 0.25 * u : 0), 0.9 * u, SKIN, 0.9, 1, 1.1));
  // the neck and the young face: a head a little long, its brow, the nose, the lips full and calm, the chin, the ears, the plaited beard
  const hy = y0 + 7.45 * u;
  skin.push(tube([0, y0 + 6.7 * u, 0], [0, y0 + 7.1 * u, 0.04 * u], 0.3 * u, 0.28 * u, SKIN), ball(0.42 * u, 0, hy, 0.04 * u, SKIN, 0.92, 1.18, 1.02, 18));
  skin.push(boxAt(0.12 * u, 0.36 * u, 0.2 * u, 0, hy - 0.02 * u, 0.44 * u, mix(SKIN, [0.5, 0.38, 0.28], 0.2)).rotateX(-0.12)); // the nose
  skin.push(ball(0.15 * u, 0, hy - 0.3 * u, 0.39 * u, mix(SKIN, [0.25, 0.12, 0.1], 0.3), 1.2, 0.4, 0.5), ball(0.12 * u, 0, hy - 0.42 * u, 0.36 * u, mix(SKIN, [0.25, 0.12, 0.1], 0.2), 1.1, 0.4, 0.5)); // the lips
  skin.push(boxAt(0.62 * u, 0.06 * u, 0.12 * u, 0, hy + 0.2 * u, 0.4 * u, mix(SKIN, [0, 0, 0], 0.2))); // the brow
  for (const x of [-1, 1]) skin.push(ball(0.09 * u, x * 0.42 * u, hy, 0, SKIN, 0.5, 1.2, 0.8));
  const beard = [tube([0, hy - 0.52 * u, 0.3 * u], [0, hy - 1.15 * u, 0.36 * u], 0.1 * u, 0.12 * u, mix(GOLD, [0.1, 0.12, 0.3], 0.55), 8)];
  for (let k = 0; k < 5; k++) beard.push(tube([0, hy - (0.6 + k * 0.12) * u, 0.33 * u], [0, hy - (0.64 + k * 0.12) * u, 0.33 * u], 0.125 * u, 0.125 * u, GOLD, 8));
  const eyes = [ball(0.07 * u, -0.17 * u, hy + 0.06 * u, 0.4 * u, [0.04, 0.04, 0.06], 1.6, 0.6, 0.5), ball(0.07 * u, 0.17 * u, hy + 0.06 * u, 0.4 * u, [0.04, 0.04, 0.06], 1.6, 0.6, 0.5)];
  // the broad collar of gold and lapis, rows about the neck on the shoulders
  const metal: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) metal.push(paintBy(new THREE.TorusGeometry((0.5 + k * 0.17) * u, 0.07 * u, 6, 28).rotateX(Math.PI / 2).scale(1, 1, 0.62).translate(0, y0 + (6.72 - k * 0.07) * u, 0), () => (k % 2 ? [0.14, 0.18, 0.42] : GOLD)));
  // the crook and the flail, each held in a crossed hand
  const crook: P3[] = [[0.5 * u, y0 + 4.9 * u, 1.0 * u], [0.5 * u, y0 + 6.9 * u, 0.92 * u], [0.58 * u, y0 + 7.2 * u, 0.9 * u], [0.78 * u, y0 + 7.25 * u, 0.9 * u], [0.9 * u, y0 + 7.0 * u, 0.9 * u]];
  metal.push(sweep(crook, () => 0.07 * u, 8, (t) => (Math.floor(t * 18) % 2 ? GOLD : [0.12, 0.16, 0.38])));
  metal.push(tube([-0.5 * u, y0 + 5.5 * u, 1.0 * u], [-0.62 * u, y0 + 7.1 * u, 0.95 * u], 0.06 * u, 0.06 * u, GOLD, 8));
  for (let k = 0; k < 3; k++) metal.push(sweep([[-0.62 * u, y0 + 7.1 * u, 0.95 * u], [-0.85 * u - k * 0.12 * u, y0 + 6.7 * u, 1.05 * u], [-0.95 * u - k * 0.14 * u, y0 + 6.1 * u, 1.1 * u]], () => 0.045 * u, 6, (t) => (Math.floor(t * 6) % 2 ? GOLD : [0.12, 0.16, 0.38])));
  // the pshent, glowing: the red crown (a band about the brow and the tall back), its curl, the white crown within, the cobra at the brow
  const RED_GOLD: Rgb = [0.86, 0.56, 0.24];
  const WHITE_GOLD: Rgb = [1, 0.86, 0.52];
  const cy = hy + 0.38 * u;
  const crown: THREE.BufferGeometry[] = [];
  crown.push(paintBy(new THREE.CylinderGeometry(0.5 * u, 0.47 * u, 0.62 * u, 24, 1, true).translate(0, cy + 0.31 * u, 0), (q) => mix(RED_GOLD, WHITE_GOLD, 0.15 + 0.15 * Math.sin(q.y * 8))));
  crown.push(insideOut(paintBy(new THREE.CylinderGeometry(0.49 * u, 0.46 * u, 0.62 * u, 24, 1, true).translate(0, cy + 0.31 * u, 0), () => mix(RED_GOLD, [0.2, 0.1, 0.04], 0.6))).scale(0.97, 1, 0.97)); // (its inside)
  crown.push(boxAt(0.5 * u, 1.35 * u, 0.12 * u, 0, cy + 0.95 * u, -0.42 * u, RED_GOLD).rotateX(-0.05)); // its tall back
  crown.push(sweep(Array.from({ length: 30 }, (_, i) => { const t = i / 29; const a = t * Math.PI * 2.4; const r = 0.32 * u * (1 - t * 0.6); return [0, cy + 0.62 * u + t * 0.4 * u + Math.sin(a) * r * 0.6, 0.5 * u + t * 0.32 * u + Math.cos(a) * r * 0.25] as const; }), (t) => 0.035 * u * (1 - t * 0.5), 6, () => RED_GOLD)); // the curl
  crown.push(paintBy(new THREE.LatheGeometry([[0.4, 0], [0.42, 0.4], [0.36, 1.0], [0.27, 1.5], [0.2, 1.8], [0.18, 1.95], [0.1, 2.05], [0.001, 2.1]].map(([r, y]) => new THREE.Vector2(r * u, cy + 0.55 * u + y * u)), 20), (q) => mix(WHITE_GOLD, [1, 0.95, 0.75], 0.2 + 0.25 * Math.sin(q.y * 3)))); // the white crown
  crown.push(ball(0.13 * u, 0, cy + 2.62 * u, 0, WHITE_GOLD)); // its knob
  const cobra: P3[] = [[0, cy + 0.05 * u, 0.48 * u], [0, cy + 0.25 * u, 0.56 * u], [0, cy + 0.42 * u, 0.6 * u], [0, cy + 0.52 * u, 0.62 * u]];
  crown.push(sweep(cobra, (t) => 0.05 * u + 0.06 * u * Math.sin(Math.PI * t), 8, () => RED_GOLD), ball(0.14 * u, 0, cy + 0.42 * u, 0.6 * u, RED_GOLD, 1.2, 1.1, 0.35), ball(0.05 * u, 0, cy + 0.56 * u, 0.64 * u, WHITE_GOLD));
  return [
    { mat: 'stone', geo: merged(stone) },
    { mat: 'cloth', geo: merged(cloth) },
    { mat: 'stone', geo: merged([...skin, ...beard.slice(0, 1)]) },
    { mat: 'metal', geo: merged([...metal, ...beard.slice(1)]) },
    { mat: 'trim', geo: merged(eyes) },
    { mat: 'glow', geo: merged(crown) },
    { mat: 'glow', light: 'lamp', at: [0, cy + 1.2 * u, 0.4 * u], flame: 0, halo: 2.6 * u, haloGain: 0.55 }, // the crown's own light: no flame
  ];
}

/**
 * The lake of Ib's own pieces ("The Doom That Came to Sarnath"; 2026-12-12; world/places/bokrug.ts stands them): the beings of Ib as
 * the tale has them on the night of the doom, "green voiceless things with bulging eyes, pouting, flabby lips, and curious ears; things
 * which danced horribly, bearing in their paws golden platters set with rubies and diamonds containing uncouth flames", each standing in
 * the lake and swaying; and the altar of chrysolite in Sarnath's high temple on which Taran-Ish scrawled the sign of DOOM, its stone
 * alight and turning. In each piece's own frame, feet at the origin, front toward +z. Render only: geometry.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { loft } from '../bodyKit';
import { tileUv, tint } from '../meshKit';
import { moving, type Move } from '../motion';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { stem } from '../propKit';
import { block, glowOf } from '../workKit';
import { ball, blade, fuse, GOLD, IB_GREEN, rnd } from './kitPlacesC';

/** A being of Ib: `p.h` tall, by its seed stouter or leaner; `v` 1 rocks from foot to foot, else it turns about where it stands. `lit`: its flame lights the water. */
export function ibBeing(p: Prop): Piece[] {
  const k = p.h / 2.2;
  const fat = 0.9 + rnd(p.seed, 1) * 0.3;
  const skin = scaleRgb(p.set?.tint ? mixRgb(IB_GREEN, p.set.tint, 0.5) : IB_GREEN, 0.95 + rnd(p.seed, 2) * 0.3);
  const c = (x: number): Rgb => scaleRgb(skin, x);
  const body: THREE.BufferGeometry[] = [];
  body.push(loft([
    { y: 0, rx: 0.4 * fat, rz: 0.34 * fat }, { y: 0.45, rx: 0.56 * fat, rz: 0.5 * fat }, { y: 0.9, rx: 0.6 * fat, rz: 0.58 * fat, z: 0.04 }, { y: 1.3, rx: 0.47, rz: 0.42 },
    { y: 1.58, rx: 0.36, rz: 0.31 }, { y: 1.74, rx: 0.47, rz: 0.4, z: 0.03 }, { y: 1.95, rx: 0.52, rz: 0.42, z: 0.05 }, { y: 2.1, rx: 0.38, rz: 0.32, z: 0.03 }, { y: 2.2, rx: 0.14, rz: 0.12 },
  ], c(1), 10, 2.2));
  body.push(tint(tileUv(new THREE.TorusGeometry(0.13, 0.065, 6, 10).scale(1.25, 0.8, 1), 1, 1), c(0.72)).translate(0, 1.83, 0.42)); // the pouting, flabby lips
  for (const s of [-1, 1]) {
    body.push(ball(0.2, s * 0.3, 1.2, 0.4, c(0.86), [1, 1.2, 0.8], 1)); // the folds of its breast
    // the curious ears: three webbed spines to a side
    for (let i = 0; i < 3; i++) body.push(blade([s * 0.46, 2.0 - i * 0.04, 0], [s * (0.86 - i * 0.06), 2.36 - i * 0.26, -0.12 - i * 0.05], 0.2, 0.03, [0, 0.4, 1], c(0.9), c(0.6)));
    // the arms, long, bent at the elbow, the paws under the platter's rim
    body.push(stem([s * 0.44, 1.5, 0.08], [s * 0.56, 1.1, 0.42], 0.1, 0.085, 6, c(0.92)), stem([s * 0.56, 1.1, 0.42], [s * 0.26, 1.24, 0.8], 0.085, 0.07, 6, c(0.96)), ball(0.1, s * 0.25, 1.25, 0.84, c(1), [1.3, 0.6, 1], 1));
  }
  const dish: THREE.BufferGeometry[] = [tint(tileUv(new THREE.CylinderGeometry(0.36, 0.2, 0.07, 12), 1, 1), GOLD).translate(0, 1.33, 0.9), tint(tileUv(new THREE.TorusGeometry(0.36, 0.025, 4, 12).rotateX(Math.PI / 2), 1, 1), scaleRgb(GOLD, 0.8)).translate(0, 1.37, 0.9)];
  // the eyes; the stones in the platter's rim; the uncouth flame
  const lights: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) lights.push(ball(0.15, s * 0.31, 2.0, 0.34, [0.86, 0.96, 0.66], [1, 1, 0.8], 1));
  for (let i = 0; i < 6; i++) lights.push(ball(0.03, Math.cos(i * 1.047) * 0.36, 1.385, 0.9 + Math.sin(i * 1.047) * 0.36, i % 2 ? [1, 0.16, 0.2] : [0.95, 0.97, 1], [1, 1, 1], 0));
  const flame = glowOf(p);
  lights.push(tint(new THREE.ConeGeometry(0.24, 1.05, 6).translate(0, 1.37 + 0.52, 0.9), scaleRgb(flame, 0.9)), tint(new THREE.ConeGeometry(0.13, 0.6, 5).translate(0.03, 1.37 + 0.3, 0.92), mixRgb(flame, [1, 1, 1], 0.6))); // (the uncouth flame stands tall over its platter: across the lake's mist it is what is seen of them)
  const v = p.set?.v ?? 0;
  const move: Move = v === 1
    ? { pivot: [0, 0, 0], axis: [0, 0, 1], swing: 0.09, rate: 0.62 + rnd(p.seed, 3) * 0.2, phase: p.seed * 2.4, bob: 0.05 * k, bobRate: 1.3 }
    : { pivot: [0, 0, 0], axis: [0, 1, 0], swing: 0.24, rate: 0.4 + rnd(p.seed, 3) * 0.2, phase: p.seed * 2.4, bob: 0.07 * k, bobRate: 0.9 };
  const out: Piece[] = [
    { mat: 'stone', geo: moving(fuse(body).scale(k, k, k), move) },
    { mat: 'metal', geo: moving(fuse(dish).scale(k, k, k), move) },
    { mat: 'glow', geo: moving(fuse(lights).scale(k, k, k), move) },
  ];
  if (p.set?.lit) out.push({ mat: 'glow', light: p.set.lit, at: [0, 1.5 * k, 0.9 * k], flame: 0 }); // (what glows in it is its own: a torch's flame was drawn inside it)
  return out;
}

/** The altar of chrysolite, and the sign of DOOM on it: a block on two steps, the stone itself standing over it alight and turning. */
export function sarDoom(p: Prop): Piece[] {
  const [W, H] = [p.w * 2, p.h];
  const pale: Rgb = [0.82, 0.88, 0.8];
  const chrys: Rgb = [0.72, 0.92, 0.3];
  const stone = fuse([block(W, H * 0.1, W, 0, H * 0.05, 0, scaleRgb(pale, 0.8)), block(W * 0.74, H * 0.1, W * 0.74, 0, H * 0.15, 0, scaleRgb(pale, 0.9)), block(W * 0.5, H * 0.16, W * 0.36, 0, H * 0.28, 0, pale)]);
  const gem = tint(new THREE.OctahedronGeometry(W * 0.3, 0).scale(1, (H * 0.3) / (W * 0.3), 1), chrys).translate(0, H * 0.68, 0);
  const core = tint(new THREE.OctahedronGeometry(W * 0.14, 0).scale(1, 2.2, 1), mixRgb(chrys, [1, 1, 1], 0.7)).translate(0, H * 0.68, 0);
  return [{ mat: 'stone', geo: stone }, { mat: 'glow', geo: moving(fuse([gem, core]), { pivot: [0, H * 0.68, 0], spin: 0.22, bob: H * 0.03, bobRate: 0.5 }) }];
}

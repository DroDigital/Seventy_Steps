/**
 * Castle Ferenczy's own pieces ("The Case of Charles Dexter Ward"; 2026-12-12; world/places/hutchinson.ts stands them). "M. got me ye
 * Sarcophagus of ye Five Sphinxes from ye Acropolis where He whome I call'd up say'd it wou'd be": the chest of red granite in the
 * Egyptian manner, a cavetto cornice, columns of signs down its sides, its lid slid aside, and the five sphinxes couchant on the lid in
 * a row. "Must digg deeper and have less Hearde": the great treadwheel over the shaft, turning of itself, its rope going down. And
 * "lights seen from his windows not always of the same colour": a lamp of coloured glass in an iron cage that turns as it burns, so the
 * colour at a window is never the same twice. Render only.
 */

import * as THREE from 'three';
import type { Prop } from '../../world/props';
import { tint } from '../meshKit';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Piece } from '../propShapes';
import { frustum4 } from '../setShapesStone';
import { ball, bx, drum, gather, live, rnd, rod, set, still } from './placesAKit';

const GRANITE: Rgb = [0.44, 0.31, 0.28]; // the red granite of Aswan, gone dull
const IRON: Rgb = [0.22, 0.21, 0.23];
const TIMBER: Rgb = [0.33, 0.27, 0.22];

/** A sphinx couchant, `L` long, its feet at the origin, facing +z: the lion's body and haunch, the forepaws laid out, the king's head in its nemes. */
function sphinx(L: number, c: Rgb, dark: Rgb): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  out.push(bx(L * 0.42, L * 0.08, L * 1.04, 0, L * 0.04, 0, scaleRgb(c, 0.9))); // its plinth
  out.push(ball(L * 0.36, 0, L * 0.25, -L * 0.1, c, 0.5, 0.42, 1, 8)); // the body
  out.push(ball(L * 0.18, 0, L * 0.24, -L * 0.36, c, 1.05, 0.9, 1, 7)); // the haunch
  for (const e of [-1, 1]) {
    out.push(bx(L * 0.09, L * 0.07, L * 0.36, e * L * 0.1, L * 0.115, L * 0.3, scaleRgb(c, 1.05))); // a forepaw laid out
    out.push(ball(L * 0.08, e * L * 0.15, L * 0.18, -L * 0.36, scaleRgb(c, 0.95), 0.7, 0.9, 1.6, 6)); // a hind leg drawn under
  }
  out.push(bx(L * 0.2, L * 0.22, L * 0.14, 0, L * 0.33, L * 0.14, c)); // the chest, upright
  const hy = L * 0.5;
  out.push(frustum4(L * 0.12, L * 0.09, L * 0.075, L * 0.08, L * 0.2, hy - L * 0.06, c).translate(0, 0, L * 0.17)); // the nemes over the head
  for (const e of [-1, 1]) out.push(bx(L * 0.05, L * 0.16, L * 0.04, e * L * 0.08, hy - L * 0.08, L * 0.22, scaleRgb(c, 0.92))); // its lappets
  out.push(bx(L * 0.12, L * 0.13, L * 0.08, 0, hy, L * 0.24, scaleRgb(c, 1.08))); // the face
  out.push(bx(L * 0.1, L * 0.015, L * 0.02, 0, hy + L * 0.03, L * 0.285, dark)); // the brows' shadow
  out.push(bx(L * 0.03, L * 0.06, L * 0.04, 0, hy - L * 0.07, L * 0.3, scaleRgb(c, 0.9))); // the beard
  return out;
}

/** The Sarcophagus of the Five Sphinxes: its long side along x, its front toward +z. */
export function hutSarcophagus(p: Prop): Piece[] {
  const [w, d, h] = [p.w, p.d, p.h];
  const c = p.set?.tint ? mixRgb(GRANITE, p.set.tint, 0.3) : GRANITE;
  const [dark, pale] = [scaleRgb(c, 0.55), scaleRgb(c, 1.25)];
  const R = (i: number): number => rnd(p.seed + 0.5, i);
  const chest = h * 0.6;
  const geos: THREE.BufferGeometry[] = [];
  geos.push(bx(w * 2, 0.16, d * 2, 0, 0.06, 0, scaleRgb(c, 0.8))); // a plinth, a little sunk
  geos.push(frustum4(w * 0.95, d * 0.93, w * 0.9, d * 0.88, chest - 0.3, 0.14, c)); // the chest, battered as a shrine is
  geos.push(frustum4(w * 0.9, d * 0.88, w * 0.97, d * 0.95, 0.16, chest - 0.16, pale)); // the cavetto cornice
  // the columns of signs down its long sides and its ends: little cartouches and glyphs cut dark, in panels between raised bands
  for (const side of [-1, 1]) {
    const z = side * (d * 0.905 + 0.012);
    for (let k = 0; k < 9; k++) {
      const x = -w * 0.8 + (k * w * 1.6) / 8;
      geos.push(bx(0.03, chest - 0.5, 0.012, x, 0.14 + (chest - 0.3) / 2, z, pale)); // the bands between the columns
      if (k === 8) continue;
      for (let j = 0; j < 6; j++) {
        const [gx, gy] = [x + w * 0.1, 0.32 + j * ((chest - 0.66) / 5.5)];
        const r = R(k * 13 + j + (side > 0 ? 0 : 200));
        const glyph = r < 0.3 ? bx(0.07, 0.04, 0.012, gx, gy, z, dark) : r < 0.55 ? bx(0.025, 0.09, 0.012, gx, gy, z, dark) : r < 0.8 ? ball(0.035, gx, gy, z, dark, 1, 1, 0.3, 6) : bx(0.08, 0.025, 0.012, gx, gy + 0.03, z, dark);
        geos.push(glyph);
      }
    }
    geos.push(bx(w * 0.5, 0.18, 0.016, 0, chest * 0.55, z, mixRgb(pale, dark, 0.2))); // a cartouche, its ring raised
  }
  // the lid, slid aside off the head end and turned a little, the dark of the open chest showing
  const [lid, slide, turn] = [0.18, w * 0.22, 0.06];
  geos.push(bx(w * 1.74, 0.04, d * 1.66, -w * 0.02, chest - 0.015, 0, [0.05, 0.045, 0.05])); // what is within
  const lidParts: THREE.BufferGeometry[] = [frustum4(w * 0.97, d * 0.95, w * 0.9, d * 0.82, lid, 0, scaleRgb(c, 1.05))];
  // the five, in a row along the lid, each on its plinth, facing out over the front
  const L = Math.min(d * 1.4, (w * 1.8) / 5 * 1.6);
  for (let i = 0; i < 5; i++) lidParts.push(...sphinx(L, mixRgb(c, pale, 0.25), dark).map((g) => g.translate(-w * 0.72 + (i * w * 1.44) / 4, lid, -L * 0.06)));
  geos.push(...lidParts.map((g) => g.rotateY(turn).translate(slide, chest, 0)));
  return gather({ stone: geos });
}

/** The treadwheel over the shaft: two A-frames, the great wheel between them turning of itself, the jib out over the shaft (+x) with its rope and bucket. */
export function hutWheel(p: Prop): Piece[] {
  const [w, d, h] = [p.w, p.d, p.h];
  const t = p.set?.tint ? mixRgb(TIMBER, p.set.tint, 0.3) : TIMBER;
  const r = Math.min(h * 0.42, d * 2.2);
  const hub = r + 0.35;
  const half = Math.min(d * 0.8, 1.1); // the wheel's breadth
  const frame: THREE.BufferGeometry[] = [];
  const iron: THREE.BufferGeometry[] = [];
  for (const e of [-1, 1]) {
    const z = e * (half + 0.3);
    frame.push(rod([-r * 0.75, 0, z], [0, hub + 0.2, z], 0.13, scaleRgb(t, 0.85), 5), rod([r * 0.75, 0, z], [0, hub + 0.2, z], 0.13, scaleRgb(t, 0.85), 5));
    frame.push(bx(r * 1.7, 0.2, 0.26, 0, 0.1, z, scaleRgb(t, 0.75))); // its sill on the ground
    frame.push(bx(r * 0.9, 0.14, 0.16, 0, hub * 0.45, z, scaleRgb(t, 0.8))); // a tie across it
    iron.push(drum(0.2, 0.2, 0.18, 8, 0, IRON).rotateX(Math.PI / 2).translate(0, hub, z)); // its bearing
  }
  // the jib, out over the shaft from the frame's top, and its pulley
  const reach = w - 0.3;
  frame.push(rod([0, hub + 0.25, 0], [reach, hub + 0.9, 0], 0.12, t, 5), rod([r * 0.6, 0.2, half + 0.3], [reach * 0.75, hub + 0.7, 0], 0.08, scaleRgb(t, 0.8), 4), rod([r * 0.6, 0.2, -half - 0.3], [reach * 0.75, hub + 0.7, 0], 0.08, scaleRgb(t, 0.8), 4));
  iron.push(drum(0.22, 0.22, 0.1, 10, 0, IRON).rotateX(Math.PI / 2).translate(reach, hub + 0.68, 0));
  // the shaft's head under the jib: a collar of squared timbers laid two courses high, and the dark of the shaft within
  for (const e of [-1, 1]) {
    frame.push(bx(1.9, 0.24, 0.26, reach, 0.12, e * 0.82, scaleRgb(t, 0.7))); // the lower course, along the jib
    frame.push(bx(0.26, 0.24, 1.9, reach + e * 0.82, 0.36, 0, scaleRgb(t, 0.64))); // the upper, across it
  }
  const pit = tint(new THREE.PlaneGeometry(1.38, 1.38).rotateX(-Math.PI / 2).translate(reach, 0.3, 0), [0.02, 0.02, 0.025]);
  // the wheel: two rims of segments, spokes from the hub to each, the treads across between them, the axle through
  const wheel: THREE.BufferGeometry[] = [];
  const n = 16;
  for (const e of [-1, 1]) {
    const z = e * half;
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
      wheel.push(rod([Math.cos(a0) * r, hub + Math.sin(a0) * r, z], [Math.cos(a1) * r, hub + Math.sin(a1) * r, z], 0.08, scaleRgb(t, 0.9 + 0.12 * rnd(i, e)), 4));
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      wheel.push(rod([0, hub, z], [Math.cos(a) * r, hub + Math.sin(a) * r, z], 0.06, scaleRgb(t, 0.8), 4));
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    wheel.push(bx(0.16, 0.05, half * 2 + 0.1, Math.cos(a) * (r - 0.08), hub + Math.sin(a) * (r - 0.08), 0, scaleRgb(t, 0.75 + 0.2 * rnd(i, 3))));
  }
  wheel.push(drum(0.13, 0.13, half * 2 + 0.9, 8, -half - 0.45, scaleRgb(t, 0.7)).rotateX(Math.PI / 2).translate(0, hub, 0)); // the axle
  // the rope from the pulley down into the shaft and its bucket, rising and sinking a little as the wheel winds
  const rope = [rod([reach, 0.35, 0], [reach, hub + 0.5, 0], 0.025, [0.42, 0.38, 0.32], 4)];
  const bucket = [drum(0.32, 0.38, 0.5, 9, 0.6, scaleRgb(t, 0.8)), drum(0.39, 0.39, 0.05, 9, 1.0, IRON), rod([reach - 0.38, 1.1, 0], [reach, 1.4, 0], 0.018, IRON, 4), rod([reach + 0.38, 1.1, 0], [reach, 1.4, 0], 0.018, IRON, 4)];
  for (const g of bucket.slice(0, 2)) g.translate(reach, 0, 0);
  return [
    ...gather({ wood: frame, metal: iron, rock: [pit] }),
    { mat: 'wood', geo: live(wheel, { pivot: [0, hub, 0], axis: [0, 0, 1], spin: -0.16 }) },
    { mat: 'wood', geo: still(rope) },
    { mat: 'wood', geo: live(bucket, { pivot: [reach, 1, 0], bob: 0.12, bobRate: 0.32, axis: [1, 0, 0], swing: 0.05, rate: 0.7 }) },
  ];
}

/** The hues his windows were seen in: violet, a sick green, amber, a cold blue, a red. */
const HUES: readonly Rgb[] = [[0.62, 0.3, 0.95], [0.42, 0.9, 0.45], [1, 0.66, 0.24], [0.36, 0.58, 1], [0.95, 0.3, 0.26], [0.85, 0.85, 0.7]];

/** The lamp of coloured glass: an iron cage on a tall stand, and within it a drum of six panes of six colours turning about the flame. */
export function hutLamp(p: Prop): Piece[] {
  const h = p.h;
  const r = Math.min(p.w, 0.5);
  const top = h - 0.25;
  const [y0, y1] = [top - r * 2.4, top];
  const cage: THREE.BufferGeometry[] = [
    drum(0.22, 0.14, 0.12, 8, 0, IRON), rod([0, 0.1, 0], [0, y0, 0], 0.035, IRON, 5), // the stand
    drum(r * 1.05, r * 1.05, 0.06, 12, y0 - 0.06, IRON), drum(r * 1.05, r * 0.5, 0.18, 12, y1, IRON), drum(0.06, 0.02, 0.22, 6, y1 + 0.18, IRON),
  ];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cage.push(rod([Math.cos(a) * r * 1.05, y0, Math.sin(a) * r * 1.05], [Math.cos(a) * r * 1.05, y1, Math.sin(a) * r * 1.05], 0.012, IRON, 3));
  }
  const panes: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const g = tint(new THREE.PlaneGeometry(r * 0.98, (y1 - y0) * 0.86), HUES[i]!).translate(0, 0, r * 0.84);
    panes.push(set(g, 0, (y0 + y1) / 2, 0, 0, a, 0));
    panes.push(set(tint(new THREE.PlaneGeometry(r * 0.98, (y1 - y0) * 0.86), scaleRgb(HUES[i]!, 0.6)).rotateY(Math.PI).translate(0, 0, r * 0.83), 0, (y0 + y1) / 2, 0, 0, a, 0)); // (its inner face)
  }
  return [
    ...gather({ metal: cage }),
    { mat: 'glow', geo: live(panes, { pivot: [0, 0, 0], spin: 0.35 }) },
    { mat: 'glow', light: 'sigil', at: [0, (y0 + y1) / 2, 0], halo: 1.1, haloGain: 0.6 },
  ];
}

/**
 * A window of the donjon lit from within, set proud of its face as an oriel (its back at z = 0, on the wall): a frame of dressed stone
 * with a pointed head, a mullion and a grate of iron, and behind the grate the lamp's drum of six coloured panes turning, so the window
 * is violet, then green, then amber: "lights seen from his windows not always of the same colour". `p.w` half its breadth, `p.h` its height.
 */
export function hutWindow(p: Prop): Piece[] {
  const [w, d, h] = [p.w, p.d, p.h];
  const c = p.set?.tint ? mixRgb([0.36, 0.33, 0.32], p.set.tint, 0.4) : ([0.36, 0.33, 0.32] as Rgb);
  const stone: THREE.BufferGeometry[] = [];
  const iron: THREE.BufferGeometry[] = [];
  const t = 0.18; // the frame's breadth
  const z = d; // its face
  stone.push(bx(w * 2 + 0.3, 0.25, d * 2, 0, 0.125, 0, scaleRgb(c, 0.85))); // the sill
  stone.push(bx(w * 2 + 0.1, 0.3, d * 1.4, 0, -0.15, d * 0.3, scaleRgb(c, 0.7))); // the corbel under it
  const body = h * 0.72; // the straight jambs; the head above them
  for (const e of [-1, 1]) stone.push(bx(t, body, d * 2, e * (w - t / 2), 0.25 + body / 2, 0, c));
  for (let i = 0; i < 6; i++) { // the pointed head: two rows of voussoirs leaning to the apex
    const k = i / 5;
    for (const e of [-1, 1]) {
      const [x, y] = [e * (w - t / 2) * (1 - k * 0.92), 0.25 + body + (h - 0.25 - body) * Math.sin(k * Math.PI / 2)];
      stone.push(set(bx(t * 1.1, t * 1.3, d * 2, 0, 0, 0, scaleRgb(c, 0.95 + 0.08 * (i % 2))), x, y, 0, 0, 0, -e * k * 1.1));
    }
  }
  stone.push(bx(0.1, body, 0.16, 0, 0.25 + body / 2, z - 0.1, scaleRgb(c, 0.9))); // the mullion
  for (let i = 1; i < 6; i++) iron.push(bx(w * 2 - t * 2, 0.025, 0.025, 0, 0.25 + (body * i) / 6, z - 0.06, IRON)); // the grate's bars
  for (const e of [-0.5, 0.5]) iron.push(bx(0.025, body, 0.025, e * (w - t), 0.25 + body / 2, z - 0.06, IRON));
  stone.push(bx(w * 2 - t * 2 + 0.02, h - 0.3, 0.04, 0, 0.25 + (h - 0.3) / 2, -d + 0.04, [0.04, 0.035, 0.04])); // the dark within, closing its back
  // the drum of coloured panes, turning behind the grate
  const r = Math.min(w - t, d * 0.8);
  const panes: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const g = tint(new THREE.PlaneGeometry(r * 1.1, body * 0.9), HUES[i]!).translate(0, 0, r * 0.9);
    panes.push(set(g, 0, 0.25 + body / 2, 0, 0, a, 0));
  }
  return [
    ...gather({ stone, metal: iron }),
    { mat: 'glow', geo: live(panes, { pivot: [0, 0, 0], spin: 0.22 + 0.1 * rnd(p.seed, 1), phase: rnd(p.seed, 2) * 6 }) },
    { mat: 'glow', light: 'window', at: [0, 0.25 + body / 2, z + 0.2], halo: 1.4, haloGain: 0.7 },
  ];
}

/**
 * The built things of the ways (round 62; render/wayViews.ts draws them where systems/ways.ts says they are): a plate in the ground, a hexagon
 * of stone with a rune glowing on it; the tablet that shows the rune that is safe, a slab on its edge with the same rune cut large; and the
 * lights of a rite, each a post of its own height with what it burns in at its top (its fire is laid by wayViews.ts). In their own frames, the
 * foot at the origin. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { LightLook } from '../data/arenaWays';
import { box, tint, tileUv } from './meshKit';
import { BASE, scaleRgb, type Rgb } from './palette';

const STONE: Rgb = scaleRgb(BASE.seaGrey, 1.9);
const WOOD: Rgb = [0.4, 0.32, 0.26];
const IRON: Rgb = [0.26, 0.26, 0.28];
const WAX: Rgb = [0.9, 0.86, 0.7];
const FLAME: Rgb = [1, 0.8, 0.45];
const T = 0.07; // a rune's line

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;

/** A flat rune of four kinds (the same four as the passages', render/passageShapes.ts), `s` across, lying in the XZ plane at height `y`. */
export function runeFlat(kind: number, s: number, y: number, c: Rgb): THREE.BufferGeometry {
  const line = (x: number, z: number, w: number, d: number): THREE.BufferGeometry => box(w, 0.05, d, x, y, z, c);
  switch (((kind % 4) + 4) % 4) {
    case 0: // a stem with a branch up one side and down the other: the Elder Sign's own idea
      return merged([line(0, 0, T, s), line(-s * 0.28, -s * 0.2, s * 0.5, T), line(s * 0.28, s * 0.2, s * 0.5, T)]);
    case 1: // a square about a point
      return merged([line(0, -s * 0.4, s * 0.8, T), line(0, s * 0.4, s * 0.8, T), line(-s * 0.4, 0, T, s * 0.8), line(s * 0.4, 0, T, s * 0.8), line(0, 0, T * 1.6, T * 1.6)]);
    case 2: // two bars over a stem
      return merged([line(0, 0, T, s), line(0, -s * 0.3, s * 0.7, T), line(0, s * 0.05, s * 0.45, T)]);
    default: // a slit and a pupil: the eye
      return merged([line(0, -s * 0.16, s * 0.8, T), line(0, s * 0.16, s * 0.8, T), line(0, 0, T * 1.8, s * 0.3)]);
  }
}

export interface PlateShape {
  stone: THREE.BufferGeometry;
  rune: THREE.BufferGeometry;
}

/** A plate: a chamfered hexagonal stone kerb framing a sunken dark basalt tile, with its rune carved cleanly within. */
export function plateShape(kind: number, radius = 0.95): PlateShape {
  const base = tint(tileUv(new THREE.CylinderGeometry(radius, radius * 1.08, 0.14, 6).translate(0, 0.01, 0), radius * 2, radius * 2), scaleRgb(STONE, 0.68));
  const bed = tint(tileUv(new THREE.CylinderGeometry(radius * 0.76, radius * 0.78, 0.03, 6).translate(0, 0.075, 0), radius * 1.5, radius * 1.5), scaleRgb(STONE, 0.42));
  const rim: THREE.BufferGeometry[] = [base, bed];
  const edgeR = radius * 0.88 * Math.cos(Math.PI / 6);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
    rim.push(tileUv(box(radius * 0.94, 0.065, radius * 0.18, 0, 0, 0, scaleRgb(STONE, 0.92)).rotateY(a).translate(Math.sin(a) * edgeR, 0.105, Math.cos(a) * edgeR), radius, 0.2));
  }
  return { stone: merged(rim), rune: runeFlat(kind, radius * 1.02, 0.12, [0.92, 0.92, 0.92]) };
}

export interface TabletShape {
  stone: THREE.BufferGeometry;
  rune: THREE.BufferGeometry;
}

/** The tablet: a shouldered tapered standing stele on a stepped plinth with bevelled cornice shoulders, the rune cut large on its +z face. */
export function tabletShape(kind: number): TabletShape {
  const parts: THREE.BufferGeometry[] = [
    tileUv(box(1.32, 0.18, 0.52, 0, 0.09, 0, scaleRgb(STONE, 0.74)), 1.3, 0.4), // base plinth
    tileUv(box(1.12, 0.14, 0.4, 0, 0.24, 0, scaleRgb(STONE, 0.84)), 1.1, 0.3), // socle
    tileUv(box(0.96, 1.38, 0.26, 0, 0.98, 0, STONE), 1, 1.5), // main slab
    tileUv(box(1.06, 0.1, 0.32, 0, 1.66, 0, scaleRgb(STONE, 1.08)), 1.1, 0.2), // cornice bar
    tint(new THREE.CylinderGeometry(0.46, 0.46, 0.26, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(0, 1.71, 0), scaleRgb(STONE, 0.96)), // arched tympanum
  ];
  for (const s of [-1, 1]) parts.push(tileUv(box(0.14, 1.32, 0.3, s * 0.48, 0.98, 0, scaleRgb(STONE, 0.88)), 0.3, 1.4)); // side pilasters
  const flat = runeFlat(kind, 0.72, 0, [0.94, 0.94, 0.94]).rotateX(Math.PI / 2).translate(0, 1.08, 0.17);
  return { stone: merged(parts), rune: flat };
}

export interface LightShape {
  body: THREE.BufferGeometry;
  crystal: THREE.BufferGeometry | null; // a `glow`'s, alight once it is taken: it burns with no flame
  /** What burns at its top once it is taken (2026-12-23: a cone of light stood there): how high its flames' foot is, as what they burn, how large, how wide on its coals. */
  fire: { foot: number; kind: 'lamp' | 'torch' | 'fire'; flame: number; bed?: number } | null;
  top: number; // the height its halo hangs at
}

/** A light of a rite `height` metres tall (the foot to the top of its flame's seat). */
export function lightShape(look: LightLook, height: number): LightShape {
  const cyl = (r0: number, r1: number, h: number, sides: number, y: number, c: Rgb): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r1, r0, h, sides).translate(0, y + h / 2, 0), c);
  const parts: THREE.BufferGeometry[] = [];
  let [top, fire]: [number, LightShape['fire']] = [height, null];
  switch (look) {
    case 'candle': // a taper of tallow on a moulded iron saucer with drip collar
      parts.push(
        cyl(0.24, 0.18, 0.05, 16, 0, IRON),
        cyl(0.18, 0.22, 0.04, 16, 0.04, scaleRgb(IRON, 1.15)),
        cyl(0.065 + height * 0.03, 0.048 + height * 0.022, height, 14, 0.05, WAX),
        cyl(0.072 + height * 0.025, 0.052 + height * 0.022, 0.06, 14, height - 0.02, scaleRgb(WAX, 1.06)),
        cyl(0.007, 0.005, 0.04, 5, height + 0.045, scaleRgb(IRON, 0.4)), // its wick
      );
      [top, fire] = [height + 0.04, { foot: height + 0.06, kind: 'lamp', flame: 1.1 }];
      break;
    case 'brazier': // a flared iron bowl on three splayed legs bound by a ring
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        parts.push(tint(new THREE.CylinderGeometry(0.028, 0.04, height, 8).rotateZ(0.18).rotateY(a).translate(0, height / 2, 0), IRON));
      }
      parts.push(
        tint(new THREE.TorusGeometry(0.16, 0.02, 8, 18).rotateX(Math.PI / 2).translate(0, height * 0.45, 0), IRON),
        cyl(0.2, 0.36, 0.2, 16, height - 0.12, IRON),
        cyl(0.36, 0.39, 0.04, 16, height + 0.07, scaleRgb(IRON, 1.2)),
      );
      [top, fire] = [height + 0.14, { foot: height + 0.12, kind: 'fire', flame: 0.9, bed: 1 }];
      break;
    case 'fire': // a ring of rough fieldstones about an ash bed and a weathered stake
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        parts.push(tint(new THREE.IcosahedronGeometry(0.16, 0).scale(1.3, 0.75, 1).rotateY(-a).translate(Math.cos(a) * 0.45, 0.08, Math.sin(a) * 0.45), scaleRgb(STONE, 0.8 + 0.2 * (i % 2))));
      }
      parts.push(cyl(0.055, 0.038, height, 8, 0, WOOD), cyl(0.05, 0.075, 0.18, 9, height - 0.15, scaleRgb(WOOD, 0.45))); // (its head wound in pitched rag)
      [top, fire] = [height, { foot: height + 0.03, kind: 'torch', flame: 1.25 }];
      break;
    case 'glow': // a carved stone lantern-pillar with stepped base, neck collar, and cupped capital holding a faceted crystal
      parts.push(
        cyl(0.24, 0.19, 0.14, 12, 0, scaleRgb(STONE, 0.8)),
        cyl(0.15, 0.09, height - 0.16, 12, 0.12, scaleRgb(STONE, 1.05)),
        cyl(0.13, 0.14, 0.06, 12, height - 0.12, scaleRgb(STONE, 1.15)),
        cyl(0.1, 0.2, 0.14, 12, height - 0.06, scaleRgb(STONE, 1.2)),
      );
      top = height + 0.12;
      break;
    default: // a framed iron post-lantern with stepped base, cage uprights, and pyramid cap
      parts.push(
        cyl(0.16, 0.11, 0.24, 12, 0, IRON),
        cyl(0.08, 0.055, height, 12, 0.2, IRON),
        box(0.32, 0.05, 0.32, 0, height + 0.02, 0, IRON),
        box(0.36, 0.05, 0.36, 0, height + 0.36, 0, IRON),
        tint(new THREE.ConeGeometry(0.24, 0.18, 4).rotateY(Math.PI / 4).translate(0, height + 0.47, 0), scaleRgb(IRON, 1.15)),
      );
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(box(0.03, 0.34, 0.03, sx * 0.14, height + 0.19, sz * 0.14, IRON));
      parts.push(cyl(0.07, 0.05, 0.05, 9, height + 0.04, scaleRgb(IRON, 1.6)), cyl(0.012, 0.01, 0.02, 5, height + 0.085, scaleRgb(IRON, 0.5))); // the oil's pot and its wick, within the cage
      [top, fire] = [height + 0.18, { foot: height + 0.1, kind: 'lamp', flame: 0.8 }];
  }
  const crystal = look === 'glow' ? tint(new THREE.OctahedronGeometry(0.15, 0).scale(0.95, 1.45, 0.95).translate(0, top + 0.14, 0), FLAME) : null;
  return { body: merged(parts), crystal, fire, top: top + (fire ? 0.12 : 0.35) };
}

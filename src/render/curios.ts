/**
 * The curios as things one can turn in the hand (2026-12-23, asked for: every menu made to look better): the nine relics, the eleven
 * keepsakes, the three salts for the lamp oil, the six oils for the lantern (oilVessels.ts), a star-stone, a shard of the Shining Trapezohedron and an Echo, which had a line mark each and no form anywhere in the
 * game. Each is modelled from its own name and line (data/relics.ts, data/keepsakes.ts), in code, out of the kit the loot on the ground
 * is built with (lootKit.ts), and shown by the menus' showcase (showcase.ts, showpieces.ts). About a hand high, standing at the origin.
 * Render only.
 */

import * as THREE from 'three';
import type { KeepsakeId } from '../data/keepsakes';
import { LANTERN_OIL_IDS, type LanternOilId } from '../data/lanternOils';
import type { RelicId } from '../data/relics';
import { SALTS, type SaltId } from '../data/salts';
import { cyl, gem, jitter, lathe, merge, ring, rivet } from './lootKit';
import { box, tint } from './meshKit';
import { oilVessel } from './oilVessels';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Matter, Pose } from './showcase';

export interface CurioPart {
  geo: THREE.BufferGeometry;
  matter: Matter;
  glow?: number;
  clear?: number; // how much of what lies behind it a stone hides
}
export interface Curio {
  parts: CurioPart[];
  pose: Pose;
}
export type CurioId = RelicId | KeepsakeId | SaltId | LanternOilId | 'star_stone' | 'shard' | 'echo';

const BRASS: Rgb = [0.78, 0.58, 0.27];
const GOLD: Rgb = [0.92, 0.7, 0.28];
const BRONZE: Rgb = [0.5, 0.36, 0.2];
const IRON: Rgb = [0.34, 0.34, 0.37];
const SILVER: Rgb = [0.74, 0.76, 0.82];
const SOAPSTONE: Rgb = [0.52, 0.66, 0.55]; // the star-stones' greenish grey, smooth to the thumb
const LEATHER: Rgb = [0.36, 0.23, 0.15];
const BLACK: Rgb = [0.12, 0.11, 0.13];
const ROPE: Rgb = [0.62, 0.52, 0.36];
const LEAD: Rgb = [0.5, 0.47, 0.44];
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

const p = (matter: Matter, geos: THREE.BufferGeometry | readonly THREE.BufferGeometry[], glow?: number): CurioPart => ({ geo: Array.isArray(geos) ? merge(geos as THREE.BufferGeometry[]) : (geos as THREE.BufferGeometry), matter, glow });

/** A tube along points; `thin`: its radius at the far end as a share of the near one's. */
function tube(points: readonly THREE.Vector3[], r: number, c: Rgb, sides = 6, steps = points.length * 5, thin = 1, closed = false): THREE.BufferGeometry {
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...points], closed), steps, r, sides, closed);
  if (thin !== 1) {
    const pos = geo.getAttribute('position');
    const curve = geo.parameters.path;
    const at = new THREE.Vector3();
    for (let i = 0; i <= steps; i++) {
      curve.getPointAt(i / steps, at);
      const k = 1 + (thin - 1) * (i / steps);
      for (let j = 0; j <= sides; j++) {
        const v = i * (sides + 1) + j;
        pos.setXYZ(v, at.x + (pos.getX(v) - at.x) * k, at.y + (pos.getY(v) - at.y) * k, at.z + (pos.getZ(v) - at.z) * k);
      }
    }
    geo.computeVertexNormals();
  }
  return tint(geo, c);
}

/** A flat outline given thickness, its edges bevelled, standing in the xy plane about z 0. */
function slab(shape: THREE.Shape, depth: number, bevel: number, c: Rgb, segments = 1, curve = 10): THREE.BufferGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(1e-4, depth - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: segments, curveSegments: curve });
  return tint(geo.translate(0, 0, -depth / 2 + bevel), c);
}

/** A five-pointed star cut like a gem: ridges from its heart to every point, front and back. */
function star(r: number, waist: number, thick: number, c: Rgb): THREE.BufferGeometry {
  const rim = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * waist : r;
    return V(Math.cos(a) * rr, Math.sin(a) * rr, 0);
  });
  const [f, b] = [V(0, 0, thick), V(0, 0, -thick)];
  const pos: number[] = [];
  rim.forEach((a, i) => {
    const n = rim[(i + 1) % 10];
    for (const v of [f, a, n, b, n, a]) pos.push(v.x, v.y, v.z);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 === 0 ? [pos[i] * 12, pos[i + 1] * 12] : [])), 2));
  geo.computeVertexNormals();
  return tint(geo, c);
}

/** A cartridge standing on its base, `k` its size: the case and the bullet. */
function round(k = 1): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const at = (q: readonly (readonly [number, number])[]): [number, number][] => q.map(([r, y]) => [r * k, y * k]);
  return [
    lathe(at([[0, 0], [0.012, 0], [0.012, 0.004], [0.0102, 0.006], [0.0102, 0.046], [0.0095, 0.049]]), BRASS, 9),
    lathe(at([[0.0095, 0.048], [0.0095, 0.056], [0.008, 0.064], [0.005, 0.07], [0, 0.072]]), LEAD, 9),
  ];
}

/** Each facet lit of itself: a cut stone's vertices parted, its colour a shade apart face by face. */
function facets(geo: THREE.BufferGeometry, c: Rgb, k = 0.2): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 3) {
    const face = jitter(c, i / 3, k);
    for (let j = 0; j < 3; j++) col.set(face, (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** The Yellow Sign as this game draws it (the relic's mark): three arms turned out of one heart, no two alike. */
function yellowSign(c: Rgb): THREE.BufferGeometry {
  const arm = (turn: number, reach: number, hook: number): THREE.BufferGeometry => {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const u = i / 8;
      const a = turn + u * u * hook;
      return V(Math.cos(a) * reach * u, Math.sin(a) * reach * u, 0);
    });
    return tube(pts, 0.0066, c, 5, 20, 0.5);
  };
  return merge([arm(1.75, 0.056, 2.1), arm(3.9, 0.05, 1.7), arm(5.75, 0.054, -1.5), rivet(0.0085, c)]);
}

const RELICS: Record<RelicId, () => Curio> = {
  /** A star-stone of the Old Ones, wired to a boat's iron hook. */
  starHook: () => {
    const wire: THREE.BufferGeometry[] = [];
    for (const [y, r] of [[-0.012, 0.022], [0.0, 0.024], [0.012, 0.022]] as const) wire.push(tint(new THREE.TorusGeometry(r, 0.0024, 4, 14), SILVER).rotateX(Math.PI / 2).translate(0, 0.075 + y, 0));
    const shank = [V(0, 0.2, -0.012), V(0, 0.13, -0.014), V(0, 0.06, -0.012), V(0, 0.0, 0), V(0.012, -0.045, 0), V(0.05, -0.075, 0), V(0.094, -0.058, 0), V(0.108, -0.012, 0), V(0.1, 0.018, 0)];
    return {
      parts: [
        p('bone', star(0.088, 0.46, 0.021, SOAPSTONE).translate(0, 0.085, 0)),
        p('metal', [tube(shank, 0.0105, IRON, 7, 44, 0.42), cyl(0.0001, 0.011, 0.034, IRON, 5).rotateZ(0.75).translate(0.087, 0.012, 0), tint(new THREE.TorusGeometry(0.018, 0.0055, 5, 14), IRON).translate(0, 0.218, -0.012)]),
        p('metal', wire),
        p('glow', Array.from({ length: 5 }, (_, i) => { // the five dots a star-stone bears
          const a = Math.PI / 2 + (i * Math.PI * 2) / 5;
          return rivet(0.0042, mixRgb(ANOMALY.green, SOAPSTONE, 0.35)).translate(Math.cos(a) * 0.046, 0.085 + Math.sin(a) * 0.046, 0.0125);
        }), 0.8),
      ],
      pose: { way: 'stand', spin: 'sway', pitch: 0.1 },
    };
  },
  /** A coin of black bronze, thick as a finger, the ankh of the Black Pharaoh raised on both its faces. */
  blackCoin: () => {
    const [R, T] = [0.1, 0.017];
    const face = (z: number): THREE.BufferGeometry[] => [
      tint(new THREE.TorusGeometry(0.0185, 0.0062, 6, 20), GOLD).scale(0.85, 1.2, 0.7).translate(0, 0.036, z),
      box(0.0125, 0.082, 0.008, 0, -0.026, z, GOLD), box(0.062, 0.0125, 0.008, 0, 0.006, z, GOLD),
      ...[-1, 1].map((s) => box(0.007, 0.0185, 0.0075, s * 0.031, 0.006, z, GOLD)), box(0.022, 0.0075, 0.0075, 0, -0.066, z, GOLD),
      ...Array.from({ length: 24 }, (_, i) => rivet(0.0038, BRONZE).translate(Math.cos((i / 12) * Math.PI) * 0.083, Math.sin((i / 12) * Math.PI) * 0.083, z)),
      tint(new THREE.TorusGeometry(0.0735, 0.0015, 4, 32), BRONZE).translate(0, 0, z),
    ];
    return {
      parts: [
        p('metal', [cyl(R, R, T, [0.2, 0.18, 0.2], 36).rotateX(Math.PI / 2), tint(new THREE.TorusGeometry(R - 0.002, 0.0085, 6, 36), [0.26, 0.23, 0.24])]),
        p('metal', [...face(T / 2 + 0.001), ...face(-T / 2 - 0.001)]),
      ],
      pose: { way: 'stand', spin: 'sway', from: 0.35, pitch: 0.08 },
    };
  },
  /** A lamp with one lens, and in the lens an eye that is not a flame. */
  paleLamp: () => {
    const pale: Rgb = [0.8, 0.95, 0.92];
    return {
      parts: [
        p('metal', [
          lathe([[0, 0], [0.05, 0], [0.052, 0.008], [0.042, 0.014], [0.038, 0.022], [0.052, 0.034], [0.058, 0.06], [0.056, 0.094], [0.046, 0.112], [0.03, 0.12], [0.03, 0.13], [0.036, 0.133], [0.02, 0.15], [0.008, 0.156], [0, 0.157]], BRONZE, 14),
          tint(new THREE.TorusGeometry(0.036, 0.0072, 6, 22), BRASS).translate(0, 0.072, 0.052), tint(new THREE.TorusGeometry(0.0305, 0.0032, 5, 22), BRONZE).translate(0, 0.072, 0.061),
          tube([V(-0.05, 0.1, 0), V(-0.062, 0.15, 0), V(-0.03, 0.196, 0), V(0.03, 0.196, 0), V(0.062, 0.15, 0), V(0.05, 0.1, 0)], 0.0034, BRASS, 5, 26),
          ...Array.from({ length: 8 }, (_, i) => rivet(0.0036, BRASS).translate(Math.cos((i / 4) * Math.PI) * 0.0365, 0.072 + Math.sin((i / 4) * Math.PI) * 0.0365, 0.058)),
        ]),
        p('glow', [tint(new THREE.CircleGeometry(0.03, 22), pale).translate(0, 0.072, 0.0575), tint(new THREE.CircleGeometry(0.0165, 18), scaleRgb([0.45, 0.72, 0.74], 1)).translate(0, 0.072, 0.0583)], 0.95),
        p('stone', tint(new THREE.CircleGeometry(0.0062, 10).scale(0.62, 1.9, 1), BLACK).translate(0, 0.072, 0.0592)),
        p('glass', tint(new THREE.SphereGeometry(0.034, 16, 6, 0, Math.PI * 2, 0, 0.95).rotateX(Math.PI / 2), pale).translate(0, 0.072, 0.0385)),
      ],
      pose: { way: 'stand', spin: 'sway', from: 0.25, pitch: 0.14 },
    };
  },
  /** An oval of black onyx in gold, the Sign inlaid in it. */
  yellowSeal: () => {
    const oval = (r: number, h: number): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r, r, h, 40).rotateX(Math.PI / 2).scale(0.84, 1.08, 1), BLACK);
    return {
      parts: [
        p('stone', [oval(0.087, 0.018), oval(0.079, 0.026)]),
        p('metal', [
          tint(new THREE.TorusGeometry(0.089, 0.0075, 6, 44).scale(0.84, 1.08, 1), GOLD), tint(new THREE.TorusGeometry(0.0735, 0.0016, 4, 40).scale(0.84, 1.08, 1), GOLD).translate(0, 0, 0.0132),
          yellowSign(GOLD).scale(1.12, 1.2, 0.8).translate(0, 0, 0.0145), yellowSign(GOLD).scale(1.12, 1.2, 0.8).rotateY(Math.PI).translate(0, 0, -0.0145),
          tint(new THREE.TorusGeometry(0.012, 0.0036, 5, 14), GOLD).translate(0, 0.114, 0),
        ], 0.12),
      ],
      pose: { way: 'stand', spin: 'sway', from: -0.3, pitch: 0.06 },
    };
  },
  /** A net float of green glass, its cord knotted over it, sea salt grown in the bottom. */
  saltCharm: () => {
    const R = 0.07;
    const cord: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 4; i++) cord.push(tint(new THREE.TorusGeometry(R + 0.003, 0.0034, 4, 26), jitter(ROPE, i)).rotateY((i / 4) * Math.PI));
    cord.push(tint(new THREE.TorusGeometry(R + 0.003, 0.0034, 4, 26), ROPE).rotateX(Math.PI / 2), tint(new THREE.TorusGeometry(R * 0.72, 0.003, 4, 22), ROPE).rotateX(Math.PI / 2).translate(0, R * 0.74, 0), tint(new THREE.TorusGeometry(R * 0.72, 0.003, 4, 22), ROPE).rotateX(Math.PI / 2).translate(0, -R * 0.74, 0));
    cord.push(gem(0.013, 1.1, ROPE).translate(0, R + 0.01, 0), tube([V(-0.006, R + 0.012, 0), V(-0.024, R + 0.045, 0), V(0, R + 0.068, 0.004), V(0.024, R + 0.045, 0), V(0.006, R + 0.012, 0)], 0.0034, ROPE, 5, 24));
    cord.push(tube([V(0.004, -R - 0.004, 0), V(0.012, -R - 0.024, 0.004), V(0.006, -R - 0.045, 0)], 0.003, ROPE, 4, 8), tube([V(-0.004, -R - 0.004, 0), V(-0.01, -R - 0.02, -0.004), V(-0.014, -R - 0.036, 0)], 0.003, ROPE, 4, 8));
    const salt = Array.from({ length: 13 }, (_, i) => {
      const a = i * 2.4;
      const r = 0.009 * Math.sqrt(i) * 1.15;
      const s = 0.012 + 0.009 * Math.abs(Math.sin(i * 5.1));
      return box(s, s * 1.4, s, 0, 0, 0, jitter([0.93, 0.92, 0.88], i, 0.08)).rotateZ(Math.sin(i * 3.3) * 0.5).rotateY(a).translate(Math.cos(a) * r, -R * 0.62 + (12 - i) * 0.0022, Math.sin(a) * r);
    });
    return {
      parts: [
        p('stone', salt, 0.12),
        p('liquid', lathe([[0, -R * 0.93], [R * 0.5, -R * 0.82], [R * 0.82, -R * 0.5], [R * 0.93, -R * 0.12], [0, -R * 0.12]], [0.18, 0.42, 0.4], 18)),
        p('glass', tint(new THREE.SphereGeometry(R, 22, 14), [0.5, 0.86, 0.74])),
        p('cloth', cord),
      ],
      pose: { way: 'stand', spin: 'round', pitch: 0.12 },
    };
  },
  /** A heart carved of black wood, banded in iron, and something of a coal's colour in the seam of its lid. */
  heartwood: () => {
    const heart = (k: number): THREE.Shape => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.088 * k);
      s.bezierCurveTo(-0.02 * k, -0.052 * k, -0.092 * k, -0.018 * k, -0.092 * k, 0.034 * k);
      s.bezierCurveTo(-0.092 * k, 0.082 * k, -0.026 * k, 0.092 * k, 0, 0.046 * k);
      s.bezierCurveTo(0.026 * k, 0.092 * k, 0.092 * k, 0.082 * k, 0.092 * k, 0.034 * k);
      s.bezierCurveTo(0.092 * k, -0.018 * k, 0.02 * k, -0.052 * k, 0, -0.088 * k);
      return s;
    };
    const wood: Rgb = [0.72, 0.44, 0.38];
    const half = (side: 1 | -1): THREE.BufferGeometry => slab(heart(0.96), 0.036, 0.014, side > 0 ? wood : scaleRgb(wood, 0.8), 3, 14).translate(0, 0, side * 0.0195);
    const band = (z: number): THREE.BufferGeometry[] => [box(0.018, 0.152, 0.005, 0, -0.014, z, IRON), box(0.176, 0.016, 0.005, 0, 0.03, z, IRON), ...[-0.07, -0.035, 0.035, 0.07].map((x) => rivet(0.0052, SILVER).translate(x, 0.03, z)), ...[-0.066, -0.03, 0.052].map((y) => rivet(0.0052, SILVER).translate(0, y, z))];
    return {
      parts: [
        p('wood', [half(1), half(-1)]),
        p('glow', slab(heart(0.99), 0.0052, 0, [0.95, 0.24, 0.13], 1, 14), 0.9),
        p('metal', [...band(0.0395), ...band(-0.0395), cyl(0.017, 0.017, 0.007, BRASS, 14).rotateX(Math.PI / 2).translate(0, 0.004, 0.043), tint(new THREE.TorusGeometry(0.011, 0.0032, 5, 14), IRON).translate(0, 0.064, 0)]),
        p('glow', [cyl(0.0042, 0.0042, 0.002, [0.95, 0.3, 0.14], 8).rotateX(Math.PI / 2).translate(0, 0.0065, 0.0475), box(0.0036, 0.011, 0.002, 0, -0.0005, 0.0475, [0.95, 0.3, 0.14])], 0.9),
      ],
      pose: { way: 'stand', spin: 'sway', from: 0.3, pitch: 0.1 },
    };
  },
  /** Two lungs, blue and cold and cured with salt, tied to a brass pipe that still draws. */
  drownedLung: () => {
    const flesh: Rgb = [0.4, 0.42, 0.5];
    const lobe = (s: 1 | -1): THREE.BufferGeometry => {
      const g = new THREE.SphereGeometry(0.05, 16, 14);
      const pos = g.getAttribute('position');
      const col = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
        const v = y / 0.05;
        const wide = 0.62 + 0.3 * (1 - v) - 0.16 * Math.max(0, v);
        const ripple = 1 + 0.045 * Math.sin(y * 190 + x * 60) * Math.cos(z * 130);
        pos.setXYZ(i, x * wide * ripple * (s * x < 0 ? 0.72 : 1) + s * 0.041, y * 1.62 * ripple, z * (0.72 + 0.16 * (1 - v)) * ripple);
        col.set(mixRgb(flesh, [0.6, 0.38, 0.42], Math.max(0, 0.45 + 0.4 * Math.sin(y * 70 + z * 90 + s))), i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.computeVertexNormals();
      return g;
    };
    const rings = Array.from({ length: 7 }, (_, i) => tint(new THREE.TorusGeometry(0.0128, 0.0032, 5, 12), jitter(BRASS, i)).rotateX(Math.PI / 2).translate(0, 0.074 + i * 0.0092, 0));
    return {
      parts: [
        p('leather', [lobe(-1), lobe(1)]),
        p('metal', [cyl(0.0108, 0.0108, 0.076, BRONZE, 10).translate(0, 0.1, 0), ...rings, lathe([[0.013, 0.138], [0.02, 0.146], [0.0235, 0.156], [0.02, 0.158], [0.012, 0.15]], BRASS, 12), tube([V(0, 0.066, 0), V(-0.012, 0.05, 0), V(-0.036, 0.034, 0)], 0.0085, BRONZE, 7, 10, 0.7), tube([V(0, 0.066, 0), V(0.012, 0.05, 0), V(0.036, 0.034, 0)], 0.0085, BRONZE, 7, 10, 0.7)]),
        p('cloth', [-1, 1].flatMap((s) => [-0.016, 0.02].map((y) => tint(new THREE.TorusGeometry(0.043, 0.0028, 4, 20).scale(0.9, 0.9, 1), ROPE).rotateX(Math.PI / 2).rotateZ(s * 0.12).translate(s * 0.041, y, 0)))),
      ],
      pose: { way: 'stand', spin: 'round', pitch: 0.12 },
    };
  },
  /** A cord with no ends, tied the way it is tied in sleep. */
  dreamKnot: () => {
    const knot = (r: number, tubeR: number, c: Rgb, off = 0): THREE.BufferGeometry => tint(new THREE.TorusKnotGeometry(r, tubeR, 132, 7, 2, 3).rotateZ(off), c);
    return {
      parts: [
        p('metal', knot(0.062, 0.0135, [0.62, 0.66, 0.82])),
        p('metal', knot(0.062, 0.0142, [0.86, 0.88, 0.98]).scale(1.004, 1.004, 1.004).rotateZ(0.012)),
        p('glow', gem(0.0155, 1.5, [0.74, 0.7, 1]), 1),
        p('glow', Array.from({ length: 6 }, (_, i) => rivet(0.0034, [0.72, 0.7, 1]).translate(Math.cos(i * 1.05) * 0.03, Math.sin(i * 1.05) * 0.03, Math.sin(i * 2.1) * 0.012)), 0.9),
      ],
      pose: { way: 'stand', spin: 'round', pitch: 0.1 },
    };
  },
  /** A lump of amber in a bronze claw, one dark red drop hung in it since before there were men. */
  bloodAmber: () => {
    const stone = facets(new THREE.IcosahedronGeometry(0.058, 1).scale(0.86, 1.22, 0.78), [1, 0.62, 0.16], 0.14);
    const claws = Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * Math.PI * 2;
      const at = (r: number, y: number): THREE.Vector3 => V(Math.cos(a) * r, y, Math.sin(a) * r * 0.9);
      return tube([at(0.016, -0.088), at(0.046, -0.07), at(0.058, -0.03), at(0.052, 0.012), at(0.044, 0.026)], 0.0064, BRONZE, 5, 16, 0.4);
    });
    return {
      parts: [
        p('glow', [lathe([[0, -0.03], [0.012, -0.024], [0.0165, -0.012], [0.013, 0.002], [0.005, 0.018], [0, 0.03]], [0.74, 0.05, 0.05], 10), rivet(0.0045, [0.8, 0.1, 0.06]).translate(0.017, 0.026, 0.006), rivet(0.003, [0.8, 0.1, 0.06]).translate(-0.014, 0.034, -0.008)], 0.75),
        { geo: stone, matter: 'liquid', glow: 0.4, clear: 0.58 },
        p('metal', [...claws, lathe([[0, -0.112], [0.022, -0.112], [0.024, -0.106], [0.014, -0.1], [0.014, -0.092], [0.02, -0.086], [0, -0.084]], BRONZE, 12)]),
      ],
      pose: { way: 'stand', spin: 'round', pitch: 0.12 },
    };
  },
};

/** A coin of no mint, a blank worn face each side. */
const coin = (i: number): THREE.BufferGeometry => merge([cyl(0.036, 0.036, 0.0062, jitter(GOLD, i, 0.1), 18), tint(new THREE.TorusGeometry(0.0335, 0.0026, 4, 18), jitter(GOLD, i + 7, 0.1)).rotateX(Math.PI / 2).translate(0, 0.0022, 0), gem(0.011, 0.35, jitter(BRONZE, i)).translate(0, 0.004, 0)]);
/** A pair of a thing, mirrored about x. */
const both = (make: (s: 1 | -1) => THREE.BufferGeometry[]): THREE.BufferGeometry[] => [...make(-1), ...make(1)];

const KEEPSAKES: Record<KeepsakeId, () => Curio> = {
  /** The belt buckled on itself, its loops full. */
  sextonBelt: () => {
    const [R, H] = [0.1, 0.044];
    const leather = (r: number, h: number, c: Rgb): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r, r, h, 40, 1, true), c);
    const parts: THREE.BufferGeometry[] = [leather(R, H, BLACK), leather(R - 0.005, H, scaleRgb(LEATHER, 0.7)), ring(R - 0.0025, 0.0032, scaleRgb(BLACK, 1.5), 40).translate(0, H / 2, 0), ring(R - 0.0025, 0.0032, scaleRgb(BLACK, 1.5), 40).translate(0, -H / 2, 0)];
    const [cases, heads]: THREE.BufferGeometry[][] = [[], []];
    const n = 17;
    for (let i = 0; i < n; i++) {
      const a = 0.42 + (i / (n - 1)) * (Math.PI * 2 - 0.84);
      const at = (g: THREE.BufferGeometry, y: number): THREE.BufferGeometry => g.translate(0, y, R + 0.0105).rotateY(a);
      if (i % 6 !== 4) {
        const [c, b] = round(1.02);
        cases.push(at(c.rotateX(Math.PI).translate(0, 0.036, 0), 0));
        heads.push(at(b.rotateX(Math.PI).translate(0, 0.036, 0), 0));
      }
      parts.push(at(tint(new THREE.CylinderGeometry(0.0135, 0.0135, 0.019, 9, 1, true), scaleRgb(LEATHER, 0.95)), 0.002));
    }
    const buckle = [box(0.062, 0.008, 0.006, 0, 0.028, 0, SILVER), box(0.062, 0.008, 0.006, 0, -0.028, 0, SILVER), box(0.008, 0.064, 0.006, -0.03, 0, 0, SILVER), box(0.008, 0.064, 0.006, 0.03, 0, 0, SILVER), box(0.054, 0.006, 0.005, 0, 0, 0.004, SILVER)].map((g) => g.translate(0, 0, R + 0.007));
    return { parts: [p('leather', parts), p('metal', cases), p('metal', heads), p('metal', buckle)], pose: { way: 'stand', spin: 'round', pitch: 0.42, fill: 1.12 } };
  },
  /** Three stacks and what slid off them. */
  oldGold: () => {
    const g: THREE.BufferGeometry[] = [];
    let k = 0;
    for (const [x, z, n] of [[-0.042, -0.012, 7], [0.036, -0.03, 5], [0.012, 0.045, 3]] as const)
      for (let i = 0; i < n; i++, k++) g.push(coin(k).rotateY(k * 1.7).translate(x + Math.sin(k * 5.3) * 0.0034, 0.0036 + i * 0.0074, z + Math.cos(k * 3.7) * 0.0034));
    g.push(coin(k).rotateX(1.12).rotateY(0.7).translate(0.081, 0.033, 0.024), coin(k + 1).rotateY(1).translate(-0.05, 0.004, 0.068), coin(k + 2).rotateZ(0.16).translate(0.076, 0.007, 0.07));
    return { parts: [p('metal', g, 0.06)], pose: { way: 'stand', spin: 'round', pitch: 0.46, fill: 1.1 } };
  },
  /** A padded case thrown open, two flasks of oil bedded in it. */
  flaskCase: () => {
    const [w, h, d] = [0.17, 0.09, 0.085];
    const hide = [box(w, h, 0.01, 0, h / 2, d / 2, LEATHER), box(w, h, 0.01, 0, h / 2, -d / 2, LEATHER), box(0.01, h, d, w / 2, h / 2, 0, scaleRgb(LEATHER, 0.86)), box(0.01, h, d, -w / 2, h / 2, 0, scaleRgb(LEATHER, 0.86)), box(w, 0.01, d, 0, 0.005, 0, LEATHER), box(0.008, h * 0.9, d, 0, h * 0.45, 0, scaleRgb(LEATHER, 0.7))];
    hide.push(box(w + 0.006, 0.026, 0.012, 0, 0.013, 0, LEATHER).rotateX(-0.5).translate(0, h + 0.03, -d / 2 - 0.03), box(w + 0.006, 0.01, 0.094, 0, 0, 0.0, scaleRgb(LEATHER, 1.1)).rotateX(1.12).translate(0, h + 0.044, -d / 2 - 0.018));
    const brass: THREE.BufferGeometry[] = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0.006, h - 0.006]) brass.push(box(0.024, 0.013, 0.004, sx * (w / 2 - 0.01), y, sz * (d / 2 + 0.006), BRASS), box(0.004, 0.013, 0.024, sx * (w / 2 + 0.006), y, sz * (d / 2 - 0.008), BRASS));
    brass.push(box(0.022, 0.028, 0.006, 0, h - 0.03, d / 2 + 0.008, BRASS));
    const [glass, oil, rag]: THREE.BufferGeometry[][] = [[], [], []];
    for (const x of [-0.042, 0.042]) {
      glass.push(lathe([[0, 0.012], [0.029, 0.012], [0.031, 0.02], [0.031, 0.088], [0.026, 0.1], [0.013, 0.112], [0.011, 0.118], [0.011, 0.138], [0.014, 0.14], [0.014, 0.147]], [0.66, 0.74, 0.66], 12).translate(x, 0, 0));
      oil.push(lathe([[0, 0.016], [0.028, 0.016], [0.028, 0.086], [0.022, 0.097], [0, 0.098]], [0.8, 0.5, 0.14], 12).translate(x, 0, 0));
      rag.push(cyl(0.0095, 0.0085, 0.02, [0.7, 0.62, 0.48], 7).translate(x, 0.15, 0), gem(0.013, 1.2, [0.76, 0.68, 0.52]).translate(x + 0.002, 0.164, 0));
    }
    return { parts: [p('leather', hide), p('metal', brass), p('liquid', oil), p('cloth', rag), p('glass', glass)], pose: { way: 'stand', spin: 'sway', from: 0.4, pitch: 0.34 } };
  },
  /** A burning-glass in a brass ring, the church's star cut in its rim. */
  starryLens: () => {
    const R = 0.074;
    const rim = [tint(new THREE.TorusGeometry(R, 0.0092, 7, 40), BRASS), tint(new THREE.TorusGeometry(R - 0.0085, 0.0028, 5, 40), GOLD).translate(0, 0, 0.0068), tint(new THREE.TorusGeometry(R - 0.0085, 0.0028, 5, 40), GOLD).translate(0, 0, -0.0068)];
    for (let i = 0; i < 5; i++) rim.push(star(0.0125, 0.42, 0.0048, GOLD).translate(0, R, 0.0095).rotateZ((i / 5) * Math.PI * 2));
    const handle = lathe([[0, -0.2], [0.0085, -0.2], [0.0125, -0.192], [0.0095, -0.182], [0.0122, -0.16], [0.0132, -0.13], [0.0102, -0.108], [0.0118, -0.1], [0.0072, -0.09], [0.0072, -0.08]], [0.26, 0.17, 0.13], 12);
    return {
      parts: [
        p('metal', [...rim, lathe([[0.0108, -0.109], [0.0142, -0.105], [0.0142, -0.099], [0.0088, -0.094], [0.0088, -0.078]], BRASS, 12)]),
        p('wood', handle),
        p('glow', star(R * 0.5, 0.3, 0.003, [0.62, 0.7, 1]), 0.8), // the star it gathers
        p('glass', tint(new THREE.SphereGeometry(R - 0.004, 26, 12).scale(1, 1, 0.2), [0.74, 0.82, 1])),
      ],
      pose: { way: 'stand', spin: 'sway', from: 0.45, pitch: 0.06, fill: 0.9 },
    };
  },
  /** Akeley's glass: two barrels in worn black leather, brass at every end. */
  fieldGlass: () => {
    const barrel = (s: 1 | -1): THREE.BufferGeometry[] => [
      lathe([[0.0305, 0], [0.0305, 0.05], [0.0265, 0.064], [0.0195, 0.078], [0.0195, 0.118]], [0.17, 0.15, 0.16], 18).rotateX(Math.PI / 2).translate(s * 0.036, 0, -0.06),
    ];
    const trim = (s: 1 | -1): THREE.BufferGeometry[] => [
      tint(new THREE.TorusGeometry(0.0305, 0.0034, 5, 20), BRASS), tint(new THREE.TorusGeometry(0.0305, 0.0026, 5, 20), BRASS).translate(0, 0, 0.05), tint(new THREE.TorusGeometry(0.0195, 0.0026, 5, 18), BRASS).translate(0, 0, 0.079),
      lathe([[0.0195, 0.112], [0.024, 0.116], [0.0255, 0.128], [0.02, 0.131], [0.0145, 0.126]], BRASS, 16).rotateX(Math.PI / 2),
    ].map((g) => g.translate(s * 0.036, 0, -0.06));
    const bridge = [box(0.052, 0.011, 0.011, 0, 0.012, 0.028, BRASS), box(0.05, 0.011, 0.011, 0, 0.012, -0.036, BRASS), cyl(0.0052, 0.0052, 0.084, BRASS, 8).rotateX(Math.PI / 2).translate(0, 0.012, -0.004), cyl(0.0125, 0.0125, 0.017, BRONZE, 14).rotateX(Math.PI / 2).translate(0, 0.012, 0.004)];
    const strap = tube([V(-0.068, 0.004, -0.01), V(-0.092, -0.036, 0.012), V(-0.05, -0.072, 0.03), V(0.03, -0.07, 0.036), V(0.088, -0.042, 0.016), V(0.068, 0.004, -0.01)], 0.0042, LEATHER, 5, 34);
    return {
      parts: [
        p('leather', [...both(barrel), strap]), p('metal', [...both(trim), ...bridge]),
        p('glow', both((s) => [tint(new THREE.CircleGeometry(0.0275, 18), [0.3, 0.4, 0.56]).rotateY(Math.PI).translate(s * 0.036, 0, -0.0585)]), 0.35),
        p('glass', both((s) => [tint(new THREE.SphereGeometry(0.029, 16, 8, 0, Math.PI * 2, 0, 1.2).rotateX(-Math.PI / 2).scale(1, 1, 0.3), [0.7, 0.84, 1]).translate(s * 0.036, 0, -0.058)])),
      ],
      pose: { way: 'stand', spin: 'sway', from: Math.PI - 0.55, pitch: 0.26 },
    };
  },
  /** A pair of camp boots, nailed for ice and lined with felt. */
  campBoots: () => {
    const hide: Rgb = [0.42, 0.28, 0.18];
    const [leather, felt, iron, lace]: THREE.BufferGeometry[][] = [[], [], [], []];
    const boot = (s: 1 | -1, turn: number, dz: number): void => {
      const at = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateY(turn).translate(s * 0.046, 0, dz);
      const shaft = new THREE.CylinderGeometry(0.0345, 0.0295, 0.1, 14, 4).scale(0.94, 1, 1.12);
      const pos = shaft.getAttribute('position');
      for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) * (1 + 0.05 * Math.sin(pos.getY(i) * 190)));
      shaft.computeVertexNormals();
      leather.push(at(tint(shaft, hide).translate(0, 0.098, -0.016)));
      const foot = new THREE.SphereGeometry(0.034, 14, 10).scale(0.94, 0.86, 1.95);
      const fp = foot.getAttribute('position');
      for (let i = 0; i < fp.count; i++) if (fp.getY(i) < -0.012) fp.setY(i, -0.012);
      foot.computeVertexNormals();
      leather.push(at(tint(foot, scaleRgb(hide, 0.94)).translate(0, 0.03, 0.026)));
      iron.push(...Array.from({ length: 9 }, (_, i) => at(rivet(0.0032, SILVER).translate(0.034 * Math.sin(i * 0.78 - 0.2) * 0.96, 0.0075, 0.026 + 0.066 * Math.cos(i * 0.78 - 0.2)))));
      const sole = new THREE.CylinderGeometry(0.0345, 0.0345, 0.013, 18).scale(1, 1, 1.96);
      lace.push(at(tint(sole, [0.2, 0.15, 0.12]).translate(0, 0.0085, 0.026)), at(box(0.054, 0.012, 0.042, 0, 0.004, -0.022, [0.17, 0.13, 0.11])));
      felt.push(at(tint(new THREE.TorusGeometry(0.0335, 0.0095, 6, 18).rotateX(Math.PI / 2).scale(0.96, 1, 1.12), [0.72, 0.68, 0.6]).translate(0, 0.148, -0.016)));
      for (let i = 0; i < 5; i++) lace.push(at(box(0.03, 0.0032, 0.0032, 0, 0, 0, [0.7, 0.6, 0.42]).rotateZ(i % 2 ? 0.32 : -0.32).translate(0, 0.066 + i * 0.014, 0.0225 - i * 0.0008)));
    };
    boot(-1, 0.12, 0);
    boot(1, -0.2, 0.012);
    return { parts: [p('leather', leather), p('cloth', felt), p('metal', iron), p('leather', lace)], pose: { way: 'stand', spin: 'round', from: 0.6, pitch: 0.26 } };
  },
  /** Two rolls of grey cloth, one of them come undone. */
  crawlWraps: () => {
    const grey: Rgb = [0.6, 0.58, 0.54];
    const roll = (r: number, h: number): THREE.BufferGeometry[] => [
      ...Array.from({ length: 7 }, (_, i) => tint(new THREE.CylinderGeometry(r * (1 - i * 0.13), r * (1 - i * 0.13), h - (i % 2) * 0.004, 20, 1, true), jitter(grey, i, 0.14))),
      ...[h / 2 - 0.003, -h / 2 + 0.003].map((y) => tint(new THREE.CircleGeometry(r * 0.97, 20).rotateX(y > 0 ? -Math.PI / 2 : Math.PI / 2), scaleRgb(grey, 0.62)).translate(0, y, 0)),
      ...Array.from({ length: 4 }, (_, i) => ring(r * (0.92 - i * 0.22), 0.0016, jitter(grey, i + 3, 0.16), 20).translate(0, h / 2, 0)),
    ];
    const pts = [V(0.036, 0.0, 0.034), V(0.075, -0.012, 0.045), V(0.098, -0.028, 0.02), V(0.13, -0.031, 0.034), V(0.15, -0.032, 0.07)];
    const curve = new THREE.CatmullRomCurve3(pts);
    const strip: number[] = [];
    for (let i = 0; i < 14; i++) {
      const [a, b] = [curve.getPoint(i / 14), curve.getPoint((i + 1) / 14)];
      const w = 0.026;
      const q = [V(a.x, a.y, a.z), V(b.x, b.y, b.z)];
      strip.push(q[0].x, q[0].y - 0.0, q[0].z - w, q[1].x, q[1].y, q[1].z - w, q[1].x, q[1].y, q[1].z + w, q[0].x, q[0].y, q[0].z - w, q[1].x, q[1].y, q[1].z + w, q[0].x, q[0].y, q[0].z + w);
    }
    const tail = new THREE.BufferGeometry();
    tail.setAttribute('position', new THREE.Float32BufferAttribute(strip, 3));
    tail.setAttribute('uv', new THREE.Float32BufferAttribute(strip.flatMap((_, i) => (i % 3 === 0 ? [strip[i] * 8, strip[i + 2] * 8] : [])), 2));
    tail.computeVertexNormals();
    return {
      parts: [p('cloth', [...roll(0.034, 0.058).map((g) => g.rotateX(Math.PI / 2).translate(0.02, 0.0, 0.034)), ...roll(0.041, 0.054).map((g) => g.translate(-0.05, -0.007, -0.02)), tint(tail, grey)]), p('leather', [ring(0.0415, 0.0032, LEATHER, 20).translate(-0.05, 0.002, -0.02), box(0.012, 0.012, 0.006, -0.05, 0.002, 0.024, LEATHER)])],
      pose: { way: 'stand', spin: 'round', from: 0.4, pitch: 0.5, fill: 1.3 },
    };
  },
  /** A tablet of the blue-lit city, its reckoning cut in rows that keep a little of that light. */
  tsathTally: () => {
    const s = new THREE.Shape();
    const [w, h, r] = [0.056, 0.088, 0.018];
    s.moveTo(-w + r, -h);
    s.lineTo(w - r, -h);
    s.quadraticCurveTo(w, -h, w, -h + r);
    s.lineTo(w, h - r * 1.6);
    s.quadraticCurveTo(w * 0.7, h, 0, h + 0.008);
    s.quadraticCurveTo(-w * 0.7, h, -w, h - r * 1.6);
    s.lineTo(-w, -h + r);
    s.quadraticCurveTo(-w, -h, -w + r, -h);
    const hole = new THREE.Path();
    hole.absarc(0, h - 0.022, 0.0088, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const blue: Rgb = [0.34, 0.64, 1];
    const cuts: THREE.BufferGeometry[] = [];
    for (const z of [0.0092, -0.0092]) for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 5; i++) {
        if (row === 4 && i > 2) continue; // the count is not finished
        cuts.push(i === 4 ? box(0.046, 0.0034, 0.002, 0, 0, z, blue).rotateZ(0.32).translate(-0.006, 0.036 - row * 0.0265, 0) : box(0.0036, 0.017, 0.002, -0.026 + i * 0.0135, 0.036 - row * 0.0265, z, blue));
      }
      cuts.push(gem(0.0042, 1, blue).translate(0.0385, 0.036 - row * 0.0265, z));
    }
    return {
      parts: [p('stone', slab(s, 0.018, 0.0035, [0.4, 0.46, 0.56], 1, 10)), p('glow', cuts, 0.85), p('leather', tube([V(0, h - 0.014, 0.006), V(0.016, h + 0.022, 0.012), V(0.034, h + 0.03, 0), V(0.05, h + 0.008, -0.006)], 0.0032, LEATHER, 5, 18)), p('leather', tube([V(0, h - 0.014, -0.006), V(-0.012, h + 0.02, -0.01), V(-0.03, h + 0.034, 0), V(-0.044, h + 0.012, 0.004)], 0.0032, LEATHER, 5, 18))],
      pose: { way: 'stand', spin: 'sway', from: 0.35, pitch: 0.08 },
    };
  },
  /** Oilskin gone stiff with salt, a seaman's anchor on its button, dry rounds under the flap. */
  alertPouch: () => {
    const skin: Rgb = [0.42, 0.4, 0.24];
    const body = new THREE.BoxGeometry(0.13, 0.09, 0.05, 6, 5, 3);
    const pos = body.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const low = 0.5 - y / 0.09;
      pos.setXYZ(i, x * (0.94 + 0.12 * low), y, z * (0.8 + 0.5 * low) * (1 + 0.1 * Math.cos((x / 0.13) * Math.PI)));
    }
    body.computeVertexNormals();
    const flap = new THREE.Shape();
    flap.moveTo(-0.068, 0.034);
    flap.lineTo(0.068, 0.034);
    flap.lineTo(0.06, -0.012);
    flap.quadraticCurveTo(0, -0.05, -0.06, -0.012);
    flap.lineTo(-0.068, 0.034);
    const [cases, heads]: THREE.BufferGeometry[][] = [[], []];
    for (let i = 0; i < 5; i++) {
      const [c, b] = round(0.94);
      const at = (g: THREE.BufferGeometry): THREE.BufferGeometry => g.rotateZ(Math.sin(i * 4) * 0.1).translate(-0.044 + i * 0.022, 0.012, -0.004);
      cases.push(at(c));
      heads.push(at(b));
    }
    return {
      parts: [
        p('leather', [tint(body, skin), slab(flap, 0.006, 0.0015, scaleRgb(skin, 1.22)).rotateX(-0.3).translate(0, 0.012, 0.0345), box(0.018, 0.12, 0.006, -0.045, 0.006, -0.026, LEATHER), box(0.018, 0.12, 0.006, 0.045, 0.006, -0.026, LEATHER)]),
        p('metal', [cyl(0.0105, 0.0105, 0.004, BRASS, 16).rotateX(Math.PI / 2).translate(0, -0.012, 0.047), box(0.0022, 0.0125, 0.002, 0, -0.012, 0.05, BRONZE), box(0.0085, 0.002, 0.002, 0, -0.0085, 0.05, BRONZE), tint(new THREE.TorusGeometry(0.0052, 0.0011, 4, 10, Math.PI), BRONZE).rotateZ(Math.PI).translate(0, -0.0125, 0.05)]),
        p('metal', cases), p('metal', heads),
      ],
      pose: { way: 'stand', spin: 'sway', from: 0.45, pitch: 0.24 },
    };
  },
  /** A harness of no leather about one of the bright cylinders, its three sockets staring. */
  cylinderSling: () => {
    const [R, H] = [0.052, 0.13];
    const bright: Rgb = [0.72, 0.76, 0.8];
    const web: Rgb = [0.42, 0.24, 0.42];
    const sockets = [0, 1, 2].flatMap((i) => {
      const a = Math.PI / 2 + (i / 3) * Math.PI * 2;
      return [tint(new THREE.TorusGeometry(0.0115, 0.0034, 5, 14), BRASS).rotateX(Math.PI / 2).translate(Math.cos(a) * 0.026, H / 2 + 0.003, Math.sin(a) * 0.026)];
    });
    const straps: THREE.BufferGeometry[] = [];
    for (const y of [-0.036, 0.03]) straps.push(tint(new THREE.CylinderGeometry(R + 0.0035, R + 0.0035, 0.015, 26, 1, true), web).translate(0, y, 0), ring(R + 0.0035, 0.0016, scaleRgb(web, 1.4), 26).translate(0, y + 0.0075, 0), ring(R + 0.0035, 0.0016, scaleRgb(web, 1.4), 26).translate(0, y - 0.0075, 0));
    for (let i = 0; i < 4; i++) straps.push(box(0.013, 0.078, 0.004, 0, -0.003, R + 0.004, scaleRgb(web, 0.86)).rotateY(i * (Math.PI / 2) + 0.5));
    straps.push(tube([V(-R - 0.004, 0.03, 0), V(-R - 0.012, 0.09, 0.004), V(-0.02, 0.136, 0.012), V(0.03, 0.132, 0.004), V(R + 0.014, 0.088, -0.004), V(R + 0.004, 0.03, 0)], 0.0056, web, 5, 36));
    return {
      parts: [
        p('metal', lathe([[0, -H / 2], [R - 0.004, -H / 2], [R, -H / 2 + 0.004], [R, H / 2 - 0.004], [R - 0.004, H / 2], [0, H / 2]], bright, 26)),
        p('metal', sockets), p('leather', straps),
        p('glow', [0, 1, 2].map((i) => cyl(0.0085, 0.0085, 0.002, mixRgb(ANOMALY.green, [0.6, 0.9, 0.9], 0.45), 12).translate(Math.cos(Math.PI / 2 + (i / 3) * Math.PI * 2) * 0.026, H / 2 + 0.0015, Math.sin(Math.PI / 2 + (i / 3) * Math.PI * 2) * 0.026)), 0.7),
      ],
      pose: { way: 'stand', spin: 'round', pitch: 0.34 },
    };
  },
  /** The chain without its key: an open ring at the bottom of it. */
  silverChain: () => {
    const links: THREE.BufferGeometry[] = [];
    const n = 30;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const at = (t: number): THREE.Vector3 => V(Math.sin(t + Math.PI / 2) * 0.064 * (1 - 0.28 * Math.sin(t)), Math.sin(t) * 0.098, 0);
      const here = at(a);
      const ahead = at(a + 0.05).sub(here).normalize();
      const link = tint(new THREE.TorusGeometry(0.0074, 0.0021, 5, 12).scale(1.45, 1, 1), jitter(SILVER, i, 0.08));
      if (i % 2) link.rotateX(Math.PI / 2);
      links.push(link.rotateZ(Math.atan2(ahead.y, ahead.x)).translate(here.x, here.y, here.z));
    }
    links.push(tint(new THREE.TorusGeometry(0.0155, 0.0032, 6, 20, Math.PI * 1.72), SILVER).rotateZ(2.0).translate(0, -0.118, 0), box(0.02, 0.0085, 0.0085, 0, 0.098, 0, scaleRgb(SILVER, 0.9)), gem(0.0052, 1.4, [0.86, 0.88, 1]).translate(0, 0.098, 0.006));
    return { parts: [p('metal', links, 0.08)], pose: { way: 'stand', spin: 'sway', from: 0.3, pitch: 0.06, fill: 0.92 } };
  },
};

const STONES: Record<'star_stone' | 'shard' | 'echo', () => Curio> = {
  /** The Old Ones' five-pointed soapstone, grouped dots in its heart. */
  star_stone: () => ({
    parts: [
      p('bone', [star(0.1, 0.5, 0.03, SOAPSTONE), star(0.05, 0.62, 0.034, scaleRgb(SOAPSTONE, 1.18)).rotateZ(Math.PI / 5)]),
      p('glow', Array.from({ length: 16 }, (_, i) => {
        const inner = i >= 10;
        const a = Math.PI / 2 + (inner ? (i - 10) * (Math.PI * 2) / 5 : i * (Math.PI / 5));
        const r = i === 15 ? 0 : inner ? 0.018 : 0.036;
        return rivet(0.0034, mixRgb(ANOMALY.green, SOAPSTONE, 0.3)).translate(Math.cos(a) * r, Math.sin(a) * r, inner ? 0.0305 : 0.0225);
      }), 0.85),
    ],
    pose: { way: 'stand', spin: 'sway', from: 0.35, pitch: 0.08 },
  }),
  /** A splinter of the Shining Trapezohedron: nearly black, its edges lit by what is on the other side of it. */
  shard: () => {
    // A long crystal of five sides, no two alike, its two ends cut to a point off its middle.
    const rim = (y: number, r: number, off: number): THREE.Vector3[] => Array.from({ length: 5 }, (_, i) => {
      const a = off + (i / 5) * Math.PI * 2;
      const k = r * (1 + 0.2 * Math.sin(i * 2.9 + off));
      return V(Math.cos(a) * k, y + 0.012 * Math.sin(i * 1.9 + off), Math.sin(a) * k * 0.86);
    });
    const [top, low] = [rim(0.042, 0.043, 0.2), rim(-0.03, 0.049, 0.55)];
    const [tip, foot] = [V(0.012, 0.108, 0.006), V(-0.01, -0.098, 0)];
    const faces: THREE.Vector3[][] = [];
    const edges: [THREE.Vector3, THREE.Vector3][] = [];
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5;
      faces.push([tip, top[j], top[i]], [foot, low[i], low[j]], [top[i], top[j], low[i]], [top[j], low[j], low[i]]);
      edges.push([tip, top[i]], [foot, low[i]], [top[i], top[j]], [low[i], low[j]], [top[i], low[i]]);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(faces.flat());
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(faces.length * 6), 2));
    const vein = (a: THREE.Vector3, b: THREE.Vector3, r: number): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())), [1, 0.17, 0.36]).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    return {
      parts: [
        { geo: facets(geo, [0.34, 0.16, 0.26], 0.55), matter: 'metal' },
        p('glow', edges.map(([a, b], i) => vein(a, b, i % 5 === 4 ? 0.0011 : 0.0016)), 1),
        p('glow', [gem(0.0085, 1.8, [1, 0.3, 0.45]).translate(0.068, 0.05, 0.01), gem(0.0062, 1.6, [1, 0.3, 0.45]).translate(-0.064, 0.012, 0.022), gem(0.005, 1.6, [1, 0.3, 0.45]).translate(0.056, -0.052, -0.026)], 1),
      ],
      pose: { way: 'stand', spin: 'round', pitch: 0.12 },
    };
  },
  /** What a slain thing leaves: a cluster of green crystal, a pale heart in it. */
  echo: () => {
    const hue = ANOMALY.green;
    const spikes = [[0, 0, 0.13, 0.021, 0], [0.034, 0.01, 0.085, 0.016, -0.42], [-0.032, 0.014, 0.095, 0.0165, 0.4], [0.008, -0.03, 0.072, 0.014, 0.12], [-0.014, 0.036, 0.062, 0.0125, 0.22], [0.024, 0.034, 0.052, 0.011, -0.3]] as const;
    return {
      parts: [
        p('glow', spikes.map(([x, z, h, r, tilt], i) => gem(r, h / (2 * r), jitter(scaleRgb(hue, 0.78), i, 0.24)).rotateZ(tilt).translate(x, h * 0.42, z)), 0.72),
        p('glow', gem(0.0105, 3.2, mixRgb(BASE.bone, hue, 0.35)).translate(0.004, 0.058, 0.022), 1),
      ],
      pose: { way: 'stand', spin: 'round', pitch: 0.2 },
    };
  },
};

/** `#rrggbb` as a colour. */
const hex = (c: string): Rgb => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as unknown as Rgb;

/**
 * A chemist's paper opened out, a heap of crystals in the middle of it (the salts for the lamp oil, data/salts.ts). `long` is how long a
 * crystal is for its breadth and `flat` how flat: copper's are stout prisms, verdigris a crust of blades, the permanganate dark needles.
 */
function paper(c: Rgb, long: number, flat: number, size: number, n: number, seed: number): Curio {
  const half = 0.1;
  const steps = 18;
  const rise = (x: number, z: number): number => { // the folds it was carried in, thirds each way, and its corners never quite flat again
    const [u, v] = [Math.abs(x) / half, Math.abs(z) / half];
    const fold = (w: number): number => (w > 0.36 ? (w - 0.36) * 0.032 : 0);
    return fold(u) + fold(v) + 0.026 * (u * v) ** 2 * (1 + 0.5 * Math.sin(seed + Math.sign(x) * 2 + Math.sign(z) * 5)) + 0.0012 * Math.sin(x * 90 + z * 40 + seed);
  };
  const sheet = new THREE.PlaneGeometry(half * 2, half * 2, steps, steps).rotateX(-Math.PI / 2);
  const pos = sheet.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const [x, z] = [pos.getX(i), pos.getZ(i)];
    pos.setY(i, rise(x, z));
    const crease = Math.min(Math.abs(Math.abs(x) / half - 0.36), Math.abs(Math.abs(z) / half - 0.36));
    const dusted = Math.max(0, 1 - Math.hypot(x, z) / 0.075); // the salt's own stain about the heap
    col.set(mixRgb(scaleRgb([0.86, 0.79, 0.64], crease < 0.05 ? 0.8 : 1 - 0.1 * (Math.abs(x) + Math.abs(z)) / half), c, 0.55 * dusted), i * 3);
  }
  sheet.setAttribute('color', new THREE.BufferAttribute(col, 3));
  sheet.computeVertexNormals();
  const crystal = (i: number, r: number, h: number): THREE.BufferGeometry => {
    const g = merge([new THREE.CylinderGeometry(r, r, h, 6).toNonIndexed(), new THREE.ConeGeometry(r, r * 1.3, 6).translate(0, h / 2 + r * 0.65, 0).toNonIndexed(), new THREE.ConeGeometry(r, r * 1.1, 6).rotateX(Math.PI).translate(0, -h / 2 - r * 0.55, 0).toNonIndexed()].map((q) => tint(q, c)));
    return facets(g.scale(1, 1, flat), jitter(c, i + seed, 0.26), 0.3);
  };
  const heap = Array.from({ length: n }, (_, i) => {
    const u = Math.sqrt((i + 0.5) / n);
    const a = i * 2.39996 + seed;
    const far = i > n - 7 ? 1.35 + 0.35 * Math.abs(Math.sin(i * 3.1)) : 1; // a few rolled away from the rest
    const [x, z] = [Math.cos(a) * u * 0.052 * far, Math.sin(a) * u * 0.052 * far];
    const s = size * (0.72 + 0.62 * Math.abs(Math.sin(i * 7.7 + seed))) * (far > 1 ? 0.7 : 1);
    const lie = far > 1 ? Math.PI / 2 : 0.35 + 1.15 * Math.abs(Math.sin(i * 4.3 + seed)) * (0.4 + 0.6 * u);
    return crystal(i, s, s * long).rotateX(lie).rotateY(a + Math.sin(i * 5.9) * 1.3).translate(x, rise(x, z) + (far > 1 ? s * 0.8 : 0.006 + 0.034 * (1 - u * u)), z);
  });
  return { parts: [p('cloth', sheet), p('metal', heap, 0.1)], pose: { way: 'stand', spin: 'round', from: 0.5, pitch: 0.62, fill: 1.12 } };
}

const SALT_PAPERS: Record<SaltId, () => Curio> = {
  copper: () => paper(hex(SALTS.copper.crystal), 1.9, 1, 0.0082, 44, 1),
  verdigris: () => paper(hex(SALTS.verdigris.crystal), 2.6, 0.32, 0.0088, 58, 2),
  potash: () => paper(scaleRgb(hex(SALTS.potash.crystal), 0.72), 6.2, 1, 0.0044, 62, 3),
};

/** An oil for the lantern, standing in what it comes in: what it holds first, its glass over that. */
function oilOnShow(id: LanternOilId): Curio {
  const { parts } = oilVessel(id);
  const out: CurioPart[] = [];
  for (const matter of ['liquid', 'glow', 'cloth', 'metal', 'glass'] as const) if (parts[matter]) out.push(p(matter, parts[matter]!, matter === 'liquid' ? 0.42 : undefined));
  return { parts: out, pose: { way: 'stand', spin: 'round', from: id === 'petrol' ? 0.35 : 0.2, pitch: 0.16, fill: 0.92 } };
}
const LANTERN_FLASKS = Object.fromEntries(LANTERN_OIL_IDS.map((id) => [id, () => oilOnShow(id)])) as Record<LanternOilId, () => Curio>;

const ALL: Record<CurioId, () => Curio> = { ...RELICS, ...KEEPSAKES, ...STONES, ...SALT_PAPERS, ...LANTERN_FLASKS };

/** Every curio there is a form for. */
export const CURIO_IDS = Object.keys(ALL) as CurioId[];
export const isCurio = (id: string): id is CurioId => id in ALL;

/** A curio's parts and how it is held up to the light. */
export const curio = (id: CurioId): Curio => ALL[id]();

/**
 * The built idols and instruments (round 61; render/setShapes.ts): the sea-green idol of Bokrug on its pedestal, the pipes of the
 * daemon pipers, the tattered banner of Carcosa, the fallen star of the heath. In the piece's own frame, feet at the origin, facing
 * +z. Render only: geometry.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../core/rng';
import type { Prop } from '../world/props';
import { box, tileUv, tint } from './meshKit';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { capTint, roughen, stem, topCoat } from './propKit';
import type { Piece } from './propShapes';

const merged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(parts.some((g) => !g.index) ? parts.map((g) => (g.index ? g.toNonIndexed() : g)) : parts);
const SEA: Rgb = mixRgb(scaleRgb(BASE.seaGrey, 1.5), [0.3, 0.55, 0.45], 0.45);
const cylinder = (r0: number, r1: number, h: number, seg: number, y: number, c: Rgb): THREE.BufferGeometry => tint(tileUv(new THREE.CylinderGeometry(r1, r0, h, seg).translate(0, y + h / 2, 0), r0 * 6, h), c);

/** The idol: a carved sea-green saurian/toad-god crouched on a tiered Cyclopean plinth with splayed clawed limbs, ridged brow, recessed dark maw, deep-set glowing eyes, dorsal crest, and coiled tail. */
export function idol(p: Prop): Piece[] {
  const rng = createRng(p.seed * 31337 + 5);
  const tone = p.set?.tint ? mixRgb(SEA, p.set.tint, 0.55) : SEA;
  const s = p.h / 5;
  const plinth = s * 1.12;
  const parts: THREE.BufferGeometry[] = [
    // Tiered Cyclopean altar plinth with chamfered upper table and corner pilasters
    tileUv(box(p.w * 2.08, s * 0.48, p.d * 2.08, 0, s * 0.2 - 0.06, 0, scaleRgb(tone, 0.68), 1), p.w * 2, 1),
    tileUv(box(p.w * 1.76, s * 0.46, p.d * 1.76, 0, s * 0.66, 0, scaleRgb(tone, 0.78), 1), p.w * 1.8, 1),
    tileUv(box(p.w * 1.9, s * 0.24, p.d * 1.9, 0, s * 1.0, 0, scaleRgb(tone, 0.92), 1), p.w * 1.9, 0.4),
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    parts.push(tileUv(box(p.w * 0.26, s * 0.62, p.d * 0.26, sx * p.w * 0.86, s * 0.64, sz * p.d * 0.86, scaleRgb(tone, 0.84)), 0.5, 1));
  }
  const trim: THREE.BufferGeometry[] = [];
  // Hunched crouching torso, heavy belly, broad shoulder hump, and thick coiled tail
  const body = roughen(new THREE.SphereGeometry(s * 1.15, 14, 10).scale(1.12, 0.92, 1.38).translate(0, plinth + s * 0.95, -s * 0.1), 0.06, p.seed * 0.13);
  const hump = roughen(new THREE.SphereGeometry(s * 0.82, 14, 8).scale(1.18, 0.85, 1.0).translate(0, plinth + s * 1.56, s * 0.22), 0.05, p.seed * 0.17);
  parts.push(tint(tileUv(body, 2.5, 2.5), tone), tint(tileUv(hump, 2, 2), scaleRgb(tone, 1.04)));
  // Crouching muscular haunches & splayed bent forelimbs gripping the plinth edge
  for (const e of [-1, 1]) {
    parts.push(
      tint(tileUv(new THREE.SphereGeometry(s * 0.68, 14, 10).scale(0.85, 1.05, 1.15).translate(e * s * 0.96, plinth + s * 0.64, -s * 0.52), 2, 2), scaleRgb(tone, 0.88)), // haunch
      stem([e * s * 0.94, plinth + s * 1.38, s * 0.42], [e * s * 1.24, plinth + s * 0.72, s * 0.76], s * 0.34, s * 0.24, 12, scaleRgb(tone, 0.92)), // upper arm
      stem([e * s * 1.24, plinth + s * 0.72, s * 0.76], [e * s * 0.96, plinth + s * 0.1, s * 1.12], s * 0.24, s * 0.2, 12, scaleRgb(tone, 0.96)), // forearm
      tint(new THREE.CylinderGeometry(s * 0.28, s * 0.34, s * 0.2, 10).translate(e * s * 0.94, plinth + s * 0.1, s * 1.22), scaleRgb(tone, 1.02)), // splayed hand
    );
    // Carved claws gripping over the front rim
    for (let cl = -1; cl <= 1; cl++) {
      parts.push(tint(new THREE.ConeGeometry(s * 0.07, s * 0.26, 4).rotateX(Math.PI * 0.58).translate(e * s * 0.94 + cl * s * 0.14, plinth + s * 0.06, s * 1.4), scaleRgb(tone, 1.12)));
    }
  }
  // Thick stone tail curling around the back of the plinth
  const tailDir = p.seed % 2 ? 1 : -1;
  parts.push(
    stem([0, plinth + s * 0.45, -s * 1.15], [tailDir * s * 0.85, plinth + s * 0.25, -s * 1.48], s * 0.42, s * 0.26, 12, scaleRgb(tone, 0.82)),
    stem([tailDir * s * 0.85, plinth + s * 0.25, -s * 1.48], [tailDir * s * 1.32, plinth + s * 0.18, -s * 0.9], s * 0.26, s * 0.14, 10, scaleRgb(tone, 0.86)),
  );
  // Sculpted broad reptilian/toad head thrust forward: cranium, ridged brow, wide jaw, recessed dark maw
  const [hy, hz] = [plinth + s * 2.02, s * 1.18];
  parts.push(
    tint(tileUv(roughen(new THREE.SphereGeometry(s * 0.72, 14, 10).scale(1.24, 0.82, 1.12).translate(0, hy, hz), 0.05, p.seed * 0.23), 2, 2), scaleRgb(tone, 1.08)),
    tileUv(box(s * 1.32, s * 0.22, s * 0.72, 0, hy + s * 0.28, hz + s * 0.36, scaleRgb(tone, 1.16)), 1.4, 0.4), // jutting brow ridge
    tileUv(box(s * 1.18, s * 0.24, s * 0.92, 0, hy - s * 0.08, hz + s * 0.68, scaleRgb(tone, 1.06)), 1.2, 0.4), // upper snout
    tileUv(box(s * 1.04, s * 0.2, s * 0.82, 0, hy - s * 0.36, hz + s * 0.6, scaleRgb(tone, 0.94)), 1.0, 0.4), // lower jaw
  );
  // Dark recessed mouth gap and deeply shadowed eye sockets
  trim.push(box(s * 0.82, s * 0.14, s * 0.2, 0, hy - s * 0.21, hz + s * 1.08, scaleRgb(BASE.charcoal, 0.32)));
  for (const e of [-1, 1]) trim.push(box(s * 0.24, s * 0.15, s * 0.14, e * s * 0.48, hy + s * 0.12, hz + s * 0.72, scaleRgb(BASE.charcoal, 0.34)));
  // Tapered dorsal crest of overlapping jagged plates down the spine
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const hPlate = s * (0.56 - t * 0.28);
    parts.push(
      tint(new THREE.ConeGeometry(s * (0.16 - t * 0.05), hPlate, 4).scale(0.6, 1, 1.5).rotateX(-0.45 - t * 0.25).translate(0, plinth + s * 2.18 - t * s * 1.18, s * 0.45 - t * s * 1.75), scaleRgb(tone, 1.14 - t * 0.12)),
    );
  }
  // Small deep-set glowing reptilian orbs inside the shadowed eye sockets (muted so they don't blow out like neon squares)
  const rawEye = ANOMALY[p.set?.glow ?? 'green'];
  const eyeHue = scaleRgb(mixRgb(rawEye, BASE.bone, 0.1), rawEye[1] > 0.75 ? 0.72 : 0.88);
  const eyes = [-1, 1].map((e) => tint(new THREE.OctahedronGeometry(s * 0.095, 0).scale(1.15, 0.68, 0.7).translate(e * s * 0.48, hy + s * 0.12, hz + s * 0.78), eyeHue));
  const weathered = topCoat(merged(parts), mixRgb(tone, [0.22, 0.38, 0.28], 0.45), 0.25 + 0.1 * rng());
  return [{ mat: 'stone', geo: weathered }, { mat: 'trim', geo: merged(trim) }, { mat: 'glow', geo: merged(eyes), light: p.set?.lit, at: [0, s * 3.2, s * 2.2] }];
}

/**
 * The pipes: a cluster of black reeds of stone, no two of a height, each open at its top, on a low plinth. Round 117: on a plinth of two
 * steps, each pipe flaring to a lip over a dark mouth, girt with a band or two, a few of them leaning out from the rest.
 */
export function pipes(p: Prop): Piece[] {
  const c = scaleRgb(BASE.charcoal, 1.9);
  const parts: THREE.BufferGeometry[] = [cylinder(p.w * 1.5, p.w * 1.4, 0.22, 16, 0, scaleRgb(c, 0.75)), cylinder(p.w * 1.25, p.w * 1.18, 0.16, 16, 0.2, scaleRgb(c, 0.82))];
  for (let i = 0; i < 7; i++) {
    const [a, r] = [(i / 7) * Math.PI * 2 + p.seed * 0.01, i === 0 ? 0 : p.w * 0.85];
    const h = p.h * (i === 0 ? 1 : 0.45 + 0.4 * (((p.seed >> i) & 7) / 7));
    const tone = scaleRgb(c, 0.9 + 0.2 * (i % 2));
    const pipe = [cylinder(p.w * 0.28, p.w * 0.22, h, 14, 0.3, tone), cylinder(p.w * 0.22, p.w * 0.3, 0.3, 14, 0.3 + h, tone)]; // its shaft, and its lip flaring out
    pipe.push(capTint(cylinder(p.w * 0.3, p.w * 0.3, 0.02, 14, 0.6 + h, tone), scaleRgb(c, 0.18))); // the dark mouth inside the lip
    for (const t of [0.35, 0.7].slice(0, 1 + ((p.seed >> (i + 2)) & 1))) pipe.push(cylinder(p.w * 0.27, p.w * 0.27, 0.12, 14, 0.3 + h * t, tone)); // a band, in its own stone
    const lean = i && ((p.seed >> (i + 4)) & 3) === 0 ? 0.08 : 0; // one now and then leaning out from the rest
    parts.push(...pipe.map((g) => g.rotateZ(lean).rotateY(-a).translate(Math.cos(a) * r, 0, Math.sin(a) * r)));
  }
  return [{ mat: 'stone', geo: merged(parts) }];
}

/**
 * A banner on a pole: a long strip of cloth hung from a crosspiece, torn at its foot. Round 117: the cloth hangs in folds and its foot is
 * torn ragged, a sign is worked on it in a darker thread, the crosspiece ends in finials and a cord hangs from either end.
 */
export function banner(p: Prop): Piece[] {
  const iron = scaleRgb(BASE.charcoal, 2);
  const pole = [cylinder(0.12, 0.08, p.h, 8, 0, iron), box(p.w * 2, 0.08, 0.08, 0, p.h * 0.93, 0, iron), tint(new THREE.SphereGeometry(0.1, 14, 10).translate(0, p.h + 0.05, 0), iron)];
  for (const e of [-1, 1]) pole.push(tint(new THREE.ConeGeometry(0.06, 0.2, 8).translate(e * (p.w + 0.08), p.h * 0.93, 0).rotateZ(0), iron));
  const [cw, ch] = [p.w * 1.84, p.h * 0.62];
  const cloth = new THREE.BoxGeometry(cw, ch, 0.03, 8, 10, 1).translate(0, -ch / 2, 0);
  const pos = cloth.getAttribute('position');
  for (let i = 0; i < pos.count; i++) { // its folds, and its foot torn ragged
    const [x, y] = [pos.getX(i), pos.getY(i)];
    pos.setZ(i, pos.getZ(i) + Math.sin((x / cw) * Math.PI * 4 + p.seed) * 0.06 * (0.2 - y / ch)); // (its head behind the crosspiece's face)
    if (y < -ch + 1e-3) pos.setY(i, y + ch * 0.22 * ((((p.seed >> Math.round((x / cw + 0.5) * 8)) & 3) / 3) * (Math.round((x / cw + 0.5) * 8) % 2 ? 1 : 0.4)));
  }
  cloth.computeVertexNormals();
  const gold = mixRgb(BASE.bone, [0.9, 0.75, 0.3], 0.5);
  const sign: THREE.BufferGeometry[] = []; // a sign worked in it: three hooked strokes from a ring (Carcosa's, for the eye that knows it)
  const [sy, sr] = [p.h * 0.93 - ch * 0.42, Math.min(cw, ch) * 0.16];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
    sign.push(box(0.06, sr * 1.6, 0.02, 0, 0, 0, scaleRgb(gold, 0.42)).translate(0, sr * 0.8, 0).rotateZ(a).translate(0, sy, 0.05));
    sign.push(box(sr * 0.6, 0.06, 0.02, 0, 0, 0, scaleRgb(gold, 0.42)).translate(sr * 0.3, sr * 1.6, 0).rotateZ(a).translate(0, sy, 0.05));
  }
  const cords = [-1, 1].map((e) => box(0.03, p.h * 0.25, 0.03, e * (p.w - 0.05), p.h * 0.93 - p.h * 0.125, 0.02, scaleRgb(gold, 0.7)));
  return [{ mat: 'wood', geo: merged(pole) }, { mat: 'cloth', geo: merged([tint(cloth.translate(0, p.h * 0.93 - 0.04, 0.06), gold), ...cords]) }, { mat: 'trim', geo: merged(sign) }];
}

/**
 * The fallen star: a composite jagged iron-slag meteorite embedded in a scorched impact crater with angular ejecta clods and shattered
 * splinters. Recessed crystalline fissure veins gleam from within deep clefts between its fused rock lobes rather than protruding rods.
 */
export function meteor(p: Prop): Piece[] {
  const rng = createRng(p.seed * 54323 + 11);
  const slag = scaleRgb(BASE.charcoal, 1.55);
  const scorched = scaleRgb(BASE.charcoal, 0.85);
  const earth = scaleRgb(mixRgb(BASE.charcoal, BASE.rust, 0.38), 1.25);
  const rockParts: THREE.BufferGeometry[] = [
    // Primary pitted meteoric mass, sunk deep into its crater
    tint(tileUv(roughen(new THREE.IcosahedronGeometry(p.w * 0.84, 1).scale(1.06, 0.76, 0.92), 0.18, p.seed * 0.07).translate(0, p.w * 0.54, 0), 2.2, 2.2), slag),
  ];
  // Three to four fused jagged slag lobes jutting from the main mass, leaving deep clefts between them
  const lobes = 3 + (p.seed % 2);
  const cleftAngles: number[] = [];
  for (let k = 0; k < lobes; k++) {
    const a = (k / lobes) * Math.PI * 2 + rng() * 0.45;
    cleftAngles.push(a + Math.PI / lobes);
    const lr = p.w * (0.42 + rng() * 0.18);
    const ly = p.w * (0.36 + rng() * 0.36);
    const dist = p.w * (0.42 + rng() * 0.16);
    const lobe = roughen(new THREE.IcosahedronGeometry(lr, 0).scale(1.15, 0.75 + rng() * 0.45, 0.9), 0.16, p.seed * 0.1 + k * 7);
    rockParts.push(tint(tileUv(lobe.rotateY(rng() * 3).rotateZ((rng() - 0.5) * 0.5).translate(Math.cos(a) * dist, ly, Math.sin(a) * dist), 1.6, 1.6), scaleRgb(slag, 0.82 + 0.24 * (k % 2))));
  }
  // Scorched inner crater collar around the buried foot
  rockParts.push(tint(new THREE.CylinderGeometry(p.w * 1.15, p.w * 1.28, 0.12, 20).translate(0, 0.04, 0), scorched));
  // Thrown-up crater rim clods with varied angular silhouettes
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2 + p.seed * 0.1;
    const r = p.w * (1.36 + 0.18 * rng());
    const s = p.w * (0.34 + 0.16 * rng());
    const clod = roughen(new THREE.IcosahedronGeometry(s, 0).scale(1.35, 0.48 + 0.2 * (k % 2), 0.85), 0.14, p.seed + k * 3);
    rockParts.push(tint(clod.rotateY(-a + (rng() - 0.5) * 0.4).translate(Math.cos(a) * r, s * 0.22, Math.sin(a) * r), scaleRgb(earth, 0.78 + 0.22 * (k % 3))));
  }
  // Angular meteoric splinters thrown clear of the rim
  for (let k = 0; k < 6; k++) {
    const a = k * 1.12 + rng() * 0.45;
    const dist = p.w * (1.85 + rng() * 0.55);
    const sh = p.w * (0.12 + rng() * 0.12);
    rockParts.push(tint(new THREE.OctahedronGeometry(sh, 0).scale(1.3, 0.55, 0.75).rotateY(a).rotateZ((rng() - 0.5) * 0.4).translate(Math.cos(a) * dist, sh * 0.35, Math.sin(a) * dist), scaleRgb(slag, 0.85 + 0.25 * (k % 2))));
  }
  // Recessed glowing crystalline veins nestled deep inside the clefts between the rock lobes (never protruding rods)
  const hue = ANOMALY[p.set?.glow ?? 'magenta'];
  const coreGlow = scaleRgb(mixRgb(hue, BASE.bone, 0.15), 0.9);
  const dimGlow = scaleRgb(mixRgb(hue, BASE.charcoal, 0.38), 0.74);
  const veins: THREE.BufferGeometry[] = [];
  for (let k = 0; k < cleftAngles.length; k++) {
    const a = cleftAngles[k]!;
    const r0 = p.w * 0.62;
    const y0 = p.w * (0.48 + 0.14 * (k % 2));
    // Faceted crystalline cluster nestled in the fissure mouth
    veins.push(tint(new THREE.OctahedronGeometry(p.w * 0.16, 0).scale(0.85, 1.35, 0.85).rotateZ((rng() - 0.5) * 0.5).rotateY(a).translate(Math.cos(a) * r0, y0, Math.sin(a) * r0), coreGlow));
    // Flanking stepped glowing mineral slivers hugging the crevice
    for (const step of [-1, 1]) {
      const a2 = a + step * 0.24;
      const y2 = y0 + step * p.w * 0.14;
      veins.push(tint(new THREE.OctahedronGeometry(p.w * 0.1, 0).scale(1.2, 0.7, 0.7).rotateY(a2).translate(Math.cos(a2) * (r0 * 1.06), Math.max(0.18, y2), Math.sin(a2) * (r0 * 1.06)), dimGlow));
    }
  }
  // Crown cleft glimmer recessed near the summit
  veins.push(tint(new THREE.OctahedronGeometry(p.w * 0.14, 0).scale(1.1, 0.65, 0.9).translate((rng() - 0.5) * p.w * 0.2, p.w * 0.92, (rng() - 0.5) * p.w * 0.2), coreGlow));
  return [{ mat: 'stone', geo: merged(rockParts) }, { mat: 'glow', geo: merged(veins), light: p.set?.lit, at: [0, p.w * 1.2, 0] }];
}

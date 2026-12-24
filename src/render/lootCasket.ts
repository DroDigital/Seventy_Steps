/**
 * The Echo casket (2026-12-10, rebuilt from the round-18 chest): a planked chest on four feet, cornered, banded and riveted in iron, with
 * rope handles' iron loops at its ends and a padlock hanging open from its staple; its domed lid stands back on its hinge, and inside, on a
 * lining of black velvet, lies a heap of Echoes as green crystals whose light climbs out in motes. Where a secret holds a shard of the
 * Shining Trapezohedron (2026-11-29) the light is magenta and the black stone turns over the chest with chips of it about it.
 * The names a pose moves: `casket-lid`, `casket-lock`, `cache-light`, `casket-rise-<i>`, `casket-halo`, `shard-stone`, `shard-chips`.
 */
import * as THREE from 'three';
import type { Figure } from './figures';
import { box, tint } from './meshKit';
import { gem, jitter, lootSkeleton, loop, merge, named, put, ring, rivet, shadeLow } from './lootKit';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';

export const CASKET = {
  w: 0.62, d: 0.42, h: 0.3, foot: 0.03, // the chest's body, and its feet under it
  hinge: [0, 0.33, -0.21] as const, // where the lid turns: the top of the back wall
  open: -1.95, // the lid's rest, thrown back (radians about x)
  rise: 3, // groups of motes climbing out of it
};

const WOOD = scaleRgb(mixRgb(BASE.rust, BASE.charcoal, 0.42), 1.3);
const IRON = scaleRgb(BASE.charcoal, 1.65);
const BRASS: Rgb = [0.6, 0.44, 0.22];
const VELVET: Rgb = [0.13, 0.08, 0.11];

/** The ordinary casket: Echoes alone, in Void Green. */
export const cacheFigure = (): Figure => casket(ANOMALY.green, false);

/** A secret's casket that holds a shard of the Trapezohedron too: Eldritch Magenta, and the shard over it, so it is known from afar. */
export const shardCacheFigure = (): Figure => casket(ANOMALY.magenta, true);

function casket(hue: Rgb, shard: boolean): Figure {
  const f = lootSkeleton();
  const { w, d, h, foot } = CASKET;
  const [hw, hd, y0] = [w / 2, d / 2, foot];
  const plank = scaleRgb(WOOD, 1.45);
  // The body: a floor, and walls of three boards each, their seams a shade darker where they meet.
  const wood: THREE.BufferGeometry[] = [box(w - 0.04, 0.04, d - 0.04, 0, y0 + 0.02, 0, WOOD)];
  for (let i = 0; i < 3; i++) {
    const [y, c] = [y0 + 0.05 + i * 0.1, jitter(plank, i)];
    wood.push(box(w, 0.096, 0.04, 0, y, hd - 0.02, c), box(w, 0.096, 0.04, 0, y, -hd + 0.02, jitter(plank, i + 3)));
    wood.push(box(0.04, 0.096, d - 0.08, hw - 0.02, y, 0, jitter(WOOD, i + 6)), box(0.04, 0.096, d - 0.08, -hw + 0.02, y, 0, jitter(WOOD, i + 9)));
  }
  for (const x of [-hw + 0.06, hw - 0.06]) for (const z of [-hd + 0.06, hd - 0.06]) wood.push(box(0.07, foot, 0.07, x, foot / 2, z, scaleRgb(WOOD, 0.8)));
  put(f, f.body, shadeLow(merge(wood), 0.5, h), 'wood');
  // The iron: corners bent about each upright edge, bands at the foot and the lip, a staple, and the handles' loops at the ends.
  const iron: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    iron.push(box(0.07, h - 0.01, 0.008, sx * (hw - 0.03), y0 + h / 2, sz * (hd + 0.004), IRON), box(0.008, h - 0.01, 0.07, sx * (hw + 0.004), y0 + h / 2, sz * (hd - 0.03), IRON));
  }
  for (const y of [y0 + 0.03, y0 + h - 0.025]) {
    for (const sz of [-1, 1]) iron.push(box(w + 0.012, 0.026, 0.006, 0, y, sz * (hd + 0.006), IRON));
    for (const sx of [-1, 1]) iron.push(box(0.006, 0.026, d + 0.012, sx * (hw + 0.006), y, 0, IRON));
  }
  for (const sx of [-1, 1]) {
    iron.push(box(0.006, 0.07, 0.13, sx * (hw + 0.008), y0 + 0.2, 0, scaleRgb(IRON, 0.85)));
    iron.push(loop(0.045, 0.008, IRON).rotateY(Math.PI / 2).rotateZ(sx * 0.35).translate(sx * (hw + 0.016), y0 + 0.17, 0));
  }
  iron.push(box(0.05, 0.08, 0.01, 0, y0 + h - 0.06, hd + 0.008, scaleRgb(IRON, 0.85)), loop(0.016, 0.005, IRON).rotateX(-Math.PI / 2).translate(0, y0 + h - 0.06, hd + 0.012));
  put(f, f.body, merge(iron), 'metal', 0.06);
  const studs: THREE.BufferGeometry[] = [];
  for (const y of [y0 + 0.03, y0 + h - 0.025]) for (const x of [-0.19, -0.06, 0.06, 0.19]) for (const sz of [-1, 1]) studs.push(rivet(0.009, BRASS).translate(x, y, sz * (hd + 0.01)));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0.09, 0.2]) studs.push(rivet(0.009, BRASS).translate(sx * (hw - 0.03), y0 + y, sz * (hd + 0.01)));
  put(f, f.body, merge(studs), 'metal', 0.3);
  put(f, f.body, box(w - 0.09, 0.02, d - 0.09, 0, y0 + 0.13, 0, VELVET), 'cloth'); // the lining the Echoes lie on, raised so they show over the lip
  lid(f, plank);
  lock(f);
  contents(f, hue, shard);
  return f;
}

/** The domed lid on its hinge, thrown back: boards over a frame, its two straps and its hasp. */
function lid(f: Figure, plank: Rgb): void {
  const { w, d, hinge, open } = CASKET;
  const r = d / 2;
  const g = named(f.body, 'casket-lid', hinge[1], hinge[0], hinge[2]);
  g.rotation.x = open;
  put(f, g, merge([half(r, w, plank, true).translate(0, 0, r), box(w - 0.02, 0.018, d - 0.02, 0, 0.009, r, scaleRgb(plank, 0.6))]), 'wood'); // its boards, and its underside, seen while it stands open
  const straps = [-0.2, 0.2].map((x) => half(r + 0.007, 0.04, IRON, false).translate(x, 0, r));
  straps.push(box(0.05, 0.075, 0.008, 0, -0.03, d + 0.004, IRON)); // the hasp that hangs from its front edge
  put(f, g, merge(straps), 'metal', 0.06);
}

/** Half a cylinder along x, domed upward, its flat face at y 0 and its middle at z 0 (`ends`: its two half-discs closed). */
const half = (r: number, len: number, c: Rgb, ends: boolean): THREE.BufferGeometry =>
  tint(new THREE.CylinderGeometry(r, r, len, 8, 1, !ends, 0, Math.PI).rotateZ(Math.PI / 2), c);

/** The padlock hanging open from the staple, to swing a little as the lid breathes. */
function lock(f: Figure): void {
  const { h, d, foot } = CASKET;
  const g = named(f.body, 'casket-lock', foot + h - 0.06, 0, d / 2 + 0.016);
  const body = [box(0.052, 0.05, 0.022, 0, -0.06, 0.004, BRASS), box(0.012, 0.016, 0.004, 0, -0.065, 0.016, scaleRgb(BRASS, 0.4))];
  body.push(loop(0.018, 0.005, scaleRgb(IRON, 1.2)).translate(0, -0.036, 0.004).rotateY(0.6)); // its shackle, sprung and turned aside
  put(f, g, merge(body), 'metal', 0.25);
}

/** The Echoes inside: a heap of crystals, a pale heart, motes climbing out in groups, a ring on the ground; and a shard's stone over it. */
function contents(f: Figure, hue: Rgb, shard: boolean): void {
  const pale = mixRgb(BASE.bone, hue, 0.4);
  const light = named(f.root, 'cache-light', CASKET.foot + 0.14);
  const heap: THREE.BufferGeometry[] = [];
  const PIECES = [[-0.17, 0.03, 0.17, 0.06, 0.3], [0.0, -0.04, 0.27, 0.075, -0.1], [0.16, 0.05, 0.15, 0.052, 0.4], [-0.05, 0.09, 0.13, 0.046, -0.5], [0.1, -0.09, 0.11, 0.04, 0.6], [-0.12, -0.08, 0.1, 0.04, -0.3], [0.2, -0.06, 0.08, 0.035, 0.2]] as const;
  PIECES.forEach(([x, z, ht, r, tilt], i) => heap.push(gem(r, ht / (2 * r), jitter(hue, i, 0.2)).rotateZ(tilt).rotateX(tilt * 0.6).translate(x, ht * 0.38, z)));
  put(f, light, merge(heap), 'glow', 0.95);
  put(f, light, gem(0.045, 3.6, pale).translate(0.0, 0.17, -0.03), 'glow');
  for (let i = 0; i < CASKET.rise; i++) {
    const g = named(f.root, `casket-rise-${i}`, 0.3);
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + i * 1.1;
      const r = 0.08 + 0.06 * ((i + k) % 2);
      parts.push(gem(0.016 + 0.008 * ((i + k) % 2), 1.9, k % 2 ? hue : pale).translate(Math.cos(a) * r, k * 0.05, Math.sin(a) * r));
    }
    put(f, g, merge(parts), 'glow');
  }
  const halo = named(f.root, 'casket-halo', 0.02);
  put(f, halo, merge([ring(0.46, 0.006, scaleRgb(hue, 0.5)), ring(0.56, 0.003, scaleRgb(hue, 0.32), 32)]), 'glow', 0.8);
  if (!shard) return;
  const stone = named(f.root, 'shard-stone', 0.78);
  put(f, stone, tint(new THREE.DodecahedronGeometry(0.1, 0).scale(0.8, 1.35, 0.8), scaleRgb(BASE.charcoal, 0.7)), 'stone');
  const veins: THREE.BufferGeometry[] = [];
  for (const [a, tilt] of [[0, 0.45], [2.1, -0.35], [4.2, 0.25]] as const) {
    veins.push(gem(0.03, 3.4, mixRgb(hue, [0.85, 0.08, 0.1], 0.55)).scale(0.6, 1, 0.6).rotateZ(tilt).translate(Math.sin(a) * 0.062, 0, Math.cos(a) * 0.062));
  }
  put(f, stone, merge(veins), 'glow');
  const chips = named(f.root, 'shard-chips', 0.78);
  const bits: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    bits.push(tint(new THREE.TetrahedronGeometry(0.022 + 0.006 * (i % 2), 0), i % 2 ? scaleRgb(BASE.charcoal, 0.8) : mixRgb(hue, [0.85, 0.08, 0.1], 0.4)).translate(Math.cos(a) * 0.19, 0.04 * Math.sin(a * 2), Math.sin(a) * 0.19));
  }
  put(f, chips, merge(bits), 'glow', 0.6);
}


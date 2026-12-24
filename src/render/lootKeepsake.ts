/**
 * A keepsake (data/keepsakes.ts; 2026-12-10, rebuilt from 2026-11-29's): a small reliquary of dark wood on a folded cloth, a corner of the
 * cloth turned back and a ribbon run out from under it; brass at its corners, a lattice of brass over its sides, little ball feet, and a
 * stepped lid with a ring on it, shut but for the thing inside that stirs now and then and lifts it a crack, warm light leaking from the
 * seam. Over it stands a shard of warm light with motes turning about it: warm where the Echo casket is green, so the two are never
 * taken for one another. The names a pose moves: `keep-lid`, `keep-seam`, `cache-light`, `cache-orbit`, `keep-halo`.
 */
import type * as THREE from 'three';
import type { Figure } from './figures';
import { box } from './meshKit';
import { gem, jitter, lootSkeleton, merge, motes, named, put, ring, rivet, shadeLow } from './lootKit';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';

export const KEEPSAKE = { w: 0.36, d: 0.24, h: 0.15, y0: 0.032, hinge: [0, 0.182, -0.12] as const };

const BRASS: Rgb = [0.74, 0.55, 0.26];
const BRIGHT: Rgb = [0.95, 0.8, 0.5];
const CLOTH: Rgb = [0.3, 0.12, 0.13]; // an old red, faded

export function keepsakeFigure(): Figure {
  const f = lootSkeleton();
  const { w, d, h, y0 } = KEEPSAKE;
  const wood = mixRgb(BASE.rust, BASE.charcoal, 0.6);
  // The cloth: folded twice, a corner turned back over itself, and a ribbon run out from under the box.
  const cloth = [box(0.58, 0.012, 0.46, 0, 0.006, 0, CLOTH), box(0.5, 0.01, 0.38, 0.02, 0.017, 0.01, scaleRgb(CLOTH, 1.2))];
  cloth.push(box(0.16, 0.008, 0.16, 0, 0, 0, scaleRgb(CLOTH, 0.8)).rotateY(Math.PI / 4).translate(0.2, 0.025, 0.14), box(0.05, 0.004, 0.3, 0, 0.024, 0, [0.6, 0.48, 0.24]).rotateY(-0.7).translate(-0.2, 0, 0.12));
  put(f, f.body, shadeLow(merge(cloth), 0.7, 0.05), 'cloth');
  // The box on its ball feet: its sides panelled, a shade apart.
  const body = [box(w - 0.02, h, d - 0.02, 0, y0 + h / 2, 0, wood)];
  for (const [i, z] of [[0, d / 2], [1, -d / 2]] as const) body.push(box(w - 0.06, h - 0.04, 0.008, 0, y0 + h / 2, z, jitter(scaleRgb(wood, 1.3), i)));
  for (const [i, x] of [[2, w / 2], [3, -w / 2]] as const) body.push(box(0.008, h - 0.04, d - 0.06, x, y0 + h / 2, 0, jitter(scaleRgb(wood, 1.2), i)));
  put(f, f.body, shadeLow(merge(body), 0.6, 0.2), 'wood');
  // Its brass: the corners, a lattice over the panels, the feet, the lock plate and its keyhole.
  const metal: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    metal.push(box(0.024, h + 0.006, 0.024, sx * (w / 2 - 0.008), y0 + h / 2, sz * (d / 2 - 0.008), BRASS), rivet(0.016, BRASS).translate(sx * (w / 2 - 0.03), y0 - 0.012, sz * (d / 2 - 0.03)));
  }
  for (const t of [-1, 1]) for (const sz of [-1, 1]) metal.push(box(0.36, 0.006, 0.006, 0, 0, 0, BRASS).rotateZ(t * 0.36).translate(0, y0 + h / 2, sz * (d / 2 + 0.006)));
  for (const t of [-1, 1]) for (const sx of [-1, 1]) metal.push(box(0.006, 0.006, 0.24, 0, 0, 0, BRASS).rotateX(t * 0.5).translate(sx * (w / 2 + 0.006), y0 + h / 2, 0));
  metal.push(box(0.06, 0.07, 0.01, 0, y0 + h - 0.04, d / 2 + 0.01, scaleRgb(BRASS, 1.15)), box(0.01, 0.022, 0.004, 0, y0 + h - 0.045, d / 2 + 0.016, scaleRgb(BASE.charcoal, 0.8)));
  put(f, f.body, merge(metal), 'metal', 0.4);
  // The seam of light under the lid, seen as it lifts.
  const seam = named(f.root, 'keep-seam', y0 + h - 0.002);
  put(f, seam, box(w - 0.04, 0.008, d - 0.04, 0, 0, 0, BRIGHT), 'glow');
  lid(f, wood);
  // The shard of warm light over it, clear of tall grass, and the motes turning about it.
  const light = named(f.root, 'cache-light', 0.38);
  put(f, light, merge([gem(0.05, 3.4, BRIGHT).translate(0, 0.3, 0), gem(0.028, 2.2, BRASS).translate(0, 0.56, 0), gem(0.018, 2, BRIGHT).translate(0, 0.08, 0)]), 'glow');
  const orbit = named(f.root, 'cache-orbit', 0.34);
  put(f, orbit, motes(8, 0.26, 0.07, 0.15, 0.022, BRASS, BRIGHT), 'glow');
  const halo = named(f.root, 'keep-halo', 0.03);
  put(f, halo, merge([ring(0.4, 0.005, scaleRgb(BRASS, 0.6)), ring(0.47, 0.003, scaleRgb(BRASS, 0.4), 32)]), 'glow', 0.8);
  return f;
}

/** The stepped lid on its hinge at the back, shut: two tiers, a brass rim and a ring to lift it by. */
function lid(f: Figure, wood: Rgb): void {
  const { w, d, hinge } = KEEPSAKE;
  const g = named(f.body, 'keep-lid', hinge[1], hinge[0], hinge[2]);
  const z = d / 2;
  put(f, g, shadeLow(merge([box(w + 0.02, 0.03, d + 0.02, 0, 0.015, z, scaleRgb(wood, 1.3)), box(w - 0.08, 0.025, d - 0.08, 0, 0.042, z, scaleRgb(wood, 1.45))]), 0.8, 0.06), 'wood');
  const rim = [box(w + 0.026, 0.01, d + 0.026, 0, 0.005, z, BRASS), box(w - 0.07, 0.006, d - 0.07, 0, 0.032, z, BRASS)];
  rim.push(ring(0.034, 0.007, BRASS, 12).translate(0, 0.061, z), box(0.02, 0.012, 0.02, 0, 0.06, z, BRASS));
  put(f, g, merge(rim), 'metal', 0.45);
}

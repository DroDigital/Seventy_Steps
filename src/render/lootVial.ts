/**
 * A Silver Vial of West's Reagent (2026-12-10, rebuilt from the round-18 flask on a block): a short turned pedestal of old stone, a dish
 * on its top where a ring of the green has dried, and in a silver cradle of three prongs the vial itself, slender glass under a chased
 * silver cap, the Reagent in it lit from within. It beats as a heart does, twice and a rest, and bubbles climb through it. The names a
 * pose moves: `vial-core` (the heart of its light), `vial-bubbles`, `vial-halo`.
 */
import type { Figure } from './figures';
import { cyl, gem, lathe, lootSkeleton, merge, named, put, ring, rivet, shadeLow } from './lootKit';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';

export const VIAL = { top: 0.3, glass: 0.16, bubbles: 3 };

const SILVER: Rgb = [0.72, 0.74, 0.78];
const GLASS: Rgb = [0.7, 0.8, 0.74];

export function vialFigure(): Figure {
  const f = lootSkeleton();
  const stone = scaleRgb(BASE.seaGrey, 1.45);
  const { top } = VIAL;
  // The pedestal: a broad foot, a waisted shaft with a collar, and a shallow dish.
  const plinth = lathe([[0, 0], [0.17, 0], [0.17, 0.035], [0.13, 0.05], [0.09, 0.07], [0.07, 0.14], [0.085, 0.16], [0.085, 0.175], [0.065, 0.19], [0.07, 0.25], [0.12, 0.275], [0.13, top - 0.01], [0.11, top], [0, top - 0.008]], stone, 10);
  put(f, f.body, shadeLow(plinth, 0.5, top), 'stone');
  put(f, f.body, ring(0.07, 0.006, mixRgb(ANOMALY.green, BASE.seaGrey, 0.5), 16).translate(0, top - 0.005, 0), 'glow', 0.5); // where the Reagent has run and dried
  // The silver: the cradle's foot and three prongs, and the vial's cap with a ring at its crown.
  const silver = [cyl(0.05, 0.055, 0.012, SILVER, 10).translate(0, top + 0.006, 0)];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    silver.push(cyl(0.004, 0.005, 0.075, SILVER, 4).rotateZ(-0.12).rotateY(-a).translate(Math.cos(a) * 0.036, top + 0.045, Math.sin(a) * 0.036), rivet(0.007, SILVER).translate(Math.cos(a) * 0.04, top + 0.082, Math.sin(a) * 0.04));
  }
  const g0 = top + 0.012; // the vial's foot
  const capAt = g0 + VIAL.glass;
  silver.push(lathe([[0.022, capAt - 0.01], [0.026, capAt - 0.008], [0.026, capAt + 0.012], [0.02, capAt + 0.02], [0.014, capAt + 0.03], [0.004, capAt + 0.034]], SILVER, 10));
  silver.push(ring(0.012, 0.003, SILVER, 10).rotateX(Math.PI / 2).translate(0, capAt + 0.046, 0));
  put(f, f.body, merge(silver), 'metal', 0.35);
  // The glass and the Reagent in it.
  const green = ANOMALY.green;
  put(f, f.body, lathe([[0.006, g0 + 0.004], [0.024, g0 + 0.006], [0.025, g0 + 0.12], [0.02, g0 + 0.14], [0, g0 + 0.142]], mixRgb(green, BASE.bone, 0.15), 10), 'liquid');
  put(f, f.body, lathe([[0, g0], [0.026, g0], [0.03, g0 + 0.01], [0.03, g0 + 0.125], [0.024, capAt - 0.012], [0.022, capAt]], GLASS, 10), 'glass');
  const core = named(f.root, 'vial-core', g0 + 0.07);
  put(f, core, gem(0.016, 3.2, mixRgb(green, BASE.bone, 0.45)), 'glow');
  const bubbles = named(f.root, 'vial-bubbles', g0);
  for (let i = 0; i < VIAL.bubbles; i++) {
    const b = named(bubbles, `vial-bubble-${i}`, 0.02, 0.012 * Math.cos(i * 2.1), 0.012 * Math.sin(i * 2.1));
    put(f, b, rivet(0.004 + 0.002 * (i % 2), mixRgb(green, BASE.bone, 0.6)), 'glow');
  }
  const halo = named(f.root, 'vial-halo', 0.015);
  put(f, halo, merge([ring(0.3, 0.005, scaleRgb(green, 0.5)), ring(0.36, 0.003, scaleRgb(green, 0.32), 32)]), 'glow', 0.8);
  return f;
}

/** Where a bubble is at `time`: its height in the vial (0 at its foot) and its size, the three rising one after another and bursting at the top. */
export function bubbleAt(i: number, time: number): { y: number; size: number } {
  const u = (time * 0.45 + i / VIAL.bubbles) % 1;
  return { y: 0.012 + u * 0.12, size: u > 0.92 ? (1 - u) / 0.08 : Math.min(1, u * 6) };
}

/** The Reagent's beat: two strokes close together and a rest, about one a second; 0 to 1. */
export function heartbeat(time: number): number {
  const u = (time * 0.95) % 1;
  const stroke = (at: number, k: number): number => k * Math.exp(-(((u - at) / 0.055) ** 2));
  return Math.min(1, stroke(0.08, 1) + stroke(0.28, 0.7));
}

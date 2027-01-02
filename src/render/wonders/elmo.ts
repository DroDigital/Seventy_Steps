/**
 * St Elmo's fire on the blasted heath (2026-12-31; docs/SKIES.md, Part II; data/wonders.ts ELMO). The Colour Out of Space: "all the farm was shining with the hideous unknown blend of colour;
 * trees, buildings, and even such grass and herbage as had not been wholly changed [...] The boughs were all straining skyward, tipped with tongues of foul flame"; "a thousand tiny points of
 * faint and unhallowed radiance, tipping each bough like the fire of St Elmo". The yard's own trees burn in the Colour itself (render/lore/placesAColour.ts); this is what has gone out from it
 * over the heath: on every bare tree a small brush of cold light at the end of each twig, which goes where the twig goes in the wind. It comes in slow surges outward from the well, tree after
 * tree, and is brightest near it, and in a thunderstorm, as the sailors' was; and now and then one tree brightens and sinks by itself, all of it together, slowly, as if something under it breathed. Their hue is one nobody could settle on: pale, and never the same twice. Render only.
 */

import { ELMO } from '../../data/wonders';
import { chunkContent, type Prop } from '../../world/chunks';
import { worldLayout } from '../../world/placements';
import { floraReady } from '../floraData';
import type { FloraTip } from '../floraKit';
import { blown } from '../windField';
import { worldUniforms } from '../worldMaterial';
import { chunksWithin } from './beds';
import { FLECK, type Flecks } from './flecks';
import type { GlowLights } from './glowLights';
import { twigsOf } from './twigs';
import type { Wonder } from './wonder';

interface Lit { x: number; y: number; z: number; tips: FloraTip[]; seed: number; from: number; h: number; wx: number; wz: number }

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How strongly a tree `from` metres from the well burns at `time`: 0..1. `storm`: 0..1, how much of a thunderstorm there is. */
export function surgeAt(from: number, time: number, seed: number, storm = 0): number {
  const t = (((time / ELMO.every - from / ELMO.runs - seed * 0.12) % 1) + 1) % 1;
  const rest = ELMO.rest + (ELMO.stormRest - ELMO.rest) * storm;
  return (rest + (1 - rest) * smooth(0, 0.12, t) * (1 - smooth(0.3, 0.85, t))) * smooth(ELMO.out, ELMO.full, from);
}
/** How far a whole tree has brightened by itself, 0..1. */
export function breathAt(time: number, seed: number): number {
  const { every, takes } = ELMO.breath;
  const u = ((((time / every + seed * 5.7) % 1) + 1) % 1) * (every / takes);
  return smooth(0, 0.45, u) * (1 - smooth(0.5, 1, u));
}
/** The hue of a tip, into `out`: it wanders, and stays pale. */
export function hueAt(time: number, seed: number, out: [number, number, number] = [0, 0, 0]): [number, number, number] {
  const t = time * 0.11 + seed * 6.28;
  const [a, b, c] = [0.5 + 0.5 * Math.sin(t), 0.5 + 0.5 * Math.sin(t * 1.37 + 2.1), 0.5 + 0.5 * Math.sin(t * 0.71 + 4.2)];
  const s = a + b + c + 1e-6;
  const [p, q, r] = ELMO.tints;
  for (let k = 0; k < 3; k++) out[k] = (a * p[k]! + b * q[k]! + c * r[k]!) / s;
  const most = Math.max(...out); // (two hues together would be duller than either)
  for (let k = 0; k < 3; k++) out[k] = out[k]! / most;
  return out;
}

export function createElmo(flecks: Flecks, lights: GlowLights): Wonder {
  const well = worldLayout().arenas.find((a) => a.bosses.includes(ELMO.boss));
  const trees = new Map<string, Lit | null>(); // (null: it bears none)
  const yard: readonly Prop[] = (well?.decor ?? []).filter((p) => p.kind === 'tree'); // (the dead trunks round the yard's rim, and the orchard's that stand still)
  let looked = 0;
  let made = 0;
  const keep = new Set<string>();
  /** A tree read, two at a time, if it is near and has not been. */
  const read = (p: Prop, id: string, ex: number, ez: number): void => {
    if (!well || (p.kind !== 'tree' && p.kind !== 'pine') || Math.hypot(p.x - ex, p.z - ez) > ELMO.near) return;
    keep.add(id);
    if (trees.has(id) || made >= 2) return;
    made++;
    const from = Math.hypot(p.x - well.x, p.z - well.z);
    const tips = from < ELMO.out ? twigsOf(p, 'arkham', ELMO.tips, ELMO.apart) : [];
    trees.set(id, tips.length ? { x: p.x, y: p.y, z: p.z, tips, seed: (Math.abs(p.seed) % 997) / 997, from, h: p.h, wx: (well.x - p.x) / Math.max(1, from), wz: (well.z - p.z) / Math.max(1, from) } : null);
  };
  const at = { x: 0, y: 0, z: 0 };
  const rgb: [number, number, number] = [0, 0, 0];
  return {
    names: ['elmo'],
    regions: ['arkham'],
    reach: ELMO.near,
    places: () => [...trees.values()].filter((t): t is Lit => t !== null).map((t) => ({ x: t.x, y: t.y + t.h * 0.6, z: t.z })),
    update(f, here) {
      if (!here || !well || Math.hypot(f.eye.x - well.x, f.eye.z - well.z) > ELMO.out + ELMO.near) {
        trees.clear();
        return;
      }
      if ((looked -= f.dt) <= 0 && floraReady()) {
        looked = 0.2;
        made = 0;
        keep.clear();
        for (const [cx, cz] of chunksWithin(f.eye.x, f.eye.z, ELMO.near)) chunkContent(cx, cz).props.forEach((p, i) => read(p, `${cx},${cz},${i}`, f.eye.x, f.eye.z));
        yard.forEach((p, i) => read(p, `yard${i}`, f.eye.x, f.eye.z));
        for (const id of trees.keys()) if (!keep.has(id)) trees.delete(id);
      }
      const clock = worldUniforms.uTime.value as number;
      const wind = worldUniforms.uWind.value as number;
      const there = (0.45 + 0.55 * f.dark) * (0.2 + 0.8 * f.seen.peace) * (1 + 0.35 * f.storm); // (in a fight it sinks to an ember)
      for (const t of trees.values()) {
        if (!t) continue;
        const d = Math.hypot(t.x - f.eye.x, t.z - f.eye.z);
        const breath = breathAt(f.time, t.seed);
        const burn = (1 - (1 - surgeAt(t.from, f.time, t.seed, f.storm)) * (1 - 0.9 * breath * smooth(ELMO.out, ELMO.full, t.from))) * there * Math.min(1, (ELMO.near - d) / 10);
        if (burn < 0.02) continue;
        const step = d < 9 ? 1 : d < 16 ? 2 : d < 26 ? 3 : 5; // (every twig of the tree one stands under; farther off than they can be told apart, fewer)
        const off = smooth(6, 30, d);
        for (let k = 0; k < t.tips.length; k += step) {
          const p = t.tips[k]!;
          const chance = (k * 0.6180339 + t.seed) % 1;
          const mine = Math.min(1, Math.max(0, burn * 1.7 - 0.7 * chance * (1 - breath))); // (a tree lights tip by tip; as it breathes, all of it at once)
          if (mine <= 0.01) continue;
          const flick = 0.66 + 0.34 * Math.sin(f.time * (5 + 4 * chance) + chance * 40) * Math.sin(f.time * 2.3 + chance * 90);
          blown(clock, p.x, p.y, p.z, p, wind, at);
          // it burns upward and on along its twig, and strains a little toward what it burns for; its foot is on wood that can be seen from here, back from an end too fine for it
          const half = ELMO.size * (1 - ELMO.dwindles * off) * (0.35 + 0.65 * p.end) * (0.6 + 0.7 * chance) * (0.7 + 0.5 * flick * mine);
          const back = half * ELMO.seat + ELMO.back * off;
          flecks.put(FLECK.brush, at.x - p.dx * back, at.y - p.dy * back, at.z - p.dz * back, half, hueAt(f.time, chance * 0.3 + t.seed, rgb), ELMO.strong * (0.45 + 0.55 * p.end) * mine * flick, chance, 0.45 * p.dx + 0.25 * t.wx, 0.45 * p.dz + 0.25 * t.wz);
        }
        if (d < ELMO.lit) lights.put(t.x, t.y + t.h * 0.62, t.z, t.h * 1.25, hueAt(f.time, t.seed, rgb), ELMO.light * burn * Math.min(1, (ELMO.lit - d) / 8));
      }
    },
  };
}

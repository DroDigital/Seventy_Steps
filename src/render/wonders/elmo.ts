/**
 * St Elmo's fire on the blasted heath (2026-12-31; docs/SKIES.md, Part II; data/wonders.ts ELMO). The Colour Out of Space: "all the farm was shining with the hideous unknown blend of colour;
 * trees, buildings, and even such grass and herbage as had not been wholly changed [...] The boughs were all straining skyward, tipped with tongues of foul flame"; "a thousand tiny points of
 * faint and unhallowed radiance, tipping each bough like the fire of St Elmo". It comes in slow surges outward from the well, tree after tree, and is brightest near it. The tips burn
 * upward, whatever the wind does. Their hue is one nobody could settle on: pale, and never the same twice. Render only.
 */

import type { V3 } from '../../core/geom';
import { ELMO } from '../../data/wonders';
import { chunkContent } from '../../world/chunks';
import { worldLayout } from '../../world/placements';
import { chunksWithin } from './beds';
import { FLECK, type Flecks } from './flecks';
import type { GlowLights } from './glowLights';
import { twigsOf } from './twigs';
import type { Wonder } from './wonder';

interface Lit { x: number; z: number; tips: V3[]; seed: number; from: number; h: number }

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How strongly a tree `from` metres from the well burns at `time`: 0..1. */
export function surgeAt(from: number, time: number, seed: number): number {
  const t = (((time / ELMO.every - from / ELMO.runs - seed * 0.12) % 1) + 1) % 1;
  return (ELMO.rest + (1 - ELMO.rest) * smooth(0, 0.12, t) * (1 - smooth(0.3, 0.85, t))) * smooth(ELMO.out, ELMO.full, from);
}
/** The hue of a tip: it wanders, and stays pale. */
export function hueAt(time: number, seed: number): [number, number, number] {
  const t = time * 0.11 + seed * 6.28;
  const [a, b, c] = [0.5 + 0.5 * Math.sin(t), 0.5 + 0.5 * Math.sin(t * 1.37 + 2.1), 0.5 + 0.5 * Math.sin(t * 0.71 + 4.2)];
  const s = a + b + c + 1e-6;
  const [p, q, r] = ELMO.tints;
  return [0, 1, 2].map((k) => (a * p[k]! + b * q[k]! + c * r[k]!) / s) as [number, number, number];
}

export function createElmo(flecks: Flecks, lights: GlowLights): Wonder {
  const well = worldLayout().arenas.find((a) => a.bosses.includes(ELMO.boss));
  const trees = new Map<string, Lit | null>(); // (null: it bears none)
  let looked = 0;
  return {
    names: ['elmo'],
    regions: ['arkham'],
    places: () => [...trees.values()].filter((t): t is Lit => !!t && t.tips.length > 6).map((t) => ({ x: t.x, y: t.tips[0]!.y - t.h * 0.35, z: t.z })),
    update(f, here) {
      if (!here || !well || Math.hypot(f.eye.x - well.x, f.eye.z - well.z) > ELMO.out + ELMO.near) {
        trees.clear();
        return;
      }
      if ((looked -= f.dt) <= 0) {
        looked = 0.25;
        const keep = new Set<string>();
        let made = 0;
        for (const [cx, cz] of chunksWithin(f.eye.x, f.eye.z, ELMO.near)) chunkContent(cx, cz).props.forEach((p, i) => {
          if (p.kind !== 'tree' || Math.hypot(p.x - f.eye.x, p.z - f.eye.z) > ELMO.near) return;
          const id = `${cx},${cz},${i}`;
          keep.add(id);
          if (trees.has(id) || made >= 2) return; // (two trees at a time are read)
          made++;
          const from = Math.hypot(p.x - well.x, p.z - well.z);
          const { tips, leafy } = from < ELMO.out ? twigsOf(p, 'arkham', ELMO.tips) : { tips: [], leafy: 1 };
          trees.set(id, leafy > 0.55 || tips.length < 4 ? null : { x: p.x, z: p.z, tips, seed: (Math.abs(p.seed) % 997) / 997, from, h: p.h });
        });
        for (const id of [...trees.keys()]) if (!keep.has(id)) trees.delete(id);
      }
      const night = 0.45 + 0.55 * f.dark;
      for (const t of trees.values()) {
        if (!t) continue;
        const d = Math.hypot(t.x - f.eye.x, t.z - f.eye.z);
        const burn = surgeAt(t.from, f.time, t.seed) * night * Math.min(1, (ELMO.near - d) / 10);
        if (burn < 0.02) continue;
        const [wx, wz] = [(well.x - t.x) / Math.max(1, t.from), (well.z - t.z) / Math.max(1, t.from)]; // (they strain a little toward what they burn for)
        t.tips.forEach((p, k) => {
          const chance = (k * 0.6180339 + t.seed) % 1;
          const flick = 0.62 + 0.38 * Math.sin(f.time * (5 + 4 * chance) + chance * 40) * Math.sin(f.time * 2.3 + chance * 90);
          const mine = Math.min(1, Math.max(0, burn * 1.7 - 0.7 * chance)); // (a tree lights tip by tip)
          flecks.put(FLECK.brush, p.x, p.y, p.z, ELMO.size * (0.6 + 0.7 * chance) * (0.7 + 0.5 * flick * mine), hueAt(f.time, chance * 0.3 + t.seed), ELMO.strong * mine * flick, chance, wx * 0.35, wz * 0.35);
        });
        if (d < 26) lights.put(t.x, t.tips[0]!.y - t.h * 0.3, t.z, t.h * 1.25, hueAt(f.time, t.seed), ELMO.light * burn);
      }
    },
  };
}

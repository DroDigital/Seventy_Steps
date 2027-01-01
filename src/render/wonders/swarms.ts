/**
 * The fireflies of Dunwich (2026-12-31; data/wonders.ts SWARMS). The Dunwich Horror: "Across a hollow [...] the fireflies come out in abnormal profusion to dance to the raucous, creepily
 * insistent rhythms of stridently piping bullfrogs." In the hills of that country there is a kind that flashes all together, and it is that one's way they have: a wave runs over the meadow,
 * six times or so, and then for some breaths all of it is dark. Each rises a little as it flashes. Whoever walks among them puts out those about his knees; whoever stands still has them
 * come back. Where they hang is worked out from the land. Render only.
 */

import { createRng } from '../../core/rng';
import { WORLD } from '../../data/tuning';
import { SWARMS } from '../../data/wonders';
import { chunkContent } from '../../world/chunks';
import { contactsOf, edgeDistance } from '../../world/groundContact';
import { roadShare } from '../../world/regionPlan';
import { inDungeon, surface } from '../../world/terrain';
import { chunkOf, regionAt } from '../../world/worldMap';
import { FLECK, type Flecks } from './flecks';
import type { GlowLights } from './glowLights';
import type { Wonder } from './wonder';

interface Fly { x: number; y: number; z: number; seed: number; shy: number }
interface Swarm { x: number; z: number; y: number; flies: Fly[]; seed: number }

/** The swarm of the square (i, j) of the land, or null where there is none. */
export function swarmAt(i: number, j: number): Swarm | null {
  const S = SWARMS;
  const rng = createRng(((i + 4096) * 8192 + (j + 4096)) ^ 0x666c79);
  rng();
  const [x, z] = [(i + 0.2 + 0.6 * rng()) * S.square, (j + 0.2 + 0.6 * rng()) * S.square];
  if (rng() > S.often || inDungeon(x, z) || regionAt(x, z)?.id !== S.region || surface(x, z) < WORLD.seaLevel + 0.3) return null;
  const content = chunkContent(chunkOf(x), chunkOf(z));
  const solid = contactsOf(content.props);
  const flies: Fly[] = [];
  for (let k = 0; k < S.of; k++) {
    const [a, r] = [rng() * Math.PI * 2, S.wide * Math.sqrt(rng())];
    const [fx, fz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
    if (roadShare(content.roads, fx, fz) > 0.5 || solid.some((c) => edgeDistance(c, fx, fz) < 0.3)) continue;
    flies.push({ x: fx, z: fz, y: surface(fx, fz) + S.high[0] + (S.high[1] - S.high[0]) * rng() * rng(), seed: rng(), shy: 0 });
  }
  return flies.length > S.of / 3 ? { x, z, y: surface(x, z), flies, seed: rng() } : null;
}

/** How bright a firefly is at `time`, `along` metres down the way the wave runs: 0..1; and how far through its flash it is. */
export function flashAt(time: number, along: number, seed: number): { bright: number; through: number } {
  const S = SWARMS;
  const t = time - along / S.runs - 0.22 * (seed - 0.5);
  const round = S.beat * (S.flashes + S.rests);
  const at = ((t % round) + round) % round;
  if (at > S.beat * S.flashes) return { bright: 0, through: 0 };
  const u = (at % S.beat) / S.beat;
  const through = Math.min(1, u / 0.42);
  return { bright: Math.min(1, u / 0.05) * Math.max(0, 1 - through) ** 1.4, through };
}

export function createSwarms(flecks: Flecks, lights: GlowLights): Wonder {
  const S = SWARMS;
  const about = new Map<string, Swarm | null>();
  let looked = 0;
  return {
    names: ['fireflies'],
    regions: [S.region],
    places: () => [...about.values()].filter((s): s is Swarm => !!s).map((s) => ({ x: s.x, y: s.y + 1, z: s.z })),
    update(f, here) {
      if (!here) {
        about.clear();
        looked = 0;
        return;
      }
      if ((looked -= f.dt) <= 0) {
        looked = 0.8;
        const keep = new Set<string>();
        const [i0, i1, j0, j1] = [f.eye.x - S.near, f.eye.x + S.near, f.eye.z - S.near, f.eye.z + S.near].map((v) => Math.floor(v / S.square)) as [number, number, number, number];
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const key = `${i},${j}`;
          keep.add(key);
          if (!about.has(key)) about.set(key, swarmAt(i, j));
        }
        for (const key of [...about.keys()]) if (!keep.has(key)) about.delete(key);
      }
      const strong = S.strong * (0.55 + 0.45 * f.dark);
      const { me, still } = f.seen;
      for (const s of about.values()) {
        if (!s) continue;
        const far = Math.hypot(s.x - f.eye.x, s.z - f.eye.z);
        const share = Math.min(1, Math.max(0, (S.near - far) / 12));
        if (share <= 0) continue;
        const [wx, wz] = [Math.sin(s.seed * 6.28), Math.cos(s.seed * 6.28)];
        let lit = 0;
        for (const fly of s.flies) {
          const [dx, dz] = [fly.x - me.x, fly.z - me.z];
          const by = Math.hypot(dx, dz);
          const want = by < S.shy && still < S.still ? 1 : 0;
          fly.shy += Math.max(-f.dt / 3, Math.min(f.dt * 6, want - fly.shy));
          const { bright, through } = flashAt(f.time, dx * wx + dz * wz + (me.x * wx + me.z * wz) % 1000, fly.seed + s.seed);
          const b = Math.max(bright, 0.06) * (1 - fly.shy);
          const w = f.time * 0.4 + fly.seed * 60;
          const [x, y, z] = [fly.x + 0.8 * Math.sin(w) + 0.3 * Math.sin(w * 2.7), fly.y + 0.25 * Math.sin(w * 1.3) + 0.3 * through * bright, fly.z + 0.8 * Math.cos(w * 0.83) + 0.3 * Math.sin(w * 2.1)];
          flecks.put(FLECK.pip, x, y, z, S.size, S.tint, strong * b * share, fly.seed);
          lit += b;
        }
        const all = lit / s.flies.length;
        lights.put(s.x, s.y + 1.2, s.z, S.wide * 1.1, S.tint, S.light * all * share);
      }
    },
  };
}

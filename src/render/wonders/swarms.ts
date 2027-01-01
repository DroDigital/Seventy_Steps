/**
 * The fireflies of Dunwich (2026-12-31; data/wonders.ts SWARMS). The Dunwich Horror: "Across a hollow [...] the fireflies come out in abnormal profusion to dance to the raucous, creepily
 * insistent rhythms of stridently piping bullfrogs." In the hills of that country there is a kind that flashes all together, and it is that one's way they have: a few begin, then all, a wave of it
 * running over the meadows, six times or so, and then for some breaths everything is dark. Each draws a short upward stroke as it flashes, and lights the grass about it. Whoever walks among them
 * puts out those about his knees; whoever stands still has them come back. In rain and wind they sit in the grass and are dark. Where they hang is worked out from the land. Render only.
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

interface Fly { x: number; y: number; z: number; up: number; seed: number; shy: number } // (y: the ground under it, and how high over that it keeps)
interface Swarm { x: number; z: number; y: number; flies: Fly[]; seed: number }

/** The swarm of the square (i, j) of the land, or null where there is none. */
export function swarmAt(i: number, j: number): Swarm | null {
  const S = SWARMS;
  const rng = createRng(((i + 4096) * 8192 + (j + 4096)) ^ 0x666c79);
  rng();
  const [x, z] = [(i + 0.2 + 0.6 * rng()) * S.square, (j + 0.2 + 0.6 * rng()) * S.square];
  if (rng() > S.often || inDungeon(x, z) || regionAt(x, z)?.id !== S.region || surface(x, z) < WORLD.seaLevel + 0.3) return null;
  const lands = new Map<string, { content: ReturnType<typeof chunkContent>; solid: ReturnType<typeof contactsOf> }>(); // (a swarm may hang over four chunks)
  const landAt = (px: number, pz: number): NonNullable<ReturnType<typeof lands.get>> => {
    const [cx, cz] = [chunkOf(px), chunkOf(pz)];
    const key = `${cx},${cz}`;
    let l = lands.get(key);
    if (!l) {
      const content = chunkContent(cx, cz);
      lands.set(key, (l = { content, solid: contactsOf(content.props) }));
    }
    return l;
  };
  const flies: Fly[] = [];
  for (let k = 0; k < S.of; k++) {
    const [a, r] = [rng() * Math.PI * 2, S.wide * Math.sqrt(rng())];
    const [fx, fz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
    const { content, solid } = landAt(fx, fz);
    if (surface(fx, fz) < WORLD.seaLevel + 0.1 || roadShare(content.roads, fx, fz) > 0.5 || solid.some((c) => edgeDistance(c, fx, fz) < 0.3)) continue;
    flies.push({ x: fx, z: fz, y: surface(fx, fz), up: S.high[0] + (S.high[1] - S.high[0]) * rng() * rng(), seed: rng(), shy: 0 });
  }
  return flies.length > S.of / 3 ? { x, z, y: surface(x, z), flies, seed: rng() } : null;
}

/** The way the wave runs over that country. */
const [WX, WZ] = [Math.sin(0.7), Math.cos(0.7)];

/** How bright a firefly at (x, z) is at `time`: 0..1; and how far through its flash it is. One wave goes over all the land, whoever's swarm they are of. */
export function flashAt(time: number, x: number, z: number, seed: number): { bright: number; through: number } {
  const S = SWARMS;
  const t = time - (x * WX + z * WZ) / S.runs - S.loose * (seed - 0.5);
  const round = S.beat * (S.flashes + S.rests);
  const at = ((t % round) + round) % round;
  const nth = Math.floor(at / S.beat);
  if (nth >= S.flashes) return { bright: 0, through: 0 };
  const u = (at - nth * S.beat) / S.beat;
  const through = Math.min(1, u / S.lasts);
  const grows = [0.35, 0.7, 1, 1, 1, 0.8, 0.5][nth] ?? 1; // (a few begin it, and a few are left at the end)
  return { bright: seed * 0.999 < grows ? smooth(0, 0.16, through) * (1 - smooth(0.35, 1, through)) : 0, through };
}

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createSwarms(flecks: Flecks, lights: GlowLights): Wonder {
  const S = SWARMS;
  const about = new Map<string, Swarm | null>();
  const near: { x: number; y: number; z: number; b: number; d: number }[] = [];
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
        looked = 0.2;
        let made = 0; // (one to a look: each asks the ground of every fly)
        const keep = new Set<string>();
        const [i0, i1, j0, j1] = [f.eye.x - S.near, f.eye.x + S.near, f.eye.z - S.near, f.eye.z + S.near].map((v) => Math.floor(v / S.square)) as [number, number, number, number];
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          const key = `${i},${j}`;
          keep.add(key);
          if (!about.has(key) && made < 1) made++, about.set(key, swarmAt(i, j));
        }
        for (const key of [...about.keys()]) if (!keep.has(key)) about.delete(key);
      }
      const settled = Math.max(f.rain, f.gale); // in rain and wind they sit in the grass, and are dark
      const strong = S.strong * (0.6 + 0.4 * f.dark) * (1 - settled) * (0.2 + 0.8 * f.seen.peace);
      if (strong <= 0.01) return;
      const { me, still } = f.seen;
      near.length = 0;
      for (const s of about.values()) {
        if (!s) continue;
        const share = Math.min(1, Math.max(0, (S.near - Math.hypot(s.x - f.eye.x, s.z - f.eye.z)) / 12));
        if (share <= 0) continue;
        for (const fly of s.flies) {
          const by = Math.hypot(fly.x - me.x, fly.z - me.z);
          const want = by < S.shy && still < S.still ? 1 : 0;
          fly.shy += Math.max(-f.dt / 3, Math.min(f.dt * 6, want - fly.shy));
          const { bright, through } = flashAt(f.time, fly.x, fly.z, fly.seed);
          const b = bright * (1 - fly.shy) * share;
          if (b <= 0.01) continue;
          const w = f.time * 0.4 + fly.seed * 60;
          const sink = 1 - 0.8 * settled;
          // its stroke: down a little and then up, as it is drawn by the one who sees it
          const stroke = (t: number): readonly [number, number, number] => [
            fly.x + 0.8 * Math.sin(w) + 0.3 * Math.sin(w * 2.7) + 0.24 * t * Math.sin(fly.seed * 90), fly.y + (fly.up * sink + 0.25 * Math.sin(w * 1.3) + 0.5 * t * t - 0.12 * t), fly.z + 0.8 * Math.cos(w * 0.83) + 0.3 * Math.sin(w * 2.1) + 0.24 * t * Math.cos(fly.seed * 90),
          ];
          const [x, y, z] = stroke(through);
          flecks.put(FLECK.pip, x, y, z, S.size, S.tint, strong * b, fly.seed);
          const d = Math.hypot(x - f.eye.x, z - f.eye.z);
          if (d < S.stroke) for (const back of [0.16, 0.3]) if (through > back) { // what the eye keeps of it
            const [px, py, pz] = stroke(through - back);
            flecks.put(FLECK.pip, px, py, pz, S.size * 0.62, S.tint, strong * b * (0.5 - back), fly.seed);
          }
          if (d < S.lit) near.push({ x, y, z, b, d });
        }
      }
      near.sort((p, q) => p.d - q.d);
      for (const l of near.slice(0, S.lights)) lights.put(l.x, l.y, l.z, S.casts, S.tint, S.light * l.b * Math.min(1, (S.lit - l.d) / 8) * (strong / S.strong));
    },
  };
}

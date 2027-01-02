/**
 * The open ground, walked for real (2026-12-29; docs/LEVEL_DESIGN.md, "The open ground"): the learner of the rebalance (tests/personas.ts), with
 * the levels, the cane and the doses a person has halfway through a realm's ring, goes along its country roads and a sample of the ways
 * between its places at a walk, fights whoever comes at them until nobody does, and goes on. What a walk costs in bars of health, and how
 * many are on them at once at worst. Run by tools/land.mjs `--walk`; no test runs it.
 */

import type { Entity } from '../src/core/ecs';
import type { XZ } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { createRng } from '../src/core/rng';
import type { RegionDef } from '../src/data/regions';
import { createWorldGame, stepGame } from '../src/systems/game';
import type { SpawnPoint } from '../src/world/placements';
import { regionPlan } from '../src/world/regionPlan';
import { RINGS } from './balanceModel';
import { ringKit } from './foeRuns';
import { countryWalks, roadWalks, type Walk } from './landMeasure';
import { fighter, PERSONAS } from './personas';
import { goTo } from './worldHelpers';

const SAMPLE = 8; // ways across country to a realm, at the most
const LEG = 8; // metres between two points it walks to
const NEAR = 32; // metres: one that hunts from farther off is not yet a fight
const LIMIT = 60 * 60 * 6; // frames a walk may last

interface Walked {
  bars: number; // health lost, in bars
  most: number; // the most who hunted it at once, near
  fights: number; // who took up the hunt
  died: boolean;
  metres: number;
  seconds: number;
}

/** One walk, from full health. */
function walkOnce(region: RegionDef, w: Walk, seed: number, keep: (s: SpawnPoint) => boolean): Walked {
  const g = createWorldGame();
  const c = g.ecs.c;
  g.rng = createRng(seed * 104729 + 5);
  g.luck = createRng(seed * 15485863 + 11);
  for (const s of [...regionPlan(region).spawns.values()].flat()) if (!keep(s)) g.overworld!.killed.add(s.id);
  const does = fighter(g, ringKit(Math.max(0, RINGS.findIndex((r) => r.includes(region.id)))), PERSONAS.learner, createRng(seed * 7919 + 77));
  goTo(g, w.pts[0]!.x, w.pts[0]!.z);
  const body = c.health.get(g.player.id)!;
  const out: Walked = { bars: 0, most: 0, fights: 0, died: false, metres: w.length, seconds: 0 };
  g.events.on('Died', (e) => void (e.entity === g.player.id && (out.died = true)));
  const met = new Set<Entity>();
  const legs: XZ[] = w.pts.filter((_, i) => i === w.pts.length - 1 || i === 0 || w.kind === 'road' || i % (LEG / 2) === 0);
  let [to, since, frame, had] = [1, 0, 0, body.hp];
  for (; frame < LIMIT && to < legs.length && !out.died && body.hp > 0; frame++) {
    g.mind.sanity = 100;
    out.bars += Math.max(0, had - body.hp) / body.max; // (all he loses, a hold's and a wound's too, not only what a blow says it took)
    had = body.hp;
    const me = c.transform.get(g.player.id)!.pos;
    const on = [...c.brain].filter(([e, b]) => b.state === 'engage' && b.target === g.player.id && !c.dead.has(e) && c.dread.has(e) && Math.hypot(c.transform.get(e)!.pos.x - me.x, c.transform.get(e)!.pos.z - me.z) < NEAR).map(([e]) => e);
    for (const e of on) met.add(e);
    out.most = Math.max(out.most, on.length);
    if (on.length) {
      stepGame(g, does(on, frame));
      since = 0;
      continue;
    }
    const p = legs[to]!;
    if (Math.hypot(p.x - me.x, p.z - me.z) < 3 || since > 600) [to, since] = [to + 1, 0];
    const about = Math.floor(since / 90) % 4; // (what stands in the way is walked round: straight on, one side, straight on, the other)
    g.camera.yaw = g.camera.prevYaw = Math.atan2(p.x - me.x, p.z - me.z) + (since > 200 ? [0, 1.2, 0, -1.2][about]! : 0);
    stepGame(g, { ...emptyInput(), moveY: 1 });
    since++;
  }
  out.bars += Math.max(0, had - body.hp) / body.max;
  out.died ||= body.hp <= 0;
  out.fights = met.size;
  out.seconds = frame / 60;
  return out;
}

/** A realm's walks, each of them `times` times, as a line to print. */
export function walkRegion(region: RegionDef, keep: (s: SpawnPoint) => boolean, times = 2): string {
  const ways = countryWalks(region);
  const walks = [...roadWalks(region).filter((w) => w.length >= 80), ...ways.filter((_, i) => i % Math.max(1, Math.ceil(ways.length / SAMPLE)) === 0)];
  const all = walks.flatMap((w, i) => Array.from({ length: times }, (_, k) => walkOnce(region, w, i * 2 + k + 1, keep)));
  const sum = (f: (w: Walked) => number): number => all.reduce((n, w) => n + f(w), 0);
  const bars = all.map((w) => w.bars).sort((a, b) => a - b);
  return `${region.id.padEnd(13)} walks ${String(all.length).padStart(3)}  metres ${(sum((w) => w.metres) / all.length).toFixed(0).padStart(4)}  hunted by ${(sum((w) => w.fights) / all.length).toFixed(1)}  ` +
    `bars a walk ${(sum((w) => w.bars) / all.length).toFixed(2)} (middle ${bars[bars.length >> 1]!.toFixed(2)}, worst ${bars.at(-1)!.toFixed(2)})  bars per 100 m ${((100 * sum((w) => w.bars)) / sum((w) => w.metres)).toFixed(2)}  ` +
    `at once: ${[1, 2, 3, 4, 5].map((n) => `${n}${n === 5 ? '+' : ''}:${all.filter((w) => (n === 5 ? w.most >= 5 : w.most === n)).length}`).join(' ')} (worst ${Math.max(...all.map((w) => w.most))})  died ${all.filter((w) => w.died).length}`;
}

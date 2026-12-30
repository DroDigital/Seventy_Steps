/**
 * What struck the investigator, and where (docs/IMPACT.md §4). As a blow lands on him the simulation says who struck, how it was taken and what it cost; what it was struck with is read then,
 * while it is still there to read: a limb's sweep, a bolt in the air, ground that burst under him, a trap, the sky. When his figure is next drawn, posed as it is that frame, the place is found
 * on it (struckPlace.ts), by the attacker's own limb as it is drawn where its model gives one, and written once to the feed (struckHim.ts). A companion's blows go to a feed of its own.
 *
 * What has no place lays none: a pool's tick, the void, the cost of a mind. A blow he parried, and one from a thing that is not there, he feels (`Felt.jolt`) and nothing marks.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import type { MoveDef } from '../data/moves';
import { opensHim, STRUCK_READ as R } from '../data/struckEdges';
import { moveDef } from '../systems/actions';
import { aimAt, hitCentre } from '../systems/combat';
import type { Game } from '../systems/components';
import type { HitOutcome } from '../systems/gameEvents';
import { creatureOf } from '../systems/creatures';
import { isCompanion, isPilot } from '../systems/seats';
import { beamLine } from '../systems/strikes';
import type { Figure } from './figures';
import type { Limb } from './models/bodyPoints';
import { layStruckHim, STRUCK_HIM, STRUCK_MATE, struckHimReader, type StruckHim } from './struckHim';
import { bodyDrawn, heldOff, meet, newBodyNow, newMet, type Coming } from './struckPlace';

/** A blow come to his figure. `jolt`: felt, and no more. */
export type Felt = Omit<StruckHim, 'n'> & { jolt?: boolean };

/** The limbs a creature strikes with in a blow, in the world, as it was last drawn (models/bodyPoints.ts). */
export type LimbsOf = (id: Entity, move: string, def: MoveDef) => readonly Limb[];

export interface StruckReader {
  /** Once a frame, before anyone is drawn: where the limbs about to strike are. */
  watch(time: number): void;
  /** What has come to `id` since it was last drawn, found on its figure as it is posed now. */
  met(id: Entity, f: Figure, time: number): readonly Felt[];
}

interface Struck {
  attacker: Entity;
  target: Entity;
  frame: number;
  outcome: HitOutcome;
  weight: number;
  edged: boolean;
  jolt: number; // 0: a blow that lands
  coming: Coming;
  limb?: { move: string; def: MoveDef; toward: V3 };
  below?: { x: number; z: number }; // the ground burst under him: the middle of it
  above?: { x: number; z: number }; // it fell on him
}

const unit = (x: number, y: number, z: number): V3 => {
  const m = Math.hypot(x, y, z);
  return m > 1e-6 ? { x: x / m, y: y / m, z: z / m } : { x: 0, y: 0, z: 1 };
};
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** Marked ground whose burst comes down on him out of the air; any other comes up from under his feet. */
const FALLS = new Set(['star', 'bolt', 'rubble', 'stone', 'javelin']);

export function createStruckReader(g: Game, limbsOf: LimbsOf = () => []): StruckReader {
  const c = g.ecs.c;
  let pending: Struck[] = [];
  const swings = new Map<Entity, { move: string; frame: number; met: Set<Entity> }>(); // who each attacker's present blow has landed on: what lands after is something else it sent
  const tips = new Map<Entity, { time: number; at: Map<string, V3>; way: Map<string, V3> }>();
  let [sky, trap]: [number, { frame: number; kind: string; at: V3; to?: V3 }] = [-1, { frame: -1, kind: '', at: { x: 0, y: 0, z: 0 } }];
  let shot: { frame: number; from: V3; to: V3; target: Entity | null } | undefined;
  g.events.on('StrikeLanded', () => void (sky = g.frame));
  g.events.on('TrapSprung', (e) => void (trap = { frame: g.frame, ...e }));
  g.events.on('Shot', (e) => void (shot = { frame: g.frame, from: e.from, to: e.to, target: e.target }));
  g.events.on('Travelled', () => void (pending = []));

  /** Whether this Hit is the attacker's own limb landing, not something it sent. */
  function byLimb(attacker: Entity, target: Entity): MoveDef | undefined {
    const a = c.actor.get(attacker);
    const def = a && moveDef(a);
    const window = def?.hit?.window ?? def?.sweep?.window;
    if (!a?.move || !def || !window || a.frame < window[0] || a.frame > window[1] || !a.hits.has(target)) return undefined;
    let s = swings.get(attacker);
    if (!s || s.move !== a.move || a.frame < s.frame) swings.set(attacker, (s = { move: a.move, frame: a.frame, met: new Set() }));
    s.frame = a.frame;
    if (s.met.has(target)) return undefined;
    s.met.add(target);
    return def;
  }

  /** What it was struck with. */
  function comingOf(attacker: Entity, target: Entity): Pick<Struck, 'coming' | 'limb' | 'below' | 'above'> & { force?: number } {
    const him = c.transform.get(target)!;
    const p = him.pos;
    const from = c.transform.get(attacker)?.pos;
    const away = from && Math.hypot(p.x - from.x, p.z - from.z) > 0.05 ? unit(p.x - from.x, 0, p.z - from.z) : { x: -Math.sin(him.yaw), y: 0, z: -Math.cos(him.yaw) };
    const def = byLimb(attacker, target);
    if (def?.hit && from) {
      const [a, hit, yaw] = [c.actor.get(attacker)!, def.hit, c.transform.get(attacker)!.yaw];
      const share = (f: number): number => clamp((f - hit.window[0]) / Math.max(1, hit.window[1] - hit.window[0]), 0, 1);
      const [s0, s1] = [a.frame - 1, a.frame + 1].map((f) => aimAt(g, target, from.y, hitCentre(from, yaw, hit, share(f))));
      const tall = c.body.get(attacker)?.height ?? 1.8;
      const fall = clamp((s1.y - from.y - tall * R.shoulder) / Math.max(1, hit.reach), -1.2, 0.5) * R.fall; // down from the shoulder of a thing taller than he is, up from one that is lower
      const swung = Math.hypot(s1.x - s0.x, s1.z - s0.z) > 0.03 ? unit(s1.x - s0.x, 0, s1.z - s0.z) : { x: 0, y: 0, z: 0 };
      const dir = unit(away.x * R.into + swung.x * R.across, fall, away.z * R.into + swung.z * R.across);
      return { coming: { at: s1, dir, girth: Math.min(R.girth[1], Math.max(R.girth[0], hit.radius * R.girth[2])) }, limb: { move: a.move!, def, toward: away }, force: hit.damage };
    }
    if (def?.sweep) {
      const { from: a, to: b } = beamLine(g, attacker, def.sweep, c.actor.get(attacker)!.frame);
      const dir = unit(b.x - a.x, b.y - a.y, b.z - a.z);
      const t = (p.x - a.x) * dir.x + (p.z - a.z) * dir.z;
      return { coming: { at: { x: a.x + dir.x * t, y: a.y + dir.y * t, z: a.z + dir.z * t }, dir, girth: 0.12 }, force: def.sweep.damage };
    }
    if (shot?.frame === g.frame && shot.target === target) return { coming: { at: shot.to, dir: unit(shot.to.x - shot.from.x, shot.to.y - shot.from.y, shot.to.z - shot.from.z), girth: 0.03 } };
    for (const [e, b] of c.bolt) {
      const at = c.transform.get(e)?.pos;
      if (b.owner !== attacker || !at || Math.hypot(at.x - p.x, at.y - p.y - 1, at.z - p.z) > R.bolt + b.radius) continue;
      return { coming: { at: { ...at }, dir: unit(b.vel.x, b.vel.y, b.vel.z), girth: Math.min(0.2, 0.04 + 0.4 * b.radius) }, force: b.damage };
    }
    for (const [e, m] of c.mark) {
      const at = c.transform.get(e)?.pos;
      if (m.owner !== attacker || m.delay > 0 || !at || Math.hypot(at.x - p.x, at.z - p.z) > m.radius + 1) continue;
      const middle = { x: at.x, z: at.z };
      return { coming: { at: p, dir: { x: 0, y: 1, z: 0 }, girth: 0.1 }, ...(FALLS.has(m.look ?? '') ? { above: middle } : { below: middle }), force: m.damage };
    }
    for (const [e, w] of c.wave) {
      const at = c.transform.get(e)?.pos;
      if (w.owner !== attacker || !w.struck.includes(target) || !at) continue;
      const dir = w.lane ? { x: w.lane.dx, y: 0.1, z: w.lane.dz } : unit(p.x - at.x, 0.08 * Math.hypot(p.x - at.x, p.z - at.z), p.z - at.z);
      const high = !w.lane ? R.wave.ring : w.lane.look ? R.wave.ridge : R.wave.water;
      return { coming: { at: { x: p.x, y: p.y + high, z: p.z }, dir, girth: 0.12 }, force: w.damage };
    }
    if (from && !c.actor.has(attacker)) return { ...bySource(from, p, away), force: undefined }; // a trap, the sky, a ward: a body of no kind stands where the blow comes from
    const own = c.body.get(attacker)?.aimHeight ?? 1.2;
    const high = Math.min((c.body.get(target)?.aimHeight ?? 1.2) * 0.95, own * 1.1);
    return { coming: { at: { x: p.x, y: p.y + high, z: p.z }, dir: away, girth: 0.1 } };
  }

  function bySource(from: V3, p: V3, away: V3): Pick<Struck, 'coming' | 'below' | 'above'> {
    const middle = { x: from.x, z: from.z };
    const plain: Coming = { at: { x: p.x, y: p.y + 1, z: p.z }, dir: away, girth: 0.1 };
    if (sky === g.frame) return { coming: plain, above: middle };
    const sprung = g.frame - trap.frame <= R.trap && Math.hypot(trap.at.x - p.x, trap.at.z - p.z) < 14 ? trap : undefined;
    if (sprung?.kind === 'crusher') return { coming: plain, above: middle };
    if (sprung?.kind === 'darts' && sprung.to) {
      const dir = unit(sprung.to.x - sprung.at.x, 0, sprung.to.z - sprung.at.z);
      return { coming: { at: { x: from.x, y: p.y + R.dart, z: from.z }, dir, girth: 0.04 } };
    }
    if (from.y - p.y > 0.5) return { coming: { at: { x: p.x, y: from.y, z: p.z }, dir: away, girth: 0.14 } }; // (a blade on its beam, a boulder's middle)
    return Math.hypot(from.x - p.x, from.z - p.z) < 3 ? { coming: plain, below: middle } : { coming: { ...plain, at: { x: p.x, y: p.y + 0.5, z: p.z } } };
  }

  g.events.on('Hit', (e) => {
    if (e.lingering || e.outcome === 'dodged' || !isPilot(g, e.target) || !c.transform.has(e.target)) return;
    const unreal = c.phantom.has(e.attacker);
    const what = comingOf(e.attacker, e.target);
    const most = c.health.get(e.target)?.max ?? 100;
    const harm = clamp(e.damage / (R.whole * most), 0, 1);
    const taken = clamp((what.force ?? R.whole * 50) / (R.whole * 100), 0, 1); // what it would have done him
    const guarded = e.outcome === 'blocked' || e.outcome === 'guardBreak';
    const move = c.actor.get(e.attacker)?.move ?? null;
    pending.push({
      attacker: e.attacker, target: e.target, frame: g.frame, outcome: e.outcome, coming: what.coming, limb: what.limb, below: what.below, above: what.above,
      weight: guarded ? Math.max(harm, taken * (e.outcome === 'guardBreak' ? 1 : 0.7)) : unreal || e.outcome === 'parried' ? taken : harm,
      edged: opensHim(creatureOf(g, e.attacker)?.id, move, !!what.limb, trap.frame === g.frame ? trap.kind : undefined),
      jolt: e.outcome === 'parried' ? 1 : unreal ? 2 : 0,
    });
  });

  const body = newBodyNow();
  const met = newMet();

  /** The limb of the attacker's that is nearest him, if one is near enough to have done it: where on it, and the way it goes. */
  function drawnLimb(s: Struck): Coming | undefined {
    if (!s.limb) return undefined;
    let [best, least]: [Coming | undefined, number] = [undefined, R.near];
    for (const l of limbsOf(s.attacker, s.limb.move, s.limb.def)) {
      for (const k of R.along) {
        const at = { x: l.tip.x + (l.base.x - l.tip.x) * k, y: l.tip.y + (l.base.y - l.tip.y) * k, z: l.tip.z + (l.base.z - l.tip.z) * k };
        let gap = Infinity;
        for (const p of body.parts) {
          const [x, y, z] = [p.b.x - p.a.x, p.b.y - p.a.y, p.b.z - p.a.z];
          const t = clamp(((at.x - p.a.x) * x + (at.y - p.a.y) * y + (at.z - p.a.z) * z) / Math.max(1e-9, x * x + y * y + z * z), 0, 1);
          gap = Math.min(gap, Math.hypot(at.x - p.a.x - t * x, at.y - p.a.y - t * y, at.z - p.a.z - t * z) - p.r);
        }
        gap += R.tip * k; // (its end, sooner than the length of it)
        if (!Number.isFinite(gap) || gap >= least) continue;
        const way = tips.get(s.attacker)?.way.get(l.name) ?? { x: 0, y: 0, z: 0 };
        const { x: tx, z: tz } = s.limb.toward;
        [best, least] = [{ at, dir: unit(tx * R.into + way.x * R.goes, way.y * R.goes, tz * R.into + way.z * R.goes), girth: s.coming.girth }, gap];
      }
    }
    return best;
  }

  /** What burst under him or fell on him, by where he stands. */
  function upright(s: Struck, f: Figure): Coming {
    const { x, y, z } = f.root.position;
    const m = (s.below ?? s.above)!;
    const d = Math.hypot(x - m.x, z - m.z);
    const [ox, oz] = d > 0.05 ? [(x - m.x) / d, (z - m.z) / d] : [0, 0];
    const lean = clamp(d / 0.9, 0, 1) * 0.6;
    if (s.above) return { at: { x: x - ox * 0.1, y: y + 1.7, z: z - oz * 0.1 }, dir: unit(ox * lean, -1, oz * lean), girth: 0.16 };
    const leg = d > 0.12 ? { x: x - ox * 0.12, z: z - oz * 0.12 } : body.parts[s.frame % 2 ? 7 : 9].b; // (a man over the middle of it takes it in one leg or the other)
    return { at: { x: leg.x, y: y + 0.25, z: leg.z }, dir: unit(ox * (0.3 + lean), 1, oz * (0.3 + lean)), girth: 0.12 };
  }

  return {
    watch(time) {
      for (const [id, a] of c.actor) {
        const def = moveDef(a);
        const lands = def?.hit?.window ?? def?.sweep?.window;
        if (!a.move || !lands || a.frame < lands[0]) swings.delete(id); // (the next blow is another, though it be the same one again)
        const w = def?.hit?.window;
        if (!w || !a.move || a.frame < w[0] - R.before || a.frame > w[1] || isPilot(g, id)) {
          if (tips.size && !(w && a.frame <= w[1])) tips.delete(id);
          continue;
        }
        const now = limbsOf(id, a.move, def);
        if (!now.length) continue;
        const was = tips.get(id);
        const dt = was ? time - was.time : 0;
        if (was && dt <= 1e-4) continue; // (he and it are stopped)
        const way = new Map<string, V3>();
        for (const l of now) {
          const old = was?.at.get(l.name);
          if (!old || dt > 0.12) continue;
          const v = { x: l.tip.x - old.x, y: l.tip.y - old.y, z: l.tip.z - old.z };
          if (Math.hypot(v.x, v.y, v.z) / dt > R.moving) way.set(l.name, unit(v.x, v.y, v.z));
          else if (was!.way.has(l.name)) way.set(l.name, was!.way.get(l.name)!);
        }
        tips.set(id, { time, at: new Map(now.map((l) => [l.name, l.tip])), way });
      }
    },
    met(id, f, time) {
      if (!pending.length) return [];
      const mine = pending.filter((s) => s.target === id);
      if (!mine.length) return [];
      pending = pending.filter((s) => s.target !== id && g.frame - s.frame < 30);
      bodyDrawn(f, body);
      const out: Felt[] = [];
      for (const s of mine) {
        const coming = s.below || s.above ? upright(s, f) : drawnLimb(s) ?? s.coming;
        const guarded = s.outcome === 'blocked' || s.outcome === 'guardBreak' || s.jolt === 1;
        const { zone, at, dir } = guarded ? heldOff(body, coming, met) : meet(body, coming, met);
        if (![at.x, at.y, at.z, dir.x, dir.y, dir.z].every(Number.isFinite)) continue;
        const felt: Felt = { time, zone, at: { x: at.x, y: at.y, z: at.z }, dir: { x: dir.x, y: dir.y, z: dir.z }, weight: s.weight, edged: s.edged, guarded };
        if (s.jolt) out.push({ ...felt, weight: s.weight * (s.jolt === 1 ? 0.35 : 0.4), jolt: true });
        else layStruckHim(felt, isCompanion(g, id) ? STRUCK_MATE : STRUCK_HIM);
      }
      return out;
    },
  };
}

/** What each of two at the controls has taken since his figure was last drawn, whoever laid it. */
export function struckOf(g: Game): (id: Entity, time: number) => readonly StruckHim[] {
  const [host, mate] = [struckHimReader(), struckHimReader(0.2, STRUCK_MATE)];
  return (id, time) => (isCompanion(g, id) ? mate(time) : host(time));
}

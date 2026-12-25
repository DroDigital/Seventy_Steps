/**
 * A horror's blows drawn from its own body (docs/FX_FIDELITY.md): what strikes in a blow is found on the model, what is drawn starts there,
 * and every cue of a change of phase hangs on a mark of its own clip and a point of its own body.
 */

import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import type { V3 } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { bodyOf } from '../src/data/bodies';
import { PHASE_FX } from '../src/data/bossPhaseFx';
import { FX, reworkedIds, reworkedMatter } from '../src/data/fxReworked';
import { assetAt } from '../src/data/modelAssets';
import { ENTITIES, getEntity, variantOf } from '../src/data/registry';
import { createBodyFx } from '../src/render/bodyFx';
import { bend, curve, type BodyTrails, type TrailRow } from '../src/render/bodyTrails';
import type { FxSheets, SheetSpec } from '../src/render/fxSheets';
import { createBodyPoints, type Posed } from '../src/render/models/bodyPoints';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { boneMatrices, createPose, createScratch, sampleClip } from '../src/render/models/modelPose';
import { MODEL_STEPS } from '../src/render/models/modelSteps';
import { sourceOf, strikersOf } from '../src/render/models/modelStrikers';
import type { ParticleSpec, Particles } from '../src/render/particles';
import { createWaterForms } from '../src/render/waterForms';
import { moveDef, startMove } from '../src/systems/actions';
import { toCombatant } from '../src/systems/creatures';
import { stepGame } from '../src/systems/game';
import { bossGame } from './bossHelpers';

const models = new Map<string, CreatureModel>();
const modelOf = (asset: string): CreatureModel => {
  let m = models.get(asset);
  if (!m) {
    const b = readFileSync(`public/creatures/models/${asset}.s7m`);
    models.set(asset, (m = parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)));
  }
  return m;
};
const REACTIONS = new Set(['stagger', 'guardBreak', 'parried', 'death', 'evade']);

describe('what strikes in a blow', () => {
  it('is found on the body, for every blow of every creature that has a model', () => {
    let blows = 0;
    for (const base of ENTITIES.filter((d) => d.model)) for (const v of [undefined, 'eldritch', 'boss'] as const) {
      const d = v ? variantOf(base, v) : base;
      if (!d?.model) continue;
      const model = modelOf(assetAt(d, 0)!);
      const scale = bodyOf(d).height / model.height;
      for (const [move, def] of Object.entries(toCombatant(d).moves)) {
        if (REACTIONS.has(move) || !model.clips.has(move)) continue;
        const at = `${d.id}/${move}`;
        const found = strikersOf(model, move, def, scale);
        if (!def.hit) {
          expect(found, at).toEqual([]);
          continue;
        }
        blows++;
        expect(found.length, at).toBeGreaterThan(0);
        expect(found.length, at).toBeLessThanOrEqual(6);
        for (const s of found) {
          expect(model.anchors.some((a) => a.name === s.name), `${at}: ${s.name}`).toBe(true);
          expect(s.name, at).not.toMatch(/^(eye|gleam|brand)/); // a light on it strikes nothing
          const edge = Math.hypot(...s.tip.at.map((n, k) => n - s.base.at[k]!)) / model.height;
          expect(edge, `${at}: ${s.name}'s edge`).toBeGreaterThan(0.005);
          expect(edge, `${at}: ${s.name}'s edge`).toBeLessThan(0.14);
        }
      }
    }
    expect(blows).toBeGreaterThan(400); // (464 on 2026-12-25: none is passed over unseen)
  }, 60_000);

  it('is his hands in the sweeps of Father Dagon, and his voice leaves by the mouth', () => {
    const [def, model] = [getEntity('father_dagon')!, modelOf('father_dagon')];
    const moves = toCombatant(def).moves;
    const scale = bodyOf(def).height / model.height;
    const names = (move: string): string[] => strikersOf(model, move, moves[move], scale).map((s) => s.name).sort();
    expect(names('dagon_arms')).toEqual(['webL', 'webR']);
    expect(names('dagon_wake')).toEqual(['webR']); // the one webbed hand
    expect(sourceOf(model, 'dagon_bellow')?.name).toBe('mouth');
  });
});

describe('the cues of a change of phase', () => {
  it('are there for every horror brought over whose clip has one', () => {
    for (const id of reworkedIds()) if (modelOf(getEntity(id)!.model!.asset).clips.has('phase')) expect(PHASE_FX[id]?.length, id).toBeGreaterThan(0);
  });
  it('hang on marks of its own clip and points of its own body', () => {
    for (const [id, cues] of Object.entries(PHASE_FX)) {
      expect(reworkedMatter(id), id).toBeDefined();
      const model = modelOf(getEntity(id)!.model!.asset);
      const marks = model.clips.get('phase')!.markers;
      const points = new Set([...model.anchors.map((a) => a.name), ...model.bones.map((b) => b.name)]);
      for (const cue of cues) {
        expect(marks[`snd_${cue.on}`]?.length ?? 0, `${id}: ${cue.on}`).toBeGreaterThan(cue.nth ?? 0);
        const used = 'at' in cue ? [cue.at] : 'from' in cue && Array.isArray(cue.from) ? cue.from.flat() : [];
        for (const p of used) expect(points.has(p as string), `${id}: ${cue.do} at ${String(p)}`).toBe(true);
      }
    }
  });
});

describe('the sheet a hand draws', () => {
  it('passes through where the hand was, and is rounded between', () => {
    const at = (a: number): V3 => ({ x: Math.cos(a), y: 0, z: Math.sin(a) });
    const [a, b, c, d] = [at(0), at(0.5), at(1), at(1.5)];
    expect(curve(a, b, c, d, 0)).toEqual(b);
    expect(curve(a, b, c, d, 1).x).toBeCloseTo(c.x);
    const mid = curve(a, b, c, d, 0.5);
    expect(Math.hypot(mid.x, mid.z)).toBeGreaterThan(0.99); // on the round, where a chord would cut inside it (0.969)
  });
  it('and lays every row between them on it', () => {
    const at = (r: number, a: number): V3 => ({ x: r * Math.cos(a), y: 1, z: r * Math.sin(a) });
    const edge = (a: number): { tip: V3; base: V3 } => ({ tip: at(2, a), base: at(1, a) });
    const row = (): TrailRow & { at: number; along: number } => ({ ...edge(0), tipGoes: at(0, 0), baseGoes: at(0, 0), tipFalls: 0, baseFalls: 0, life: 1, whole: 1, floor: 0, at: 0, along: 0 });
    const t = { rows: [row(), row(), row(), { ...row(), ...edge(1) }], parts: 3 };
    bend(t, edge(0), edge(0.5), edge(1), edge(1.5));
    for (const [i, a] of [[1, 0.5 + 0.5 / 3], [2, 0.5 + 1 / 3]] as const) {
      expect(Math.hypot(t.rows[i].tip.x, t.rows[i].tip.z)).toBeCloseTo(2, 1);
      expect(Math.atan2(t.rows[i].tip.z, t.rows[i].tip.x)).toBeCloseTo(a, 1);
      expect(Math.hypot(t.rows[i].base.x, t.rows[i].base.z)).toBeCloseTo(1, 1);
    }
    expect(t.rows[0].tip).toEqual(edge(0).tip); // (what was laid before them stays)
    expect(t.rows[3].tip).toEqual(edge(1).tip);
  });
});

describe("Father Dagon's blows", () => {
  interface Seen { rows: Map<string, (TrailRow & { frame: number })[]>; sheets: (SheetSpec & { frame: number })[]; drops: (ParticleSpec & { frame: number })[]; tips: Map<number, V3[]>; body: Map<number, V3> }
  const seen: Record<string, Seen> = {};
  const model = modelOf('father_dagon');
  const moves = toCombatant(getEntity('father_dagon')!).moves;

  beforeAll(() => {
    const { g, boss } = bossGame('father_dagon', undefined, 12);
    const c = g.ecs.c;
    c.health.get(g.player.id)!.hp = c.health.get(g.player.id)!.max = 1e7;
    c.brain.delete(boss);
    MODEL_STEPS.own.add(boss);
    const home = { ...c.transform.get(boss)!.pos };
    const [pose, scratch, mats] = [createPose(model.bones.length), createScratch(model.bones.length), new Float32Array(model.bones.length * 12)];
    const posed: Posed = { model, mats, scale: c.body.get(boss)!.height / model.height };
    let [now, frame]: [Seen, number] = [undefined as unknown as Seen, 0];
    const points = createBodyPoints((id) => (id === boss ? posed : undefined));
    const particles = { spawn: (p: ParticleSpec) => void now.drops.push({ ...p, frame }), update: () => undefined } as Particles;
    const trails: BodyTrails = {
      lay(key, row) {
        const k = key.replace(/^\d+:/, '');
        now.rows.set(k, [...(now.rows.get(k) ?? []), { ...row, frame }]);
      },
      update: () => undefined, count: () => 0,
    };
    const sheets: FxSheets = { throw: (s) => void now.sheets.push({ ...s, frame }), update: () => undefined };
    const fx = createBodyFx(g, particles, points, trails, sheets, createWaterForms(g, particles, sheets));
    let time = 0;
    for (const move of Object.keys(moves).filter((m) => m.startsWith('dagon_'))) {
      now = seen[move] = { rows: new Map(), sheets: [], drops: [], tips: new Map(), body: new Map() };
      const [tr, act] = [c.transform.get(boss)!, c.actor.get(boss)!];
      Object.assign(tr, { pos: { ...home }, prev: { ...home } });
      startMove(act, move);
      for (frame = 0; act.move === move && frame < 400; ) {
        stepGame(g, emptyInput());
        if (act.move !== move) break;
        Object.assign(g.reality, { flood: 1, floodAt: { x: home.x, z: home.z, radius: 60, y: g.world.ground(home.x, home.z) } });
        time += 1 / 60;
        frame = act.frame;
        sampleClip(model.clips.get(move)!, frame, pose);
        boneMatrices(model, pose, { x: tr.pos.x, y: tr.pos.y, z: tr.pos.z, yaw: tr.yaw, scale: posed.scale }, scratch, mats, 0);
        now.body.set(frame, { ...tr.pos });
        now.tips.set(frame, points.limbs(boss, move, moveDef(act)!).map((l) => l.tip));
        fx.update(1, time);
      }
    }
    MODEL_STEPS.own.delete(boss);
  });

  it('throw nothing that is not a number', () => {
    const fine = (o: unknown, at: string): void => {
      if (typeof o === 'number') expect(Number.isFinite(o), at).toBe(true);
      else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) fine(v, `${at}.${k}`);
    };
    for (const [move, s] of Object.entries(seen)) {
      for (const [k, rows] of s.rows) rows.forEach((r) => fine(r, `${move} ${k}`));
      s.sheets.forEach((x) => fine(x, `${move} sheet`));
      s.drops.forEach((x) => fine(x, `${move} drop`));
    }
  });
  it('draw their sheets from the hands that strike, where they are', () => {
    for (const move of ['dagon_arms', 'dagon_wake', 'dagon_monolith']) {
      const rows = [...seen[move].rows].filter(([k]) => /^web[LR]$/.test(k)).flatMap(([, r]) => r);
      expect(rows.length, move).toBeGreaterThan(10);
      for (const r of rows) expect(Math.min(...seen[move].tips.get(r.frame)!.map((t) => Math.hypot(t.x - r.tip.x, t.y - r.tip.y, t.z - r.tip.z))), move).toBeLessThan(1e-3);
    }
  });
  it('raise the water where a hand comes down, on the frame it does', () => {
    const { sheets, tips } = seen.dagon_monolith;
    const crowns = sheets.filter((s) => !s.flat && s.arc === undefined); // (an arc of it is what flies off whoever he meets)
    expect(crowns.length).toBeGreaterThanOrEqual(2);
    for (const s of crowns) expect(Math.min(...tips.get(s.frame)!.map((t) => Math.hypot(t.x - s.at.x, t.z - s.at.z)))).toBeLessThan(0.01);
    const lands = moves.dagon_monolith.hit!.window[0];
    for (const s of crowns) expect(Math.abs(s.frame - lands)).toBeLessThanOrEqual(16);
  });
  it('peel a wave off his breast as he wades, and only while he goes', () => {
    const { rows, body } = seen.dagon_wade;
    const [left, right] = [rows.get('bow1') ?? [], rows.get('bow-1') ?? []];
    expect(left.length).toBeGreaterThan(20);
    expect(right.length).toBe(left.length);
    const [from, to] = moves.dagon_wade.motion!.window;
    for (const r of left) {
      expect(r.frame).toBeGreaterThanOrEqual(from);
      expect(r.frame).toBeLessThan(to);
      const p = body.get(r.frame)!;
      expect(Math.hypot(r.tip.x - p.x, r.tip.z - p.z)).toBeLessThan(0.45 * model.height);
    }
  });
  it('cover the ground his breach strikes, on the frame it strikes', () => {
    const hit = moves.dagon_breach.hit!;
    const walls = seen.dagon_breach.sheets.filter((s) => !s.flat && Math.abs(s.frame - hit.window[0]) <= 1 && s.to > hit.radius * 0.3);
    expect(Math.max(...walls.map((s) => s.to))).toBeGreaterThan(hit.radius * 0.9);
    expect(Math.min(...walls.map((s) => s.from))).toBeLessThan(hit.radius * 0.25); // from close about him...
    expect(Math.max(...walls.map((s) => s.to))).toBeLessThan(hit.radius * 1.2); // ...to where it ends, and no further
  });
  it('leave all of it out where the old drawing is asked for', () => {
    FX.old = true;
    expect(reworkedMatter('father_dagon')).toBeUndefined();
    FX.old = false;
    expect(reworkedMatter('father_dagon')).toBe('water');
    expect(reworkedMatter('keziah_mason')).toBeUndefined();
  });
});

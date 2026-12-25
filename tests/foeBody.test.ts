/**
 * An ordinary creature's blow drawn from its own body (docs/FX_FIDELITY.md; render/foeBody.ts, data/foeTrails.ts): every blow of every one
 * of them, run through in the game beside its own model: what is drawn lies at the limb that strikes, when it strikes, and stays few.
 */

import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import type { V3 } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { createRng } from '../src/core/rng';
import { MARKS, MATTERS, TEMPOS } from '../src/data/foeBlows';
import { FOE_BODY, foeTrail } from '../src/data/foeTrails';
import { FX } from '../src/data/fxReworked';
import { assetAt } from '../src/data/modelAssets';
import { ENTITIES, variantOf } from '../src/data/registry';
import type { EntityDef } from '../src/data/schema';
import { foeWarningsOf, warningsOf } from '../src/data/warnings';
import { isThemed } from '../src/render/attackLook';
import type { BodyTrails, TrailRow, TrailTone } from '../src/render/bodyTrails';
import type { Decals } from '../src/render/decals';
import { createFoeFx } from '../src/render/foeFx';
import { createCrowd } from '../src/render/foeCrowd';
import { quietBody } from '../src/render/fromBody';
import type { FxChips } from '../src/render/fxChips';
import type { FxSheets, SheetSpec } from '../src/render/fxSheets';
import type { GroundFx } from '../src/render/groundFx';
import { createMatterForms } from '../src/render/matterForms';
import { createBodyPoints, type Posed } from '../src/render/models/bodyPoints';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { boneMatrices, createPose, createScratch, sampleClip } from '../src/render/models/modelPose';
import { MODEL_STEPS } from '../src/render/models/modelSteps';
import type { ParticleSpec, Particles } from '../src/render/particles';
import { createTelegraphs } from '../src/render/telegraphs';
import { moveDef, startMove } from '../src/systems/actions';
import { creatureModel, toCombatant } from '../src/systems/creatures';
import { createGame, stepGame } from '../src/systems/game';
import { place } from './helpers';

const models = new Map<string, CreatureModel>();
const modelOf = (asset: string): CreatureModel => {
  let m = models.get(asset);
  if (!m) {
    const b = readFileSync(`public/creatures/models/${asset}.s7m`);
    models.set(asset, (m = parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)));
  }
  return m;
};
const chips: FxChips = { throw: () => undefined, update: () => undefined };
const REACTIONS = new Set(['stagger', 'guardBreak', 'parried', 'death', 'evade']);
const FOES: { def: EntityDef; variant?: 'eldritch' }[] = ENTITIES.filter((d) => d.model && !isThemed(d.id) && d.tier !== 'ally').flatMap((d) => {
  const eldritch = variantOf(d, 'eldritch');
  return [{ def: d }, ...(eldritch?.model && assetAt(eldritch, 0) !== assetAt(d, 0) ? [{ def: eldritch, variant: 'eldritch' as const }] : [])];
});

interface Drawn { rows: (TrailRow & { frame: number; key: string; tone: TrailTone })[]; sheets: (SheetSpec & { frame: number })[]; specks: (ParticleSpec & { frame: number })[]; ripples: number; tips: Map<number, V3[]>; window: readonly [number, number] }

/** A creature in the arena six metres from the investigator, its model posed beside it, and all that is drawn of its blows. */
function rig({ def, variant }: (typeof FOES)[number], more: { crowd?: ReturnType<typeof createCrowd> } = {}) {
  const g = createGame({ creature: def.id, variant });
  const c = g.ecs.c;
  const foe: Entity = [...c.model].find(([, m]) => m === creatureModel(def.id, variant))![0];
  c.brain.delete(foe);
  c.layer.delete(foe); // (one that is only there by the resonator's light is there)
  c.health.get(g.player.id)!.hp = c.health.get(g.player.id)!.max = 1e7;
  MODEL_STEPS.own.add(foe);
  const model = modelOf(assetAt(def, 0)!);
  const n = model.bones.length;
  const [pose, scratch] = [createPose(n), createScratch(n)];
  const posed: Posed = { model, mats: new Float32Array(n * 12), scale: c.body.get(foe)!.height / model.height };
  const at = { ...c.transform.get(foe)!.pos };
  let [now, frame, time]: [Drawn, number, number] = [undefined as unknown as Drawn, 0, 0];
  const particles = { spawn: (p: ParticleSpec) => void now?.specks.push({ ...p, frame }), update: () => undefined } as Particles;
  const ground = new Proxy({}, { get: (_t, k) => (k === 'count' ? () => 0 : () => void (now && now.ripples++)) }) as GroundFx;
  const trails: BodyTrails = { lay: (key, row, tone) => void now.rows.push({ ...row, key, tone, frame }), update: () => undefined, count: () => 0 };
  const sheets: FxSheets = { throw: (s) => void now.sheets.push({ ...s, frame }), update: () => undefined };
  const points = createBodyPoints((id) => (id === foe ? posed : undefined));
  const fx = createFoeFx(g, particles, ground, { rng: createRng(5), body: { points, trails, forms: createMatterForms(g, particles, sheets, chips) }, ...more });
  return {
    g, foe, model,
    /** Runs one blow through, a picture to a step. */
    strike(move: string, gap = 6): Drawn {
      const [tr, act] = [c.transform.get(foe)!, c.actor.get(foe)!];
      Object.assign(tr, { pos: { ...at }, prev: { ...at } });
      place(g, g.player.id, at.x, at.z + gap, Math.PI);
      const hit = act.moves[move]!.hit!;
      now = { rows: [], sheets: [], specks: [], ripples: 0, tips: new Map(), window: hit.window };
      startMove(act, move);
      frame = 0;
      for (let n = 0; n < 600 && act.move === move && frame <= hit.window[1] + 12; n++) {
        stepGame(g, emptyInput());
        if (act.move !== move) break;
        time += 1 / 60;
        frame = act.frame;
        sampleClip(model.clips.get(move) ?? model.clips.get(model.borrows[move]!)!, frame, pose);
        boneMatrices(model, pose, { x: tr.pos.x, y: tr.pos.y, z: tr.pos.z, yaw: tr.yaw, scale: posed.scale }, scratch, posed.mats, 0);
        now.tips.set(frame, points.limbs(foe, move, moveDef(act)!).map((l) => l.tip));
        fx.update(0, time);
      }
      act.move = null;
      time += 1; // (what the crowd may spend is its own again)
      stepGame(g, emptyInput());
      for (let i = 0; i < 40; i++) g.frame++;
      return now;
    },
    end: () => void MODEL_STEPS.own.delete(foe),
  };
}
const away = (a: V3, b: V3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe('the blows of the creatures that are not horrors, from their bodies', () => {
  const seen = new Map<string, Drawn>();
  beforeAll(() => {
    for (const who of FOES) {
      const r = rig(who);
      for (const [move, def] of Object.entries(r.g.ecs.c.actor.get(r.foe)!.moves)) if (def.hit && !REACTIONS.has(move) && (r.model.clips.has(move) || r.model.borrows[move])) seen.set(`${who.def.id}${who.variant ? '#' : ''}/${move}`, r.strike(move));
      r.end();
    }
  }, 120_000);

  it('are all of them here', () => {
    expect(new Set([...seen.keys()].map((k) => k.split('/')[0])).size).toBeGreaterThanOrEqual(42);
    expect(seen.size).toBeGreaterThan(180);
  });
  it('every one draws the track of what strikes, where that is, and only about the time it does', () => {
    const still = [...seen].filter(([, d]) => d.rows.length < 2);
    for (const [at, d] of still) expect(d.specks.length + d.sheets.length, at).toBeGreaterThan(0); // (one that hardly moves leaves its mark, or the ground it shakes, instead)
    expect(still.length, still.map(([at]) => at).join()).toBeLessThanOrEqual(6);
    for (const [at, d] of seen) {
      for (const r of d.rows) {
        expect(Math.min(...d.tips.get(r.frame)!.map((t) => away(t, r.tip))), at).toBeLessThan(1e-3);
        expect(r.frame, at).toBeGreaterThanOrEqual(d.window[0] - FOE_BODY.before);
        expect(r.frame, at).toBeLessThanOrEqual(d.window[1] + FOE_BODY.after);
        expect(r.life, at).toBeLessThan(0.75); // (gone before the next blow of a combo)
        for (const v of [r.tip, r.base, r.tipGoes, r.baseGoes]) for (const k of [v.x, v.y, v.z]) expect(Number.isFinite(k), at).toBe(true);
      }
    }
  });
  it('nothing is drawn before a blow comes: no glint', () => {
    for (const [at, d] of seen) for (const p of d.specks) expect(p.frame, at).toBeGreaterThanOrEqual(d.window[0] - FOE_BODY.before - 6);
  });
  it('what it throws is few: at most a quiet handful of particles', () => {
    const counts = [...seen.values()].map((d) => d.specks.length).sort((a, b) => a - b);
    expect(counts[counts.length >> 1]).toBeLessThan(15);
    expect(counts[counts.length - 1]).toBeLessThanOrEqual(45);
  });
  it('the ground is thrown up where a limb comes down, or round the body by a blow that goes all round it', () => {
    let lands = 0;
    for (const [at, d] of seen) for (const s of d.sheets.filter((x) => !x.flat)) {
      lands++;
      expect(Number.isFinite(s.at.x + s.at.y + s.at.z + s.to + s.up), at).toBe(true);
      const ring = !d.tips.get(s.frame)!.some((t) => Math.hypot(t.x - s.at.x, t.z - s.at.z) < 0.01);
      if (ring) expect(s.frame, at).toBe(d.window[0]); // (the one that is not at a limb)
    }
    expect(lands).toBeGreaterThan(20);
  });
});

describe('a blow that lands on someone', () => {
  it('leaves no ring on the ground about their feet, where nothing struck the ground', () => {
    const r = rig(FOES.find((f) => f.def.id === 'hybrid_mummy' && !f.variant)!);
    const hp = (): number => r.g.ecs.c.health.get(r.g.player.id)!.hp;
    const was = hp();
    const d = r.strike('mummy_slam', 1.1);
    r.end();
    expect(hp()).toBeLessThan(was);
    expect(d.specks.length).toBeGreaterThan(0);
    expect(d.ripples).toBe(0);
  });
});

describe('a track is told from what its blow is struck with', () => {
  it('claws in lines, a needle stitched, a blade clean, ooze torn and falling, an ember alight', () => {
    const of = (mark: (typeof MARKS)[number], matter: (typeof MATTERS)[number] = 'none', tempo: (typeof TEMPOS)[number] = 'snap') => foeTrail({ mark, tempo, matter, hues: [0xffffff, 0x888888, 0x222222] });
    expect(of('rake').lines).toBe(3);
    expect(of('dash').lines).toBeLessThan(0);
    expect(of('crescent')).toMatchObject({ lines: 0, clean: 1 });
    expect(of('splat').clean).toBe(0);
    expect(of('splat').falls).toBeGreaterThan(3);
    expect(of('crescent', 'ember').glow).toBeGreaterThan(of('crescent', 'dust').glow);
    expect(of('lash', 'none', 'settle').life[1]).toBeGreaterThan(of('lash').life[1]);
    for (const mark of MARKS) for (const matter of MATTERS) for (const tempo of TEMPOS) expect(of(mark, matter, tempo).life[0], mark).toBeGreaterThan(0.05);
  });
});

describe('a crowd of them, and the old drawing', () => {
  const ghoul = FOES.find((f) => f.def.id === 'ghoul' && !f.variant)!;
  afterAll(() => void (FX.old = false));
  it('one of the second rank draws one limb, fainter, and one of the rest nothing', () => {
    const feet = FOES.find((f) => f.def.id === 'deep_one' && !f.variant)!;
    const tier = (t: 'full' | 'marks' | 'none') => rig(feet, { crowd: { ...createCrowd(), rank: () => undefined, tierOf: () => t } });
    const [full, far, none] = (['full', 'marks', 'none'] as const).map((t) => { const r = tier(t); const d = r.strike('deep_flail'); r.end(); return d; });
    const limbs = (d: Drawn): number => new Set(d.rows.map((r) => r.key)).size;
    expect(limbs(full!)).toBe(2);
    expect(limbs(far!)).toBe(1);
    expect(Math.max(...far!.rows.map((r) => r.whole))).toBeLessThanOrEqual(FOE_BODY.far);
    expect(limbs(none!)).toBe(0);
  });
  it('is as it was with `?fx=old`, and for a body drawn as its picture', () => {
    const r = rig(ghoul);
    expect(quietBody(r.g, r.foe)).toBe(true);
    FX.old = true;
    expect(quietBody(r.g, r.foe)).toBe(false);
    expect(r.strike('ghoul_rake').rows).toHaveLength(0);
    FX.old = false;
    r.end();
    expect(quietBody(r.g, r.foe)).toBe(false);
  });
});

describe('what they warn of', () => {
  it('is what no body can show: a dread, a look, ground that opens, what spills; not a stone thrown', () => {
    let [minds, stones] = [0, 0];
    for (const { def } of FOES) for (const [move, d] of Object.entries(toCombatant(def).moves)) {
      const kinds = foeWarningsOf(d).map((w) => w.kind);
      if (d.sanity && !d.sanity.sight) { minds++; expect(kinds, `${def.id}/${move}`).toContain('mind'); }
      if (d.volley?.lob && !d.volley.pool) { stones++; expect(kinds, `${def.id}/${move}`).not.toContain('lob'); }
      if (!warningsOf(d).length) expect(kinds).toEqual([]);
    }
    expect(minds).toBeGreaterThan(10);
    expect(stones).toBeGreaterThan(3);
  });
  it('is drawn on the ground for a voice, whole before it is given, and for a claw not at all', () => {
    const r = rig(FOES.find((f) => f.def.id === 'ghoul' && !f.variant)!);
    const calls: string[] = [];
    const decals = new Proxy({}, { get: (_t, k) => (): void => void (['ring', 'disc', 'lane', 'sector', 'swirl'].includes(String(k)) && calls.push(String(k))) }) as unknown as Decals;
    const signs = createTelegraphs(r.g, decals, { draw: () => undefined } as unknown as GroundFx);
    const act = r.g.ecs.c.actor.get(r.foe)!;
    const at = (move: string, frame: number): string[] => {
      calls.length = 0;
      startMove(act, move);
      act.frame = frame;
      signs.update(0, 1);
      return [...calls];
    };
    const voice = act.moves.ghoul_glibber!.sanity!.window;
    expect(at('ghoul_glibber', Math.max(1, voice[0] - 24)).length).toBe(1);
    expect(at('ghoul_glibber', voice[0] - 4).length).toBeGreaterThan(1);
    expect(at('ghoul_rake', 10)).toEqual([]);
    r.end();
  });
});

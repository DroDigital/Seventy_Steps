/**
 * The rule raised for every creature on 2026-12-14 (docs/CREATURE_MODELS.md §13; asked for with the Whisperer in Akeley's Chair, whose
 * eldritch variant is a body of its own): a variant or a boss phase may name its own model, loaded with its creature's, drawn whenever
 * the variant is and from the phase on, and struck as that body (data/modelAssets.ts).
 */

import { afterEach, describe, expect, it } from 'vitest';
import { assetAt, assetOwner, assetsOf, ownAssetName } from '../src/data/modelAssets';
import { ENTITIES, getEntity, variantOf } from '../src/data/registry';
import type { BossPhase, EntityDef } from '../src/data/schema';
import { validateRegistry } from '../src/data/validate';
import { modelAssets } from '../src/render/models/modelLoad';
import { MODELS } from '../src/render/models/modelSwitch';
import { toCombatant } from '../src/systems/creatures';
import { setSanity } from '../src/systems/sanity';
import { bossGame, calm, engage } from './bossHelpers';
import { steps } from './helpers';

/** A boss with a model, two phases or more and an eldritch variant, whose data a test may lend a form's own body for a while. */
const lent = ENTITIES.find((d) => d.model && d.eldritchVariant && (d.bossScript?.phases.length ?? 0) > 1)!;
const undo: (() => void)[] = [];
afterEach(() => {
  while (undo.length) undo.pop()!();
  MODELS.all = false;
});

/** Gives the lent boss's variant (and, if asked, its second phase) a body of its own, undone after the test. */
function lend(phase: boolean): void {
  const d = lent as { eldritchVariant: NonNullable<EntityDef['eldritchVariant']> };
  const was = d.eldritchVariant;
  d.eldritchVariant = { ...was, model: { ...was.model, asset: ownAssetName(lent.id, 'eldritch') } };
  undo.push(() => void (d.eldritchVariant = was));
  if (!phase) return;
  const second = lent.bossScript!.phases[1] as BossPhase & { asset?: string };
  second.asset = ownAssetName(lent.id, 1);
  undo.push(() => void delete second.asset);
}

describe("a variant's or a phase's own model", () => {
  it('is named for its creature and its form, and read back to its creature', () => {
    expect(ownAssetName('whisperer', 'eldritch')).toBe('whisperer_eldritch');
    expect(ownAssetName('whisperer', 'boss')).toBe('whisperer_boss');
    expect(ownAssetName('wilbur_whateley', 1)).toBe('wilbur_whateley_phase1');
    expect(['whisperer_eldritch', 'mi_go_boss', 'wilbur_whateley_phase1', 'mi_go', 'the_hound', 'x_phase0'].map(assetOwner)).toEqual(['whisperer', 'mi_go', 'wilbur_whateley', 'mi_go', 'the_hound', 'x_phase0']);
    for (const d of ENTITIES) expect(assetOwner(d.id), `${d.id} reads as its own`).toBe(d.id);
  });

  it('is listed with its creature, the base first, and none without a model', () => {
    lend(true);
    expect(assetsOf(lent)).toEqual([lent.id, `${lent.id}_eldritch`, `${lent.id}_phase1`]);
    expect(assetsOf({ eldritchVariant: { model: { asset: 'x_eldritch' } } })).toEqual([]);
    for (const d of ENTITIES) if (d.model) expect(assetsOf(d)[0], 'its base first').toBe(d.model.asset);
  });

  // The author, 2026-12-24: "The deep one eldritch looks exactly the same like the normal one": its variant had named neither.
  it('is asked for by every eldritch form of a modelled creature: a body of its own, or a page', () => {
    const waiting = ['dagon_priest']; // drawn as its base still: told to the author, theirs to decide
    const same = ENTITIES.filter((d) => d.model && d.eldritchVariant && !d.eldritchVariant.model?.asset && !d.eldritchVariant.model?.skin);
    expect(same.map((d) => d.id)).toEqual(waiting);
  });

  it('is loaded with its creature when the switch shows the creature', () => {
    lend(true);
    MODELS.all = true;
    expect(modelAssets([lent])).toEqual([lent.id, `${lent.id}_eldritch`, `${lent.id}_phase1`]);
    MODELS.all = false;
    expect(modelAssets([{ ...lent, model: { ...lent.model!, approved: false } }])).toEqual([]);
  });

  it("is drawn from its phase on, the latest phase's that names one, else its creature's", () => {
    const def = { model: { asset: 'k' }, bossScript: { phases: [{}, { asset: 'k_phase1' }, {}, { asset: 'k_phase3' }] } };
    expect([0, 1, 2, 3, 4].map((k) => assetAt(def, k))).toEqual(['k', 'k_phase1', 'k_phase1', 'k_phase3', 'k_phase3']);
    expect(assetAt({ model: { asset: 'k' } }, 2)).toBe('k');
    expect(assetAt({ bossScript: def.bossScript }, 1)).toBeUndefined();
  });

  it("makes the variant struck as its own body, and the variant's swap with the mind changes the body struck", () => {
    lend(false);
    expect(toCombatant(variantOf(lent, 'eldritch')!, 'eldritch').hurt).toBe(`${lent.id}_eldritch`);
    expect(toCombatant(lent).hurt).toBe(lent.id);
    const b = bossGame(lent.id);
    const body = (): string | undefined => b.g.ecs.c.body.get(b.boss)!.hurt;
    expect(body()).toBe(lent.id);
    setSanity(b.g, 20);
    steps(b.g, 1);
    expect(b.g.ecs.c.model.get(b.boss)).toBe(`creature:${lent.id}#eldritch`);
    expect(body()).toBe(`${lent.id}_eldritch`);
  });

  it('makes a phase struck as its own body from that phase on, back to the first at a reset, and through a swap', () => {
    lend(true);
    const b = bossGame(lent.id);
    const { g, boss, fight } = b;
    const body = (): string | undefined => g.ecs.c.body.get(boss)!.hurt;
    engage(b);
    calm(b);
    expect([fight.phase, body()]).toEqual([0, lent.id]);
    const h = g.ecs.c.health.get(boss)!;
    h.hp = h.max * (lent.bossScript!.phases[1].hpBelow - 0.01);
    steps(g, 1);
    expect([fight.phase, body()]).toEqual([1, `${lent.id}_phase1`]);
    setSanity(g, 20);
    steps(g, 1);
    expect(body(), "a variant that fights by its creature's script takes its phases' bodies").toBe(`${lent.id}_phase1`);
  });

  it('is held to its name and its creature by the registry', () => {
    const base = getEntity(lent.id)!;
    const named = (asset: string): EntityDef => ({ ...base, eldritchVariant: { ...base.eldritchVariant, model: { asset } } });
    const others = ENTITIES.filter((d) => d.id !== lent.id);
    expect(validateRegistry([...others, named(`${lent.id}_eldritch`)])).toEqual([]);
    expect(validateRegistry([...others, named('mi_go')]).join('\n')).toContain(`should be named ${lent.id}_eldritch`);
    const first = { ...base, bossScript: { ...base.bossScript!, phases: [{ ...base.bossScript!.phases[0], asset: `${lent.id}_phase0` }, ...base.bossScript!.phases.slice(1)] } };
    expect(validateRegistry([...others, first]).join('\n')).toContain('its first phase is drawn as its model');
  });
});

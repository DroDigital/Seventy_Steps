/**
 * What every horror's effects are made of, and what its change of phase does (docs/FX_FIDELITY.md, "Every horror"): each has two matters of
 * its own and a way its limbs draw them, and its cues hang on the marks, the frames and the points of the body that does the act.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PHASE_FX } from '../src/data/bossPhaseFx';
import { FX, horrorFx } from '../src/data/fxReworked';
import { HORROR_FX, TRACKS } from '../src/data/horrorFx';
import { CHIPS, kindOf, MATTERS, MATTER_SPECS } from '../src/data/matterKinds';
import { assetAt } from '../src/data/modelAssets';
import { ENTITIES, getEntity, variantOf } from '../src/data/registry';
import type { EntityDef } from '../src/data/schema';
import { isThemed } from '../src/render/attackLook';
import { parseModel, type CreatureModel, type ModelClip } from '../src/render/models/modelFormat';

const models = new Map<string, CreatureModel>();
function modelOf(asset: string): CreatureModel {
  let m = models.get(asset);
  if (!m) {
    const b = readFileSync(`public/creatures/models/${asset}.s7m`);
    models.set(asset, (m = parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)));
  }
  return m;
}
const horrors = ENTITIES.filter((d) => d.model && isThemed(d.id)).map((d) => d.id);

/** Horror `id` as it fights as a boss: some are only that as their greater form (the shoggoth). */
const fightOf = (id: string): EntityDef | undefined => [getEntity(id)!, variantOf(getEntity(id)!, 'boss')].find((d) => d?.bossScript);

/** The body that does horror `id`'s change to phase `into`, and the clip it does it in: another body's is the move that opens its phase. */
function actOf(id: string, into: number): { model: CreatureModel; clip: ModelClip | undefined } {
  const first = fightOf(id)!;
  const shown = (k: number): EntityDef => (first.bossScript!.phases[k].eldritch && variantOf(getEntity(id)!, 'eldritch')) || first; // (a phase that reveals it: systems/variantSwap.ts)
  const bodyIn = (k: number): string => assetAt(shown(k), k)!;
  const model = modelOf(bodyIn(into));
  const opening = shown(into).bossScript!.phases[into].opening?.move;
  if (bodyIn(into) !== bodyIn(into - 1) && opening) return { model, clip: model.clips.get(opening) };
  return { model, clip: model.clips.get(`phase@${into}`) ?? model.clips.get('phase') };
}

describe('what a horror is made of', () => {
  it('is told for every one of them, of matters there are', () => {
    expect(Object.keys(HORROR_FX).sort()).toEqual([...horrors].sort());
    for (const [id, fx] of Object.entries(HORROR_FX)) {
      for (const m of fx.of) expect(MATTERS, id).toContain(m);
      expect(TRACKS[fx.track], id).toBeDefined();
    }
  });
  it('is its own: no two have the same first and second, so that with the colours out they are told apart', () => {
    const pairs = Object.values(HORROR_FX).map((h) => h.of.join('+'));
    expect(pairs.filter((p, i) => pairs.indexOf(p) !== i)).toEqual([]);
  });
  it('has a kind of its own in the shaders and a chip that there is, for every matter', () => {
    expect(new Set(MATTERS.map(kindOf)).size).toBe(MATTERS.length);
    for (const m of MATTERS) {
      const { chip, mote } = MATTER_SPECS[m].bits;
      expect(Boolean(chip) !== Boolean(mote), `${m}: pieces, or specks`).toBe(true);
      if (chip) expect(CHIPS, m).toContain(chip);
    }
  });
  it('is not asked for while the old drawing is', () => {
    FX.old = true;
    expect(horrorFx('cthulhu')).toBeUndefined();
    FX.old = false;
    expect(horrorFx('cthulhu')).toBe(HORROR_FX.cthulhu);
    expect(horrorFx('ghoul')).toBeUndefined();
  });
});

describe('the cues of every change of phase', () => {
  const changes = horrors.flatMap((id) => (fightOf(id)?.bossScript?.phases ?? []).slice(1).map((_, i) => ({ id, into: i + 1 }))).filter(({ id, into }) => actOf(id, into).clip);
  it('are there for every change a horror acts', () => {
    expect(changes.length).toBeGreaterThan(48);
    const none = changes.filter(({ id, into }) => !PHASE_FX[id]?.some((q) => (q.into ?? 1) === into));
    expect(none.map(({ id, into }) => `${id} ${into}`)).toEqual([]);
  });
  it('hang on marks and frames of that act and points of that body', () => {
    const wrong: string[] = [];
    for (const [id, cues] of Object.entries(PHASE_FX)) for (const cue of cues) {
      const into = cue.into ?? 1;
      const { model, clip } = actOf(id, into);
      const at = `${id} ${into} ${'on' in cue ? cue.on : cue.frame} ${cue.do}`;
      if (!clip) {
        wrong.push(`${at}: no act`);
        continue;
      }
      if ('on' in cue && !((clip.markers[`snd_${cue.on}`]?.length ?? 0) > (cue.nth ?? 0))) wrong.push(`${at}: no such mark`);
      if ('frame' in cue && !(cue.frame > 0 && cue.frame < clip.frames)) wrong.push(`${at}: past its end, ${clip.frames}`);
      const points = new Set([...model.anchors.map((a) => a.name), ...model.bones.map((b) => b.name)]);
      const used = 'at' in cue ? [cue.at] : 'from' in cue && Array.isArray(cue.from) ? (cue.from.flat() as string[]) : [];
      for (const p of used) if (!points.has(p)) wrong.push(`${at}: no point ${p}`);
    }
    expect(wrong).toEqual([]);
  });
});

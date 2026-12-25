/**
 * What every horror's effects are made of, and what its change of phase and its arrival do (docs/FX_FIDELITY.md, "Every horror"): each has two matters of
 * its own and a way its limbs draw them, and its cues hang on the marks, the frames and the points of the body that does the act.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARRIVAL_FX, COMING_FX, comes } from '../src/data/bossArrivalFx';
import { DEATHS } from '../src/data/bossDeaths';
import { MATTER, type MatterId } from '../src/data/bossDeathMatter';
import { FALL_FX } from '../src/data/bossFallFx';
import { PHASE_FX } from '../src/data/bossPhaseFx';
import { MIDDLE, type BodyCue } from '../src/data/bodyCues';
import { FX, horrorFx } from '../src/data/fxReworked';
import { PIECES, SEA } from '../src/data/fallMatter';
import { HORROR_FX, TRACKS } from '../src/data/horrorFx';
import { CHIPS, kindOf, MATTERS, MATTER_SPECS } from '../src/data/matterKinds';
import { assetAt } from '../src/data/modelAssets';
import { ENTITIES, getEntity, variantOf } from '../src/data/registry';
import type { EntityDef } from '../src/data/schema';
import { isThemed } from '../src/render/attackLook';
import { ActCues } from '../src/render/bodyCues';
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

/** What is wrong with a cue of the act `clip` of `model`: a mark it has not, a frame past its end, a point the body has not. */
function wrongIn(of: string, cue: BodyCue, model: CreatureModel, clip: ModelClip | undefined): string[] {
  const at = `${of} ${'on' in cue ? cue.on : cue.frame} ${cue.do}`;
  if (!clip) return [`${at}: no act`];
  const wrong: string[] = [];
  if ('on' in cue && !((clip.markers[`snd_${cue.on}`]?.length ?? 0) > (cue.nth ?? 0))) wrong.push(`${at}: no such mark`);
  if ('frame' in cue && !(cue.frame >= 0 && cue.frame < clip.frames)) wrong.push(`${at}: past its end, ${clip.frames}`);
  const points = new Set([...model.anchors.map((a) => a.name), ...model.bones.map((b) => b.name)]);
  const used = 'at' in cue ? [cue.at] : 'from' in cue && Array.isArray(cue.from) ? (cue.from.flat() as string[]) : [];
  for (const p of used) if (!points.has(p)) wrong.push(`${at}: no point ${p}`);
  return wrong;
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
    const wrong = Object.entries(PHASE_FX).flatMap(([id, cues]) => cues.flatMap((cue) => {
      const { model, clip } = actOf(id, cue.into ?? 1);
      return wrongIn(`${id} ${cue.into ?? 1}`, cue, model, clip);
    }));
    expect(wrong).toEqual([]);
  });
});

describe('the cues of every arrival', () => {
  const bodyOf = (id: string): CreatureModel => modelOf(assetAt(fightOf(id)!, 0)!);
  it('are there for every horror whose model has an act for it', () => {
    const acts = horrors.filter((id) => fightOf(id) && bodyOf(id).clips.has('arrive'));
    expect(acts.length).toBeGreaterThan(40);
    expect(Object.keys(ARRIVAL_FX).sort()).toEqual(acts.sort());
  });
  it('hang on marks and frames of that act and points of that body', () => {
    const wrong = Object.entries(ARRIVAL_FX).flatMap(([id, cues]) => cues.flatMap((cue) => wrongIn(id, cue, bodyOf(id), bodyOf(id).clips.get('arrive'))));
    expect(wrong).toEqual([]);
  });
  it('are there for those whose model has none, on points of that body, and no longer than their scene', () => {
    const none = horrors.filter((id) => fightOf(id) && !bodyOf(id).clips.has('arrive'));
    expect(Object.keys(COMING_FX).sort()).toEqual(none.sort());
    const idle = (id: string) => bodyOf(id).clips.get('idle');
    const wrong = Object.entries(COMING_FX).flatMap(([id, cues]) => cues.flatMap((cue) => wrongIn(id, { ...cue, frame: 0 } as typeof cue, bodyOf(id), idle(id))));
    expect(wrong).toEqual([]);
    for (const [id, cues] of Object.entries(COMING_FX)) for (const cue of cues) expect('frame' in cue && cue.frame < 300, id).toBe(true);
  });
  it('are of the horror\'s own body for one with none, over in the time it takes to come into view', () => {
    for (const frames of [66, 204]) for (const cue of comes(frames)) {
      if ('at' in cue) expect(cue.at).toBe(MIDDLE);
      expect('frame' in cue && cue.frame < frames).toBe(true);
    }
  });
});

describe('the cues of every fall', () => {
  const dying = Object.keys(DEATHS).map((key) => key.split('#')[0]);
  /** The body horror `id` dies in: that of its last phase. */
  const lastOf = (id: string): CreatureModel | undefined => {
    const first = fightOf(id) ?? getEntity(id)!;
    const last = Math.max(0, (first.bossScript?.phases.length ?? 1) - 1);
    const asset = assetAt((first.bossScript?.phases[last]?.eldritch && variantOf(getEntity(id)!, 'eldritch')) || first, last);
    return asset ? modelOf(asset) : undefined;
  };
  it('are there for everything that dies a death of its own', () => {
    expect(Object.keys(FALL_FX).sort()).toEqual([...dying].sort());
  });
  it('hang on marks and frames of that act and points of that body', () => {
    const wrong = Object.entries(FALL_FX).flatMap(([id, cues]) => cues.flatMap((cue) => {
      const model = lastOf(id);
      return model ? wrongIn(id, cue, model, model.clips.get('death')) : [`${id}: no model`];
    }));
    expect(wrong).toEqual([]);
  });
  it('leave no round speck of what has a body of its own: what falls and lies there is a piece, or the sea\'s', () => {
    const round = (Object.keys(MATTER) as MatterId[]).filter((m) => {
      const { shape, floor } = MATTER[m] as { shape?: string; floor?: boolean };
      return floor && (shape === undefined || shape === 'disc' || shape === 'puff' || shape === 'shard') && !PIECES[m] && !SEA.has(m);
    });
    expect(round).toEqual([]);
  });
});

describe('an act of a body', () => {
  it('lets each of its cues go once: on its mark, the nth of them or each, and on its frame', () => {
    const heard: string[] = [];
    const cue = (when: { on: string; nth?: number } | { frame: number }): BodyCue => ({ ...when, do: 'front', reach: 1 });
    const act = new ActCues([cue({ on: 'a' }), cue({ on: 'a', nth: 1 }), cue({ frame: 0 }), cue({ frame: 10 })], (q) => heard.push(JSON.stringify('on' in q ? [q.on, q.nth ?? 'each'] : q.frame)));
    act.at(0);
    act.at(4);
    act.mark('a');
    act.mark('b');
    act.at(12);
    act.mark('a');
    act.at(13);
    expect(heard).toEqual(['0', '["a","each"]', '10', '["a","each"]', '["a",1]']);
  });
});

/**
 * The baked hurt shapes (the author's order of 2026-12-07: a foe is struck only where its body is; data/hurt, systems/hurtParts.ts,
 * tools/creatures/hurt_bake.mjs): every model's bake is current, the baked capsules are where the model's clips pose them, the
 * simulation reads a move's clip and frame by the picture's own rule, and a blade meets a body where a part is and nowhere else.
 */

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { segSegDist2, type V3 } from '../src/core/geom';
import { HURT_DATA } from '../src/data/hurt';
import { CAPSULE_MODELS, CAPSULE_PLANS, MEAN_CLIPS, PICTURE_CLIPS } from '../src/data/hurt/policy';
import { assetOwner, OWN_ASSET } from '../src/data/modelAssets';
import { clipBase, clipStage, staged } from '../src/data/modelStages';
import { capsulesAt, farBones, HURT_BAKE, hurtFrame, JOINED, type CarriedEnd } from '../src/data/hurt/shape';
import { PLAYER_MOVES } from '../src/data/moves';
import { COMBAT, PLAYER } from '../src/data/tuning';
import { capsulesOf } from '../src/render/models/bodyCapsules';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { clipFrame } from '../src/render/models/modelPlayer';
import { morphNames } from '../src/render/models/modelMorphs';
import { showingAt, unseenOf } from '../src/render/models/modelShows';
import { beyondOf, pastSill } from '../src/render/models/modelBeyond';
import { boneMatrices, createPose, createScratch, pointOn, sampleClip, type Pose } from '../src/render/models/modelPose';
import { tidied } from '../src/render/models/skinStray';
import { startMove } from '../src/systems/actions';
import { aimAt, capsuleGap2 } from '../src/systems/combat';
import type { Game } from '../src/systems/components';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { zoneGap } from '../src/systems/hurt';
import { hurtPose, hurtShape, partsGap, partsGapXZ, partsNow, shapeOf } from '../src/systems/hurtParts';
import { hasStance } from '../src/systems/stance';
import { skinAt } from './solidMeasure';

const MODELS = fileURLToPath(new URL('../public/creatures/models/', import.meta.url));
const files = readdirSync(MODELS).filter((f) => f.endsWith('.s7m')).map((f) => f.slice(0, -4)).sort();
const bytesOf = (id: string): Uint8Array => readFileSync(join(MODELS, `${id}.s7m`));
const modelOf = (id: string): CreatureModel => {
  const b = bytesOf(id);
  return tidied(parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)); // (as the game has it once it is loaded)
};
const shaped = files.filter((id) => !HURT_DATA[id]?.keep);
/** Colossi with no room among their legs (2026-12-13): the Dunwich Horror's egg hangs low over two dozen legs "like hogsheads" packed side by side, its trunks about them, so nothing is clear within its band. Rhan-Tegoth's globe hangs as low between his six limbs, and the hide he feeds on under it (2026-12-22). (2027-01-02: Shub-Niggurath was one while balls a metre and a half broader than her filled the hollows between her roots.) */
const SOLID = ['azathoth', 'dunwich_horror', 'rhan_tegoth', 'ghatanothoa', 'hastur'];
/** One whose capsule is a metre broader than it is drawn (2027-01-02: a ball that had nothing of it within had stood in between): he is not held at it but at its skin (systems/solid.ts), and is asked there whether his cane finds it. */
const AT_ITS_SKIN = ['shoggoth_boss'];

/** One that beats its wings as it stands (2027-01-02: they had no shape before): no one pose has what the bake filled in on them, and in play they are held where they are drawn (render/models/livingBodies.ts). */
const BEATS = ['haunter_of_the_dark'];

/** The parts a morph puts away (the meta's `hides`), as the bake reads them: [morph's index, the capsules hidden, the capsule they are drawn into]. */
function hidesOf(model: CreatureModel): [number, number[], number][] {
  const { part } = capsulesOf(model);
  const caps = part.map((k) => model.parts[k].name);
  const hides = (model.meta.hides ?? {}) as Record<string, { parts: string[]; into: string }>;
  return Object.entries(hides).map(([morph, { parts, into }]) => [morphNames(model).indexOf(morph), caps.flatMap((name, i) => (parts.includes(name) ? [i] : [])), caps.indexOf(into)]);
}

const fars = new WeakMap<CreatureModel, number[]>();
/** The bone posing the far end of each capsule its maker gave it, as the bake has it (data/hurt/shape.ts farBones). */
function farOf(model: CreatureModel): number[] {
  let f = fars.get(model);
  if (!f) fars.set(model, (f = farBones(model.bones, model.parts.flatMap((p) => p.capsules), model.height)));
  return f;
}

/** Whether capsule `i`, its ends at `A` and `B`, stands past the sill of an opening its body carries (render/models/modelBeyond.ts), and what then holds it. */
function beyondAt(model: CreatureModel, mats: Float32Array, i: number, A: V3, B: V3): number | null {
  const opening = beyondOf(model);
  if (!opening) return null;
  const [O, Z] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
  pointOn(mats, 0, opening.frame, [0, 0, 0], O);
  pointOn(mats, 0, opening.frame, [0, 0, 1], Z);
  const z = (p: V3): number => (p.x - O.x) * (Z.x - O.x) + (p.y - O.y) * (Z.y - O.y) + (p.z - O.z) * (Z.z - O.z);
  const { part } = capsulesOf(model);
  const kind = opening.parts[part[i]];
  return pastSill(opening, kind, z(A)) && pastSill(opening, kind, z(B)) ? part.indexOf(opening.into) : null;
}

/** Where an end of a capsule stands in the posed model: as the skin it was set in goes, by its bones and its morphs (2027-01-02; one its maker gave it hangs on one bone). */
function endAt([bones, morphs]: CarriedEnd, mats: Float32Array, pose: Pose, out: V3): void {
  const moved = [0, 1, 2].map((k) => (morphs ?? []).reduce((sum, m) => sum + m[k + 1] * pose.morph[m[0]], 0));
  const p = { x: 0, y: 0, z: 0 };
  Object.assign(out, p);
  for (const [bone, share, ...at] of bones) {
    pointOn(mats, 0, bone, at.map((v, k) => v + moved[k]) as [number, number, number], p);
    out.x += p.x * share;
    out.y += p.y * share;
    out.z += p.z * share;
  }
}

/** How much broader than it was made bone `b` has what it bears, across it: the lengths of what its matrix makes of the three axes, but for the longest. */
function swellAt(mats: Float32Array, b: number): number {
  const along = [0, 1, 2].map((k) => Math.hypot(mats[b * 12 + k], mats[b * 12 + k + 4], mats[b * 12 + k + 8])).sort((x, y) => x - y);
  return Math.sqrt(along[0] * along[1]);
}

/** The radius of capsule `i` in the posed model: a great adversary's grows and shrinks with the bones it is carried by (2027-01-02: Yog-Sothoth's globes, a pod drawn in). */
function radiusAt(model: CreatureModel, mats: Float32Array, i: number): number {
  const { radius, grows } = capsulesOf(model);
  return radius[i] * grows![i].reduce((sum, [bone, share]) => sum + swellAt(mats, bone) * share, 0);
}

/** Whether capsule `i` is of a part that is not there at frame `f` of `clip`, and what then holds it: the first that is always there (2027-01-02: the flying polyp's pods, which show as they strike). */
function unseenAt(model: CreatureModel, clip: string, f: number, i: number): number | null {
  const unseen = unseenOf(model);
  const { part } = capsulesOf(model);
  if (!unseen?.hidden[part[i]] || unseen.shows.get(clip)?.some((s) => s[0] === part[i] && showingAt(s, f) >= 0.5)) return null;
  return part.findIndex((k) => !unseen.hidden[k]);
}

/** Where capsule `i`'s ends stand in the model as frame `f` of `clip` has posed it (`mats`): a part put away, unseen, or past a sill, is a ball in the middle of what holds it, as the bake has it. */
function endsAt(model: CreatureModel, mats: Float32Array, pose: Pose, hides: [number, number[], number][], i: number, A: V3, B: V3, clip: string, f: number): void {
  const { near, far } = capsulesOf(model);
  const lay = (k: number): void => {
    endAt(near[k], mats, pose, A);
    endAt(far[k], mats, pose, B); // (its far end on a child's joint follows that joint)
  };
  lay(i);
  const holds = hides.find(([m, hidden]) => pose.morph[m] >= 0.5 && hidden.includes(i))?.[2] ?? unseenAt(model, clip, f, i) ?? beyondAt(model, mats, i, A, B);
  if (holds === null) return;
  lay(holds);
  const mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, z: (A.z + B.z) / 2 };
  Object.assign(A, mid);
  Object.assign(B, mid);
}

/** A creature alone, its brain taken, held at `frame` of `move` (null: standing). */
function held(id: string, move: string | null, frame = 0): { g: Game; e: Entity } {
  const g = createGame();
  const form = OWN_ASSET.exec(id)?.[2]; // (a form's own file, `<id>_eldritch`: its creature in that form, data/modelAssets.ts)
  const e = spawnCreature(g, assetOwner(id), { x: 40, z: 40, yaw: 0.7 }, form === 'eldritch' || form === 'boss' ? form : undefined)!;
  g.ecs.c.brain.delete(e);
  const a = g.ecs.c.actor.get(e)!;
  if (move) { startMove(a, move); a.frame = frame; }
  return { g, e };
}

/** How far a short blade at `p` is from the old upright capsule's skin (combat.ts before 2026-12-07). */
function oldGap(g: Game, e: Entity, p: V3): number {
  const [at, b] = [g.ecs.c.transform.get(e)!.pos, g.ecs.c.body.get(e)!];
  const [bottom, top] = [{ x: at.x, y: at.y + Math.min(b.radius, COMBAT.foot), z: at.z }, { x: at.x, y: at.y + b.height - b.radius, z: at.z }];
  return Math.sqrt(segSegDist2(p, p, bottom, top)) - b.radius;
}
const gapAt = (g: Game, e: Entity, p: V3, reach = 0): number => { const r = capsuleGap2(g, e, p, p, reach); return Math.sqrt(r.gap2) - r.radius; };

describe('every model has a current bake', () => {
  it('each .s7m is baked from the file that lies there, by the bake as it is now', () => {
    for (const id of files) {
      const d = HURT_DATA[id];
      expect(d, `${id}: no bake (node tools/creatures/hurt_bake.mjs ${id})`).toBeDefined();
      expect(d.hash, `${id}: its model was rebuilt and its bake is stale (node tools/creatures/hurt_bake.mjs ${id})`).toBe(createHash('sha256').update(bytesOf(id)).digest('hex').slice(0, 16));
      expect(d.v, `${id}: baked by an older bake (node tools/creatures/hurt_bake.mjs --all)`).toBe(HURT_BAKE);
    }
    expect(Object.keys(HURT_DATA).sort()).toEqual(files);
  });

  it('a body that is not solid keeps its capsule, and only such a body', () => {
    for (const id of files) {
      const keeps = CAPSULE_MODELS[id] ?? CAPSULE_PLANS[modelOf(id).plan];
      expect(HURT_DATA[id].keep, id).toBe(keeps);
      expect(hurtShape(id) === null, id).toBe(!!keeps);
    }
    expect(files.filter((id) => HURT_DATA[id].keep)).toEqual(['algol_light_being', 'child_of_yig', 'colour_out_of_space', 'moon_bog_wraith', 'rat_swarm', 'the_unnamable', 'voice_in_the_tomb']);
  });
});

describe('the baked shape is the model, posed', () => {
  it('every capsule of every clip stands within the bake\'s bound of where the model\'s bones have it, at whole frames and between them', () => {
    for (const id of shaped) {
      const [model, d, s] = [modelOf(id), HURT_DATA[id], hurtShape(id)!];
      const swells = !!capsulesOf(model).grows; // (2027-01-02: a great adversary's radii grow and shrink with its bones, and are keyed as its ends are, to the same bound)
      const caps = capsulesOf(model).radius; // (those its maker gave it, and what the bake made of a great adversary's: tools/creatures/body_fit.mjs)
      const hides = hidesOf(model);
      expect(s.radius.length, id).toBe(caps.length);
      const [pose, scratch, mats] = [createPose(model.bones.length), createScratch(model.bones.length), new Float32Array(model.bones.length * 12)];
      const [A, B, out] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, new Float32Array(caps.length * 7)];
      let [worst, wide, swell] = [0, 0, 0]; // (the furthest any end is off, and any radius, and any that swells: asserted once a body, not once a capsule of every frame)
      for (const clip of model.clips.values()) {
        if (PICTURE_CLIPS.includes(clipBase(clip.name))) { expect(s.clips.has(clip.name), `${id} ${clip.name}`).toBe(false); continue; }
        const baked = s.clips.get(clip.name)!;
        expect(baked, `${id} ${clip.name}`).toBeDefined();
        if (MEAN_CLIPS.includes(clipBase(clip.name))) continue;
        for (let f = 0; f <= clip.frames; f += clip.frames > 40 ? 3.25 : 1.25) {
          sampleClip(clip, f, pose);
          boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, mats, 0);
          capsulesAt(s, baked, f, out);
          caps.forEach((r, i) => {
            endsAt(model, mats, pose, hides, i, A, B, clip.name, f);
            worst = Math.max(worst, Math.hypot(out[i * 7] - A.x, out[i * 7 + 1] - A.y, out[i * 7 + 2] - A.z), Math.hypot(out[i * 7 + 3] - B.x, out[i * 7 + 4] - B.y, out[i * 7 + 5] - B.z));
            if (swells) swell = Math.max(swell, Math.abs(out[i * 7 + 6] - radiusAt(model, mats, i)));
            else wide = Math.max(wide, Math.abs(out[i * 7 + 6] - r));
          });
        }
      }
      expect(Math.abs(d.tol - 0.02 * Math.max(1, model.height / 2)), id).toBeLessThanOrEqual(0.0005 + 1e-9); // (the bake writes it to the millimetre: Bokrug's 49.5 mm stands on the half) 2 cm for a body up to two metres, in proportion for a taller one
      expect(wide, `${id}: a radius off its model's`).toBeLessThan(0.001);
      expect(swell, `${id}: a radius ${swell.toFixed(3)} m off what its bones have swollen it to`).toBeLessThanOrEqual(d.tol * 1.5);
      expect(worst, `${id}: ${worst.toFixed(3)} m off its model`).toBeLessThanOrEqual(d.tol * 1.5); // (the bake holds every half frame; between two the bones turn and the stored ends go straight: 3 cm in all for a body up to two metres)
    }
  }, 120_000);

  it('a standing body is where its idle mostly has it: three quarters of the idle lies within a tenth of a metre of it (in proportion for a tall body)', () => {
    for (const id of shaped) {
      const [model, s] = [modelOf(id), hurtShape(id)!];
      const caps = capsulesOf(model).radius;
      const [pose, scratch, mats] = [createPose(model.bones.length), createScratch(model.bones.length), new Float32Array(model.bones.length * 12)];
      const [A, B, out, hides] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, new Float32Array(caps.length * 7), hidesOf(model)];
      capsulesAt(s, s.clips.get('idle')!, 0, out);
      const idle = model.clips.get('idle')!;
      const made = BEATS.includes(id) ? caps.length - HURT_DATA[id].body!.fit.length : caps.length; // (those its maker gave it)
      const great = (r: number): boolean => !model.meta.globes || r > model.height / 20; // (a body of globes by its great ones: the small go round them, and no one pose has them)
      let [near, all] = [0, 0];
      for (let f = 0; f < idle.frames; f += 5) {
        sampleClip(idle, f, pose);
        boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, mats, 0);
        caps.forEach((r, i) => {
          if (i >= made || !great(r)) return;
          endsAt(model, mats, pose, hides, i, A, B, 'idle', f);
          all++;
          if (Math.hypot(out[i * 7] - A.x, out[i * 7 + 1] - A.y, out[i * 7 + 2] - A.z) <= 0.1 * Math.max(1, model.height / 2)) near++;
        });
      }
      expect(near / all, `${id}: ${Math.round((near / all) * 100)}% of its idle is at its standing shape`).toBeGreaterThan(0.75);
    }
  });
  it('a limb drawn out by its bones\' moves stays whole: a capsule ending on its child\'s joint meets the child\'s capsule there in every clip (2026-12-13: the Dunwich Horror\'s trunks, Wilbur\'s feelers, the gorgon\'s tresses)', () => {
    for (const id of shaped) {
      const model = modelOf(id);
      const caps = model.parts.flatMap((p) => p.capsules);
      const far = farOf(model);
      const near = JOINED * Math.max(1, model.height / 2);
      const pairs = caps.flatMap((c, i) => {
        const k = caps.findIndex((d) => d[0] === far[i] && far[i] !== c[0] && Math.hypot(d[1] - c[4], d[2] - c[5], d[3] - c[6]) <= near);
        return k < 0 ? [] : [[i, k]];
      });
      if (!pairs.length) continue;
      const [pose, scratch, mats] = [createPose(model.bones.length), createScratch(model.bones.length), new Float32Array(model.bones.length * 12)];
      const [A, B] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];
      let worst = 0;
      for (const clip of model.clips.values()) {
        for (let f = 0; f < clip.frames; f += 3) {
          sampleClip(clip, f, pose);
          boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, mats, 0);
          for (const [i, k] of pairs) {
            const [c, d] = [caps[i], caps[k]];
            pointOn(mats, 0, far[i], [c[4], c[5], c[6]], A);
            pointOn(mats, 0, d[0], [d[1], d[2], d[3]], B);
            worst = Math.max(worst, Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z));
          }
        }
      }
      expect(worst, `${id}: a drawn-out limb's capsules part ${worst.toFixed(3)} m at a joint`).toBeLessThan(near * 2);
    }
  });
});

describe('the simulation reads the picture\'s clip and frame', () => {
  it('a blow\'s frame runs through its clip\'s strike markers as the model player\'s does, and a reaction with no clip plays the stagger', () => {
    for (const id of shaped) {
      const [model, s] = [modelOf(id), hurtShape(id)!];
      const { g, e } = held(id, null);
      const a = g.ecs.c.actor.get(e)!;
      expect(hurtPose(g, e, s).name, id).toBe('idle');
      for (const [name, def] of Object.entries(a.moves)) {
        const clip = model.clips.get(name) ?? model.clips.get(model.borrows[name] ?? '');
        for (const f of [0, Math.floor(def.frames / 3), def.hit?.window[0] ?? 1, def.hit?.window[1] ?? 2, def.frames - 1]) {
          startMove(a, name);
          a.frame = f;
          const p = hurtPose(g, e, s);
          if (name === 'evade') { expect(['run', 'walk', 'idle'], id).toContain(p.name); continue; }
          if (s.clips.has('stoop') && (name === 'stagger' || name === 'parried')) { expect(p.name, `${id} ${name}`).toBe('stoop'); continue; } // a colossus reeling is stooped (systems/hurt.ts), as its picture is
          if (!clip) { expect(p.name, `${id} ${name}`).toBe(['stagger', 'guardBreak', 'parried'].includes(name) ? 'stagger' : 'idle'); continue; }
          expect(p.name, `${id} ${name}`).toBe(clip.name);
          const attack = !['death', 'stagger', 'guardBreak', 'parried'].includes(name);
          expect(p.frame, `${id} ${name} at ${f}`).toBeCloseTo(attack ? clipFrame(clip, f, def.frames, def.hit?.window) : (f / def.frames) * clip.frames, 6);
          expect(hurtFrame(p.clip, f, def.frames, def.hit?.window), `${id} ${name}`).toBeCloseTo(clipFrame(clip, f, def.frames, def.hit?.window), 6);
        }
      }
    }
  });

  it("a change of phase is struck as its picture lays it on: the phase before until its `phase` act's swap, the new one after (2026-12-13)", () => {
    const swapped = shaped.filter((id) => hurtShape(id)!.swap !== undefined);
    expect(swapped, 'Wilbur Whateley changes at his act').toContain('wilbur_whateley');
    expect(swapped.filter((id) => Object.keys(hurtShape(id)!.swaps ?? {}).length > 1), 'Hastur changes twice, each time at an act of its own (2026-12-23)').toContain('hastur');
    const acts = swapped.flatMap((id) => [...modelOf(id).clips.values()].filter((c) => clipBase(c.name) === 'phase' && c.markers.swap).map((act) => [id, act] as const));
    for (const [id, act] of acts) {
      const s = hurtShape(id)!;
      const stage = Math.max(1, clipStage(act.name)); // the phase it opens: the second, or a later one whose own act it is (`phase@2`: 2026-12-22, the High Priest's lamp)
      const swap = s.swaps?.[stage] ?? s.swap!;
      expect(swap, id).toBe(act.markers.swap![0]);
      const { g, e } = held(id, null);
      const f = g.ecs.c.fight.get(e);
      expect(f, `${id} fights in phases`).toBeDefined();
      Object.assign(f!, { phase: stage, frames: 500, phasedAt: 500 });
      const later = s.clips.get(`idle@${stage}`)!;
      const before = staged((n) => s.clips.get(n), 'idle', stage - 1);
      expect(later, `${id} has an idle of the phase it opens`).toBeDefined();
      for (const [after, clip] of [[0, before], [swap - 1, before], [swap, later], [swap + 200, later]] as const) {
        f!.frames = 500 + after;
        expect(hurtPose(g, e, s).clip === clip, `${id} ${after} frames into its phase ${stage + 1}`).toBe(true);
      }
      const opening = { move: 'priest_slip', frames: 190, untouched: 150 };
      f!.stood = { x: 0, z: 0, yaw: 0, frames: 500, opening }; // (2026-12-22) entered at once with the phase before, whose own new body an opening move holds: its act waits for that
      for (const [after, clip] of [[190, before], [190 + swap - 1, before], [190 + swap, later]] as const) {
        f!.frames = 500 + after;
        expect(hurtPose(g, e, s).clip === clip, `${id} ${after} frames into both its phases`).toBe(true);
      }
    }
  });

  it('the same body, struck twice, answers the same, and the capsule of a body with no shape is as it was', () => {
    const { g, e } = held('ghoul', 'ghoul_rake', 22);
    const p = { x: 40.3, y: 1.1, z: 40.5 };
    expect(capsuleGap2(g, e, p, p)).toEqual(capsuleGap2(g, e, p, p));
    const g2 = createGame();
    for (const id of ['colour_out_of_space', 'rat_swarm']) { // (they keep the capsule by their plan: every other creature has its model's shape since 2026-12-24, Phase 21)
      const foe = spawnCreature(g2, id, { x: 40, z: 40, yaw: 0 })!;
      const b = g2.ecs.c.body.get(foe)!;
      expect(partsNow(g2, foe), id).toBeNull();
      expect(capsuleGap2(g2, foe, p, p).radius, id).toBe(b.radius);
      g2.ecs.despawn(foe);
    }
  });
});

describe('a blade meets a foe only where its body is', () => {
  /** The end of a part's capsule that stands furthest out from the body's axis, and how far past the old capsule's skin it is. */
  const furthest = (g: Game, e: Entity): { p: V3; past: number } => {
    const [parts, at] = [partsNow(g, e)!, g.ecs.c.transform.get(e)!.pos];
    let best = { p: { x: 0, y: 0, z: 0 }, past: -Infinity };
    for (let i = 0; i < parts.n * 7; i += 7) for (const k of [i, i + 3]) {
      const p = { x: parts.caps[k], y: parts.caps[k + 1], z: parts.caps[k + 2] };
      const past = Math.hypot(p.x - at.x, p.z - at.z);
      if (past > best.past) best = { p, past };
    }
    return { p: best.p, past: oldGap(g, e, best.p) };
  };

  it('a limb held out is struck where the old capsule had only air: Dr Muñoz\'s hand in his lunge, the ghoul\'s rake, the cultist\'s jostle', () => {
    for (const [id, move, frame, least] of [['dr_munoz', 'munoz_chest', 28, 0.5], ['ghoul', 'ghoul_rake', 22, 0.8], ['cthulhu_cultist', 'cultist_jostle', 40, 0.5]] as const) {
      const { g, e } = held(id, move, frame);
      const { p, past } = furthest(g, e);
      expect(past, `${id} ${move}: its limb stands ${past.toFixed(2)} m past the old capsule`).toBeGreaterThan(least);
      expect(gapAt(g, e, p), `${id} ${move}`).toBeLessThanOrEqual(0); // the blade's point is in the limb: struck, by a blade of no breadth at all
      expect(past, id).toBeGreaterThan(0.4); // and the old capsule would have let a blade 0.4 m round pass
    }
  });

  it('a lunge carries the body off its axis: Dr Muñoz\'s hips go 0.28 m ahead, and a blade through the air behind his feet, in the old capsule, misses', () => {
    const { g, e } = held('dr_munoz', 'munoz_chest', 28);
    const [tr, b] = [g.ecs.c.transform.get(e)!, g.ecs.c.body.get(e)!];
    const behind = { x: tr.pos.x - Math.sin(tr.yaw) * (b.radius - 0.05), y: tr.pos.y + 1.2, z: tr.pos.z - Math.cos(tr.yaw) * (b.radius - 0.05) };
    expect(oldGap(g, e, behind)).toBeLessThan(0); // inside the old capsule, at his back
    expect(gapAt(g, e, behind), 'the air he has left').toBeGreaterThan(0.15);
  });

  it('a blade through the old capsule\'s empty air misses: over the cultist bent in his jostle, over the troglodyte on all fours, over the ghoul\'s spined hump, beside the Hound', () => {
    // (the ghoul's Tripo body, 2026-12-09: its spined hump rises within 0.14 m of that place, its capsules 0.2 m and more below it)
    for (const [id, move, frame, x, y, z, air] of [['cthulhu_cultist', 'cultist_jostle', 40, 0, 1.6, 0, 0.1], ['exham_troglodyte', null, 0, 0.16, 1.45, -0.08, 0.4], ['ghoul', null, 0, -0.08, 1.8, -0.16, 0.2], ['the_hound', null, 0, -0.64, 0.25, 0, 0.4]] as const) {
      const { g, e } = held(id, move, frame);
      const tr = g.ecs.c.transform.get(e)!;
      const [sin, cos] = [Math.sin(tr.yaw), Math.cos(tr.yaw)];
      const p = { x: tr.pos.x + x * cos + z * sin, y: tr.pos.y + y, z: tr.pos.z - x * sin + z * cos }; // (a place in its own frame: +z ahead of it)
      expect(oldGap(g, e, p), `${id}: inside the old capsule`).toBeLessThan(0);
      expect(gapAt(g, e, p), `${id}: nothing of it is there`).toBeGreaterThan(air);
    }
  });

  it('a bullet\'s line meets it at a part and passes where none is', () => {
    const { g, e } = held('exham_troglodyte', null);
    const tr = g.ecs.c.transform.get(e)!;
    const line = (y: number): number => {
      const r = capsuleGap2(g, e, { x: tr.pos.x - 6, y: tr.pos.y + y, z: tr.pos.z }, { x: tr.pos.x + 6, y: tr.pos.y + y, z: tr.pos.z }, COMBAT.shotRadius);
      return Math.sqrt(r.gap2) - r.radius - COMBAT.shotRadius;
    };
    expect(line(0.6)).toBeLessThanOrEqual(0); // through its body
    expect(line(1.4)).toBeGreaterThan(0); // over its back: 1.53 m of capsule, 1.05 m of troglodyte
  });

  it('a colossus with a model is struck at its parts, not along its bands, and a mark on the ground meets it where it stands', () => {
    for (const id of shaped) {
      const { g, e } = held(id, null);
      if (!g.ecs.c.body.get(e)!.assembly) continue;
      const [tr, b] = [g.ecs.c.transform.get(e)!, g.ecs.c.body.get(e)!];
      expect(shapeOf(b), id).not.toBeNull(); // (its bands retired: stance.ts lets the investigator in among its legs)
      const spots = Array.from({ length: 24 }, (_, i) => ({ x: tr.pos.x + Math.sin((i / 24) * Math.PI * 2) * b.radius * 0.9, y: tr.pos.y + 1, z: tr.pos.z + Math.cos((i / 24) * Math.PI * 2) * b.radius * 0.9 }));
      const clear = spots.filter((p) => partsGapXZ(g, e, p, 2)! > 0.5);
      if (SOLID.includes(id)) { // a body solid to its rim: every place in its band is struck at a part
        for (const p of spots) expect(partsGapXZ(g, e, p, 2), `${id}: solid to its rim`).toBeLessThan(0.15); // (a hand's breadth: between two limbs)
        continue;
      }
      expect(clear.length, `${id}: somewhere inside its legs' band no part of it stands`).toBeGreaterThan(0);
      for (const p of clear) {
        if (!b.assembly!.hit) expect(Math.sqrt(zoneGap(g, e, p, p, 0)!.gap2), id).toBe(0); // the band would have been struck there (a body of spheres had none: it was struck at its balls)
        expect(gapAt(g, e, p), id).toBeGreaterThan(0.4);
      }
      const parts = partsNow(g, e)!;
      const low = Array.from({ length: parts.n }, (_, i) => i * 7).reduce((a, b) => (parts.caps[b + 1] - parts.caps[b + 6] < parts.caps[a + 1] - parts.caps[a + 6] ? b : a)); // what of it is lowest: a foot, whichever part is named last
      const foot = { x: parts.caps[low], y: tr.pos.y, z: parts.caps[low + 2] };
      expect(partsGapXZ(g, e, foot, 2), id).toBe(0);
    }
  });

  it('a body is struck by the cane from where its capsule lets the investigator stand: ahead of it, standing or walking, in each phase it has a stance of its own for, with a tenth of a metre to spare (2026-12-19: Yig, built 0.55 m behind his capsule\'s middle, could not be)', () => {
    // (docs/CREATURE_MODELS.md §8: a model or a clip that leaves its body out of the blade's reach is refitted, `SHIFT` in tools/creatures/build.py;
    // a colossus is stood among its legs, stance.ts, and is not judged from its capsule. Its flanks are not judged here: the body push is round)
    const hit = PLAYER_MOVES.light1.hit!;
    for (const id of shaped) {
      const { g, e } = held(id, null);
      if (hasStance(g, e)) continue;
      const [tr, b] = [g.ecs.c.transform.get(e)!, g.ecs.c.body.get(e)!];
      const [sin, cos] = [Math.sin(tr.yaw), Math.cos(tr.yaw)];
      const later = [1, 2, 3].filter((n) => shapeOf(b)!.clips.has(`idle@${n}`)); // (2026-12-22: Bokrug, who lifts his head away from the front of his ground as he wakes)
      for (const [stage, walking] of [0, ...later].flatMap((n) => [[n, false], [n, true]] as const)) {
        if (stage) Object.assign(g.ecs.c.fight.get(e)!, { phase: stage, frames: 5000, phasedAt: 0 });
        tr.prev = walking ? { x: tr.pos.x - sin * 0.02, y: tr.pos.y, z: tr.pos.z - cos * 0.02 } : { ...tr.pos }; // (out of a move its walk's mean pose, hurtParts.ts)
        const stand = AT_ITS_SKIN.includes(id) ? skinAt(g, e, 0) : b.radius + PLAYER.radius;
        const me = { x: tr.pos.x + sin * stand, y: tr.pos.y, z: tr.pos.z + cos * stand };
        const root = { x: me.x, y: me.y + hit.height, z: me.z };
        const tip = { x: me.x - sin * hit.reach, y: root.y, z: me.z - cos * hit.reach };
        const gap = partsGap(g, e, aimAt(g, e, me.y, root), aimAt(g, e, me.y, tip))!;
        expect(gap - hit.radius, `${id} ${walking ? 'walking' : 'standing'}${stage ? ` in phase ${stage + 1}` : ''}: the cane's light blow falls ${(gap - hit.radius).toFixed(2)} m short`).toBeLessThanOrEqual(-0.1);
      }
    }
  });

  it('a taller variant\'s parts are as much larger as the picture draws them', () => {
    const [base, tall] = [held('ghoul', null), held('ghoul', null)];
    const b = tall.g.ecs.c.body.get(tall.e)!;
    const top = partsNow(base.g, base.e)!.top - base.g.ecs.c.transform.get(base.e)!.pos.y;
    b.height *= 1.5;
    expect(partsNow(tall.g, tall.e)!.top - tall.g.ecs.c.transform.get(tall.e)!.pos.y).toBeCloseTo(top * 1.5, 4);
  });
});

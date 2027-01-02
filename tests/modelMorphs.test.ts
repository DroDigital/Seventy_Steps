/**
 * A soft body's morphs (docs/CREATURE_MODELS.md, "The formats": `morphs`; render/models/modelMorphs.ts): read for every level of
 * detail, weighted by its clips' morph tracks, carried through a mix, a laid reaction and a copy, and kept in the last texel of a
 * row's state, every texel before it where it was.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clipStage } from '../src/data/modelStages';
import { parseModel, type CreatureModel, type ModelClip } from '../src/render/models/modelFormat';
import { morphNames, morphOffsets, morphShades, morphTurn } from '../src/render/models/modelMorphs';
import { createModelPlayer } from '../src/render/models/modelPlayer';
import { copyPose, createPose, layPose, mixPose, sampleClip } from '../src/render/models/modelPose';
import { SKIN_HEADER, SKIN_MORPH, SKIN_PARTS, SKIN_WOUNDS } from '../src/render/shaders/skin';

const DIR = join(__dirname, '..', 'public', 'creatures', 'models');
const read = (id: string): CreatureModel => {
  const b = readFileSync(join(DIR, `${id}.s7m`));
  return parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const being = read('being_from_beyond');

/** A morph a change of phase lays on for good: nought in every clip of the first phase, whole in those of the second (`later` and all named `@1`), and never back within the change. */
const keptFrom = (m: CreatureModel, morph: number, later: readonly string[], acts: readonly string[] = ['phase']): void => {
  const pose = createPose(m.bones.length);
  const weight = (clip: ModelClip, f: number): number => {
    sampleClip(clip, f, pose);
    return pose.morph[morph];
  };
  for (const [name, clip] of m.clips) {
    if (acts.includes(name)) continue;
    const kept = name.endsWith('@1') || later.includes(name);
    for (const f of [0, clip.frames / 2, clip.frames]) expect(weight(clip, f), `${name} at ${f}`).toBeCloseTo(kept ? 1 : 0, 3);
  }
  const phase = m.clips.get('phase')!;
  let last = 0;
  for (let f = 0; f <= phase.frames; f++) {
    const w = weight(phase, f);
    expect(w, `never back, at ${f}`).toBeGreaterThanOrEqual(last - 1e-3);
    last = w;
  }
  expect(weight(phase, 0)).toBe(0);
  expect(last).toBeCloseTo(1, 3);
};

describe('a soft body', () => {
  it('keeps its morph weights in the last texels of a row\'s state, after the parts and the wounds', () => {
    expect(SKIN_PARTS.at + Math.ceil(SKIN_PARTS.most / 4)).toBe(SKIN_WOUNDS.at);
    expect(SKIN_WOUNDS.at + SKIN_WOUNDS.most * 2).toBe(SKIN_MORPH.at);
    expect(SKIN_MORPH.at + SKIN_MORPH.most / 4).toBeLessThanOrEqual(SKIN_HEADER); // (sixteen, four a texel, from 2026-12-12)
  });

  it('reads its four morphs at every level of detail, each moving its mass and leaving its threads', () => {
    expect(morphNames(being)).toEqual(['quiver', 'gather', 'spread', 'sag']);
    being.lods.forEach((lod, i) => {
      const offsets = morphOffsets(being, i);
      expect(offsets.length).toBe(4);
      for (const o of offsets) {
        expect(o.length).toBe(lod.verts * 3);
        expect(o.every(Number.isFinite)).toBe(true);
        let [moved, most] = [0, 0];
        for (let v = 0; v < lod.verts; v++) {
          const d = Math.hypot(o[v * 3], o[v * 3 + 1], o[v * 3 + 2]);
          if (d > 1e-4) moved++;
          most = Math.max(most, d);
        }
        expect(moved).toBeGreaterThan(lod.verts * 0.3);
        expect(most).toBeLessThan(0.8); // (metres: a change of its surface, never a part of it thrown off)
      }
      const filament = being.parts.findIndex((p) => p.name === 'filaments');
      const quiver = offsets[0];
      for (let v = 0; v < lod.verts; v++) if (lod.part[v] === filament && lod.weights[v * 4] === 255) expect(Math.hypot(quiver[v * 3], quiver[v * 3 + 1], quiver[v * 3 + 2])).toBeLessThan(1e-3);
    });
  });

  it('is weighted by its clips: it gathers before it launches and is spread over what it takes', () => {
    const [pose, other, from] = [createPose(being.bones.length), createPose(being.bones.length), createPose(being.bones.length)];
    const devour = being.clips.get('being_devour')!;
    sampleClip(devour, 26, pose);
    expect(pose.morph[1]).toBeGreaterThan(0.8); // gather
    sampleClip(devour, devour.markers.hit0[0], other);
    expect(other.morph[2]).toBeGreaterThan(0.8); // spread
    mixPose(pose, other, 0.5, from);
    expect(from.morph[1]).toBeCloseTo((pose.morph[1] + other.morph[1]) / 2, 5);
    copyPose(other, pose);
    expect([...pose.morph]).toEqual([...other.morph]);
    sampleClip(being.clips.get('idle')!, 0, from);
    const before = pose.morph[0];
    layPose(pose, from, from, 1);
    expect(pose.morph[0]).toBeCloseTo(before, 6); // (a layer the same as where it began adds nothing)
  });

  it('a body without morphs reads none and its poses weigh none', () => {
    for (const f of readdirSync(DIR).filter((f) => f.endsWith('.s7m') && !['being_from_beyond.s7m', 'daemon_pipers.s7m', 'nyarlathotep.s7m', 'the_unnamable.s7m', 'hastur.s7m', 'haunter_of_the_dark.s7m', 'innsmouth_hybrid.s7m', 'shunned_house_entity.s7m', 'wilbur_whateley.s7m', 'charles_le_sorcier.s7m', 'father_dagon.s7m', 'dunwich_horror.s7m', 'whisperer.s7m', 'whisperer_eldritch.s7m', 'shoggoth.s7m', 'shoggoth_boss.s7m', 'yithian.s7m', 'yithian_archivist.s7m', 'flying_polyp.s7m', 'flying_polyp_boss.s7m', 'colossus_pyramids.s7m', 'formless_spawn.s7m', 'mother_hydra.s7m', 'ephraim_waite.s7m', 'dr_munoz.s7m', 'moon_beast.s7m', 'dhole.s7m', 'being_of_ib.s7m', 'gnorri.s7m', 'gug.s7m', 'hypnos.s7m', 'high_priest_eldritch.s7m', 'star_spawn.s7m', 'yekubian.s7m', 'bokrug.s7m', 'great_ones.s7m', 'rhan_tegoth.s7m', 'cthulhu.s7m', 'umr_at_tawil.s7m', 'tritons.s7m', 'nodens.s7m', 'cats_of_ulthar.s7m'].includes(f))) { // (the soft bodies, the hybrid's lantern put away once thrown, Wilbur Whateley's feelers put away and his coat burst, the Dunwich Horror's jelly, the Whisperer's shiver and its gown emptied, the Shoggoths' quiver, pods, maw and pustules, the Yithian's basal glide and elastic cone, the Flying Polyps' elastic shimmer, the Colossus's sand heave and crumble, the Formless Spawn's four lobes, Mother Hydra's four necks put away in her back until she changes: tests/motherHydra.test.ts, old Ephraim's face come up in Asenath's, Dr Muñoz's flesh given way: below, the moon-beast's swell and its pole, javelin and flute put away in its paws, the bhole's running waves, its lumps and its lip, the being of Ib's jelly, its lips and its platter put away, the gnorri's breath, its throat and its block, and the gug's standing stone, 2026-12-21; Hypnos's face, his hair that whitens and his poppies, and the slipped priest's flesh; and the star-spawn's bands, its swelling arm and its emptied mantle, 2026-12-22; the tritons' breath and blown cheeks, and Nodens's breath, his mouth and the flames in his hair, 2026-12-24; the old general's bristling coat, and the archivist's breath, which is the Yithian's, 2026-12-24)
      const m = read(f.slice(0, -4));
      expect(morphNames(m)).toEqual([]);
      expect(morphOffsets(m, 0)).toEqual([]);
      const pose = createPose(m.bones.length);
      for (const clip of m.clips.values()) {
        sampleClip(clip, clip.frames / 2, pose);
        expect([...pose.morph].every((w) => w === 0)).toBe(true);
      }
    }
  });

  it("puts the hybrid's lantern away from the frame it is thrown to the throw's end, and in no other clip", () => {
    const m = read('innsmouth_hybrid');
    expect(morphNames(m)).toEqual(['stowed', 'bare']); // (and his cap, which one of them loses on the North Wharf: below)
    const pose = createPose(m.bones.length);
    const thrown = m.clips.get('hybrid_lantern')!;
    const at = thrown.markers.loose[0];
    sampleClip(thrown, at - 1, pose);
    expect(pose.morph[0]).toBe(0);
    for (const f of [at, (at + thrown.frames) / 2, thrown.frames]) {
      sampleClip(thrown, f, pose);
      expect(pose.morph[0]).toBeCloseTo(1, 3);
    }
    for (const clip of m.clips.values()) if (clip !== thrown) for (const f of [0, clip.frames / 2, clip.frames]) {
      sampleClip(clip, f, pose);
      expect(pose.morph[0]).toBe(0);
    }
  });

  it("draws a hybrid's own cap in while the one struck off him lies on the planks and is in his hand, and in no other clip", () => { // render/careActs/hats.ts
    const m = read('innsmouth_hybrid');
    const pose = createPose(m.bones.length);
    const struck = m.clips.get('hybrid_hat')!;
    const off = (f: number): number => {
      sampleClip(struck, f, pose);
      return pose.morph[1]!;
    };
    for (const f of [2, 40, 80, 104]) expect(off(f), `frame ${f}`).toBeCloseTo(1, 3);
    for (const f of [0, 106, struck.frames]) expect(off(f), `frame ${f}`).toBe(0);
    for (const clip of m.clips.values()) if (clip !== struck) for (const f of [0, clip.frames / 2, clip.frames]) {
      sampleClip(clip, f, pose);
      expect(pose.morph[1], `${clip.name} at ${f}`).toBe(0);
    }
  });

  it("brings old Ephraim's face up in Asenath's in the change of phase, and keeps it through his second phase alone", () => {
    const m = read('ephraim_waite');
    expect(morphNames(m)).toEqual(['brow', 'glare', 'mouth', 'gaunt']);
    const pose = createPose(m.bones.length);
    const his = (name: string) => name.endsWith('@1') || ['death', 'ephraim_drawn', 'ephraim_drawn_out'].includes(name);
    for (const [name, clip] of m.clips) {
      if (name === 'phase') continue;
      for (const f of [0, clip.frames / 2, clip.frames]) {
        sampleClip(clip, f, pose);
        for (const w of pose.morph.slice(0, 4)) expect(w, `${name} at ${f}`).toBeCloseTo(his(name) ? 1 : 0, 3);
      }
    }
    const phase = m.clips.get('phase')!;
    sampleClip(phase, 0, pose);
    expect([...pose.morph].every((w) => w === 0)).toBe(true);
    sampleClip(phase, phase.frames, pose);
    for (const w of pose.morph.slice(0, 4)) expect(w).toBeCloseTo(1, 3);
  });

  it("turns Hypnos's hair and beard white in the change of phase, on a second page that is no variant's skin, and keeps them so through his second phase alone (2026-12-22, Phase 16c)", () => {
    const m = read('hypnos');
    const turn = morphTurn(m)!;
    expect(turn.morph).toBeGreaterThanOrEqual(0);
    expect(m.pages[turn.page]).toBeDefined();
    expect(Object.values(m.skins).flat()).not.toContain(turn.page);
    expect(turn.from[3], 'it has some way to run').toBeGreaterThan(0.05);
    expect(turn.from[1], 'from somewhere on his head').toBeGreaterThan(m.height * 0.8);
    keptFrom(m, turn.morph, ['hypnos_ray', 'hypnos_ray_2', 'hypnos_circle', 'hypnos_abyss', 'hypnos_abyss_burst', ...(m.clips.has('death@1') ? [] : ['death'])]);
    expect(morphTurn(being), 'a body with no second page').toBeNull();
  });

  it('and does it before your eyes: drawn through his change, his hair is as white as the act has it by then (it was white on the first frame: his second phase\'s clips had taken over at once)', () => {
    const m = read('hypnos');
    const hair = morphTurn(m)!.morph;
    const phase = m.clips.get('phase')!;
    const player = createModelPlayer(m);
    const pose = createPose(m.bones.length);
    let time = 0;
    const drawn = (stage: number): number => {
      time += 1 / 60;
      return player.update({ time, dt: 1 / 60, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, turned: 0, seed: 0.3, voice: 0, stage }).morph[hair];
    };
    for (let f = 0; f < 20; f++) expect(drawn(0)).toBe(0);
    player.act('phase', time, 1);
    for (let f = 1; f < phase.frames; f++) {
      const w = drawn(1);
      sampleClip(phase, f, pose);
      expect(w, `frame ${f}`).toBeCloseTo(pose.morph[hair], 1);
    }
    expect(drawn(1), 'and stays so').toBeCloseTo(1, 3);
  });

  it('wakes Bokrug out of his stone in the change of phase, from the jaws back, on a second page; he is woken through his second phase alone, and is stone again as he falls (2026-12-22, Phase 16d)', () => {
    const m = read('bokrug');
    const turn = morphTurn(m)!;
    expect(morphNames(m)[turn.morph]).toBe('wake');
    expect(Object.values(m.skins).flat()).not.toContain(turn.page);
    expect(turn.from[2], 'from his jaws').toBeGreaterThan(m.radius);
    expect(turn.from[3], 'to the end of his tail').toBeGreaterThan(turn.from[2] * 2);
    keptFrom(m, turn.morph, ['bokrug_doom', 'bokrug_doom_burst'], ['phase', 'death']);
    const [death, pose] = [m.clips.get('death')!, createPose(m.bones.length)];
    sampleClip(death, 0, pose);
    expect(pose.morph[turn.morph]).toBeCloseTo(1, 3);
    sampleClip(death, death.frames, pose);
    expect(pose.morph[turn.morph]).toBeCloseTo(0, 3);
  });

  it('turns the Great One stern in the change of phase and keeps it so; it falls with its eyes shut; and they are lit in the glance alone (2026-12-22, Phase 16d)', () => {
    const m = read('great_ones');
    const [stern, lids] = ['stern', 'lids'].map((name) => morphNames(m).indexOf(name));
    const pose = createPose(m.bones.length);
    for (const [name, clip] of m.clips) {
      const [first, last] = [0, clip.frames].map((f) => {
        sampleClip(clip, f, pose);
        return pose.morph[stern];
      });
      const second = name.endsWith('@1') || ['greatones_stars', 'greatones_glance'].includes(name);
      expect([first, last], name).toEqual(name === 'phase' ? [0, expect.closeTo(1, 3)] : name === 'death' ? [expect.closeTo(1, 3), expect.closeTo(0, 3)] : [expect.closeTo(second ? 1 : 0, 3), expect.closeTo(second ? 1 : 0, 3)]);
    }
    sampleClip(m.clips.get('death')!, m.clips.get('death')!.frames, pose);
    expect(pose.morph[lids]).toBeCloseTo(1, 3);
    const lights = ['lightL', 'lightR'].map((name) => m.bones.findIndex((b) => b.name === name));
    const lit = (clip: ModelClip): number => {
      let most = 0;
      for (let f = 0; f <= clip.frames; f++) {
        sampleClip(clip, f, pose);
        for (const b of lights) most = Math.max(most, pose.scl[b * 3]);
      }
      return most;
    };
    for (const [name, clip] of m.clips) {
      if (name === 'greatones_glance') expect(lit(clip), name).toBeGreaterThan(0.9);
      else expect(lit(clip), name).toBeLessThan(0.01);
    }
  });

  it("lets Dr Muñoz's flesh give way in the change of phase, each morph on its own beat, and keeps it through his second phase alone; only the slackening and the seeping darken his skin", () => {
    const m = read('dr_munoz');
    expect(morphNames(m)).toEqual(['slack', 'collar', 'cuffs', 'sag']);
    const shades = morphShades(m)!;
    expect(shades[0], 'the slackened skin goes dark').toBeGreaterThan(0);
    expect(shades[1], 'the seeping collar').toBeGreaterThan(0);
    expect(shades[2], 'the seeping cuffs').toBeGreaterThan(0);
    expect(shades[3], 'the face sags without darkening').toBe(0);
    const pose = createPose(m.bones.length);
    const his = (name: string) => name.endsWith('@1') || ['death', 'munoz_thaw'].includes(name);
    for (const [name, clip] of m.clips) {
      if (name === 'phase') continue;
      for (const f of [0, clip.frames / 2, clip.frames]) {
        sampleClip(clip, f, pose);
        for (const w of pose.morph.slice(0, 4)) expect(w, `${name} at ${f}`).toBeCloseTo(his(name) ? 1 : 0, 3);
      }
    }
    const phase = m.clips.get('phase')!;
    sampleClip(phase, 0, pose);
    expect([...pose.morph].every((w) => w === 0)).toBe(true);
    const full = [...Array(4).keys()].map((i) => [...Array(phase.frames + 1).keys()].find((f) => (sampleClip(phase, f, pose), pose.morph[i] > 0.999)));
    expect(new Set(full).size, 'no two of them full on the same frame').toBe(4);
    sampleClip(phase, phase.frames, pose);
    for (const w of pose.morph.slice(0, 4)) expect(w).toBeCloseTo(1, 3);
  });

  it("keeps Hastur's hood empty and his mantle shut until each change of phase, whatever he does, and takes the face away again as he falls", () => {
    const m = read('hastur');
    const [shut, away] = ['shut', 'faceaway'].map((name) => morphNames(m).indexOf(name));
    const pose = createPose(m.bones.length);
    const at = (clip: ModelClip, f: number): [number, number] => (sampleClip(clip, f, pose), [pose.morph[shut], pose.morph[away]]);
    for (const [name, clip] of m.clips) {
      if (['phase', 'phase@2', 'death'].includes(name)) continue;
      const stage = m.stages[name]?.[0] ?? clipStage(name);
      for (let f = 0; f <= clip.frames; f++) {
        const [closed, empty] = at(clip, f);
        if (name !== 'hastur_stride' || f === 0 || f === clip.frames) expect(closed, `${name} at ${f}: the mantle`).toBeCloseTo(stage < 2 ? 1 : 0, 3); // (it shuts over what is in it while he lies in a heap)
        expect(empty, `${name} at ${f}: the hood`).toBeCloseTo(stage < 1 ? 1 : 0, 3);
      }
    }
    const [comes, opens, falls] = ['phase', 'phase@2', 'death'].map((name) => m.clips.get(name)!);
    const near = (got: [number, number], closed: number, empty: number): void => (expect(got[0]).toBeCloseTo(closed, 3), expect(got[1]).toBeCloseTo(empty, 3));
    near(at(comes, 0), 1, 1);
    near(at(comes, comes.markers.swap[0]), 1, 0);
    near(at(opens, 0), 1, 0);
    near(at(opens, opens.markers.swap[0]), 0, 0);
    near(at(falls, 0), 0, 0);
    expect(at(falls, falls.frames)[1]).toBeCloseTo(1, 3);
  });

  it("opens Hastur's mantle down the front at every level of detail: no cloth below the clasp is carried by the columns at both sides of the cut", () => {
    const m = read('hastur');
    const columns = ['c00', 'c11'].map((c) => new Set(m.bones.flatMap((b, i) => (new RegExp(`^${c}\\d$`).test(b.name) ? [i] : []))));
    expect(columns.map((c) => c.size)).toEqual([4, 4]);
    m.lods.forEach((lod, level) => {
      const share = (v: number, side: number): number => {
        let w = 0;
        for (let k = 0; k < 4; k++) if (columns[side].has(lod.bones[v * 4 + k])) w += lod.weights[v * 4 + k] / 255;
        return w;
      };
      let across = 0;
      for (let t = 0; t < lod.index.length; t += 3) {
        const corners = [0, 1, 2].map((k) => lod.index[t + k]);
        if (corners.some((v) => lod.pos[v * 3 + 1] > 4.9)) continue; // (the clasp holds it from 5.04 m up)
        if ([0, 1].every((side) => corners.some((v) => share(v, side) > 0.1))) across++;
      }
      expect(across, `triangles across the cut at level ${level}`).toBe(0);
    });
  });
});

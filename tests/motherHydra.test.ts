/**
 * Mother Hydra's blows as decided (2026-12-06, amended 2026-12-07; docs/CREATURE_REVIEWS.md §12), on the body she has since her rework
 * (2026-12-20; docs/creature_models/mother_hydra.md, Rework: a sea matron standing on eight tendrils, no longer a Deep One's body at
 * her size). Her heads' sweep is her two webbed arms', at its numbers; the brine's pool is her hop, with no pool; her children are arms
 * out of the water, not tentacles; her spit is sea-water, kept; and where the fight opens her head her model bows down over her
 * tendrils (its `stoop` loop). Her second phase's four necks have a blow of their own, the eels' bite (the author, 2026-12-20).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ATTACKS, resolveOwn } from '../src/data/attacks';
import { OWN_SPECS } from '../src/data/bossMoves';
import { FIELD_NOTES } from '../src/data/bestiaryNotes';
import { DEATHS } from '../src/data/bossDeaths';
import { ENTITIES } from '../src/data/registry';
import { SHOTS, SHOT_FORMS } from '../src/data/shotForms';
import { MATTER } from '../src/render/matterLook';
import { parseModel } from '../src/render/models/modelFormat';
import { morphNames } from '../src/render/models/modelMorphs';
import { createModelPlayer, MODEL_PLAY, type PlayInput } from '../src/render/models/modelPlayer';
import { createPose, sampleClip } from '../src/render/models/modelPose';
import { armsLifespan, armUpAt } from '../src/render/strikeArms';
import { toCombatant } from '../src/systems/creatures';

const HYDRA = ENTITIES.find((d) => d.id === 'mother_hydra')!;
const moves = toCombatant(HYDRA).moves;

describe('Mother Hydra as decided, on her reworked body', () => {
  it('sweeps her two arms where her heads swept, one arm and then the other, the second the lighter', () => {
    const [a, b, lib] = [resolveOwn(OWN_SPECS.hydra_paws), resolveOwn(OWN_SPECS.hydra_paws_2), ATTACKS.tentacle_burst]; // (as they are written: her mass gives them more, data/heft.ts)
    expect([a.windup, a.active, a.recovery, a.power, a.arc]).toEqual([lib.windup, lib.active, 10, 0.6, [100, -100]]); // (as `hydra_heads` was)
    expect([b.windup, b.power, b.arc]).toEqual([16, 0.45, [-100, 100]]); // (2026-12-25: 0.6 to 0.45, what catches a dodge weighs less)
    expect(a.follow).toBe('hydra_paws_2');
    expect([OWN_SPECS.hydra_paws.by, OWN_SPECS.hydra_paws_2.by]).toEqual(['handR', 'handL']);
    expect('hydra_heads' in ATTACKS || 'hydra_brine' in ATTACKS).toBe(false);
  });

  it('hops where she spread brine: the ground about her landing, carried there, and no pool left', () => {
    const hop = moves.hydra_hop;
    expect(hop.pool).toBeUndefined();
    expect(hop.motion?.distance).toBeGreaterThan(4);
    expect(hop.hit?.reach).toBe(0);
    expect(hop.hit?.arc).toEqual([180, -180]);
    expect(hop.hit!.window[0]).toBeGreaterThan(hop.motion!.window[0]); // she has left the ground before it wounds
    expect(hop.motion!.window[1] - hop.hit!.window[1]).toBeGreaterThanOrEqual(0); // and it ends as she lands...
    expect(hop.motion!.window[1] - hop.hit!.window[1]).toBeLessThanOrEqual(3); // ...the last of her way being what her weight needs to stop (data/heft.ts)
    const weights = HYDRA.bossScript!.phases.map((p) => p.attacks.find((a) => a.id === 'hydra_hop')?.weight);
    expect(weights).toEqual([1, 2]); // the brine's weight in both phases
  });

  it('calls up arms, not tentacles, and spits sea-water of her own form', () => {
    expect(moves.hydra_spawn.marks?.look).toBe('arms');
    expect(moves.hydra_spawn.marks?.count).toBe(3);
    expect(MATTER.arms.motif).toBe('tide');
    expect(SHOTS.mother_hydra).toEqual({ bolt: 'gout', lob: 'gout' });
    expect((SHOT_FORMS as readonly string[]).includes('tangle')).toBe(false);
    expect(moves.hydra_spit.volley?.count).toBe(2);
    expect(HYDRA.bossScript!.phases[1].attacks.find((a) => a.id === 'hydra_spit')?.weight).toBe(1);
  });

  it('her eels bite in her second phase only: the upper pair out before her, then the lower pair at her feet, lighter than her clasp', () => {
    expect(ATTACKS.hydra_eels.follow).toBe('hydra_eels_2');
    expect([OWN_SPECS.hydra_eels.by, OWN_SPECS.hydra_eels_2.by]).toEqual(['maw0', 'maw2']); // (one neck of each pair names it: the upper, the lower)
    const [first, then] = [moves.hydra_eels.hit!, moves.hydra_eels_2.hit!];
    expect(then.reach + then.radius).toBeLessThan(first.reach + first.radius); // the second is nearer her: on whoever rolled in under her
    expect(then.radius).toBeGreaterThan(first.radius); // and wider: a head to either side of her
    expect(Math.max(first.damage, then.damage)).toBeLessThan(moves.hydra_clasp.hit!.damage);
    expect(moves.hydra_eels.motion ?? moves.hydra_eels_2.motion).toBeUndefined(); // she is not carried: her hands are set down
    expect(HYDRA.bossScript!.phases.map((p) => p.attacks.find((x) => x.id === 'hydra_eels')?.weight)).toEqual([undefined, 2]);
  });

  it("an arm breaks the water, flails and goes under again", () => {
    expect(armUpAt(-1)).toBe(0);
    expect(armUpAt(0.4)).toBe(1);
    expect(armUpAt(armsLifespan)).toBe(0);
    expect(armUpAt(0.09)).toBeGreaterThan(0);
    expect(armUpAt(0.09)).toBeLessThan(1);
  });

  it("her note is Zadok's sentence, and nothing of her coils", () => {
    expect(FIELD_NOTES.mother_hydra).toContain("go back to the Mother Hydra an' Father Dagon what we all come from onct");
    expect(DEATHS.mother_hydra.lore).not.toMatch(/coil/i);
  });

  it('her model comes down into its stoop while her head is open, and rises out of it after', () => {
    const bytes = readFileSync(join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models', 'mother_hydra.s7m'));
    const m = parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
    expect(m.clips.get('stoop')?.loop).toBe(true);
    const [up, down] = [createModelPlayer(m), createModelPlayer(m)];
    const at = (time: number, stoop: boolean): PlayInput => ({ time, dt: 1 / 60, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, turned: 0, seed: 0.3, stoop });
    const apart = (a: Float32Array, b: Float32Array): number => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
    let [time, most] = [0, 0];
    for (let f = 0; f < 60; f++) { time += 1 / 60; most = apart(down.update(at(time, true)).rot, up.update(at(time, false)).rot); }
    expect(most, 'stooped, she is far from how she is carried').toBeGreaterThan(0.2);
    for (let f = 0; f < Math.ceil(MODEL_PLAY.stoop[1] * 60) + 2; f++) { time += 1 / 60; most = apart(down.update(at(time, false)).rot, up.update(at(time, false)).rot); }
    expect(most, 'and she rises out of it').toBeLessThan(1e-4);
  });

  it('her four necks lie put away in her back through her first phase, tear out one after another as she changes, and are out in every clip of her second', () => {
    const bytes = readFileSync(join(fileURLToPath(new URL('../', import.meta.url)), 'public', 'creatures', 'models', 'mother_hydra.s7m'));
    const m = parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
    expect(morphNames(m)).toEqual(['stow0', 'stow1', 'stow2', 'stow3']);
    const pose = createPose(m.bones.length);
    const second = ['death', 'hydra_spit', 'hydra_depths', 'hydra_depths_burst', 'hydra_eels', 'hydra_eels_2']; // (the clips only her second phase plays)
    for (const [name, clip] of m.clips) {
      if (name === 'phase') continue;
      const out = name.endsWith('@1') || second.includes(name);
      for (const f of [0, clip.frames / 2, clip.frames]) {
        sampleClip(clip, f, pose);
        for (let k = 0; k < 4; k++) expect(pose.morph[k], `${name} at ${f}: neck ${k}`).toBeCloseTo(out ? 0 : 1, 3);
      }
    }
    const change = m.clips.get('phase')!;
    sampleClip(change, 0, pose);
    expect([...pose.morph.slice(0, 4)].every((w) => Math.abs(w - 1) < 1e-3)).toBe(true);
    const comes = [0, 1, 2, 3].map((k) => {
      for (let f = 0; f <= change.frames; f++) {
        sampleClip(change, f, pose);
        if (pose.morph[k] < 0.5) return f;
      }
      return Infinity;
    });
    expect(new Set(comes).size).toBe(4); // (no two on the same frame)
    expect(Math.max(...comes)).toBeLessThan(change.frames - 30); // (all four out well before she rises)
    sampleClip(change, change.frames, pose);
    expect([...pose.morph.slice(0, 4)].every((w) => Math.abs(w) < 1e-3)).toBe(true);
  });
});

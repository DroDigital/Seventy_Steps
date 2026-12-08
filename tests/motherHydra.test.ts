/**
 * Mother Hydra as decided (2026-12-06, amended 2026-12-07; docs/CREATURE_REVIEWS.md §12): a Deep One's body at her size. Her heads' sweep
 * is her two webbed arms', at its numbers; the brine's pool is her hop, with no pool; her children are arms out of the water, not
 * tentacles; her spit is sea-water, kept; and where the fight opens her head her model comes down onto all four (its `stoop` loop).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ATTACKS } from '../src/data/attacks';
import { OWN_SPECS } from '../src/data/bossMoves';
import { FIELD_NOTES } from '../src/data/bestiaryNotes';
import { DEATHS } from '../src/data/bossDeaths';
import { ENTITIES } from '../src/data/registry';
import { SHOTS, SHOT_FORMS } from '../src/data/shotForms';
import { MATTER } from '../src/render/matterLook';
import { parseModel } from '../src/render/models/modelFormat';
import { createModelPlayer, MODEL_PLAY, type PlayInput } from '../src/render/models/modelPlayer';
import { armsLifespan, armUpAt } from '../src/render/strikeArms';
import { toCombatant } from '../src/systems/creatures';

const HYDRA = ENTITIES.find((d) => d.id === 'mother_hydra')!;
const moves = toCombatant(HYDRA).moves;

describe('Mother Hydra, a Deep One at her size', () => {
  it('sweeps her two arms where her heads swept, at the same numbers, one arm and then the other', () => {
    const [a, b, lib] = [ATTACKS.hydra_paws, ATTACKS.hydra_paws_2, ATTACKS.tentacle_burst];
    expect([a.windup, a.active, a.recovery, a.power, a.arc]).toEqual([lib.windup, lib.active, 10, 0.6, [100, -100]]); // (as `hydra_heads` was)
    expect([b.windup, b.power, b.arc]).toEqual([16, 0.6, [-100, 100]]);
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
    expect(hop.hit!.window[1]).toBe(hop.motion!.window[1]); // and it ends as she lands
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
});

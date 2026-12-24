import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SHOT_FORMS, SHOTS } from '../src/data/shotForms';
import { baseOf } from '../src/data/bossMoves';
import { ENTITIES } from '../src/data/registry';
import { ANOMALY } from '../src/render/palette';
import { shotLook } from '../src/render/shotLook';
import { FLIGHT, SHAPES } from '../src/render/shotShapes';

const greenOrb = (id: string): boolean => {
  const look = shotLook(id);
  const c = look.color;
  return (look.form as string) === 'orb' && c[1] > 0.75 && c[1] > c[0] + 0.3 && c[0] < 0.4;
};

/** Every attack a creature can choose, in its list or in any phase of its script. */
const attacksOf = (e: (typeof ENTITIES)[number]): Set<string> => {
  const all = new Set<string>(e.behavior.attacks.map(baseOf));
  for (const p of e.bossScript?.phases ?? []) for (const a of p.attacks) all.add(baseOf(a.id)); // a horror's own shot is built on the library's (2026-11-24)
  return all;
};
const SHOOTS = ['projectile', 'projectile_fan', 'spit', 'barrage'];
const shooters = ENTITIES.filter((e) => SHOOTS.some((a) => attacksOf(e).has(a)));

describe('shot looks', () => {
  it('keeps the void-green fireball out of everyone but the Colour and Yog-Sothoth, and gives the rest a hue of their own', () => {
    expect(ENTITIES.filter((e) => greenOrb(e.id)).map((e) => e.id)).toEqual([]);
    expect(shotLook('yog_sothoth').form).toBe('globes');
    expect(shotLook('yog_sothoth').color).toEqual(ANOMALY.green);
    expect(SHOTS.colour_out_of_space, 'the Colour throws nothing (2026-12-06: its globules cut, the seed is no shot)').toBeUndefined();
    expect(shotLook('mi_go').color).not.toEqual(ANOMALY.green);
    expect(shotLook('yithian').color).not.toEqual(ANOMALY.green);
  });

  it('gives every creature that shoots a shot from its own tale, and no two horrors the same', () => {
    expect(shooters.length).toBeGreaterThan(35);
    const named = shooters.filter((e) => !SHOTS[e.id]).map((e) => e.id);
    expect(named).toEqual([]);
    const horrors = shooters.filter((e) => e.tier === 'named' || e.tier === 'great_old_one' || e.tier === 'outer_god');
    const forms = horrors.map((e) => shotLook(e.id).form);
    expect(new Set(forms).size).toBe(forms.length);
  });

  it('lets two creatures throw the same thing only when they are kin', () => {
    const byForm = new Map<string, string[]>();
    for (const e of shooters) {
      const f = shotLook(e.id).form;
      byForm.set(f, [...(byForm.get(f) ?? []), e.id]);
    }
    const shared = [...byForm.values()].filter((ids) => ids.length > 1);
    expect(shared.map((ids) => [...ids].sort())).toEqual([['deep_one', 'mother_hydra'], ['man_of_leng', 'moon_beast', 'pickman'], ['being_of_ib', 'nasht_kaman_thah']]); // (2026-12-24, Phase 21d: the archivist throws no weapon of the Yithians' any more, but a glint off his mirror; Phase 21c: a tongue of flame is a tongue of flame, off a golden platter of Ib or out of the pillar in the cavern, each in its own fire's colour; Phase 21b: Pickman throws one of the moon-beasts' javelins, taken from them; 2026-12-07: the Deep One spits its Mother's gout, its kin; 2026-12-21: the Men of Leng serve the moon-beasts, and the javelin is theirs)
  });

  it('throws a glob when a creature with no shot of its own spits, and a shard when it casts; spit is spit', () => {
    expect(shotLook('cthulhu_cultist').form).toBe('shard');
    expect(shotLook('cthulhu_cultist', true).form).toBe('glob');
    expect(shotLook('deep_one').form).toBe('gout'); // (2026-12-07: its gout of sea-water, as its Mother's)
    expect(shotLook('serpent_man').form).toBe('fang');
    expect(shotLook('serpent_man', true).form).toBe('venom');
    expect(shotLook('dhole', true).form).toBe('slime');
    expect(shotLook('gnorri').form).toBe('meander'); // (2026-12-21, Phase 16b: a stone of its labyrinth, and its brine)
    expect(shotLook('gnorri', true).form).toBe('bubbles');
    expect(shotLook('venusian_man_lizard').form).toBe('blowdart'); // (2026-12-22, Phase 18a: its poison dart, and a thread of the cubes' lightning)
    expect(shotLook('yekubian').form).toBe('spark');
    expect(shotLook(undefined).form).toBe('shard');
  });

  it("looses Zkauba's signs in turn: the ones cut in his key, no two in a row the same (2026-12-23)", () => {
    const forms = [0, 1, 2, 3, 4, 5].map((n) => shotLook('zkauba', false, 'zkauba_fan', n).form);
    expect(new Set(forms).size).toBe(3);
    for (let i = 1; i < forms.length; i++) expect(forms[i]).not.toBe(forms[i - 1]);
    expect(shotLook('hastur', false, null, 5).form, 'who has one shape keeps it').toBe(shotLook('hastur').form);
  });

  it('has no cone left among the shots', () => {
    expect([...SHOT_FORMS]).not.toContain('dart');
    for (const form of SHOT_FORMS) expect(SHAPES[form]().type).not.toBe('ConeGeometry');
  });
});

describe('shot bodies', () => {
  const sizeOf = (geo: THREE.BufferGeometry): THREE.Vector3 => geo.boundingBox!.getSize(new THREE.Vector3());

  it('builds every form: finite, flat-shaded, toned, about two units long, a few hundred triangles', () => {
    const seen = new Map<string, string>();
    for (const form of SHOT_FORMS) {
      const geo = SHAPES[form]();
      geo.computeBoundingBox();
      const pos = geo.getAttribute('position');
      expect(pos.count % 3, form).toBe(0);
      expect(pos.count / 3, form).toBeLessThan(900);
      expect(pos.count / 3, form).toBeGreaterThan(8);
      for (const name of ['normal', 'aTone', 'aMove']) expect(geo.getAttribute(name)?.count, `${form} ${name}`).toBe(pos.count);
      for (let i = 0; i < pos.count * 3; i++) expect(Number.isFinite(pos.array[i]), form).toBe(true);
      const size = sizeOf(geo);
      expect(Math.max(size.x, size.y, size.z), form).toBeGreaterThan(1.5);
      expect(Math.max(size.x, size.y, size.z), form).toBeLessThan(3.6);
      const tones = new Set(geo.getAttribute('aTone').array);
      expect(tones.size, `${form} tones`).toBeGreaterThan(1);
      const key = [...pos.array].slice(0, 90).map((n) => n.toFixed(2)).join(',');
      expect(seen.get(key), `${form} is another form`).toBeUndefined();
      seen.set(key, form);
      const flight = FLIGHT[form];
      expect((Math.max(size.x, size.y, size.z) * flight.size) / 2, `${form}: drawn at least as long as the sphere it strikes with is wide`).toBeGreaterThan(1);
      expect(flight.rate).toBeGreaterThanOrEqual(0);
    }
  });

  it('keeps each form its own shape: no two have the same triangle count and extent', () => {
    const shapes = SHOT_FORMS.map((form) => {
      const geo = SHAPES[form]();
      geo.computeBoundingBox();
      const s = sizeOf(geo);
      return `${geo.getAttribute('position').count}:${s.x.toFixed(1)}:${s.y.toFixed(1)}:${s.z.toFixed(1)}`;
    });
    expect(new Set(shapes).size).toBe(shapes.length);
  });

  it('points a form that points along +z: the heavier end of its length is behind its nose, or it spins about it', () => {
    for (const form of SHOT_FORMS) {
      if (FLIGHT[form].mode !== 'point') continue;
      const geo = SHAPES[form]();
      geo.computeBoundingBox();
      const box = geo.boundingBox!;
      expect(box.max.z - box.min.z, form).toBeGreaterThan(0.3);
      expect(box.max.z, form).toBeGreaterThan(0);
    }
  });

  it("draws a blow's own shot by the move it was loosed in: Orne's fan his salts, Hutchinson's lights each their own colour (2026-12-07)", () => {
    expect(shotLook('simon_orne').form).toBe('urn');
    expect(shotLook('simon_orne', false, 'orne_fan').form).toBe('salts');
    const hues = ['hutchinson_bolt', 'hutchinson_bolt_2', 'hutchinson_fan'].map((m) => shotLook('edward_hutchinson', false, m).color.join());
    expect(new Set(hues).size).toBe(3);
    expect(hues).not.toContain(shotLook('edward_hutchinson').color.join());
  });
});

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DUNGEON_FOG, dungeonFogOf, FOGS } from '../src/data/fogs';
import { LOOKS, lookOf } from '../src/data/looks';
import { REGIONS } from '../src/data/regions';
import { NIGHT_DARK } from '../src/data/lifeTuning';
import { FOG } from '../src/data/tuning';
import { FOG_GLSL } from '../src/render/shaders/fog';
import type { PostPass } from '../src/render/postPass';
import { createVolumetricFog, easeFog, fogOf, MIST } from '../src/render/volumetricFog';

const EYE = 3.5; // metres above the ground: about where the follow camera stands

describe('volumetric fog (playtest rounds 16 and 23)', () => {
  it('every region has a mist, and every mist is a sane one', () => {
    for (const r of REGIONS) expect(FOGS[r.id], r.id).toBeDefined();
    for (const [id, f] of [...Object.entries(FOGS), ['dungeon', DUNGEON_FOG] as const]) {
      expect(f.density, id).toBeGreaterThan(0);
      expect(f.density * 20, id).toBeLessThan(3.2); // never a wall along the ground: 20 m of the thickest still lets a twentieth through
      expect(f.height, id).toBeGreaterThan(0.5);
      expect(f.height, id).toBeLessThanOrEqual(4); // a low mist: roofs, trees and the sky stand clear of it (3 until 2026-11-29's thicker mist, data/fogs.ts THICKEN)
      expect(f.haze, id).toBeGreaterThanOrEqual(0);
      expect(f.haze, id).toBeLessThan(0.01);
      expect(f.moon, id).toBeGreaterThanOrEqual(0);
      expect(f.moon, id).toBeLessThanOrEqual(1);
      expect(f.patchy, id).toBeGreaterThanOrEqual(0);
      expect(f.patchy, id).toBeLessThanOrEqual(1);
      for (const c of f.color) expect(c, id).toBeGreaterThanOrEqual(0);
      for (const c of f.color) expect(c, id).toBeLessThan(0.95); // a mist of the moon's light, or of snow: never white
    }
  });

  it("is its realm's own colour, light enough to see the land through (round 32: it was a dark grey blanket)", () => {
    for (const r of REGIONS) {
      expect(FOGS[r.id].color, r.id).toEqual(LOOKS[r.id].mist);
      if (r.id === 'slumber_stairs') expect(Math.max(...FOGS[r.id].color), r.id).toBeLessThan(0.2); // round 123: no land to see through it, and asked for "eerie and dark": the stairs' mist swallows the light
      else expect(Math.max(...FOGS[r.id].color), r.id).toBeGreaterThan(0.3);
      expect(FOGS[r.id].density, r.id).toBeLessThanOrEqual(0.1); // under half of what it was (0.075 until 2026-11-29: asked for thicker mist, data/fogs.ts THICKEN)
    }
    const dark = dungeonFogOf('hub').color;
    expect(Math.max(...dark)).toBeLessThan(0.3); // a crypt's is dark
  });

  it('at the height of the camera, the whole reach of the march still lets a sixth of the light through', () => {
    // (the picture was washed all over in a haze, round 23: a mist the camera stands in is a wall)
    for (const [id, f] of [...Object.entries(FOGS), ['dungeon', DUNGEON_FOG] as const]) {
      const along = (f.density * Math.exp(-EYE / f.height) + f.haze * Math.exp(-EYE / FOG.hazeHeight)) * FOG.far;
      expect(Math.exp(-along), id).toBeGreaterThan(1 / 6);
    }
  });

  it('keeps the university skyline clear above a distinct ground layer', () => {
    const f = FOGS.hub;
    const through = (height: number) => Math.exp(-FOG.far * (
      f.density * Math.exp(-height / f.height) + f.haze * Math.exp(-height / FOG.hazeHeight)
    ));
    expect(through(EYE)).toBeGreaterThan(0.7);
    expect(through(0.5)).toBeLessThan(0.15);
  });

  it("the lantern's glow is the smaller, and the mist begins beyond a fight's reach", () => {
    expect(FOG.lantern).toBeLessThan(FOG.glow);
    expect(FOG.start).toBeGreaterThanOrEqual(4);
    expect(FOG.full).toBeGreaterThan(FOG.start);
    expect(FOG.full).toBeLessThan(FOG.far);
  });

  it('limits the combined lantern and lamp glow without dimming the rest of the mist', () => {
    // At Orne's altar all twelve lights can overlap the lantern along a single ray.
    const lantern = FOG_GLSL.indexOf('vec3 halo = glowAlong(');
    const lamps = FOG_GLSL.indexOf('halo += faint * glowAlong('); // (`faint`: a ship's lanterns light their mist little)
    const limit = FOG_GLSL.indexOf(`light += halo / (1.0 + peak / ${FOG.glowLimit.toFixed(4)});`);
    expect(lantern).toBeGreaterThan(0);
    expect(lamps).toBeGreaterThan(lantern);
    expect(limit).toBeGreaterThan(lamps);
    expect(FOG_GLSL).not.toContain('light += halo;');
    expect(FOG_GLSL).not.toContain('light += glowAlong(');

    const shown = (peak: number) => peak / (1 + peak / FOG.glowLimit);
    expect(shown(0.01)).toBeGreaterThan(0.009); // a faint halo keeps at least 90% of its light
    expect(shown(12)).toBeLessThan(0.15); // even twelve white halos leave room for the scene
  });

  it("a roofed dungeon room takes the crypt-mist; out of doors, the region's (the hub's where there is none)", () => {
    expect(fogOf('arkham', true)).toEqual(dungeonFogOf('arkham'));
    expect(dungeonFogOf('arkham')).toMatchObject({ density: DUNGEON_FOG.density, height: DUNGEON_FOG.height, haze: DUNGEON_FOG.haze });
    expect(fogOf('innsmouth', false)).toEqual(FOGS.innsmouth);
    expect(fogOf(null, false)).toEqual(FOGS.hub);
  });

  it('turns from one mist to the next by the share asked', () => {
    const half = easeFog(FOGS.hub, FOGS.innsmouth, 0.5);
    expect(half.density).toBeCloseTo((FOGS.hub.density + FOGS.innsmouth.density) / 2, 6);
    expect(half.height).toBeCloseTo((FOGS.hub.height + FOGS.innsmouth.height) / 2, 6);
    expect(half.haze).toBeCloseTo((FOGS.hub.haze + FOGS.innsmouth.haze) / 2, 6);
    expect(half.color[1]).toBeCloseTo((FOGS.hub.color[1] + FOGS.innsmouth.color[1]) / 2, 6);
    expect(easeFog(FOGS.hub, FOGS.innsmouth, 1)).toEqual({ ...FOGS.innsmouth, color: [...FOGS.innsmouth.color], wind: [...FOGS.innsmouth.wind] });
  });

  it("has the open air's mist and the room's both at once, and neither changes as the lens goes in at the door (round 58; 2026-12-30: it dissipated at a step)", () => {
    const v3 = () => ({ value: new THREE.Vector3() }), v4 = () => ({ value: new THREE.Vector4() });
    const uniforms = { uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCamPos: v3(), uFog: v4(), uFogAir: v4(), uFogColor: v3(), uFogDrift: v3(), uFogLantern: { value: 0 }, uFogGlow: { value: 0 }, uCrypt: v4(), uCryptColor: v4(), uCryptFloor: { value: 0 }, uBank: v4() };
    const fog = createVolumetricFog({ uniforms } as unknown as PostPass);
    const camera = new THREE.PerspectiveCamera();
    const frame = (enclosed: boolean) => ({ region: 'hub', enclosed, ground: 0, stress: 0, setting: 1, dark: 1, night: 1 });
    const all = () => [uniforms.uFog, uniforms.uFogAir, uniforms.uFogColor, uniforms.uCrypt, uniforms.uCryptColor, uniforms.uBank].map((u) => u.value.toArray());
    const dt = 1 / 60;
    let t = 10;
    for (let i = 0; i < 4000; i++) fog.update(camera, (t += dt), frame(false));
    const without = all();
    const tone = (color: readonly number[], share: number) => new THREE.Vector3(...color).multiplyScalar(share);
    expect(uniforms.uFogColor.value.distanceTo(tone(lookOf('hub').mist, NIGHT_DARK.openFog))).toBeLessThan(1e-6);
    const room = uniforms.uCryptColor.value;
    expect(new THREE.Vector3(room.x, room.y, room.z).distanceTo(tone(dungeonFogOf('hub').color, NIGHT_DARK.fog))).toBeLessThan(1e-6); // the room's own dim one, seen from the road
    expect(uniforms.uCrypt.value.x).toBeCloseTo(dungeonFogOf('hub').density, 9);
    for (let i = 0; i < 300; i++) {
      fog.update(camera, (t += dt), frame(true));
      all().forEach((now, k) => now.forEach((v, n) => expect(v, `frame ${i} within, uniform ${k}.${n}`).toBeCloseTo(without[k]![n]!, 6)));
    }
    expect(MIST.thickness).toBe(0); // (whoever asks how thick it is about them is told of the room)
    expect(MIST.open).toBeCloseTo(FOGS.hub.density, 6);
    expect(NIGHT_DARK.fog).toBeLessThan(1);
    // under a wood a cellar's mist is as close as the land's about its door, and no rain that falls there thickens it
    fog.snap();
    fog.update(camera, (t += dt), { ...frame(true), wood: 1, wet: 1 });
    expect(uniforms.uCrypt.value.x).toBeCloseTo(dungeonFogOf('hub').density * 2.1, 6);
    expect(uniforms.uCrypt.value.z).toBeCloseTo(dungeonFogOf('hub').haze * 2.1, 6);
  });

  it('is the new land\'s own as a journey ends, and eased where a border is walked over (2026-12-30: the last land\'s mist lay on the new one for seconds)', () => {
    const v3 = () => ({ value: new THREE.Vector3() }), v4 = () => ({ value: new THREE.Vector4() });
    const made = () => {
      const uniforms = { uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCamPos: v3(), uFog: v4(), uFogAir: v4(), uFogColor: v3(), uFogDrift: v3(), uFogLantern: { value: 0 }, uFogGlow: { value: 0 }, uBank: v4() };
      return { uniforms, fog: createVolumetricFog({ uniforms } as unknown as PostPass) };
    };
    const camera = new THREE.PerspectiveCamera();
    const frame = (region: string, x: number) => ({ region, enclosed: false, ground: 0, stress: 0, setting: 1, dark: 0, at: { x, z: 0 } });
    const own = made();
    own.fog.update(camera, 10, frame('innsmouth', 900));
    const [walked, sent] = [made(), made()];
    for (const { fog } of [walked, sent]) fog.update(camera, 10, frame('hub', 0));
    const before = sent.uniforms.uFogColor.value.clone();
    walked.fog.update(camera, 10 + 1 / 60, frame('innsmouth', 0.1));
    sent.fog.update(camera, 10 + 1 / 60, frame('innsmouth', 900));
    const [there, here] = [own.uniforms, sent.uniforms];
    expect(here.uFogColor.value.distanceTo(there.uFogColor.value)).toBeLessThan(1e-9);
    expect(here.uFog.value.x).toBeCloseTo(there.uFog.value.x, 9);
    expect(here.uBank.value.y).toBeCloseTo(there.uBank.value.y, 9);
    expect(walked.uniforms.uFogColor.value.distanceTo(before)).toBeLessThan(before.distanceTo(there.uFogColor.value) * 0.1);
  });
});

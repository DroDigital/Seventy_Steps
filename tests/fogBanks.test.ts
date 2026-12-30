import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BANKS, FORMATION, NO_BANKS } from '../src/data/fogBanks';
import { REGIONS } from '../src/data/regions';
import { FOG } from '../src/data/tuning';
import { coverLevel, formationAt, mistNoiseAt, type BankField } from '../src/render/fogBankField';
import { mistValues } from '../src/render/mistNoise';
import { FOG_GLSL } from '../src/render/shaders/fog';
import { FOG_BANKS_GLSL } from '../src/render/shaders/fogBanks';
import type { PostPass } from '../src/render/postPass';
import { banksOf, createVolumetricFog, easeBanks, holdSpan, MIST } from '../src/render/volumetricFog';

const fieldOf = (region: string, time = 0): BankField => {
  const b = BANKS[region];
  return { bank: [b.density, b.top, coverLevel(b.cover), 1 / b.span], deck: [b.deck, b.deckBase, b.deckDepth, coverLevel(b.deckCover)], drift: [0, 0, time], ground: 0, clock: time };
};

describe("the mist's formations (2026-12-15: banks that stand as high as the trees, and a ceiling)", () => {
  it('every realm has its formations, and none is a solid wall', () => {
    for (const r of REGIONS) expect(BANKS[r.id], r.id).toBeDefined();
    for (const [id, b] of Object.entries(BANKS)) {
      expect(b.density, id).toBeGreaterThanOrEqual(0);
      expect(b.density * 1.7 * 20, id).toBeLessThan(3.2); // a bank's heart at its billows' thickest: 20 m of it still lets some light through
      expect(b.cover, id).toBeLessThanOrEqual(0.6); // there is always clear air between them
      if (b.density > 0) expect(b.top, id).toBeGreaterThanOrEqual(8); // over the low mist (data/fogs.ts: 4 m at most), as high as roofs
      expect(b.deck, id).toBeLessThan(0.08);
    }
  });

  it('the Outer Dark keeps its sky: no ceiling under the cosmos', () => {
    for (const id of ['cloud_summit', 'black_wood', 'pale_lattice', 'piping_dark', 'spheres', 'court_centre', 'slumber_stairs']) expect(BANKS[id].deck, id).toBe(0);
  });

  it('the CPU noise is the lattice read as the shader reads it', () => {
    const v = mistValues();
    expect(mistNoiseAt(3, 4, 5)).toBeCloseTo(v[3 + 32 * (4 + 32 * 5)] / 255, 9);
    expect(mistNoiseAt(35, 4, -27)).toBeCloseTo(v[3 + 32 * (4 + 32 * 5)] / 255, 9); // it repeats every 32
    const half = mistNoiseAt(3.5, 4, 5);
    expect(half).toBeCloseTo((v[3 + 32 * (4 + 32 * 5)] + v[4 + 32 * (4 + 32 * 5)]) / 2 / 255, 9);
  });

  it('banks cover about the share of the land asked of them, with clear air between', () => {
    for (const id of ['arkham', 'hub', 'innsmouth']) {
      const f = fieldOf(id);
      let under = 0, n = 0;
      for (let x = -2000; x < 2000; x += 37) for (let z = -2000; z < 2000; z += 41, n++) if (formationAt(f, x, 1.5, z) > BANKS[id].density * 0.3) under++;
      const share = under / n;
      expect(share, id).toBeGreaterThan(BANKS[id].cover * 0.4);
      expect(share, id).toBeLessThan(Math.min(0.85, BANKS[id].cover * 1.8));
    }
  });

  it('they stand tall, not only at the ankle: in a bank, the air at roof height is thick', () => {
    const f = fieldOf('dunwich');
    let deepest = { x: 0, z: 0, d: 0 };
    for (let x = -1500; x < 1500; x += 13) for (let z = -1500; z < 1500; z += 17) {
      const d = formationAt(f, x, 1.5, z);
      if (d > deepest.d) deepest = { x, z, d };
    }
    expect(deepest.d).toBeGreaterThan(BANKS.dunwich.density * 0.5);
    expect(formationAt(f, deepest.x, 8, deepest.z)).toBeGreaterThan(BANKS.dunwich.density * 0.3); // eight metres up: still in it
    expect(formationAt(f, deepest.x, BANKS.dunwich.top * 1.5, deepest.z)).toBe(0); // and it has a top
    // through 40 m of a bank's heart, little is left to see
    expect(Math.exp(-deepest.d * 40)).toBeLessThan(0.25);
  });

  it('the ceiling hangs at its height, clear below it', () => {
    const f = fieldOf('innsmouth');
    const b = BANKS.innsmouth;
    let inDeck = 0;
    for (let x = -1000; x < 1000; x += 23) for (let z = -1000; z < 1000; z += 29) {
      if (formationAt({ ...f, bank: [0, 1, 1, 1] }, x, b.deckBase + b.deckDepth * 0.45, z) > 0) inDeck++;
      expect(formationAt({ ...f, bank: [0, 1, 1, 1] }, x, b.deckBase - b.deckDepth * 0.5, z)).toBe(0);
    }
    expect(inDeck).toBeGreaterThan(0);
  });

  it('they move: the same place is not the same a few minutes on', () => {
    let changed = 0;
    for (let x = -600; x < 600; x += 31) {
      const a = formationAt(fieldOf('arkham', 0), x, 2, 40);
      const b = formationAt(fieldOf('arkham', 300 * FORMATION.morph * 1.0), x, 2, 40);
      if (Math.abs(a - b) > 1e-3) changed++;
    }
    expect(changed).toBeGreaterThan(5);
  });

  it('none under a roof or on the test ground; thinned in a horror court', () => {
    expect(banksOf('arkham', true)).toBe(NO_BANKS);
    expect(banksOf(null, false)).toBe(NO_BANKS);
    for (const boss of ['simon_orne', 'colossus_pyramids', 'yig']) { // (the last two have no mist of their own: their air is the realm's, and as clear)
      const court = banksOf('arkham', false, { boss, share: 1 });
      expect(court.density, boss).toBeCloseTo(BANKS.arkham.density * FORMATION.court, 6);
      expect(court.deck, boss).toBeCloseTo(BANKS.arkham.deck * FORMATION.court, 6);
      expect(banksOf('arkham', false, { boss, share: 0 }), boss).toBe(BANKS.arkham);
    }
    expect(banksOf('dunwich', false, null, 'dunwich_horror').density, 'a boss hall on a hilltop').toBeCloseTo(BANKS.dunwich.density * FORMATION.court, 6);
    expect(banksOf('dunwich', true, null, 'wilbur_whateley'), 'and one under a roof').toBe(NO_BANKS);
  });

  it('the frame sets the formations, follows the ground slowly into the ceiling, and keeps MIST.bank', () => {
    const v4 = () => ({ value: new THREE.Vector4() });
    const v3 = () => ({ value: new THREE.Vector3() });
    const uniforms = { uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCamPos: v3(), uFog: v4(), uFogAir: v4(), uFogColor: v3(), uFogDrift: v3(), uFogLantern: { value: 0 }, uFogGlow: { value: 0 }, uBank: v4(), uDeck: v4(), uBankDrift: v4() };
    const fog = createVolumetricFog({ uniforms } as unknown as PostPass);
    const camera = new THREE.PerspectiveCamera();
    const frame = { region: 'arkham', enclosed: false, ground: 0, stress: 0, setting: 1, wet: 0, gust: 1 };
    fog.update(camera, 1, frame);
    expect(uniforms.uBank.value.x).toBeCloseTo(BANKS.arkham.density, 6);
    expect(uniforms.uDeck.value.y).toBeCloseTo(BANKS.arkham.deckBase, 6);
    for (let i = 1; i <= 60; i++) fog.update(camera, 1 + i / 60, { ...frame, ground: i * 0.5 }); // (a climb, half a metre a frame: a leap is a journey, below)
    expect(uniforms.uDeck.value.y).toBeGreaterThan(BANKS.arkham.deckBase); // it follows a climb...
    expect(uniforms.uDeck.value.y).toBeLessThan(BANKS.arkham.deckBase + 5); // ...slowly: the climb is up into it
    expect(Number.isFinite(MIST.bank)).toBe(true);
    fog.update(camera, 3, { ...frame, setting: 0 });
    expect(uniforms.uBank.value.x).toBe(0); // the Fog setting at none takes them too
    fog.update(camera, 4, { ...frame, enclosed: true });
    fog.snap();
    fog.update(camera, 5, { ...frame, enclosed: true });
    expect(uniforms.uBank.value.x, 'they stand over the land all the while, seen from a doorway (2026-12-30)').toBeCloseTo(BANKS.arkham.density, 6);
    expect(MIST.bank, 'and none is about whoever is under a roof').toBe(0);
  });

  it('a journey hangs the ceiling over the new ground at once (review: it lagged ~15 s after fast travel)', () => {
    const v4 = () => ({ value: new THREE.Vector4() });
    const v3 = () => ({ value: new THREE.Vector3() });
    const uniforms = { uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCamPos: v3(), uFog: v4(), uFogAir: v4(), uFogColor: v3(), uFogDrift: v3(), uFogLantern: { value: 0 }, uFogGlow: { value: 0 }, uBank: v4(), uDeck: v4(), uBankDrift: v4() };
    const fog = createVolumetricFog({ uniforms } as unknown as PostPass);
    const camera = new THREE.PerspectiveCamera();
    const frame = { region: 'arkham', enclosed: false, ground: 0, stress: 0, setting: 1, wet: 0, gust: 1 };
    fog.update(camera, 1, frame);
    fog.update(camera, 1 + 1 / 60, { ...frame, ground: 80 });
    expect(uniforms.uDeck.value.y).toBeCloseTo(80 + BANKS.arkham.deckBase, 6);
    expect(uniforms.uFog.value.z).toBeCloseTo(80 - 0.3, 6);
  });

  it("a realm's border walked over eases them in, and the banks about the eye stay put (the video of 2026-12-15: they changed in one frame)", () => {
    const mid = easeBanks(BANKS.arkham, BANKS.dunwich, 0.3);
    for (const key of ['span', 'top', 'deckBase', 'deckDepth', 'density'] as const) expect(mid[key]).toBeCloseTo(BANKS.arkham[key] + (BANKS.dunwich[key] - BANKS.arkham[key]) * 0.3, 9);
    expect(holdSpan(5, 2000, 1 / 70, 1 / 70)).toBe(5);
    expect((2000 - holdSpan(5, 2000, 1 / 70, 1 / 90)) / 90).toBeCloseTo((2000 - 5) / 70, 9); // the noise under the eye where it was
    const v4 = () => ({ value: new THREE.Vector4() });
    const v3 = () => ({ value: new THREE.Vector3() });
    const uniforms = { uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCamPos: v3(), uFog: v4(), uFogAir: v4(), uFogColor: v3(), uFogDrift: v3(), uFogLantern: { value: 0 }, uFogGlow: { value: 0 }, uBank: v4(), uDeck: v4(), uBankDrift: v4() };
    const fog = createVolumetricFog({ uniforms } as unknown as PostPass);
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(2040, 6, -1530); // a cutscene's lens, 50 m from the investigator: the banks are held about them, not it
    const frame = { region: 'arkham', enclosed: false, ground: 0, stress: 0, setting: 1, wet: 0, gust: 0, at: { x: 2000, z: -1500 } }; // far from the world's origin, where an eased scale slid the most
    fog.update(camera, 1, frame);
    const read = () => ({ top: uniforms.uBank.value.y, deck: uniforms.uDeck.value.y, scale: uniforms.uBank.value.w, sx: (2000 - uniforms.uBankDrift.value.x) * uniforms.uBank.value.w, sz: (-1500 - uniforms.uBankDrift.value.y) * uniforms.uBank.value.w, wx: uniforms.uFogDrift.value.x, wz: uniforms.uFogDrift.value.y });
    let was = read();
    const first = was;
    const blown = [0, 0]; // what the wind alone carried the noise at the investigator, in noise cells: the banks' step is the low mist's times FORMATION.drift
    for (let i = 1; i <= 240; i++) {
      fog.update(camera, 1 + i / 60, { ...frame, region: 'dunwich' });
      const now = read();
      blown[0] -= (now.wx - was.wx) * FORMATION.drift * now.scale;
      blown[1] -= (now.wz - was.wz) * FORMATION.drift * now.scale;
      expect(Math.abs(now.top - was.top), `frame ${i}`).toBeLessThan(0.2); // no pop: a few centimetres a frame
      expect(Math.abs(now.deck - was.deck), `frame ${i}`).toBeLessThan(0.2);
      expect(Math.abs(now.sx - was.sx), `frame ${i}`).toBeLessThan(0.01); // the banks about the eye do not sweep (a noise cell is a whole span)
      expect(Math.abs(now.sz - was.sz), `frame ${i}`).toBeLessThan(0.01);
      was = now;
    }
    expect(was.top).toBeGreaterThan(BANKS.arkham.top + 0.5 * (BANKS.dunwich.top - BANKS.arkham.top)); // and it does arrive
    expect(Math.abs(was.sx - first.sx - blown[0])).toBeLessThan(1e-6); // and the noise where the investigator stands (not the lens) is where the wind alone has taken it
    expect(Math.abs(was.sz - first.sz - blown[1])).toBeLessThan(1e-6);
  });

  it('the billows travel with the banks, at their share of the wind (review: they streamed through them at the whole wind)', () => {
    expect(FOG_BANKS_GLSL).toContain(`uFogDrift.xy * ${FORMATION.drift.toFixed(4)}`);
    const v4 = () => ({ value: new THREE.Vector4() });
    const v3 = () => ({ value: new THREE.Vector3() });
    const uniforms = { uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCamPos: v3(), uFog: v4(), uFogAir: v4(), uFogColor: v3(), uFogDrift: v3(), uFogLantern: { value: 0 }, uFogGlow: { value: 0 }, uBank: v4(), uDeck: v4(), uBankDrift: v4() };
    const fog = createVolumetricFog({ uniforms } as unknown as PostPass);
    const camera = new THREE.PerspectiveCamera();
    const frame = { region: 'innsmouth', enclosed: false, ground: 0, stress: 0, setting: 1, wet: 0, gust: 3 };
    for (let i = 0; i <= 600; i++) fog.update(camera, 1 + i / 60, frame);
    expect(Math.hypot(uniforms.uFogDrift.value.x, uniforms.uFogDrift.value.y)).toBeGreaterThan(1); // the wind has carried them
    expect(uniforms.uFogDrift.value.x * FORMATION.drift).toBeCloseTo(uniforms.uBankDrift.value.x, 6); // the billows' travel is the banks'
    expect(uniforms.uFogDrift.value.y * FORMATION.drift).toBeCloseTo(uniforms.uBankDrift.value.y, 6);
  });

  it('nearer than the low mist begins, a bank is lit as a bank (review: a step in its light at FOG.start)', () => {
    expect(FOG_GLSL).toMatch(/if \(local \+ distant <= 0\.0\) \{\s*body = formLight;/);
  });

  it('the march gathers them with the low mist, past its reach, and in the lights', () => {
    expect(FOG_GLSL).toContain(FOG_BANKS_GLSL);
    expect(FOG_GLSL).toMatch(/float land = overLand\(under, up\);\s*float form = land > 0\.0 \? formations\(p, t,.*\* land/); // in the low mist's density, parted by the wakes and the current, and along the floor where they come in at a door (2026-12-30)
    expect(FOG_GLSL.match(/overLand\(/g)).toHaveLength(4); // the rule, the march, the lights and the march's tail
    expect(FOG_GLSL).toMatch(/thick \+= form;/); // in the lamps' glow
    expect(FOG_GLSL).toContain('FOG_TAIL_STEPS'); // past FOG.far
    expect(FORMATION.tail).toBeGreaterThan(FOG.far);
  });
});

describe('the formations and the wrong stars (2026-12-15)', () => {
  it('part overhead as the mind fails, before the stars are wild, and keep the land enveloped', async () => {
    const { WRONG_STARS } = await import('../src/data/skyAir');
    expect(FORMATION.skyOpen[0]).toBeLessThanOrEqual(WRONG_STARS.from); // they begin to part by the time the stars begin to turn
    expect(FORMATION.skyOpen[1]).toBeLessThan(0.6); // and are gone overhead by sanity 40
    expect(FORMATION.skyRise[0]).toBeGreaterThan(0); // the horizon and below keep them
    const v4 = () => ({ value: new THREE.Vector4() });
    const v3 = () => ({ value: new THREE.Vector3() });
    const uniforms = { uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCamPos: v3(), uFog: v4(), uFogAir: v4(), uFogColor: v3(), uFogDrift: v3(), uFogLantern: { value: 0 }, uFogGlow: { value: 0 }, uBank: v4(), uDeck: v4(), uBankDrift: v4() };
    const fog = createVolumetricFog({ uniforms } as unknown as PostPass);
    const camera = new THREE.PerspectiveCamera();
    const at = (stress: number) => { fog.update(camera, 1, { region: 'arkham', enclosed: false, ground: 0, stress, setting: 1 }); return uniforms.uBankDrift.value.w; };
    expect(at(0)).toBe(0);
    expect(at(WRONG_STARS.from)).toBeGreaterThan(0);
    expect(at(FORMATION.skyOpen[1])).toBe(1);
    expect(at(1)).toBe(1);
    expect(FOG_GLSL.match(/formationSky\(/g)?.length).toBeGreaterThanOrEqual(3); // in the march, the lamps' glow and the tail
  });
});

describe('far lights through the mist (2026-12-15)', () => {
  it('what the mist takes from a light it gives back as a wide aureole, added over what it lets through, dimmer far off', async () => {
    const { LIGHTING_GLSL } = await import('../src/render/shaders/lighting');
    const { POST_FRAG } = await import('../src/render/shaders/post');
    expect(LIGHTING_GLSL).toContain('vec3 bloomThrough(');
    expect(LIGHTING_GLSL).toContain('texture(tBloomWide, uv)'); // a smooth wide source: a ring of taps showed a far lamp as eight dots
    expect(POST_FRAG).toContain('lit * fog.a + fog.rgb + bloomThrough(uv, 1.0 - fog.a, length(p))');
    // only a far light's glow: the bloom carries the share of its brightness that stands far off (review: a near torch's halo over far mist was doubled)
    const { BLOOM_BRIGHT_FRAG, BLOOM_DOWN_FRAG, BLOOM_UP_FRAG } = await import('../src/render/shaders/bloom');
    expect(BLOOM_BRIGHT_FRAG).toContain('farness(uv)');
    expect(BLOOM_BRIGHT_FRAG).toContain('vec4(sum.rgb, farSum)');
    expect(BLOOM_DOWN_FRAG).toContain('gl_FragColor = sum / 8.0;'); // alpha carried through every scale
    expect(BLOOM_UP_FRAG).toContain('mix(texture2D(tSrc, vUv), wide / 12.0, uWide)');
    expect(LIGHTING_GLSL).toContain('float far = clamp(b.a /');
    expect(FOG.scatter.from[0]).toBeGreaterThanOrEqual(FOG.start);
    const s = FOG.scatter;
    expect(s.gain).toBeGreaterThan(1);
    expect(s.farthest).toBeLessThan(1);
    expect(s.fade[0]).toBeLessThan(s.fade[1]);
    // the aureole grows with the mist between, and never past the light the mist took from it
    const amount = (veil: number) => s.gain * veil ** 0.7 * (1 - s.deep * veil);
    expect(amount(0.6)).toBeGreaterThan(amount(0.2));
    expect(amount(1)).toBeGreaterThan(0);
  });
});

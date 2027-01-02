/**
 * Round 116, the lantern's shafts in the mist (shaders/fogLantern.ts): its glow is cut by its own depth map, marched only where the halo
 * is bright enough for a cut to show; and the post pass that does it stays within what every WebGL2 device gives a fragment shader.
 */
import { describe, expect, it } from 'vitest';
import { LOOKS } from '../src/data/looks';
import { LANTERN_SHAFT } from '../src/data/mistLight';
import { createPostPass } from '../src/render/postPass';
import { buildRealmPalette } from '../src/render/realmPalette';
import { FOG_LANTERN_GLSL } from '../src/render/shaders/fogLantern';
import { POST_FRAG } from '../src/render/shaders/post';
import { WORLD_FRAG } from '../src/render/shaders/world';
import { propMaterial } from '../src/render/propMeshes';
import { groundMaterial } from '../src/render/terrainMesh';
import { worldUniforms } from '../src/render/worldMaterial';
import { asks, declared, LEAST, UNIFORM } from './shaderUniforms';

describe("the lantern's shafts in the mist (round 116)", () => {
  it('the halo is cut by the share of it the lantern reaches, read from its own map, only where it is bright enough to show', () => {
    expect(POST_FRAG).toContain('lanternShaft(uCamPos, dir, len, uLanternRange * 1.2, k, jitter)');
    expect(POST_FRAG).toContain('> LANTERN_SHAFT_LEAST');
    expect(FOG_LANTERN_GLSL).toContain('textureLod(uLShadowMap, uv, 0.0)');
    expect(FOG_LANTERN_GLSL).toContain('uLanternShaft.x <= 0.0 || uLShadow.x <= 0.0'); // (off with the shadows, at no cost)
    expect(FOG_LANTERN_GLSL).toContain('for (int i = 0; i < LANTERN_SHAFT_STEPS; i++)');
    expect(FOG_LANTERN_GLSL).not.toMatch(/\bhalf\b/); // (a word GLSL ES keeps for itself)
  });

  it("the post pass reads the world's own lantern map and its numbers, and is told how many taps to take", () => {
    const post = createPostPass({} as never);
    const u = post.uniforms;
    expect(u.uLShadowMap).toBe(worldUniforms.uLShadowMap);
    expect(u.uLShadowMat).toBe(worldUniforms.uLShadowMat);
    expect(u.uLShadowNF).toBe(worldUniforms.uLShadowNF);
    expect(u.uLShadow).toBe(worldUniforms.uLShadow);
    expect(u.uLanternShaft.value.x).toBe(LANTERN_SHAFT.gain);
    expect(u.uLanternShaft.value.y).toBe(LANTERN_SHAFT.floor);
    const mat = (post.scene.children[0] as unknown as { material: { defines: Record<string, unknown> } }).material;
    expect(mat.defines.LANTERN_SHAFT_STEPS).toBe(LANTERN_SHAFT.steps);
    expect(Number(mat.defines.LANTERN_SHAFT_LEAST)).toBeCloseTo(LANTERN_SHAFT.least, 6);
    expect(LANTERN_SHAFT.floor).toBeGreaterThan(0);
    expect(LANTERN_SHAFT.gain).toBeLessThanOrEqual(1);
  });

  it('the post pass holds no more uniform vectors and samplers than every WebGL2 device gives a fragment shader (224 and 16)', () => {
    const slots: Record<string, number> = { float: 1, int: 1, bool: 1, vec2: 1, vec3: 1, vec4: 1, ivec2: 1, mat3: 3, mat4: 4, sampler2D: 0, sampler2DShadow: 0, sampler3D: 0 };
    const palette = Math.max(...Object.values(LOOKS).map((l) => buildRealmPalette(l).length));
    let [vectors, samplers] = [0, 0];
    for (const m of POST_FRAG.matchAll(/uniform\s+(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+(\w+)(\[(\w+)\])?\s*;/g)) {
      const size = m[4] === undefined ? 1 : m[4] === 'PALETTE_SIZE' ? palette : Number(m[4]);
      expect(slots[m[1]], `${m[1]} ${m[2]}`).toBeDefined();
      expect(Number.isFinite(size), m[2]).toBe(true);
      vectors += slots[m[1]] * size;
      if (m[1].startsWith('sampler')) samplers += size;
    }
    expect(vectors).toBeGreaterThan(150); // (the count found what is there)
    expect(vectors).toBeLessThanOrEqual(224);
    expect(samplers).toBeLessThanOrEqual(16);
  });

  // 2026-12-20, surface relief (docs/SURFACE_MAPS.md): the world shader takes one sampler more, the relief's array. 2026-12-24: the creatures' and the
  // figures' own numbers stand in its text beside the land's, and no program has them all: each kind of thing it draws is counted with every define that
  // kind may have at once, an upper bound of what any of its programs holds (a creature's by its own body: tests/creatureModels.test.ts). A new define that
  // guards a uniform belongs to one of these kinds, or this fails with the uniform's name.
  const KINDS: Record<string, RegExp> = {
    'a person': /^(FIGURE_|FITTED_|PLAYER_)/,
    'a person in a film': /^(FIGURE_|FITTED_|PLAYER_|FORM_|EYES_MADE$|FINE_PAGE$|FILM$)/,
    'who sleeps and speaks in a film': /^(FIGURE_|FITTED_|FORM_|FINE_PAGE$|FILM$|FILM_(DREAMS|MOUTH)$)/, // (2027-01-02, shaders/sleeping.ts: never the investigator, whose eyes are their own)
    'a thing in a film': /^(FINE|FINE_PAGE|FILM|SURF_MIRROR|SCANNED|SHEET|INKED)$/,
    'the land, near': /^(SNOW|SNOW_ALONE|LAID_GROUND|SHORE|NEAR_SHADE)$/,
    'a built thing, near': /^(CARVED|PANES|BAKED_GLOW|FOLIAGE|WAKE|NEAR_SHADE)$/,
    'a blade with an oil on it': /^(FIGURE_|FITTED_|PLAYER_|BLADE_OIL$)/, // (2026-12-29: shaders/ailed.ts)
    'a mirror': /^SURF_MIRROR$/,
    'a globe': /^GLOBE_ORB$/,
  };
  it('the world shader holds no more uniform vectors and samplers than every WebGL2 device gives a fragment shader (224 and 16)', () => {
    const names = [...new Set([...WORLD_FRAG.matchAll(/^\s*#\s*(?:ifdef|ifndef|if|elif)\s+([^/\n]*)/gm)].flatMap((m) => m[1].match(/\b[A-Z][A-Z_]+\b/g) ?? []))];
    const known = new Set(declared(WORLD_FRAG, new Set(names.filter((n) => /^(CREATURE_|SKIN_)/.test(n)))).keys());
    for (const [kind, own] of Object.entries(KINDS)) {
      const defines = new Set(names.filter((n) => own.test(n)));
      const { vectors, samplers } = asks(WORLD_FRAG, defines); // (2026-12-22: the near field's three among them, whole numbers: shaders/displace.ts)
      expect(vectors, `${kind}: vectors`).toBeGreaterThan(150); // (the count found what is there)
      expect(vectors, `${kind}: vectors`).toBeLessThanOrEqual(LEAST.fragmentVectors);
      expect(samplers, `${kind}: samplers`).toBeLessThanOrEqual(LEAST.samplers);
      const holds = declared(WORLD_FRAG, defines);
      expect(holds.has('uReliefMaps')).toBe(true);
      for (const name of holds.keys()) known.add(name);
    }
    expect([...WORLD_FRAG.matchAll(UNIFORM)].map((m) => m[2]).filter((n) => !known.has(n)), 'a uniform of no kind of thing').toEqual([]);
    for (const [name, define] of [['uSnowMap', 'SNOW'], ['uMirrorMap', 'SURF_MIRROR']]) {
      const at = WORLD_FRAG.search(new RegExp(`uniform[^;]*\\b${name};`));
      expect(WORLD_FRAG.slice(WORLD_FRAG.lastIndexOf('#if', at), at), name).toMatch(new RegExp(`^#ifdef ${define}\\n(?![\\s\\S]*#endif)`));
    }
    const has = (m: { defines?: Record<string, unknown> }, define: string): boolean => define in (m.defines ?? {});
    const [land, glass] = [groundMaterial('snow', 'snow'), propMaterial('mirror')];
    expect([has(land, 'SNOW'), has(land, 'SURF_MIRROR'), has(glass, 'SNOW'), has(glass, 'SURF_MIRROR')]).toEqual([true, false, false, true]);
  });
});

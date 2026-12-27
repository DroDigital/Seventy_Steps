/**
 * The light worked out over the picture (round 113, 2026-12-27; shaders/grounding.ts, shaders/wetReflect.ts, render/softParticles.ts, the far
 * map of render/moonShadow.ts): each is read where it should be, and goes with the setting that governs it. What the first of them draws is
 * looked at in groundedWebGL.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { GROUNDING, LIGHTING, PARTICLE_SOFT, SHADOW } from '../src/data/tuning';
import { REACHED_FRAG } from '../src/render/shaders/grounding';
import { POST_FRAG } from '../src/render/shaders/post';
import { SHADOW_GLSL } from '../src/render/shaders/shadow';
import { WORLD_FRAG } from '../src/render/shaders/world';
import { SOFT_GLSL } from '../src/render/softParticles';

describe('the picture\'s finer light (round 113)', () => {
  it('shades the world at a thing\'s foot from every light it has, and neither a flame nor, but for a share, a body', () => {
    const src = REACHED_FRAG.replace(/\s+/g, ' ');
    expect(src).toContain('mark > 1.5 || mark < 0.5 ? 0 : mark < 0.9 ? 2 : 1'); // (a flame and the Colour, a body, a surface)
    expect(src).toContain(`if (kind == 2) { gl_FragColor.b = ${GROUNDING.body.toFixed(4)}; return; }`);
    for (const light of ['lost += moon * smoothstep(0.04, 0.2, dot(n, to)) * across(off, to, uReached.y, begin, true)', 'across(off, to / d, min(uReachedGreat, d - 0.35), begin, true)']) expect(src).toContain(light);
    expect(src).toContain('across(off, to / d, min(uReached.y, d - 0.3), begin, false)'); // (the lantern's own carrier throws none from it)
    for (const share of [LIGHTING.contact.strength, LIGHTING.ao.strength, LIGHTING.ao.direct, GROUNDING.body]) {
      expect(share).toBeGreaterThan(0);
      expect(share).toBeLessThan(1); // (never black)
    }
    expect(LIGHTING.ao.direct).toBeLessThan(LIGHTING.ao.strength); // (a light finds its way into a corner the sky does not)
  });

  it('mirrors wet ground the world shader marks, in alpha above a person\'s mark', () => {
    expect(WORLD_FRAG).toContain('if (alpha > 0.999) alpha -= 0.08 * clamp(shine, 0.0, 1.0);');
    expect(1 - 0.08).toBeGreaterThan(0.9); // never read as a person (below 0.9) or the Colour (below 0.5)
    expect(POST_FRAG).toContain('bool wet = !person && !burning && centre.a < 0.995'); // (`burning`: Ghatanothoa's lava, marked close beside it, shaders/stoneGaze.ts)
    expect(POST_FRAG).toContain('wetReflect(p, contactNormal(uv, p), (1.0 - centre.a) / 0.08');
    expect(LIGHTING.sheenMirror.strength).toBeLessThan(1);
  });

  it('reads the far moon map where the near one gives out', () => {
    expect(SHADOW_GLSL).toContain('return moonLitFar(wp, n, ndl);');
    expect(SHADOW.far.range).toBeGreaterThan(SHADOW.range * 2);
    expect(SHADOW.far.every).toBeGreaterThanOrEqual(1);
  });

  it('thins a particle out before what stands behind it', () => {
    expect(SOFT_GLSL).toContain('clamp(behind / uSoft, 0.0, 1.0)');
    expect(PARTICLE_SOFT).toBeGreaterThan(0);
  });
});

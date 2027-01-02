/**
 * The light worked out over the picture (round 113, 2026-12-27; shaders/grounding.ts, shaders/wetReflect.ts, render/softParticles.ts, the far
 * map of render/moonShadow.ts): each is read where it should be, and goes with the setting that governs it. What the first of them draws is
 * looked at in groundedWebGL.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { GROUNDING, LIGHTING, PARTICLE_SOFT, SHADOW } from '../src/data/tuning';
import { OWN_MARK } from '../src/render/shaders/common';
import { LEAF_MARK } from '../src/render/shaders/foliage';
import { REACHED_FRAG } from '../src/render/shaders/grounding';
import { PORTAL_FRAG } from '../src/render/shaders/portal';
import { POST_FRAG } from '../src/render/shaders/post';
import { SHADOW_GLSL } from '../src/render/shaders/shadow';
import { WORLD_FRAG } from '../src/render/shaders/world';
import { SOFT_GLSL } from '../src/render/softParticles';

describe('the picture\'s finer light (round 113)', () => {
  it('shades the world at a thing\'s foot from every light it has, and neither a flame nor, but for a share, a body', () => {
    const src = REACHED_FRAG.replace(/\s+/g, ' ');
    expect(src).toContain('mark > 1.5 || mark < 0.5 ? 0 : mark > 1.1 ? 3 : mark < 0.9 ? 2 : 1'); // (a flame and the Colour, a leaf, a body, a surface)
    const body = src.slice(src.indexOf('if (kind == 2) {'), src.indexOf('return; }', src.indexOf('if (kind == 2) {')));
    expect(body).toContain(`gl_FragColor.rb = vec2(1.0 - (1.0 - left) * (sky + beam) / (sky + beam + others + 1e-4), ${GROUNDING.body.toFixed(4)} * lit);`); // (2026-12-31: a body is darker for the alley or the cloud's shadow it stands in, and by no more than the share of its light that the moon and the sky give)
    expect(body).not.toContain('across('); // (and by nothing that stands about it: that is its own shader's)
    for (const light of ['lost += moon * cloud.x * disc * smoothstep(0.04, 0.2, max(dot(n, to), leaf)) * across(off, kind, to, uReached.y, begin, true)', 'across(off, kind, to / d, min(uReachedGreat, d - 0.35), begin, true)']) expect(src).toContain(light);
    expect(src).toContain('across(off, kind, to / d, min(uReached.y, d - 0.3), begin, false)'); // (the lantern's own carrier throws none from it)
    for (const share of [LIGHTING.contact.strength, LIGHTING.ao.strength, LIGHTING.ao.direct, GROUNDING.body]) {
      expect(share).toBeGreaterThan(0);
      expect(share).toBeLessThan(1); // (never black)
    }
    expect(LIGHTING.ao.direct).toBeLessThan(LIGHTING.ao.strength); // (a light finds its way into a corner the sky does not)
  });

  it('knows what shines of itself by its mark, and takes it for nothing else', () => {
    const own = [(1 + OWN_MARK).toFixed(2), (0.75 - OWN_MARK).toFixed(2)];
    expect(WORLD_FRAG).toContain(`${own[0]}, smoothstep(0.3, 0.9, uEmissive)`);
    expect(PORTAL_FRAG).toContain(`mix(${own[1]}, 0.75, theirs.a));`); // (a gate's window: a body to the realm's grade, that shines of itself; and whoever is seen in it is a body and no more)
    expect(Number(own[0])).toBeGreaterThan(1); // neither wet (under 0.995)
    expect(Number(own[0])).toBeLessThan(1.1); // nor a leaf
    expect(Number(own[1])).toBeGreaterThan(0.5); // nor the Colour
  });

  it('mirrors wet ground the world shader marks, in alpha above a person\'s mark', () => {
    expect(WORLD_FRAG.replace(/\s+/g, ' ')).toContain('if (alpha > 0.999) { alpha = mix(alpha - 0.08 * clamp(shine, 0.0, 1.0), ');
    expect(1 - 0.08).toBeGreaterThan(0.9); // never read as a person (below 0.9) or the Colour (below 0.5)
    expect(1 - 0.08 + LEAF_MARK).toBeGreaterThan(1.1); // and a leaf, wet or dry, as nothing but a leaf: neither the stone it grows on nor a flame (over 1.5)
    expect(1 + LEAF_MARK).toBeLessThan(1.5);
    expect(POST_FRAG).toContain('bool wet = !person && !burning && centre.a < 0.995'); // (`burning`: Ghatanothoa's lava, marked close beside it, shaders/stoneGaze.ts)
    expect(POST_FRAG).toContain('float shine = (1.0 - centre.a) / 0.08');
    expect(POST_FRAG).toContain('wetReflect(p, contactNormal(uv, p), shine, ');
    expect(LIGHTING.sheenMirror.strength).toBeLessThan(1);
  });

  it('takes a leaf for a dry surface in the last pass, whatever rain or haze is drawn over it', () => {
    const [, over, under, as] = /if \(centre\.a > ([\d.]+) && centre\.a < ([\d.]+)\) centre\.a = ([\d.]+);/.exec(POST_FRAG)!.map(Number) as [number, number, number, number];
    for (const leaf of [1 - 0.08 + LEAF_MARK, 1 + LEAF_MARK]) { // wet, dry
      for (let veil = 0; veil <= 1; veil += 0.05) {
        const mark = veil + leaf * (1 - veil); // (what is blended over a pixel leaves its own share there, and the rest of the mark that was under it)
        const read = mark > over && mark < under ? as : mark;
        expect(read, `a leaf of ${leaf.toFixed(2)} under a veil of ${veil.toFixed(2)}`).toBeGreaterThanOrEqual(0.995); // (under it a wet floor, that mirrors the lamps; under 0.9 a person)
        expect(read).toBeLessThan(1.5); // (over it a flame)
      }
    }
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

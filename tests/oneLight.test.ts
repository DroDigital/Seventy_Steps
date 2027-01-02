/**
 * One light for all (2027-01-02; the author: "make sure all new generated assets integrate very well and never look out of place because of different lighting"): what is brought in as a sculpture, and what flies,
 * swims and grows beside it, is lit by the very terms the stone and the earth about it are lit by, out of the same uniforms: the light from above and below, the moon and its shadow, and the moon's light come round.
 * They are written out in two places, because the world's are worked out at the corners and a sculpture's at each pixel; here the two are held to one another, and no figure may bring a formula of its own.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gulfLight } from '../src/render/gulf/light';
import { WONDER_FRAG_GLSL } from '../src/render/shaders/wonderLit';
import { WORLD_VERT } from '../src/render/shaders/world';
import { GULF } from '../src/data/gulf';

const plain = (s: string): string => s.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, '');

describe('one light for all', () => {
  const figure = plain(WONDER_FRAG_GLSL), world = plain(WORLD_VERT);

  it('the light of the sky and of the ground falls on a sculpture as on the stone beside it', () => {
    const term = (s: string): string[] => s.match(/uAmbient\*mix\(uHemi\.x,uHemi\.y,0\.5\+0\.5\*[a-zA-Z_]+\.y\)/g) ?? [];
    expect(term(world).length, 'the world').toBeGreaterThan(0);
    expect(term(figure).length, 'a sculpture').toBeGreaterThan(0);
  });

  it('and the moon, with its shadow, and its light come round', () => {
    for (const [who, s] of [['the world', world], ['a sculpture', figure]] as const) {
      expect(s, who).toMatch(/moonFalls\([a-zA-Z]+\)/);
      expect(s, who).toMatch(/\+moonFill\([a-zA-Z]+\)/);
      expect(s, who).toContain('uLightColor*moon');
    }
    expect(figure, 'the shadows that lie on the ground lie on it').toContain('moonReaches(');
  });

  it('every material that takes that light is given the whole of the world\'s uniforms', async () => {
    const taken = new Set<string>();
    for (const f of readdirSync('src/render/shaders').filter((n) => readFileSync(`src/render/shaders/${n}`, 'utf8').includes('${WONDER_FRAG_GLSL}'))) {
      const made = (await import(`../src/render/shaders/${f.replace('.ts', '')}.ts`)) as Record<string, unknown>;
      for (const [name, text] of Object.entries(made)) if (typeof text === 'function' ? /Frag/.test(name) : typeof text === 'string' && text.includes('wonderShade(') && text.includes('void main')) taken.add(name);
    }
    expect(taken.size).toBeGreaterThan(5);
    const wrong: string[] = [];
    for (const d of ['src/render/wonders', 'src/render/gulf', 'src/render']) for (const f of readdirSync(d).filter((n) => n.endsWith('.ts'))) {
      const text = readFileSync(`${d}/${f}`, 'utf8');
      if ([...taken].some((n) => new RegExp(`fragmentShader: ${n}\\b`).test(text)) && !/\.\.\.worldUniforms|\.\.\.shared/.test(text)) wrong.push(`${d}/${f}`);
    }
    expect(wrong).toEqual([]);
  });
});

describe('the light of the gulf', () => {
  const v = (x: number, y: number, z: number): readonly [number, number, number] => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
  const at = (share: number) => gulfLight(share, v(-0.3, 0.7, -0.6), v(0.1, 0.1, 1), v(0, 0.2, -1));

  it('comes from one side at a time, and never from nowhere', () => {
    for (let s = 0; s <= 1.0001; s += 0.05) {
      const { dir, colour } = at(s);
      expect(Math.hypot(...dir), `at ${s}`).toBeCloseTo(1, 4);
      expect(Math.max(...colour), `at ${s}`).toBeGreaterThan(0.1);
      expect(Math.max(...colour), `at ${s}`).toBeLessThan(0.9); // (a dark place: nothing in it is lit as by day)
    }
  });

  it('goes over from one to the next by degrees: no step of the stair changes it by much', () => {
    for (let s = 0; s < 1; s += 1 / 770) {
      const [a, b] = [at(s), at(s + 1 / 770)];
      for (let i = 0; i < 3; i++) expect(Math.abs(a.colour[i]! - b.colour[i]!)).toBeLessThan(0.04);
    }
  });

  it('is warm where the rift has opened, and cold above it', () => {
    const [cold, warm] = [at(0.3).colour, at(1).colour];
    expect(warm[0] / warm[2]).toBeGreaterThan(1.1);
    expect(cold[0] / cold[2]).toBeLessThan(1.05);
    expect(GULF.light.from.length).toBe(3);
  });
});

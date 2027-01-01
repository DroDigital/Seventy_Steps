import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MOON_KEY } from '../src/data/moonlight';
import { CLOCK, MATERIAL } from '../src/data/tuning';
import { moonShare, type OpenPlace } from '../src/world/gloom';
import { createNightFx } from '../src/render/nightFx';
import { night } from '../src/render/realmLook';
import { worldUniforms } from '../src/render/worldMaterial';
import { darkOf, dawnOf, phaseOf } from '../src/systems/clock';
import type { Game } from '../src/systems/components';

const v3 = (...c: number[]): THREE.Vector3 => new THREE.Vector3(...c);
const at = (phase: number): number => ((phase - CLOCK.start + 1) % 1) * CLOCK.night; // the seconds of play at which the night stands at `phase`

function rig() {
  const sky = { material: { uniforms: { uMoonDir: { value: v3(0, 1, 0) }, uHorizon: { value: v3(0.1, 0.1, 0.1) }, uZenith: { value: v3(0.05, 0.05, 0.05) } } } };
  const post = { uniforms: { uFogColor: { value: v3(0.1, 0.1, 0.1) } } };
  const fx = createNightFx({ overworld: {} } as unknown as Game, sky as never, post as never);
  /** One frame as the renderer lays it: the lights are set anew, then the night is added. */
  const frame = (time: number, enclosed: boolean, gloom?: number): void => {
    worldUniforms.uAmbient.value.set(0.2, 0.2, 0.2);
    worldUniforms.uLightColor.value.set(0.5, 0.5, 0.5);
    sky.material.uniforms.uHorizon.value.set(0.1, 0.1, 0.1);
    sky.material.uniforms.uZenith.value.set(0.05, 0.05, 0.05);
    post.uniforms.uFogColor.value.set(0.1, 0.1, 0.1);
    fx.update(time, enclosed, gloom);
  };
  return { fx, sky, post, frame };
}

describe('the night under a roof (round 40)', () => {
  it('greys the open sky in the last hour without throwing (the sky has no uHazeColor)', () => {
    const { sky, frame } = rig();
    const t = at(0.85);
    expect(dawnOf(phaseOf(t))).toBeGreaterThan(0.5);
    expect(() => frame(t, false)).not.toThrow();
    expect(sky.material.uniforms.uHorizon.value.x).toBeGreaterThan(0.1);
    expect(worldUniforms.uAmbient.value.x).toBeGreaterThan(0.2);
  });

  it('keeps a roofed room one light at every hour: no moon course, no grey, the moon dimmed', () => {
    const seen: string[] = [];
    for (const phase of [0.05, 0.3, 0.5, 0.8, 0.9]) {
      const { frame } = rig();
      const t0 = at(phase);
      for (let i = 0; i < 400; i++) frame(t0 + i / 60, true); // long enough for the room's light to take over
      const d = worldUniforms.uLightDir.value;
      seen.push([worldUniforms.uAmbient.value.x, worldUniforms.uLightColor.value.x, d.x, d.y, d.z].map((n) => n.toFixed(3)).join(','));
    }
    expect(new Set(seen).size).toBe(1);
    const [amb, moon] = seen[0].split(',').map(Number);
    expect(amb).toBeCloseTo(0.2, 3);
    expect(moon).toBeCloseTo(0.5 * moonShare(0, darkOf(CLOCK.start)), 2);
    const { azimuth, height } = MOON_KEY.room; // (2026-12-31: the moon of the open land stands lower now, and a room's light where it always did)
    const still = v3(Math.cos(height) * Math.sin(azimuth), Math.sin(height), Math.cos(height) * Math.cos(azimuth));
    expect(worldUniforms.uLightDir.value.distanceTo(still)).toBeLessThan(1e-3);
  });

  it('dims the moon more in a room kept darker, to its own share, and the same whatever the hour (round 58)', () => {
    const light = (gloom: number, phase: number): number => {
      const { frame } = rig();
      const t0 = at(phase);
      for (let i = 0; i < 400; i++) frame(t0 + i / 60, true, gloom);
      return worldUniforms.uLightColor.value.x;
    };
    expect(light(0, 0.3)).toBeCloseTo(0.5 * moonShare(0, darkOf(CLOCK.start)), 3);
    expect(light(1, 0.3)).toBeCloseTo(0.5 * moonShare(1, darkOf(CLOCK.start)), 3);
    expect(light(1, 0.3)).toBeLessThan(light(0.5, 0.3));
    expect(light(0.5, 0.3)).toBeLessThan(light(0, 0.3));
    expect(light(1, 0.05)).toBeCloseTo(light(1, 0.8), 6);
    expect(light(1, 0.3)).toBeLessThan(0.5 * 0.12); // the stone is near black in the deepest of them
  });

  it('eases between the sky and the room, so a door is no step in the light', () => {
    const { frame } = rig();
    const t = at(0.5);
    frame(t, false);
    const outside = worldUniforms.uLightColor.value.x;
    frame(t + 1 / 60, true);
    const step = worldUniforms.uLightColor.value.x;
    expect(Math.abs(step - outside)).toBeLessThan(0.04 * outside); // (a share of it: the open land's moon is stronger than it was, 2026-12-31)
    for (let i = 2; i < 400; i++) frame(t + i / 60, true);
    expect(worldUniforms.uLightColor.value.x).toBeLessThan(outside * 0.7);
  });
});

describe('the low moon of the open land (2026-12-31)', () => {
  /** The light at its height, as the land takes it, under a sky whose moon's disc is `disc` radians across its half (none: as a rule), and in what kind of open place (world/gloom.ts). */
  const land = (disc?: number, place: OpenPlace = 'land') => {
    const { sky, fx } = rig();
    if (disc !== undefined) Object.assign(sky.material.uniforms, { uMoon: { value: disc } });
    worldUniforms.uLightColor.value.set(0.5, 0.5, 0.5);
    fx.update(at(0.5), false, 0, place);
    const strong = worldUniforms.uLightColor.value.x / 0.5;
    return { strong, high: worldUniforms.uLightDir.value.y, fill: worldUniforms.uFill.value.x, round: worldUniforms.uMoonRound.value, inWorld: worldUniforms.uSheen.value.z };
  };

  it('stands low and shines hard, and lays about as much on level ground, fill and all, as the high one did', () => {
    const now = land();
    const was = land(0);
    expect(THREE.MathUtils.radToDeg(Math.asin(now.high))).toBeLessThanOrEqual(MOON_KEY.height[1] + 0.01);
    expect(now.strong).toBeCloseTo(MOON_KEY.gain, 5);
    const ground = (l: typeof now): number => l.strong * (l.high + l.fill);
    expect(ground(now) / ground(was)).toBeGreaterThan(0.75);
    expect(ground(now) / ground(was)).toBeLessThan(1.05);
  });

  it('gives what is not told from the side it is lit from no more than it always had', () => {
    for (const l of [land(), land(0), land(0.034, 'sea')]) expect(l.strong * l.round).toBeCloseTo(1, 5);
    for (const l of [land(), land(0), land(0.034, 'sea')]) expect(l.inWorld).toBe(l.round); // (the world's fragment shader has it in uSheen: shaders/world.ts)
  });

  it('is thrown back by a land\'s snow, but not by the stone of a ruin that stands in it', () => {
    const was = night.fill;
    night.fill = 3.8;
    try {
      const [snow, ruin] = [land(), land(undefined, 'ruin')];
      expect(snow.fill).toBeCloseTo(MOON_KEY.fill * 3.8, 5);
      expect(ruin.fill).toBeCloseTo(MOON_KEY.fill * MOON_KEY.ruin, 5);
      expect(ruin.strong).toBeCloseTo(snow.strong, 5);
      expect(snow.strong).toBeLessThan(MOON_KEY.gain);
    } finally {
      night.fill = was;
    }
  });

  it('is not there where the sky has no moon, nor in a place under the sea: their light comes from over one\'s head, as weak as it was', () => {
    for (const l of [land(0), land(0.034, 'sea')]) {
      expect(l.strong).toBeCloseTo(1, 5);
      expect(THREE.MathUtils.radToDeg(Math.asin(l.high))).toBeGreaterThan(50);
      expect(l.fill).toBeCloseTo(MATERIAL.fill[0], 5);
    }
  });
});

/** (`moon` in a shader is a share already told from the side it is lit from, or a glint's.) What takes the moon's light and does not ask from which side it comes must take `uMoonRound` of it: every line of a shader that reads `uLightColor` is told apart here. */
describe('no shader takes the whole of the low moon unasked', () => {
  const angled = /\bmoon\b|moonFalls|moonVeiled|glint|luma\(uLightColor\)|uLightDir|dot\(|uMoonRound|uFill|\bL\b|\bL\.y|moonK|glossAt|glintOf|glitter|glit\b|heldGlitter|snowGlint|spec\b|beam|wrapped|\*= ?|normalize\(uLightColor/;
  const files = Object.entries(import.meta.glob('../src/render/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>);
  it('in every shader', () => {
    const bare: string[] = [];
    for (const [file, text] of files) {
      text.split('\n').forEach((line, i) => {
        const code = line.replace(/\/\/.*$/, '');
        if (!code.includes('uLightColor') || /uniform |uLightColor:|worldUniforms|\.value|'uLightColor'|LIGHT\.uLightColor|\bw\.uLightColor/.test(code)) return;
        if (!angled.test(code)) bare.push(`${file.replace('../src/render/', '')}:${i + 1}: ${code.trim().slice(0, 140)}`);
      });
    }
    expect(bare).toEqual([]);
  });
});

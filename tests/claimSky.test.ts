import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLAIM, CLAIM_BEATS, CLAIM_REST, claimAgainAt, claimAt, claimRestAt, course, PETALS, PETALS_STILL, petalAt, type ClaimState } from '../src/data/claimScene';
import { CLAIM_OPEN, CLAIM_SQUARE, claimFrame, claimReach, claimWay, createClaimSky, marchClaim } from '../src/render/claimSky';
import { createMoments, LAST_MINUTES, MINUTES } from '../src/render/moments';
import { CLAIM_BUD_GLSL, CLAIM_COLOURS, CLAIM_LOOK_GLSL } from '../src/render/shaders/claimLook';
import { CLAIM_DOME_GLSL, CLAIM_MARK } from '../src/render/shaders/claimDome';
import { CLAIM_MARCH_FRAG } from '../src/render/shaders/claimMarch';
import { COVERS_SKY, OVER_SKY } from '../src/render/far/farLights';
import { farShared } from '../src/render/far/farShared';
import { FAR_BODY_FRAG } from '../src/render/shaders/farBody';
import { FAR_LIGHT_FRAG, FAR_VEIL_FRAG } from '../src/render/shaders/farVeil';
import { SKY_FRAG } from '../src/render/shaders/sky';

const SHARES = ['shown', 'dark', 'dust', 'open', 'blend', 'near', 'past', 'figure', 'head', 'shaft', 'hush', 'bud'] as const;
const numbers = (s: ClaimState): Record<string, number> => Object.fromEntries([...Object.entries(s).filter(([, v]) => typeof v === 'number'), ...s.petals.map((v, i) => [`petal ${i}`, v])]) as Record<string, number>;

describe('the scene of the thing in the night sky, second by second (docs/OUTSIDENESS.md 4.3)', () => {
  it('keeps its beats in order and within its seventy-five seconds', () => {
    const at = Object.values(CLAIM_BEATS);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(at.at(-1)).toBe(CLAIM.seconds);
  });

  it.each([false, true])('holds every number within its bounds, and none of them ever jumps (reduced motion: %s)', (still) => {
    let was = numbers(claimAt(-1, still));
    for (let t = -1; t <= CLAIM.seconds + 2; t += 1 / 60) {
      const s = claimAt(t, still);
      for (const k of SHARES) expect(s[k] >= 0 && s[k] <= 1, `${k} at ${t.toFixed(2)}`).toBe(true);
      expect(s.turn >= 0 && s.turn <= 2).toBe(true);
      expect(s.size > 0 && s.size <= CLAIM.reach).toBe(true);
      expect(s.petals).toHaveLength(20);
      const now = numbers(s);
      for (const [k, v] of Object.entries(now)) expect(Math.abs(v - was[k]!), `${k} at ${t.toFixed(2)}`).toBeLessThan(0.05); // (the quickest, the shaft's light, takes over half a second)
      was = now;
    }
  });

  it('is nothing before its time and leaves only the bud', () => {
    expect(claimAt(5)).toMatchObject({ shown: 0, hush: 0, open: 0, bud: 0 });
    expect(claimAt(CLAIM.seconds)).toMatchObject({ shown: 0, hush: 0, open: 0, figure: 0, bud: 1 });
  });

  it('opens long and golden before anything else happens', () => {
    for (let t = 14; t < 42; t += 0.5) {
      const s = claimAt(t);
      expect(s.turn).toBe(0);
      expect(Math.max(s.past, s.figure, s.shaft, ...s.petals), String(t)).toBe(0);
      expect(claimAt(t + 0.5).open).toBeGreaterThan(s.open);
    }
    expect(claimAt(41).near).toBeGreaterThan(claimAt(34).near + 0.4); // nearer than the chimney
  });

  it('turns to carmine over more than three seconds, and to indigo only at its end', () => {
    const first = (turn: number): number => { let t = 0; while (claimAt(t).turn < turn) t += 0.05; return t; };
    expect(first(0.9) - first(0.1)).toBeGreaterThan(3);
    expect(first(1.05)).toBeGreaterThan(CLAIM_BEATS.shaft);
    expect(claimAt(72).turn).toBeCloseTo(2, 5);
  });

  it.each([false, true])('closes twenty petals one after another, each a little late after the last, before it settles (reduced motion: %s)', (still) => {
    const half = Array.from({ length: CLAIM.petals }, (_, i) => { let t = 40; while (petalAt(i, t, still) < 0.5) t += 0.01; return t; });
    for (let i = 1; i < half.length; i++) expect(half[i]! - half[i - 1]!, String(i)).toBeGreaterThan(0.08);
    expect(half[0]).toBeGreaterThan(CLAIM_BEATS.change);
    for (const shut of claimAt(CLAIM_BEATS.figure + 0.6, still).petals) expect(shut).toBeGreaterThan(0.99);
  });

  it('with reduced motion moves at a third of its pace and does not roll', () => {
    expect(claimAt(60, true).clock).toBeCloseTo(20, 6);
    expect(claimAt(60, true).roll).toBe(0);
    expect(claimAt(60).roll).toBeGreaterThan(0);
    expect(PETALS_STILL.takes).toBe(PETALS.takes * 3);
  });

  it('brings the light on him within the time it takes, and lifts the small head before', () => {
    expect(claimAt(63.9)).toMatchObject({ shaft: 0, head: 1 });
    expect(claimAt(66).shaft).toBe(1);
    expect(claimAt(68.5).shaft).toBe(0);
  });

  it('leads a value through its keys without passing any of them', () => {
    const keys = [[0, 0], [1, 1], [2, 1], [4, 0.2]] as const;
    for (const [t, v] of keys) expect(course(keys, t)).toBeCloseTo(v, 9);
    for (let t = -1; t < 5; t += 0.01) expect(course(keys, t) >= 0 && course(keys, t) <= 1 + 1e-9).toBe(true);
  });
});

describe('what stays of it (docs/OUTSIDENESS.md 4.4)', () => {
  it('stands in the last part of the night and nowhere else, and grows with him until it is gone', () => {
    for (const p of [0, 0.2, 0.5, 0.65, 0.999]) expect(claimRestAt(p, 2).shown, String(p)).toBeLessThan(0.01);
    expect(claimRestAt(0.8, 2).shown).toBe(1);
    const across = [1, 2, 3, 4].map((s) => (claimRestAt(0.8, s).size * 2 * 180) / Math.PI);
    expect(across.map((x) => Math.round(x))).toEqual([2, 4, 7, 12]);
    expect(claimRestAt(0.8, 5).shown).toBe(0);
    expect(claimRestAt(0.75, 1, true).size).toBe(CLAIM_REST.first);
  });

  it('opens again for six seconds out of the bud and back into it', () => {
    const rest = claimRestAt(0.8, 2);
    expect(claimAgainAt(0, rest)).toMatchObject({ shown: 0, bud: 1, hush: 0 });
    expect(claimAgainAt(3, rest).size).toBeGreaterThan(rest.size * 2);
    expect(claimAgainAt(CLAIM.again, rest)).toMatchObject({ shown: 0, bud: 1, hush: 0 });
  });
});

describe('its picture (render/claimSky.ts)', () => {
  const renderer = () => ({ getRenderTarget: () => null, setRenderTarget: vi.fn(), render: vi.fn() }) as unknown as THREE.WebGLRenderer & { render: ReturnType<typeof vi.fn> };
  afterEach(() => { MINUTES.kept = MINUTES.paused = false; vi.restoreAllMocks(); });

  it('lies about its bearing: its middle is straight ahead, up is up and right is right', () => {
    const m = claimFrame(CLAIM.bearing, CLAIM.elevation);
    const near = (v: THREE.Vector3, to: [number, number, number]): void => v.toArray().forEach((x, i) => expect(x).toBeCloseTo(to[i]!, 6));
    near(claimWay(CLAIM.bearing, CLAIM.elevation).applyMatrix3(m), [0, 0, 1]);
    expect(claimWay(CLAIM.bearing, CLAIM.elevation + 0.1).applyMatrix3(m).y).toBeGreaterThan(0.09);
    expect(claimWay(CLAIM.bearing - 0.1, CLAIM.elevation).applyMatrix3(m).x).toBeGreaterThan(0.05); // (turning right lessens a yaw)
  });

  it('draws its square every other frame while it is there, and not at all while it is not', () => {
    const claim = createClaimSky();
    const r = renderer();
    for (let i = 0; i < 6; i++) marchClaim(r);
    expect(r.render).toHaveBeenCalledTimes(0);
    claim.update(claimAt(30), 1 / 60);
    expect(CLAIM_OPEN.value).toBe(1);
    for (let i = 0; i < 6; i++) marchClaim(r);
    expect(r.render).toHaveBeenCalledTimes(3);
    claim.update(null, 1 / 60);
    for (let i = 0; i < 6; i++) marchClaim(r);
    expect(r.render).toHaveBeenCalledTimes(3);
    expect([CLAIM_OPEN.value, claim.open, claim.uniforms.uClaim.value.x, claim.uniforms.uClaim.value.z]).toEqual([0, 0, 0, 0]);
  });

  it('reaches past its petals and never past a hundred degrees', () => {
    for (let t = 6; t < 75; t++) expect(claimReach(claimAt(t).size)).toBeGreaterThan(claimAt(t).size);
    expect(claimReach(2)).toBe(CLAIM.reach);
    expect(CLAIM_SQUARE.map((q) => q.texels)).toEqual([...CLAIM_SQUARE.map((q) => q.texels)].sort((a, b) => b - a));
  });

  it('keeps his last minutes from when it is told to: one every twenty seconds, none in a menu, all gone when they are dropped', () => {
    const now = vi.spyOn(performance, 'now');
    const ring = createMoments(LAST_MINUTES);
    const r = renderer();
    const from = new THREE.Texture();
    const at = (seconds: number): number => { now.mockReturnValue(seconds * 1000); ring.take(r, from); return r.render.mock.calls.length; };
    expect(at(100)).toBe(0);
    MINUTES.kept = true;
    expect(at(101)).toBe(8); // (the first fills them all: there is never an empty one)
    expect(at(110)).toBe(8);
    expect(at(121.5)).toBe(9);
    MINUTES.paused = true;
    expect(at(150)).toBe(9);
    MINUTES.paused = false;
    expect(at(1000)).toBe(10); // (however long the pause was)
    ring.drop();
    expect(MINUTES.shown.uMoments.value).toBeNull();
  });
});

describe('its shaders', () => {
  it('give the painting what its contract names, and ask it for nothing else', () => {
    const said = readFileSync('src/render/shaders/claimLook.ts', 'utf8').split('*/')[0]!;
    const given = [...CLAIM_MARCH_FRAG.matchAll(/uniform \w+ (uClaim\w+)/g)].map((m) => m[1]!).filter((n) => !/Span|Tiles/.test(n));
    for (const name of given) expect(said, name).toContain(name);
    for (const [name] of CLAIM_LOOK_GLSL.matchAll(/uClaim\w+/g)) expect(given, name).toContain(name);
    expect(CLAIM_LOOK_GLSL).toMatch(/vec4 claimLook\(vec3 \w+\)/);
    expect(CLAIM_BUD_GLSL).toMatch(/vec4 claimBud\(vec2 \w+, float \w+, float \w+, float \w+\)/);
    expect(CLAIM_LOOK_GLSL + CLAIM_BUD_GLSL).not.toMatch(/packUnorm|gl_FragCoord|dFd[xy]|fwidth/);
  });

  it('has colours that are the tale\'s: few, none too red, none green, none purple', () => {
    expect(CLAIM_COLOURS.length).toBeGreaterThanOrEqual(8);
    expect(CLAIM_COLOURS.length).toBeLessThanOrEqual(32);
    for (const [r, g, b] of CLAIM_COLOURS) {
      const name = [r, g, b].join();
      expect(Math.max(r, g, b), name).toBeLessThanOrEqual(0.94);
      expect(g <= Math.max(r, b), name).toBe(true);
      if (r > 0.6 && g < 0.3) expect(r <= CLAIM.most[0] && g >= CLAIM.most[1] && b >= CLAIM.most[2], name).toBe(true);
      expect(r > 0.3 && b > 0.3 && g < 0.7 * Math.min(r, b), name).toBe(false);
    }
  });

  it('marks its pixels as no realm\'s, and lets the far land before it mark its own', () => {
    expect(CLAIM_MARK).toBeLessThan(0.31);
    expect(CLAIM_DOME_GLSL).toContain(CLAIM_MARK.toFixed(4));
    expect(SKY_FRAG).toContain('claimOver(d, col)');
    // what hides it is whole or not there, pixel by pixel, and says by its alpha that it is the land; a light before it, and a film one sees through, leave the mark be
    for (const frag of [FAR_BODY_FRAG, FAR_VEIL_FRAG]) for (const [, what] of frag.matchAll(/gl_FragColor = (.*);/g)) expect(what, what).toMatch(/^overSky\(|^vec4\(shown \* keep, hides \* keep\)$/);
    expect(FAR_LIGHT_FRAG).not.toContain('overSky');
    expect(farShared.uClaimed).toBe(CLAIM_OPEN);
    expect([COVERS_SKY.blendEquationAlpha, COVERS_SKY.blendSrcAlpha, COVERS_SKY.blendDstAlpha]).toEqual([THREE.MaxEquation, THREE.OneFactor, THREE.OneFactor]);
    expect([OVER_SKY.blendSrcAlpha, OVER_SKY.blendDstAlpha]).toEqual([THREE.ZeroFactor, THREE.OneFactor]);
  });

  it('has not a word in it for the demo to leak or a translator to miss', () => {
    const words = readFileSync('src/data/claimScene.ts', 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    for (const [, text] of words.matchAll(/'([^']*)'/g)) expect(text, text).toMatch(/^[a-z]*$/i);
  });
});

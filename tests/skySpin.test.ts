import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HOURS } from '../src/data/hours';
import { GREAT_STARS, WRONG_STARS } from '../src/data/skyAir';
import { RENDER, SKY } from '../src/data/tuning';
import { allEffectsOn, computeFx, spinOf, type FxState } from '../src/render/fx';
import type { RealmLook } from '../src/render/realmLook';
import { ANOMALY } from '../src/render/palette';
import { createSky } from '../src/render/sky';
import { SKY_FRAG } from '../src/render/shaders/sky';
import { WRONG_AXIS, WRONG_GLSL } from '../src/render/shaders/skyWrong';

const look = { now: { horizon: [0, 0, 0], zenith: [0, 0, 0], moonColor: [1, 1, 1], haze: [0, 0, 0], glow: 1 } } as unknown as RealmLook;
const uniforms = (sky: ReturnType<typeof createSky>) => (sky.mesh.material as THREE.ShaderMaterial).uniforms;
const state = (sanity: number, pressure = 0, cap = 1): FxState => ({ sanity, cap, pressure, anomalyProximity: 0, enabled: allEffectsOn() });
const spinAt = (sanity: number, pressure = 0, cap = 1): number => computeFx(state(sanity, pressure, cap)).spin;
const TAU = Math.PI * 2;
const most = (xs: number[]): number => xs.reduce((a, b) => Math.max(a, b), -Infinity);
const least = (xs: number[]): number => xs.reduce((a, b) => Math.min(a, b), Infinity);
const forward = (from: number, to: number): number => (((to - from) % TAU) + TAU) % TAU; // the turn between two frames (each far under a half turn)

/** The sky run at a spin for `seconds` of 60 Hz frames: the turn of each frame, unwrapped. */
function run(spin: number, seconds: number, sky = createSky(look), start = 0): { sky: ReturnType<typeof createSky>; steps: number[] } {
  const camera = new THREE.PerspectiveCamera();
  const u = uniforms(sky);
  const steps: number[] = [];
  sky.strange(spin > 0 ? 1 : 0, spin);
  for (let f = 1; f <= seconds * 60; f++) {
    const before = u.uCrawl!.value as number;
    sky.update(camera, start + f / 60, null, false);
    steps.push(forward(before, u.uCrawl!.value as number));
  }
  return { sky, steps };
}

describe('the wrong stars spin faster the lower the sanity, wild only at the last (fx.ts spinOf)', () => {
  it('holds them still in a sound mind', () => {
    for (const sanity of [100, 90, 80, 75]) expect(spinAt(sanity)).toBe(0);
  });

  it('spins them faster at every step down, to a turn in three to four seconds at the bottom', () => {
    let last = 0;
    for (let sanity = 70; sanity >= 0; sanity -= 5) {
      const spin = spinAt(sanity);
      expect(spin).toBeGreaterThan(last);
      last = spin;
    }
    expect(spinAt(0)).toBeCloseTo(WRONG_STARS.most, 9);
    expect(TAU / spinAt(0)).toBeLessThan(4);
    expect(TAU / spinAt(0)).toBeGreaterThan(3); // (2026-11-29: a turn in 2.6 s was unpleasant to watch)
  });

  it('keeps an uneasy sky slow and lets it go wild only at the last', () => {
    expect(spinAt(55)).toBeLessThan(0.025); // a degree and a half a second: the crawl it had before
    expect(spinAt(40)).toBeLessThan(0.1);
    expect(spinAt(15)).toBeGreaterThan(0.5); // Unmoored: a turn in a dozen seconds
    for (const sanity of [20, 10]) expect(spinAt(sanity - 10)).toBeGreaterThan(2 * spinAt(sanity)); // still doubling near the bottom, where the stars' strangeness has all but stopped growing
  });

  it('follows the true stress: a blow that leaves sanity where it was, the cap and the dread toggle', () => {
    for (const sanity of [100, 60, 30, 5]) expect(spinAt(sanity, 1)).toBe(spinAt(sanity));
    expect(spinAt(0, 0, 0.5)).toBe(spinAt(50));
    expect(spinAt(0, 0, 0)).toBe(0);
    const off = state(0);
    off.enabled.dread = false;
    expect(computeFx(off).spin).toBe(0);
    expect(spinOf(1)).toBe(spinAt(0));
  });
});

describe('the sky turns at that pace and never leaps (render/sky.ts)', () => {
  it('no longer turns the stars by time × wrongness, which swung the whole sky round whenever the mind moved', () => {
    for (const line of SKY_FRAG.split('\n')) expect(line).not.toMatch(/uTime\s*\*[^;]*uWrong/);
    for (const name of ['uCrawl', 'uTrail', 'uFlicker']) expect(SKY_FRAG).toContain(name);
  });

  it('holds the stars still and unstreaked through a lucid hour', () => {
    const { sky, steps } = run(0, 3000);
    expect(most(steps)).toBe(0);
    expect(uniforms(sky).uTrail!.value).toBe(0);
    expect(uniforms(sky).uFlicker!.value).toBe(0);
  });

  it('spins up and down over moments when the mind jolts late in a long night: the pace changes a little a frame, the place never leaps', () => {
    const { sky } = run(0, 3000);
    const fastest = WRONG_STARS.most * (1 + WRONG_STARS.lurch);
    let start = 3000;
    let pace = 0;
    for (const spin of [WRONG_STARS.most, 0.05, WRONG_STARS.most, 0]) { // struck to the bottom, mended, struck again, restored
      const { steps } = run(spin, 4, sky, start);
      start += 4;
      expect(steps[0]!).toBeLessThan(Math.max(pace, spin) * 1.5 / 60 * 0.1 + pace / 60 + 1e-9); // the first frame: barely more than the pace it had
      for (let i = 0; i < steps.length; i++) {
        expect(steps[i]!).toBeLessThanOrEqual(fastest / 60 + 1e-9);
        if (i > 0) expect(Math.abs(steps[i]! - steps[i - 1]!)).toBeLessThan(fastest / 60 / (WRONG_STARS.ease * 60) + 1e-6);
      }
      pace = steps[steps.length - 1]! * 60;
    }
  });

  it('spins faster the lower the mind, and surges only in a wild sky, never backward', () => {
    const turned = (sanity: number) => run(spinAt(sanity), 20).steps.reduce((a, b) => a + b, 0);
    let last = 0;
    for (const sanity of [60, 45, 30, 15, 0]) {
      const turn = turned(sanity);
      expect(turn).toBeGreaterThan(last * 1.8);
      last = turn;
    }
    const slow = run(spinAt(55), 20).steps.slice(300);
    expect(most(slow) / least(slow)).toBeLessThan(1.05); // an uneasy sky turns evenly
    const wild = run(WRONG_STARS.most, 20).steps.slice(300);
    expect(least(wild)).toBeGreaterThan(0);
    expect(most(wild) / least(wild)).toBeGreaterThan(1.3); // and lurches at the last
  });

  it('streaks a fast star by its motion, never longer than the shader taps without a gap', () => {
    const taps = Number(/#define STREAK_TAPS (\d+)/.exec(SKY_FRAG)![1]);
    expect(1 + Math.ceil((WRONG_STARS.streak * 230) / 0.7)).toBeLessThanOrEqual(taps);
    const slow = run(spinAt(60), 10).sky;
    expect(uniforms(slow).uTrail!.value).toBeLessThan(0.003); // under a pixel: a point
    const wild = run(WRONG_STARS.most, 10).sky;
    expect(uniforms(wild).uTrail!.value).toBeCloseTo(WRONG_STARS.streak, 9);
  });
});

describe('the stars gone wrong and the great stars among them (2026-11-29, shaders/skyWrong.ts)', () => {
  const G = GREAT_STARS;

  it('turns them about the pole the night wheels on, as one turn with the hours', () => {
    expect(Math.hypot(...WRONG_AXIS)).toBeCloseTo(1, 9);
    const pole = HOURS.pole.map((x) => x / Math.hypot(...HOURS.pole));
    WRONG_AXIS.forEach((x, i) => expect(x).toBeCloseTo(pole[i]!, 9));
    expect(WRONG_AXIS[1]!).toBeGreaterThan(0.4); // raised well over the horizon: the hub of the spin is in the sky a walker sees...
    expect(WRONG_AXIS[1]!).toBeLessThan(0.8); // ...and not overhead, where every streak low in the sky was a level dash
    expect(SKY_FRAG).toContain('about(k, uTurn - uCrawl)');
    expect(SKY_FRAG).toContain('greatStars(d, uCrawl - uTurn)');
  });

  it('colours them with the three anomaly colours themselves, which the post pass keeps vivid', () => {
    for (const c of Object.values(ANOMALY)) expect(WRONG_GLSL).toContain(`vec3(${c.map((x) => x.toFixed(4)).join(', ')})`);
    expect(SKY_FRAG).toContain('wrongHue(');
    expect(WRONG_STARS.tinted).toBeGreaterThan(0.3);
    expect(WRONG_STARS.tinted).toBeLessThanOrEqual(1);
  });

  it('kindles the first great star at the first unease and the last before the bottom, none in a sound mind', () => {
    expect(G.by + G.kindle).toBeLessThanOrEqual(1);
    expect(SKY_FRAG).toMatch(/if \(seen > 0\.0 && uWrong > 0\.001 && uStars > 0\.001\) col \+= greatStars/);
  });

  it('kindles none in a realm with no stars, and fewer where the sky is thin', () => {
    for (const region of ['kn_yan', 'slumber_stairs']) expect(SKY.regions[region]!.stars, region).toBe(0); // under the earth, and no sky at all: a failing mind hangs no stars there
    expect(WRONG_GLSL).toMatch(/float thick = clamp\(uStars, 1e-4, 1\.0\);/);
    expect(WRONG_GLSL).toMatch(/float chance = hash\(id\) \/ \([\d.]+ \* thick\)/); // a cell's star by the realm's own density
  });

  it('sizes a great star in pixels of the picture, its glint within the rings of the sky a pixel asks', () => {
    expect(G.pixel).toBeCloseTo((RENDER.fovDeg * Math.PI) / 180 / RENDER.height, 3);
    expect(G.pixel * G.glint[1]).toBeLessThanOrEqual(G.cell * (0.22 + 0.5)); // a star is 0.22 of a ring from its edge at the nearest, and the next ring is asked from its nearer half
    expect(Math.exp(-(G.cell * 0.72) / (G.pixel * G.halo[1]))).toBeLessThan(0.01); // and its halo is gone by there
  });

  it('draws a great star no arc in a still sky, a longer one the faster it spins, never past the cells a pixel asks', () => {
    const cols = Number(/#define GREAT_COLS (\d+)/.exec(SKY_FRAG)![1]);
    expect(cols).toBeGreaterThanOrEqual(Math.ceil(G.sweep / G.cell));
    expect(SKY_FRAG).toMatch(/uniform float uSweep;/);
    expect(uniforms(run(0, 60).sky).uSweep!.value).toBe(0);
    expect(uniforms(run(spinAt(60), 10).sky).uSweep!.value).toBeLessThan(1.5 * G.pixel); // an uneasy sky: a point
    const low = uniforms(run(spinAt(25), 10).sky).uSweep!.value as number;
    expect(low).toBeGreaterThan(8 * G.pixel); // a failing one: a tail
    expect(low).toBeLessThan(G.sweep / 4);
    expect(uniforms(run(WRONG_STARS.most, 10).sky).uSweep!.value).toBeCloseTo(G.sweep, 9); // the last: an arc across the sky
    expect(G.shutter).toBeGreaterThan(WRONG_STARS.shutter); // a longer exposure than a small star's streak
  });
});

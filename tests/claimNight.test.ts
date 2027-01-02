import { readdirSync, readFileSync } from 'node:fs';
import { PerspectiveCamera } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { CLAIM_AGAIN, claimRestAt, measureAt, measureOf, NOTES_OF, STARS_KEEP } from '../src/data/claimNights';
import { HELD, NOTES } from '../src/data/claimSong';
import { CLOCK } from '../src/data/tuning';
import { CLAIM_NOW } from '../src/render/claimLook';
import { createClaimNight } from '../src/render/claimNight';
import { createClaimSky } from '../src/render/claimSky';
import { createWorldGame } from '../src/systems/game';
import { claim, outsideStage } from '../src/systems/outsideness';

/** The seconds at which the night stands at a phase. */
const at = (phase: number): number => (phase - CLOCK.start + 1) * CLOCK.night;

createWorldGame(); // the land is planned once, before any one test's time runs
afterEach(() => { CLAIM_NOW.state = null; });

describe('what stays of the thing in the night sky (docs/OUTSIDENESS.md 4.4)', () => {
  it('is not there before it has been seen, nor under a roof, nor early in the night', () => {
    const g = createWorldGame();
    const sky = createClaimSky();
    const night = createClaimNight(g, sky);
    const shown = (phase: number, enclosed = false): number => { night.update(at(phase), enclosed, false, false); return sky.open; };
    expect(shown(0.8)).toBe(0);
    expect(night.comes(at(0.8), 'seal')).toBe(false);
    claim(g);
    expect(shown(0.8)).toBe(1);
    expect(shown(0.8, true)).toBe(0);
    expect(shown(0.4)).toBe(0);
  });

  it('is gone from the nights once the seal has made it stop, and the stars twinkle each as it likes again', () => {
    const g = createWorldGame();
    const sky = createClaimSky();
    const night = createClaimNight(g, sky);
    claim(g);
    night.update(at(0.8), false, false, false);
    expect([sky.open, (sky.uniforms.uClaimKeeps!.value as { x: number }).x]).toEqual([1, STARS_KEEP.share]);
    g.overworld!.ending = 'seal';
    night.update(at(0.8) + 1, false, false, false);
    expect([sky.open, (sky.uniforms.uClaimKeeps!.value as { x: number }).x]).toEqual([0, 0]);
    expect(night.comes(at(0.8) + 2, 'seal')).toBe(false);
  });

  it('is as large as the moon for the rest of the night it was first seen in, and smaller from the next', () => {
    const g = createWorldGame();
    claim(g);
    const night = createClaimNight(g, createClaimSky());
    night.begun(at(0.75));
    night.update(at(0.8), false, false, false);
    expect(CLAIM_NOW.state!.near).toBe(claimRestAt(0.8, outsideStage(g), true)!.near);
    night.update(at(1.2), false, false, false);
    night.update(at(1.8), false, false, false);
    expect(CLAIM_NOW.state!.near).toBe(claimRestAt(0.8, outsideStage(g))!.near);
  });

  it.each(['seal', 'step'] as const)('comes near and goes again, and keeps out of the way while its scene plays (%s)', (what) => {
    const g = createWorldGame();
    claim(g);
    const night = createClaimNight(g, createClaimSky());
    const rest = claimRestAt(0.8, outsideStage(g))!.near;
    const near = (seconds: number, playing = false): number | undefined => { night.update(at(0.8) + seconds, false, playing, false); return CLAIM_NOW.state?.near; };
    expect(night.comes(at(0.8), what)).toBe(true);
    expect(near(CLAIM_AGAIN[what].seconds / 2)).toBeGreaterThan(rest * 0.2);
    expect(near(CLAIM_AGAIN[what].seconds + 1)).toBeCloseTo(rest, 6);
    CLAIM_NOW.state = null;
    expect(near(3, true)).toBeUndefined();
  });

  it('can be called where no star of it stands: then it comes out of its star alone', () => {
    const g = createWorldGame();
    claim(g);
    const sky = createClaimSky();
    const night = createClaimNight(g, sky);
    night.comes(at(0.3), 'seal');
    night.update(at(0.3), false, false, false);
    expect(sky.open).toBe(0);
    night.update(at(0.3) + 6, false, false, false);
    expect(sky.open).toBe(1);
    night.update(at(0.3) + CLAIM_AGAIN.seal.seconds + 1, false, false, false);
    expect(sky.open).toBe(0);
  });

  it('from that night on all the stars keep time, and in no night before it', () => {
    const g = createWorldGame();
    const sky = createClaimSky();
    const night = createClaimNight(g, sky);
    const told = (time: number): { share: number; measure: number } => {
      night.update(time, false, false, false);
      const { x, y } = sky.uniforms.uClaimKeeps!.value as { x: number; y: number };
      return { share: x, measure: y };
    };
    expect(told(at(0.4)).share).toBe(0);
    claim(g);
    for (const phase of [0.35, 0.5, 0.9, 1.4]) expect(told(at(phase)).share, `${phase}`).toBeCloseTo(STARS_KEEP.share, 6); // (at every hour, whether the thing is up or not)

    // in its measure, long and short by turns, over and over; and never with a leap, nor as a flicker: fewer than three times a second it turns from brighter to darker or back
    const course = Array.from({ length: 60 * 40 }, (_, i) => told(at(0.5) + i / 60).measure);
    expect(Math.min(...course)).toBeCloseTo(-1, 2);
    expect(Math.max(...course)).toBeCloseTo(1, 1);
    for (let i = 1; i < course.length; i++) expect(Math.abs(course[i]! - course[i - 1]!)).toBeLessThan(0.18);
    const peaks = course.flatMap((v, i) => (i > 0 && i < course.length - 1 && v > course[i - 1]! && v >= course[i + 1]! ? [i / 60] : []));
    const apart = peaks.slice(1).map((t, i) => (t - peaks[i]!) / STARS_KEEP.beat);
    const k = apart.findIndex((_, i) => HELD.every((beats, j) => Math.abs(apart[(i + j) % apart.length]! - beats) < 0.1));
    expect(k).toBeGreaterThanOrEqual(0);
    for (let i = 0; i < 60; i++) expect(peaks.filter((t) => t >= i * 0.5 && t < i * 0.5 + 1).length * 2).toBeLessThanOrEqual(4);
  });

  it('while it sings the stars keep to its own notes, and are given back to the night without a leap, sung through or driven off', () => {
    for (const driven of [false, true]) {
      const g = createWorldGame();
      claim(g);
      const sky = createClaimSky();
      const night = createClaimNight(g, sky);
      const keeps = sky.uniforms.uClaimKeeps!.value as { x: number; y: number };
      night.update(at(0.8) - 1 / 60, false, false, false);
      night.comes(at(0.8), 'seal');
      let was = { x: keeps.x, y: keeps.y };
      for (let i = 0; i < 60 * 20; i++) {
        const t = i / 60;
        if (driven && i === 60 * 6) night.goes(at(0.8) + t);
        night.update(at(0.8) + t, false, false, false);
        expect(Math.abs(keeps.x - was.x), `${t}`).toBeLessThan(0.05);
        expect(Math.abs(keeps.y * keeps.x - was.y * was.x), `${t}`).toBeLessThan(0.25);
        was = { x: keeps.x, y: keeps.y };
        if (t > 4.5 && t < 6) {
          expect(keeps.x).toBeCloseTo(STARS_KEEP.sings, 1);
          expect(keeps.y).toBeCloseTo(2 * measureOf(NOTES_OF.seal, t) - 1, 1);
        }
      }
      expect(keeps.x).toBeCloseTo(STARS_KEEP.share, 2);
      expect(keeps.y).toBeCloseTo(2 * measureAt(at(0.8) + 20 - 1 / 60) - 1, 1);
    }
    expect(measureOf(NOTES, NOTES[0]!.at - 0.1)).toBe(0); // (nothing before its first note)
  });

  it('is made ready behind the veil of an arrival as soon as it has been seen, once, and never before', async () => {
    const g = createWorldGame();
    const night = createClaimNight(g, createClaimSky());
    let made = 0;
    const pipeline = { prepare: async () => void made++ };
    const camera = new PerspectiveCamera();
    await night.ready(pipeline, camera);
    expect(made).toBe(0);
    claim(g);
    await night.ready(pipeline, camera);
    await night.ready(pipeline, camera);
    expect(made).toBe(1);
  });

  it('is in the demo too, which holds the first hours', () => {
    const rules = readdirSync('tools/demo/rules').map((f) => readFileSync(`tools/demo/rules/${f}`, 'utf8')).join('\n');
    expect(rules).not.toMatch(/claim(Scene|Sky|Night|Look|Body|Lines|Air|Course|Song)/);
  });
});

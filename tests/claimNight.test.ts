import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { claimRestAt } from '../src/data/claimScene';
import { CLOCK } from '../src/data/tuning';
import { createClaimNight } from '../src/render/claimNight';
import { createClaimSky } from '../src/render/claimSky';
import { createWorldGame } from '../src/systems/game';
import { claim } from '../src/systems/outsideness';

/** The seconds at which the night stands at a phase. */
const at = (phase: number): number => (phase - CLOCK.start + 1) * CLOCK.night;

createWorldGame(); // the land is planned once, before any one test's time runs

describe('what stays of the thing in the night sky (docs/OUTSIDENESS.md 4.4)', () => {
  it('is not there before it has been seen, nor under a roof, nor early in the night', () => {
    const g = createWorldGame();
    const sky = createClaimSky();
    const night = createClaimNight(g, sky);
    const shown = (phase: number, enclosed = false): number => { night.update(at(phase), enclosed, false, false); return sky.uniforms.uClaimBud.value.y; };
    expect(shown(0.8)).toBe(0);
    expect(night.open(at(0.8))).toBe(false);
    claim(g);
    expect(shown(0.8)).toBe(1);
    expect(shown(0.8, true)).toBe(0);
    expect(shown(0.4)).toBe(0);
  });

  it('is as large as the moon for the rest of the night it was first seen in, and small from the next', () => {
    const g = createWorldGame();
    claim(g);
    const sky = createClaimSky();
    const night = createClaimNight(g, sky);
    night.begun(at(0.75));
    night.update(at(0.8), false, false, false);
    expect(sky.uniforms.uClaimBud.value.x).toBe(claimRestAt(0.8, 1, true).size);
    night.update(at(1.2), false, false, false);
    night.update(at(1.8), false, false, false);
    expect(sky.uniforms.uClaimBud.value.x).toBe(claimRestAt(0.8, 1).size);
  });

  it('opens for six seconds and closes again, and keeps out of the way while its scene plays', () => {
    const g = createWorldGame();
    claim(g);
    const sky = createClaimSky();
    const night = createClaimNight(g, sky);
    expect(night.open(at(0.8))).toBe(true);
    night.update(at(0.8) + 3, false, false, false);
    expect(sky.open).toBeGreaterThan(0.5);
    night.update(at(0.8) + 7, false, false, false);
    expect(sky.open).toBe(0);
    night.open(at(0.8) + 10);
    night.update(at(0.8) + 13, false, true, false);
    expect(sky.open).toBe(0);
  });

  it('is in the demo too, which holds the first hours', () => {
    const rules = readdirSync('tools/demo/rules').map((f) => readFileSync(`tools/demo/rules/${f}`, 'utf8')).join('\n');
    expect(rules).not.toMatch(/claim(Scene|Sky|Night|Look|March|Dome)/);
  });
});

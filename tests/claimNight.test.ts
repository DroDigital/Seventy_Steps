import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { CLAIM_AGAIN, claimRestAt } from '../src/data/claimNights';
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

  it('is in the demo too, which holds the first hours', () => {
    const rules = readdirSync('tools/demo/rules').map((f) => readFileSync(`tools/demo/rules/${f}`, 'utf8')).join('\n');
    expect(rules).not.toMatch(/claim(Scene|Sky|Night|Look|Body|Lines|Air|Course|Song)/);
  });
});

/** (2026-12-04) A blow struck, then a leap back: Charles le Sorcier dashes the phial in Henri's face and "leapt backward into the black
 * wood" (The Alchemist). The leap begins as the blow ends and is over before the move is. */
import { describe, expect, it } from 'vitest';
import { compileAttack } from '../src/data/attacks';
import { st } from '../src/data/entities/kit';
import type { AttackId } from '../src/data/schema';

describe('the leap back', () => {
  it('moves him back after the blow, never into it', () => {
    const m = compileAttack('charles_splash' as AttackId, st(500, 50, 20, 3, 1, 5), 1.89, 'first');
    const hit = m.hit!.window;
    expect(m.motion?.dir).toBe('back');
    expect(m.motion!.window[0]).toBeGreaterThanOrEqual(hit[1]);
    expect(m.motion!.window[1]).toBeLessThanOrEqual(m.frames);
    expect(m.motion!.distance).toBeGreaterThan(2.5);
  });
});

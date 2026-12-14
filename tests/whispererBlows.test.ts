/**
 * The Whisperer's blows re-staged (Phase 12, decided 10; docs/creature_models/whisperer.md): the needle a pulse from the pointing
 * hand, the scan the lens machine's sweep, the cylinders three words of the speech machine's voice. The numbers stay as they were;
 * who performs each, where it leaves, what it is drawn as, and its line change.
 */

import { describe, expect, it } from 'vitest';
import { BEAM_STYLES } from '../src/data/beamStyles';
import { OWN_SPECS } from '../src/data/bossMoves';
import { SHOTS } from '../src/data/shotForms';

describe("the Whisperer's blows, re-staged", () => {
  it('names who on the body performs each and where it leaves', () => {
    const at = (id: string): [string | undefined, string | undefined] => [OWN_SPECS[id]?.by, OWN_SPECS[id]?.from];
    expect(at('whisperer_buzz')).toEqual(['head', 'mouth']);
    expect(at('whisperer_needle')).toEqual(['hands', 'fingerR']);
    expect(at('whisperer_scan')).toEqual(['table', 'lens']);
    expect(at('whisperer_cylinders')).toEqual(['table', 'speech']);
    expect(at('whisperer_odour')).toEqual(['body', 'seat']);
  });

  it("draws its shots as a voice's ripple and its sweep as the lens's light, not the voice's", () => {
    expect(SHOTS.whisperer.bolt).toBe('ripple');
    expect(BEAM_STYLES.whisperer).toBe('plain');
  });

  it('keeps the numbers and calls nothing a bolt or a ray', () => {
    expect(OWN_SPECS.whisperer_needle).toMatchObject({ windup: 46, bolts: { radius: 0.22 } });
    expect(OWN_SPECS.whisperer_scan).toMatchObject({ windup: 44, active: 54, sweep: { arc: [90, -90], length: 16, width: 0.5 } });
    expect(OWN_SPECS.whisperer_cylinders).toMatchObject({ windup: 50, bolts: { count: 3, spread: 24, speed: 9, radius: 0.4 } });
    for (const id of ['whisperer_needle', 'whisperer_scan', 'whisperer_cylinders']) expect(OWN_SPECS[id]!.tip, id).not.toMatch(/\b(bolts?|ray)\b/i);
  });
});

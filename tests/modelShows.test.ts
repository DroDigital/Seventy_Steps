import { describe, expect, it } from 'vitest';
import { UNSEEN } from '../src/data/creatureFx';
import { bodyShown, fillShown, showBody, showingAt, type Unseen } from '../src/render/models/modelShows';
import { SKIN_PARTS } from '../src/render/shaders/skin';

// A body never seen whole (2026-12-06, the Unnamable): parts 0 (its bulk) and 1 (a horn); the horn is hidden but when a clip shows it.
const body: Unseen = { hidden: [false, true], shows: new Map([['gore', [[1, 4, 10, 20, 30, 1]]], ['fall', [[0, 0, 10, 99, 99, 0.5]]]]), body: UNSEEN.shimmer };
const AT = SKIN_PARTS.at * 4;

describe('a body never seen whole', () => {
  it('brings a showing in and takes it out over its frames', () => {
    const s = body.shows.get('gore')![0];
    expect(showingAt(s, 0)).toBe(0);
    expect(showingAt(s, 7)).toBeCloseTo(0.5);
    expect(showingAt(s, 15)).toBe(1);
    expect(showingAt(s, 25)).toBeCloseTo(0.5);
    expect(showingAt(s, 40)).toBe(0);
  });

  it('never leaves the body more than a shimmer, whatever its look has it at', () => {
    const shown = new Float32Array(2);
    expect(showBody(body, shown, [{ clip: 'idle', frame: 3 }], Infinity, 0)).toBeCloseTo(1 - UNSEEN.shimmer);
    expect(showBody(body, shown, [{ clip: 'gore', frame: 15 }], Infinity, 0)).toBeCloseTo(1 - UNSEEN.shimmer); // as it strikes: still a shimmer
    expect(showBody(body, shown, [{ clip: 'idle', frame: 3 }], Infinity, 1)).toBe(1); // gone wholly: gone
  });

  it('shows a part only while a clip shows it, the act laid over what plays counted too, and eases it', () => {
    const shown = new Float32Array(2);
    showBody(body, shown, [{ clip: 'idle', frame: 3 }, null], Infinity, 0.8);
    expect([...shown]).toEqual([0, 0]);
    showBody(body, shown, [{ clip: 'idle', frame: 3 }, { clip: 'gore', frame: 15 }], Infinity, 0.8);
    expect(shown[1]).toBe(1);
    showBody(body, shown, [{ clip: 'idle', frame: 3 }], 1 / 60, 0.8);
    expect(shown[1]).toBeCloseTo(1 - UNSEEN.ease / 60);
  });

  it('writes each part its own opacity below zero, and leaves a cut part cut', () => {
    const rows = new Float32Array(AT + 8);
    fillShown(body, new Float32Array([0, 0]), 1, rows, 0);
    expect(rows[AT]).toBe(0); // the bulk: as the body's shimmer has it
    expect(rows[AT + 1]).toBe(-1); // the horn: not drawn
    fillShown(body, new Float32Array([0.5, 1]), 1, rows, 0);
    expect(rows[AT]).toBeCloseTo(-1.5);
    expect(rows[AT + 1]).toBe(-2); // the horn, plain
    rows[AT + 1] = 3; // cut at joint 3 (modelGore.ts)
    fillShown(body, new Float32Array([0, 1]), 1, rows, 0);
    expect(rows[AT + 1]).toBe(3);
  });

  it('is plainer in the light of the oil of Ibn Ghazi, and the Unnamable still never whole', () => {
    const shown = new Float32Array(2), rows = new Float32Array(AT + 8);
    expect(bodyShown(body)).toBe(UNSEEN.shimmer);
    expect(bodyShown(body, 1)).toBeCloseTo(UNSEEN.shimmer + UNSEEN.bared);
    expect(bodyShown(body, 1)).toBeLessThan(0.6);
    expect(showBody(body, shown, [{ clip: 'idle', frame: 3 }], Infinity, 0, 1)).toBeCloseTo(1 - UNSEEN.shimmer - UNSEEN.bared);
    fillShown(body, new Float32Array([0.3, 0]), 1, rows, 0, 1);
    expect(rows[AT]).toBeCloseTo(-1 - UNSEEN.shimmer - UNSEEN.bared); // a part shown is never less plain than the rest
    expect(rows[AT + 1]).toBe(-1); // and what is hidden stays so
    const polyp: Unseen = { ...body, body: 0.52 };
    expect(bodyShown(polyp, 1)).toBeGreaterThan(0.8);
    expect(bodyShown({ ...body, body: 1 }, 1)).toBe(1);
  });

  it('draws a body whole that says so (the Haunter: only its eye hidden), and still hides what is hidden', () => {
    const blur: Unseen = { hidden: [false, true], shows: new Map([['stoop', [[1, 8, 16, 50, 70, 1]]]]), body: 1 };
    const shown = new Float32Array(2);
    expect(showBody(blur, shown, [{ clip: 'idle', frame: 3 }], Infinity, 0)).toBe(0);
    expect(showBody(blur, shown, [{ clip: 'idle', frame: 3 }], Infinity, 0.4)).toBeCloseTo(0.4); // its look's own fade stands
    const rows = new Float32Array(AT + 8);
    fillShown(blur, shown, 1, rows, 0);
    expect(rows[AT]).toBe(0); // the blur: as its row has it
    expect(rows[AT + 1]).toBe(-1); // the eye: shut
    showBody(blur, shown, [{ clip: 'stoop', frame: 30 }], Infinity, 0);
    fillShown(blur, shown, 1, rows, 0);
    expect(rows[AT + 1]).toBe(-2); // open on the wind-up
  });

  it('draws nothing of a body in a lapse of its clip, and all it would have after it', () => {
    const polyp: Unseen = { hidden: [false, true], body: 0.7, shows: new Map([['arrive', [[0, 0, 0, 99, 99, 1]]]]), lapses: new Map([['arrive', [[10, 12, 20, 24]]]]) };
    const shown = new Float32Array(2), at = (frame: number): number => showBody(polyp, shown, [{ clip: 'arrive', frame }], Infinity, 0);
    expect(at(5)).toBeCloseTo(0.3);
    expect(at(15)).toBe(1);
    expect(shown[0]).toBe(0); // (its parts with it)
    expect(at(22)).toBeCloseTo(1 - 0.7 * 0.5);
    expect(at(40)).toBeCloseTo(0.3);
    expect(shown[0]).toBe(1);
    expect(showBody(polyp, shown, [{ clip: 'idle', frame: 15 }], Infinity, 0)).toBeCloseTo(0.3); // no other clip's
  });
});

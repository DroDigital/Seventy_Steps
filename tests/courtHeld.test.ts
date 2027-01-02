// The held answer at the Court, and the key that is only tried (2026-12-29; docs/OUTSIDENESS.md 9.2, 9.5): what is seen, what is heard, and that
// both are the tale's.
import { describe, expect, it } from 'vitest';
import { FORMULA, KEY_TRIAL, keyTurn } from '../src/data/finale';
import { HELD_COUNT, strokeAt, strokesBy } from '../src/data/held';
import { ROADS } from '../src/data/roads';
import { asksOf } from '../src/data/asks';
import { stoodKey } from '../src/data/outsideKeys';
import { placePerson } from '../src/data/placePeople';
import { createHeldAudio, heldNote, HELD_NOTES } from '../src/render/audio/heldAudio';
import type { Sound } from '../src/data/sounds';
import { readAloud } from '../src/systems/courtTalk';
import { createWorldGame } from '../src/systems/game';
import { remeasure } from '../src/systems/outsideness';
import { standing } from '../src/systems/roads';
import { makeReady } from '../src/systems/roadLever';
import { heldNames, plainness } from '../src/ui/heldWords';

describe('the words that shut a gate', () => {
  it("stand as they stand on Charles Ward's leaf, line for line", () => {
    const flat = (s: string): string => s.replace(/\s+/g, ' ').toUpperCase();
    const everything = flat(JSON.stringify([placePerson('ward'), asksOf('ward'), asksOf('willett')]).replace(/\\n/g, ' '));
    for (const line of FORMULA) expect(everything, line).toContain(flat(line));
    let at = -1;
    for (const line of FORMULA) {
      const next = everything.indexOf(flat(line), at + 1);
      expect(next, `${line}: in its order`).toBeGreaterThan(at);
      at = next;
    }
  });

  it('each line comes and goes, and the last stays', () => {
    for (const last of [false, true]) {
      expect(plainness(0, last)).toBe(0);
      expect(plainness(0.5, last)).toBe(1);
      expect(plainness(1, last)).toBe(last ? 1 : 0);
    }
  });
});

describe('what the road was made of', () => {
  it('comes a stroke at a time: none at the first touch, all before the hold is over', () => {
    for (const of of Object.values(HELD_COUNT)) {
      expect(strokesBy(0, of)).toBe(0);
      expect(strokesBy(1, of)).toBe(of);
      for (let k = 0; k < of; k++) expect([strokesBy(strokeAt(k, of) - 0.001, of), strokesBy(strokeAt(k, of), of)]).toEqual([k, k + 1]);
      expect(strokeAt(of - 1, of)).toBeLessThan(0.95);
    }
    expect(HELD_COUNT.turnings).toBe(ROADS.turnings + 1);
    expect(HELD_COUNT.voices).toBe(ROADS.voices);
  });

  it('is seven people by their names, nobody twice', () => {
    const g = createWorldGame();
    makeReady(g, 'seal');
    const names = heldNames(g);
    expect(names).toHaveLength(7);
    expect(new Set(names).size).toBe(7);
    for (const n of names) expect(n).toMatch(/\s|\w{4}/);
  });

  it('is heard by the same rule: a note to a stroke, and from the first again when a hand lets go', () => {
    const g = createWorldGame();
    const heard: string[] = [];
    createHeldAudio(g, (key) => (heard.push(key), true));
    const hold = (what: 'voices' | 'turnings', until: number): void => {
      for (let i = 0; i <= until * 180; i++) g.events.emit('Holding', { what, share: i / 180 });
    };
    hold('voices', 1);
    expect(heard).toEqual(Array.from({ length: 7 }, () => 'held:voices'));
    g.events.emit('Holding', { what: 'voices', share: null });
    heard.length = 0;
    hold('voices', 0.2);
    expect(heard).toHaveLength(strokesBy(0.2, 7));
    g.events.emit('Holding', { what: 'voices', share: null });
    heard.length = 0;
    hold('turnings', 1);
    expect(heard).toHaveLength(9);
    for (const what of ['voices', 'turnings', 'names'] as const) expect(HELD_NOTES[what]).toHaveLength(HELD_COUNT[what]);
  });
});

describe('the names that are read to the tall man', () => { // (2027-01-02; docs/OUTSIDENESS.md 9.4)
  it('are everybody one stood by; as many low notes as names, nine at the most, and the last is always the lowest', () => {
    for (const many of [false, true]) {
      const g = createWorldGame();
      if (many) makeReady(g, 'seal');
      else g.overworld!.told.add(stoodKey('elwood'));
      remeasure(g);
      const n = readAloud(g).length;
      expect(n).toBe(many ? standing(g).length : 1);
      const heard: Sound[] = [];
      createHeldAudio(g, (_, sound) => (heard.push(sound), true));
      for (let i = 0; i <= 180; i++) g.events.emit('Holding', { what: 'names', share: i / 180 });
      expect(heard).toHaveLength(Math.min(9, n));
      expect(heard.at(-1)).toEqual(heldNote(Math.min(...HELD_NOTES.names), true));
    }
  });
});

describe('the key tried', () => {
  it('goes as far as it will and no farther, stands there, and hangs again as it hung', () => {
    const turn = Array.from({ length: 90 }, (_, i) => keyTurn(i / 60));
    expect(Math.max(...turn)).toBeLessThanOrEqual(KEY_TRIAL.degrees + 2);
    expect(keyTurn(KEY_TRIAL.stop)).toBeCloseTo(KEY_TRIAL.degrees, 0);
    expect(keyTurn(KEY_TRIAL.over)).toBe(0);
    expect(keyTurn(0)).toBe(0);
    for (let i = 1; i < turn.length; i++) expect(Math.abs(turn[i]! - turn[i - 1]!), `frame ${i}`).toBeLessThan(6); // no jump
  });
});

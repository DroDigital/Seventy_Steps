/** What a blow warns of on the ground (docs/FX_FIDELITY.md; data/warnings.ts, render/keptWarnings.ts): nothing that its body shows, and every one closing on the same clock. */

import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/core/geom';
import type { MoveDef } from '../src/data/moves';
import { TIPS } from '../src/data/deathLines';
import { LANGS } from '../src/data/lang';
import { ENTITIES } from '../src/data/registry';
import { CLOSE, closed, litOf, WARN, warningsOf } from '../src/data/warnings';
import { lookOf } from '../src/render/attackLook';
import type { Decals } from '../src/render/decals';
import { keptWarnings } from '../src/render/keptWarnings';
import { toCombatant } from '../src/systems/creatures';
import type { Game } from '../src/systems/components';

const blowsOf = (id: string): Readonly<Record<string, MoveDef>> => toCombatant(ENTITIES.find((e) => e.id === id)!).moves;
const every = ENTITIES.filter((e) => e.tier).flatMap((e) => Object.entries(toCombatant(e).moves).map(([name, def]) => ({ at: `${e.id}/${name}`, def, moves: toCombatant(e).moves })));

describe('the warnings a blow keeps', () => {
  it('are none where a body strikes, throws straight, charges or sends a wave', () => {
    for (const { at, def } of every) {
      if (def.marks || def.pool || def.pull || def.effect || def.sanity || def.volley?.lob || def.sweep?.heart) continue;
      expect(warningsOf(def), at).toEqual([]);
    }
  });
  it('stand for the ground that opens, what is lobbed, what draws in, and what strikes the mind', () => {
    for (const { at, def } of every) {
      const kinds = warningsOf(def).map((w) => w.kind);
      if (def.marks) expect(kinds, at).toContain('marks');
      if (def.volley?.lob) expect(kinds, at).toContain('lob');
      if (def.pull) expect(kinds, at).toContain('pull');
      if (def.sanity && !def.sanity.sight) expect(kinds, at).toContain('mind');
      for (const w of warningsOf(def)) expect(w.lands, at).toBeGreaterThan(0);
    }
  });
  it('leave Father Dagon only his voice', () => {
    const warned = Object.entries(blowsOf('father_dagon')).filter(([, def]) => warningsOf(def).length);
    expect(warned.map(([name, def]) => [name, warningsOf(def).map((w) => w.kind)])).toEqual([['dagon_bellow', ['mind']]]);
  });
});

describe('what a player is told of the warnings', () => {
  const gone = /crimson|flare|purpur|aufblitz|carmes|destello|cramoisi|éclat/i; // (a grab's flare, drawn until the effects were reworked: docs/FX_FIDELITY.md)
  it('is what is drawn: no flare before a grab, in any language', () => {
    for (const { id, table } of LANGS) expect((table as Record<string, string>)['hint.grab'], id).not.toMatch(gone);
    expect(TIPS.grab).not.toMatch(gone);
  });
  it('sends them to the horror\'s body first, and to the ground for what a body cannot show', () => {
    const words: Record<string, readonly [body: RegExp, ground: RegExp]> = { en: [/body/, /ground/], de: [/Körper/, /Boden/], fr: [/corps/, /sol/], es: [/cuerpo/, /suelo/] };
    for (const { id, table } of LANGS) {
      const line = (table as Record<string, string>)['hint.boss'];
      expect(line.search(words[id][0]), id).toBeGreaterThanOrEqual(0);
      expect(line.search(words[id][1]), id).toBeGreaterThan(line.search(words[id][0]));
    }
  });
});

describe('the clock of a warning', () => {
  it('is the same for its last frames however long it was held', () => {
    for (let left = CLOSE; left >= 0; left--) {
      expect(litOf(60 - left, left)).toBe(litOf(200 - left, left));
      expect(closed(left)).toBeGreaterThanOrEqual(closed(left + 1));
    }
    expect(closed(CLOSE)).toBe(0);
    expect(closed(CLOSE + 60)).toBe(0);
    expect(closed(0)).toBe(1);
    expect(litOf(100, CLOSE + 30)).toBeCloseTo(WARN.waits);
    expect(litOf(100, 0)).toBe(WARN.lands);
  });

  /** What a warning draws `left` frames before it lands, for a pulse of dread wound up over `windup` frames. */
  const drawn = (windup: number, left: number): unknown[] => {
    const calls: unknown[] = [];
    const note = (kind: string) => (...args: unknown[]): void => void calls.push([kind, ...args]);
    const decals = { ring: note('ring'), disc: note('disc'), lane: note('lane'), swirl: note('swirl') } as unknown as Decals;
    const at: V3 = { x: 0, y: 0, z: 0 };
    const bellow = blowsOf('father_dagon').dagon_bellow;
    const def: MoveDef = { ...bellow, sanity: { ...bellow.sanity!, window: [windup, windup + 26] } };
    keptWarnings({} as Game, 1, def, undefined, windup - left, { at, yaw: 0, body: 3, quarry: { x: 0, y: 0, z: 8 } }, lookOf('father_dagon'), decals);
    return calls;
  };
  it('draws its whole reach from the first, and the same last frames for a slow voice and a quick one', () => {
    for (let left = CLOSE; left > 0; left -= 3) expect(drawn(46, left)).toEqual(drawn(140, left));
    const [first] = drawn(140, 120) as [string, number, number, number, number][];
    expect(first![4]).toBeCloseTo(3 + blowsOf('father_dagon').dagon_bellow.sanity!.range); // the ring at the end of its reach
    expect(drawn(140, 120)).toHaveLength(1); // held: nothing closes yet
    expect(drawn(140, 5).length).toBeGreaterThan(1);
    const edge = drawn(140, CLOSE - 1)[1] as [string, number, number, number, number];
    expect(edge[4]).toBeLessThan(15); // (his voice carries eighty metres: its edge starts from just behind who hears it, eight off)
    expect(edge[4]).toBeGreaterThan(8);
    expect(drawn(140, 0)).toEqual([]); // and gone as it lands: what follows is the thing itself
  });
});

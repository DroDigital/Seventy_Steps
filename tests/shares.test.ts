/** The tests divided between GitHub's machines (shares.ts; .github/workflows/creature-art.yml): none left out, none run twice, and none of the machines kept much longer than the others. */

import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LATER, SHORT, WHOLE } from './bands';
import { longestFirst, secondsOf, sharesOf } from './shares';

const files = globSync('tests/*.test.ts').map((f) => f.replaceAll('\\', '/'));
const workflow = readFileSync('.github/workflows/creature-art.yml', 'utf8');
const machines = [...workflow.match(/share: \[([\d, ]+)\]/)![1]!.matchAll(/\d+/g)].map(Number);

describe('the tests, shared out', () => {
  it('are each run by one machine and no more, however many there are', () => {
    for (const count of [1, 2, 5, machines.length]) {
      const shares = sharesOf(files, count);
      expect(shares).toHaveLength(count);
      expect(shares.flat().sort()).toEqual([...files].sort());
    }
  });

  it('are shared alike whatever order they are found in, for each machine finds them for itself', () => {
    expect(sharesOf([...files].reverse(), machines.length)).toEqual(sharesOf(files, machines.length));
  });

  it('are asked for by GitHub in as many shares as it has machines', () => {
    expect(machines).toEqual(machines.map((_, i) => i + 1));
    expect(workflow).toContain(`--shard=\${{ matrix.share }}/${machines.length}`);
  });

  it('keep no machine much longer than another', () => {
    const seconds = sharesOf(files, machines.length).map((share) => share.reduce((n, f) => n + secondsOf(f), 0));
    expect(Math.max(...seconds) / Math.min(...seconds)).toBeLessThan(1.1);
  });

  it('begin with the longest', () => {
    const order = longestFirst(files).map(secondsOf);
    expect(order).toEqual([...order].sort((a, b) => b - a));
  });
});

describe("the horrors' fights, parted among files (bandAudit.ts)", () => {
  const asked = globSync('tests/bands*.test.ts').flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/^(audit\w+)\('(\w+)'(?:, \[([^\]]*)\])?\);$/gm)].map(([, what, band, of]) => ({ what, band, of: of?.match(/\w+/g) ?? [] })));
  const askedOf = (what: string, band: string): string[] => asked.filter((a) => a.what === what && a.band === band).flatMap((a) => a.of).sort();

  it('are fought by every one of the players, in every band', () => {
    for (const [band, { standing }] of Object.entries(WHOLE)) expect(askedOf('auditBand', band), band).toEqual(Object.keys(standing).sort());
  });

  it('are fought on every one of the later journeys, in every band, and too early wherever a figure is set for it', () => {
    for (const band of Object.keys(WHOLE)) expect(askedOf('auditLater', band), band).toEqual(Object.keys(LATER).sort());
    expect(asked.filter((a) => a.what === 'auditEarly').map((a) => a.band).sort()).toEqual(Object.keys(SHORT).sort());
  });
});

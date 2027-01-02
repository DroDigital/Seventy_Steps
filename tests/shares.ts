/**
 * In what order the tests run, and which of several machines runs which (2026-12-30, asked: the check on GitHub "always takes forever"). Both go by how
 * long each file was last seen to take (tests/times.json, written by tools/test_times.mjs). Vitest left to itself begins with the largest files, and the
 * longest of all, a band's fights (bandsMiddle.test.ts), is three lines long: it began last, and ran on alone when all the others were done. Its shares
 * (`--shard`) are of as many files each, whatever they take. No file should be long by itself, for GitHub's machines are not alike: a poor one fights
 * three times as slowly as a good one, and the whole check waits for it.
 */

import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BaseSequencer, type TestSpecification } from 'vitest/node';

/** Seconds each of the longer files takes; one that is not named takes `REST`. A figure gone stale makes the shares uneven and nothing worse. */
const TIMES = JSON.parse(readFileSync(fileURLToPath(new URL('./times.json', import.meta.url)), 'utf8')) as Readonly<Record<string, number>>;
const REST = 1.5;
const BEGIN = 1.5; // seconds a file takes before its first test: what it imports

export const secondsOf = (file: string): number => BEGIN + (TIMES[file] ?? REST);

/** The longest first; those that take as long by name, so that every machine has them in one order. */
export const longestFirst = (files: readonly string[]): string[] => [...files].sort((a, b) => secondsOf(b) - secondsOf(a) || (a < b ? -1 : a > b ? 1 : 0));

/** `files` dealt out in `count` shares that take about as long: each, the longest first, to whichever has least to do. Every file is in one of them and no more. */
export function sharesOf(files: readonly string[], count: number): string[][] {
  const shares = Array.from({ length: count }, () => ({ files: [] as string[], seconds: 0 }));
  for (const file of longestFirst(files)) {
    const least = shares.reduce((a, b) => (b.seconds < a.seconds ? b : a));
    least.files.push(file);
    least.seconds += secondsOf(file);
  }
  return shares.map((s) => s.files);
}

/** Vitest's own order and shares, put aside for these (vitest.config.ts). */
export class ByTime extends BaseSequencer {
  private readonly nameOf = (spec: TestSpecification): string => relative(this.ctx.config.root, spec.moduleId).replaceAll('\\', '/');

  override async shard(specs: TestSpecification[]): Promise<TestSpecification[]> {
    const { index, count } = this.ctx.config.shard!;
    const mine = new Set(sharesOf(specs.map(this.nameOf), count)[index - 1]);
    return specs.filter((s) => mine.has(this.nameOf(s)));
  }

  override async sort(specs: TestSpecification[]): Promise<TestSpecification[]> {
    const place = new Map(longestFirst(specs.map(this.nameOf)).map((file, i) => [file, i]));
    return [...specs].sort((a, b) => place.get(this.nameOf(a))! - place.get(this.nameOf(b))!);
  }
}

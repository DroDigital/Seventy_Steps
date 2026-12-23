/**
 * No lesser thing of a set stands in another (2026-12-22; "windows are clipping into furniture": the same fault between the pieces of a
 * hall's set). Only a set's solid pieces kept a pace from one another: what is walked over, and the models once walked through, were laid
 * wherever their dice fell, so bottles stood in a stack of casks, folios lay through a bench's legs and a chandelier hung in a column.
 */

import { describe, expect, it } from 'vitest';
import { grown, meets } from '../src/world/standClear';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';

const name = (p: Prop): string => p.set?.id ?? p.kind;

/** Pairs of a place's own things that stand in one another, but what grows among what grows. */
function pairs(props: readonly Prop[]): string[] {
  const out: string[] = [];
  props.forEach((a, i) => props.slice(i + 1).forEach((b) => {
    if (Math.hypot(a.x - b.x, a.z - b.z) < Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d) && meets(a, b) && !(grown(a) && grown(b))) out.push(`${name(a)} in ${name(b)}`);
  }));
  return out;
}

describe('a set’s things stand clear of one another', () => {
  const { dungeons } = worldLayout();
  it('in every hall and room of every dungeon', () => {
    const bad: string[] = [];
    for (const d of dungeons) for (const r of d.layout.rooms) {
      const own = d.decor.filter((p) => Math.abs(p.x - r.x) <= r.half && Math.abs(p.z - r.z) <= r.half);
      bad.push(...pairs(own).map((s) => `${d.layout.def.id}/${r.def.id}: ${s}`));
    }
    expect(bad).toEqual([]);
  });
});

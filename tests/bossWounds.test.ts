/**
 * How a great adversary takes a wound (docs/BOSS_MOTION.md; 2026-12-27, the author: "make every boss react physically and anatomically
 * in their own fitting correct best way and on different body parts differently"): each has an answer of its own, each part of it is
 * answered otherwise than the others, the place that was struck is moved, it is over in its own time, and it never spoils a blow.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import { MODELS } from '../src/render/models/modelSwitch';
import { livingPlayer } from '../src/render/models/modelLiving';
import { ADVERSARIES, apart, blowOn, living, type Living, type Tick } from './lifeRig';
import { modelOf } from './modelRig';

const BODIES = [...ADVERSARIES, 'curwen_pit_thing'].sort();
const BEFORE = 30; // ticks it stands before it is struck
const LOOKED = [5, 9, 14]; // ticks after the blow, of a man's: where two answers are held against each other
const WHOLE = new Set(['brown_jenkin']); // smaller than the blow: whatever is struck of it, all of it goes

interface Place { of: string; bone: number; bones: readonly number[] }

/** A place on each part of the body that answers for itself, by its region and its side, and the bones of that part. */
function places(l: Living): Place[] {
  const out = new Map<string, Place>();
  for (const part of l.model.parts) {
    if (!part.capsules.length) continue;
    const [bone] = part.capsules[0];
    const { of, side } = l.regions[bone];
    const key = `${of}${side > 0 ? ' left' : side < 0 ? ' right' : ''}`;
    if (!out.has(key)) out.set(key, { of: key, bone, bones: [...new Set([...part.bones, ...part.capsules.map((c) => c[0])])] });
  }
  return [...out.values()];
}

const slower = (l: Living): number => Math.max(1, Math.sqrt(l.model.height / 1.8));

function struck(id: string, bone: number | null, ticks: number): Tick[] {
  const l = living(id);
  const stood = l.play(BEFORE);
  if (bone !== null) {
    l.player.hurt('front', 1 + BEFORE / 60);
    l.player.wound!(blowOn(l, stood[BEFORE - 1], bone));
  }
  return l.play(ticks);
}

/** How unlike each other two answers are, at the moment they are most: 0 the same, 1 about nothing alike. What only hangs from it is left out: that swings whatever is struck. */
function unlike(l: Living, own: readonly number[], a: readonly Tick[], b: readonly Tick[], calm: readonly Tick[]): number {
  return Math.max(...LOOKED.map((k) => {
    const at = Math.round(k * slower(l));
    let [parted, size] = [0, 0];
    for (const bone of own) for (let c = 0; c < 3; c++) {
      const i = bone * 3 + c;
      const [x, y] = [a[at].p[i] - calm[at].p[i], b[at].p[i] - calm[at].p[i]];
      parted += (x - y) ** 2;
      size += x * x + y * y;
    }
    return Math.sqrt(parted / (size || 1));
  }));
}

describe('a wound', () => {
  it('is answered by every great adversary in a way of its own', () => {
    expect(BODIES.filter((id) => !motionOf(id)?.hurt)).toEqual([]);
    const said = BODIES.map((id) => JSON.stringify(motionOf(id)!.hurt, (_, v: unknown) => (v instanceof RegExp ? String(v) : v)));
    expect(new Set(said).size).toBe(BODIES.length);
  });

  it.each(BODIES)('moves the part of %s it lands on, and each part otherwise', (id) => {
    const l = living(id);
    const long = Math.round(LOOKED[2] * slower(l)) + 10;
    const calm = struck(id, null, long);
    const all = l.model.bones.map((_, b) => b);
    const loose = new Set([...l.model.chains.flatMap((c) => [...c.bones]), ...l.model.drapes.flatMap((d) => d.columns.flat())]);
    const own = all.filter((b) => !loose.has(b));
    const answers = places(l).map(({ of, bone, bones }) => {
      const out = struck(id, bone, long);
      expect(out.every((t) => t.p.every(Number.isFinite) && t.q.every(Number.isFinite)), of).toBe(true);
      const near = l.motion.hurt!.dent ? all : bones; // (flesh with no bone in it goes in and round where it is struck)
      const gone = Math.max(...near.map((b) => Math.max(...out.map((t, k) => apart(l.model, t, calm[k], b)))));
      expect(gone, `${of}: so much of its height what was struck is moved`).toBeGreaterThan(0.012);
      expect(gone, of).toBeLessThan(WHOLE.has(id) ? 3 : 2);
      return { of, out };
    });
    if (WHOLE.has(id)) return;
    answers.forEach((a, i) => answers.slice(i + 1).forEach((b) => {
      expect(unlike(l, own, a.out, b.out, calm), `${a.of} against ${b.of}`).toBeGreaterThan(0.1);
    }));
  });

  it('is nothing to one whose life is off, and to a creature that is no great adversary', () => {
    expect(livingPlayer(modelOf('the_hound'), 1.32, 0.3).wound).toBeDefined();
    MODELS.life = false;
    expect(livingPlayer(modelOf('the_hound'), 1.32, 0.3).wound).toBeUndefined();
    MODELS.life = true;
    expect(livingPlayer(modelOf('ghoul'), 1.7, 0.3).wound).toBeUndefined();
  });
});

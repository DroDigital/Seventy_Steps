/**
 * How a wound begins (docs/BOSS_MOTION.md, "A wound"; 2027-01-02, seven judges of nearly every great adversary: "the first six to twelve
 * frames show nothing ... a hit reads as a remembered pain and not as an impact"). What the blade landed on is off in the very next
 * picture, the way it drove, and has gone far enough to be seen within four; the fight's own pause finds it there and not on its way
 * there; it is let go without a jerk; the trunk of a giant does not jump for a cut in the arm; a foot is knocked from under it and set
 * down again; and a blow of its own, struck in the midst of it, still goes where it was going.
 */
import { describe, expect, it } from 'vitest';
import { JOLT } from '../src/data/motion/woundTuning';
import { createJolts, jolt, joltAt, joltedBy, stepJolts } from '../src/render/models/life/jolt';
import type { Variant } from '../src/data/registry';
import type { PlayInput } from '../src/render/models/modelPlayer';
import { attacksOf, resolveCreature, toCombatant } from '../src/systems/creatures';
import { ADVERSARIES, blowOn, living, type Living, type Tick } from './lifeRig';

const BODIES = [...ADVERSARIES, 'curwen_pit_thing'].sort();
const BEFORE = 30; // ticks it stands before it is struck
const TICK = 1 / 60;
const PAUSE = 3; // ticks the fight stops for, at a plain blow (systems/combat.ts)
const GIANT = 8; // metres
const SEEN = { least: [0.7, 2.5], most: [4, 7] } as const; // lines of the picture that the very place has gone, two pictures after the blow and four: any part of it, and most of them

/** What is not flesh, or not to be seen: the window's cloth on its rod and its leaves on their hinges, a lamp that is put away, a cloak whose wearer is struck instead. */
const UNSEEN: Readonly<Record<string, RegExp>> = { zann_window_thing: /^(curtain|casement|shutter)/, high_priest_eldritch: /^lamp$/, edward_hutchinson: /^cloak$/ };

/** How many of the picture's lines (640 by 360) a metre of it is, from where the investigator stands to strike it. */
const lines = (height: number): number => 311.8 / (5 + 0.7 * height);

/** Where the place `at`, metres about the body's axes as bone `b` was in `a`, is once that bone is as in `c`. */
function rides(a: Tick, c: Tick, b: number, at: readonly [number, number, number]): [number, number, number] {
  const [o, n] = [b * 4, b * 3];
  const spun = (q: readonly number[], v: readonly number[]): number[] => {
    const [x, y, z, w] = q;
    const [cx, cy, cz] = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]];
    return [v[0] + 2 * (w * cx + y * cz - z * cy), v[1] + 2 * (w * cy + z * cx - x * cz), v[2] + 2 * (w * cz + x * cy - y * cx)];
  };
  const own = spun([-a.q[o], -a.q[o + 1], -a.q[o + 2], a.q[o + 3]], [0, 1, 2].map((k) => at[k] - a.p[n + k]));
  const now = spun([...c.q.subarray(o, o + 4)], own);
  return [now[0] + c.p[n], now[1] + c.p[n + 1], now[2] + c.p[n + 2]];
}

/** One place on every part of it that is drawn. */
const spots = (l: Living): { of: string; part: string; bone: number; bones: readonly number[] }[] =>
  l.model.parts.flatMap((part) => (part.capsules.length ? [{ of: l.regions[part.capsules[0][0]].of, part: part.name, bone: part.capsules[0][0], bones: [...new Set([...part.bones, ...part.capsules.map((c) => c[0])])] }] : []));

/** It stands, is struck on `bone` (or not), and goes on for so many ticks; and where the blow was. */
function struck(id: string, bone: number | null, ticks: number, heavy = false): { l: Living; was: Tick; out: Tick[]; at: readonly [number, number, number] } {
  const l = living(id);
  const was = l.play(BEFORE)[BEFORE - 1];
  let at: readonly [number, number, number] = [0, 0, 0];
  if (bone !== null) {
    const w = blowOn(l, was, bone, [0, 1], heavy);
    at = w.at;
    l.player.wound!(w);
  }
  return { l, was, out: l.play(ticks), at };
}

const median = (v: readonly number[]): number => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const gap = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('the onset of a wound', () => {
  it.each(BODIES)('is seen in the picture after the blow, and hangs in the pause, wherever %s is struck', (id) => {
    const calm = struck(id, null, 6);
    const { model, rig } = calm.l;
    const px = lines(model.height);
    const chest = Math.max(0, rig.chest) * 3;
    const all = spots(calm.l).filter(({ part }) => !UNSEEN[id]?.test(part)).map(({ of, part, bone }) => {
      const { was, out, at } = struck(id, bone, 6);
      const gone = out.map((t, k) => gap(rides(was, t, bone, at), rides(was, calm.out[k], bone, at)) * px);
      return { of, part, gone, trunk: gap([...out[3].p.subarray(chest, chest + 3)], [...calm.out[3].p.subarray(chest, chest + 3)]) / model.height };
    });
    const few = all.filter(({ gone }) => gone[1] < SEEN.least[0] || gone[3] < SEEN.least[1]);
    expect(few.map(({ part, gone }) => `${part} ${gone.slice(0, 4).map((v) => v.toFixed(1)).join(' ')}`), `${id}: these hardly answer at once`).toEqual([]);
    expect(median(all.map(({ gone }) => gone[1])), `${id}, two pictures on`).toBeGreaterThan(SEEN.most[0]);
    expect(median(all.map(({ gone }) => gone[3])), `${id}, four pictures on`).toBeGreaterThan(SEEN.most[1]);
    expect(median(all.map(({ gone }) => gone[PAUSE - 1] / Math.max(...gone))), `${id}, as the fight stops`).toBeGreaterThan(0.55);
    if (model.height < GIANT) return;
    for (const { of, part, trunk } of all) if (of === 'arm' || of === 'leg' || of === 'tail' || of === 'wing') expect(trunk, `${id}: its trunk, for a cut in its ${part}`).toBeLessThan(0.035);
  }, 120_000);

  it.each(BODIES)('does not unmake a blow of its own that %s is in the midst of', (id) => {
    const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
    const def = resolveCreature(base!, form as Variant | undefined) ?? null;
    if (!def) return;
    const { moves } = toCombatant(def);
    const name = attacksOf(def).find((n) => (moves[n]!.hit?.window[0] ?? 0) > 12);
    if (!name) return;
    const { frames, hit } = moves[name]!;
    const strikes = hit!.window[0];
    const blow = (from: number) => (f: number): Partial<PlayInput> => ({ kind: 'attack', move: name, frame: from + f, frames, window: hit!.window });
    const [hurt, calm] = [true, false].map((wounds) => {
      const l = living(id);
      l.play(BEFORE);
      const was = l.play(strikes - 4, blow(0)).at(-1)!;
      if (wounds) l.player.wound!(blowOn(l, was, Math.max(0, l.rig.chest)));
      return { l, now: l.play(5, blow(strikes - 4)).at(-1)! };
    });
    let [far, where] = [0, ''];
    hurt.l.model.bones.forEach((b, i) => {
      const off = gap([...hurt.now.p.subarray(i * 3, i * 3 + 3)], [...calm.now.p.subarray(i * 3, i * 3 + 3)]) / hurt.l.model.height;
      if (off > far) [far, where] = [off, b.name];
    });
    expect(far, `${id}: its ${where} as its ${name} lands`).toBeLessThan(Math.max(0.08, 0.06 / hurt.l.model.height)); // (or six centimetres: a rat is knocked about by any blow)
  }, 60_000);

  it('drives what it lands on off at once, holds it there, and lets it go from rest', () => {
    const j = createJolts(1);
    const spring = [18, 0.4] as const;
    jolt(j, 0, 1, 0, 0, JOLT.over, JOLT.stays);
    const off = [0];
    for (let t = 1; t <= 90; t++) {
      stepJolts(j, TICK, () => spring);
      off.push(joltedBy(j, 0, 0));
    }
    expect(off[1]).toBeGreaterThan(0.5);
    expect(off[PAUSE]).toBeGreaterThan(0.85);
    expect(Math.max(...off)).toBeLessThan(1);
    const goes = off.slice(1).map((v, k) => v - off[k]);
    for (let t = PAUSE + 1; t < goes.length; t++) expect(Math.abs(goes[t] - goes[t - 1]), `from picture ${t} to the next`).toBeLessThan(0.1); // (nothing that was driven is snatched back)
    expect(Math.abs(off[90])).toBeLessThan(0.02);
    off.forEach((v, t) => expect(Math.abs(v - joltAt(t * TICK, spring[0], spring[1], JOLT.over, JOLT.stays)), `the same said at once, ${t} pictures on`).toBeLessThan(0.08));
  });

  it('knocks a struck foot from under it, and the stick an old man leans on, and they are set down again', () => {
    for (const [id, part, foot] of [['the_outsider', 'footL', 0], ['father_dagon', 'footL', 0], ['rhan_tegoth', 'forepawL', -1], ['terrible_old_man', 'handR', 2]] as const) {
      const calm = struck(id, null, 60);
      const { bone } = spots(calm.l).find((s) => s.part === part)!;
      const { l, out } = struck(id, bone, 60);
      const leg = foot >= 0 ? foot : l.rig.legs.findIndex(({ bones }) => bones.includes(bone));
      const high = (ticks: readonly Tick[], t: number): number => ticks[t].feet[leg][1] / l.model.height;
      expect(high(out, 3) - high(calm.out, 3), `${id}: its ${part}, four pictures on`).toBeGreaterThan(0.01);
      expect(high(out, 59) - high(calm.out, 59), `${id}: its ${part}, a second on`).toBeLessThan(0.01);
    }
  });

  it('goes through the tails of a coat into the leg that is in them', () => {
    for (const id of ['joseph_curwen', 'simon_orne', 'terrible_old_man']) {
      const calm = struck(id, null, 6);
      const { bone } = spots(calm.l).find((s) => s.part === 'coat')!;
      const { l, out } = struck(id, bone, 6);
      const knees = l.rig.legs.filter((leg) => leg.side !== 0).map((leg) => leg.bones[leg.knee] * 3);
      const most = Math.max(...knees.map((o) => gap([...out[3].p.subarray(o, o + 3)], [...calm.out[3].p.subarray(o, o + 3)])));
      expect(most / l.model.height, `${id}: a knee, four pictures on`).toBeGreaterThan(0.01);
    }
  });
});

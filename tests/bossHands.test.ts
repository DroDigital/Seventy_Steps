/**
 * The hands of a great adversary (docs/BOSS_MOTION.md). What lies in one goes with it, whatever the life does to the arm; and one that goes
 * to a wound comes round before the body, not through it, lies there with its palm to the flesh, bent no further than a wrist goes, its
 * elbow outside its own trunk.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import { HANDS } from '../src/data/motion/woundTuning';
import { bulkOf } from '../src/render/models/life/elbow';
import { palmOf } from '../src/render/models/life/guard';
import { holdAt, holdOf } from '../src/render/models/life/hold';
import { faceOf, placeOn, product, turnedBy } from '../src/render/models/life/stand';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { ADVERSARIES, blowOn, living, type Living, type Tick } from './lifeRig';

const DEG = 180 / Math.PI;
const between = (a: ArrayLike<number>, b: ArrayLike<number>): number => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * DEG;

/** Where bone `b` is, and how it is turned, as bone `by` has them. */
function had(tick: Tick, by: number, b: number): { at: Float32Array; turn: Float32Array } {
  const { p, q } = tick;
  const back = [-q[by * 4], -q[by * 4 + 1], -q[by * 4 + 2], q[by * 4 + 3]];
  const [at, turn] = [new Float32Array(3), new Float32Array(4)];
  turnedBy(back, 0, [p[b * 3] - p[by * 3], p[b * 3 + 1] - p[by * 3 + 1], p[b * 3 + 2] - p[by * 3 + 2]], at);
  product(turn, 0, back[0], back[1], back[2], back[3], q[b * 4], q[b * 4 + 1], q[b * 4 + 2], q[b * 4 + 3]);
  return { at, turn };
}

const HOLDING: readonly (readonly [id: string, thing: string, hand: string, stage: number])[] = [
  ['wilbur_whateley', 'book', 'handL', 0], ['high_priest', 'flute', 'pawL', 0], ['high_priest', 'flute', 'pawR', 0], ['hastur', 'sign', 'palmL', 2],
];

describe('what lies in a hand', () => {
  it.each(HOLDING)('of %s (the %s in %s) goes with it, standing, going and struck', (id, thing, hand, stage) => {
    const [dead, l] = [living(id, false), living(id)];
    const bone = (name: string): number => l.model.bones.findIndex((b) => b.name === name);
    const [b, by] = [bone(thing), bone(hand)];
    const row = (of: Living): Tick[] => {
      const first = of.play(60, () => ({ stage }));
      of.player.wound?.(blowOn(of, first[59], bone(hand === 'pawR' ? 'armR' : 'armL'), [hand === 'pawR' ? -1 : 1, 0], true));
      return [...first, ...of.play(90, () => ({ stage })), ...of.play(60, () => ({ stage, moved: { left: 0, ahead: 0.045 } }))];
    };
    const [made, now] = [row(dead), row(l)];
    const rest = had(made[30], by, b);
    const spread = (ticks: readonly Tick[]): [number, number] => {
      const off = ticks.map((t) => had(t, by, b));
      const far = off.map(({ at }) => Math.hypot(at[0] - rest.at[0], at[1] - rest.at[1], at[2] - rest.at[2]) / l.model.height);
      const turned = off.map(({ turn }) => 2 * Math.acos(Math.min(1, Math.abs(turn[0] * rest.turn[0] + turn[1] * rest.turn[1] + turn[2] * rest.turn[2] + turn[3] * rest.turn[3]))) * DEG);
      return [Math.max(...far), Math.max(...turned)];
    };
    const [[wasFar, wasTurned], [far, turned]] = [spread(made), spread(now)];
    expect(far, 'so much of its height from where it lay').toBeLessThan(wasFar + 0.018);
    expect(turned, 'degrees').toBeLessThan(wasTurned + 8);
  });
});

/** How deep a point lies in what of the body an arm does not go through, of its height. */
function deep(model: CreatureModel, bulk: ReturnType<typeof bulkOf>, tick: Tick, at: ArrayLike<number>): number {
  const [a, c] = [new Float32Array(3), new Float32Array(3)];
  let most = -Infinity;
  for (const [bone, ax, ay, az, bx, by, bz, r] of bulk) {
    placeOn(model, tick, bone, [ax, ay, az], a, 0);
    placeOn(model, tick, bone, [bx, by, bz], c, 0);
    const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const t = Math.min(1, Math.max(0, ((at[0] - a[0]) * d[0] + (at[1] - a[1]) * d[1] + (at[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1)));
    most = Math.max(most, r - Math.hypot(at[0] - a[0] - d[0] * t, at[1] - a[1] - d[1] * t, at[2] - a[2] - d[2] * t));
  }
  return most / model.height;
}

/** Those that feel a wound, and have a hand to put to it that carries nothing. */
const HANDED = ADVERSARIES.filter((id) => {
  const { hurt } = motionOf(id)!;
  if (!hurt || hurt.guard === 0 || hurt.pain === 0) return false;
  const { model, rig } = living(id);
  return rig.arms.some((a) => a.swing >= HANDS.free && palmOf(model, a.hand, a.side));
});

/** Those whose hand comes all the way there; the arm of the others only starts for it, and does something of its own (Dagon's, Hydra's). */
const whollyOf = (id: string): boolean => (motionOf(id)!.hurt!.guard ?? 1) >= 1;

describe('a hand that goes to a wound', () => {
  it('is what most of those have that are built as men are', () => {
    expect(HANDED.length).toBeGreaterThanOrEqual(12);
  });

  it.each(HANDED)('of %s lies on it with its palm, before the body, or makes for it', (id) => {
    const l = living(id);
    const { model, rig } = l;
    const { chest } = rig;
    const bulk = bulkOf(model, rig);
    const quiet = l.play(30);
    const first = quiet[29];
    const blow = blowOn(l, first, chest, [0, 1], true);
    l.player.wound!(blow);
    const ticks = l.play(80);
    // the place, as the bone has it at rest
    const { p, q } = first;
    const back = [-q[chest * 4], -q[chest * 4 + 1], -q[chest * 4 + 2], q[chest * 4 + 3]];
    const [at, out] = [new Float32Array(3), new Float32Array(3)];
    turnedBy(back, 0, [blow.at[0] - p[chest * 3], blow.at[1] - p[chest * 3 + 1], blow.at[2] - p[chest * 3 + 2]], at);
    turnedBy(back, 0, blow.out, out);
    const rest = model.bones[chest].at;
    const hold = holdOf(model, rig, blow.part, chest, [at[0] + rest[0], at[1] + rest[1], at[2] + rest[2]], [out[0], out[1], out[2]], l.regions[chest]);
    // the hand that comes nearest to it, when it is nearest
    const [spot, faces, palmAt, palmOut, along] = [0, 1, 2, 3, 4].map(() => new Float32Array(3));
    let best = { far: Infinity, off: 180, bent: 180, arm: rig.arms[0], tick: ticks[0] };
    let [set, came] = [Infinity, 0]; // how far off it a hand was as it set out, and how much nearer it came
    for (const arm of rig.arms) {
      const palm = palmOf(model, arm.hand, arm.side);
      if (!palm) continue;
      set = Infinity;
      for (const tick of ticks) {
        holdAt(hold, arm.side, model, rig, tick, NaN, false, spot, faces);
        faceOf(tick, arm.hand, ...palm.middle, palmAt);
        for (let c = 0; c < 3; c++) palmAt[c] += tick.p[arm.hand * 3 + c];
        const far = Math.hypot(palmAt[0] - spot[0], palmAt[1] - spot[1], palmAt[2] - spot[2]) / model.height;
        if (set === Infinity) set = far;
        came = Math.max(came, set - far);
        if (far >= best.far) continue;
        faceOf(tick, arm.hand, ...palm.out, palmOut);
        faceOf(tick, arm.hand, ...palm.along, along);
        const [w, e] = [arm.hand * 3, arm.fore * 3];
        const f = [tick.p[w] - tick.p[e], tick.p[w + 1] - tick.p[e + 1], tick.p[w + 2] - tick.p[e + 2]];
        const n = Math.hypot(...f);
        best = { far, off: between(palmOut, faces.map((v) => -v)), bent: between(along, f.map((v) => v / n)), arm, tick };
      }
    }
    const e = best.arm.fore * 3;
    const elbow = deep(model, bulk, best.tick, best.tick.p.subarray(e, e + 3));
    // and all the way there: through nothing of the trunk
    const through = Math.max(...ticks.map((t) => deep(model, bulk, t, t.p.subarray(best.arm.hand * 3, best.arm.hand * 3 + 3))));
    if (whollyOf(id)) {
      expect(best.far, 'so much of its height off the place').toBeLessThan(0.08);
      expect(best.off, 'its palm to the flesh, degrees').toBeLessThan(50);
    } else {
      expect(came, 'so much of its height nearer to the place').toBeGreaterThan(0.03);
    }
    expect(best.bent, 'its wrist, degrees').toBeLessThan(80);
    expect(elbow, 'its elbow, so deep in its own trunk').toBeLessThan(0.05);
    expect(through, 'and its wrist, at any time').toBeLessThan(0.03);
  });
});

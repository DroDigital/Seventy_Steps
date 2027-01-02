/** How a body carries itself under what ails it (render/ails/carriage.ts, docs/AFFLICTION_LOOKS.md §3): none of it on one who is whole, the more the more there is, with no jump in it, and on feet that stay where they stand. */
import { describe, expect, it } from 'vitest';
import { AFFLICTION_IDS, type AfflictionId } from '../src/data/afflictions';
import { ENTITIES, getEntity } from '../src/data/registry';
import type { AilShares } from '../src/render/ailShown';
import { carriageOf, carriedBy, newCarriage, type Carriage } from '../src/render/ails/carriage';
import { boneMatrices, createPose, createScratch, sampleClip, type Pose } from '../src/render/models/modelPose';
import { frameOf, layStruck } from '../src/render/models/modelStruck';
import { dollPlan } from '../src/render/physics/dollPlan';
import { modelOf } from './modelRig';

const zero = (): Record<AfflictionId, number> => ({ bleed: 0, poison: 0, burn: 0, frost: 0, delirium: 0 });
/** One in the hold of `kind`, so much of it, at `t` seconds: its boils fill over two seconds, its heart beats, it is jerked once a second. */
const ill = (kind: AfflictionId | null, much: number, t = 0): AilShares => ({
  ...zero(), ...(kind ? { [kind]: much } : {}), going: zero(), dead: [0, 0],
  body: { lag: [0, 0], leap: 0, beat: Math.exp(-4 * (t % 1)), swell: ((t / 2) % 1) * 2, cold: [0, 1], twitch: (kind === 'delirium' ? much : 0) * Math.sin(t * 9) * Math.max(0, 1 - (t % 1) * 3) } as never,
});
const numbers = (c: Carriage): number[] => [...c.hips, ...c.waist, ...c.ribs, ...c.head, ...c.arms[0], ...c.arms[1], c.jaw, c.clutch];
const most = (c: Carriage): number => Math.max(...numbers(c).map(Math.abs));

describe('a body in the hold of something', () => {
  it('stands as it did when nothing ails it', () => {
    expect(most(carriageOf(ill(null, 0), 3.3, 0.4, newCarriage()))).toBe(0);
  });

  it.each(AFFLICTION_IDS)('%s: is bent by it as far as there is of it, and never in a jump', (kind) => {
    const over = (much: number): { far: number; step: number } => {
      let [far, step] = [0, 0];
      let was: number[] | null = null;
      for (let f = 0; f < 360; f++) {
        const now = numbers(carriageOf(ill(kind, much, f / 60), f / 60, 0.3, newCarriage()));
        far = Math.max(far, ...now.slice(0, 18).map(Math.abs));
        if (was) step = Math.max(step, ...now.slice(0, 18).map((v, i) => Math.abs(v - was![i]!)));
        was = now;
      }
      return { far, step };
    };
    const [hint, half, whole] = [over(0.05), over(0.5), over(1)];
    expect(hint.far, 'a twentieth of it: hardly to be seen').toBeLessThan(0.06);
    expect(half.far).toBeGreaterThan(hint.far);
    expect(whole.far).toBeGreaterThan(half.far);
    expect(whole.far, 'and the whole is to be seen from afar').toBeGreaterThan(0.1);
    expect(whole.far, 'but it is not broken by it').toBeLessThan(0.75);
    expect(kind === 'delirium' ? 0 : whole.step, 'from one picture to the next').toBeLessThan(0.16);
  });

  it('every body there is takes it, and keeps its feet where they stand', () => {
    const slides: string[] = [];
    for (const asset of new Set(ENTITIES.flatMap((e) => (e.model ? [e.model.asset] : [])))) {
      const model = modelOf(asset);
      const plan = dollPlan(model);
      if (!plan) continue;
      const frame = frameOf(model, plan);
      const n = model.bones.length;
      const pose = createPose(n);
      sampleClip(model.clips.get('idle')!, 0, pose);
      const placed = (p: Pose): Float32Array => {
        const s = createScratch(n);
        boneMatrices(model, p, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, new Float32Array(n * 12), 0);
        return s.wp.slice();
      };
      const rest = placed(pose);
      let most = 0;
      for (const kind of AFFLICTION_IDS) {
        for (const t of [0.4, 1.3, 2.1]) {
          const c = carriageOf(ill(kind, 1, t), t, 0.3, newCarriage(), Math.max(1, model.height / 1.8) ** 0.5);
          const now = placed(layStruck(carriedBy(c, frame, model, 1), frame, model, pose, true));
          expect(now.every(Number.isFinite), `${asset}, ${kind}`).toBe(true);
          for (const leg of frame.legs) {
            const b = leg[leg.length - 1]! * 3;
            most = Math.max(most, Math.hypot(now[b]! - rest[b]!, now[b + 1]! - rest[b + 1]!, now[b + 2]! - rest[b + 2]!) / model.height);
          }
        }
      }
      if (most > 0.006) slides.push(`${asset} ${(most * 100).toFixed(1)} %`);
    }
    // (the yekubian stands on a worm's tail, and what bears Nodens's chariot swims: neither has feet)
    expect(slides.filter((s) => !/^(yekubian|nodens) /.test(s)), 'of its height, a foot that slides').toEqual([]);
  });

  it.each(['ghoul', 'deep_one', 'gug', 'serpent_man', 'man_of_leng'])('%s: its feet stay, and its head does not', (id) => {
    const model = modelOf(getEntity(id)!.model!.asset);
    const frame = frameOf(model, dollPlan(model)!);
    const n = model.bones.length;
    const pose = createPose(n);
    sampleClip(model.clips.get('idle')!, 0, pose);
    const placed = (p: Pose): Float32Array => {
      const s = createScratch(n);
      boneMatrices(model, p, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, new Float32Array(n * 12), 0);
      return s.wp;
    };
    const rest = placed(pose);
    const moved = (now: Float32Array, b: number): number => Math.hypot(now[b * 3]! - rest[b * 3]!, now[b * 3 + 1]! - rest[b * 3 + 1]!, now[b * 3 + 2]! - rest[b * 3 + 2]!);
    const feet = frame.legs.map((leg) => leg[leg.length - 1]!);
    const head = frame.column[frame.column.length - 1]!;
    for (const kind of AFFLICTION_IDS) {
      let [slid, nods] = [0, 0];
      for (let f = 0; f < 240; f += 3) {
        const c = carriageOf(ill(kind, 1, f / 60), f / 60, 0.3, newCarriage());
        const now = placed(layStruck(carriedBy(c, frame, model, 1), frame, model, pose, true));
        for (const foot of feet) slid = Math.max(slid, moved(now, foot));
        nods = Math.max(nods, moved(now, head));
      }
      expect(slid, `${kind}: a foot slides`).toBeLessThan(0.012 * model.height);
      expect(nods, `${kind}: it is to be seen`).toBeGreaterThan(0.005 * model.height);
      expect(nods, `${kind}: it keeps its height and its place`).toBeLessThan(0.3 * model.height);
    }
    expect([...placed(layStruck(carriedBy(carriageOf(ill(null, 0), 1, 0.3, newCarriage()), frame, model, 1), frame, model, pose, true))].every((v, i) => Math.abs(v - rest[i]!) < 1e-4), 'whole: the very pose').toBe(true);
  });
});

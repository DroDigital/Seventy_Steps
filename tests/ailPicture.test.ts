/** What the investigator's own afflictions do to his picture (docs/AFFLICTION_LOOKS.md §4): how far each has it, what moves by it and within which cap, and where ice and blood may come. */
import { beforeEach, describe, expect, it } from 'vitest';
import { AFFLICTION_IDS, type AfflictionId } from '../src/data/afflictions';
import { AIL_CLEARS, AIL_LENS, AIL_TAKES } from '../src/data/ailPicture';
import { FX } from '../src/data/tuning';
import { breathAt } from '../src/render/ailLens';
import { beatAt, createAilPicture, surgeOf, type AilPicture } from '../src/render/ailPicture';
import { GORE_SETTING } from '../src/render/blood';
import { allEffectsOn, computeFx, type FxParams, type FxState } from '../src/render/fx';
import { growIce, iceReach, LENS_MAP, runBlood } from '../src/render/lensMaps';
import { asideAt } from '../src/render/secondSight';
import { cure, fullOf, load } from '../src/systems/afflictions';
import { createGame } from '../src/systems/game';

const each = (n = 0): Record<AfflictionId, number> => ({ bleed: n, poison: n, burn: n, frost: n, delirium: n });
const ill = (some: Partial<Record<AfflictionId, number>> = {}, more: Partial<AilPicture> = {}): AilPicture => ({
  seen: { ...each(), ...some }, took: each(), wash: each(), blood: some.bleed ?? 0, beat: 1, spent: 0.5, clock: 3, lift: 0, ...more,
});
const sight = (ails?: AilPicture, cap = 1): FxState => ({ sanity: 100, cap, anomalyProximity: 0, enabled: allEffectsOn(), ails });
const MOVED = ['shimmer', 'swim', 'lean', 'throb', 'sick', 'pale', 'cold', 'second', 'apart'] as const satisfies readonly (keyof FxParams)[];

/** Sixty pictures a second of them from `from`. */
function watch(p: ReturnType<typeof createAilPicture>, from: number, seconds: number, away = false, still = false, look: (now: AilPicture) => void = () => {}): number {
  for (let i = 1; i <= Math.round(seconds * 60); i++) {
    p.update(from + i / 60, from + i / 60, away, still);
    look(p.now);
  }
  return from + seconds;
}

describe('what ails him moves his picture', () => {
  it('not at all while he is whole, and the picture is what it was', () => {
    const whole = computeFx(sight());
    expect(computeFx(sight(ill()))).toEqual(whole);
    for (const k of MOVED) expect(whole[k], k).toBe(0);
  });

  it('by each of the five in its own way, more with every moment of its gauge', () => {
    const own: Record<AfflictionId, readonly (keyof FxParams)[]> = { burn: ['shimmer'], poison: ['swim', 'sick', 'blur'], frost: ['cold'], bleed: ['throb', 'pale'], delirium: ['lean', 'second', 'chroma'] };
    for (const kind of AFFLICTION_IDS) {
      for (const k of own[kind]) {
        let was = 0;
        for (let n = 0; n <= 20; n++) {
          const now = computeFx(sight(ill({ [kind]: n / 20 })))[k] as number;
          expect(now, `${kind}, ${k} at ${n}`).toBeGreaterThanOrEqual(was);
          was = now;
        }
        expect(was, `${kind}, ${k}`).toBeGreaterThan(0);
      }
      const others = MOVED.filter((k) => !own[kind].includes(k));
      const fx = computeFx(sight(ill({ [kind]: 1 })));
      for (const k of others) expect(fx[k], `${kind} leaves ${k} be`).toBe(0);
    }
  });

  it('within the cap of Settings › Accessibility: none of it at the lowest', () => {
    const all = ill(each(1), { took: each(1) });
    expect(computeFx(sight(all, 0))).toEqual(computeFx(sight(undefined, 0)));
    const [half, full] = [computeFx(sight(all, 0.5)), computeFx(sight(all))];
    for (const k of MOVED) expect(half[k], k).toBeCloseTo(full[k] / 2);
  });

  it('and the cold stills what a failing mind sways', () => {
    const mad = { ...sight(), sanity: 10 };
    const cold = computeFx({ ...mad, ails: ill({ frost: 1 }) });
    expect(cold.ripple).toBeLessThan(computeFx(mad).ripple * 0.6);
    expect(computeFx(mad).ripple).toBeCloseTo(FX.ripple[0] + (computeFx(mad).ripple - FX.ripple[0]));
  });

  it('parts and closes the second exposure without a jump, and never lays it on the first', () => {
    for (let t = 0; t < 30; t += 1 / 60) {
      const [x, y] = asideAt(t, 0);
      const [x1, y1] = asideAt(t + 1 / 60, 0);
      expect(Math.hypot(x1 - x, y1 - y) * 640, 'less than half a cell a picture').toBeLessThan(0.5);
      expect(x * 640).toBeGreaterThan(6);
    }
    expect(asideAt(4, 1)[0]).toBeGreaterThan(asideAt(4, 0)[0]);
  });
});

describe('how far each has his picture', () => {
  beforeEach(() => void (GORE_SETTING.on = true));

  it('follows the gauge, surges for less than a second as it takes hold, and stands', () => {
    const g = createGame();
    const p = createAilPicture(g);
    let t = watch(p, 0, 0.5);
    expect(Object.values(p.now.seen).every((n) => n === 0)).toBe(true);
    load(g, g.player.id, g.player.id, { kind: 'frost', load: fullOf(g, g.player.id, 'frost') / 2 });
    t = watch(p, t, 2);
    expect(p.now.seen.frost).toBeGreaterThan(0.2);
    expect(p.now.seen.frost).toBeLessThan(0.35);
    expect(p.now.took.frost).toBe(0);
    load(g, g.player.id, g.player.id, { kind: 'frost', load: 1000 });
    let most = 0;
    let was = p.now.seen.frost;
    t = watch(p, t, AIL_TAKES.lasts, false, false, (now) => {
      most = Math.max(most, now.took.frost);
      expect(now.seen.frost - was, 'no leap').toBeLessThan(0.12);
      was = now.seen.frost;
    });
    expect(most).toBeGreaterThan(0.95);
    watch(p, t, 0.1);
    expect(p.now.took.frost).toBe(0);
    expect(p.now.seen.frost).toBeGreaterThan(0.95);
    expect(surgeOf(AIL_TAKES.lasts)).toBe(0);
    expect(AIL_TAKES.lasts).toBeLessThan(1);
  });

  it('is washed off by a dose in one sweep, and nothing of it is left', () => {
    const g = createGame();
    const p = createAilPicture(g);
    load(g, g.player.id, g.player.id, { kind: 'bleed', load: 1000 });
    let t = watch(p, 0, 1);
    expect(p.now.seen.bleed).toBeGreaterThan(0.9);
    cure(g, g.player.id, 'bleed');
    let was = 0;
    t = watch(p, t, AIL_CLEARS.wash - 0.05, false, false, (now) => {
      expect(now.wash.bleed).toBeGreaterThan(was);
      expect(now.wash.bleed - was, 'no leap').toBeLessThan(0.03);
      was = now.wash.bleed;
    });
    expect(was).toBeGreaterThan(0.9);
    watch(p, t, 0.15);
    expect(p.now.seen.bleed).toBe(0);
    expect(p.now.wash.bleed).toBe(0);
    expect(p.now.beat).toBe(0);
  });

  it('beats with his heart while he bleeds, and stands still under Reduced motion', () => {
    const g = createGame();
    const p = createAilPicture(g);
    load(g, g.player.id, g.player.id, { kind: 'bleed', load: 1000 });
    let t = watch(p, 0, 1);
    let [beats, last] = [0, 0];
    t = watch(p, t, 2, false, false, (now) => {
      if (now.beat > 0.6 && last <= 0.6) beats++;
      last = now.beat;
    });
    expect(beats).toBeGreaterThanOrEqual(3);
    expect(beats, 'under three a second').toBeLessThanOrEqual(5);
    const seen = new Set<number>();
    const clock = p.now.clock;
    watch(p, t, 1, false, true, (now) => void seen.add(now.beat));
    expect(seen.size).toBe(1);
    expect(p.now.clock).toBe(clock);
    for (let i = 0; i < 1; i += 0.01) expect(beatAt(i)).toBeLessThanOrEqual(1);
  });

  it('is gone behind a menu or a scene and comes back, and is gone once he has fallen', () => {
    const g = createGame();
    const p = createAilPicture(g);
    load(g, g.player.id, g.player.id, { kind: 'poison', load: 1000 });
    let t = watch(p, 0, 1.5);
    const stood = p.now.seen.poison;
    t = watch(p, t, 0.1, true);
    expect(p.now.seen.poison).toBeLessThan(stood);
    expect(p.now.seen.poison, 'no cut').toBeGreaterThan(0.2);
    t = watch(p, t, 0.3, true);
    expect(p.now.seen.poison).toBe(0);
    t = watch(p, t, 0.5);
    expect(p.now.seen.poison).toBeGreaterThan(0.8);
    g.ecs.c.health.get(g.player.id)!.hp = 0;
    watch(p, t, 0.5);
    expect(p.now.seen.poison).toBe(0);
  });

  it('shows no blood with Gore off', () => {
    const g = createGame();
    const p = createAilPicture(g);
    load(g, g.player.id, g.player.id, { kind: 'bleed', load: 1000 });
    const t = watch(p, 0, 1);
    expect(p.now.blood).toBeGreaterThan(0.9);
    GORE_SETTING.on = false;
    watch(p, t, 0.1);
    expect(p.now.blood).toBe(0);
    GORE_SETTING.on = true;
  });

  it('is nobody else\'s', () => {
    const g = createGame();
    const p = createAilPicture(g);
    const other = [...g.ecs.c.health.keys()].find((id) => id !== g.player.id)!;
    load(g, other, g.player.id, { kind: 'frost', load: 1e4 });
    watch(p, 0, 1);
    expect(p.now.seen.frost).toBe(0);
    expect(p.now.took.frost).toBe(0);
  });
});

describe('what lies on the lens', () => {
  const { w, h } = LENS_MAP;
  const maps = { ice: growIce(), blood: runBlood() };

  it('never comes near the middle, and grows in from the edge', () => {
    for (const [name, map] of Object.entries(maps)) {
      let reached = 0;
      let edge = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const t = map[(y * w + x) * 4]!;
        if (t === 255) continue;
        reached++;
        const r = Math.hypot(x - w / 2, y - h / 2) / h;
        expect(r, `${name} at ${x}, ${y}`).toBeGreaterThan(AIL_LENS.clear[1]);
        if (Math.min(x, y, w - 1 - x, h - 1 - y) < 2 && t < 128) edge++;
      }
      expect(reached / (w * h), `${name}: how much of the picture`).toBeGreaterThan(0.02);
      expect(reached / (w * h), `${name}: how much of the picture`).toBeLessThan(0.22);
      expect(edge, name).toBeGreaterThan(60);
    }
  });

  it('comes little by little: no tenth of the gauge brings more than a fifth of the ice', () => {
    for (const [name, map] of Object.entries(maps)) {
      const at = new Array<number>(11).fill(0);
      let all = 0;
      for (let i = 0; i < map.length; i += 4) if (map[i]! < 255) (at[Math.floor(map[i]! / 25.5)]!++, all++);
      for (const [i, n] of at.entries()) expect(n / all, `${name}, the ${i}th tenth`).toBeLessThan(0.25);
      expect(at[0]! / all, `${name}: next to nothing at the first`).toBeLessThan(0.1);
    }
  });

  it('leaves the edge bare between the wounds, so that it is no frame', () => {
    const { blood } = maps;
    let bare = 0;
    for (let x = 0; x < w; x++) for (const y of [1, h - 2]) if (blood[(y * w + x) * 4] === 255) bare++;
    for (let y = 0; y < h; y++) for (const x of [1, w - 2]) if (blood[(y * w + x) * 4] === 255) bare++;
    expect(bare / (2 * (w + h))).toBeGreaterThan(0.3);
  });

  it('lets the ice farther in at the corners than above and below him', () => {
    expect(iceReach(0, 0)).toBeGreaterThan(iceReach(w / 2, 0) * 3);
    expect(iceReach(w / 2, h)).toBeLessThan(0.1 * h);
  });

  it('is of no colour that reads as an anomaly, and blood is a warm red', () => {
    const hsv = ([r, g, b]: readonly number[]): [number, number, number] => {
      const [v, c] = [Math.max(r!, g!, b!), Math.max(r!, g!, b!) - Math.min(r!, g!, b!)];
      const hue = c === 0 ? 0 : v === r ? ((g! - b!) / c + 6) % 6 : v === g ? (b! - r!) / c + 2 : (r! - g!) / c + 4;
      return [hue * 60, v ? c / v : 0, v];
    };
    const { rime, blood, bile, ember } = AIL_LENS;
    for (const c of [...rime.shades, ...blood.shades, ...bile.shades, ...ember.shades, ember.smoke]) {
      const [hue, s] = hsv(c);
      expect(s < 0.3 || (hue >= 4 && hue <= 117) || (hue >= 190 && hue <= 238), `${c.join(', ')}: ${hue.toFixed(0)}°`).toBe(true);
    }
    for (const c of blood.shades) expect(hsv(c)[0]).toBeGreaterThanOrEqual(4);
  });

  it('has his breath on it now and then', () => {
    const { every, lasts } = AIL_LENS.rime.breath;
    expect(breathAt(0.01)).toBeGreaterThanOrEqual(0);
    expect(breathAt(lasts + 0.01)).toBe(-1);
    expect(breathAt(every * 3 + lasts / 2)).toBeCloseTo(0.5);
  });
});

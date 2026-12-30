/** The lantern's combustion as it is worked (2026-12-28; render/lanternFire.ts, lanternHang.ts, docs/LANTERN.md "The flame"): one fire, stirred by what happens to the lantern, and the oil that feeds it. */
import { describe, expect, it } from 'vitest';
import { LANTERN_FIRE as F, OIL_FIRES, type OilFire } from '../src/data/lanternFire';
import { LANTERN_FONT, LANTERN_TURN } from '../src/data/lanternLook';
import { LANTERN_OIL_IDS } from '../src/data/lanternOils';
import { newLanternFire, roomAt, stepFire, type FireWeather, type LanternFire } from '../src/render/lanternFire';
import { newHang, stepHang, type HangPull } from '../src/render/lanternHang';

const CALM: FireWeather = { ax: 0, az: 0, jolt: 0, air: 0, rain: 0, gain: 1 };
const HZ = 60;

/** A fire worked for `seconds`, a frame at a time; what it was at each. */
function burn(f: LanternFire, seconds: number, w: (t: number) => Partial<FireWeather> = () => ({}), hz = HZ): { light: number; cast: number; tall: number; tip: [number, number, number]; smoke: number; ember: number }[] {
  const out = [];
  for (let i = 0; i < Math.round(seconds * hz); i++) {
    stepFire(f, { ...CALM, ...w(i / hz) }, 1 / hz);
    out.push({ light: f.light, cast: f.cast, tall: f.tall, tip: [...f.tip] as [number, number, number], smoke: f.smoke, ember: f.ember });
  }
  return out;
}
const mean = (a: readonly number[]): number => a.reduce((n, v) => n + v, 0) / a.length;
const spread = (a: readonly number[]): number => Math.sqrt(mean(a.map((v) => (v - mean(a)) ** 2)));
const settled = (oil?: OilFire, seed = 3): LanternFire => {
  const f = newLanternFire(seed);
  burn(f, 2, () => ({ oil }));
  return f;
};

describe('the flame at rest', () => {
  it('burns steadily and is never still: about its own height and light, dancing a little, leaning by no more than a millimetre or two', () => {
    const all = burn(settled(), 60);
    const light = all.map((s) => s.light);
    expect(mean(light)).toBeGreaterThan(0.85);
    expect(mean(light)).toBeLessThan(1.1);
    expect(Math.min(...light)).toBeGreaterThan(0.45); // (a breath of air finds it now and then: it ducks, and is never near going out)
    expect(Math.max(...light)).toBeLessThan(1.3);
    expect(spread(light)).toBeGreaterThan(0.03);
    expect(spread(light)).toBeLessThan(0.16);
    expect(mean(all.map((s) => s.tall))).toBeCloseTo(F.tall, 2);
    expect(Math.max(...all.map((s) => Math.hypot(s.tip[0], s.tip[2])))).toBeLessThan(0.004);
    expect(spread(all.map((s) => s.tip[0]))).toBeGreaterThan(1e-4);
    expect(Math.max(...all.map((s) => s.smoke))).toBeLessThan(0.2); // clean oil, a trimmed wick
  });

  it('is the same fire from the same seed and steps, and another from another', () => {
    const a = burn(settled(undefined, 1), 3), b = burn(settled(undefined, 1), 3), c = burn(settled(undefined, 2), 3);
    expect(a).toEqual(b);
    expect(a.at(-1)!.light).not.toBeCloseTo(c.at(-1)!.light, 6);
  });

  it('is as lively at 30 pictures a second as at 144', () => {
    const at = (hz: number): number[] => burn(settled(), 40, () => ({}), hz).map((s) => s.light);
    const [slow, quick] = [at(30), at(144)];
    expect(Math.abs(mean(slow) - mean(quick))).toBeLessThan(0.05);
    expect(spread(slow) / spread(quick)).toBeGreaterThan(0.7);
    expect(spread(slow) / spread(quick)).toBeLessThan(1.4);
  });
});

describe('what stirs it', () => {
  it('hurried ahead, it leans ahead, its foot first and its tip after', () => {
    const f = settled();
    const push = (t: number): Partial<FireWeather> => (t < 0.35 ? { az: 6, jolt: 6 } : {});
    const foot: number[] = [], tip: number[] = [];
    for (let i = 0; i < 0.35 * HZ; i++) {
      stepFire(f, { ...CALM, ...push(i / HZ) }, 1 / HZ);
      foot.push(f.lean[3 * 2 + 1]);
      tip.push(f.lean[(F.nodes - 1) * 2 + 1]);
    }
    expect(tip.at(-1)!).toBeGreaterThan(0.003);
    expect(tip.at(-1)!).toBeGreaterThan(foot.at(-1)!); // it bows, the farther up the more
    burn(f, 2.5);
    expect(Math.abs(f.tip[2])).toBeLessThan(0.004); // and it stands up again
  });

  it('a jolt robs it: it ducks, flares up past where it stood, and settles', () => {
    // the mean of many flames, so that what is seen is the jolt's and not one flame's own dance
    const many = Array.from({ length: 24 }, (_, k) => burn(settled(undefined, k * 11), 2.2, (t) => (t < 0.18 ? { jolt: 15, ax: 4 } : {})).map((s) => s.light));
    const all = many[0]!.map((_, i) => mean(many.map((m) => m[i]!)));
    const low = Math.min(...all.slice(0, 0.35 * HZ)), high = Math.max(...all.slice(0.2 * HZ, 0.9 * HZ));
    expect(low).toBeLessThan(0.86);
    expect(high).toBeGreaterThan(all[0]! + 0.02);
    expect(Math.abs(mean(all.slice(1.8 * HZ)) - 0.97)).toBeLessThan(0.08);
  });

  it('wind and rain make it ragged; a gale never puts it out, and nothing leans it out of its glass', () => {
    const quiet = burn(settled(), 20).map((s) => s.light);
    const gale = burn(settled(), 20, () => ({ air: 9, rain: 1, ax: 3, jolt: 3 }));
    expect(spread(gale.map((s) => s.light))).toBeGreaterThan(spread(quiet) * 1.6);
    expect(Math.min(...gale.map((s) => s.light))).toBeGreaterThan(0.25);
    const f = settled();
    for (let i = 0; i < 6 * HZ; i++) {
      const t = i / HZ;
      stepFire(f, { ...CALM, ax: 40 * Math.sin(t * 7), az: 40 * Math.cos(t * 5), jolt: 40, air: 20 }, 1 / HZ);
      for (let k = 0; k < F.nodes; k++) expect(Math.hypot(f.lean[k * 2]!, f.lean[k * 2 + 1]!)).toBeLessThanOrEqual(roomAt((k / (F.nodes - 1)) * f.tall) * F.glass + 1e-6);
    }
  });

  it('a stall or a wrong number does it no harm', () => {
    const f = settled();
    for (const dt of [0, -1, NaN, 30]) stepFire(f, CALM, dt);
    expect(Number.isFinite(f.light) && Number.isFinite(f.tip[0]) && Number.isFinite(f.heat)).toBe(true);
    expect(f.light).toBeGreaterThan(0.3);
  });
});

describe('put out and lit', () => {
  it('is dark within half a second; its wick glows on and gives off a thread of smoke, and then nothing', () => {
    const f = settled();
    const all = burn(f, 8, () => ({ gain: 0 }));
    const dark = all.findIndex((s) => s.light < 0.03) / HZ;
    expect(dark).toBeGreaterThan(0.05);
    expect(dark).toBeLessThan(0.5);
    expect(all.slice(0.5 * HZ).every((s) => s.light < 0.03)).toBe(true); // it does not come back of itself
    expect(all[HZ]!.ember).toBeGreaterThan(0.3);
    expect(Math.max(...all.slice(0.3 * HZ, HZ).map((s) => s.smoke))).toBeGreaterThan(0.6);
    expect(all.at(-1)!.ember).toBeLessThan(0.05);
    expect(all.at(-1)!.smoke).toBeLessThan(0.05);
  });

  it('catches past itself and settles', () => {
    const f = settled();
    burn(f, 4, () => ({ gain: 0 }));
    const all = burn(f, 3).map((s) => s.light);
    expect(Math.max(...all.slice(0, HZ))).toBeGreaterThan(1.1);
    expect(mean(all.slice(2 * HZ))).toBeGreaterThan(0.8);
    expect(mean(all.slice(2 * HZ))).toBeLessThan(1.1);
  });

  it('let burn low, by a failing mind or under its hood, it is lower and dimmer by as much', () => {
    const at = (gain: number): LanternFire => { const f = settled(); burn(f, 3, () => ({ gain })); return f; };
    const [half, whole] = [at(0.4), at(1)];
    expect(half.tall).toBeLessThan(whole.tall * 0.75);
    expect(half.cast).toBeLessThan(whole.cast * 0.6);
    expect(half.cast).toBeGreaterThan(0.2);
  });
});

describe('its light on the world', () => {
  it('follows the flame and does not blink: what falls round about changes less, and slower, than the flame does', () => {
    for (const w of [() => ({}), () => ({ air: 5, jolt: 4, ax: 1.5 }), () => ({ air: 9, rain: 1, jolt: 9 })]) {
      const all = burn(settled(), 30, w);
      const [light, cast] = [all.map((s) => s.light), all.map((s) => s.cast)];
      expect(spread(cast)).toBeLessThan(spread(light) * 0.75);
      const step = Math.max(...cast.slice(1).map((v, i) => Math.abs(v - cast[i]!)));
      expect(step, 'between two pictures').toBeLessThan(0.06);
      expect(Math.abs(mean(cast) - mean(light))).toBeLessThan(0.12);
    }
  });

  it('never flashes: in the worst weather, with the raggedest oil, fewer than three times a second does it swing by a fifth and back (no strobe for whoever is hurt by one)', () => {
    const cast = burn(settled(OIL_FIRES.petrol), 60, () => ({ air: 9, rain: 1, jolt: 12, oil: OIL_FIRES.petrol })).map((s) => s.cast);
    const turns: number[] = []; // the frames at which it has gone a fifth of itself the other way
    let [from, way] = [cast[0]!, 0];
    cast.forEach((v, i) => {
      const gone = v - from;
      if (way === 0 || Math.sign(gone) !== way) {
        if (Math.abs(gone) > 0.2 * Math.max(v, from)) [from, way] = [v, Math.sign(gone)], turns.push(i);
      } else from = v; // (it goes on the same way)
    });
    for (let i = 0; i < cast.length; i += HZ / 2) expect(turns.filter((t) => t >= i && t < i + HZ).length).toBeLessThan(6); // (a flash is two swings)
  });
});

describe('each oil burns its own way', () => {
  const of = Object.fromEntries((['plain', ...LANTERN_OIL_IDS] as const).map((id) => [id, burn(settled(OIL_FIRES[id]), 40, () => ({ oil: OIL_FIRES[id], air: 2, jolt: 2.5 }))]));
  const tall = (id: string): number => mean(of[id]!.map((s) => s.tall));
  const lively = (id: string): number => spread(of[id]!.map((s) => s.light)) / mean(of[id]!.map((s) => s.light));

  it('petrol highest and most ragged, the golden oil tall and nearly still, the river\'s lowest', () => {
    for (const id of ['plain', ...LANTERN_OIL_IDS]) {
      if (id !== 'petrol') expect(tall('petrol'), id).toBeGreaterThan(tall(id));
      if (id !== 'petrol') expect(lively('petrol'), id).toBeGreaterThan(lively(id));
      if (id !== 'river') expect(tall('river'), id).toBeLessThan(tall(id));
      if (id !== 'sanctuary') expect(lively('sanctuary'), id).toBeLessThan(lively(id));
    }
    expect(tall('sanctuary')).toBeGreaterThan(tall('plain') * 1.1);
  });

  it('the resin and the spirit smoke, the clear oils do not', () => {
    const smokes = (id: string): number => mean(of[id]!.map((s) => s.smoke));
    expect(smokes('olibanum')).toBeGreaterThan(0.4);
    expect(smokes('petrol')).toBeGreaterThan(0.25);
    expect(smokes('plain')).toBeLessThan(0.1);
    expect(smokes('sanctuary')).toBeLessThan(0.05);
  });
});

describe('what else hangs in it (render/lanternHang.ts)', () => {
  const G = 9.81;
  const still: HangPull = { up: { x: 0, y: G, z: 0 }, side: 0, spin: 0, level: LANTERN_FONT.level };
  const run = (hang: ReturnType<typeof newHang>, seconds: number, w: Partial<HangPull> = {}): number => {
    let most = 0;
    for (let i = 0; i < seconds * HZ; i++) {
      stepHang(hang, { ...still, ...w }, 1 / HZ);
      most = Math.max(most, Math.abs(hang.slopX.x), Math.abs(hang.slopZ.x));
    }
    return most;
  };

  it('at rest the oil is level and the lantern turned as it hangs', () => {
    const hang = newHang();
    expect(run(hang, 5)).toBe(0);
    expect(hang.turn.x).toBeCloseTo(LANTERN_TURN.rest, 6);
  });

  it('hurried, the oil piles up behind, slops back past level when that is over, and comes to rest; never over its glass', () => {
    const hang = newHang();
    run(hang, 0.4, { up: { x: 0, y: G, z: 3 } }); // hurried ahead: up, to the oil, is ahead of him
    expect(hang.slopZ.x).toBeLessThan(-0.1);
    let back = -1;
    for (let i = 0; i < 0.6 * HZ; i++) {
      stepHang(hang, still, 1 / HZ);
      back = Math.max(back, hang.slopZ.x);
    }
    expect(back).toBeGreaterThan(0.05);
    run(hang, 6);
    expect(Math.abs(hang.slopZ.x)).toBeLessThan(0.01);
    expect(run(newHang(), 3, { up: { x: 40, y: 1, z: -40 } })).toBeLessThanOrEqual(LANTERN_FONT.most + 1e-6);
  });

  it('it is late when he turns, swings back past its rest, and his hand stills it', () => {
    const free = newHang(), held = newHang();
    for (const [h, by] of [[free, 0], [held, 1]] as const) for (let i = 0; i < 0.3 * HZ; i++) stepHang(h, { ...still, spin: 5, held: by }, 1 / HZ);
    expect(free.turn.x).toBeLessThan(LANTERN_TURN.rest - 0.2);
    expect(Math.abs(held.turn.x - LANTERN_TURN.rest)).toBeLessThan(Math.abs(free.turn.x - LANTERN_TURN.rest) * 0.5);
    for (const h of [free, held]) run(h, 8);
    expect(free.turn.x).toBeCloseTo(LANTERN_TURN.rest, 1);
    const spun = newHang();
    for (let i = 0; i < 4 * HZ; i++) {
      stepHang(spun, { ...still, spin: 9 * Math.sign(Math.sin(i / 11)) }, 1 / HZ);
      expect(Math.abs(spun.turn.x - LANTERN_TURN.rest)).toBeLessThanOrEqual(LANTERN_TURN.most + 1e-6);
    }
  });

  it('the oil rises and sinks at a pour\'s pace, never at once', () => {
    const hang = newHang();
    stepHang(hang, { ...still, level: LANTERN_FONT.full[0] }, 1 / HZ);
    expect(Math.abs(hang.level - LANTERN_FONT.level)).toBeLessThan(LANTERN_FONT.fills / HZ + 1e-6);
    run(hang, 2, { level: LANTERN_FONT.full[0] });
    expect(hang.level).toBeCloseTo(LANTERN_FONT.full[0], 3);
  });
});

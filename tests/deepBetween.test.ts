/**
 * The water between two places (render/deep/between.ts, docs/VEIL.md): the seventy leave the lantern's flame one by one as the other place is made,
 * and stand only once it is; something always comes, however long that takes; nothing in it leaps, on any way, nor as it ends; and by the time the
 * other place has come together about the lantern, the light they ran back into hangs there. And the figures they show (figures.ts).
 */
import { describe, expect, it } from 'vitest';
import { GATE_FRAMES } from '../src/data/gateFrames';
import { LULL, OPENS, OPENS_AFTER, OPENS_IN } from '../src/data/passage';
import { type Begun, type Between, createBetween, THERE, type Way } from '../src/render/deep/between';
import { gateFigure, onStair, onWay, STAIR, THE_SIGN } from '../src/render/deep/figures';
import type { Eye, Pane } from '../src/render/deep/gate';
import { SEVENTY, SIGN_AT, WAKE } from '../src/render/deep/seventy';
import { LANDS, type Walks } from '../src/render/deep/walker';
import { GATE_OPENING } from '../src/render/gateOpenings';

const FRAME = 1 / 60;
const [W, H] = [640, 360];
const WAYS: readonly Way[] = ['travel', 'gate', 'death', 'fall', 'dream', 'title'];
/** The eye behind one who has walked into a gate, a little from aside; and how its window is by then. */
const BEFORE: Eye = { at: [0.9, 2.6, 4.2], turn: 0.24, tilt: -0.14, roll: 0, focal: 0.77 };
const PANE: Pane = { time: 1234.5, turn: 7, wake: 1, flare: 1.2, touch: 3.4, seen: 1, body: [0.1, 1.1, 0.5] };
const begun = (way: Way): Begun => ({
  way, eye: [0.05, 0.24], flame: way === 'title' ? [W / 2, H / 2] : [246, 292], stress: 0.3, lull: LULL[way],
  ...(way === 'gate' && { gate: { corners: GATE_OPENING.miskatonic, eye: BEFORE, pane: PANE }, light: [0.4, 0.5, 0.6] as const }),
});
const start = (way: Way, calm = false): Between => {
  const b = createBetween();
  b.size(W, H);
  b.calm(calm);
  b.begin(begun(way));
  return b;
};
/** Lives through `seconds`, `each` told of every frame. */
const pass = (b: Between, seconds: number, each?: (s: number) => void): void => {
  for (let s = 0; s < seconds - 1e-9; s += FRAME) {
    b.pass(FRAME);
    each?.(s + FRAME);
  }
};
/** Nothing of the world stands any more; and the time goes by in which only the water does. */
const shuts = (b: Between, way: Way): void => {
  b.shut();
  pass(b, LULL[way]);
};
const head = (b: Between, i: number): [number, number, number] => [b.now.lights[i * WAKE * 4]!, b.now.lights[i * WAKE * 4 + 1]!, b.now.lights[i * WAKE * 4 + 2]!];
const seen = (b: Between): number => Array.from({ length: SEVENTY }, (_, i) => head(b, i)[2]).filter((v) => v > 0).length;
/** How many have come: into a gate's edge they are gone, and it is lit by so much. */
const came = (b: Between): number => (b.now.door ? Math.round(b.now.door.rim[0] * SEVENTY) : seen(b));
/** The farthest any light, and the flame, went in one frame. */
const leaps = (b: Between, seconds: number): { light: number; flame: number } => {
  const far = { light: 0, flame: 0 };
  let before = Array.from({ length: SEVENTY }, (_, i) => head(b, i));
  let flame = [...b.now.flame];
  pass(b, seconds, () => {
    const now = Array.from({ length: SEVENTY }, (_, i) => head(b, i));
    now.forEach(([x, y, v], i) => {
      if (v > 0.02 && before[i]![2] > 0.02) far.light = Math.max(far.light, Math.hypot(x - before[i]![0], y - before[i]![1]));
    });
    if (flame[2]! > 0.02 && b.now.flame[2] > 0.02) far.flame = Math.max(far.flame, Math.hypot(b.now.flame[0] - flame[0]!, b.now.flame[1] - flame[1]!));
    [before, flame] = [now, [...b.now.flame]];
  });
  return far;
};

describe.each(WAYS)('on the way by %s', (way) => {
  it('no light comes before all of the world is gone', () => {
    const b = start(way);
    b.kindle(1);
    pass(b, 2);
    expect(seen(b)).toBe(0);
    expect(b.whole).toBe(false);
  });

  it.each([false, true])('they come one by one, never fewer than before and never at a blow, and stand only once the other place is made (where nothing moves: %s)', (calm) => {
    const b = start(way, calm);
    pass(b, 1);
    shuts(b, way);
    let before = 0;
    const lives = (seconds: number): number => {
      pass(b, seconds, () => {
        const now = came(b);
        expect(now).toBeGreaterThanOrEqual(before);
        expect(now - before).toBeLessThanOrEqual(6);
        before = now;
      });
      return before;
    };
    expect(lives(1)).toBeGreaterThan(5); // (told of nothing yet, some come all the same)
    expect(lives(60)).toBeLessThan(SEVENTY);
    expect(b.whole).toBe(false);
    b.kindle(1);
    lives(way === 'title' || way === 'death' ? 2.4 : 0.9); // (these come down through the water, and are longer about it)
    expect(b.whole).toBe(true);
  });

  it('is not long about it where the other place was made in a moment', () => {
    const b = start(way);
    pass(b, 1);
    shuts(b, way);
    b.kindle(1);
    let took = 0;
    while (!b.whole && took < 5) {
      b.pass(FRAME);
      took += FRAME;
    }
    expect(took).toBeGreaterThan(0.6);
    expect(took).toBeLessThan(1.5);
  });

  it('nothing in it leaps, and by the time the other place has come together the flame hangs where the lantern does, and is out', () => {
    const b = start(way);
    const out = leaps(b, 1);
    b.shut();
    const waits = leaps(b, LULL[way] + 1);
    b.kindle(1);
    const last = leaps(b, 1.5);
    b.lift([400, 250]);
    const home = leaps(b, way === 'gate' || way === 'dream' ? 0.2 : 1.6); // (through the gate, and down the well, its lights fly by us)
    for (const far of [out, waits, last, home]) {
      expect(far.light).toBeLessThan(42);
      expect(far.flame).toBeLessThan(34);
    }
    if (way === 'gate' || way === 'dream') pass(b, 1.4);
    expect(b.now.flame.slice(0, 2).map(Math.round)).toEqual([400, 250]);
    expect(b.now.flame[2]).toBeLessThan(0.01);
    expect(Math.max(...b.now.lights.filter((_, i) => i % 4 === 2))).toBeLessThan(0.02);
    pass(b, 0.2);
    expect(b.over).toBe(true);
  });

  it('stands still where nothing is to move: its lights only brighten, and fade', () => {
    const b = start(way, true);
    pass(b, 0.8);
    shuts(b, way);
    b.kindle(1);
    pass(b, 2.6);
    const at = Array.from({ length: SEVENTY }, (_, i) => head(b, i));
    expect(b.whole).toBe(true);
    expect(b.now).toMatchObject({ t: 0, speed: 0 });
    expect(b.now.onward[2]).toBe(0);
    pass(b, 1);
    Array.from({ length: SEVENTY }, (_, i) => head(b, i)).forEach(([x, y], i) => expect([x, y]).toEqual(at[i]!.slice(0, 2)));
    b.lift([400, 250]);
    let bright = Infinity;
    pass(b, 1, () => {
      const now = Math.max(...b.now.lights.filter((_, i) => i % 4 === 2));
      expect(now).toBeLessThanOrEqual(bright + 1e-6);
      bright = now;
    });
    expect(bright).toBeLessThan(0.02);
  });
});

describe('over an edge (2026-12-30)', () => {
  it('we fall on, fast and then ever slower, the lantern going down before us; and nothing else is there until UNMADE has been said', () => {
    const b = start('fall');
    b.burns([300, 150]); // (it falls with whoever has it)
    pass(b, 0.9);
    expect(b.now.flame.slice(0, 2)).toEqual([300, 150]);
    expect(b.now.speed).toBeGreaterThan(2);
    b.stir();
    b.kindle(1);
    b.shut();
    b.burns([0, 0]); // (the world has nothing more to say of it)
    b.place([0.5, 0.36, 0.1, 0.02], [0.5, 0.3, 0.2, 0.03]);
    let [speed, lowest] = [b.now.speed, 0];
    pass(b, LULL.fall - 0.1, () => {
      expect(seen(b)).toBe(0);
      expect(b.now.open).toBe(0); // (the water is not quiet for a name that is not there yet, and its thread is not drawn)
      expect(b.now.thread[1]).toBe(0);
      expect(b.now.speed).toBeLessThanOrEqual(speed);
      expect(b.now.flame[2]).toBeGreaterThan(0.4);
      [speed, lowest] = [b.now.speed, Math.max(lowest, b.now.flame[1])];
    });
    expect(speed).toBeLessThan(0.1);
    expect(lowest).toBeGreaterThan(H * 0.66); // under where UNMADE stands, clear of it
    pass(b, 1);
    expect(b.whole).toBe(true);
    expect(b.now.open).toBeGreaterThan(0.9);
    expect(b.now.flame[1]).toBeLessThan(H * 0.6); // at the sign's root
  });

  it('may end before the lull does (the rise menu is quickly answered): the flame goes to the lantern from where it is by then', () => {
    const b = start('fall');
    pass(b, 0.9);
    b.shut();
    pass(b, 1.4);
    b.lift([400, 250]);
    expect(leaps(b, 1.6).flame).toBeLessThan(34);
    expect(b.now.flame.slice(0, 2).map(Math.round)).toEqual([400, 250]);
    expect(seen(b)).toBe(0);
  });
});

describe('the water that a new game\'s opening lay over', () => {
  it('is as deep as we had sunk in it, and no journey after that begins so (2026-12-30)', () => {
    const b = start('fall');
    b.shut();
    pass(b, 2);
    const { sunk } = b.now;
    expect(sunk).toBeGreaterThan(1);
    b.begin({ ...begun('title'), down: true });
    expect(b.now.sunk).toBeCloseTo(sunk);
    b.begin(begun('travel'));
    expect(b.now.sunk).toBe(0);
  });
});

describe('a long wait', () => {
  it('always has something coming, for as long as a journey may be held', () => {
    const b = start('travel');
    pass(b, 1);
    b.shut();
    let [before, quiet, longest] = [0, 0, 0];
    pass(b, 6, () => {
      const now = seen(b);
      quiet = now > before ? 0 : quiet + FRAME;
      longest = Math.max(longest, quiet);
      before = now;
    });
    expect(longest).toBeLessThan(0.7);
    expect(before).toBeGreaterThan(45);
  });

  it('is told by what is made where that is ahead of it', () => {
    const [slow, quick] = [start('travel'), start('travel')];
    for (const b of [slow, quick]) {
      pass(b, 1);
      b.shut();
    }
    quick.kindle(0.95);
    pass(slow, 1.5);
    pass(quick, 1.5);
    expect(seen(quick)).toBeGreaterThan(seen(slow) + 15);
  });
});

describe('whoever walked into the gate (render/deep/walker.ts)', () => {
  const walks = (out: number, phase: number): Walks => ({
    at: [0.3, 0, out], to: [0, 0, 4], rises: [0, 0, 0], phase, hz: 1.3, pace: 1.6, middle: [1, 0], rests: [-0.5, 1.2, -4], wick: [0.3, 0.8, 0, 1], light: [1, 0.7, 0.3], reach: [9, 0.4], dark: 0.5,
  });
  /** They walk in for a second, a picture of them each frame; then nothing of the world stands. */
  const walkedIn = (calm = false): Between => {
    const b = start('gate', calm);
    b.sheet({ cell: [224, 276], size: [2.2, 2.7], near: 0.8, views: 3, levels: 12 });
    let i = 0;
    pass(b, 1, () => {
      const phase = i / 46;
      b.mouth(BEFORE, PANE, walks(-0.6 + (2.2 * i++) / 60, phase));
      b.shot({ slot: Math.floor((phase % 1) * 32), phase, wick: [0.3, 0.8, 0] });
    });
    b.shut();
    return b;
  };

  it('is seen in its window from the first frame of the dark until the world has them again, and never leaps', () => {
    const b = walkedIn();
    let was = b.now.door!.walk!.middle;
    const goes = (): void => {
      const { walk, side } = b.now.door!;
      expect(walk).not.toBeNull();
      expect(Math.hypot(...walk!.middle.map((v, k) => v - was[k]!))).toBeLessThan(0.16);
      expect(side).toBeGreaterThanOrEqual(0);
      expect(side).toBeLessThanOrEqual(2);
      was = walk!.middle;
    };
    b.kindle(1);
    pass(b, 1.2, goes);
    b.lift([0.5, 0.7]);
    pass(b, LANDS, goes);
    expect(was[2]).toBeCloseTo(4, 2);
    b.given();
    b.pass(FRAME);
    expect(b.now.door!.walk).toBeNull();
  });

  it('is not there where nothing is to move, nor in the next journey', () => {
    const calm = walkedIn(true);
    pass(calm, 1, () => expect(calm.now.door!.walk).toBeNull());
    const b = walkedIn();
    b.begin(begun('gate'));
    b.shut();
    pass(b, 1, () => expect(b.now.door!.walk).toBeNull());
  });
});

describe('a journey that becomes another, or none (2026-12-30: whoever died on the walk into a gate walked on in its window, and was led through)', () => {
  const EYE: Eye = { ...BEFORE, at: [0.4, 2.2, 3.1] };
  const walks = (out: number, phase: number): Walks => ({
    at: [0, 0, out], to: [0, 0, 4], rises: [0], phase, hz: 1.3, pace: 2.2, middle: [1, 0], rests: [-0.4, 1, -3], wick: [0.3, 0.8, 0, 1], light: [1, 0.7, 0.3], reach: [9, 0.4], dark: 0.5,
  });
  /** On their way in for `seconds`, the last of the world going from 0.76 s on, and gone a second after the step in. */
  const goesIn = (seconds: number): { b: Between; at(): number } => {
    const b = start('gate');
    b.sheet({ cell: [224, 276], size: [2.2, 2.7], near: 0.8, views: 3, levels: 12 });
    let i = 0;
    pass(b, seconds, (s) => {
      const phase = i / 46;
      b.mouth(BEFORE, PANE, walks(-0.6 + (2.2 * i++) / 60, phase));
      b.shot({ slot: Math.floor((phase % 1) * 32), phase, wick: [0.3, 0.8, 0] });
      if (s >= 0.76 && s < 0.76 + FRAME) b.stir();
      if (s >= 1 && s < 1 + FRAME) b.shut();
    });
    return { b, at: () => -0.6 + (2.2 * i) / 60 };
  };
  const death: Begun = { way: 'death', eye: [0, 0], flame: [300, 250], stress: 0.3, lull: 1.6 };

  it.each([0.3, 0.9, 1.3])('a death, %f s in: the window and all that is in it goes out at no blow, and what comes out of that dark is the lantern alone, for as long as it was asked', (when) => {
    const { b } = goesIn(when);
    const gone = when >= 1;
    b.turns(death);
    let [door, dusk, flame] = [b.now.door!.shown, b.now.dusk, b.now.flame[2] * (1 - b.now.dusk)];
    let [shutAt, dark, first] = [gone ? 0 : Infinity, 0, -1];
    pass(b, 4, (s) => {
      if (!gone && s >= 1 - when && shutAt === Infinity) {
        b.shut();
        shutAt = s;
      }
      b.mouth(BEFORE, PANE, null); // (the world's own window is told of as long as any of it stands)
      const shown = b.now.door?.shown ?? 0;
      expect(shown).toBeLessThanOrEqual(door);
      expect(door - shown).toBeLessThan(0.1);
      expect(Math.abs(b.now.dusk - dusk)).toBeLessThan(0.11);
      const light = b.now.flame[2] * (1 - b.now.dusk);
      expect(Math.abs(light - flame)).toBeLessThan(0.11);
      if (s > 0.4) expect(b.now.door).toBeNull();
      dark = Math.max(dark, b.now.dusk);
      if (first < 0 && !b.now.door && seen(b)) first = s - shutAt;
      expect(b.tread).toBeNull(); // (nobody is heard to walk on)
      [door, dusk, flame] = [shown, b.now.dusk, light];
    });
    expect(dark).toBeGreaterThan(0.97);
    expect(b.now.dusk).toBe(0);
    expect(first).toBeGreaterThanOrEqual(1.6 - 2 * FRAME);
    expect(first).toBeLessThan(1.6 + 0.3);
  });

  it('is told of as the one it has become: how much is made, and that it comes, however soon', () => {
    const { b } = goesIn(1.3);
    b.kindle(0.9);
    b.turns({ ...death, lull: 0 });
    expect(b.whole).toBe(false);
    b.kindle(1);
    pass(b, 0.2);
    expect(b.whole).toBe(false); // (the lights that stood were the other's)
    pass(b, 2.6);
    expect(b.whole).toBe(true);
    const at = goesIn(1.3).b;
    at.turns(death);
    at.pass(FRAME);
    at.lift([400, 250]);
    pass(at, 1.6);
    expect(at.now.door).toBeNull();
    expect([at.now.flame[0], at.now.flame[1]]).toEqual([400, 250]);
  });

  it('has the lantern where it has fallen to meanwhile', () => {
    const { b } = goesIn(0.5);
    b.turns(death);
    b.burns([310, 280]);
    pass(b, 0.6);
    b.burns([312, 290]);
    b.pass(FRAME);
    expect([b.now.flame[0], b.now.flame[1]].map(Math.round)).toEqual([312, 290]);
  });

  it.each([0.5, 0.9, 1.1, 1.6])('none, %f s in: all of it is back where it was by the time the world stands over it, at no blow, and has the gate as the world does from then on', (when) => {
    const { b, at } = goesIn(when);
    const seconds = when > 1 ? 0.18 : 0;
    let out = at();
    let [was, who, eye] = [b.now.door!, b.now.door!.walk!.middle[2], b.now.door!.at];
    b.back(seconds);
    pass(b, 0.7, (s) => {
      out = Math.max(-0.65, out - 4 * FRAME);
      b.mouth(BEFORE, PANE, walks(out, 1 - s));
      const door = b.now.door!;
      expect(Math.hypot(...door.at.map((v, k) => v - eye[k]!))).toBeLessThan(when > 1.5 ? 0.6 : 0.25); // (metres: the eye is some five off)
      expect(Math.abs(door.walk!.middle[2] - who)).toBeLessThan(0.34);
      expect(Math.abs(door.rim[0] - was.rim[0])).toBeLessThan(0.1);
      if (s > seconds + 2 * FRAME) door.at.forEach((v, k) => expect(v).toBeCloseTo(BEFORE.at[k]!, 5));
      [was, who, eye] = [door, door.walk!.middle[2], door.at];
    });
    expect(Math.abs(who - out)).toBeLessThan(0.1); // where the world has them
    expect(seen(b)).toBe(0);
    expect(was.rim[0]).toBeLessThan(0.02);
    b.mouth(EYE, PANE, null);
    b.pass(FRAME);
    b.now.door!.at.forEach((v, k) => expect(v).toBeCloseTo(EYE.at[k]!, 5));
    expect(b.now.door!.walk).toBeNull(); // (they are out before it)
  });

  it('and goes on after all, if it is asked to: the lights set out anew', () => {
    const { b } = goesIn(1.4);
    b.back(0.18);
    pass(b, 0.1);
    b.stir();
    b.shut();
    b.kindle(1);
    pass(b, 1.6);
    expect(b.whole).toBe(true);
  });
});

describe('the end of it, against the world that comes over it (data/passage.ts)', () => {
  it('has the flame at the lantern as the first of the world lands about it, and is done before that is whole', () => {
    for (const way of ['travel', 'title', 'death', 'fall'] as const) {
      expect(OPENS_AFTER[way]).toBeLessThan(THERE.by[1]);
      expect(OPENS_AFTER[way] + OPENS.life).toBeGreaterThan(THERE.by[1]);
    }
    expect(OPENS_AFTER.dream + OPENS.life).toBeGreaterThan(THERE.down[1]);
    for (const way of WAYS) expect(OPENS_AFTER[way] + OPENS_IN + OPENS.heat).toBeGreaterThan(1.2);
  });
});

describe('what they show (render/deep/figures.ts)', () => {
  /** Where the words begin (ui/veilWords.ts: 61.5 % of the height), in the picture's pixels under the figure's middle. */
  const words = H * (0.615 - SIGN_AT);

  it('the sign: each light runs up the stem and out along its own branch, and stands over the words', () => {
    expect(THE_SIGN.ways).toHaveLength(SEVENTY);
    for (const way of THE_SIGN.ways) {
      expect(way[0]).toEqual(THE_SIGN.root);
      for (let i = 1; i < way.length; i++) expect(Math.hypot(way[i]!.x - way[i - 1]!.x, way[i]!.y - way[i - 1]!.y)).toBeLessThan(8);
      expect(way.at(-1)!.y).toBeLessThan(words);
    }
  });

  it.each(GATE_FRAMES)('the gate %s: its opening, lit about its edge from the threshold up both sides, over the words, however near it is before we go through', (frame) => {
    const f = gateFigure(GATE_OPENING[frame]);
    expect(f.ways).toHaveLength(SEVENTY);
    const ends = f.ways.map((way) => onWay(way, 1));
    expect(f.ways.every((way) => Math.hypot(way[0]!.x - f.root.x, way[0]!.y - f.root.y) < 1)).toBe(true);
    const [left, right] = [ends.filter((p) => p.x < -4).length, ends.filter((p) => p.x > 4).length];
    expect(Math.min(left, right)).toBeGreaterThan(24); // both jambs, and what meets over them
    const gaps = [0, 1].map((side) => ends.filter((_, i) => i % 2 === side)).flatMap((row) => row.slice(1).map((p, i) => Math.hypot(p.x - row[i]!.x, p.y - row[i]!.y)));
    expect(Math.max(...gaps)).toBeLessThan(9); // a line of lights, with no hole in it
    for (const p of ends) {
      expect(Math.abs(p.x)).toBeLessThan(W * 0.3);
      expect(p.y * 1.06).toBeLessThan(words);
      expect(p.y * 1.06).toBeGreaterThan(-H * SIGN_AT + 6);
    }
  });

  it('the stair: each step a little on from the last, smaller and nearer the well\'s middle the deeper it is, and nearer us as we sink', () => {
    for (let n = 1; n < SEVENTY; n++) {
      const [over, at] = [onStair(n - 1, 0, 0), onStair(n, 0, 0)];
      expect(at.size).toBeLessThan(over.size);
      expect(Math.hypot(at.x, at.y)).toBeLessThan(Math.hypot(over.x, over.y));
    }
    expect(onStair(STAIR.turn, 1, 0).size).toBeCloseTo(onStair(0, 0, 0).size);
  });
});

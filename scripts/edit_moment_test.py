from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)

sub('tests/deepMoment.test.ts', [
(''' * it; its loop has no seam; and a choice takes all light away. And the grid the picture is drawn on (ui/deep.ts), at every window's size.
''', ''' * it; its loop has no seam; and a choice takes us down past it, into a dark where the seventy come again as the world is made. And the grid the picture
 * is drawn on (ui/deep.ts), at every window's size.
'''),
('''describe('when the dream begins', () => {
  it('sinks faster and faster until all light is gone, and says so once it is', () => {
''', '''/** Sunk past the thing, into the dark under it. */
const under = (calm = false): Clock => {
  const clock = whole();
  clock.calm(calm);
  clock.open(names);
  pass(clock, 12);
  clock.sink();
  while (!clock.gone) clock.pass(FRAME);
  return clock;
};

describe('when the dream begins', () => {
  it('sinks faster and faster until the thing is far above and its light is out, and says so once it is', () => {
'''),
('''      expect(m.open).toBeLessThanOrEqual(last.open);
      last = { ...m };
''', '''      expect(m.open).toBeLessThanOrEqual(last.open);
      expect(m.lit).toBeLessThanOrEqual(last.lit); // (back up its threads from their ends, and out at its crown)
      last = { ...m };
'''),
('''    expect(clock.gone).toBe(true);
    expect(clock.now.dusk).toBe(1);
    expect(clock.now.sunk).toBeGreaterThan(1.5); // (the thing, and the name's own light, are far above by then)
  });
''', '''    expect(clock.gone).toBe(true);
    expect([clock.now.lit, clock.now.rise, seen(clock.now)]).toEqual([0, 0, 0]);
    expect(clock.now.dusk).toBeLessThan(0.2); // (what drifts by is still seen: a picture that went black here looked like a game that had stopped)
    expect(clock.now.sunk).toBeGreaterThan(1.5); // (the thing, and the name's own light, are far above by then)
  });

  it('eases out of the fall without a jerk, and drifts on for as long as it takes', () => {
    const clock = under();
    let last = { ...clock.now };
    pass(clock, 20, (m) => {
      expect(m.speed).toBeLessThanOrEqual(last.speed);
      expect(last.speed - m.speed).toBeLessThan(0.15);
      expect(m.speed).toBeGreaterThan(0.04);
      expect(m.sunk).toBeGreaterThan(last.sunk);
      expect(m.dusk).toBeLessThanOrEqual(last.dusk);
      last = { ...m };
    });
    expect(last.dusk).toBe(0);
  });

  it.each([false, true])('there the seventy come again as the world is made, never at a blow, and all of them only once it is (where nothing moves: %s)', (calm) => {
    const clock = under(calm);
    const lives = (seconds: number): number => {
      let before = seen(clock.now);
      pass(clock, seconds, (m) => {
        const now = seen(m);
        expect(now).toBeGreaterThanOrEqual(before);
        expect(now - before).toBeLessThanOrEqual(6);
        before = now;
      });
      return before;
    };
    const first = lives(1);
    expect(first).toBeGreaterThan(5); // (told of nothing yet, some come all the same: nobody is to think that it stands)
    expect(lives(1)).toBeGreaterThan(first);
    expect(lives(60)).toBeLessThan(SEVENTY);
    expect(clock.whole).toBe(false);
    clock.kindle(1);
    lives(0.5);
    expect(clock.whole).toBe(false); // (the last are still on their way)
    lives(1);
    expect(clock.whole).toBe(true);
  });

  it('is not long about it where the world was made in a moment', () => {
    const clock = under();
    clock.kindle(1);
    let took = 0;
    while (!clock.whole) {
      clock.pass(FRAME);
      took += FRAME;
    }
    expect(took).toBeGreaterThan(1);
    expect(took).toBeLessThan(1.5);
  });
'''),
('''    pass(clock, SINKS + 0.05);
    expect(clock.now).toMatchObject({ t: 0, sunk: 0, speed: 0, dusk: 1 });
    expect(clock.gone).toBe(true);
''', '''    let last = 0;
    pass(clock, SINKS - 0.02, (m) => {
      expect(m.dusk).toBeGreaterThanOrEqual(last);
      last = m.dusk;
    });
    expect(last).toBe(1);
    pass(clock, 1);
    expect(clock.gone).toBe(true);
    expect(clock.now).toMatchObject({ t: 0, sunk: 0, speed: 0, dusk: 0, lit: 0, rise: 0 });
'''),
])

sub('tests/seventy.test.ts', [
('''const lights = (t: number, since: ArrayLike<number>, swim: Swim | null = null, calm = false) => {
  const into = new Float32Array(LIGHT_POINTS * 4);
  lightsAt(into, t, since, W, H, swim, calm);
''', '''const lights = (t: number, since: ArrayLike<number>, swim: Swim | null = null, calm = false, sunk = 0, below = false) => {
  const into = new Float32Array(LIGHT_POINTS * 4);
  lightsAt(into, t, since, W, H, swim, calm, sunk, below);
'''),
('''  it('flares as it catches, and glimmers after', () => {
''', '''  it('once we have sunk they come up from under us instead, from farther off, to the very same places', () => {
    for (const i of [0, 12, 35, 69]) {
      const since = all(-1);
      since[i] = 0;
      const start = lights(0, since, null, false, 0, true)[i]!;
      let last = start;
      for (let s = 1 / 60; s < FALL + 1; s += 1 / 60) {
        since[i] = s;
        const now = lights(s, since, null, false, 0, true)[i]!;
        expect(apart(now, last), `${i} at ${s.toFixed(2)}`).toBeLessThan(8);
        last = now;
      }
      expect(start.y - last.y).toBeGreaterThan(50);
      expect(last).toEqual(lights(FALL + 1 - ((FALL + 1) % (1 / 60)), since)[i]);
    }
  });

  it('hang where they are as we sink past them', () => {
    const [here, above] = [lights(5, all(9)), lights(5, all(9), null, false, 200)];
    here.forEach((l, i) => expect(above[i]).toMatchObject({ x: l.x, bright: l.bright, size: l.size }));
    here.forEach((l, i) => expect(l.y - above[i]!.y).toBeCloseTo(200, 3));
  });

  it('flares as it catches, and glimmers after', () => {
'''),
])

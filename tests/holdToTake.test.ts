// A list of lines taken by hand, without a browser: what is held, what is tapped, what is let go too early, and that nobody answers by accident
// (docs/OUTSIDENESS.md 5.1 and 6.3).
import { describe, expect, it } from 'vitest';
import { createHoldToTake, HAND, type HoldList } from '../src/ui/holdToTake';

const FRAME = 1000 / 60;

/** Two answers that are held and the leaving line, or whatever is given, and a clock. */
function bench(list: Partial<HoldList> = {}, latch = false) {
  const log: string[] = [];
  let now = 1000;
  const m = createHoldToTake({
    take: (row) => void log.push(`take ${row}`),
    spill: (row) => void log.push(`spill ${row}`),
    moved: (row, byHand) => void log.push(`${byHand ? 'hand' : 'itself'} ${row}`),
    latch: () => latch,
  });
  const b = {
    m,
    log,
    get now() {
      return now;
    },
    open: (l: Partial<HoldList> = list) => m.open({ holds: [0.5, 0.5, 0], rest: 2, ...l }, now),
    /** `ms` go by, a frame at a time. */
    wait(ms: number) {
      for (const end = now + ms; now < end; ) {
        now = Math.min(end, now + FRAME);
        m.frame(now);
      }
    },
    press: (source = 'KeyE', o = {}) => m.press(source, now, o),
    release: (source = 'KeyE', over = true) => m.release(source, now, over),
    move: (by: number) => m.move(by, now),
    /** A press of `ms`. */
    tap(source = 'KeyE', ms = 70) {
      b.press(source);
      b.wait(ms);
      b.release(source);
    },
  };
  b.open();
  return b;
}

describe('a line taken by hand', () => {
  it('the light rests on the leaving line, and a tap takes it at once', () => {
    const b = bench();
    expect(b.m.at).toBe(2);
    b.wait(HAND.wait);
    b.press();
    expect(b.log).toEqual(['take 2']);
    expect(b.m.live).toBe(false);
  });

  it('a new list takes nothing for 400 ms, and a press made in that time counts for nothing however long it is held', () => {
    const b = bench();
    b.wait(HAND.wait - 40);
    b.press();
    b.wait(2000);
    expect(b.log).toEqual([]);
    b.release();
    b.press();
    expect(b.log).toEqual(['take 2']);
  });

  it('what was down when the list opened must be let go first: heard before, or known by its repeats', () => {
    const b = bench();
    b.m.close();
    b.press('KeyE'); // on somebody's last line
    b.open();
    b.wait(900);
    b.press('KeyE', { stale: true });
    b.press('KeyE');
    expect(b.log).toEqual([]);
    b.release('KeyE');
    b.press('KeyE');
    expect(b.log).toEqual(['take 2']);

    const c = bench();
    c.wait(900);
    c.press('Space', { stale: true }); // never heard to go down: it was down before the talk
    c.wait(900);
    expect(c.log).toEqual([]);
    c.release('Space');
    c.press('Space');
    expect(c.log).toEqual(['take 2']);
  });

  it('an answer is held for as long as it asks, and its ink runs with the hold', () => {
    const b = bench();
    b.wait(500);
    b.move(-1);
    expect(b.m.at).toBe(1);
    b.press();
    expect(b.m.on).toBe(1);
    b.wait(250);
    expect(b.m.share).toBeCloseTo(0.5, 1);
    expect(b.log).toEqual(['hand 1']);
    b.wait(260);
    expect(b.log).toEqual(['hand 1', 'take 1']);
    expect(b.m.share).toBe(0);
  });

  it('let go too early it spills, and nothing is taken', () => {
    const b = bench();
    b.wait(500);
    b.move(-1);
    b.press();
    b.wait(430);
    b.release();
    b.wait(3000);
    expect(b.log).toEqual(['hand 1', 'spill 1']);
    expect(b.m.at).toBe(1); // it was a hold given up, and no tap: the light stays
  });

  it('two taps on an answer and the light goes back to the leaving line, which the third takes', () => {
    const b = bench();
    b.wait(500);
    b.move(1);
    expect(b.m.at).toBe(0);
    b.tap();
    b.wait(120);
    b.tap();
    expect(b.m.at).toBe(2);
    b.wait(120);
    b.tap();
    expect(b.log).toEqual(['hand 0', 'spill 0', 'spill 0', 'hand 2', 'take 2']);
  });

  it('whoever hammers one key only ever leaves, wherever the light began', () => {
    for (const lean of [null, { at: 0, after: 0, back: 3000 }, { at: 0, after: 3000 }, { at: 1, after: 0 }])
      for (const latch of [false, true])
        for (const every of [60, 110, 180, 260, 400, 700]) {
          const b = bench({ lean, holds: [0.4, 3, 0] }, latch);
          for (let i = 0; i < 40 && b.m.live; i++) {
            b.tap('KeyE', Math.min(90, every / 2));
            b.wait(every / 2);
          }
          expect(b.log.at(-1), `every ${every} ms, latch ${latch}, ${JSON.stringify(lean)}`).toBe('take 2');
          expect(b.log.filter((l) => l.startsWith('take'))).toHaveLength(1);
        }
  });

  it('a stutter never finishes a hold: a frame adds a tenth of a second at the most', () => {
    const b = bench();
    b.wait(500);
    b.move(-1);
    b.press();
    b.m.frame(b.now + 5000);
    expect(b.m.share).toBeCloseTo(HAND.frame / 500, 5);
    expect(b.log).toEqual(['hand 1']);
  });

  it('moving the light lets go of what was held, and a second key does not take over', () => {
    const b = bench();
    b.wait(500);
    b.move(-1);
    b.press('KeyE');
    b.wait(300);
    b.press('Enter');
    b.move(-1);
    b.wait(2000);
    expect(b.log).toEqual(['hand 1', 'spill 1', 'hand 0']);
  });

  it('nothing half held is taken when the talk is broken off, or the window is left', () => {
    const b = bench();
    b.wait(500);
    b.move(-1);
    b.press();
    b.wait(450);
    b.m.close();
    b.wait(1000);
    expect(b.log).toEqual(['hand 1']);
    const c = bench();
    c.wait(500);
    c.move(-1);
    c.press();
    c.wait(450);
    c.m.drop();
    c.wait(1000);
    expect(c.log).toEqual(['hand 1', 'spill 1']);
    c.press();
    c.wait(520);
    expect(c.log.at(-1)).toBe('take 1'); // and it is heard again afterwards
  });
});

describe('the mouse and the digits', () => {
  it('a tapped line is taken as the button goes up, on the line where it went down', () => {
    const b = bench({ holds: [0, 0, 0] });
    b.wait(500);
    b.press('mouse', { row: 1, onRelease: true });
    b.wait(1500);
    expect(b.log).toEqual(['hand 1']);
    b.release('mouse');
    expect(b.log).toEqual(['hand 1', 'take 1']);

    const c = bench({ holds: [0, 0, 0] });
    c.wait(500);
    c.press('mouse', { row: 1, onRelease: true });
    c.release('mouse', false); // drawn off the line first
    expect(c.log).toEqual(['hand 1']);
  });

  it('an answer under the mouse is held like any other', () => {
    const b = bench();
    b.wait(500);
    b.press('mouse', { row: 0, onRelease: true });
    b.wait(520);
    expect(b.log).toEqual(['hand 0', 'take 0']);
  });

  it('a digit moves the light, and held it takes, a question as well as an answer; tapped it takes nothing and is no tap', () => {
    const b = bench({ holds: [0, 0.5, 0] });
    b.wait(500);
    b.press('Digit1', { row: 0, digit: true });
    b.wait(80);
    b.release('Digit1');
    b.wait(1000);
    expect(b.log).toEqual(['hand 0']);
    for (let i = 0; i < 2; i++) {
      b.press('Digit2', { row: 1, digit: true });
      b.wait(80);
      b.release('Digit2');
      b.wait(80);
    }
    expect(b.m.at).toBe(1);
    b.press('Digit1', { row: 0, digit: true });
    b.wait(HAND.digit + 20);
    expect(b.log.at(-1)).toBe('take 0');
  });

  it('a digit no line has does nothing', () => {
    const b = bench();
    b.wait(500);
    b.press('Digit6', { row: 5, digit: true });
    b.wait(900);
    expect(b.log).toEqual([]);
  });
});

describe('pressed twice instead of held', () => {
  it('the first press sets the ink running by itself, the second takes it once it has run', () => {
    const b = bench({}, true);
    b.wait(500);
    b.move(-1);
    b.tap();
    expect(b.m.on).toBe(1);
    b.wait(HAND.twice);
    expect(b.m.waits).toBe(true);
    expect(b.log).toEqual(['hand 1']);
    b.tap();
    expect(b.log).toEqual(['hand 1', 'take 1']);
  });

  it('pressed again too soon it is two taps, and not pressed again it goes back', () => {
    const b = bench({}, true);
    b.wait(500);
    b.move(-1);
    b.tap();
    b.wait(300);
    b.tap();
    expect(b.log).toEqual(['hand 1', 'spill 1']);
    b.wait(200);
    b.tap();
    b.wait(HAND.twice + HAND.again + 50);
    expect(b.log).toEqual(['hand 1', 'spill 1', 'spill 1']);
    expect(b.m.on).toBe(-1);
  });

  it('a digit brings the light, and pressed again it is the press on the line', () => {
    const b = bench({ holds: [0, 0.5, 0] }, true);
    b.wait(500);
    const digit = (n: number): void => {
      b.press(`Digit${n}`, { row: n - 1, digit: true });
      b.wait(60);
      b.release(`Digit${n}`);
    };
    digit(2);
    expect(b.m.on).toBe(-1);
    digit(2);
    b.wait(HAND.twice);
    digit(2);
    expect(b.log).toEqual(['hand 1', 'take 1']);
    b.open();
    b.wait(500);
    digit(1);
    digit(1);
    expect(b.log.at(-1)).toBe('take 0');
  });
});

describe('the light that leans', () => {
  it('goes to its line by itself, a step at a time, once no hand has been on the list for three seconds', () => {
    const b = bench({ lean: { at: 0, after: 3000 } });
    b.wait(2950);
    expect(b.log).toEqual([]);
    b.wait(100);
    expect(b.log).toEqual(['itself 1']);
    b.wait(HAND.step + 30);
    expect(b.log).toEqual(['itself 1', 'itself 0']);
    b.wait(9000);
    expect(b.log).toHaveLength(2);
  });

  it('a hand on the list stops it until the hand has been off again as long', () => {
    const b = bench({ lean: { at: 0, after: 3000 } });
    b.wait(3050);
    b.move(1);
    expect(b.m.at).toBe(2);
    b.wait(2900);
    expect(b.m.at).toBe(2);
    b.wait(200);
    expect(b.m.at).toBe(1);
  });

  it('from the third stage it lies there from the first, and goes back once the hand is off', () => {
    const b = bench({ lean: { at: 0, after: 0, back: 3000 } });
    expect(b.m.at).toBe(0);
    b.move(-1);
    expect(b.m.at).toBe(2);
    b.wait(2900);
    expect(b.m.at).toBe(2);
    b.wait(200 + HAND.step);
    expect(b.m.at).toBe(0);
  });

  it('never goes while a line is held', () => {
    const b = bench({ holds: [0.4, 9, 0], lean: { at: 0, after: 3000 } });
    b.wait(500);
    b.move(-1);
    b.press();
    b.wait(8000);
    expect(b.m.at).toBe(1);
    expect(b.m.share).toBeGreaterThan(0.85);
  });
});

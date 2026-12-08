/**
 * Running: hold the dodge button, or latch it (Settings › Play, "Run: hold / latch"; 2026-12-08: a hand that cannot hold a
 * button down could not run at all, and nothing said a tap had been taken for a run).
 */
import { describe, expect, it } from 'vitest';
import { emptyInput, type InputFrame } from '../src/core/input';
import { PLAYER } from '../src/data/tuning';
import { RUN } from '../src/systems/runSetting';
import { press, scriptedGame, steps } from './helpers';

const held = (): InputFrame => {
  const f = emptyInput();
  f.held.dodge = true;
  return f;
};
const forward = (f: InputFrame = emptyInput()): InputFrame => {
  f.moveY = 1;
  return f;
};

describe('the run: hold, or latch', () => {
  it('goes on without the button once a hold has set it off, and ends when they stand still', () => {
    const { g } = scriptedGame();
    RUN.latch = true;
    try {
      steps(g, 1, forward(press('dodge')));
      steps(g, PLAYER.dodgeTapFrames + 2, forward(held()));
      expect(g.player.sprinting).toBe(true);
      steps(g, 3, forward()); // the button is up, and the run goes on
      expect(g.player.sprinting).toBe(true);
      steps(g, 1, forward(press('dodge'))); // a roll keeps it: the run resumes after the move
      steps(g, 1, forward());
      expect(g.player.runLatched).toBe(true);
      steps(g, 3, emptyInput()); // standing still: it ends
      expect(g.player.sprinting).toBe(false);
      expect(g.player.runLatched).toBe(false);
    } finally {
      RUN.latch = false;
    }
  });

  it('is a hold by default: the run ends when the button is let go, and a tap never sets it off', () => {
    const { g } = scriptedGame();
    steps(g, 1, forward(press('dodge')));
    steps(g, PLAYER.dodgeTapFrames + 2, forward(held()));
    expect(g.player.sprinting).toBe(true);
    steps(g, 3, forward());
    expect(g.player.sprinting).toBe(false);
    steps(g, 1, forward(press('dodge'))); // a tap is a roll
    steps(g, 1, forward());
    expect(g.player.sprinting).toBe(false);
  });

  it('does not latch a tap: the roll is still the roll with the setting on', () => {
    const { g } = scriptedGame();
    RUN.latch = true;
    try {
      steps(g, 1, forward(press('dodge')));
      steps(g, 1, forward());
      expect(g.player.sprinting).toBe(false);
      expect(g.player.runLatched).toBe(false);
    } finally {
      RUN.latch = false;
    }
  });
});

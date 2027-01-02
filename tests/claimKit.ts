/** For the tests of the thing in the night sky (docs/OUTSIDENESS.md 4): a night out of doors, with the whole of the sky to the southeast. */

import { emptyInput } from '../src/core/input';
import { SIM } from '../src/data/tuning';
import type { Game } from '../src/systems/components';
import { createWorldGame, stepGame } from '../src/systems/game';
import { claimPlace } from '../src/world/claimPlace';
import { worldLayout } from '../src/world/placements';
import { goTo, run } from './worldHelpers';

/** A place near the hub's sign with the whole of the sky to the southeast, down to the roofs, and the game standing there. */
export function outside(): Game {
  const g = createWorldGame();
  const sign = worldLayout().signs.find((s) => s.region === 'hub')!;
  for (let r = 6; r < 120; r += 4) for (let k = 0; k < 8; k++) {
    const at = { x: sign.x + Math.sin(k * 0.785) * r, z: sign.z + Math.cos(k * 0.785) * r };
    if (!claimPlace(g.world, at).wide) continue;
    goTo(g, at.x, at.z, 0);
    run(g, 5);
    g.player.peace = null;
    g.overworld!.tally.kills = 3;
    return g;
  }
  throw new Error('no free sky near the hub');
}

/** Runs until it is at this stage, and says how many seconds that took. */
export function until(g: Game, stage: 'hush' | 'scene' | undefined, most = 60): number {
  for (let i = 0; i < most * SIM.hz; i++) {
    if (g.overworld!.claiming?.stage === stage) return i / SIM.hz;
    stepGame(g, emptyInput());
  }
  throw new Error(`not ${stage} within ${most} s`);
}

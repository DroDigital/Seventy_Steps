/**
 * Where a great adversary's parts hold the investigator off is where they are drawn (systems/solidPose.ts, render/models/livingBodies.ts, docs/BOSS_SOLID.md): as it comes up to
 * him, turns with him, stands before him, strikes and reels, its parts as the simulation has them stand where the picture has them, whatever rate the screen draws at; and where
 * it is not drawn as its model its clips stand in.
 */
import { describe, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { SOLID } from '../src/data/solidTuning';
import { startMove } from '../src/systems/actions';
import { stepGame } from '../src/systems/game';
import { partsNow } from '../src/systems/hurtParts';
import { solidParts } from '../src/systems/solidPose';
import { drawnBody } from './drawnBody';
import { ahead, FIGHTS, hush, put, set } from './solidMeasure';

/** How far the parts of horror `key` stand from where a screen of `hz` pictures a second draws them: in the mean of them all, and the furthest in the mean of the whole time, metres of a body of two metres. */
function apart(key: string, hz: number, frames: number, bare = false): { mean: number; most: number; part: number } {
  const { id, variant } = FIGHTS.find((f) => f.key === key)!;
  const { g, boss } = set(id, variant, bare);
  const c = g.ecs.c;
  const much = Math.max(1, c.body.get(boss)!.height / 2);
  const watch = drawnBody(g, boss, id, variant, hz);
  const acts = c.brain.get(boss)!.def.attacks.map((a) => a.move as string).concat('stagger').filter((m) => c.actor.get(boss)!.moves[m]);
  put(g, boss, 0.5, 9);
  const off = new Float64Array(solidParts(g, boss)!.n);
  let seen = 0;
  for (let f = 0; f < frames; f++) { // it comes up to him as he goes round it, stands before him, and strikes; each of its blows in its turn
    hush(g, boss, false);
    const a = c.actor.get(boss)!;
    if (f % 200 === 150 && a.move === null) startMove(a, acts[Math.floor(f / 200) % acts.length]);
    const [him, me] = [c.transform.get(boss)!.pos, c.transform.get(g.player.id)!.pos];
    stepGame(g, f % 200 < 110 ? ahead(g, him.z - me.z + (him.x - me.x) * 0.3, me.x - him.x + (him.z - me.z) * 0.3) : emptyInput());
    const drawn = watch.step();
    const p = solidParts(g, boss)!;
    if (!drawn || f < 30 || Math.hypot(him.x - me.x, him.z - me.z) > p.reach + SOLID.sees - 1) continue; // (one that has gone off is not followed: nothing of it can touch him)
    seen++;
    for (let i = 0; i < p.n; i++) {
      for (const k of [0, 3]) off[i] += Math.hypot(drawn[i * 7 + k] - p.caps[i * 7 + k], drawn[i * 7 + k + 1] - p.caps[i * 7 + k + 1], drawn[i * 7 + k + 2] - p.caps[i * 7 + k + 2]) / much / 2;
    }
  }
  const means = [...off].map((v) => v / seen);
  const most = Math.max(...means);
  return { mean: means.reduce((s, v) => s + v, 0) / means.length, most, part: means.indexOf(most) };
}

const DRAWN = FIGHTS.filter(({ key }) => !['colour_out_of_space', 'the_unnamable'].includes(key)).map((f) => f.key); // (those two have no parts to be met at: data/hurt/policy.ts)

describe('where each part of a horror is solid is where it is drawn', () => {
  it.each(DRAWN)('%s', (key) => {
    const { mean, most, part } = apart(key, 60, 600);
    expect(mean, 'metres off, in the mean of its parts').toBeLessThan(0.002);
    expect(most, `and its part ${part}`).toBeLessThan(0.005);
  });

  it('on a slow screen and on a quick one, too, but for what it goes between two pictures', () => {
    for (const key of ['the_outsider', 'hastur', 'yig', 'cthulhu', 'colossus_pyramids', 'mother_hydra']) {
      for (const hz of [30, 144]) expect(apart(key, hz, 600).mean, `${key}, ${hz} pictures a second`).toBeLessThan(0.025);
    }
  }, 120_000);

  it('and one that is not drawn as its model stands by its clips', () => {
    const { id, variant } = FIGHTS.find((f) => f.key === 'yig')!;
    const { g, boss } = set(id, variant, true);
    for (let f = 0; f < 90; f++) {
      hush(g, boss);
      stepGame(g, emptyInput());
    }
    const [p, blade] = [solidParts(g, boss)!, partsNow(g, boss)!];
    for (let i = 0; i < p.n * 7; i++) expect(p.caps[i]).toBeCloseTo(blade.caps[i], 3);
  });
});

/**
 * Where a great adversary's parts hold the investigator off is where they are drawn (systems/solidPose.ts, docs/BOSS_SOLID.md): what was baked from each body is of the
 * model, the life and the blows it has now, and stands where that body stands today as the picture plays it; and as the game runs the parts the simulation has keep to
 * those the picture draws, standing, going and striking. One that fails here is baked again: `node tools/creatures/solid_bake.mjs --stale`, or all of them after a change to
 * render/models/life itself.
 */
import { describe, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { BLEND } from '../src/data/motion/motionTuning';
import { LOOP_DATA } from '../src/data/solid';
import { LOOPS_BAKE } from '../src/data/solid/loops';
import { POSING } from '../src/data/solidTuning';
import { capsulesAt } from '../src/data/hurt/shape';
import { MODEL_PLAY } from '../src/render/models/modelPlayer';
import { startMove } from '../src/systems/actions';
import { stepGame } from '../src/systems/game';
import { loopsOf, solidParts } from '../src/systems/solidPose';
import { drawnBody } from './drawnBody';
import { goers, madeFrom, modelHash, struck } from './solidLoops';
import { ahead, FIGHTS, hush, put, set } from './solidMeasure';

const GOERS = goers();

describe('where each part of a horror is solid is where it is drawn', () => {
  it('each was baked from the model, the life and the blows it has', () => {
    const stale = GOERS.filter((w) => {
      const d = LOOP_DATA[w.asset];
      return d?.v !== LOOPS_BAKE || d.hash !== modelHash(w.asset) || d.from !== madeFrom(w);
    }).map((w) => w.asset);
    expect(stale, 'baked from what they were: node tools/creatures/solid_bake.mjs --stale').toEqual([]);
    expect(Object.keys(LOOP_DATA).sort(), 'and no others lie there').toEqual(GOERS.map((w) => w.asset).sort());
  });

  it.each(GOERS.map((w) => w.asset))('%s: a blow of it, played as it is today, stands where it was baked', (asset) => {
    const w = GOERS.find((x) => x.asset === asset)!;
    const loops = loopsOf(asset)!;
    const name = w.used[0].find((m) => loops.loops.has(m) && w.moves[m].hit) ?? w.used[0].find((m) => loops.loops.has(m))!;
    const much = Math.max(1, loops.shape.height / 2);
    const n = loops.shape.radius.length;
    const caps = new Float32Array(n * 7);
    let [sum, most, count] = [0, 0, 0];
    struck(asset, w.height, 0, name, w.moves[name]).forEach((pose, i) => {
      capsulesAt(loops.shape, loops.loops.get(name)!, i * 2, caps);
      for (let c = 0; c < n; c++) {
        for (const k of [0, 3]) {
          const off = Math.hypot(pose[c * 6 + k] - caps[c * 7 + k], pose[c * 6 + k + 1] - caps[c * 7 + k + 1], pose[c * 6 + k + 2] - caps[c * 7 + k + 2]) / much;
          sum += off;
          count++;
          most = Math.max(most, off);
        }
      }
    });
    expect(sum / count, `${name}: in the mean of its parts`).toBeLessThan(0.05);
    expect(most, `${name}: the furthest off of them`).toBeLessThan(0.3);
  });

  it('its parts go over from pose to pose in the time the picture takes', () => {
    expect(POSING.sets).toEqual(MODEL_PLAY.walk);
    expect(POSING.act).toEqual(MODEL_PLAY.act);
    expect(POSING.man).toBe(BLEND.man);
    expect(POSING.over).toEqual(BLEND.within);
    expect(POSING.before).toBe(BLEND.strike);
  });

  it('as the game runs they keep to those the picture draws', () => {
    for (const key of ['the_outsider', 'hastur', 'yig', 'father_dagon', 'tsathoggua', 'wilbur_whateley']) {
      const { id, variant } = FIGHTS.find((f) => f.key === key)!;
      const { g, boss } = set(id, variant);
      const tall = g.ecs.c.body.get(boss)!.height;
      const watch = drawnBody(g, boss, id, variant);
      const blow = g.ecs.c.brain.get(boss)!.def.attacks.find((a) => a.range[0] < 3)!.move;
      let [sum, count] = [0, 0];
      put(g, boss, 0.5, 14);
      for (let f = 0; f < 420; f++) { // it comes up to him, stands before him, and strikes
        hush(g, boss, f >= 240);
        if (f === 330) startMove(g.ecs.c.actor.get(boss)!, blow);
        stepGame(g, f < 200 ? ahead(g, 1, 0) : emptyInput());
        const drawn = watch.step()!;
        const p = solidParts(g, boss)!;
        if (f < 60) continue;
        for (let i = 0; i < p.n; i++) {
          for (const k of [0, 3]) {
            sum += Math.hypot(drawn[i * 7 + k] - p.caps[i * 7 + k], drawn[i * 7 + k + 1] - p.caps[i * 7 + k + 1], drawn[i * 7 + k + 2] - p.caps[i * 7 + k + 2]) / Math.max(1, tall / 2);
            count++;
          }
        }
      }
      expect(sum / count, `${key}: metres off, in the mean, of a body of two metres`).toBeLessThan(0.08);
    }
  });
});

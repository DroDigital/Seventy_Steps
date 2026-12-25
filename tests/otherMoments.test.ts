/**
 * What a creature does that is no blow (docs/FX_FIDELITY.md, "The other moments"): called up, its stance broken, open to a riposte, dead.
 */

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { BodyCue } from '../src/data/bodyCues';
import { CALL, CALLED } from '../src/data/calledTuning';
import { FALLEN } from '../src/data/fxMatter';
import { assetAt } from '../src/data/modelAssets';
import { getEntity } from '../src/data/registry';
import { STANCE } from '../src/data/stanceTuning';
import { createBodyCues } from '../src/render/bodyCues';
import type { BodyTrails } from '../src/render/bodyTrails';
import { ofChange } from '../src/render/bossPhaseFx';
import type { Look } from '../src/render/creatureLook';
import { DeathClock } from '../src/render/deathClock';
import { ComingDown, createFoeFallFx } from '../src/render/foeFallFx';
import type { MatterForms } from '../src/render/matterForms';
import { createBodyPoints, type BodyPoints } from '../src/render/models/bodyPoints';
import { layMarks, markReader } from '../src/render/models/modelMarks';
import { loadCreatureModels, loadedModel } from '../src/render/models/modelLoad';
import { createModelPlayer } from '../src/render/models/modelPlayer';
import { MODELS } from '../src/render/models/modelSwitch';
import { createModelViews, type ModelDraw } from '../src/render/models/modelViews';
import { comingSeconds, risenBy, wayOf } from '../src/render/servantRise';
import { hanging, spotOn } from '../src/render/stanceFx';
import { startMove } from '../src/systems/actions';
import { bossGame } from './bossHelpers';

const models = MODELS.all;
beforeAll(() => {
  vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(readFileSync(`public/creatures/models/${String(url).split('/').pop()!}`))));
  MODELS.all = true;
});
afterAll(() => {
  vi.unstubAllGlobals();
  MODELS.all = models;
});

describe('one called up', () => {
  it('is known to the roster, where it does not come up out of the ground', () => {
    expect(Object.keys(CALLED).filter((id) => !getEntity(id))).toEqual([]);
    expect(wayOf('ghoul')).toBe('ground');
    expect(wayOf('mi_go')).toBe('above');
  });
  it('is not seen until the call has reached its place, comes the whole of its height, and is there', () => {
    for (const height of [0.5, 2, 6, 14]) {
      expect(risenBy('ground', CALL.runs * 0.5, height)).toEqual({ lift: 0, appear: 0 });
      const first = risenBy('ground', CALL.runs, height)!;
      expect(first.lift).toBeLessThan(-1); // all of it under the ground
      expect(first.appear).toBe(1);
      expect(risenBy('ground', CALL.runs + comingSeconds(height), height)).toBeUndefined();
    }
  });
  it('comes up without a stop, and is slowed as it is out', () => {
    const at = (k: number): number => risenBy('ground', CALL.runs + comingSeconds(2) * k, 2)!.lift;
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 0.98].map(at);
    const gains = steps.slice(1).map((l, i) => l - steps[i]!);
    expect(gains.every((d) => d > 0)).toBe(true);
    expect(gains[0]).toBeGreaterThan(gains[3]!);
  });
  it('comes down out of the air from over a man\'s head, or stands in the dark until that opens', () => {
    expect(risenBy('above', CALL.runs, 2)!.lift * 2).toBeGreaterThan(1.8);
    expect(risenBy('dark', CALL.runs, 2)!.appear).toBe(0);
    expect(risenBy('dark', CALL.runs + comingSeconds(2) * 0.9, 2)).toEqual({ lift: 0, appear: 1 });
  });
});

describe('an opening to a riposte', () => {
  const { open } = STANCE;
  it('is told by a count that only falls, and the last piece drops just before it is over', () => {
    expect(hanging(0)).toBe(open.pieces);
    const counts = Array.from({ length: 101 }, (_, i) => hanging(i / 100));
    expect(counts.every((n, i) => i === 0 || n <= counts[i - 1]!)).toBe(true);
    expect(hanging(open.spare - 0.01)).toBe(1); // while any hangs there is time to strike
    expect(hanging(1)).toBe(0);
  });
  it('hangs on the side of who would strike, off the body, where a blade reaches', () => {
    const from = { x: 0, y: 0, z: 9 };
    const man = spotOn({ x: 0, y: 0, z: 0 }, 1.8, 0.4, from);
    expect(man.z).toBeGreaterThan(0.4);
    expect(man.y).toBeCloseTo(1.8 * open.at);
    expect(spotOn({ x: 0, y: 3, z: 0 }, 14, 4, from).y - 3).toBeCloseTo(open.highest); // a colossus'
    expect(spotOn({ x: 0, y: 0, z: 0 }, 14, 4, { x: 0, y: 0, z: 2 }).z).toBeLessThan(2); // never behind him
  });
});

describe('one that comes down dead', () => {
  /** On which picture (30 to the second) the ground is struck by one whose joints are at `heights`. */
  const struck = (heights: readonly number[]): number[] => {
    const way = new ComingDown();
    return heights.flatMap((y, i) => (way.at(y, i / 30) ? [i] : []));
  };
  const fall = [1, 1, 0.97, 0.88, 0.72, 0.5, 0.3, 0.29, 0.29, 0.3, 0.29, 0.29];
  it('strikes the ground as its body is stopped, and not again as it settles', () => {
    expect(struck(fall)).toEqual([7]);
  });
  it('strikes it on its knees and again as the rest of it follows, and from as high as it has reared', () => {
    expect(struck([...fall, 0.2, 0.1, 0.1])).toEqual([7, 14]);
    expect(struck([0.3, 0.4, 0.6, 0.6, 0.45, 0.3, 0.3])).toEqual([6]);
  });
  it('strikes nothing where it only sags, or lies there already', () => {
    expect(struck(Array.from({ length: 60 }, (_, i) => 1 - i * FALLEN.slow * 0.5 / 30))).toEqual([]);
    expect(struck([0.2, 0.2, 0.2])).toEqual([]);
  });
});

describe('one that comes down dead, as its model is drawn', () => {
  /** An ordinary creature killed where it stands, `slow` of the world's steps to a picture: the frames of its death on which the ground is struck. */
  const killed = (id: string, slow: number): { frames: number[]; height: number } => {
    const { g, boss: foe } = bossGame(id);
    const c = g.ecs.c;
    const { pos } = c.transform.get(foe)!;
    const a = c.actor.get(foe)!;
    const standing: Look = { state: 'idle', frame: 0, opacity: 1, sink: 0, lash: 0 };
    const draw: ModelDraw = { id: foe, cid: id, variant: undefined, def: getEntity(id)!, look: standing, x: pos.x, y: pos.y, z: pos.z, yaw: 0, alpha: 0, flash: 0, weird: 0, sky: 1, realm: [0.5, 0.5, 0.5], out: 0, wade: 0 };
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(pos.x, pos.y + 2, pos.z + 8);
    const views = createModelViews(new THREE.Scene(), g, () => undefined);
    const frames: number[] = [];
    let height = 0;
    const forms = { crown: (_x: number, _z: number, h: number) => { frames.push(a.frame); height = h; } } as unknown as MatterForms;
    const falls = createFoeFallFx(g, createBodyPoints(views.posed), forms);
    let [steps, time] = [0, 5];
    const picture = (): void => {
      draw.alpha = steps % 1;
      views.begin((time += 1 / 60), camera);
      expect(views.draw(draw)).toBe(true);
      views.end();
      falls.update(draw.alpha, time);
    };
    for (let i = 0; i < 5; i++) picture();
    startMove(a, 'death');
    c.dead.set(foe, true);
    for (const last = a.moves.death!.frames - 1; steps < last; steps += slow) {
      a.frame = Math.floor(steps);
      picture();
    }
    return { frames, height };
  };
  it('raises the ground as its body meets it, and as well where a horror\'s scene slows the world', async () => {
    await loadCreatureModels([assetAt(getEntity('deep_one')!, 0)!]);
    const whole = killed('deep_one', 1);
    expect(whole.frames).toHaveLength(1);
    expect(whole.frames[0], 'not at the blow that killed it').toBeGreaterThan(5);
    expect(whole.height).toBeGreaterThan(1);
    const slowed = killed('deep_one', 0.2);
    expect(slowed.frames).toHaveLength(1);
    expect(Math.abs(slowed.frames[0]! - whole.frames[0]!)).toBeLessThan(8);
  });
});

describe('what goes on for a while in a fall', () => {
  /** The drops a body lets go of from its hand for 60 frames of its death, `slow` of a frame to a picture: how many, and the last frame one goes on. */
  const run = (slow: number): { drops: number; last: number } => {
    const { g, boss } = bossGame('cthulhu');
    const a = g.ecs.c.actor.get(boss)!;
    startMove(a, 'death');
    g.ecs.c.dead.set(boss, true);
    const out = { drops: 0, last: 0 };
    const forms = { drop: () => { out.drops++; out.last = a.frame; }, bitOf: () => 0.1 } as unknown as MatterForms;
    const points = { point: () => ({ x: 0, y: 3, z: 1 }), height: () => 12 } as unknown as BodyPoints;
    const cues = createBodyCues(g, points, {} as BodyTrails, forms);
    const clock = new DeathClock();
    const cue: BodyCue = { frame: 0, do: 'run', from: ['handL'], frames: 60, many: 2 };
    let time = 5;
    clock.tell(a, 0, time);
    cues.begin(boss, cue, time, () => clock.seconds);
    for (let steps = 0; steps < 75; steps += slow) {
      a.frame = Math.floor(steps);
      clock.tell(a, steps % 1, (time += 1 / 60));
      cues.update(time);
    }
    return out;
  };
  it('lasts as many frames of the death and lets go of as much, however slowly its scene is played', () => {
    for (const { drops, last } of [run(1), run(0.2)]) {
      expect(last).toBeGreaterThanOrEqual(54);
      expect(last).toBeLessThanOrEqual(60);
      expect(drops, 'about 120: a share of a drop is let go by chance').toBeGreaterThan(80);
      expect(drops).toBeLessThan(160);
    }
  });
  it('is over with the picture\'s clock once the body lies', () => {
    const clock = new DeathClock();
    const moves = { death: { frames: 80 } } as never;
    expect(clock.tell({ frame: 10, moves }, 0.5, 1)).toBeCloseTo(10.5 / 60);
    expect(clock.tell({ frame: 10, moves }, 0, 1.1), 'never back').toBeCloseTo(10.5 / 60);
    const lies = clock.tell({ frame: 79, moves }, 0, 3);
    expect(clock.tell({ frame: 79, moves }, 0, 3.5)).toBeCloseTo(lies + 0.5);
  });
});

describe('a change of phase', () => {
  const opening = { move: 'mi_go_unfold', frames: 100 } as never;
  it('hears the marks of its own act, and not those of a blow struck after it that makes the same sound', async () => {
    await loadCreatureModels([assetAt(getEntity('cthulhu')!, 0)!]);
    const model = loadedModel(assetAt(getEntity('cthulhu')!, 0)!)!;
    const wings = model.clips.get('cthulhu_wings')!;
    expect(wings.markers.snd_wings, 'the blow has the sound of the change').toBeDefined();
    expect(model.clips.get('phase')!.markers.snd_wings).toBeDefined();
    const [ear, player] = [markReader(), createModelPlayer(model)];
    const mats = new Float32Array(model.bones.length * 12);
    const heard: string[] = [];
    const heardIn: string[] = [];
    for (let f = 0; f < wings.frames; f++) {
      player.update({ time: 1 + f / 60, dt: 1 / 60, kind: 'attack', move: 'cthulhu_wings', frame: f, frames: wings.frames, travelled: 0, turned: 0, seed: 0 }, (name, clip) => {
        heard.push(name);
        heardIn.push(clip);
      });
    }
    layMarks(model, heard, mats, { id: 7, yaw: 0, scale: 1, time: 3, clips: heardIn });
    const marks = ear(3).filter((m) => m.name === 'wings');
    expect(marks.length).toBeGreaterThan(0);
    expect(marks.filter((m) => ofChange({ frames: 300, phasedAt: 0 }, m.clip))).toEqual([]);
    expect(ofChange({ frames: 100, phasedAt: 0 }, 'phase')).toBe(true);
  });
  it('that gives it another body hears the move that one opens with, while it opens with it', () => {
    const stood = { x: 0, z: 0, yaw: 0, frames: 40, opening };
    expect(ofChange({ frames: 60, phasedAt: 40, stood }, 'mi_go_unfold')).toBe(true);
    expect(ofChange({ frames: 60, phasedAt: 40, stood }, 'phase'), 'what it left behind is not it').toBe(false);
    expect(ofChange({ frames: 300, phasedAt: 40, stood }, 'mi_go_unfold')).toBe(false);
    expect(ofChange({ frames: 300, phasedAt: 200, stood }, 'phase'), 'a later change').toBe(true);
  });
});

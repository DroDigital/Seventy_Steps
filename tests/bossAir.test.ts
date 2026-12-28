/**
 * What of a great adversary goes in the air (docs/BOSS_MOTION.md; 2026-12-28): a flying polyp is borne over the ground as it goes, and stands
 * on its toes between whiles; Yog-Sothoth hangs over it; what hangs leans into its way as it slips a blow; a body with no trunk bends; what
 * is laid over a loop goes round with it; and a breath drawn in is held until it is let go. `?life=off` has none of it.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BORNE } from '../src/data/motion/airTuning';
import { motionOf } from '../src/data/motion/bossMotion';
import { castOf } from '../src/data/motion/casts';
import type { Motion } from '../src/data/motion/motionTypes';
import type { Variant } from '../src/data/registry';
import { createLoops, createRounds, layLoops, sayLoop } from '../src/render/models/life/loops';
import { addsOf } from '../src/render/models/life/gesture';
import { createLife } from '../src/render/models/life/modelLife';
import { createPosture } from '../src/render/models/life/posture';
import { createLay, createStand, solveStand, turnedBy } from '../src/render/models/life/stand';
import { layHover } from '../src/render/models/life/still';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { tidied } from '../src/render/models/skinStray';
import { EVADE } from '../src/systems/bossArena';
import { resolveCreature, toCombatant } from '../src/systems/creatures';
import { stepAt } from '../src/systems/travel';

const TICK = 1 / 60;
const DEG = Math.PI / 180;

/** Where all of it is after a tick: its joints as its body faces, and `skin`, what of it is ever near the ground, in the world: three numbers a point. */
interface Drawn { p: Float32Array; q: Float32Array; skin: Float32Array }

interface Flier {
  model: CreatureModel;
  /** So many ticks of it: metres to its left and ahead, and radians to its left, in each; and what else is said of each. */
  goes(ticks: number, left: number, ahead: number, turned: number, each?: (k: number) => Partial<PlayInput>): Drawn[];
  bone(name: string): number;
}

/** The model of `id` as the game reads it: its toes their own. */
function read(id: string): CreatureModel {
  const b = readFileSync(`public/creatures/models/${id}.s7m`);
  return tidied(parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer));
}
const models = new Map<string, CreatureModel>();
const modelFor = (id: string): CreatureModel => {
  if (!models.has(id)) models.set(id, read(id));
  return models.get(id)!;
};

/** What of its skin is ever near the ground and is its own: not the dust about it, nor what hangs on a chain. */
function underside(model: CreatureModel): readonly number[] {
  const [lod] = model.lods;
  if (!lod) return [];
  const loose = new Set(model.chains.flatMap((c) => [...c.bones]));
  return Array.from({ length: lod.verts }, (_, v) => v).filter((v) => {
    const main = lod.bones[v * 4]!;
    return lod.pos[v * 3 + 1]! < 0.3 * model.height && !/^(v_|gust|vort)/.test(model.bones[main]!.name) && !loose.has(main);
  });
}

function flier(id: string, motion: Motion = motionOf(id)!, living = true): Flier {
  const model = modelFor(id);
  const player = createModelPlayer(model, living ? createLife(model, motion, model.height, 0.3) : undefined);
  const stand = createStand(model.bones.length);
  const low = underside(model);
  const balls = (model.meta.globes as { balls: readonly (readonly number[])[] } | undefined)?.balls ?? [];
  const V = new Float32Array(3);
  let time = 1;
  let [x, z, yaw] = [0, 0, 0];
  const world = (out: Float32Array, o: number, px: number, py: number, pz: number): void => {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    out[o] = x + px * c + pz * s;
    out[o + 1] = py;
    out[o + 2] = z + pz * c - px * s;
  };
  return {
    model,
    bone: (name) => model.bones.findIndex((b) => b.name === name),
    goes: (ticks, left, ahead, turned, each) => Array.from({ length: ticks }, (_, k) => {
      time += TICK;
      const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
      x += left * c + ahead * s;
      z += ahead * c - left * s;
      yaw += turned;
      const pose = player.update({
        time, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: Math.hypot(left, ahead), moved: { left, ahead }, turned, seed: 0.3, stage: 0,
        quarry: { left: 0, up: 1.45, ahead: 2 + 0.7 * model.height }, ...each?.(k),
      });
      solveStand(model, pose, stand);
      const skin = new Float32Array((low.length || balls.length) * 3);
      if (!low.length) balls.forEach(([bone, , y, , r], i) => {
        const o = bone! * 3;
        world(skin, i * 3, stand.p[o]!, stand.p[o + 1]! + (y! - model.bones[bone!]!.at[1] - r!) * pose.scl[o]!, stand.p[o + 2]!);
      });
      const [lod] = model.lods;
      low.forEach((v, i) => {
        let [px, py, pz] = [0, 0, 0];
        for (let w = 0; w < 4; w++) {
          const share = lod!.weights[v * 4 + w]! / 255;
          if (!share) continue;
          const b = lod!.bones[v * 4 + w]!;
          const { at } = model.bones[b]!;
          const own = (c0: number): number => (lod!.pos[v * 3 + c0]! - at[c0]!) * pose.scl[b * 3 + c0]!;
          turnedBy(stand.q, b * 4, [own(0), own(1), own(2)], V);
          px += share * (stand.p[b * 3]! + V[0]!);
          py += share * (stand.p[b * 3 + 1]! + V[1]!);
          pz += share * (stand.p[b * 3 + 2]! + V[2]!);
        }
        world(skin, i * 3, px, py, pz);
      });
      return { p: stand.p.slice(), q: stand.q.slice(), skin };
    }),
  };
}

const numbers = (id: string): ReturnType<typeof toCombatant> => {
  const [, base, form] = /^(.+?)(?:_(eldritch|boss))?$/.exec(id)!;
  return toCombatant(resolveCreature(base!, form as Variant | undefined)!);
};

/** What is said of `f` as it steps aside to its left from a blow, as the game has it do. */
const slipping = (f: Flier): Drawn[] => {
  f.goes(60, 0, 0, 0);
  const ticks = f.goes(1, 0, 0, 0);
  for (let k = 0; k < EVADE.frames; k++) ticks.push(...f.goes(1, stepAt(EVADE.motion!, k), 0, 0, () => ({ kind: 'evade', move: 'evade', frame: k, frames: EVADE.frames })));
  return ticks;
};

/** How low the lowest of it is, of its height. */
const lowest = (model: CreatureModel, { skin }: Drawn): number => {
  let low = Infinity;
  for (let k = 1; k < skin.length; k += 3) low = Math.min(low, skin[k]!);
  return low / model.height;
};

/** The furthest that anything of it on the ground is dragged over it from `a` to `b`, of its height. */
function dragged(model: CreatureModel, a: Drawn, b: Drawn): number {
  let most = 0;
  for (let k = 0; k < a.skin.length; k += 3) {
    if (a.skin[k + 1]! > 0.004 * model.height || b.skin[k + 1]! > 0.004 * model.height) continue;
    most = Math.max(most, Math.hypot(a.skin[k]! - b.skin[k]!, a.skin[k + 2]! - b.skin[k + 2]!));
  }
  return most / model.height;
}

describe('what flies goes over the ground and does not touch it', () => {
  const WAYS = [['ahead', 0, 1, 0], ['aside', 0.6, 0, 0], ['back', 0, -0.6, 0], ['round', 0, 0, 130 * DEG * TICK], ['ahead and round', 0, 1, 60 * DEG * TICK]] as const;

  it.each(['flying_polyp', 'flying_polyp_boss', 'yog_sothoth'])('%s, whichever way it goes', (id) => {
    const f = flier(id);
    const step = numbers(id).speed * TICK;
    for (const [way, left, ahead, turned] of WAYS) {
      f.goes(90, 0, 0, 0);
      const low = f.goes(80, left * step, ahead * step, turned).map((d) => lowest(f.model, d));
      expect(Math.min(...low.slice(16)), way).toBeGreaterThan(0.012); // (all of them on it, before)
    }
  });

  it.each(['flying_polyp_boss', 'yog_sothoth'])('nor does %s as it hangs there', (id) => {
    const f = flier(id);
    expect(Math.min(...f.goes(400, 0, 0, 0).map((d) => lowest(f.model, d)))).toBeGreaterThan(0.012);
  });

  it('hangs higher than its clips have it by as much as is said, as it strikes too', () => {
    const p = createPosture(0);
    layHover(p, { far: 0.01, up: 0.01, every: 5, lift: 0.03 }, 2, 0, 1, 10, 1); // (it strikes: nothing is left of its wandering)
    expect(p.move[1]).toBeCloseTo(0.3);
    expect(p.move[0]).toBe(0);
  });
});

describe('a flying polyp', () => {
  const PADS = ['pad0', 'pad1', 'pad2', 'pad3', 'pad4'];
  const step = numbers('flying_polyp').speed * TICK;

  it('stands on its five toes, and heaves on them without one of them sliding', () => {
    const f = flier('flying_polyp');
    const ticks = f.goes(500, 0, 0, 0).slice(100);
    for (const d of ticks) expect(lowest(f.model, d)).toBeLessThan(0.01);
    for (let k = 1; k < ticks.length; k++) expect(dragged(f.model, ticks[k - 1]!, ticks[k]!), `${k}`).toBeLessThan(0.0012);
    const down = ticks.map((d) => PADS.filter((name) => d.p[f.bone(name) * 3 + 1]! < f.model.bones[f.bone(name)]!.at[1] + 0.006 * f.model.height).length);
    expect(Math.min(...down)).toBeGreaterThanOrEqual(3); // (one feels for the ground now and then)
    expect(down.filter((n) => n === 5).length).toBeGreaterThan(0.6 * down.length);
  });

  it('comes about slowly a toe at a time, and is not dragged round on them', () => {
    const f = flier('flying_polyp');
    f.goes(60, 0, 0, 0);
    const ticks = f.goes(400, 0, 0, 20 * DEG * TICK);
    const slid = ticks.slice(1).map((d, k) => dragged(f.model, ticks[k]!, d));
    expect(slid.reduce((sum, s) => sum + s, 0) / (ticks.length * TICK)).toBeLessThan(0.05); // (a share of its height a second; 0.12 at its rim, turned as one piece)
  });

  it('is up before it is out from over its toes, does not bob at every pause, and comes down one toe after another', () => {
    const f = flier('flying_polyp');
    f.goes(90, 0, 0, 0);
    const high = (d: Drawn): number => lowest(f.model, d);
    const off = f.goes(40, 0, step, 0);
    expect(high(off[9]!)).toBeGreaterThan(0.02); // (its toes were drawn in the floor, all the way: -0.022)
    expect(high(off[39]!)).toBeGreaterThan(0.03);
    for (let k = 0; k < 6; k++) {
      expect(Math.min(...f.goes(7, 0, 0, 0).map(high)), `pause ${k}`).toBeGreaterThan(0.03);
      f.goes(12, 0, step, 0);
    }
    const stops = f.goes(170, 0, 0, 0);
    const down = stops.map((d) => PADS.filter((name) => d.p[f.bone(name) * 3 + 1]! < f.model.bones[f.bone(name)]!.at[1] + 0.012 * f.model.height).length);
    expect(Math.abs(high(stops.at(-1)!))).toBeLessThan(0.003);
    expect(down.at(-1)).toBe(5);
    expect(new Set(down.slice(0, 90)).size).toBeGreaterThan(3); // (none, one or two, three or four, all)
  });

  it('is struck and strikes where it is drawn: no more than a hand off its clips as a blow lands, though it was in the air', () => {
    const f = flier('flying_polyp');
    const plain = flier('flying_polyp', undefined, false);
    const { moves } = numbers('flying_polyp');
    const base = f.bone('base') * 3 + 1;
    const blows = Object.entries(moves).filter(([name, m]) => name.startsWith('polyp_') && m?.hit);
    expect(blows.length).toBeGreaterThan(2);
    for (const [name, m] of blows) {
      const { frames, hit } = m!;
      const about = (k: number): Partial<PlayInput> => ({ kind: 'attack', move: name, frame: k, frames, window: hit!.window });
      f.goes(60, 0, step, 0);
      plain.goes(60, 0, step, 0);
      const [is, was] = [f.goes(frames, 0, 0, 0, about), plain.goes(frames, 0, 0, 0, about)];
      for (let k = hit!.window[0]; k < hit!.window[1]; k++) expect(Math.abs(is[k]!.p[base]! - was[k]!.p[base]!) / f.model.height, `${name}@${k}`).toBeLessThan(0.05);
    }
  });

  it('comes down on all five toes to stamp, out of the air too, and stands on them where they fell', () => {
    const f = flier('flying_polyp');
    const { frames, hit, motion } = numbers('flying_polyp').moves.polyp_stamp!;
    f.goes(60, 0, step, 0);
    const stamps: Drawn[] = [];
    for (let k = 0; k < frames; k++) stamps.push(...f.goes(1, 0, stepAt(motion!, k), 0, () => ({ kind: 'attack', move: 'polyp_stamp', frame: k, frames, window: hit!.window })));
    const down = (d: Drawn): number => PADS.filter((name) => d.p[f.bone(name) * 3 + 1]! < f.model.bones[f.bone(name)]!.at[1] + 0.012 * f.model.height).length;
    expect(down(stamps[8]!)).toBe(0); // (it is up as it draws itself in)
    for (let k = hit!.window[0]; k < hit!.window[1]; k++) expect(down(stamps[k]!), `${k}`).toBe(5);
    for (let k = hit!.window[1]; k < frames; k++) expect(dragged(f.model, stamps[k - 1]!, stamps[k]!), `${k}`).toBeLessThan(0.002);
  });

  it('is tossed about by its wind as it goes, never twice alike', () => {
    const [f, rail] = [flier('flying_polyp'), flier('flying_polyp', { ...motionOf('flying_polyp')!, borne: { ...motionOf('flying_polyp')!.borne!, heaves: 0 } })];
    const [base, crown] = [f.bone('base') * 3, f.bone('crown') * 3];
    const [flown, railed] = [f, rail].map((one) => one.goes(660, 0, step, 0).slice(60)) as [Drawn[], Drawn[]];
    const by = (c: number, from: number): number[] => flown.map((d, k) => (d.p[c]! - d.p[from]! - railed[k]!.p[c]! + railed[k]!.p[from]!) / f.model.height);
    const up = flown.map((d, k) => (d.p[base + 1]! - railed[k]!.p[base + 1]!) / f.model.height);
    expect(Math.max(...up) - Math.min(...up)).toBeGreaterThan(0.02);
    expect(Math.max(...up.map(Math.abs))).toBeLessThan(0.03); // (and never down on to the ground by it)
    expect(Math.max(...by(crown, base)) - Math.min(...by(crown, base))).toBeGreaterThan(0.04); // (over, to one side and the other)
    for (let lag = 60; lag <= 300; lag += 10) { // (there is no lag at which it comes round again)
      const apart = up.slice(lag).reduce((sum, v, k) => sum + Math.abs(v - up[k]!), 0) / (up.length - lag);
      expect(apart, `${lag}`).toBeGreaterThan(0.001);
    }
  });

  it('has the gusts about it go along with it, and stand on the ground', () => {
    const f = flier('flying_polyp');
    const [hub, base] = [f.bone('v_hub') * 3, f.bone('base') * 3];
    f.goes(60, 0, 0, 0);
    const off = f.goes(40, 0, step, 0).at(-1)!;
    expect(off.p[hub + 1]! / f.model.height).toBeCloseTo(f.model.bones[f.bone('v_hub')]!.at[1] / f.model.height, 1);
    expect(off.p[base + 1]! - f.model.bones[f.bone('base')]!.at[1]).toBeGreaterThan(0.04 * f.model.height);
    expect(Math.abs(off.p[hub]! - off.p[base]!) / f.model.height).toBeLessThan(0.02);
  });
});

describe('what hangs in the air and slips a blow', () => {
  it.each(['flying_polyp', 'flying_polyp_boss', 'whisperer_eldritch', 'haunter_of_the_dark', 'umr_at_tawil'])('%s leans into its way at once', (id) => {
    const top = { flying_polyp: 'crown', flying_polyp_boss: 'crown', whisperer_eldritch: 'head', haunter_of_the_dark: 'hood', umr_at_tawil: 'sp7' }[id]!;
    const f = flier(id);
    const hips = f.bone(motionOf(id)!.rig!.hips!);
    const head = f.bone(top);
    expect(head).toBeGreaterThan(-1);
    const far = ({ p }: Drawn): number => (p[head * 3]! - p[hips * 3]!) / f.model.height;
    const [before, ...slips] = slipping(f).map(far);
    const leans = slips.map((v) => v - before!);
    expect(Math.min(...leans.slice(0, 8))).toBeGreaterThan(-0.012); // (0.033 the other way first, reared up as a rat gathers itself)
    expect(Math.max(...leans.slice(3, 9))).toBeGreaterThan(0.012);
  });
});

describe('a body with no trunk', () => {
  const COLUMN = ['s0', 's1', 's2', 's3', 's4'];
  const colour = motionOf('colour_out_of_space')!;
  const bends: Motion = { ...colour, waves: [], habits: [], soft: [], rig: { ...colour.rig, hips: 'whorl', trunk: COLUMN, beside: /^lick\d[abc]$/, follows: 0.07 } };

  it('bends up its length as it is flung aside, its foot first and its top last', () => {
    const f = flier('colour_out_of_space', bends);
    const ticks = slipping(f);
    /** How far bone `i` of the column is laid over against the one under it. */
    const bent = (d: Drawn, i: number): number => {
      const [a, b] = [f.bone(COLUMN[i - 1]!) * 4, f.bone(COLUMN[i]!) * 4];
      const { q } = d;
      return -2 * (q[a + 3]! * q[b + 2]! - q[a + 2]! * q[b + 3]! - q[a]! * q[b + 1]! + q[a + 1]! * q[b]!);
    };
    const when = [1, 4].map((i) => {
      const own = ticks.slice(0, 16).map((d) => bent(d, i) - bent(ticks[0]!, i));
      const most = Math.max(...own.map(Math.abs));
      return own.findIndex((v) => Math.abs(v) > 0.6 * most);
    });
    expect(when[1]!).toBeGreaterThan(when[0]!);
  });

  it('takes along what stands beside it', () => {
    /** How far a flame's tip strays from the column at its own height, of the height, as it is flung aside. */
    const strays = (motion: Motion): number => {
      const f = flier('colour_out_of_space', motion);
      const [tip, by] = [f.bone('lick0c') * 3, f.bone('s3') * 3];
      const off = ({ p }: Drawn): number => p[tip]! - p[by]!;
      const [before, ...slips] = slipping(f).map(off);
      return Math.max(...slips.map((v) => Math.abs(v - before!))) / f.model.height;
    };
    expect(strays(bends)).toBeLessThan(0.6 * strays({ ...bends, rig: { ...bends.rig, beside: undefined } }));
  });

  it('that hangs is laid over as a chest is, and what hangs from it comes after', () => {
    const quiet: Motion = { ...motionOf('whisperer_eldritch')!, waves: [], habits: [], soft: [], adds: {}, gaze: null };
    /** How far each of its bones is laid over to its left, degrees, as it slips a blow: what is laid on it, without what its clip does. */
    const laid = (name: string): number[] => {
      const [f, plain] = [flier('whisperer_eldritch', quiet), flier('whisperer_eldritch', quiet, false)];
      const over = ({ q }: Drawn): number => (-2 * Math.asin(Math.max(-1, Math.min(1, q[f.bone(name) * 4 + 2]!)))) / DEG;
      const [is, was] = [slipping(f).map(over), slipping(plain).map(over)];
      return is.map((v, k) => v - was[k]!);
    };
    const [body, tail] = [laid('thorax'), laid('abd4')];
    const most = Math.max(...body.slice(0, 14));
    expect(most).toBeGreaterThan(8);
    const by = (v: readonly number[]): number => v.findIndex((x) => x > 0.5 * most);
    expect(by(tail) < 0 || by(tail) > by(body) + 2, `${by(body)} ${by(tail)}`).toBe(true); // (it was one piece)
  });

  it('and looks aside with a head sunk in its breast, takes that some of the way round with it, and what hangs from it stays behind', () => {
    const looks = (left: number): Drawn => {
      const f = flier('haunter_of_the_dark');
      const { height } = f.model;
      return f.goes(140, 0, 0, 0, () => ({ quarry: { left: left * height, up: 0.6 * height, ahead: 2 * height } })).at(-1)!;
    };
    const f = flier('haunter_of_the_dark');
    const [ahead, aside] = [looks(0), looks(2)];
    const round = (name: string): number => {
      const yaw = (d: Drawn): number => {
        const [x, y, z, w] = d.q.slice(f.bone(name) * 4, f.bone(name) * 4 + 4) as unknown as [number, number, number, number];
        return Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)) / DEG;
      };
      return yaw(aside) - yaw(ahead);
    };
    expect(round('hood')).toBeGreaterThan(30);
    expect(round('mass')).toBeGreaterThan(5); // (its eye went round in a bulk that knew nothing of it)
    expect(round('mass')).toBeLessThan(0.4 * round('hood'));
    expect(Math.abs(round('skirt'))).toBeLessThan(0.5 * round('mass'));
  });
});

describe('strokes laid over loops', () => {
  it('are as loud as the loop is, go round with it, and run on as it fades', () => {
    const model = modelFor('whisperer_eldritch');
    const fly = model.clips.get('fly')!;
    const adds = addsOf(model, { fly: [{ from: 0, to: fly.frames, round: true, does: [{ bones: /^thorax$/, turn: [0, 0, 10], beats: 2, side: 'own' }, { bones: /^head$/, turn: [5, 0, 0] }] }] });
    const [thorax, head] = ['thorax', 'head'].map((n) => model.bones.findIndex((b) => b.name === n));
    const [loops, rounds] = [createLoops(), createRounds()];
    const laid = (frame: number, loud: number): [number, number] => {
      sayLoop(loops, 0, fly, frame, loud);
      const lay = createLay(model.bones.length);
      layLoops(rounds, adds, loops, TICK, 1, lay, new Float32Array(3), 1);
      return [lay.turn[thorax! * 3 + 2]! / DEG, lay.turn[head! * 3]! / DEG];
    };
    expect(laid(10, 1)[0]).toBeCloseTo(10); // (a quarter of the first of two beats in eighty frames)
    expect(laid(10, 1)[1]).toBeCloseTo(5);
    expect(laid(fly.frames, 1)[0]).toBeCloseTo(laid(0, 1)[0]); // (and nothing jumps where it goes round)
    for (let f = 0; f <= 20; f++) laid(f, 1);
    const fading = [1, 2, 3, 4].map(() => laid(20, 0)[1]);
    expect(fading[0]!).toBeLessThan(5);
    expect(fading[0]!).toBeGreaterThan(3);
    expect(fading[3]!).toBeLessThan(fading[0]!);
  });

  it.each([['whisperer_eldritch', 'thorax', 'wingF1L', 'fly', 80], ['haunter_of_the_dark', 'mass', 'wingL2', 'idle', 240]] as const)('%s is hauled up by the stroke down of its wings', (id, body, tip, _loop, frames) => {
    const f = flier(id, { ...motionOf(id)!, hover: null, habits: [] });
    const [b, w] = [f.bone(body) * 3 + 1, f.bone(tip) * 3 + 1];
    const ticks = f.goes(60 + 2 * frames, 0, 0, 0, () => ({ aloft: true })).slice(60);
    const mean = (v: readonly number[]): number => v.reduce((s, x) => s + x, 0) / v.length;
    const wing = ticks.map(({ p }) => p[w]! - p[b]!);
    const rise = ticks.map(({ p }, k) => p[b]! - ticks[Math.max(0, k - 1)]!.p[b]!);
    const down = rise.filter((_, k) => k > 0 && wing[k]! < wing[k - 1]!);
    const up = rise.filter((_, k) => k > 0 && wing[k]! > wing[k - 1]!);
    expect(mean(down)).toBeGreaterThan(0); // (they had it sink with them)
    expect(mean(up)).toBeLessThan(0);
  });
});

describe('a cast that runs into its own blow', () => {
  it('is held to its end, and burst from', () => {
    const { moves } = numbers('flying_polyp_boss');
    const [gale, burst] = [moves.polyp_gale!, moves.polyp_gale_burst!];
    expect(gale.then).toBe('polyp_gale_burst');
    const cast = castOf(gale)!;
    expect(cast.leads).toBe('polyp_gale_burst');
    const own = motionOf('flying_polyp_boss')!;
    const still = { waves: [], habits: [], soft: [], hover: null, gaze: null, breath: null, borne: null }; // (and no wind of its own: that has it up and down for reasons of its own)
    /** How far its joints are, one with another, from where they are without its cast: in each picture of the first, and of the second until that strikes. */
    const thrown = (casts: Motion['casts']): [number[], number[]] => {
      const [with_, without] = [casts, null].map((c) => {
        const f = flier('flying_polyp_boss', { ...own, casts: c, ...still });
        f.goes(40, 0, 0, 0);
        const first = f.goes(gale.frames, 0, 0, 0, (k) => ({ kind: 'attack', move: 'polyp_gale', frame: k, frames: gale.frames, cast }));
        const { window } = burst.hit!;
        return [first, f.goes(window[0] + 1, 0, 0, 0, (k) => ({ kind: 'attack', move: 'polyp_gale_burst', frame: k, frames: burst.frames, window }))];
      });
      const { height } = modelFor('flying_polyp_boss');
      const apart = (a: Drawn, b: Drawn): number => a.p.reduce((sum, v, k) => sum + Math.abs(v - b.p[k]!), 0) / a.p.length / height;
      return [0, 1].map((i) => with_![i]!.map((d, k) => apart(d, without![i]![k]!))) as [number[], number[]];
    };
    const [first, then] = thrown(own.casts);
    const [, loose] = thrown({ ...own.casts!, coils: false });
    const end = first.at(-1)!;
    expect(end).toBeGreaterThan(0.6 * Math.max(...first));
    expect(then[3]!).toBeGreaterThan(0.6 * end); // (nothing is let go of between the two...)
    expect(loose[3]!).toBeLessThan(0.4 * end); // (...as it was, before it had burst)
    expect(then.at(-1)!).toBeLessThan(0.4 * end); // (and it strikes where its clip has it)
  });
});

describe('a body only just come into sight', () => {
  it('is not flung about by a blow it begins in the next picture', () => {
    const { moves } = numbers('flying_polyp_boss');
    const { frames, hit } = moves.polyp_lash!;
    const lashes = (before: number): Drawn[] => {
      const f = flier('flying_polyp_boss');
      f.goes(before, 0, 0, 0);
      return f.goes(30, 0, 0, 0, (k) => ({ kind: 'attack', move: 'polyp_lash', frame: k, frames, window: hit!.window }));
    };
    const { height } = modelFor('flying_polyp_boss');
    const [at, later] = [lashes(1), lashes(40)];
    at.forEach((d, k) => {
      const most = d.p.reduce((far, v, i) => Math.max(far, Math.abs(v - later[k]!.p[i]!)), 0) / height;
      expect(most, `${k}`).toBeLessThan(0.3); // (the end of a limb by more than all its height, before: the way there from its bind pose was taken for its own speed)
    });
  });
});

describe('the wind', () => {
  it('holds a body no higher in a blow than it is struck at', () => {
    for (const id of ['flying_polyp', 'flying_polyp_boss']) expect(motionOf(id)!.borne!.high * BORNE.strikes, id).toBeLessThanOrEqual(0.05);
  });
});

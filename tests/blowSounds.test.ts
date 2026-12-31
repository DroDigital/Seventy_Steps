import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARM_VOICE, BLOW_MIX, GUARD_MIX, MATTER_VOICE, TURNS, type Striker } from '../src/data/blowSounds';
import type { Matter } from '../src/data/impact';
import { CARRY, STRAY } from '../src/data/impactMix';
import { IMPACT_SETS } from '../src/data/impactSamples';
import { SAMPLE_LEVELS } from '../src/data/sampleLevels';
import { fileOf, SAMPLE_SETS, type SampleSetId } from '../src/data/samples';
import { takeTrims } from '../src/data/takeTrim';
import { AUDIO, SIM } from '../src/data/tuning';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { airAt, blowLayers, carried, crowded, depthOf, guardLayers, heardAt, nextTurn, partAt, strayed, STRUCK, turned, type Blow, type BlowLayer } from '../src/render/audio/blows';
import { ceilingCurve } from '../src/render/audio/engine';
import { pickTake } from '../src/render/audio/sampler';

const ARMS = Object.keys(ARM_VOICE) as Striker[];
const MATTERS = Object.keys(MATTER_VOICE) as Matter[];
const blow = (o: Partial<Blow> = {}): Blow => ({ striker: 'cane', matter: 'flesh', part: 'trunk', outcome: 'hit', damage: 22, heavy: false, chop: false, size: 0.5, great: false, ...o });
const sets = (l: readonly BlowLayer[]): string[] => l.map((x) => x.set);
const levels: Record<string, { sec: number; peak: number; rms: number }> = SAMPLE_LEVELS;
/** How loud a layer is as it plays, dBFS: its set's mean take, its set's gain, its own. */
const loud = (l: BlowLayer): number => {
  const set = SAMPLE_SETS[l.set];
  const trims = takeTrims(set);
  const mean = set.files.reduce((n, f) => n + levels[fileOf(f)]!.rms + trims[f]!, 0) / set.files.length;
  return mean + 20 * Math.log10(set.gain * l.gain);
};

describe('a landed blow (docs/IMPACT.md §6: render/audio/blows.ts)', () => {
  it('every arm on every matter gives its own crack, the weight behind it and what it did, for every blow that lands', () => {
    for (const striker of ARMS) {
      for (const matter of MATTERS) {
        for (const outcome of STRUCK) {
          for (const heavy of [false, true]) {
            const l = blowLayers(blow({ striker, matter, outcome, heavy, damage: heavy ? 60 : 22, chop: striker === 'axe' }));
            const name = `${striker} on ${matter}, ${outcome}`;
            expect(l.some((x) => x.carry === 'crack'), `${name}: a crack`).toBe(true);
            expect(l.some((x) => x.carry === 'body'), `${name}: a body`).toBe(true);
            expect(sets(l).some((s) => s === MATTER_VOICE[matter].opens || s === MATTER_VOICE[matter].crushes), `${name}: what it met`).toBe(true);
            expect(l[0]!.delay, `${name}: it is heard as it lands`).toBe(0);
            for (const x of l) {
              expect(x.gain, `${name}: ${x.set}`).toBeGreaterThan(0);
              expect(x.gain, `${name}: ${x.set}`).toBeLessThanOrEqual(BLOW_MIX.most);
              expect(x.pitch, `${name}: ${x.set}`).toBeGreaterThan(0.5);
              expect(x.pitch, `${name}: ${x.set}`).toBeLessThan(1.5);
              expect(x.delay, `${name}: ${x.set}`).toBeLessThan(0.12);
            }
          }
        }
      }
    }
  });

  it('no two arms sound alike on the same body, and no two matters under the same arm', () => {
    for (const matter of MATTERS) {
      const own = ARMS.map((striker) => JSON.stringify(blowLayers(blow({ striker, matter }))));
      expect(new Set(own).size, matter).toBe(ARMS.length);
    }
    for (const striker of ARMS) {
      const own = MATTERS.map((matter) => JSON.stringify(blowLayers(blow({ striker, matter }))));
      expect(new Set(own).size, striker).toBe(MATTERS.length);
    }
  });

  it('an edge opens and a stick crushes', () => {
    for (const matter of MATTERS) {
      expect(sets(blowLayers(blow({ striker: 'razor', matter }))), matter).toContain(MATTER_VOICE[matter].opens);
      expect(sets(blowLayers(blow({ striker: 'razor', matter }))), matter).not.toContain(MATTER_VOICE[matter].crushes);
      expect(sets(blowLayers(blow({ striker: 'cane', matter }))), matter).toContain(MATTER_VOICE[matter].crushes);
      expect(sets(blowLayers(blow({ striker: 'cane', matter }))), matter).not.toContain(MATTER_VOICE[matter].opens);
    }
  });

  it('the harder the blow the louder all of it; a last blow, a riposte and a head have more in them; a limb less weight', () => {
    const body = (b: Partial<Blow>): number => blowLayers(blow(b)).find((l) => l.set === 'blowBody')!.gain;
    expect(body({ damage: 60, heavy: true })).toBeGreaterThan(body({ damage: 10 }) * 1.15);
    expect(body({ part: 'limb' })).toBeLessThan(body({}));
    expect(sets(blowLayers(blow({ outcome: 'kill' })))).toContain('killFlesh');
    expect(sets(blowLayers(blow({ outcome: 'kill', matter: 'chitin' })))).toContain('killChitin');
    expect(sets(blowLayers(blow({ part: 'head' })))).toContain('boneCrush');
    expect(sets(blowLayers(blow({ part: 'head', striker: 'cutlass' })))).toContain('boneCut');
    expect(sets(blowLayers(blow({ part: 'head', matter: 'slime' })))).not.toContain('boneCrush');
    expect(blowLayers(blow({ outcome: 'riposte' })).length).toBeGreaterThan(blowLayers(blow()).length);
    expect(blowLayers(blow({ outcome: 'interrupted' })).length).toBeGreaterThan(0); // (a wind-up broken by a ball is a ball that landed)
    expect(depthOf(3)).toBeLessThan(depthOf(0.4));
  });

  it('what meets no body gives nothing here', () => {
    for (const outcome of ['dodged', 'blocked', 'parried', 'guardBreak'] as const) expect(blowLayers(blow({ outcome })), outcome).toEqual([]);
  });

  it('a critical strike and silver have a sign of their own, on every matter, as loud whichever way the blow falls and on each of those struck at once', () => {
    for (const matter of MATTERS) {
      const plain = blowLayers(blow({ matter }));
      const [keen, silver] = [blowLayers(blow({ matter, keen: true })), blowLayers(blow({ matter, striker: 'revolver', silver: true }))];
      expect(plain.some((l) => l.whole), matter).toBe(false);
      const sign = keen.filter((l) => l.whole);
      expect(sets(sign), matter).toEqual(['chop', MATTER_VOICE[matter].also[0]]);
      expect(sign[0]!.pitch, matter).toBeGreaterThan(plain[0]!.pitch * 1.15); // (it stands over the blow)
      expect(sets(silver.filter((l) => l.whole)), matter).toEqual(['silverSear']);
      for (const layers of [keen, silver]) {
        const told = layers.filter((l) => l.whole);
        for (let turn = 0; turn < TURNS.length; turn++) expect(turned(layers, matter, turn).filter((l) => l.whole), `${matter}, turn ${turn}`).toEqual(told);
        for (const nth of [1, 2, 3]) expect(sets(crowded(layers, nth, MATTER_VOICE[matter].last).filter((l) => l.whole)), `${matter}, the ${nth + 1}th struck`).toEqual(sets(told));
      }
    }
  });

  it('the part is the height it landed at', () => {
    expect([partAt(1.7, 1.8), partAt(1.1, 1.8), partAt(0.4, 1.8)]).toEqual(['head', 'trunk', 'limb']);
  });

  it('no layer is over full scale, and all of a blow together leaves the last compressor its room: a light one under -9 dBFS, the heaviest under -5', () => {
    for (const striker of ARMS) {
      for (const matter of MATTERS) {
        for (const [o, most] of [[{ damage: 10 }, -9], [{ damage: 90, heavy: true, outcome: 'kill', great: true }, -5]] as const) {
          const l = blowLayers(blow({ striker, matter, ...o }));
          for (const x of l) expect(loud(x), `${striker} on ${matter}: ${x.set}`).toBeLessThan(-10);
          const sum = 10 * Math.log10(l.reduce((n, x) => n + 10 ** (loud(x) / 10), 0));
          expect(sum, `${striker} on ${matter} (${o.damage})`).toBeLessThan(most);
          expect(sum, `${striker} on ${matter} (${o.damage})`).toBeGreaterThan(-24); // ...and none is lost
        }
      }
    }
  });
});

describe('far off, in a crowd, and again', () => {
  it('the crack is lost first, then what it did; far off only the weight of it is left, and duller', () => {
    const l = blowLayers(blow({ striker: 'axe', damage: 60, heavy: true }));
    const kinds = (m: number): Set<string> => new Set(heardAt(l, m).map((x) => x.carry));
    expect(kinds(5)).toEqual(new Set(['crack', 'body', 'matter']));
    expect(heardAt(l, 5).map((x) => x.gain)).toEqual(l.map((x) => x.gain)); // (as far as the camera stands, whole)
    expect(kinds(CARRY.crack[1] + 1).has('crack')).toBe(false);
    expect(kinds(CARRY.matter[1] + 1)).toEqual(new Set(['body']));
    expect(heardAt(l, 60)).toEqual([]);
    for (const m of [8, 12, 16, 20, 30, 40]) {
      expect(carried('crack', m), `${m} m`).toBeLessThanOrEqual(carried('matter', m));
      expect(carried('matter', m), `${m} m`).toBeLessThanOrEqual(carried('body', m));
    }
    expect(airAt(5)).toBeGreaterThan(15000);
    expect(airAt(30)).toBeLessThan(airAt(15));
    expect(airAt(30)).toBeLessThan(3000);
  });

  it('several struck in one swing: the first whole, the rest less and later, and every last blow heard', () => {
    const l = blowLayers(blow({ striker: 'axe', outcome: 'kill', damage: 60 }));
    const of = [0, 1, 2, 3, 4].map((n) => crowded(l, n, 'killFlesh'));
    expect(of[0]).toEqual(l);
    for (let n = 1; n < 5; n++) {
      expect(of[n]!.length).toBeLessThan(l.length);
      expect(sets(of[n]!)).toContain('killFlesh');
      expect(sets(of[n]!)).not.toContain('blowBody');
      expect(Math.min(...of[n]!.map((x) => x.delay))).toBeGreaterThan((n - 1) * 0.01);
    }
    expect(of.reduce((n, x) => n + x.length, 0)).toBeLessThan(AUDIO.polyphony); // five killed at once leave voices for the rest
    const power = (x: readonly BlowLayer[]): number => x.reduce((n, y) => n + 10 ** (loud(y) / 10), 0);
    expect(10 * Math.log10(of.reduce((n, x) => n + power(x), 0) / power(l))).toBeLessThan(4); // and are not five times as loud
  });

  it('no two in a row the same: another take each time, and its level, rate and instants stray', () => {
    let s = 5;
    const rand = (): number => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (const [id, set] of Object.entries(IMPACT_SETS)) {
      expect(set.files.length, id).toBeGreaterThanOrEqual(2);
      let last: string[] = [];
      for (let i = 0; i < 60; i++) {
        const now = pickTake(set.files, last, rand)!;
        expect(now, id).not.toBe(last[0]);
        if (set.files.length >= 4) expect(last, id).not.toContain(now);
        last = [now, ...last].slice(0, 2);
      }
    }
    const l = blowLayers(blow());
    const [a, b] = [strayed(l, rand), strayed(l, rand)];
    expect(a).not.toEqual(b);
    for (const x of [a, b]) {
      expect(x[0]!.delay).toBe(0);
      x.forEach((y, i) => {
        expect(Math.abs(20 * Math.log10(y.gain / l[i]!.gain))).toBeLessThanOrEqual(STRAY.db + STRAY.lean + 1e-9);
        expect(Math.abs(y.pitch / l[i]!.pitch - 1)).toBeLessThanOrEqual(STRAY.rate + 1e-9);
      });
    }
  });

  it('and it does not fall the same way twice: another part of it leads, neither of the last two again, as loud as it was, and a last blow whole', () => {
    let s = 11;
    const rand = (): number => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    let last: number[] = [];
    const taken = new Set<number>();
    for (let i = 0; i < 80; i++) {
      const turn = nextTurn(last, rand);
      expect(last).not.toContain(turn);
      taken.add(turn);
      last = [turn, ...last].slice(0, 2);
    }
    expect(taken.size).toBe(TURNS.length);
    const power = (l: readonly BlowLayer[]): number => 10 * Math.log10(l.reduce((n, x) => n + 10 ** (loud(x) / 10), 0));
    for (const striker of ARMS) {
      for (const matter of MATTERS) {
        const whole = blowLayers(blow({ striker, matter }));
        const all = TURNS.map((_, i) => turned(whole, matter, i));
        for (const l of all) expect(Math.abs(power(l) - power(whole)), `${striker} on ${matter}`).toBeLessThan(3.5);
        const shape = (l: readonly BlowLayer[]): number[] => (['crack', 'matter', 'body'] as const).map((k) => power(l.filter((x) => x.carry === k)) - power(l));
        all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
          const apart = Math.max(...shape(a).map((x, k) => Math.abs(x - shape(b)[k]!)), Math.abs(12 * Math.log2(a[0]!.pitch / b[0]!.pitch)));
          expect(apart, `${striker} on ${matter}`).toBeGreaterThan(1.5); // (decibels of one part against the whole, or semitones)
        }));
      }
    }
    const end = blowLayers(blow({ outcome: 'kill' }));
    for (let i = 0; i < TURNS.length; i++) expect(turned(end, 'flesh', i).find((l) => l.set === 'killFlesh')).toEqual(end.find((l) => l.set === 'killFlesh'));
  });

  it('the bus never lets a pile of blows past its ceiling, and does not touch a quiet one', () => {
    const curve = ceilingCurve();
    expect(Math.max(...curve)).toBeLessThan(0.9);
    expect(curve[2048 + 128]).toBeCloseTo((128 / 2048) * 4, 3); // (a quarter of full scale goes through as it is)
    for (let i = 1; i < curve.length; i++) expect(curve[i]).toBeGreaterThanOrEqual(curve[i - 1]!);
  });
});

describe('a guard, a wall, the air', () => {
  it('a guard is the arm that holds it, a parry rings, a broken one goes', () => {
    expect(sets(guardLayers('blocked', 'wood', 0.5, 0.5))).toEqual(['guardWood', 'blowBody']);
    expect(sets(guardLayers('blocked', 'steel', 0.5, 0.5))).toEqual(['guardSteel', 'blowBody']);
    expect(sets(guardLayers('parried', 'wood', 0.5, 0.5))).toEqual(['parryWood', 'parry']);
    expect(sets(guardLayers('parried', 'steel', 0.5, 0.5))).toEqual(['parrySteel', 'parry']);
    expect(sets(guardLayers('guardBreak', 'wood', 1, 1))).toContain('guardBreak');
    expect(guardLayers('hit', 'wood', 1, 1)).toEqual([]);
    expect(guardLayers('blocked', 'wood', 1, 1)[1]!.gain).toBeGreaterThan(guardLayers('blocked', 'wood', 0, 1)[1]!.gain);
    expect(GUARD_MIX.turned.bell).toBeLessThan(GUARD_MIX.turned.ring);
  });

  it("every arm he can carry has its voice, and its air is loudest as its blow lands: it begins inside the move and is not over before the blow", () => {
    for (const id of WEAPON_IDS) {
      const arm = ARM_VOICE[id as Striker];
      expect(arm, id).toBeDefined();
      const sec = SAMPLE_SETS[arm.swing].files.reduce((n, f) => n + levels[fileOf(f)]!.sec, 0) / SAMPLE_SETS[arm.swing].files.length;
      for (const [name, def] of Object.entries(armedMoves(id))) {
        if (!/^(light|heavy)/.test(name) || !def.hit) continue;
        const start = Math.max(0, def.hit.window[0] - arm.lead);
        expect(start + sec * SIM.hz, `${id} ${name}`).toBeGreaterThan(def.hit.window[0]);
        expect(start + sec * SIM.hz, `${id} ${name}`).toBeLessThan(def.frames + 14);
      }
    }
  });

  it('every set a blow, a guard or a wall can ask for is there, measured and credited', () => {
    const credits = readFileSync('public/audio/CREDITS.md', 'utf8') + readFileSync('public/audio/made/CREDITS.md', 'utf8');
    for (const [id, set] of Object.entries(IMPACT_SETS)) {
      for (const f of set.files) {
        expect(existsSync(`public/audio/${fileOf(f)}.mp3`), `${id}: ${f}`).toBe(true);
        expect(levels[fileOf(f)], `${id}: ${f}`).toBeDefined();
        expect(credits, `${id}: ${f}`).toContain(`\`${fileOf(f)}.mp3\``);
      }
    }
    const asked: SampleSetId[] = [...Object.values(ARM_VOICE).flatMap((a) => [a.strike, a.wall, a.timber, a.swing]), ...Object.values(MATTER_VOICE).flatMap((m) => [m.opens, m.crushes, m.last, ...m.under])];
    for (const id of asked) expect(SAMPLE_SETS[id]?.files.length, id).toBeGreaterThan(0);
  });
});

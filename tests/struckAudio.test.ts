import { describe, expect, it } from 'vitest';
import { SAMPLE_SETS } from '../src/data/samples';
import { STRUCK_MIX, STRUCK_SOUNDS } from '../src/data/struckSounds';
import type { BlowLayer } from '../src/render/audio/blows';
import type { ImpactEar } from '../src/render/audio/impactEar';
import { createStruckAudio, ringOf, struckLayers } from '../src/render/audio/struckAudio';
import { layStruckHim, type Zone } from '../src/render/struckHim';
import type { GameEvents } from '../src/systems/components';
import { scriptedGame } from './helpers';

const ZONES = Object.keys(STRUCK_SOUNDS) as Zone[];
const sets = (l: readonly BlowLayer[]): string[] => l.map((x) => x.set);
const s = (zone: Zone, weight = 0.6, o: { edged?: boolean; guarded?: boolean } = {}) => ({ zone, weight, edged: false, guarded: false, ...o });

function heardOf() {
  const { g, player, deepOne } = scriptedGame();
  const log: { sets: string[]; at: unknown }[] = [];
  const [dazed, rung, old]: [number[], number[], GameEvents['Hit'][]] = [[], [], []];
  const ear: ImpactEar = { lay: (l, at) => { log.push({ sets: sets(l), at }); return true; }, ready: () => true, metres: () => 5, side: () => 0 };
  const down: number[] = [];
  const audio = createStruckAudio({ g, ear, right: { x: -1, y: 0, z: 0 }, daze: (a) => void dazed.push(a), ring: () => void rung.push(1), before: (e) => void old.push(e), fell: () => void down.push(1) });
  const hit = (o: Partial<GameEvents['Hit']> = {}): GameEvents['Hit'] => ({ attacker: deepOne, target: player, outcome: 'hit', damage: 20, ...o });
  const lay = (time: number, zone: Zone, o: { edged?: boolean; guarded?: boolean; weight?: number } = {}): void => layStruckHim({ time, zone, at: { x: 0, y: 1, z: 0 }, dir: { x: 0, y: 0, z: -1 }, weight: 0.6, edged: false, guarded: false, ...o });
  return { g, audio, log, dazed, rung, old, down, hit, lay, deepOne };
}

describe('the blows he takes, from inside (docs/IMPACT.md §4: render/audio/struckAudio.ts)', () => {
  it('each part of him answers in its own way, and not as flesh at arm’s length', () => {
    const own = ZONES.map((z) => JSON.stringify(sets([...struckLayers(s(z)).knock, ...struckLayers(s(z)).voice])));
    expect(new Set(own).size).toBe(ZONES.length - 2); // (the two arms are alike, and the two legs)
    for (const z of ZONES) {
      const { knock, voice } = struckLayers(s(z));
      expect(voice.length, z).toBeGreaterThan(0);
      for (const x of [...knock, ...voice]) {
        expect(SAMPLE_SETS[x.set].files.length, x.set).toBeGreaterThan(1);
        expect(x.gain, `${z}: ${x.set}`).toBeLessThanOrEqual(1);
        expect(['flesh', 'fleshCrush', 'wetCrush', 'smack'], z).not.toContain(x.set);
      }
    }
    expect(sets(struckLayers(s('chest')).knock)).toContain('himRibs');
    expect(sets(struckLayers(s('head')).knock)).toContain('himHead');
  });

  it('the belly: the deepest thud, no breath at all, then one, the later the harder it was', () => {
    const { knock, voice } = struckLayers(s('belly', 1));
    const low = knock.find((x) => x.set === 'blowBody')!;
    for (const z of ZONES.filter((x) => x !== 'belly')) for (const x of struckLayers(s(z, 1)).knock.filter((y) => y.set === 'blowBody')) expect(low.pitch, z).toBeLessThan(x.pitch);
    expect(sets(voice)).toEqual(['breathIn']);
    expect(voice[0]!.delay).toBeGreaterThan(0.6);
    expect(struckLayers(s('belly', 0)).voice[0]!.delay).toBeLessThan(voice[0]!.delay);
  });

  it('an edge opens the cloth; on his guard it is a sleeve and a breath; a head rings only for a blow worth it', () => {
    expect(sets(struckLayers(s('chest', 0.6, { edged: true })).knock)).toContain('himCut');
    expect(sets(struckLayers(s('chest')).knock)).not.toContain('himCut');
    expect(sets(struckLayers(s('armL', 0.6, { guarded: true, edged: true })).knock)).toEqual(['himCloth']);
    expect(ringOf(0.1)).toBeNull();
    const ring = ringOf(1)!;
    expect(ring.reduce((n, l) => n + l.gain, 0)).toBeLessThanOrEqual(0.0301); // (-30 dBFS at the most: under everything)
    expect(Math.max(...ring.map((l) => l.dur))).toBeLessThan(3);
  });

  it('a blow waits for its place on him: found, it is that; not found in time, what was heard before', () => {
    const h = heardOf();
    expect(h.audio.hit(h.hit())).toBe(true);
    h.lay(10, 'head');
    h.audio.update(10);
    expect(h.log[0]!.sets).toContain('himHead');
    expect(h.log[0]!.at).toBeNull();
    expect(h.dazed).toHaveLength(1);
    expect(h.rung).toHaveLength(1);
    h.audio.update(10.3);
    expect(h.old).toHaveLength(0);
    h.audio.hit(h.hit());
    h.audio.update(11);
    expect(h.old).toHaveLength(0); // still waiting
    h.audio.update(11 + STRUCK_MIX.wait + 0.01);
    expect(h.old).toHaveLength(1);
    h.audio.update(12);
    expect(h.old).toHaveLength(1);
  });

  it('a guard broken and the blow of what is not there wait for no place: the blow that finds its own is taken for neither', () => {
    const h = heardOf();
    h.audio.hit(h.hit({ outcome: 'guardBreak' }));
    h.g.ecs.c.phantom.set(h.deepOne, { life: 100 } as never);
    h.audio.hit(h.hit());
    h.g.ecs.c.phantom.delete(h.deepOne);
    h.audio.hit(h.hit({ damage: 33 }));
    h.lay(30, 'chest');
    h.audio.update(30);
    h.audio.update(30 + STRUCK_MIX.wait + 0.01);
    expect(h.old.map((e) => [e.outcome, e.damage])).toEqual([['guardBreak', 20], ['hit', 20]]);
  });

  it('the blow that kills him brings him down, and is heard to; no other does', () => {
    const h = heardOf();
    h.audio.hit(h.hit());
    h.lay(40, 'chest');
    h.audio.update(40);
    expect(h.down).toHaveLength(0);
    h.audio.hit(h.hit({ outcome: 'kill' }));
    h.lay(41, 'chest');
    h.audio.update(41);
    expect(h.down).toHaveLength(1);
  });

  it('two blows close together do not begin two cries, but both are felt', () => {
    const h = heardOf();
    const voices = (): number => h.log.filter((l) => l.sets.some((x) => ['breathOut', 'hurt', 'breathIn', 'breathTeeth'].includes(x))).length;
    for (const t of [20, 20.2]) {
      h.audio.hit(h.hit());
      h.lay(t, 'chest');
      h.audio.update(t);
    }
    expect(h.log.filter((l) => l.sets.includes('himRibs'))).toHaveLength(2);
    expect(voices()).toBe(1);
    h.audio.hit(h.hit());
    h.lay(21, 'chest');
    h.audio.update(21);
    expect(voices()).toBe(2);
  });

  it('is not for a pool’s burn, a blow turned, nor one that lands on another', () => {
    const h = heardOf();
    expect(h.audio.hit(h.hit({ lingering: true }))).toBe(false);
    expect(h.audio.hit(h.hit({ outcome: 'parried' }))).toBe(false);
    expect(h.audio.hit(h.hit({ outcome: 'blocked' }))).toBe(false);
    expect(h.audio.hit(h.hit({ target: h.deepOne }))).toBe(false);
  });
});

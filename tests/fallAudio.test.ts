import { describe, expect, it } from 'vitest';
import { BREAK_VOICE, FALL_GROUND, FALL_MIX, FALL_VOICE, type FallGround } from '../src/data/fallSounds';
import { SAMPLE_SETS } from '../src/data/samples';
import type { BlowLayer } from '../src/render/audio/blows';
import { breakLayers, createFallAudio, fallGround, fallLayers } from '../src/render/audio/fallAudio';
import type { ImpactEar } from '../src/render/audio/impactEar';
import type { Fallen } from '../src/render/physics/fallen';
import { knock, type KnockMatter } from '../src/render/physics/knocks';
import type { BreakMatter } from '../src/systems/gameEvents';
import { scriptedGame } from './helpers';

const MATTERS = Object.keys(FALL_VOICE) as KnockMatter[];
const GROUNDS = Object.keys(FALL_GROUND) as FallGround[];
const sets = (l: readonly BlowLayer[]): string[] => l.map((x) => x.set);
const k = (o: Partial<{ speed: number; mass: number; matter: KnockMatter; whole: boolean }> = {}) => ({ speed: 4, mass: 40, matter: 'flesh' as KnockMatter, whole: true, ...o });

function falling(trunks: { x: number; y: number; z: number }[] = []) {
  const { g, player, deepOne } = scriptedGame();
  const log: { sets: string[]; at: unknown }[] = [];
  const old: unknown[] = [];
  const ear: ImpactEar = { lay: (l, at) => { log.push({ sets: sets(l), at }); return true; }, ready: () => true, metres: () => 5, side: () => 0 };
  const things = new Set(trunks.map((p) => ({ trunk: 0, matter: 'flesh', bodies: [{ isValid: () => true, translation: () => p }] })));
  const audio = createFallAudio({ g, ear, fallen: () => ({ things }) as unknown as Fallen, old: (at) => void old.push(at) });
  const kill = (): void => g.events.emit('Hit', { attacker: player, target: deepOne, outcome: 'kill', damage: 30 });
  return { g, audio, log, old, kill, at: g.ecs.c.transform.get(deepOne)!.pos };
}

describe('what comes down (docs/IMPACT.md §6: render/audio/fallAudio.ts)', () => {
  it('every matter on every ground is heard, no layer over full scale', () => {
    for (const matter of MATTERS) {
      for (const ground of GROUNDS) {
        const { layers, top } = fallLayers(k({ matter, mass: FALL_VOICE[matter].kg, whole: false }), ground);
        expect(layers.length, `${matter} on ${ground}`).toBeGreaterThan(0);
        expect(top).toBeGreaterThan(1000);
        for (const l of layers) {
          expect(SAMPLE_SETS[l.set].gain * l.gain, `${matter} on ${ground}: ${l.set}`).toBeLessThanOrEqual(1.15);
          expect(l.gain).toBeGreaterThan(0);
        }
      }
    }
  });

  it('heavier is louder and lower, faster is louder; a body is a body and a limb a limb', () => {
    const [man, great] = [fallLayers(k({ mass: 70 }), 'hard').layers[0]!, fallLayers(k({ mass: 400 }), 'hard').layers[0]!];
    expect(man.set).toBe('fallBody');
    expect(great.pitch).toBeLessThan(man.pitch);
    expect(great.gain).toBeGreaterThan(man.gain);
    expect(fallLayers(k({ speed: 2 }), 'hard').layers[0]!.gain).toBeLessThan(man.gain);
    expect(fallLayers(k({ mass: 5, whole: false }), 'hard').layers[0]!.set).toBe('fallLimb');
    expect(sets(fallLayers(k({ matter: 'chitin', mass: 60 }), 'hard').layers)).toEqual(['fallBody', 'fallShell']);
    expect(fallLayers(k({ matter: 'wood', mass: 60, whole: false }), 'hard').layers[0]!.set).toBe('fallPlank'); // (a great beam is not a body)
    expect(fallLayers(k({ mass: 0.4, speed: 0.2, whole: false }), 'hard').layers).toEqual([]);
  });

  it('the ground answers: stone hard, turf dull, boards hollow, water a splash with little left of the thing', () => {
    expect(fallLayers(k(), 'hard').top).toBeGreaterThan(fallLayers(k(), 'boards').top);
    expect(fallLayers(k(), 'boards').top).toBeGreaterThan(fallLayers(k(), 'soft').top);
    expect(sets(fallLayers(k(), 'boards').layers)).toContain('stepBoards');
    const sea = fallLayers(k(), 'water').layers;
    expect(sea[0]!.set).toBe('splashBig');
    expect(sea.find((l) => l.set === 'fallBody')!.gain).toBeLessThan(sea[0]!.gain / 2);
    expect(fallLayers(k({ mass: 0.6, matter: 'gobbet', whole: false }), 'water').layers[0]!.set).toBe('splashSmall');
    expect([fallGround('slab'), fallGround('boards'), fallGround('mud'), fallGround('leaves'), fallGround('water')]).toEqual(['hard', 'boards', 'soft', 'loose', 'water']);
  });

  it('a body the physics carries is heard through its knocks alone; one it does not carry falls as it did', () => {
    const none = falling();
    none.kill();
    none.audio.update(1);
    expect(none.old).toHaveLength(0); // (it is given a moment to be taken up)
    none.g.frame += Math.ceil(FALL_MIX.wait * 60) + 1;
    none.audio.update(1.4);
    expect(none.old).toHaveLength(1);
    none.g.frame += 60;
    none.audio.update(2.4);
    expect(none.old).toHaveLength(1);

    const at = { ...falling().at };
    const taken = falling([at]);
    taken.kill();
    taken.audio.update(5);
    taken.g.frame += 60;
    taken.audio.update(6);
    expect(taken.old).toHaveLength(0);
    expect(taken.audio.carried(at)).toBe(true);
    expect(taken.audio.carried({ x: at.x + 9, y: at.y, z: at.z })).toBe(false);
  });

  it('of a heap coming down at once, the heaviest few are heard', () => {
    const f = falling();
    for (let i = 0; i < 20; i++) knock({ time: 30, at: { x: 0, y: 0.1, z: 0 }, speed: 3, mass: 1 + i, matter: (['wood', 'pottery', 'iron', 'glass', 'flesh'] as const)[i % 5]!, whole: false });
    f.audio.update(30);
    expect(f.log.length).toBeLessThanOrEqual(FALL_MIX.at);
    expect(f.log.length).toBeGreaterThan(1);
    expect(new Set(f.log.map((l) => l.sets[0])).size).toBe(f.log.length); // each another sound
  });

  it('a thing struck cracks as what it is made of, and comes apart with what it held', () => {
    for (const matter of Object.keys(BREAK_VOICE) as BreakMatter[]) {
      expect(breakLayers('crack', matter, 0.5)[0]!.set).toBe(BREAK_VOICE[matter].crack);
      const [soft, hard] = [breakLayers('broke', matter, 0), breakLayers('broke', matter, 1)];
      expect(hard[0]!.set).toBe(BREAK_VOICE[matter].broke);
      expect(hard[0]!.gain).toBeGreaterThan(soft[0]!.gain);
      expect(sets(hard)).not.toContain('spillLoot');
      expect(sets(breakLayers('broke', matter, 1, true))).toContain('spillLoot');
    }
    const f = falling();
    for (const x of [0, 1]) f.g.events.emit('Broke', { prop: 'a', form: 'crate', matter: 'wood', at: { x, y: 0, z: 1 }, dir: { x: 0, y: 0, z: 1 }, force: 1, loot: false });
    f.g.events.emit('Cracked', { prop: 'b', form: 'jar', matter: 'pottery', at: { x: 0, y: 0, z: 1 }, dir: { x: 0, y: 0, z: 1 }, force: 0.3 });
    expect(f.log.map((l) => l.sets[0])).toEqual(['breakWood', 'breakWood', 'crackPot']);
  });
});

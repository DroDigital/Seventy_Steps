/**
 * The voice out of the Major's case (docs/those_who_wait/clapham_lee.md §3, §7: "the voice must never seem to come from the face"): he alone is heard through leather, from where the case is,
 * the whole chain is let go after him, and the eye is told how loud he is (render/caseVoice.ts, render/audio/throughLeather.ts).
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { createEventBus } from '../src/core/events';
import { SPEAKING } from '../src/data/fxTuning';
import { CAST } from '../src/data/speechCast';
import { throughLeather } from '../src/render/audio/throughLeather';
import { CASE_VOICE, caseLevel, createCaseVoice, MAJOR } from '../src/render/caseVoice';
import type { Game, GameEvents } from '../src/systems/components';

/** As much of a sound graph as the case needs: who is joined to whom. */
function graph() {
  const joined: [string, string][] = [];
  const param = () => ({ value: 0, setTargetAtTime(this: { value: number }, to: number) { this.value = to; } });
  const node = (name: string) => {
    const made = { name, type: '', frequency: param(), gain: param(), Q: param(), pan: param(), delayTime: param(), connect: (to: { name: string }) => (joined.push([name, to.name]), to), disconnect: () => undefined };
    return made;
  };
  let n = 0;
  const ctx = { createBiquadFilter: () => node(`filter${n++}`), createGain: () => node(`gain${n++}`), createDelay: () => node(`delay${n++}`), createStereoPanner: () => node(`pan${n++}`) };
  return { ctx: ctx as unknown as BaseAudioContext, from: node('from') as unknown as AudioNode, to: node('to') as unknown as AudioNode, joined };
}

const line = { speaker: MAJOR, text: '', rate: 1, seconds: 2, curve: Float32Array.from({ length: 50 }, (_, i) => i / 49), loud: new Float32Array(50) };

describe('the voice out of the case', () => {
  let events: ReturnType<typeof createEventBus<GameEvents>>;
  let g: Game;
  beforeEach(() => {
    events = createEventBus<GameEvents>();
    g = { events, player: { id: 1 }, ecs: { c: { transform: new Map([[1, { pos: { x: 0, y: 0, z: 0 }, yaw: 0 }]]) } } } as unknown as Game;
    Object.assign(CASE_VOICE, { pan: null, line: null, carried: false });
    CASE_VOICE.at.set(3, 1, 0);
  });

  it('is his alone, and his face has no part in it', () => {
    expect(Object.entries(CAST).filter(([, v]) => v.cased).map(([id]) => id)).toEqual([MAJOR]);
    expect(SPEAKING.never).toContain('clapham_lee');
  });

  it('goes through the leather and by no other way, and every part of it is given back to be let go', () => {
    const { ctx, from, to, joined } = graph();
    const made = throughLeather(ctx, from, to) as unknown as { name: string }[];
    expect(joined.filter(([a]) => a === 'from')).toHaveLength(1);
    expect(joined.filter(([, b]) => b === 'to')).toEqual([[made.at(-1)!.name, 'to']]);
    expect(new Set(made.map((m) => m.name))).toEqual(new Set(joined.map(([a]) => a).filter((a) => a !== 'from')));
  });

  it('is heard from where the case is, and from the hand of whoever carries it', () => {
    const { ctx, from, to } = graph();
    throughLeather(ctx, from, to);
    const ear = createCaseVoice(g, { x: 0, y: 1, z: -3 }, { x: -1, z: 0 });
    ear.update(0);
    expect(CASE_VOICE.pan!.value).toBeLessThan(-0.3);
    CASE_VOICE.carried = true;
    ear.update(0);
    expect(Math.abs(CASE_VOICE.pan!.value)).toBeLessThan(0.3);
    expect(CASE_VOICE.pan!.value).toBeLessThan(0);
  });

  it('stirs the case while it sounds, and is still when it is over or cut off', () => {
    createCaseVoice(g, { x: 0, y: 0, z: 0 }, { x: 1, z: 0 });
    expect(caseLevel(9)).toBe(0);
    events.emit('Speaking', line);
    caseLevel(10);
    expect(caseLevel(11)).toBeGreaterThan(0.5);
    expect(caseLevel(12.5)).toBe(0);
    events.emit('Speaking', line);
    caseLevel(20);
    events.emit('Silenced', {} as GameEvents['Silenced']);
    expect(caseLevel(20.5)).toBe(0);
    events.emit('Speaking', { ...line, speaker: 'npc:alice' });
    expect(caseLevel(21)).toBe(0);
  });
});

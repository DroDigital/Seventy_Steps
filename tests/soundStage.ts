/** An audio engine whose nodes only remember what they were told, and recordings that load when `serve` is on. For the tests alone. */
import { vi } from 'vitest';
import type { AudioEngine } from '../src/render/audio/engine';

export class Param {
  asked: number[] = [];
  constructor(public value = 0) {}
  setTargetAtTime(v: number): void { this.asked.push(v); }
  setValueAtTime(v: number): void { this.value = v; }
  linearRampToValueAtTime(v: number): void { this.asked.push(v); }
  exponentialRampToValueAtTime(v: number): void { this.asked.push(v); }
  cancelScheduledValues(): void {}
}
export interface StageNode { kind: string; to: unknown[]; started: number; stopped: number; gain: Param; pan: Param; frequency: Param; detune: Param; playbackRate: Param; Q: Param; type: string; buffer: { file: string; duration: number } | null; loop: boolean; loopStart: number; loopEnd: number; at: number[]; onended?: () => void }

export function soundStage() {
  const nodes: StageNode[] = [];
  let now = 0;
  const node = (kind: string) => () => {
    const n = {
      kind, to: [] as unknown[], started: 0, stopped: 0, at: [] as number[], type: '', buffer: null, loop: false, loopStart: 0, loopEnd: 0,
      gain: new Param(1), pan: new Param(), frequency: new Param(350), detune: new Param(), playbackRate: new Param(1), Q: new Param(1),
      connect(to: unknown) { this.to.push(to); return to; },
      disconnect() { this.to.length = 0; },
      start(when = 0, offset = 0) { this.started++; this.at = [when, offset]; },
      stop() { this.stopped++; },
    };
    nodes.push(n);
    return n;
  };
  const ctx = {
    get currentTime() { return now; },
    sampleRate: 48000,
    createGain: node('gain'), createBiquadFilter: node('filter'), createStereoPanner: node('pan'), createOscillator: node('osc'), createBufferSource: node('src'),
    createBuffer: (n: number, length: number, rate: number) => ({ numberOfChannels: n, length, sampleRate: rate, duration: length / rate, getChannelData: () => new Float32Array(length), copyToChannel: () => undefined }),
    decodeAudioData: async (file: unknown) => ({ file, duration: 13 }),
  } as unknown as AudioContext;
  const bus = node('gain')();
  vi.stubGlobal('AudioBufferSourceNode', class {}); // (what the recipes' player asks its noise by)
  const engine = { ctx, bed: bus, sfx: bus, playing: 0, detune: 0, onStart: (f: (c: AudioContext) => void) => f(ctx) } as unknown as AudioEngine;
  return { ctx, engine, nodes, bus, advance: (s: number) => void (now += s), of: (kind: string) => nodes.filter((n) => n.kind === kind && n !== (bus as unknown)) };
}

/** Every file asked for is there (`serve(false)`: none is). Returns what was asked for. Undone by `vi.unstubAllGlobals()`. */
export function serve(there: boolean | ((file: string) => boolean) = true): string[] {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    const file = String(url).replace(/^.*audio\//, '').replace(/\.mp3$/, '');
    asked.push(file);
    const ok = typeof there === 'function' ? there(file) : there;
    return { ok, status: ok ? 200 : 404, arrayBuffer: async () => file };
  });
  return asked;
}

/** Lets everything that was asked for arrive. */
export const arrive = (): Promise<void> => new Promise((done) => setImmediate(() => setImmediate(done)));

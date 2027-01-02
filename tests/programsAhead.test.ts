/**
 * The shader programs made before the menu (render/programsAhead.ts; docs/TITLE.md): only a few under way at a time, whoever asks, so that the threads
 * they are made on are never taken up by a queue that the menu's own picture has to wait behind (2026-12-30).
 */

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type Ask, type Into, programMaker } from '../src/render/programsAhead';

/** A graphics card on which a program is ready so many ms after it is asked for, the ones before it being made first, one at a time. */
function card(takes: number) {
  const made = new Map<string, { isReady(): boolean; getUniforms(): unknown }>();
  const of = new Map<THREE.Material, { currentProgram: unknown }>();
  const log = { under: 0, most: 0, used: [] as string[], early: 0, drawn: 0 };
  let free = 0;
  const renderer = {
    autoClear: true,
    capabilities: { isWebGL2: true },
    extensions: { has: () => true },
    getContext: () => ({ isContextLost: () => false, fenceSync: () => null }),
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    render: () => void log.drawn++,
    properties: { get: (m: THREE.Material) => of.get(m) ?? {} },
    compile(twin: THREE.Mesh) {
      const m = twin.material as THREE.ShaderMaterial;
      let program = made.get(m.fragmentShader);
      if (!program) {
        const at = (free = Math.max(free, performance.now()) + takes);
        log.most = Math.max(log.most, ++log.under);
        let ready = false;
        const isReady = (): boolean => {
          if (!ready && performance.now() >= at) [ready, log.under] = [true, log.under - 1];
          return ready;
        };
        program = { isReady, getUniforms: () => (isReady() || log.early++, log.used.push(m.fragmentShader)) };
        made.set(m.fragmentShader, program);
      }
      of.set(m, { currentProgram: program });
    },
  };
  return { log, renderer: renderer as unknown as THREE.WebGLRenderer };
}
const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
const ask = (name: string, into: readonly Into[] = []): Ask => ({ like: new THREE.Mesh(shape, new THREE.ShaderMaterial({ fragmentShader: name })), into });
const asks = (who: string, n: number): Ask[] => Array.from({ length: n }, (_, i) => ask(`${who}${i}`));
const hearing = (on = () => true) => ({ rest: () => undefined, say: () => undefined, on });

describe('the programs made before the menu', () => {
  it('are never more under way than may be, whoever asks for them, and are all taken into use once ready', async () => {
    const { log, renderer } = card(2);
    const maker = programMaker(renderer, () => 3);
    await Promise.all([maker.make(asks('body', 10), hearing(), 10), maker.make(asks('wall', 10), hearing(), 10)]);
    expect(log.most).toBeLessThanOrEqual(3);
    expect(new Set(log.used).size).toBe(20);
    expect(log.early).toBe(0);
  });

  it('come one at a time once the menu is open', async () => {
    const { log, renderer } = card(2);
    let open = false;
    const maker = programMaker(renderer, () => (open ? 1 : 4));
    await maker.make(asks('before', 6), hearing(), 6);
    [open, log.most] = [true, 0];
    await maker.make(asks('behind', 6), hearing(), 6);
    expect(log.most).toBe(1);
    expect(new Set(log.used).size).toBe(12);
  });

  it('are drawn with once in every way that is asked for, also when that is asked after they are ready', async () => {
    const { log, renderer } = card(1);
    const maker = programMaker(renderer, () => 2);
    const one = ask('one', ['world']);
    await maker.make([one], hearing(), 1);
    await maker.make([one, { ...one, into: ['world', 'mirror'] }], hearing(), 2);
    expect(log.drawn).toBe(2);
  });

  it('say how far they are, always onward and to the end, and leave no room taken when the stage is', async () => {
    const { log, renderer } = card(2);
    const maker = programMaker(renderer, () => 2);
    const told: number[] = [];
    await maker.make(asks('told', 8), { ...hearing(), say: (share) => void told.push(share) }, 8);
    expect(told).toEqual([...told].sort((a, b) => a - b));
    expect(told.at(-1)).toBe(1);
    let left = 3;
    await maker.make(asks('left', 8), hearing(() => left-- > 0), 8);
    await maker.make(asks('after', 4), hearing(), 4); // (it would wait for ever, were those still counted)
    expect(log.used.filter((name) => name.startsWith('after'))).toHaveLength(4);
  });
});

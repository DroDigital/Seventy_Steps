/**
 * The things somebody sends one for, made (2026-12-28; render/carve.ts, errandCurios.ts, errandCarveAhead.ts, errandCarveWorker.ts): what the
 * carving leaves out has no say in the form, each form is made once and handed out as many times as it is asked for, and it is made in a
 * thread of its own, the coarse one first, or, where there is none to be had, where it is asked for.
 */
import type * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { block, carve, cut, egg, heap, limb, melt, strand, twin, type Solid } from '../src/render/carve';
import type { Game } from '../src/systems/components';

/** A row of numbers of its own, the same every time. */
function chances(seed: number): (from: number, to: number) => number {
  let i = seed;
  return (from, to) => {
    const s = Math.sin(i++ * 127.1) * 43758.5453;
    return from + (to - from) * (s - Math.floor(s));
  };
}

describe('the carving', () => {
  const some = chances(1);
  const p3 = (): readonly [number, number, number] => [some(-1, 1), some(-1, 1), some(-1, 1)];
  const anEgg = (): Solid => egg(p3(), some(0.05, 1), some(0.05, 1), some(0.05, 1));
  const aLimb = (): Solid => limb(p3(), p3(), some(0.02, 0.4), some(0.02, 0.4));
  const aBlock = (): Solid => block(p3(), some(0.1, 1), some(0.1, 1), some(0.1, 1), some(0, 0.1));
  const kinds: Readonly<Record<string, () => Solid>> = {
    egg: anEgg,
    limb: aLimb,
    block: aBlock,
    twin: () => twin(anEgg()),
    strand: () => strand([[0, 0, 0], [some(-1, 1), 1, 0], [1, some(-1, 1), 1]], [0.3, 0.1]),
    melt: () => melt(some(0.01, 0.5), anEgg(), aLimb(), aBlock(), anEgg()),
    heap: () => heap(anEgg(), aLimb(), anEgg()),
    cut: () => cut(melt(0.2, anEgg(), aLimb()), heap(anEgg(), aLimb()), some(0.001, 0.4)),
  };

  it('what a solid says of itself within a ball holds everywhere in it: the least, the most, and the form without its idle parts', () => {
    for (const [name, make] of Object.entries(kinds)) for (let i = 0; i < 1500; i++) {
      const solid = make();
      const [x, y, z, r] = [some(-2, 2), some(-2, 2), some(-2, 2), some(0.02, 0.6)];
      const near = solid.about(x, y, z, r);
      for (let j = 0; j < 8; j++) {
        const way = p3();
        const q = (r * some(0, 1)) / Math.hypot(...way);
        const at = [x + way[0] * q, y + way[1] * q, z + way[2] * q] as const;
        const v = solid.at(...at);
        if (v < near.low - 1e-9 || v > near.high + 1e-9 || near.solid.at(...at) !== v) expect.fail(`${name} ${i}: ${near.low} <= ${v} <= ${near.high}, thinned ${near.solid.at(...at)}`);
      }
    }
  });

  it('a form is the same to a hair as when every part is asked everywhere', () => {
    const whole = (s: Solid): Solid => { // (leaves nothing out and is sure of nothing)
      const all: Solid = { at: s.at, about: () => ({ solid: all, low: -Infinity, high: Infinity }) };
      return all;
    };
    const beast = melt(0.05, egg([0, 0.3, 0], 0.2, 0.14, 0.12), egg([0.24, 0.42, 0], 0.09, 0.08, 0.07), limb([0.1, 0.25, 0.06], [0.12, 0, 0.08], 0.05, 0.03), limb([-0.12, 0.25, 0.06], [-0.14, 0, 0.08], 0.05, 0.03), strand([[-0.18, 0.32, 0], [-0.3, 0.4, 0.02], [-0.34, 0.52, 0]], [0.04, 0.012]));
    const s = heap(cut(beast, block([0.3, 0.42, 0], 0.03, 0.2, 0.2), 0.01), egg([0, 0.005, 0], 0.32, 0.018, 0.2)); // (and a pool, as flat as an egg can be)
    const box = [[-0.42, -0.04, -0.25], [0.42, 0.6, 0.25]] as const;
    const grey = (): readonly [number, number, number] => [0.5, 0.5, 0.5];
    const [thinned, plain] = [carve(s, box, 0.014, grey), carve(whole(s), box, 0.014, grey)];
    for (const name of ['position', 'normal', 'color']) {
      const [a, b] = [thinned.getAttribute(name).array, plain.getAttribute(name).array];
      expect(a.length, name).toBe(b.length);
      let most = 0;
      for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs(a[i]! - b[i]!));
      expect(most, name).toBeLessThan(1e-5);
    }
    expect(Array.from(thinned.index!.array)).toEqual(Array.from(plain.index!.array));
  });
});

describe('the things, made once', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });
  const numbers = (g: THREE.BufferGeometry): unknown => ({ at: Array.from(g.getAttribute('position').array.slice(0, 300)), n: g.getAttribute('position').count, index: g.index?.count });

  it('each is handed out as a copy of its own, which its keeper may turn and throw away', async () => {
    const { errandForm, isMade } = await import('../src/render/errandCurios');
    expect(isMade('marble_head', false)).toBe(false);
    let began = performance.now();
    const first = errandForm('marble_head', false);
    const carving = performance.now() - began;
    expect(isMade('marble_head', false)).toBe(true);
    expect(isMade('marble_head'), 'the fine one is another').toBe(false);
    const was = numbers(first.parts[0]!.geo);
    first.parts[0]!.geo.translate(5, 0, 0);
    first.parts[0]!.geo.dispose();
    began = performance.now();
    const second = errandForm('marble_head', false);
    expect(performance.now() - began, 'the second is not carved again').toBeLessThan(carving / 4);
    expect(second.parts[0]!.geo).not.toBe(first.parts[0]!.geo);
    expect(numbers(second.parts[0]!.geo)).toEqual(was);
    errandForm('ammonia', false);
    expect(isMade('ammonia', true), 'what is not carved is one and the same on the ground and in the hand').toBe(true);
  });

  it('each sculpture is whole: nothing of it is cut off at the edge of what is carved, but underneath, where it stands; and the marble head has a round crown, not a sawn one', async () => {
    const { cuttingsOf, ERRAND_IDS } = await import('../src/render/errandCurios');
    const { shapeOf, solidOf } = await import('../src/render/carveShape');
    let carved = 0;
    for (const id of ERRAND_IDS) for (const { solid, box, cell, hollow } of cuttingsOf(id, false)) {
      carved++;
      const { points, index } = shapeOf(solidOf(solid), box, cell, hollow);
      const edges = new Map<string, number>();
      for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) {
        const [a, b] = [index[i + k]!, index[i + ((k + 1) % 3)]!].sort((p, q) => p - q);
        edges.set(`${a},${b}`, (edges.get(`${a},${b}`) ?? 0) + 1);
      }
      const ends = [...edges].filter(([, n]) => n % 2).flatMap(([e]) => e.split(',').map((i) => points[Number(i) * 3 + 1]! - box[0][1])); // (how high over the box's floor)
      expect(ends.filter((y) => y > cell * 1.5).length, `${id}: edges with nothing beyond them`).toBe(0);
      if (id !== 'marble_head') continue;
      const at = Array.from({ length: points.length / 3 }, (_, i) => [points[i * 3]!, points[i * 3 + 1]!, points[i * 3 + 2]!] as const);
      const top = Math.max(...at.map((q) => q[1]));
      const flat = Math.max(...at.filter((q) => q[1] > top - 0.0015).map((q) => Math.hypot(q[0], q[2] + 0.0105)));
      expect(flat, 'metres from the middle of its crown that are as high as that').toBeLessThan(0.02);
    }
    expect(carved).toBeGreaterThan(4);
  });

  it('with no worker to be had, one is made where it is asked for', async () => {
    const { formReady, whenForm } = await import('../src/render/errandCarveAhead');
    const { isMade } = await import('../src/render/errandCurios');
    expect(typeof Worker).toBe('undefined');
    expect(formReady('jade_amulet', false)).toBe(true);
    expect(isMade('jade_amulet', false)).toBe(true);
    let told = 0;
    whenForm('signed_leaf', true, () => told++);
    expect(told).toBe(1);
  });

  /** A worker that runs in this thread, each message a step later. */
  function stubWorker(fails = false): { asked: { cell: number }[]; answers(): Promise<void> } {
    const asked: { cell: number }[] = [];
    const inner: { onmessage: ((e: { data: unknown }) => void) | null; postMessage(m: unknown, transfer: Transferable[]): void } = { onmessage: null, postMessage: () => {} };
    let steps: Promise<unknown> = Promise.resolve();
    vi.stubGlobal('self', inner);
    vi.stubGlobal('Worker', class {
      onmessage: ((e: { data: unknown }) => void) | null = null;
      onerror: ((e: { message: string }) => void) | null = null;
      ready = import('../src/render/errandCarveWorker');
      constructor() {
        inner.postMessage = (m, transfer) => this.onmessage!({ data: structuredClone(m, { transfer }) });
      }
      postMessage(m: { cell: number }): void {
        asked.push(m);
        steps = steps.then(async () => {
          await this.ready;
          if (fails) this.onerror?.({ message: 'it fell' });
          else inner.onmessage!({ data: structuredClone(m) });
        });
      }
      terminate(): void {
        this.onerror = null;
      }
    });
    return { asked, answers: () => steps.then(() => {}) };
  }

  it('with one, nothing is made here: the coarse form is asked for first, and each is there, the same, when it has come', async () => {
    const w = stubWorker();
    const { formReady, whenForm } = await import('../src/render/errandCarveAhead');
    const { errandForm, isMade } = await import('../src/render/errandCurios');
    const told: string[] = [];
    expect(formReady('jade_amulet', false)).toBe(false);
    whenForm('jade_amulet', false, () => told.push('coarse'));
    whenForm('jade_amulet', true, () => told.push('fine'));
    expect(told).toEqual([]);
    expect(isMade('jade_amulet', false)).toBe(false);
    expect(w.asked.map((m) => m.cell), 'the coarse one first').toEqual([0.0034, 0.0017]);
    await w.answers();
    expect(told).toEqual(['coarse', 'fine']);
    expect(formReady('jade_amulet')).toBe(true);
    const [sent, { parts, ...rest }] = [errandForm('jade_amulet', false), errandForm('jade_amulet')];
    expect(rest.on).toBe('stone');
    expect(rest.pose).toEqual(sent.pose);
    vi.unstubAllGlobals();
    vi.resetModules();
    const here = (await import('../src/render/errandCurios')).errandForm('jade_amulet');
    expect(parts.map((p) => [p.matter, numbers(p.geo)])).toEqual(here.parts.map((p) => [p.matter, numbers(p.geo)]));
  });

  it('and one that falls over leaves nobody waiting', async () => {
    const w = stubWorker(true);
    const quiet = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { formReady, whenForm } = await import('../src/render/errandCarveAhead');
    let told = 0;
    whenForm('easter_candle', true, () => told++);
    expect(told).toBe(0);
    await w.answers();
    expect(told).toBe(1);
    expect(formReady('merwins_lantern'), 'and from then on they are made here').toBe(true);
    quiet.mockRestore();
  });

  it('what an open favour wants is asked for ahead, the one that is followed first, and not what has been brought', async () => {
    const w = stubWorker();
    const { askAhead } = await import('../src/render/errandCarveAhead');
    const { QUESTS } = await import('../src/data/quests');
    const { errandName } = await import('../src/data/errands');
    const ow = { quests: new Map<string, number>(), read: new Set<string>([errandName('jade_amulet')]), tracked: null as string | null };
    const wantsOf = (thing: string): string => Object.keys(QUESTS).find((id) => QUESTS[id]!.stages.some((q) => q.goal.kind === 'fetch' && q.goal.thing === thing))!;
    for (const thing of ['jade_amulet', 'marble_head', 'green_idol']) {
      const id = wantsOf(thing);
      ow.quests.set(id, QUESTS[id]!.stages.findIndex((q) => q.goal.kind === 'fetch'));
    }
    ow.tracked = wantsOf('green_idol');
    askAhead({ overworld: ow } as unknown as Game); // (what is asked of a game here, and no more: the whole of it would be loaded anew)
    expect(w.asked.map((m) => m.cell), 'the idol, coarse and fine, and then the head').toEqual([0.0034, 0.0017, 0.004, 0.0021]);
    await w.answers();
    const { isMade } = await import('../src/render/errandCurios');
    expect(['jade_amulet', 'marble_head', 'green_idol'].map((id) => isMade(id))).toEqual([false, true, true]);
  });

  it('what is not carved is made at once; and a thing is laid down when it and the flat stone under it are there', async () => {
    const w = stubWorker();
    const { formReady, layReady } = await import('../src/render/errandCarveAhead');
    const { errandFigure } = await import('../src/render/errandFigures');
    expect(formReady('counts_paper')).toBe(true);
    expect(w.asked).toEqual([]);
    expect(layReady('counts_paper'), 'its stone is still being cut').toBe(false);
    expect(w.asked).toHaveLength(1);
    await w.answers();
    expect(layReady('counts_paper')).toBe(true);
    errandFigure('counts_paper');
    expect(layReady('signed_leaf'), 'the next one has the same stone').toBe(true);
    expect(w.asked).toHaveLength(1);
  });
});

describe('the sign over a thing', () => {
  it('stands over it for whoever is some way off, turned to them, and is gone before they stand by it', async () => {
    const THREE = await import('three');
    const { createErrandGlow, errandFigure, SIGN_OVER } = await import('../src/render/errandFigures');
    const f = errandFigure('ammonia');
    const sign = f.root.getObjectByName('errand-sign')!;
    expect(sign.visible, 'the picture of it that goes into the chest has none').toBe(false);
    f.root.position.set(40, 6, -20);
    f.root.rotation.y = 1.1;
    const glow = createErrandGlow(new THREE.Scene());
    const seenAt = (metres: number, bearing: number): { foot: number; tall: number; facing: number } => {
      glow.update([f], 3, { x: 40 + Math.sin(bearing) * metres, z: -20 + Math.cos(bearing) * metres });
      f.root.updateMatrixWorld(true);
      const front = new THREE.Vector3(0, 0, 1).transformDirection(sign.matrixWorld);
      return { foot: sign.getWorldPosition(new THREE.Vector3()).y - 6, tall: sign.scale.y, facing: front.x * Math.sin(bearing) + front.z * Math.cos(bearing) };
    };
    for (const bearing of [0, 1.7, -2.6]) {
      const [near, far] = [seenAt(10, bearing), seenAt(30, bearing)];
      expect(sign.visible).toBe(true);
      for (const s of [near, far]) {
        expect(s.facing, 'it faces whoever looks').toBeGreaterThan(0.999);
        expect(Math.abs(s.foot - SIGN_OVER.foot)).toBeLessThan(0.06);
      }
      expect(far.tall).toBeGreaterThan(near.tall);
      const sinking = seenAt(6.5, bearing);
      expect(sinking.foot, 'on its way down into the flame').toBeLessThan(near.foot);
      expect(sinking.tall).toBeLessThan(near.tall);
    }
    seenAt(4, 0);
    expect(sign.visible).toBe(false);
    seenAt(30, 0);
    glow.update([f], 3, undefined);
    expect(sign.visible, 'and where nobody looks from anywhere').toBe(false);
  });
});

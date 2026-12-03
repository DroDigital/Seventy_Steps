import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cardRenderer, nextRenderer, rendererName, startGraphics, startRenderer } from '../desktop/graphics.js';

const RX_9070_XT = { active: true, vendorId: 0x1002, deviceId: 0x7550, driverVersion: '32.0.26010.1', driverVendor: 'AMD' };
const RTX = { active: true, vendorId: 0x10de, deviceId: 0x2684, driverVersion: '32.0.15.6094', driverVendor: 'NVIDIA' };

describe('the renderer the shell wakes with (2026-11-30: a lost picture on an AMD card)', () => {
  it('turns through ANGLE\'s backends on Windows, Vulkan second, round to Chromium\'s own; none to choose elsewhere', () => {
    expect(['d3d11', 'vulkan', 'd3d11on12', 'gl'].map((r) => nextRenderer(r, 'win32'))).toEqual(['vulkan', 'd3d11on12', 'gl', 'd3d11']);
    expect(nextRenderer('d3d11', 'darwin')).toBeNull();
    expect(rendererName('d3d11on12')).toBe('Direct3D 12');
  });

  it('passes over those that lost the picture here, and takes the next anyway once all have (2026-12-01)', () => {
    expect(nextRenderer('d3d11', 'win32', ['d3d11', 'vulkan'])).toBe('d3d11on12');
    expect(nextRenderer('gl', 'win32', ['d3d11'])).toBe('vulkan');
    expect(nextRenderer('d3d11', 'win32', ['d3d11', 'vulkan', 'd3d11on12', 'gl'])).toBe('vulkan');
  });

  it('puts a choice on trial, and takes Chromium\'s own again, the trial marked lost, after a start on trial that never held nor quit', () => {
    const plain = { kept: { renderer: 'd3d11' }, keep: null, reverted: null };
    expect(startRenderer(null, 'win32')).toEqual({ renderer: 'd3d11', ...plain, fresh: true });
    expect(startRenderer('{', 'win32')).toEqual({ renderer: 'd3d11', ...plain, fresh: true });
    expect(startRenderer('3', 'win32')).toEqual({ renderer: 'd3d11', ...plain, fresh: true });
    expect(startRenderer('{"renderer":"metal"}', 'win32')).toEqual({ renderer: 'd3d11', ...plain, fresh: true });
    const trial = { renderer: 'vulkan', trial: 'starting' };
    expect(startRenderer('{"renderer":"vulkan","trial":"chosen"}', 'win32')).toEqual({ renderer: 'vulkan', kept: trial, keep: trial, reverted: null, fresh: false });
    const back = { renderer: 'd3d11', lost: ['d3d11on12', 'vulkan'] };
    expect(startRenderer('{"renderer":"vulkan","trial":"starting","lost":["d3d11on12"]}', 'win32')).toEqual({ renderer: 'd3d11', kept: back, keep: back, reverted: 'vulkan', fresh: false });
    expect(startRenderer('{"renderer":"vulkan","trial":"chosen"}', 'linux')).toEqual({ renderer: null, kept: null, keep: null, reverted: null, fresh: false });
  });

  it('reads a file kept before 2026-12-01: another renderer kept with no trial had held; a trial left was lost', () => {
    expect(startRenderer('{"renderer":"vulkan"}', 'win32').kept).toEqual({ renderer: 'vulkan', held: true });
    expect(startRenderer('{"renderer":"d3d11","failed":"d3d11on12"}', 'win32').kept).toEqual({ renderer: 'd3d11', lost: ['d3d11on12'] });
  });

  it('starts an AMD Radeon RX 9000 on Vulkan, and any other card on Chromium\'s own', () => {
    expect(cardRenderer(RX_9070_XT, 'win32')).toEqual({ renderer: 'vulkan', why: 'AMD Radeon RX 9000 (RDNA 4)' });
    expect(cardRenderer({ ...RX_9070_XT, deviceId: 0x7590 }, 'win32')?.renderer).toBe('vulkan');
    expect(cardRenderer({ ...RX_9070_XT, deviceId: 0x744c }, 'win32')).toBeNull(); // an RX 7900 XTX
    expect(cardRenderer(RTX, 'win32')).toBeNull();
    expect(cardRenderer(RX_9070_XT, 'linux')).toBeNull();
    expect(cardRenderer(null, 'win32')).toBeNull();
  });
});

type Listener = (...args: unknown[]) => void;

function fakeShell(kept: string | null, switches: Record<string, string> = {}, gpu: object = RX_9070_XT, opts: { dir?: string; write?: (f: string, t: string) => void } = {}) {
  const file = join(opts.dir ?? mkdtempSync(join(tmpdir(), 'graphics-')), 'graphics.json');
  if (kept !== null) writeFileSync(file, kept);
  const handlers = new Map<string, (...args: unknown[]) => unknown>();
  const listeners = new Map<string, Listener>();
  const app = {
    commandLine: {
      hasSwitch: (n: string) => n in switches,
      getSwitchValue: (n: string) => switches[n] ?? '',
      appendSwitch: (n: string, v?: string) => void (switches[n] = v ?? ''),
    },
    disableDomainBlockingFor3DAPIs: vi.fn(),
    on: (e: string, f: Listener) => void listeners.set(e, f),
    getGPUInfo: vi.fn(async () => ({ gpuDevice: [gpu] })),
    getGPUFeatureStatus: () => ({ webgl2: 'enabled' }),
    relaunch: vi.fn(),
    quit: vi.fn(),
  };
  const graphics = startGraphics({ app, ipcMain: { handle: (c, f) => void handlers.set(c, f) }, file, write: opts.write ?? ((f, t) => writeFileSync(f, t)), platform: 'win32' });
  const read = () => JSON.parse(readFileSync(file, 'utf8'));
  const ask = (c: string) => handlers.get(c)!();
  const emit = (e: string, ...args: unknown[]) => listeners.get(e)?.(...args);
  return { app, switches, read, ask, emit, graphics, file };
}

type Shown = { name: string; next: string | null; auto: boolean; report: string };

describe('the shell\'s graphics, started', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sets no switch for Chromium\'s own, lets WebGL draw again after a reset, and wakes with the next on asking', async () => {
    const s = fakeShell(null, {}, RTX);
    expect(s.switches).toEqual({});
    expect(s.app.disableDomainBlockingFor3DAPIs).toHaveBeenCalled();
    const g = (await s.ask('desktop:graphics')) as Shown;
    expect([g.name, g.next, g.auto]).toEqual(['Direct3D 11', 'Vulkan', true]);
    expect(g.report).toContain('NVIDIA 32.0.15.6094');
    expect(g.report).toContain('0x10de:0x2684');
    expect(g.report).toContain('not yet held here');
    expect(await s.ask('desktop:graphics-next')).toBe(true);
    expect(s.read()).toEqual({ renderer: 'vulkan', trial: 'chosen' });
    expect(s.app.relaunch).toHaveBeenCalled();
  });

  it('sets the chosen backend on its trial start, and keeps it once the world has held', () => {
    const s = fakeShell('{"renderer":"vulkan","trial":"chosen"}');
    expect(s.switches['use-angle']).toBe('vulkan');
    expect(s.read()).toEqual({ renderer: 'vulkan', trial: 'starting' });
    s.ask('desktop:graphics-held');
    expect(s.read()).toEqual({ renderer: 'vulkan', held: true });
    s.emit('will-quit');
    expect(s.read()).toEqual({ renderer: 'vulkan', held: true });
  });

  it('keeps Chromium\'s own as held once the world has held on it, and then never moves from it by itself', async () => {
    const s = fakeShell(null, {}, RTX);
    s.ask('desktop:graphics-held');
    expect(s.read()).toEqual({ renderer: 'd3d11', held: true });
    const again = fakeShell(JSON.stringify(s.read()), {}, RTX);
    const g = (await again.ask('desktop:graphics')) as Shown;
    expect([g.next, g.auto]).toEqual(['Vulkan', false]);
    expect(g.report).toContain('held here');
    again.ask('desktop:graphics-lost');
    expect(again.read()).toEqual({ renderer: 'd3d11', held: true });
  });

  it('a trial quit cleanly before it held is tried again; one whose page died is left', () => {
    const s = fakeShell('{"renderer":"vulkan","trial":"chosen"}');
    s.emit('will-quit');
    expect(s.read()).toEqual({ renderer: 'vulkan', trial: 'chosen' });
    const t = fakeShell('{"renderer":"vulkan","trial":"chosen"}');
    t.emit('render-process-gone', {}, {}, { reason: 'crashed' });
    t.emit('will-quit');
    expect(t.read()).toEqual({ renderer: 'vulkan', trial: 'starting' });
  });

  it('leaves a launch option\'s --use-angle alone, and offers nothing in its place', async () => {
    const s = fakeShell('{"renderer":"vulkan"}', { 'use-angle': 'gl' });
    expect(s.switches['use-angle']).toBe('gl');
    expect(await s.graphics.settle()).toBe(false);
    expect(s.app.getGPUInfo).not.toHaveBeenCalled();
    const g = (await s.ask('desktop:graphics')) as Shown;
    expect([g.next, g.auto]).toEqual([null, false]);
    expect(g.report).toContain('(--use-angle)');
    expect(await s.ask('desktop:graphics-next')).toBe(false);
  });
});

describe('a card that loses the picture on Chromium\'s own (2026-12-01: Direct3D 11 and 12 lost it on an RX 9070 XT, Vulkan held)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('starts on Vulkan from its first start: the shell starts again on it before a window opens, and keeps it once it holds', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'graphics-'));
    const first = fakeShell(null, {}, RX_9070_XT, { dir });
    expect(await first.graphics.settle()).toBe(true);
    expect(first.read()).toEqual({ renderer: 'vulkan', trial: 'chosen', why: 'AMD Radeon RX 9000 (RDNA 4)' });
    expect([first.app.relaunch, first.app.quit].map((f) => f.mock.calls.length)).toEqual([1, 1]);
    first.emit('will-quit');
    expect(first.read().trial).toBe('chosen');
    const second = fakeShell(readFileSync(first.file, 'utf8'), {}, RX_9070_XT, { dir });
    expect(second.switches['use-angle']).toBe('vulkan');
    expect(await second.graphics.settle()).toBe(false);
    expect((await second.ask('desktop:graphics') as Shown).report).toContain('Vulkan (chosen for AMD Radeon RX 9000 (RDNA 4)), not yet held here');
    second.ask('desktop:graphics-held');
    expect(second.read()).toEqual({ renderer: 'vulkan', held: true, why: 'AMD Radeon RX 9000 (RDNA 4)' });
  });

  it('asks nothing of any other card, nor of one whose renderer is kept, and never starts again on a choice it could not keep', async () => {
    const other = fakeShell(null, {}, RTX);
    expect(await other.graphics.settle()).toBe(false);
    expect(other.app.relaunch).not.toHaveBeenCalled();
    const kept = fakeShell('{"renderer":"d3d11","held":true}');
    expect(await kept.graphics.settle()).toBe(false);
    expect(kept.app.getGPUInfo).not.toHaveBeenCalled();
    const unwritten = fakeShell(null, {}, RX_9070_XT, { write: () => undefined }); // a development run keeps no file
    expect(await unwritten.graphics.settle()).toBe(false);
    expect(unwritten.app.relaunch).not.toHaveBeenCalled();
  });

  it('an unknown card that loses the picture on Direct3D 11 is woken with Vulkan by itself, and a quit there wakes with it too', async () => {
    const s = fakeShell(null, {}, { ...RX_9070_XT, deviceId: 0x7599 });
    expect(await s.graphics.settle()).toBe(false);
    const g = (await s.ask('desktop:graphics')) as Shown;
    expect([g.name, g.next, g.auto]).toEqual(['Direct3D 11', 'Vulkan', true]);
    s.ask('desktop:graphics-lost');
    expect(s.read()).toEqual({ renderer: 'vulkan', trial: 'chosen', lost: ['d3d11'] });
    s.emit('will-quit');
    expect(s.read()).toEqual({ renderer: 'vulkan', trial: 'chosen', lost: ['d3d11'] });
    const next = fakeShell(JSON.stringify(s.read()));
    const n = (await next.ask('desktop:graphics')) as Shown;
    expect([n.name, n.next, n.auto]).toEqual(['Vulkan', 'Direct3D 12', true]);
    expect(n.report).toContain('lost the picture here before: Direct3D 11');
  });

  it('stops waking by itself once every renderer has lost the picture here', async () => {
    const s = fakeShell('{"renderer":"gl","trial":"chosen","lost":["d3d11","vulkan","d3d11on12"]}');
    const g = (await s.ask('desktop:graphics')) as Shown;
    expect([g.next, g.auto]).toEqual(['Direct3D 11', false]);
  });
});

describe('when the picture went', () => {
  it('says whether the world had been drawn, and tells the shell once it has held', async () => {
    const held = vi.fn(async () => undefined);
    vi.stubGlobal('desktop', { graphicsHeld: held });
    vi.resetModules();
    const w = await import('../src/ui/graphicsWatch');
    w.graphicsBegan(1000);
    w.graphicsStage('the shaders compiling');
    expect(w.lostWhen(3500)).toBe('lost 2.5 s after the graphics began, before the world was drawn (the shaders compiling)');
    w.worldDrawn(5000);
    w.worldDrawn(5000 + w.HELD_MS - 1);
    expect(held).not.toHaveBeenCalled();
    w.worldDrawn(5000 + w.HELD_MS);
    w.worldDrawn(5000 + w.HELD_MS * 2);
    expect(held).toHaveBeenCalledTimes(1);
    expect(w.lostWhen(6000)).toBe('lost 5.0 s after the graphics began, 1.0 s after the world was first drawn');
    vi.unstubAllGlobals();
  });

  it('never tells the shell a renderer held once the picture is lost (review of PR 340)', async () => {
    const held = vi.fn(async () => undefined);
    vi.stubGlobal('desktop', { graphicsHeld: held });
    vi.resetModules();
    const w = await import('../src/ui/graphicsWatch');
    w.graphicsBegan(0);
    w.worldDrawn(1000);
    w.graphicsLost();
    w.worldDrawn(1000 + w.HELD_MS * 3); // the loop goes on behind the crash screen
    expect(held).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

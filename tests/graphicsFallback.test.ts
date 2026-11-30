import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextRenderer, rendererName, startGraphics, startRenderer } from '../desktop/graphics.js';

describe('the renderer the shell wakes with (2026-11-30: a lost picture on an AMD card)', () => {
  it('turns through ANGLE\'s backends on Windows, round to Chromium\'s own; none to choose elsewhere', () => {
    expect(['d3d11', 'd3d11on12', 'vulkan', 'gl'].map((r) => nextRenderer(r, 'win32'))).toEqual(['d3d11on12', 'vulkan', 'gl', 'd3d11']);
    expect(nextRenderer('d3d11', 'darwin')).toBeNull();
    expect(rendererName('d3d11on12')).toBe('Direct3D 12');
  });

  it('puts a choice on trial, and takes Chromium\'s own again after a start on trial that never held', () => {
    expect(startRenderer(null, 'win32')).toEqual({ renderer: 'd3d11', keep: null });
    expect(startRenderer('{', 'win32')).toEqual({ renderer: 'd3d11', keep: null });
    expect(startRenderer('{"renderer":"metal"}', 'win32')).toEqual({ renderer: 'd3d11', keep: null });
    expect(startRenderer('{"renderer":"vulkan","trial":"chosen"}', 'win32')).toEqual({ renderer: 'vulkan', keep: { renderer: 'vulkan', trial: 'starting' } });
    expect(startRenderer('{"renderer":"vulkan","trial":"starting"}', 'win32')).toEqual({ renderer: 'd3d11', keep: { renderer: 'd3d11', failed: 'vulkan' } });
    expect(startRenderer('{"renderer":"vulkan"}', 'win32')).toEqual({ renderer: 'vulkan', keep: null });
    expect(startRenderer('{"renderer":"vulkan","trial":"chosen"}', 'linux')).toEqual({ renderer: null, keep: null });
  });
});

function fakeShell(kept: string | null, switches: Record<string, string> = {}) {
  const file = join(mkdtempSync(join(tmpdir(), 'graphics-')), 'graphics.json');
  if (kept !== null) writeFileSync(file, kept);
  const handlers = new Map<string, (...args: unknown[]) => unknown>();
  const app = {
    commandLine: {
      hasSwitch: (n: string) => n in switches,
      getSwitchValue: (n: string) => switches[n] ?? '',
      appendSwitch: (n: string, v?: string) => void (switches[n] = v ?? ''),
    },
    disableDomainBlockingFor3DAPIs: vi.fn(),
    on: vi.fn(),
    getGPUInfo: async () => ({ gpuDevice: [{ active: true, vendorId: 0x1002, deviceId: 0x7550, driverVersion: '32.0.1', driverVendor: 'AMD' }] }),
    getGPUFeatureStatus: () => ({ webgl2: 'enabled' }),
    relaunch: vi.fn(),
    quit: vi.fn(),
  };
  startGraphics({ app, ipcMain: { handle: (c, f) => void handlers.set(c, f) }, file, write: (f, t) => writeFileSync(f, t), platform: 'win32' });
  const read = () => JSON.parse(readFileSync(file, 'utf8'));
  const ask = (c: string) => handlers.get(c)!();
  return { app, switches, read, ask };
}

describe('the shell\'s graphics, started', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sets no switch for Chromium\'s own, lets WebGL draw again after a reset, and wakes with the next on asking', async () => {
    const s = fakeShell(null);
    expect(s.switches).toEqual({});
    expect(s.app.disableDomainBlockingFor3DAPIs).toHaveBeenCalled();
    const g = (await s.ask('desktop:graphics')) as { name: string; next: string; report: string };
    expect([g.name, g.next]).toEqual(['Direct3D 11', 'Direct3D 12']);
    expect(g.report).toContain('AMD 32.0.1');
    expect(g.report).toContain('0x1002:0x7550');
    expect(await s.ask('desktop:graphics-next')).toBe(true);
    expect(s.read()).toEqual({ renderer: 'd3d11on12', trial: 'chosen' });
    expect(s.app.relaunch).toHaveBeenCalled();
  });

  it('sets the chosen backend on its trial start, and keeps it once the world has held', () => {
    const s = fakeShell('{"renderer":"vulkan","trial":"chosen"}');
    expect(s.switches['use-angle']).toBe('vulkan');
    expect(s.read()).toEqual({ renderer: 'vulkan', trial: 'starting' });
    s.ask('desktop:graphics-held');
    expect(s.read()).toEqual({ renderer: 'vulkan' });
  });

  it('leaves a launch option\'s --use-angle alone, and offers nothing in its place', async () => {
    const s = fakeShell('{"renderer":"vulkan"}', { 'use-angle': 'gl' });
    expect(s.switches['use-angle']).toBe('gl');
    const g = (await s.ask('desktop:graphics')) as { next: string | null; report: string };
    expect(g.next).toBeNull();
    expect(g.report).toContain('(--use-angle)');
    expect(await s.ask('desktop:graphics-next')).toBe(false);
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

/** Types for graphics.js (the desktop shell runs it as plain JavaScript). */

export function renderersOf(platform: string): string[];

export function rendererName(id: string): string;

/** The one after `id` on the platform, round to the first; null where there is no choice. */
export function nextRenderer(id: string | null, platform: string): string | null;

/** What a start draws with, and the file to write as it starts (null: leave it). */
export function startRenderer(text: string | null, platform: string): { renderer: string | null; keep: { renderer: string; trial?: 'starting'; failed?: string } | null };

export interface GraphicsHost {
  app: {
    commandLine: { hasSwitch(name: string): boolean; getSwitchValue(name: string): string; appendSwitch(name: string, value?: string): void };
    disableDomainBlockingFor3DAPIs(): void;
    on(event: 'child-process-gone', listener: (e: unknown, d: { type: string; reason: string; exitCode: number }) => void): void;
    getGPUInfo(level: 'basic'): Promise<unknown>;
    getGPUFeatureStatus(): { webgl2?: string };
    relaunch(): void;
    quit(): void;
  };
  ipcMain: { handle(channel: string, listener: (...args: unknown[]) => unknown): void };
  file: string;
  write(file: string, text: string): void;
  platform?: string;
}

/** Sets the start's renderer (before the app is ready) and answers the page's questions about it. */
export function startGraphics(host: GraphicsHost): void;

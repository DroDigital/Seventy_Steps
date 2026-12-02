/** Types for graphics.js (the desktop shell runs it as plain JavaScript). */

export function renderersOf(platform: string): string[];

export function rendererName(id: string): string;

/** The one after `id` on the platform that has not lost the picture here, round to the first; null where there is no choice. */
export function nextRenderer(id: string | null, platform: string, lost?: readonly string[]): string | null;

/** The renderer a card starts on, and why; null for any other card. */
export function cardRenderer(gpu: { vendorId?: number; deviceId?: number } | null, platform: string): { renderer: string; why: string } | null;

export interface Kept {
  renderer: string;
  held?: true;
  trial?: 'chosen' | 'starting';
  lost?: string[];
  why?: string;
}

/** The kept file's text, read into what it says. */
export function readKept(text: string | null, platform: string): { renderer: string | null; held: boolean; trial: 'chosen' | 'starting' | null; lost: string[]; why: string | null };

/** What a start draws with, what the file says once started, the file to write as it starts (null: leave it), a trial left, and whether nothing was kept. */
export function startRenderer(text: string | null, platform: string): { renderer: string | null; kept: Kept | null; keep: Kept | null; reverted: string | null; fresh: boolean };

export interface GraphicsHost {
  app: {
    commandLine: { hasSwitch(name: string): boolean; getSwitchValue(name: string): string; appendSwitch(name: string, value?: string): void };
    disableDomainBlockingFor3DAPIs(): void;
    on(event: string, listener: (...args: any[]) => void): void; // child-process-gone, render-process-gone, will-quit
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

/** Sets the start's renderer (before the app is ready) and answers the page's questions about it; `settle`, once ready: true when the shell starts again on the renderer its card needs. */
export function startGraphics(host: GraphicsHost): { settle(): Promise<boolean> };

/**
 * The record of a break (round 46): the last errors and warnings the page raised, kept as they happen, and a report made
 * of them when the dream breaks (ui/crashScreen.ts), to copy from the crash screen or, in the desktop shell, written to a
 * file in its logs folder (desktop/main.js) that the screen opens. Errors outside the frame loop (an event handler, a
 * promise nobody caught) are kept too, and a crash report names them: they are often the first sign of what broke.
 */

import { EDITION } from '../data/edition';
import { desktop } from './desktop';
import { scrub } from './scrub';

const KEEP = 60;
const lines: string[] = [];
let installed = false;
declare const __APP_VERSION__: string | undefined;

const stamp = (): string => new Date().toISOString().slice(11, 23);
const words = (x: unknown): string => (x instanceof Error ? `${x.name}: ${x.message}${x.stack ? `\n${x.stack.split('\n').slice(1, 5).join('\n')}` : ''}` : typeof x === 'string' ? x : JSON.stringify(x) ?? String(x));

/** Adds a line to the record (the oldest fall off). */
export function note(kind: string, what: unknown): void {
  lines.push(`${stamp()} ${kind} ${words(what).slice(0, 600)}`);
  if (lines.length > KEEP) lines.shift();
}

/** The record so far, oldest first. */
export const recorded = (): readonly string[] => lines;

/** Starts keeping the record: the console's errors and warnings, uncaught errors and rejected promises. Once. */
export function installCrashLog(): void {
  if (installed) return;
  installed = true;
  for (const kind of ['error', 'warn'] as const) {
    const was = console[kind].bind(console);
    console[kind] = (...args: unknown[]): void => {
      note(kind, args.map(words).join(' '));
      was(...args);
    };
  }
  addEventListener('error', (e) => note('uncaught', e.error ?? e.message));
  addEventListener('unhandledrejection', (e) => note('rejected', e.reason));
}

let graphics: string | undefined;

/**
 * The graphics card's name, asked of a context of its own once and kept: a report made again and again must not leave
 * contexts behind, for past the browser's limit it takes the oldest, the game's own (review of PR 142). The borrowed
 * context is let go at once.
 */
export function graphicsName(): string {
  if (graphics !== undefined) return graphics;
  graphics = 'unknown';
  try {
    const c = document.createElement('canvas').getContext('webgl2');
    const x = c?.getExtension('WEBGL_debug_renderer_info');
    if (c && x) graphics = String(c.getParameter(x.UNMASKED_RENDERER_WEBGL));
    c?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // No WebGL 2, or the name withheld: "unknown" it stays.
  }
  return graphics;
}

/** What a bug report needs: when, what ran it, how it was set, and the record; `shell`: the desktop shell's lines on the GPU (desktop/graphics.js). */
export function crashReport(kind: string, detail?: string, shell?: string): string {
  const gl = graphicsName();
  return scrub([ // (pasted in public: no home folder's name, e-mail address or query key goes with it: ui/scrub.ts)
    `Seventy Steps ${typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev'}${EDITION === 'demo' ? ' demo' : ''} crash report: ${kind}`,
    new Date().toISOString(),
    `${navigator.userAgent}${desktop ? ' (desktop shell)' : ''}`,
    `graphics: ${gl} · screen ${screen.width}x${screen.height} @${window.devicePixelRatio}x · window ${innerWidth}x${innerHeight}`,
    shell ? `the desktop shell:\n${shell}` : '',
    detail ? `\n${detail}` : '',
    '\nthe last errors and warnings:',
    ...lines,
  ].join('\n'));
}

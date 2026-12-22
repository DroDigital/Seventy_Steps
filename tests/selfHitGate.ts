/**
 * The self-hit gate's own numbers and names (tools/creatures/selfhit.py, the measure; hitsay.py, what it is judged as), read from its
 * source for the tests that hold a model to them: what is changed there is changed in every one of them.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOOLS = join(fileURLToPath(new URL('../', import.meta.url)), 'tools', 'creatures');
const GATE = ['selfhit.py', 'hitsay.py'].map((f) => readFileSync(join(TOOLS, f), 'utf8')).join('\n');

/** A number of the gate's (`CLOTH_DEPTH`), by its name there. */
export const constant = (name: string): number => Number(new RegExp(`^${name} = ([0-9.]+)`, 'm').exec(GATE)?.[1]);

/** A list of the gate's (`ADVISORY`), by its name there. */
export const names = (name: string): string[] => [...(new RegExp(`^${name} = \\(([^)]*)\\)`, 'm').exec(GATE)?.[1] ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]);

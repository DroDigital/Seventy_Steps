/** What tools/effect_sounds.json writes down of every recorded effect: what was asked for, how its takes measure, how loud what it stands for was. For the tests alone. */
import { readFileSync } from 'node:fs';

export interface ManifestTake { id: string; date: string; seconds: number; prompt: string; length: number; loud: number; from?: number; to?: number; hz?: number; turn?: [number, number] }
export interface ManifestSound { kind: 'row' | 'one' | 'loop'; loud: number; trim?: number; most?: number; peak?: number; takes: ManifestTake[] }

export const manifest: Readonly<Record<string, ManifestSound>> = (JSON.parse(readFileSync('tools/effect_sounds.json', 'utf8')) as { sounds: Record<string, ManifestSound> }).sounds;

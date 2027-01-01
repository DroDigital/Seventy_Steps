import { boundDoor, grille, panelDoor, plankDoor, portcullis } from '../src/render/chambers/kit/leaves';
import type { Parts } from '../src/render/chambers/kit/mesh';
import { casement, loop, sash, windowIn } from '../src/render/chambers/kit/windows';

/** Doors, gates and windows, for tests/chambersKit.test.ts. */
export const leafParts: Record<string, () => Parts> = {
  'plank door': () => plankDoor({ head: { kind: 'flat', wide: 1, high: 2 }, seed: 2 }),
  'panelled door': () => panelDoor({ head: { kind: 'flat', wide: 0.95, high: 2.05 }, seed: 2 }),
  'bound door': () => boundDoor({ head: { kind: 'pointed', wide: 1.4, high: 2.6 }, seed: 2 }),
  grille: () => grille({ head: { kind: 'flat', wide: 1.2, high: 2.1 }, seed: 2 }),
  portcullis: () => portcullis({ wide: 3, high: 4, seed: 2 }),
  'traceried window': () => windowIn({ head: { kind: 'pointed', wide: 2, high: 4, sill: 1 }, thick: 1, tracery: 'three', seed: 2 }).parts,
  'arrow slit': () => loop({ sill: 1.2, thick: 1, cross: true }).parts,
  sash: () => sash({ wide: 0.9, high: 1.5, sill: 0.8, thick: 0.3 }).parts,
};
export const casementOf = (): Parts => casement({ wide: 0.7, high: 1.1, sill: 1, thick: 0.3 }).parts;

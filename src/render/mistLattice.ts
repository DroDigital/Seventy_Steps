/** The lattice the mist and the clouds are made of, as bytes: the texture's (render/mistNoise.ts), and read on the CPU too (fogBankField.ts, moonOut.ts). Pure: no Three.js. */

export const MIST_SIZE = 32;
let lattice: Uint8Array | undefined;

/** Its values (x fastest, then y, then z), the same bytes the texture holds. */
export function mistValues(): Uint8Array {
  if (lattice) return lattice;
  const values = new Uint8Array(MIST_SIZE ** 3);
  let seed = 7163;
  for (let i = 0; i < values.length; i++) {
    seed = Math.imul(seed, 1664525) + 1013904223;
    values[i] = seed >>> 24;
  }
  lattice = values;
  return values;
}

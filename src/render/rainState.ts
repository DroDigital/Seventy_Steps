/** The rain that falls now, as the weather sets it each drawn frame (render/weather.ts) and the rain's own picture reads it (render/rainPass.ts; 2026-12-31). */
export interface GroundUnderRain {
  y: number;
  hold: number; // how much standing water the ground there holds (world/puddles.ts heldBy)
  up: number; // the upright share of its normal
  hard: number; // how much of a drop leaps up from it: stone 1, turf hardly any
}

export const rainState = {
  fall: 0, // 0 none .. 1 a rain at its fullest .. RAIN.storm a thunderstorm
  wet: 0, // how soaked what lies out of doors is: what the eaves have left to give
  slant: { x: 0, z: 0 }, // metres it is blown aside for each it falls
  speed: 15, // m/s it falls
  /** The ground at a place out of doors; null where nothing is to be seen to land (the sea, which has rings of its own). */
  land: null as ((x: number, z: number) => GroundUnderRain | null) | null,
};

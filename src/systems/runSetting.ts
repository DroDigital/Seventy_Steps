/**
 * How the run is held (Settings › Play, "Run: hold / latch"; main.ts sets it each frame): with `latch`, a hold of the
 * dodge button sets the run off and it goes on without holding, until they stop, guard or run dry (2026-12-08: a hand
 * that cannot hold a button down could not run at all). Its own module, that a test may read without the world.
 */
export const RUN = { latch: false };

/**
 * A body in the sea (round 55). The land ends where the water is (falls.ts), and what steps off it into the sea does not drop through the seabed in
 * the dark, as a body over a pit does: it falls to the surface as any body falls, meets the water where the waves have it (`seaHeight`, the table
 * the shader draws), throws up a splash by how hard it came, keeps a little of its speed and loses the rest to the water, floats chest-deep a
 * moment (the lungs' air), and then the tentacle that came up out of the deeper water has hold of it and draws it down and out, the picture
 * going dark by the depth, and the death comes when it is deep enough to be past saving. The seabed is under it all the way: where the sea is
 * shallow the body is dragged along it out into the deep. No Three.js; the same frames for the picture and the sound to read.
 * 2026-12-22: from the brink of a cliff (world/coast.ts) it is a longer way down, and the face has ledges: what strikes the rock is thrown off it, down and
 * outward, until the water has it.
 */

import { clamp, type V3, type XZ } from '../core/geom';
import { SIM, WATER, WORLD } from '../data/tuning';
import { deckAt } from '../world/harbours';
import { seaHeight } from '../world/seaSurface';
import { surface } from '../world/terrain';
import { nearestLand } from '../world/worldMap';
import type { Falling, Game, WaterFall } from './components';
import { seaChopNow } from './seaChop';

const smooth = (x: number): number => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

/** The splash's size, 0 to 1, for a body meeting the water at `speed` m/s: a step in is a ripple, a fall from a height a fountain. */
export const splashSize = (speed: number): number => clamp(0.12 + 0.13 * speed, 0, 1);

/** The sea's clock, in seconds: the one the shader draws the waves by (`Game.seaTime`, the renderer's, which runs on through a cutscene that holds the frames still), else the frames'. */
export const seaTimeOf = (g: Game): number => g.seaTime?.() ?? g.frame / SIM.hz;

/** The water's height at a place and a time, as the picture draws it: the waves raised by the wind's `chop` (`seaChopNow(g)`; 1 as the sea lies). */
export const surfaceAt = (x: number, z: number, time: number, chop = 1): number => WORLD.seaLevel + seaHeight(x, z, time, chop);

/** A body that has gone into the sea: where the tentacle comes up (ahead of it, the way it was going or else out to sea, and to one side, clear of a pier) and what has happened so far (nothing). */
export function enterSea(at: V3, run: { x: number; z: number }, time: number, chop = 1): WaterFall {
  const len = Math.hypot(run.x, run.z);
  const land = nearestLand(at.x, at.z);
  const [dx, dz] = len > 0.5 ? [run.x / len, run.z / len] : land && land.off > 0 ? [(at.x - land.x) / land.off, (at.z - land.z) / land.off] : [0, 1];
  const root = (side: number): readonly [number, number] => [at.x + dx * WATER.root * 0.85 - dz * side * WATER.root * 0.5, at.z + dz * WATER.root * 0.85 + dx * side * WATER.root * 0.5];
  const side = Math.sin(at.x * 12.9898 + at.z * 78.233) > 0 ? 1 : -1; // (either side, the same whenever it is the same place)
  const [x, z] = root(deckAt(...root(side)) === null ? side : -side);
  return { surface: surfaceAt(at.x, at.z, time, chop), entered: -1, grab: -1, root: { x, y: surfaceAt(x, z, time, chop), z }, heading: { x: 0, z: 1 }, held: 0, depth: 0 };
}

/** What lies under a body in the sea or on its way into it: the rock or the bed, and not a pier's deck over its head. */
const under = (g: Game, x: number, z: number): number => (deckAt(x, z) === null ? g.world.ground(x, z) : surface(x, z));

/** The way off a cliff's face at a point: down the rock, and away from the land. */
function offRock(g: Game, at: V3): XZ {
  const [d, land] = [0.4, nearestLand(at.x, at.z)];
  const slope = (dx: number, dz: number): number => clamp((g.world.ground(at.x - dx, at.z - dz) - g.world.ground(at.x + dx, at.z + dz)) / (2 * d), -1, 1);
  const out = land && land.off > 0 ? { x: (at.x - land.x) / land.off, z: (at.z - land.z) / land.off } : { x: 0, z: 0 };
  const [x, z] = [slope(d, 0) + out.x * 1.5, slope(0, d) + out.z * 1.5];
  const len = Math.hypot(x, z) || 1;
  return { x: x / len, z: z / len };
}

/**
 * One frame in the sea. `die` is the death at the end of it (falls.ts: where the Echoes lie). Returns nothing; the body, the speeds and `f.water` are
 * changed, and `Splash` and `Seized` are emitted when they happen.
 */
export function waterStep(g: Game, f: Falling, die: (g: Game, lip: V3) => void): void {
  const w = f.water!;
  const id = g.player.id;
  const tr = g.ecs.c.transform.get(id)!;
  const dt = 1 / SIM.hz;
  const chop = seaChopNow(g);
  const time = seaTimeOf(g);
  const wet = w.entered < 0 ? 0 : f.frame - w.entered; // frames the sea has had it
  if (wet >= WATER.max || g.ecs.c.actor.get(id)!.move === 'death') return; // (the death comes, and the body lies where it is, as at the foot of a pit: it is not drawn on in the dark)
  f.frame++;
  w.surface = surfaceAt(tr.pos.x, tr.pos.z, time, chop);
  if (w.entered < 0) {
    f.vy -= WATER.gravity * dt; // still in the air: it falls as a body does, and keeps its run
    tr.pos.x += f.vx * dt;
    tr.pos.z += f.vz * dt;
    tr.pos.y += f.vy * dt;
    const rock = under(g, tr.pos.x, tr.pos.z);
    if (tr.pos.y < rock && rock > w.surface - 0.3) { // a ledge of the cliff: it strikes that, and is thrown off
      if (f.vy < -4) g.events.emit('Dropped', { entity: id, at: { x: tr.pos.x, y: rock, z: tr.pos.z }, height: (f.vy * f.vy) / (2 * WATER.gravity) });
      const off = offRock(g, tr.pos);
      const speed = Math.max(WATER.thrown, Math.hypot(f.vx, f.vz) * 0.7);
      Object.assign(f, { vx: off.x * speed, vz: off.z * speed, vy: Math.min(f.vy * 0.25, 0) });
      tr.pos.y = rock;
      if (f.frame >= WATER.max) die(g, f.lip); // (it lies on the rock: past saving all the same)
      return;
    }
    if (tr.pos.y <= w.surface) { // it meets the water
      w.entered = f.frame;
      const speed = Math.hypot(f.vy, f.vx, f.vz);
      g.events.emit('Splash', { at: { x: tr.pos.x, y: w.surface, z: tr.pos.z }, speed, size: splashSize(speed) });
      f.vy *= WATER.entryKeep;
      f.vx *= WATER.entryAcross;
      f.vz *= WATER.entryAcross;
      tr.pos.y = Math.min(tr.pos.y, w.surface);
    }
    return;
  }
  const since = f.frame - w.entered;
  if (w.grab < 0 && since >= WATER.seize) {
    w.grab = f.frame;
    const [hx, hz] = [w.root.x - tr.pos.x, w.root.z - tr.pos.z];
    const len = Math.hypot(hx, hz) || 1;
    w.heading = { x: hx / len, z: hz / len };
    g.events.emit('Seized', { entity: id, at: { ...tr.pos }, root: { ...w.root } });
  }
  w.held = w.grab < 0 ? 0 : f.frame - w.grab;
  const held = smooth(w.held / WATER.ramp); // how hard the tentacle has it
  const depth = Math.max(0, w.surface - tr.pos.y);
  let up = -WATER.damp * f.vy - WATER.drag * f.vy * Math.abs(f.vy);
  if (w.grab < 0) up += clamp(WATER.spring * (depth - WATER.afloat), -12, 6); // the lungs' air holds it chest-deep
  up -= WATER.pull * held; // and it is drawn down...
  f.vy += up * dt;
  const keep = Math.exp(-WATER.swim * dt);
  f.vx *= keep;
  f.vz *= keep;
  if (held > 0) { // ...and out, the way the tentacle lies
    f.vx += w.heading.x * WATER.draw * held * dt;
    f.vz += w.heading.z * WATER.draw * held * dt;
  }
  tr.pos.x += f.vx * dt;
  tr.pos.z += f.vz * dt;
  tr.pos.y += f.vy * dt;
  const bed = under(g, tr.pos.x, tr.pos.z); // the seabed is under it: where the sea is shallow it is dragged along the bottom, out into the deep
  if (tr.pos.y < bed + 0.02) {
    tr.pos.y = bed + 0.02;
    f.vy = Math.max(f.vy, 0);
  }
  w.depth = Math.max(0, w.surface - tr.pos.y);
  if (w.grab >= 0) { // it is drawing the body out: the root stays ahead of it
    w.root.x = tr.pos.x + w.heading.x * WATER.root;
    w.root.z = tr.pos.z + w.heading.z * WATER.root;
    w.root.y = surfaceAt(w.root.x, w.root.z, time, chop);
  }
  if (w.held >= WATER.held || wet >= WATER.max) die(g, f.lip);
}

/** How dark the picture is for a body in the sea, 0 to 1: nothing until the tentacle has it, black as it is drawn out and under, past saving. */
export function waterDark(w: WaterFall): number {
  const [from, to] = WATER.dark;
  return smooth((w.held - from) / (to - from));
}

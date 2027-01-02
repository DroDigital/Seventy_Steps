/**
 * Third-person camera (spec §3B), simulated at 60 Hz: orbits a pivot above the player from look
 * input, swings toward the lock-on target, and pulls in when the boom hits a collider or the
 * ground (then eases back out). The boom hangs slightly over the right shoulder. Pure: the renderer
 * applies it to a Three.js camera.
 *
 * Two looks (data/cameraModes.ts). The rig keeps the mode's numbers; Classic frames a locked-on foe: the point the boom
 * hangs from (the anchor) moves toward the foe and up to where the lens should look, and the boom lengthens with the foe's height, so
 * the lens stays on the line `yaw` looks along (the sticks, the lock and the minimap read it) but stands back far enough to see the whole.
 * For a tall foe the lens looks at the middle of the band from the investigator's feet to the foe's top (round 104), so a giant's head
 * and the investigator are in the picture together, rather than the foe's middle with its top cut off.
 */

import { clamp, segmentCylinder, wrapAngle, yawOf, type V3 } from '../core/geom';
import { CAMERA_MODES, type CameraMode, type FrameTuning, type CameraTuning } from '../data/cameraModes';
import { CAMERA, FALL, PLAYER, STOREY, WATER } from '../data/tuning';
import { floorUnder, raycast, type Collider, type CollisionWorld } from '../world/colliders';

export interface CameraRig {
  mode: CameraMode;
  yaw: number; // the direction the camera looks (0 = +z)
  pitch: number; // positive looks down from above
  dist: number; // boom length after collision
  prevYaw: number;
  prevPitch: number;
  prevDist: number;
  pos: V3; // lens position after the last step
  recenter: number; // frames left swinging behind the player
  mountLift: number; // eased vehicle perspective above the ordinary pivot
  prevMountLift: number;
  lead: number; // metres the anchor stands ahead of the pivot, along `yaw` (framing a foe)
  prevLead: number;
  rise: number; // metres the anchor stands above the pivot
  prevRise: number;
  reach: number; // the boom length asked of the walls: the mode's, or a framed foe's
  fov: number; // the lens, vertical degrees
  prevFov: number;
  share?: { x: number; z: number }; // local co-op (coop.ts): how far the pivot is drawn from the investigator toward a companion...
  prevShare?: { x: number; z: number };
  spread?: number; // ...and how much longer the boom runs to keep both in the picture
  prevSpread?: number;
  drawn?: number; // metres the boom is longer for what has him in its hands (heldView.ts)
  still?: number; // frames since the hand last turned it (at the Alert's wheel it then swings round astern of her)
}

/** The foe a lock holds, as the camera frames it: where it stands and how tall it is. */
export interface Frame {
  feet: V3;
  height: number;
}

/** The way the camera is to look: to one side of `toward`, by no less than `least` radians and no more than `most`; it swings there at `rate` a second. Within that it is the hand's to turn. */
export interface Swing {
  toward: number;
  least: number;
  most: number;
  rate: number;
}

export interface CameraInput {
  lookX: number;
  lookY: number;
  pivot: V3;
  focus: V3 | null; // lock-on aim point
  frame?: Frame | null; // the locked foe, when it is to be framed (not while talking or driving)
  behind: number; // the player's yaw, for recentring
  distance?: number; // a vehicle needs a longer boom; collision still shortens it
  probe?: number; // over an edge: the height the boom's walls are read at (hangPoint)
  swing?: Swing | null; // what has him in its hands is to be seen past him (heldView.ts)
  water?: WaterAt; // the lens is kept out of it
  sea?: boolean; // the fall is into the sea: the camera follows the body down and looks down at it, not straight down (round 55)
}

/** Classic unless told otherwise: what the simulation's bots and audits are measured through. The game takes up the setting's look (main.ts). */
export function createCameraRig(yaw: number, mode: CameraMode = 'classic'): CameraRig {
  const { pitch, distance, fov } = CAMERA_MODES[mode];
  return { mode, yaw, pitch, dist: distance, prevYaw: yaw, prevPitch: pitch, prevDist: distance, pos: { x: 0, y: 0, z: 0 }, recenter: 0, mountLift: 0, prevMountLift: 0, lead: 0, prevLead: 0, rise: 0, prevRise: 0, reach: distance, fov, prevFov: fov };
}

/** Takes up a look (the setting), setting down the boom of the one before: its pitch and length are not the new one's. */
export function setCameraMode(rig: CameraRig, mode: CameraMode): void {
  if (rig.mode === mode) return;
  rig.mode = mode;
  resetAim(rig, rig.yaw);
  resetBoom(rig);
}

/** The boom as it hangs at rest: the mode's length, no framing, no driver's lift (a rise from a fall, a candle or a journey). */
export function resetBoom(rig: CameraRig): void {
  const { distance, fov } = CAMERA_MODES[rig.mode];
  Object.assign(rig, { mountLift: 0, prevMountLift: 0, dist: distance, prevDist: distance, reach: distance, lead: 0, prevLead: 0, rise: 0, prevRise: 0, fov, prevFov: fov, drawn: 0 });
}

/** The camera turned to `yaw`, at its mode's resting pitch. */
export function resetAim(rig: CameraRig, yaw: number): void {
  const { pitch } = CAMERA_MODES[rig.mode];
  Object.assign(rig, { yaw, prevYaw: yaw, pitch, prevPitch: pitch });
}

/** Unit vector from the pivot toward the lens. */
export function boomDir(yaw: number, pitch: number): V3 {
  return { x: -Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch) };
}

/** The point the boom hangs from, before the shoulder: the pivot, moved `lead` metres along `yaw` and `rise` up (framing a foe). */
export function anchorPoint(pivot: V3, yaw: number, lead: number, rise: number): V3 {
  return { x: pivot.x + Math.sin(yaw) * lead, y: pivot.y + rise, z: pivot.z + Math.cos(yaw) * lead };
}

const GAP = 0.001; // keep the next leg of the camera rig clear of the expanded collider
const slim = (c: Collider): boolean => c.kind === 'cylinder' && !!c.slim;
const stopsLens = (c: Collider): boolean => !slim(c);

/**
 * Metres of `clear` the lens may stand out along `direction` without standing in a porch's post or a portico's column (`slim`): such a thing hides a
 * strip of the picture and no more, so the boom passes it, and is only kept from ending in it, short of it by the least the lens's corners need.
 * (2026-12-28: read as a wall, a post brought the lens from five metres behind the investigator to the back of their head for as long as it lay
 * across the boom: on every walk up to a lit door that has a porch.)
 */
function offPosts(w: CollisionWorld, from: V3, direction: V3, clear: number): number {
  const at = { x: from.x + direction.x * clear, y: from.y + direction.y * clear, z: from.z + direction.z * clear };
  let out = clear;
  for (const c of w.near?.(at.x - CAMERA.post, at.z - CAMERA.post, at.x + CAMERA.post, at.z + CAMERA.post) ?? w.colliders) {
    if (c.kind !== 'cylinder' || !c.slim || w.off.has(c)) continue;
    const r = c.radius + CAMERA.post;
    if (at.y < c.y0 - CAMERA.post || at.y > c.y1 + CAMERA.post || Math.hypot(at.x - c.x, at.z - c.z) >= r) continue;
    const to = { x: direction.x * clear, y: direction.y * clear, z: direction.z * clear };
    out = Math.min(out, Math.max(0, segmentCylinder(from, to, c.x, c.z, r, c.y0 - CAMERA.post, c.y1 + CAMERA.post) * clear - GAP));
  }
  return out;
}

/** Leave room for the corners of the lens's near plane, including when its path grazes a wall. */
function clearOffset(w: CollisionWorld, from: V3, direction: V3, distance: number): number {
  const reach = distance + GAP;
  const end = { x: from.x + direction.x * reach, y: from.y + direction.y * reach, z: from.z + direction.z * reach };
  return offPosts(w, from, direction, Math.max(0, raycast(w, from, end, stopsLens, CAMERA.margin) * reach - GAP));
}

/** How much lock-on lead and rise will fit between the pivot and a wall or ceiling. */
export function anchorClearance(w: CollisionWorld, pivot: V3, yaw: number, lead: number, rise: number): number {
  const length = Math.hypot(lead, rise);
  if (length <= 1e-4) return 1;
  const direction = { x: Math.sin(yaw) * lead / length, y: rise / length, z: Math.cos(yaw) * lead / length };
  return clearOffset(w, pivot, direction, length) / length;
}

/** The point the boom hangs from: the pivot moved over the player's right shoulder, short of any wall. */
export function shoulderPoint(w: CollisionWorld, pivot: V3, yaw: number, shoulder = CAMERA.shoulder): V3 {
  const rx = -Math.cos(yaw);
  const rz = Math.sin(yaw);
  const k = clearOffset(w, pivot, { x: rx, y: 0, z: rz }, shoulder);
  return { x: pivot.x + rx * k, y: pivot.y, z: pivot.z + rz * k };
}

/** The height the camera follows the investigator at: over an edge it follows only part of the way down, and looks down after them (round 54). */
export function followY(f: { lip: V3; water?: unknown } | null, y: number): number {
  return f ? f.lip.y + (y - f.lip.y) * (f.water ? WATER.follow : FALL.follow) : y;
}

/**
 * Where the boom hangs from, and the point its walls are read at. Over an edge the body is below the ground the world reads (a pit's floor
 * is the room's), so the ground and walls are read from the lip's height, `probe`, and only the hanging point drops: the camera stays at the
 * rim and looks down after the fall, rather than being shut in against the floor the body has gone through (round 54).
 */
export function hangPoint(w: CollisionWorld, pivot: V3, yaw: number, probe?: number, shoulder = CAMERA.shoulder): { read: V3; base: V3 } {
  if (probe === undefined) {
    const base = shoulderPoint(w, pivot, yaw, shoulder);
    return { read: base, base };
  }
  const read = shoulderPoint(w, { ...pivot, y: probe }, yaw, shoulder);
  return { read, base: { ...read, y: pivot.y } };
}

/** How high the water stands over a place, asked from a height, or null where there is none (wet.ts). */
export type WaterAt = (x: number, z: number, y: number) => number | null;

/**
 * Lens position for a boom hanging from `base`, kept out of the water and above the ground: above the floor under the higher of the two, so that a lens that dips below its own
 * floor is not set down on the one beneath. Where a floor or a roof is over that, it is kept under it too, and in a crack halfway between them.
 */
export function lensPosition(w: CollisionWorld, base: V3, yaw: number, pitch: number, dist: number, water?: WaterAt): V3 {
  const d = boomDir(yaw, pitch);
  const p = { x: base.x + d.x * dist, y: base.y + d.y * dist, z: base.z + d.z * dist };
  const from = Math.max(p.y, base.y);
  const floor = floorUnder(w, p.x, p.z, from);
  p.y = Math.max(p.y, floor + CAMERA.clearance, (water?.(p.x, p.z, from) ?? -Infinity) + CAMERA.overWater);
  if (w.tiers?.at(p.x, p.z)) {
    const over = w.tiers.over(p.x, p.z, floor + STOREY.step);
    p.y = Math.min(p.y, Math.max(over - CAMERA.clearance, (floor + Math.min(over, floor + 2 * CAMERA.clearance)) / 2));
  }
  return p;
}

/** The furthest a boom can reach without putting its lens against an obstacle. */
export function clearBoom(w: CollisionWorld, read: V3, yaw: number, pitch: number, distance: number): number {
  return clearOffset(w, read, boomDir(yaw, pitch), distance);
}

const smooth = (t: number): number => t * t * (3 - 2 * t);
const RAD = Math.PI / 180;
const ABOUT = 0.25; // radians: a lens no farther off the line than this to the left of it goes round to the right like one behind him
const FIT = 1.15; // the room left about a foe the lens widens to fit
const FOV_FOLLOW = 6; // 1/s: how fast the lens widens where a wall cuts the boom short, and narrows again

/** What a lock on `foe` asks of the camera, in a look that frames one: where the anchor stands, how long the boom, how wide the lens, and the pitch that puts the lens at a low height below what it looks at. */
export function framing(f: FrameTuning, tune: CameraTuning, foe: Frame, pivot: V3): { lead: number; rise: number; reach: number; fov: number; pitch: number } {
  const h = clamp(foe.height, f.height[0], f.height[1]);
  const away = Math.hypot(foe.feet.x - pivot.x, foe.feet.z - pivot.z); // how far the foe stands from the investigator
  const lead = Math.min(f.leadMax, away * f.lead);
  const back = clamp(f.back[0] + f.back[1] * h, f.back[2], f.back[3]);
  const behind = Math.max(tune.distance, back); // the lens's distance behind the investigator
  const reach = behind + lead;
  const lensY = pivot.y + clamp(f.lensUp[0] + f.lensUp[1] * h, f.lensUp[2], f.lensUp[3]);
  const tall = smooth(clamp((h - f.tall[0]) / (f.tall[1] - f.tall[0]), 0, 1));
  const fixed = foe.feet.y + clamp(f.aim[0] * h, f.aim[1], f.aim[2]);
  const top = Math.atan2(foe.feet.y + h - lensY, behind + away); // the foe's top, as the lens sees it
  const ground = Math.atan2(pivot.y - tune.pivotHeight - lensY, behind); // the investigator's feet, as the lens sees them
  const aimY = fixed + (lensY + reach * Math.sin((top + ground) / 2) - fixed) * tall; // a tall foe: the middle of that band
  const sin = Math.sin(f.pitchMost);
  return {
    lead,
    rise: aimY - pivot.y,
    reach,
    fov: tune.fov + (f.fovTall - tune.fov) * tall,
    pitch: Math.asin(clamp((lensY - aimY) / reach, -sin, sin)),
  };
}

/** The vertical field of view (degrees) in which a lens at `lens`, looking at `base`, holds a foe from its feet to `height` metres above them, with a little to spare. */
export function fitFov(lens: V3, base: V3, feet: V3, height: number): number {
  const across = Math.max(1, Math.hypot(feet.x - lens.x, feet.z - lens.z));
  const look = Math.atan2(base.y - lens.y, Math.max(1, Math.hypot(base.x - lens.x, base.z - lens.z)));
  const off = (y: number): number => Math.abs(Math.atan2(y - lens.y, across) - look);
  return (2 * Math.max(off(feet.y), off(feet.y + height)) * FIT) / RAD;
}

export function stepCamera(rig: CameraRig, inp: CameraInput, w: CollisionWorld, dt: number): void {
  const tune = CAMERA_MODES[rig.mode];
  rig.prevYaw = rig.yaw;
  rig.prevPitch = rig.pitch;
  rig.prevDist = rig.dist;
  rig.prevLead = rig.lead;
  rig.prevRise = rig.rise;
  rig.prevFov = rig.fov;
  const k = Math.min(1, CAMERA.follow * dt);
  const f = tune.frame;
  const fr = f && inp.frame && inp.focus && inp.probe === undefined ? framing(f, tune, inp.frame, inp.pivot) : null;
  const asked = inp.distance ?? tune.distance;
  if (f) {
    const kf = Math.min(1, f.follow * dt); // the framing comes in and goes out slowly, so a lock lost or switched is a drift, not a cut
    rig.lead += ((fr?.lead ?? 0) - rig.lead) * kf;
    rig.rise += ((fr?.rise ?? 0) - rig.rise) * kf;
    rig.reach += ((fr?.reach ?? asked) - rig.reach) * kf;
  } else rig.reach = asked;
  if (inp.focus) {
    const dx = inp.focus.x - inp.pivot.x;
    const dz = inp.focus.z - inp.pivot.z;
    rig.yaw = wrapAngle(rig.yaw + wrapAngle(yawOf(dx, dz) + (inp.swing?.least ?? 0) - rig.yaw) * k);
    const want = fr ? fr.pitch : tune.lockPitch + Math.atan2(inp.pivot.y - inp.focus.y + tune.lockLift, Math.max(1, Math.hypot(dx, dz)));
    rig.pitch += (clamp(want, tune.pitchMin, fr && f ? f.pitchMost : tune.lockPitchMax) - rig.pitch) * k;
    rig.recenter = 0;
  } else if (inp.probe !== undefined) {
    rig.pitch += ((inp.sea ? WATER.lookPitch : FALL.lookPitch) - rig.pitch) * k; // over an edge the camera is not the hand's: it swings up to look down after the fall (round 54)
    rig.recenter = 0;
  } else if (rig.recenter > 0) {
    rig.recenter--;
    rig.yaw = wrapAngle(rig.yaw + wrapAngle(inp.behind - rig.yaw) * k);
    rig.pitch += (tune.pitch - rig.pitch) * k;
  } else {
    rig.yaw = wrapAngle(rig.yaw - inp.lookX);
    rig.pitch = clamp(rig.pitch + inp.lookY, tune.pitchMin, tune.pitchMax);
  }
  if (inp.swing && !inp.focus) {
    const off = wrapAngle(rig.yaw - inp.swing.toward);
    const side = off < -ABOUT ? -1 : 1; // (from about behind him: to where the lock goes, and it stands on his right)
    rig.yaw = wrapAngle(rig.yaw + (side * clamp(Math.abs(off), inp.swing.least, inp.swing.most) - off) * Math.min(1, inp.swing.rate * dt));
  }
  const free = anchorClearance(w, inp.pivot, rig.yaw, rig.lead, rig.rise);
  rig.lead *= free;
  rig.rise *= free;
  const { read, base } = hangPoint(w, anchorPoint(inp.pivot, rig.yaw, rig.lead, rig.rise), rig.yaw, inp.probe, tune.shoulder);
  const allowed = clearBoom(w, read, rig.yaw, rig.pitch, rig.reach);
  rig.dist = allowed < rig.dist ? allowed : Math.min(allowed, rig.dist + tune.easeOut * dt);
  rig.pos = lensPosition(w, base, rig.yaw, rig.pitch, rig.dist, inp.water);
  // where a wall or a near foe leaves less room than the framing counted on, the lens widens to keep it whole: the foe, and the investigator too
  const ground = { x: inp.pivot.x, y: inp.pivot.y - tune.pivotHeight, z: inp.pivot.z };
  const fit = fr && f && inp.frame ? Math.max(fitFov(rig.pos, base, inp.frame.feet, clamp(inp.frame.height, f.height[0], f.height[1])), fitFov(rig.pos, base, ground, PLAYER.height)) : 0;
  const want = Math.min(f?.fovMost ?? tune.fov, Math.max(fr?.fov ?? tune.fov, fit)); // a framed foe's lens may widen past the look's own, where a wall leaves a giant's top out
  rig.fov += (want - rig.fov) * Math.min(1, (f?.follow ?? FOV_FOLLOW) * dt);
}

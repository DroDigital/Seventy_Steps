/** The camera's two looks, including size-aware framing for Classic's locks. */

import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { v3, type V3 } from '../src/core/geom';
import { CAMERA_MODES, CAMERA_MODE_IDS, cameraModeOf, type CameraMode } from '../src/data/cameraModes';
import { getEntity } from '../src/data/registry';
import { CAMERA, RENDER, SETTINGS } from '../src/data/tuning';
import { fovOf, nearLens, placeCamera } from '../src/render/followCamera';
import { anchorPoint, clearBoom, createCameraRig, fitFov, framing, hangPoint, resetAim, resetBoom, setCameraMode, stepCamera, type CameraRig, type Frame } from '../src/systems/camera';
import { toCombatant } from '../src/systems/creatures';
import { setLock } from '../src/systems/lockOn';
import { steps, scriptedGame } from './helpers';
import type { CollisionWorld } from '../src/world/colliders';
import { createArenaWorld } from '../src/world/arena';

const open: CollisionWorld = { colliders: [], off: new Set(), ground: () => 0, contain: () => undefined }; // flat ground, no walls
const RAD = Math.PI / 180;
const still = { lookX: 0, lookY: 0, behind: 0 };

/** Steps a rig on a lock of `foe` (or none) with the investigator at `pivot`. */
function run(rig: CameraRig, n: number, pivot: V3, foe: Frame | null, w: CollisionWorld = open): void {
  const focus = foe ? { x: foe.feet.x, y: foe.feet.y + Math.min(6, foe.height * 0.6), z: foe.feet.z } : null;
  for (let i = 0; i < n; i++) stepCamera(rig, { ...still, pivot, focus, frame: foe }, w, 1 / 60);
}

/** Is `p` inside the lens's vertical and horizontal field of view? (The picture is 16:9.) */
function seen(rig: CameraRig, pivot: V3, p: V3, room = 1): boolean {
  const { base } = hangPoint(open, anchorPoint(pivot, rig.yaw, rig.lead, rig.rise), rig.yaw, undefined, CAMERA_MODES[rig.mode].shoulder);
  const [look, to] = [sub(base, rig.pos), sub(p, rig.pos)];
  const [lp, tp] = [Math.atan2(look.y, Math.hypot(look.x, look.z)), Math.atan2(to.y, Math.hypot(to.x, to.z))];
  const vertical = (rig.fov * RAD) / 2;
  const horizontal = Math.atan(Math.tan(vertical) * (16 / 9));
  const turn = Math.abs(Math.atan2(to.x, to.z) - Math.atan2(look.x, look.z));
  return Math.abs(tp - lp) < vertical * room && Math.min(turn, 2 * Math.PI - turn) < horizontal * room;
}
const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const horizontal = (a: V3, b: V3): number => Math.hypot(a.x - b.x, a.z - b.z);

describe('camera clearance beneath a ceiling', () => {
  const room = (height: number): CollisionWorld => ({
    ...open,
    colliders: [{ kind: 'box', min: v3(-10, height, -10), max: v3(10, height + 1, 10) }],
  });

  it('keeps the interpolated lens below a ceiling as the boom pulls in', () => {
    const { g, player } = scriptedGame();
    (g as { world: CollisionWorld }).world = room(2.5);
    const tr = g.ecs.c.transform.get(player)!;
    tr.pos = v3(0, 0, 0);
    tr.prev = v3(0, 0, 0);
    Object.assign(g.camera, { yaw: 0, prevYaw: 0, pitch: 0.9, prevPitch: 0.9, prevDist: 5.6, dist: 0.5 });
    const camera = new PerspectiveCamera();
    placeCamera(camera, g, 0.5);
    expect(camera.position.y).toBeLessThan(2.5 - 0.1);
    expect(camera.position.y).toBeGreaterThan(CAMERA.pivotHeight);
  });

  it('pulls in closer than the old minimum when the ceiling is near', () => {
    const rig = createCameraRig(0);
    rig.pitch = 0.9;
    stepCamera(rig, { ...still, pivot: v3(0, CAMERA.pivotHeight, 0), focus: null }, room(2), 1 / 60);
    expect(rig.dist).toBeLessThan(0.5);
    expect(rig.pos.y).toBeLessThan(2);
  });

  it('preserves the full boom and its position in an unobstructed space', () => {
    const rig = createCameraRig(0);
    rig.pitch = 0.9;
    stepCamera(rig, { ...still, pivot: v3(0, CAMERA.pivotHeight, 0), focus: null }, open, 1 / 60);
    expect(rig.dist).toBeCloseTo(CAMERA_MODES.classic.distance);
    expect(rig.pos.y).toBeCloseTo(CAMERA.pivotHeight + Math.sin(0.9) * rig.dist);
    expect(rig.pos.z).toBeCloseTo(-Math.cos(0.9) * rig.dist);
  });
});

it.each([
  { shape: 'a box', yaw: 0 },
  { shape: 'a rotated box', yaw: Math.PI / 3 },
])('lets the camera move away from the padding at the corner of $shape', ({ yaw }) => {
  const at = (x: number, z: number): V3 => v3(x * Math.cos(yaw) + z * Math.sin(yaw), CAMERA.pivotHeight, z * Math.cos(yaw) - x * Math.sin(yaw));
  const centre = at(-2, -2);
  const w: CollisionWorld = {
    ...open,
    colliders: yaw === 0
      ? [{ kind: 'box', min: v3(-4, 0, -4), max: v3(0, 5, 0) }]
      : [{ kind: 'obox', x: centre.x, z: centre.z, hx: 2, hz: 2, y0: 0, y1: 5, yaw }],
  };
  const pivot = at(0.29, 0.29);
  const away = yaw - 2.7;
  const tune = CAMERA_MODES.classic;
  expect(horizontal(hangPoint(w, pivot, away, undefined, tune.shoulder).base, pivot)).toBeCloseTo(tune.shoulder);
  expect(clearBoom(w, pivot, away, 0, tune.distance)).toBeCloseTo(tune.distance);
  expect(clearBoom(w, pivot, away + Math.PI, 0, tune.distance)).toBe(0);
  expect(clearBoom(w, at(-0.1, -0.1), away, 0, tune.distance)).toBe(0);
});

describe("a porch's post across the boom", () => {
  const post = (x: number, z: number, slim = true): CollisionWorld => ({ ...open, colliders: [{ kind: 'cylinder', x, z, radius: 0.1, y0: -0.5, y1: 3.1, slim }] });
  const tune = CAMERA_MODES.classic;
  const lens = (w: CollisionWorld, pivot: V3): V3 => {
    const rig = createCameraRig(0);
    stepCamera(rig, { ...still, pivot, focus: null }, w, 1 / 60);
    return rig.pos;
  };

  it('is looked past: the lens keeps its place behind the investigator all the way by it', () => {
    let last = 0;
    for (let z = 0; z <= 5; z += 0.05) { // walking away from the lens, the post falling back from beside the investigator toward it
      const pivot = v3(0, CAMERA.pivotHeight, z);
      const out = horizontal(lens(post(-tune.shoulder, 0), pivot), pivot);
      expect(out, `the post ${z.toFixed(2)} m behind`).toBeGreaterThan(horizontal(lens(open, pivot), pivot) - 0.7); // (a wall there would leave it at their head)
      last = out;
    }
    expect(last).toBeGreaterThan(4);
    expect(horizontal(lens(post(-tune.shoulder, -1, false), v3(0, CAMERA.pivotHeight, 0)), v3(0, CAMERA.pivotHeight, 0))).toBeLessThan(1.2); // (what is not slim still pulls it in)
  });

  it('never has the lens standing in it', () => {
    const pivot = v3(0, CAMERA.pivotHeight, 0);
    for (let x = -1.2; x <= 0.4; x += 0.04) {
      for (let z = -6.4; z <= -4.4; z += 0.04) {
        const at = lens(post(x, z), pivot);
        expect(Math.hypot(at.x - x, at.z - z), `a post at ${x.toFixed(2)}, ${z.toFixed(2)}`).toBeGreaterThan(0.1 + CAMERA.post - 0.01);
      }
    }
  });
});

it('keeps the near plane inside the room when orbiting almost parallel to a wall', () => {
  const { g, player } = scriptedGame();
  (g as { world: CollisionWorld }).world = {
    ...open,
    colliders: [{ kind: 'box', min: v3(-1, 0, -20), max: v3(0, 5, 20) }],
  };
  const tr = g.ecs.c.transform.get(player)!;
  tr.pos = tr.prev = v3(0.9, 0, 0);
  const camera = new PerspectiveCamera(80, 16 / 9, RENDER.near, RENDER.far);
  Object.assign(g.camera, { mode: 'classic', prevYaw: 0.06, yaw: 0.15, pitch: 0, prevPitch: 0, prevDist: 5.6, dist: 5.6 });
  for (const alpha of [0, 0.25, 0.5, 0.75, 1]) {
    placeCamera(camera, g, alpha);
    camera.updateMatrixWorld();
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      expect(new Vector3(x, y, -1).unproject(camera).x, `near plane corner at alpha ${alpha}`).toBeGreaterThan(0);
    }
  }
});

it('keeps the interpolated lock-on anchor from carrying the lens through a wall', () => {
  const { g, player } = scriptedGame();
  (g as { world: CollisionWorld }).world = {
    ...open,
    colliders: [{ kind: 'box', min: v3(-0.2, 0, 1.8), max: v3(0.2, 4, 2.2) }],
  };
  const tr = g.ecs.c.transform.get(player)!;
  tr.pos = tr.prev = v3(0, 0, 0);
  Object.assign(g.camera, { mode: 'classic', prevYaw: -0.9, yaw: 0.9, prevLead: 2, lead: 2, prevDist: 0.2, dist: 0.2 });
  const camera = new PerspectiveCamera(80, 16 / 9, RENDER.near, RENDER.far);
  placeCamera(camera, g, 0.5);
  expect(camera.position.z).toBeLessThan(1.7);
});

/** How far up the picture `p` is: 0 at its centre, 1 at the top edge, -1 at the bottom (the vertical field, as the lens holds it). */
function up(rig: CameraRig, pivot: V3, p: V3): number {
  const { base } = hangPoint(open, anchorPoint(pivot, rig.yaw, rig.lead, rig.rise), rig.yaw, undefined, CAMERA_MODES[rig.mode].shoulder);
  const [look, to] = [sub(base, rig.pos), sub(p, rig.pos)];
  const [lp, tp] = [Math.atan2(look.y, Math.hypot(look.x, look.z)), Math.atan2(to.y, Math.hypot(to.x, to.z))];
  return (tp - lp) / ((rig.fov * RAD) / 2);
}

describe('the setting', () => {
  it('names a look for each value: the one over the shoulder is the default, and Classic is the other', () => {
    expect(CAMERA_MODE_IDS.map((_, i) => cameraModeOf(i))).toEqual(['shoulder', 'classic']);
    expect(cameraModeOf(SETTINGS.camera[3])).toBe('shoulder');
    expect(cameraModeOf(-4)).toBe('shoulder');
    expect(cameraModeOf(99)).toBe('classic');
    expect(SETTINGS.camera[1]).toBe(CAMERA_MODE_IDS.length - 1);
  });

  it('keeps Classic near its original free camera (2026-11-27: lower, further back, narrower) and frames locks', () => {
    const c = CAMERA_MODES.classic;
    expect(Math.abs(c.pivotHeight - CAMERA.pivotHeight)).toBeLessThan(0.25);
    expect(Math.abs(c.distance - CAMERA.distance)).toBeLessThan(1);
    expect(Math.abs(c.fov - RENDER.fovDeg)).toBeLessThan(10);
    expect(c.distance * Math.tan((c.fov * RAD) / 2)).toBeLessThan(CAMERA.distance * Math.tan((RENDER.fovDeg * RAD) / 2)); // the figure no smaller
    expect(Math.abs(c.pitch - CAMERA.pitch)).toBeLessThan(0.1);
    expect(c.frame).not.toBeNull();
    expect(createCameraRig(0).mode).toBe('classic');
  });
});

describe('Classic', () => {
  it('keeps a small locked foe visible above the investigator at combat distance', () => {
    const pivot = v3(0, CAMERA_MODES.classic.pivotHeight, 0);
    const rig = createCameraRig(0, 'classic');
    run(rig, 400, pivot, { feet: v3(0, 0, 5), height: 1.6 });
    const { base } = hangPoint(open, anchorPoint(pivot, rig.yaw, rig.lead, rig.rise), rig.yaw, undefined, CAMERA_MODES.classic.shoulder);
    const camera = new PerspectiveCamera(rig.fov, 16 / 9, 0.1, 100);
    camera.position.set(rig.pos.x, rig.pos.y, rig.pos.z);
    camera.lookAt(base.x, base.y, base.z);
    camera.updateMatrixWorld();
    const head = new Vector3(0, 1.8, 0).project(camera);
    const foe = new Vector3(0, 0.8, 5).project(camera);
    expect(foe.y).toBeGreaterThan(head.y);
  });

  it('adapts its framing to each locked foe while retaining a close view of a person', () => {
    const tune = CAMERA_MODES.classic;
    const pivot = v3(0, tune.pivotHeight, 0);
    const rigs = [1.8, 6, 14].map((height) => {
      const rig = createCameraRig(0, 'classic');
      run(rig, 400, pivot, { feet: v3(0, 0, 8), height });
      return rig;
    });
    expect(horizontal(rigs[0].pos, pivot)).toBeLessThan(CAMERA.distance + 2);
    expect(rigs[1].reach).toBeGreaterThan(rigs[0].reach);
    expect(rigs[2].reach).toBeGreaterThan(rigs[1].reach);
    expect(rigs[2].rise).toBeGreaterThan(rigs[0].rise);
    for (const [i, height] of [1.8, 6, 14].entries()) {
      expect(seen(rigs[i], pivot, v3(0, height, 8)), `top of ${height}m foe`).toBe(true);
      expect(seen(rigs[i], pivot, v3(0, 0, 8)), `feet of ${height}m foe`).toBe(true);
    }
  });

  it('eases when switching target size and when releasing the lock', () => {
    const pivot = v3(0, CAMERA_MODES.classic.pivotHeight, 0);
    const rig = createCameraRig(0, 'classic');
    run(rig, 400, pivot, { feet: v3(0, 0, 8), height: 1.8 });
    let last = { ...rig.pos }, worst = 0;
    for (let i = 0; i < 300; i++) {
      run(rig, 1, pivot, { feet: v3(0, 0, 8), height: 14 });
      worst = Math.max(worst, Math.hypot(rig.pos.x - last.x, rig.pos.y - last.y, rig.pos.z - last.z));
      last = { ...rig.pos };
    }
    expect(worst).toBeLessThan(0.6);
    const reach = rig.reach;
    run(rig, 20, pivot, null);
    expect(rig.reach).toBeLessThan(reach);
    expect(rig.reach).toBeGreaterThan(CAMERA_MODES.classic.distance);
    run(rig, 600, pivot, null);
    expect(rig.reach).toBeCloseTo(CAMERA_MODES.classic.distance, 1);
    expect(rig.lead).toBeLessThan(0.05);
  });
});

describe('over the shoulder, the default', () => {
  it('keeps its own short boom on a lock, with a person and the investigator both in the picture', () => {
    const tune = CAMERA_MODES.shoulder;
    const pivot = v3(0, tune.pivotHeight, 0);
    const rig = createCameraRig(0, 'shoulder');
    run(rig, 400, pivot, { feet: v3(0, 0, 5), height: 1.8 });
    expect([rig.lead, rig.rise, rig.reach, rig.fov]).toEqual([0, 0, tune.distance, tune.fov]);
    for (const p of [v3(0, 0, 5), v3(0, 1.8, 5), v3(0, 1.8, 0)]) expect(seen(rig, pivot, p), JSON.stringify(p)).toBe(true);
  });
});

describe('the looks that frame a foe', () => {
  const colossus: Frame = { feet: v3(0, 0, 8), height: 14 };
  const person: Frame = { feet: v3(0, 0, 5), height: 1.8 };
  const looks: CameraMode[] = ['classic'];

  for (const mode of looks) {
    const tune = CAMERA_MODES[mode];
    const pivot = v3(0, tune.pivotHeight, 0);

    it(`${mode}: stands back and takes in all of a colossus`, () => {
      const rig = createCameraRig(0, mode);
      run(rig, 400, pivot, colossus);
      expect(rig.lead).toBeCloseTo(8 * tune.frame!.lead, 1); // its share of the way to it
      expect(rig.rise).toBeGreaterThan(2); // up toward its middle
      expect(horizontal(rig.pos, pivot)).toBeGreaterThan(CAMERA.distance * 1.6);
      const top = v3(0, 14, 8);
      const feet = v3(0, 0, 8);
      expect([seen(rig, pivot, top, 0.97), seen(rig, pivot, feet, 0.97), seen(rig, pivot, pivot, 0.97)]).toEqual([true, true, true]); // the horror whole, and the investigator before it, with a little of the picture to spare
    });

    it(`${mode}: the lens stays on the line the picture looks along, behind the investigator`, () => {
      const rig = createCameraRig(0, mode);
      run(rig, 400, pivot, colossus);
      expect(Math.abs(rig.pos.x - pivot.x)).toBeLessThan(tune.shoulder + 0.01); // no sideways drift but the shoulder
      expect(rig.pos.z).toBeLessThan(pivot.z); // behind: the foe is toward +z
      expect(rig.yaw).toBeCloseTo(0, 3);
    });

    it(`${mode}: a person is framed closely and the lens is not narrowed for them`, () => {
      const rig = createCameraRig(0, mode);
      run(rig, 400, pivot, person);
      const f = tune.frame!;
      expect(horizontal(rig.pos, pivot)).toBeLessThan(Math.max(tune.distance, f.back[0] + f.back[1] * 1.8) + 1); // its own boom, or the little more a person asks
      expect(rig.fov).toBeCloseTo(tune.fov, 0);
      expect(seen(rig, pivot, v3(0, 1.8, 5))).toBe(true);
    });

    it(`${mode}: lets go slowly when the lock is lost, and comes back to its own boom`, () => {
      const rig = createCameraRig(0, mode);
      run(rig, 400, pivot, colossus);
      const [lead, reach] = [rig.lead, rig.reach];
      run(rig, 20, pivot, null);
      expect(rig.lead).toBeGreaterThan(lead * 0.3); // a third of a second later, a good part is still there: no cut
      expect(rig.lead).toBeLessThan(lead);
      expect(rig.reach).toBeGreaterThan(tune.distance + (reach - tune.distance) * 0.3);
      run(rig, 600, pivot, null);
      expect(rig.lead).toBeLessThan(0.05);
      expect(Math.abs(rig.rise)).toBeLessThan(0.05);
      expect(rig.reach).toBeCloseTo(tune.distance, 1);
      expect(rig.fov).toBeCloseTo(tune.fov, 0);
    });

    it(`${mode}: the lens moves smoothly as a lock is taken, never more than a step's share of the boom`, () => {
      const rig = createCameraRig(0, mode);
      run(rig, 60, pivot, null);
      let worst = 0;
      let last = { ...rig.pos };
      for (let i = 0; i < 300; i++) {
        run(rig, 1, pivot, colossus);
        worst = Math.max(worst, Math.hypot(rig.pos.x - last.x, rig.pos.y - last.y, rig.pos.z - last.z));
        last = { ...rig.pos };
      }
      expect(worst).toBeLessThan(0.6);
    });
  }

  it('a talk, a rig driven: no frame is asked of them (the frame comes only with a lock)', () => {
    const rig = createCameraRig(0, 'classic');
    for (let i = 0; i < 300; i++) stepCamera(rig, { ...still, pivot: v3(0, CAMERA_MODES.classic.pivotHeight, 0), focus: { x: 0, y: 1.5, z: 4 } }, open, 1 / 60);
    expect([rig.lead, rig.rise]).toEqual([0, 0]);
  });

  it.each(looks)('%s: a wall stops the anchor short, as it stops the boom', (mode) => {
    const w = createArenaWorld();
    const rig = createCameraRig(0, mode);
    const pivot = v3(-8, CAMERA_MODES[mode].pivotHeight, -2); // the pillar at (-8, 1) is between it and a foe beyond
    run(rig, 300, pivot, { feet: v3(-8, 0, 6), height: 14 }, w);
    expect(rig.lead).toBeLessThan(2.2);
  });
});

describe('a giant: its top and the investigator in the picture together (round 104)', () => {
  // Framed as 24 m before, Cthulhu's (40 m) top fell out of the picture, and the investigator's feet with it. The investigator
  // stands at a giant's body's edge, about 12 m off or more, so the cases are 14 m off.
  for (const mode of ['classic'] as const) {
    for (const height of [24, 30, 40]) {
      it(`${mode}: a ${height} m horror is seen whole, with the investigator's feet and head`, () => {
        const pivot = v3(0, CAMERA_MODES[mode].pivotHeight, 0);
        const rig = createCameraRig(0, mode);
        run(rig, 400, pivot, { feet: v3(0, 0, 14), height });
        expect(seen(rig, pivot, v3(0, height, 14), 0.97), 'top').toBe(true);
        expect(seen(rig, pivot, v3(0, 0, 14), 0.97), 'feet of the horror').toBe(true);
        expect(seen(rig, pivot, v3(0, 0, 0), 0.97), 'investigator feet').toBe(true);
        expect(seen(rig, pivot, v3(0, 1.8, 0), 0.97), 'investigator head').toBe(true);
      });
    }

    it(`${mode}: the lens looks at the middle of the band from the investigator's feet to a giant's top`, () => {
      const pivot = v3(0, CAMERA_MODES[mode].pivotHeight, 0);
      const rig = createCameraRig(0, mode);
      run(rig, 400, pivot, { feet: v3(0, 0, 14), height: 40 });
      expect(Math.abs(up(rig, pivot, v3(0, 40, 14)) + up(rig, pivot, v3(0, 0, 0)))).toBeLessThan(0.15);
    });
  }

  it('a person is framed as before: the look stays at the fixed aim, not the band', () => {
    const tune = CAMERA_MODES.classic;
    const pivot = v3(0, tune.pivotHeight, 0);
    const rig = createCameraRig(0, 'classic');
    run(rig, 400, pivot, { feet: v3(0, 0, 6), height: 1.8 });
    expect(rig.rise).toBeCloseTo(framing(tune.frame!, tune, { feet: v3(0, 0, 6), height: 1.8 }, pivot).rise, 6);
    expect(rig.rise).toBeCloseTo(1.5 - tune.pivotHeight, 1); // the lens looks at a person's chest, 1.5 m, from the pivot
  });
});

describe('fitting a foe in the lens', () => {
  it('asks for the field of view that holds a foe from its feet to its top, with a little to spare', () => {
    // the lens 2 m up and 10 m behind the point it looks at, a 14 m foe standing 20 m from the lens
    const fov = fitFov(v3(0, 2, -10), v3(0, 1.5, 0), v3(0, 0, 10), 14);
    expect(fov).toBeCloseTo(78, 0);
    expect(fitFov(v3(0, 2, -10), v3(0, 1.5, 0), v3(0, 0, 10), 1.8)).toBeLessThan(15); // a person: a narrow lens does
  });

  it('widens the lens as a framed foe comes near, so the whole of it stays in the picture', () => {
    const tune = CAMERA_MODES.classic;
    const pivot = v3(0, tune.pivotHeight, 0);
    for (const gap of [10, 5, 3]) {
      const rig = createCameraRig(0, 'classic');
      const foe: Frame = { feet: v3(0, 0, gap), height: 14 };
      run(rig, 500, pivot, foe);
      expect(seen(rig, pivot, v3(0, 14, gap), 1), `${gap} m`).toBe(true);
      expect(seen(rig, pivot, v3(0, 0, gap), 1), `${gap} m`).toBe(true);
    }
  });
});

describe('changing the look', () => {
  it('takes up the new look at its own resting pitch and boom, and does nothing for the look it has', () => {
    const rig = createCameraRig(1, 'classic');
    run(rig, 30, v3(0, 1.7, 0), null);
    rig.pitch = 0.9;
    setCameraMode(rig, 'classic');
    expect(rig.pitch).toBe(0.9);
    setCameraMode(rig, 'shoulder');
    expect([rig.mode, rig.pitch, rig.prevPitch, rig.dist, rig.reach, rig.fov, rig.yaw]).toEqual(['shoulder', CAMERA_MODES.shoulder.pitch, CAMERA_MODES.shoulder.pitch, 3, 3, 60, rig.yaw]);
    expect(rig.yaw).toBeCloseTo(1, 1);
  });

  it('a respawn or a journey sets each look to rest: no framing, no lift, the look\'s boom', () => {
    for (const mode of CAMERA_MODE_IDS) {
      const rig = createCameraRig(0, mode);
      Object.assign(rig, { lead: 5, rise: 3, reach: 20, fov: 20, mountLift: 1, dist: 2 });
      resetBoom(rig);
      resetAim(rig, 2);
      const t = CAMERA_MODES[mode];
      expect([rig.lead, rig.rise, rig.reach, rig.fov, rig.mountLift, rig.dist, rig.pitch, rig.yaw]).toEqual([0, 0, t.distance, t.fov, 0, t.distance, t.pitch, 2]);
    }
  });
});

describe('what the game gives the camera', () => {
  it('reads a colossus as tall and a person as a person', () => {
    const size = (id: string): number => {
      const c = toCombatant(getEntity(id)!);
      return Math.max(c.height, c.reach ?? 0);
    };
    expect(size('colossus_pyramids')).toBeGreaterThan(8);
    expect(size('edward_hutchinson')).toBeLessThan(3);
  });

  it('a lock held in the game is framed in Classic', () => {
    const { g, deepOne } = scriptedGame();
    setCameraMode(g.camera, 'classic');
    setLock(g, deepOne);
    steps(g, 240);
    expect(g.camera.lead).toBeGreaterThan(0.5);
  });

  it('keeps the world\'s clear zone and the listener within reach of the investigator when the boom runs long', () => {
    const { g, player } = scriptedGame();
    const me = g.ecs.c.transform.get(player)!.pos;
    const camera = new PerspectiveCamera();
    camera.position.set(me.x + 3, me.y + 2, me.z + 3);
    expect(nearLens(camera, g)).toBe(camera.position); // a short boom: the lens itself
    camera.position.set(me.x, me.y + 4, me.z - 14);
    const at = nearLens(camera, g);
    expect(Math.hypot(at.x - me.x, at.z - me.z)).toBeCloseTo(CAMERA.near, 5);
    expect(at.z).toBeLessThan(me.z); // on the same side of them as the lens
    g.camera.prevFov = 70;
    g.camera.fov = 60;
    expect(fovOf(g, 0.5)).toBe(65);
  });
});

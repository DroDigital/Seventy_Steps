/**
 * The investigator's lantern where they leave this land (2026-12-30): two pieces of work met here, the lantern's own programs (docs/LANTERN.md) and the ways out of a place (docs/PORTALS.md, docs/VEIL.md). Through a
 * gate it is cut by the pane with the rest of them and seen beyond it; pictured for its window it burns on as it did; into the sea its fire goes down as its light does; and it is read with the world's other files.
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { STEP_THROUGH } from '../src/data/portalTuning';
import { SIM, WATER } from '../src/data/tuning';
import { createActorViews } from '../src/render/actorViews';
import { ASSETS } from '../src/render/assets';
import { loadFigureModels } from '../src/render/figureModels';
import { buildFigure } from '../src/render/figures';
import { parseLantern, setLanternModel } from '../src/render/lanternModel';
import { newSwing, swingLantern } from '../src/render/lanternSwing';
import { driveLantern, newLanternState, type LanternAir } from '../src/render/lanternView';
import { pose } from '../src/render/poses';
import { beyondPane, createStepThrough, goneThrough } from '../src/render/stepThrough';
import { gatePlace } from '../src/systems/checkpoints';
import { createWorldGame } from '../src/systems/game';
import { fillLantern } from '../src/systems/lanternOil';
import { yawOfDir } from '../src/world/worldMap';
import { STILL } from './figureSkinPoses';
import { goTo } from './worldHelpers';

beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
  try {
    const [model] = await Promise.all([parseLantern(Uint8Array.from(readFileSync('public/lantern/lantern.s7m')).buffer), loadFigureModels(['investigator'])]);
    setLanternModel(model);
  } finally {
    vi.unstubAllGlobals();
  }
});
afterAll(() => setLanternModel(null));

const CUT = /dot\(vWorld, uGone\.xyz\) (<=|>) uGone\.w/;
/** All of it that the eye is shown (its outline is the shadow maps' alone: render/lanternShape.ts). */
const lanternOn = (root: THREE.Object3D): THREE.Mesh[] => {
  const all: THREE.Mesh[] = [];
  root.traverse((o) => void (o instanceof THREE.Mesh && o.userData.lantern && o.layers.isEnabled(0) && all.push(o)));
  return all;
};

describe('through a gate', () => {
  it('every part of it is cut by the pane, the glass and the flame too: none has to be left out of the window, and none is seen on this side of it', () => {
    const f = buildFigure('player');
    const parts = lanternOn(f.root);
    expect(parts.length).toBeGreaterThan(8);
    for (const mesh of parts) {
      const m = mesh.material as THREE.ShaderMaterial;
      expect(m.uniforms.uGone, `${mesh.name}: is told of the pane`).toBeDefined();
      expect(m.fragmentShader, `${mesh.name}: goes by it`).toMatch(CUT);
      expect(m.vertexShader, `${mesh.name}: knows where it is`).toMatch(/vWorld = /);
    }
    f.lamp!.dispose();
  });

  /** The investigator before a gate, `ahead` metres from its pane, drawn for a while. */
  const before = (ahead: number) => {
    const g = createWorldGame();
    for (const id of [...g.ecs.c.model.keys()]) if (id !== g.player.id) g.ecs.c.model.delete(id);
    const gate = gatePlace('hub_antarctic')!;
    const yaw = yawOfDir(gate.face);
    const at = (d: number, y = 0): THREE.Vector3 => new THREE.Vector3(gate.x + Math.sin(yaw) * d, gate.y + y, gate.z + Math.cos(yaw) * d);
    goTo(g, at(ahead).x, at(ahead).z);
    fillLantern(g, 'olibanum', 0.6);
    const views = createActorViews(new THREE.Scene(), g);
    const body = (): THREE.Object3D => new Map(views.figures()).get(g.player.id)!.root;
    const step = createStepThrough(g, () => [body()], () => false);
    let time = 0;
    const draw = (frames: number): void => {
      for (let i = 0; i < frames; i++) {
        views.update(0, (time += 1 / SIM.hz));
        step.update(at(5, 2), views.flame, 1);
      }
    };
    draw(90);
    return { g, gate, views, body, step, draw, time: () => time };
  };

  it('its flame lights the land it is in, and what rises out of it rises there', () => {
    const near = before(1.2);
    expect(goneThrough(near.views.flame!)).toBe(false);
    expect(near.views.lamps).toHaveLength(1);
    expect(near.step.through(near.gate.id).uWick.value.z).toBeCloseTo(beyondPane(near.gate, 1, near.views.flame!)[2], 3);
    const over = before(0.02);
    const pos = over.g.ecs.c.transform.get(over.g.player.id)!;
    const yaw = yawOfDir(over.gate.face);
    for (let i = 0; i < 20; i++) { // drawn on into it, as a gate draws them
      over.g.player.gatePass ??= { gate: over.gate.id, from: { ...pos.pos } } as never;
      pos.prev = { ...pos.pos };
      pos.pos = { ...pos.pos, x: pos.pos.x - Math.sin(yaw) * 0.05, z: pos.pos.z - Math.cos(yaw) * 0.05 };
      over.draw(1);
    }
    expect(goneThrough(over.views.flame!)).toBe(true);
    expect(over.views.lamps).toEqual([]);
    expect(over.step.through(over.gate.id).uWick.value.z).toBeGreaterThan(0);
  });

  it('they are pictured standing, over and over, and it burns, hangs and lights as it did before that', () => {
    const { views, body, draw, time } = before(STEP_THROUGH.reach.walks * 0.8);
    const fire = (): string => JSON.stringify([views.lamp!.fire, views.lamp!.hang, views.lamps.length]);
    /** Every number its programs are told, by the part and its name. */
    const told = (): Map<string, number> => new Map(lanternOn(body()).flatMap((m) => Object.entries((m.material as THREE.ShaderMaterial).uniforms).flatMap(([k, u]) => (typeof u.value === 'number' ? [[`${m.name}: ${k}`, u.value] as const] : []))));
    const [burns, numbers, hung] = [fire(), told(), views.flame!.clone()];
    const lamp = views.lamp;
    const look = vi.fn(() => {
      expect(views.lamp).not.toBe(lamp);
      expect(views.lamp!.fire.light).toBeGreaterThan(0.3); // (it burns in the picture too)
    });
    views.atRest(time(), look);
    expect(look).toHaveBeenCalledTimes(1);
    expect(views.lamp).toBe(lamp);
    expect(fire()).toBe(burns);
    expect(views.flame!.distanceTo(hung)).toBeLessThan(0.002); // (it hung nearly still, and hangs still now)
    expect(numbers.size).toBeGreaterThan(20);
    for (const [name, v] of told()) expect(v, name).toBeCloseTo(numbers.get(name)!, 3);
    draw(1);
    expect(views.lamps).toHaveLength(1);
  });
});

describe('into the sea', () => {
  /** A lantern burning at rest, `under` metres below the face of the water (null: ashore) for a second. */
  const burnt = (under: number | null) => {
    const f = buildFigure('player');
    const [s, swing] = [newLanternState(3), newSwing()];
    let time = 10;
    const run = (seconds: number, air: LanternAir): void => {
      for (let i = 0; i < seconds * 60; i++) {
        time += 1 / 60;
        pose(f, { ...STILL, time });
        f.root.updateMatrixWorld(true);
        swingLantern(f, swing, time, false, 0, 0);
        driveLantern(f, s, time, air);
      }
    };
    run(2, {});
    const sea = under === null ? null : { surface: s.flame.y + under, entered: 1, grab: 5, root: { x: 0, y: 0, z: 0 }, heading: { x: 0, z: 1 }, held: 0, depth: 0 };
    run(1, { sea });
    const { heat, light, cast } = s.fire;
    f.lamp!.dispose();
    return { heat, light, cast };
  };

  it('its fire is what it was till it comes down to the water, sinks with its light in the spray, and is out under it', () => {
    const ashore = burnt(null);
    expect(ashore.light).toBeGreaterThan(0.5);
    expect(burnt(-WATER.lamp[0] - 0.5)).toEqual(ashore);
    const spray = burnt(-WATER.lamp[1]);
    expect(spray.light).toBeLessThan(ashore.light);
    const under = burnt(3);
    expect(under.light).toBeLessThan(spray.light);
    expect(under.light).toBeLessThan(0.08);
    expect(under.cast).toBeLessThan(0.08);
  });
});

describe('before the menu', () => {
  it('is read with the world\'s other files, once, and again where that failed (tests/readAgain.test.ts)', () => {
    expect(ASSETS).toContain('lantern');
  });
});

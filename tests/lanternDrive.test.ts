/** The lantern as it is driven from picture to picture (2026-12-28; docs/LANTERN.md): its fire, its oil and its light by what he does with it; its shutter; an oil poured into it; and what rises out of it. */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { LANTERN_FONT, LANTERN_FRIEZE, LANTERN_HOOD, LANTERN_LIGHTS, LANTERN_PAGE, LANTERN_POOL, LANTERN_POUR } from '../src/data/lanternLook';
import { OIL_MOTES } from '../src/data/lanternMotes';
import { LANTERN_OIL_IDS, LANTERN_OILS, LANTERN_WORK, type LanternOilId } from '../src/data/lanternOils';
import { OIL_SMOKES } from '../src/data/lanternSmoke';
import { PLAYER_MOVES } from '../src/data/moves';
import { LANTERN } from '../src/data/tuning';
import { loadFigureModels } from '../src/render/figureModels';
import { buildFigure, type Figure } from '../src/render/figures';
import { HUE_ORDER } from '../src/render/flameRamp';
import { haloOf, lightNight, placeLantern, throwLight } from '../src/render/lantern';
import { flameGain, hoodShare, LANTERN_LIFE, lanternGain } from '../src/render/lanternLife';
import { parseLantern, setLanternModel } from '../src/render/lanternModel';
import { lightOf } from '../src/render/lanternPool';
import { handOn, pouredIn, pourOil, runOf } from '../src/render/lanternPour';
import { createLanternSmoke } from '../src/render/lanternSmoke';
import { newSwing, swingLantern, type Swing } from '../src/render/lanternSwing';
import { driveLantern, newLanternState, settleLantern, turnedAt, weatherAbout, type LanternAir, type LanternState } from '../src/render/lanternView';
import { oilVessel, openVessel } from '../src/render/oilVessels';
import type { Particles, ParticleSpec } from '../src/render/particles';
import { pose } from '../src/render/poses';
import { lightReality } from '../src/render/realityFx';
import { hoodAt, lanternAlone, standing } from '../src/render/showpieces';
import { worldUniforms as u } from '../src/render/worldMaterial';
import { createGame, createWorldGame } from '../src/systems/game';
import { fillLantern, workHood } from '../src/systems/lanternOil';
import { STILL } from './figureSkinPoses';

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

interface Hung { f: Figure; s: LanternState; swing: Swing; time: number; run(seconds: number, air?: LanternAir, each?: (t: number) => void): void }
/** He stands with it at his belt, and it is worked a picture at a time. */
function hung(): Hung {
  const f = buildFigure('player');
  const h: Hung = {
    f, s: newLanternState(3), swing: newSwing(), time: 10,
    run(seconds, air = {}, each) {
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        h.time += 1 / 60;
        each?.((i + 1) / 60);
        pose(f, { ...STILL, time: h.time });
        f.root.updateMatrixWorld(true);
        swingLantern(f, h.swing, h.time, !!air.still, 0, air.held ?? 0);
        driveLantern(f, h.s, h.time, air);
      }
    },
  };
  h.run(2);
  return h;
}
const wickOf = (f: Figure): THREE.Vector3 => f.lamp!.turned.localToWorld(f.lamp!.model.wick.clone());
/** All that its programs are told now, as text. */
const told = (h: Hung): string => JSON.stringify([
  Object.entries(h.f.lamp!.now).map(([name, { value }]) => [name, value]), h.s.fire, h.s.hang, h.s.light, h.s.flame, h.s.shows, h.f.lamp!.turned.rotation.y,
]);

describe('driven from picture to picture', () => {
  it('lights the world from its own flame: at the wick, whole, of plain oil\'s colour, and every number it tells is one', () => {
    const h = hung();
    expect(h.s.flame.distanceTo(wickOf(h.f))).toBeLessThan(0.05);
    expect(h.s.shows).toBeGreaterThan(0.8);
    expect(told(h)).not.toContain('null'); // (what is not a number is written so)
    throwLight(h.s);
    expect(u.uLanternPos.value.distanceTo(h.s.flame)).toBe(0);
    expect(u.uLanternColor.value.x).toBeCloseTo(LANTERN.color[0] * LANTERN.intensity * h.s.fire.cast, 5);
    expect(h.f.lamp!.now.uFire.value.x).toBeCloseTo(LANTERN.color[0] * h.s.fire.light, 5);
    expect(h.f.flame!.getWorldPosition(new THREE.Vector3()).distanceTo(wickOf(h.f)), 'and its glow hangs there').toBeLessThan(0.05);
  });

  it('is the same when the same moment is drawn again, whatever is said to it', () => {
    const h = hung();
    const before = told(h);
    driveLantern(h.f, h.s, h.time, {});
    expect(told(h)).toBe(before);
    h.run(0.1, { oil: 'dothur' });
    const taking = [...h.s.light.near];
    driveLantern(h.f, h.s, h.time, { oil: 'dothur' });
    expect([...h.s.light.near]).toEqual(taking); // (half way between two oils it waits there)
  });

  it('settled, it is at once what it comes to, though the moment it is drawn at is the one it was last drawn at', () => {
    const h = hung();
    const river: LanternAir = { oil: 'river', left: 0.2 };
    driveLantern(h.f, h.s, h.time, river);
    expect(h.s.light.near, 'the same moment: as it was').toEqual(lightOf(null).near);
    settleLantern(h.f, h.s, h.time, river);
    const [low, full] = LANTERN_FONT.full;
    h.s.light.near.forEach((c, i) => expect(c).toBeCloseTo(lightOf('river').near[i]!, 2));
    expect(h.s.hang.level).toBeCloseTo(low + (full - low) * 0.2, 2);
    expect(h.s.fire.heat).toBeGreaterThan(0.8);
    expect(h.s.time).toBeCloseTo(h.time, 9);
    settleLantern(h.f, h.s, h.time, { gain: 0 });
    expect(h.s.fire.heat, 'of an Unmoored mind: out').toBeLessThan(0.02);
    expect(h.f.lamp!.flames.every((m) => !m.visible)).toBe(true);
  });

  it('takes a journey, a stall and a blow\'s held frames for no jolt', () => {
    const h = hung();
    h.f.root.position.set(400, 3, -90);
    h.run(0.4);
    expect(h.s.hurry.length()).toBeLessThan(6);
    h.time += 9;
    h.run(0.4);
    expect(h.s.hurry.length()).toBeLessThan(6);
    const heat = h.s.fire.heat;
    h.run(0.15, { still: true }, (t) => h.f.root.position.setX(400 + 0.02 * Math.sin(t * 300))); // (he is shaken where he stands)
    expect(Math.abs(h.s.fire.heat - heat)).toBeLessThan(0.25);
  });

  it('is felt as he sets off and stops: the flame leans, the oil slops, and both come to rest', () => {
    const h = hung();
    let [lean, slop] = [0, 0];
    let [z, v] = [0, 0];
    h.run(1.2, {}, (t) => {
      v = Math.min(5, v + (t < 0.4 ? 14 / 60 : 0));
      if (t > 0.8) v = Math.max(0, v - 16 / 60);
      z += v / 60;
      h.f.root.position.setZ(z);
      lean = Math.max(lean, Math.hypot(h.s.fire.tip[0], h.s.fire.tip[2]));
      slop = Math.max(slop, Math.hypot(h.s.hang.slopX.x, h.s.hang.slopZ.x));
    });
    expect(lean).toBeGreaterThan(0.004);
    expect(slop).toBeGreaterThan(0.05);
    h.run(6);
    const { slopX, slopZ } = h.s.hang, plumb = new THREE.Vector3(0, 1, 0).applyQuaternion(h.f.lamp!.turned.getWorldQuaternion(new THREE.Quaternion()).invert()); // (it leans on his coat: the oil in it lies level in the world, and its flame stands upright there)
    expect(Math.hypot(slopX.v, slopZ.v), 'hardly stirred by his breath').toBeLessThan(0.12);
    expect(Math.hypot(slopX.x + plumb.x / plumb.y, slopZ.x + plumb.z / plumb.y)).toBeLessThan(0.05);
    expect(Math.hypot(h.s.fire.tip[0], h.s.fire.tip[2])).toBeLessThan(0.006);
  });

  it('hooded, burns on and lets no light out but by the stars of its shutter', () => {
    const h = hung();
    h.run(1, { hood: 1 });
    const { now, model } = h.f.lamp!;
    expect(h.s.shows).toBe(0);
    expect(h.s.fire.heat).toBeGreaterThan(0.1);
    expect(now.uFire.value.length()).toBe(0);
    expect(now.uStarGlow.value.length()).toBeGreaterThan(0.1);
    expect(now.uDrum.value).toBeCloseTo(model.shutter.low, 6);
    throwLight(h.s);
    expect(u.uLanternColor.value.length()).toBe(0);
    expect(haloOf(h.s).gain).toBe(0);
    h.run(1);
    expect(now.uDrum.value).toBeCloseTo(model.shutter.high, 6);
    expect(now.uStarGlow.value.length()).toBe(0);
    expect(now.uFire.value.length()).toBeGreaterThan(0.3);
  });
});

describe('an oil in it', () => {
  it('takes over from the last by degrees: the flame sinks and comes up its colour, and its light and the oil in the glass turn to the new one\'s', () => {
    for (const oil of LANTERN_OIL_IDS) {
      const h = hung();
      const { now } = h.f.lamp!;
      const heat = h.s.fire.heat;
      h.run(1 / 60, { oil });
      expect(h.s.fire.heat, oil).toBeLessThan(heat * 0.6);
      expect(now.uHue.value, oil).toBe(HUE_ORDER.indexOf(LANTERN_OILS[oil].hue));
      const [plain, own] = [lightOf(null).near[2]!, lightOf(oil).near[2]!];
      expect(Math.abs(h.s.light.near[2]! - plain), oil).toBeLessThan(Math.abs(own - plain) * 0.2);
      h.run(2.5, { oil });
      expect(h.s.light.near[2], oil).toBeCloseTo(own, 3);
      expect(now.uOil.value.x, oil).toBeCloseTo(LANTERN_LIGHTS[oil].oil[0], 2);
      expect(h.s.fire.heat, oil).toBeGreaterThan(0.4);
    }
  });

  it('stands as high in its tank as there is of it, and sinks as it burns away', () => {
    const [low, full] = LANTERN_FONT.full;
    const h = hung();
    const heights = [1, 0.5, 0].map((left) => {
      h.run(4, { oil: 'river', left });
      return h.s.hang.level;
    });
    expect(heights[0]).toBeCloseTo(full, 2);
    expect(heights[1]).toBeCloseTo((low + full) / 2, 2);
    expect(heights[2]).toBeCloseTo(low, 2);
    const { model, now } = h.f.lamp!;
    expect(now.uBowl.value.w).toBeCloseTo(model.font.foot + (model.font.head - model.font.foot) * h.s.hang.level, 6);
  });

  it('of Dothur shows men in its procession till it is nearly out, and then, place by place, what are men no longer; and no other oil does', () => {
    const [from, till] = LANTERN_FRIEZE.turns, { places } = LANTERN_FRIEZE, { seconds } = LANTERN_OILS.dothur;
    expect([seconds, from + 1, from, (from + till) / 2, till, 0].map(turnedAt)).toEqual([0, 0, 0, places / 2, places, places]);
    const h = hung();
    h.run(3, { oil: 'dothur', left: 1 });
    expect(h.s.turned).toBe(0);
    h.run(3, { oil: 'dothur', left: (from + till) / 2 / seconds });
    expect(h.s.turned).toBeCloseTo(places / 2, 2);
    h.run(3, { oil: 'dothur', left: 0 });
    expect(h.s.turned).toBeCloseTo(places, 2);
    h.run(0.2, {});
    expect(h.s.turned, 'while they fade').toBeCloseTo(places, 2);
    h.run(3, {});
    expect(h.s.turned).toBe(0);
    h.run(3, { oil: 'river', left: 0 });
    expect(h.s.turned).toBe(0);
  });

  it('that is being poured raises the oil and tinges it only once it is there, and the flame keeps the old one\'s colour till it has caught', () => {
    const h = hung();
    const { now } = h.f.lamp!;
    const [stood, red] = [h.s.hang.level, now.uOil.value.x];
    h.run(0.3, { pours: { oil: 'river', share: 0 } });
    expect(h.s.hang.level).toBeCloseTo(stood, 3);
    expect(now.uOil.value.x).toBeCloseTo(red, 3);
    h.run(0.5, { pours: { oil: 'river', share: 0.8 } });
    expect(h.s.hang.level).toBeGreaterThan(stood + 0.05);
    expect(now.uOil.value.x).toBeLessThan(red - 0.2);
    expect(now.uHue.value).toBe(HUE_ORDER.indexOf('warm'));
    expect(h.s.light.near).toEqual(lightOf(null).near);
  });
});

describe('the light it is asked for', () => {
  it('goes as far as the oil works and a little past it, comes to that as the oil takes, and closes in on him as it fails', () => {
    const h = hung();
    const burn = (seconds: number, w: LanternAir): number => {
      h.run(seconds, w);
      return h.s.light.range;
    };
    expect(burn(1, {})).toBeCloseTo(LANTERN.range, 5);
    const { reach, seconds } = LANTERN_OILS.olibanum, whole = reach * LANTERN_POOL.past;
    const taking = burn(0.1, { oil: 'olibanum' });
    expect(taking, 'not at a stroke').toBeGreaterThan(whole + 0.5);
    expect(taking).toBeLessThan(LANTERN.range);
    expect(burn(2, { oil: 'olibanum' })).toBeCloseTo(whole, 2);
    const last = burn(2, { oil: 'olibanum', left: 0.5 / seconds });
    expect(last).toBeGreaterThan(whole * LANTERN_WORK.shrink);
    expect(last).toBeLessThan(whole * 0.55);
    throwLight(h.s);
    lightReality(createGame().reality);
    expect(u.uLanternRange.value).toBeCloseTo(last, 10);
    lightReality(createGame().reality, 1.2);
    expect(u.uLanternRange.value).toBeCloseTo(last * 1.2, 10);
    expect(burn(2, {}), 'and plain oil lights the way again').toBeCloseTo(LANTERN.range, 2);
  });

  it('has nothing standing in it where no lantern is drawn', () => {
    const h = hung();
    throwLight(h.s);
    expect(u.uCage.value.x).toBeGreaterThan(0.9);
    const m = u.uCageWay.value.elements, column = (k: number): number => Math.hypot(m[k * 3]!, m[k * 3 + 1]!, m[k * 3 + 2]!);
    for (const k of [0, 1, 2]) expect(column(k), 'a turn, and no more').toBeCloseTo(1, 5);
    lightNight();
    expect(u.uCage.value.x + u.uCage.value.z + u.uCage.value.w).toBe(0);
    throwLight(h.s);
    placeLantern(createGame(), 0);
    expect(u.uCage.value.x + u.uCage.value.z + u.uCage.value.w).toBe(0);
  });

  it('feels the wind and the rain where he is, and neither under a roof', () => {
    const g = createWorldGame();
    u.uWind.value = 3.4;
    Object.assign(g.overworld!.weather, { kind: 'storm', amount: 1 });
    const out = weatherAbout(g, { x: 0, z: 0 }, false), speed = Math.hypot(out.wind!.x, out.wind!.z);
    expect(speed).toBeGreaterThan(1);
    expect(out.rain).toBeGreaterThan(0.2);
    u.uWind.value = 1;
    const still = weatherAbout(g, { x: 0, z: 0 }, false);
    expect(Math.hypot(still.wind!.x, still.wind!.z)).toBeLessThan(speed);
    expect(weatherAbout(g, { x: 0, z: 0 }, true)).toEqual({ wind: { x: 0, z: 0 }, rain: 0 });
  });
});

describe('its shutter', () => {
  it('comes down in a moment and goes up in one, and dims no flame: only what falls from it', () => {
    const g = createGame();
    expect(hoodShare(g)).toBe(0);
    workHood(g);
    const half = LANTERN_LIFE.slides * 30;
    expect(hoodShare(g, 0)).toBe(0);
    expect(hoodShare(g, half)).toBeGreaterThan(0.1);
    expect(hoodShare(g, half)).toBeLessThan(0.9);
    g.frame += Math.ceil(LANTERN_LIFE.slides * 60);
    expect(hoodShare(g)).toBe(1);
    expect(flameGain(g)).toBeGreaterThan(0.95);
    expect(lanternGain(g)).toBe(0);
    workHood(g);
    expect(hoodShare(g)).toBe(1); // (the picture after it was worked: it has just begun to move)
    g.frame += Math.ceil(LANTERN_LIFE.slides * 60);
    expect(hoodShare(g)).toBe(0);
    expect(lanternGain(g)).toBeGreaterThan(0.95);
  });

  it('is lifted by an oil poured under it: what works on them is seen to burn', () => {
    const g = createGame();
    expect(hoodShare(g)).toBe(0);
    workHood(g);
    expect(hoodShare(g)).toBe(0);
    g.frame += 60;
    expect([hoodShare(g), lanternGain(g)]).toEqual([1, 0]);
    fillLantern(g, 'petrol');
    expect(hoodShare(g)).toBe(1);
    g.frame += Math.ceil(LANTERN_LIFE.slides * 60);
    expect(hoodShare(g)).toBe(0);
    expect(lanternGain(g)).toBeGreaterThan(0.95);
  });
});

describe('an oil poured into it', () => {
  const POUR = PLAYER_MOVES.pour, HOOD = PLAYER_MOVES.hood;

  it('hangs still under his hand while he works at it, and is let go again', () => {
    for (const [move, frames, at] of [['pour', POUR.frames, 35], ['hood', HOOD.frames, HOOD.item!]] as const) {
      expect(handOn(move, 0)).toEqual({ held: 0, twist: expect.closeTo(0) });
      expect(handOn(move, at).held, move).toBeGreaterThan(0.9);
      expect(handOn(move, frames - 1).held, move).toBe(0);
    }
    expect(Math.abs(handOn('hood', 13.2).twist)).toBeGreaterThan(Math.abs(LANTERN_HOOD.twist) * 0.8);
    expect(handOn('light1', 20)).toEqual({ held: 0, twist: 0 });
  });

  it('falls first and is in the tank after; the last of it lands before the tank is full, and it burns once it is there', () => {
    const [from, until] = LANTERN_POUR.runs;
    expect(runOf(from - 1).head).toBe(0);
    expect(pouredIn(from + LANTERN_POUR.falls - 1), 'none in the tank before the first of it has fallen').toBe(0);
    let landed = 0;
    for (let frame = from; frame < 78; frame += 0.5) {
      const { head, foot } = runOf(frame);
      if (head >= 1 && !landed) landed = frame;
      expect(foot).toBeLessThanOrEqual(head + 1e-9);
    }
    expect(landed).toBeLessThanOrEqual(LANTERN_POUR.fills[0]);
    expect(runOf(until + LANTERN_POUR.falls).foot).toBeGreaterThanOrEqual(1);
    expect(pouredIn(POUR.item! + 6)).toBeGreaterThan(0.8);
    expect(LANTERN_POUR.caps[1], 'its mouth is open before the first of it').toBeLessThan(from);
    for (const at of LANTERN_POUR.drops) expect(at + LANTERN_POUR.falls, 'and till its last drops are in').toBeLessThanOrEqual(LANTERN_POUR.caps[2]);
    expect(LANTERN_POUR.caps[3]).toBeLessThan(POUR.frames);
  });

  it('is poured from over the filler: the flask is in his hand, its lip above the mouth of the tank and beside it, and what runs from it lands there', () => {
    const h = hung();
    const lip = new THREE.Vector3(), lands = new THREE.Vector3();
    for (const oil of LANTERN_OIL_IDS) {
      let seen = 0;
      for (let frame = 0; frame < POUR.frames; frame++) {
        h.time += 1 / 60;
        pose(h.f, { ...STILL, time: h.time, move: 'pour', def: POUR, frame });
        h.f.root.updateMatrixWorld(true);
        for (const [name, m] of Object.entries(h.f.props!)) m.visible = !!h.f.held?.props.includes(name); // (as render/actorViews.ts shows what he holds)
        const hand = handOn('pour', frame);
        swingLantern(h.f, h.swing, h.time, false, 0, hand.held);
        driveLantern(h.f, h.s, h.time, { ...hand, pours: { oil, share: pouredIn(frame) } });
        h.f.root.updateMatrixWorld(true);
        pourOil(h.f, oil, frame, h.s);
        const { thread, now, held } = h.f.pour!;
        expect([...held].filter(([, flask]) => flask.visible).map(([id]) => id)).toEqual([oil]);
        const [from, until] = LANTERN_POUR.runs;
        if (frame < from || frame > until) continue;
        expect(thread.visible, `${oil} @${frame}`).toBe(frame > from);
        if (!thread.visible) continue;
        seen++;
        h.f.lamp!.turned.worldToLocal(lip.copy(now.uLip.value));
        h.f.lamp!.turned.worldToLocal(lands.copy(now.uLands.value));
        expect(lands.distanceTo(new THREE.Vector3(...LANTERN_POUR.filler))).toBeLessThan(1e-5);
        expect(lip.y - lands.y, `${oil} @${frame}: over it`).toBeGreaterThan(0.05);
        expect(Math.hypot(lip.x - lands.x, lip.z - lands.z), `${oil} @${frame}: beside it`).toBeLessThan(0.09);
        const globe = h.f.lamp!.model.glass.globe.boundingBox ?? new THREE.Box3();
        expect(Math.hypot(lip.x, lip.z), `${oil} @${frame}: clear of the glass`).toBeGreaterThan(globe.max.x * 0.9);
      }
      expect(seen).toBeGreaterThan(12);
      pourOil(h.f, null, null, h.s);
      expect(h.f.pour!.thread.visible).toBe(false);
      expect(h.f.lamp!.now.uOpen.value, 'its cap is down').toBe(0);
    }
  });

  it('comes in six flasks that stand on their foot, each with a mouth to pour from once its stopper is out', () => {
    for (const id of LANTERN_OIL_IDS) {
      const [shut, open] = [oilVessel(id), openVessel(id)];
      /** Its bounds, and how much of it there is over its mouth. */
      const measured = (v: typeof shut): { box: THREE.Box3; over: number } => {
        const box = new THREE.Box3(), p = new THREE.Vector3();
        let over = 0;
        for (const g of Object.values(v.parts)) {
          const at = g!.getAttribute('position');
          for (let i = 0; i < at.count; i++) {
            box.expandByPoint(p.fromBufferAttribute(at, i));
            if (p.y > open.mouth + 0.006 && Math.hypot(p.x - (open.spout ?? 0), p.z) < 0.018) over++;
          }
        }
        return { box, over };
      };
      const [a, b] = [measured(shut), measured(open)];
      expect(a.box.min.y, id).toBeGreaterThan(-0.004);
      expect(a.box.min.y, id).toBeLessThan(0.004);
      expect(a.box.max.y, id).toBeGreaterThan(0.15);
      expect(a.box.max.y, id).toBeLessThan(0.24);
      expect(a.over, `${id}: stopped`).toBeGreaterThan(0);
      expect(b.over, `${id}: open`).toBe(0);
      expect(b.box.max.y, `${id}: its lip`).toBeGreaterThan(open.mouth - 0.012);
    }
  });
});

describe('what rises out of it', () => {
  /** What leaves it in so many seconds. */
  function rises(h: Hung, seconds: number, air: LanternAir): ParticleSpec[] {
    const all: ParticleSpec[] = [];
    const smoke = createLanternSmoke({ spawn: (p: ParticleSpec) => void all.push(p) } as unknown as Particles);
    h.run(1.5, air);
    for (let i = 0; i < seconds * 60; i++) {
      h.run(1 / 60, air);
      smoke.update(h.s.at, h.time, [h.s], false);
    }
    return all;
  }
  const puffs = (all: ParticleSpec[]): number => all.filter((p) => p.shape === 'puff').length;
  const sparks = (all: ParticleSpec[]): number => all.filter((p) => p.glow).length;

  it('is nothing from a trimmed wick in clean oil; incense from one, soot and sparks from another; and steam where the rain falls on it', () => {
    const plain = rises(hung(), 8, {});
    expect(puffs(plain)).toBeLessThan(5);
    expect(sparks(plain)).toBe(0);
    const of = Object.fromEntries(LANTERN_OIL_IDS.map((oil) => [oil, rises(hung(), 8, { oil })])) as Record<LanternOilId, ParticleSpec[]>;
    expect(puffs(of.olibanum)).toBeGreaterThan(10);
    expect(sparks(of.petrol)).toBeGreaterThan(5);
    expect(sparks(of.sanctuary)).toBe(0);
    for (const p of of.olibanum.filter((q) => q.shape === 'puff')) expect(p.color).toEqual(OIL_SMOKES.olibanum.color);
    const wet = rises(hung(), 8, { rain: 1 });
    expect(puffs(wet)).toBeGreaterThan(puffs(plain) + 8);
    for (const p of [...wet, ...of.petrol, ...of.ghazi]) for (const v of [p.x, p.y, p.z, p.vx, p.vy, p.vz, p.life, p.size]) expect(Number.isFinite(v)).toBe(true);
  });

  it('is a thread from the wick when it is put out, for a breath, and then nothing', () => {
    const h = hung();
    const all: { at: number; p: ParticleSpec }[] = [];
    const smoke = createLanternSmoke({ spawn: (p: ParticleSpec) => void all.push({ at: h.time, p }) } as unknown as Particles);
    const out = h.time;
    for (let i = 0; i < 12 * 60; i++) {
      h.run(1 / 60, { gain: 0 });
      smoke.update(h.s.at, h.time, [h.s], false);
    }
    expect(h.s.fire.heat).toBeLessThan(0.02);
    expect(h.f.lamp!.flames.every((m) => !m.visible)).toBe(true);
    expect(all.length).toBeGreaterThan(5);
    expect(all.at(-1)!.at - out).toBeLessThan(9);
  });

  it('leaves far lanterns alone, and each oil its own specks: Ibn Ghazi\'s hang and are many, nothing stirs in the river\'s light', () => {
    const h = hung();
    const all: ParticleSpec[] = [];
    const smoke = createLanternSmoke({ spawn: (p: ParticleSpec) => void all.push(p) } as unknown as Particles);
    for (let i = 0; i < 180; i++) {
      h.run(1 / 60, { oil: 'olibanum' });
      smoke.update(h.s.at.clone().setX(200), h.time, [h.s], false);
    }
    expect(all.length).toBe(0);
    expect(OIL_MOTES.river.times).toBe(0);
    expect(OIL_MOTES.ghazi.times).toBe(Math.max(...Object.values(OIL_MOTES).map((m) => m.times)));
    expect(OIL_MOTES.ghazi.falls).toBe(0);
  });
});

describe('on a page of the menus', () => {
  const lantern = (root: THREE.Object3D): Record<string, THREE.IUniform> => (root.getObjectByName('shutter') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>).material.uniforms;

  it('burns at his belt from the page\'s first picture as it burns in the game, though the page keeps still (Reduced motion) and is always drawn at its first moment', () => {
    const page = (burns: Parameters<typeof standing>[3]): { hue: number[]; strong: number } => {
      const { x, lit } = standing('investigator', 'cane', 'whole', burns);
      x.tick!(0);
      x.hang!(0); // (as `paint` does, once he is turned as the page has him)
      return { hue: x.hue!.toArray(), strong: lit.w };
    };
    const [plain, river, out, again] = [page({}), page({ oil: 'river', left: 0.2 }), page({ gain: 0 }), page({})];
    expect(plain.hue[0]!, 'lamplight').toBeGreaterThan(plain.hue[1]! * 1.3);
    expect(river.hue[1]!, 'the river\'s green').toBeGreaterThan(river.hue[0]!);
    expect(plain.strong).toBeGreaterThan(0.5);
    expect(out.strong).toBeLessThan(0.02);
    again.hue.forEach((c, i) => expect(c).toBeCloseTo(plain.hue[i]!, 2));
  });

  it('goes by the page\'s own time, and the page about its hood shows that down where it keeps still', () => {
    const drum = (still: boolean, at: number): number => {
      const x = lanternAlone('hood', [], still)!;
      x.tick!(at);
      const now = lantern(x.scene);
      expect(now.uTime!.value).toBe(at);
      expect(now.uTime).not.toBe(u.uTime);
      return now.uDrum!.value as number;
    };
    expect([hoodAt(0), hoodAt(LANTERN_PAGE.hood[0] + LANTERN_PAGE.hood[1] + 1)]).toEqual([0, 1]);
    const [up, down] = [drum(false, 0), drum(false, LANTERN_PAGE.hood[0] + LANTERN_PAGE.hood[1] + 1)];
    expect(up).not.toBeCloseTo(down, 3);
    expect(drum(true, 0)).toBeCloseTo(down, 6);
    const h = hung();
    expect(lantern(h.f.root).uTime, 'at his belt in the game it goes by the world\'s').toBe(u.uTime);
  });
});

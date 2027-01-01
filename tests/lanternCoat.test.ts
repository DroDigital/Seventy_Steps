/**
 * The lantern at his belt and the coat it lies on (docs/LANTERN.md "On his coat"), in the running simulation and on the menus' pages.
 * The author, 2026-12-31: "Please ensure the lantern does not clip through the character's coat, potentially by implementing cloth collision detection. However, the lantern must remain stable
 * and avoid erratic movement or glitches during walking, sprinting, or other actions, while still maintaining realistic swinging physics. Ensure it's also seen in the pause menu."
 */
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { WeaponId } from '../src/data/weapons';
import { NODES, POINTS } from '../src/render/coatCloth';
import { buildFigure } from '../src/render/figures';
import { investigator } from '../src/render/investigator';
import { bulkAt, HANGS, HOLLOW_VERT, inHollow, LANTERN_BULK, pressIn, PRESSED } from '../src/render/lanternBulk';
import { setLanternModel } from '../src/render/lanternModel';
import { createPlayerCloth } from '../src/render/playerCloth';
import { playerStride } from '../src/render/playerPose';
import { pose } from '../src/render/poses';
import { hung } from '../src/render/showpieces';
import { clothes } from './clothes';
import { STILL } from './figureSkinPoses';
import { dressed, gauge, stage, WAYS, type Seen } from './lanternOnCoat';

beforeAll(dressed);
afterAll(() => setLanternModel(null));

/** Metres: what a corner of the coat's faces may cut off between the points that are kept clear (the lantern stood 60 to 72 mm in it before). */
const CLEAR = 0.012;
const deepest = (seen: Seen[]): number => Math.max(...seen.map((s) => s.deep).filter(Number.isFinite));
/** Metres: the furthest its foot went about its pivot from one picture to the next, and the most that changed. */
function goes(seen: Seen[]): { step: number; jerk: number } {
  let [step, jerk] = [0, 0];
  const [now, was] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 1; i < seen.length; i++) {
    if (seen[i].moved || seen[i - 1].moved || seen[i - 2]?.moved) continue;
    now.subVectors(seen[i].foot, seen[i - 1].foot);
    step = Math.max(step, now.length());
    if (i > 1) jerk = Math.max(jerk, now.distanceTo(was.subVectors(seen[i - 1].foot, seen[i - 2].foot)));
  }
  return { step, jerk };
}

describe('as he goes about', () => {
  it('hangs outside his coat at any pace, without a jerk, and still once he stands', () => {
    const s = stage();
    s.play(1);
    for (const way of ['walks', 'runs', 'sprints', 'startsAndStops', 'sprintsAndStops'] as const) {
      s.play(0.5, WAYS[way], 1000);
      const seen = s.play(1.4, WAYS[way], 5), { step, jerk } = goes(seen);
      expect(deepest(seen), way).toBeLessThan(CLEAR);
      expect(seen.some((x) => x.hidden), `${way}: no fold over it`).toBe(false);
      expect(step, `${way}: from one picture to the next`).toBeLessThan(0.03);
      expect(jerk, `${way}: and the change of that`).toBeLessThan(0.012);
    }
    s.play(4, WAYS.stands, 1000);
    const stood = s.play(1, WAYS.stands, 20);
    expect(goes(stood).step).toBeLessThan(0.0015);
    expect(deepest(stood)).toBeLessThan(0.004);
    expect(s.figure() && gauge(s.figure()).near(), 'and lies on the coat, not away from it').toBeLessThan(0.02);
  });

  it('swings: it is left behind as he sets off, goes on as he stops, and comes to rest', () => {
    const s = stage();
    const at = s.play(1.5, WAYS.stands, 1000).at(-1)!.hangs.z;
    const off = s.play(0.6, WAYS.sprints, 1000).map((x) => x.hangs.z - at);
    expect(Math.min(...off), 'behind him').toBeLessThan(-0.04);
    s.play(1, WAYS.sprints, 1000);
    const stops = s.play(1.2, WAYS.stands, 1000).map((x) => x.hangs.z - at);
    expect(Math.max(...stops), 'ahead of him').toBeGreaterThan(0.04);
    expect(Math.abs(s.play(4, WAYS.stands, 1000).at(-1)!.hangs.z - at)).toBeLessThan(0.02);
  });

  it.each<[WeaponId, string[]]>([['cane', ['roll', 'light2', 'heavy1', 'stagger', 'throw']], ['axe', ['light1', 'heavy1', 'stagger']], ['rapier', ['backstep', 'light1', 'heavy1']]])('is clear of it whatever he does with the %s', (weapon, moves) => {
    const s = stage(weapon);
    s.play(0.7, WAYS.stands, 1000);
    for (const move of moves) {
      const seen = s.acts(move, 0.4, 4);
      expect(deepest(seen), move).toBeLessThan(CLEAR);
      expect(goes(seen).step, `${move}: swept, not snapped`).toBeLessThan(0.11); // (a roll threw it 27 cm in a picture before)
    }
  });

  it.each<WeaponId>(['cane', 'axe'])('leaves his coat closed in front in any wind, though its hollow takes the width of it (%s)', (weapon) => {
    for (const faces of [0, Math.PI / 2, -Math.PI / 2]) {
      const f = buildFigure('player'), step = clothes(f), inv = new THREE.Matrix4(), p = new THREE.Vector3();
      f.root.rotation.y = faces;
      const { now } = f.skin!.coat!;
      const x = (node: number): number => p.fromArray(now, 3 * node).applyMatrix4(inv).x;
      let least = Infinity;
      for (let i = 0; i < 900; i++) {
        pose(f, { ...STILL, weapon, time: i / 60 });
        step(i / 60);
        inv.copy(f.body.matrixWorld).invert();
        if (i > 60) for (let k = 2; k < NODES; k++) least = Math.min(least, x(POINTS / 2 - NODES + k) - x(POINTS / 2 + k));
      }
      expect(least, `turned ${faces.toFixed(1)}`).toBeGreaterThan(0.01); // (a gust opened it by 4 mm before `COAT.shut`)
    }
  });

  it('swings the same however many pictures a second are drawn', () => {
    const [slow, sixty, quick] = [30, 60, 144].map((hz) => {
      const s = stage('cane', hz);
      s.play(1, WAYS.stands, 1000);
      return [s.play(1, WAYS.sprints, 1000).at(-1)!.hangs, s.play(0.5, WAYS.stands, 1000).at(-1)!.hangs, s.play(3, WAYS.stands, 1000).at(-1)!.hangs];
    });
    for (const other of [slow, quick]) other.forEach((at, i) => expect(at.distanceTo(sixty[i])).toBeLessThan([0.05, 0.05, 0.02][i]));
  });
});

describe('on a page of the menus', () => {
  const UP = new THREE.Vector3(0, 1, 0);
  it('hangs outside his coat from the first picture, and swings a little as the reader turns him', () => {
    const f = investigator(true), holder = new THREE.Group().add(f.root), hangs = hung(createPlayerCloth(f), f, holder), meter = gauge(f);
    const foot = new THREE.Vector3(), was = new THREE.Vector3(), rest = new THREE.Vector3();
    const draw = (time: number, turned: number): void => {
      playerStride(f, { move: null, def: undefined, frame: 0, speed: 0, stride: 0, guard: false, time, weapon: 'cane' });
      holder.quaternion.setFromAxisAngle(UP, turned);
      holder.updateMatrixWorld(true);
      hangs(time);
      was.copy(foot);
      foot.set(0, -0.34, 0).applyQuaternion(f.lantern!.quaternion);
    };
    draw(5, -0.42);
    expect(meter.deep()).toBeLessThan(CLEAR);
    expect(meter.hidden()).toBe(false);
    rest.copy(foot);
    let [swung, step] = [0, 0];
    for (let i = 1; i <= 90; i++) {
      draw(5 + i / 60, -0.42 + 1.6 * Math.sin(i / 12));
      swung = Math.max(swung, foot.distanceTo(rest));
      step = Math.max(step, foot.distanceTo(was));
      if (i % 6 === 0) expect(meter.deep(), `picture ${i}`).toBeLessThan(CLEAR);
    }
    expect(swung).toBeGreaterThan(0.01);
    expect(step).toBeLessThan(0.02);
    draw(20, 0.9); // (the page opened again, turned otherwise)
    expect(meter.deep()).toBeLessThan(CLEAR);
  });
});

describe('the hollow it presses', () => {
  const hangs = Float32Array.of(0.29, 0.9, 0, 0, -1, 0, 1, 0, 0); // straight down, outward to his left
  it('leaves nothing of the skirt within its brass, puts in no point twice, and does not touch what is clear of it', () => {
    expect(hangs).toHaveLength(HANGS);
    for (const [down] of LANTERN_BULK.slice(1)) {
      for (const [out, ahead] of [[0, 0], [0.06, 0.01], [-0.05, 0.03], [0.02, -0.05]]) {
        const p: [number, number, number] = [0.29 + out, 0.9 - down, ahead];
        pressIn(hangs, p, 1);
        expect(Math.hypot(p[0] - 0.29, p[2]), `${down} down`).toBeGreaterThan(bulkAt(down) - 1e-6);
        expect(inHollow(hangs, ...p, PRESSED.clear)).toBeLessThan(1e-6);
        const again = [...p] as typeof p;
        pressIn(hangs, again, 1);
        again.forEach((x, i) => expect(x).toBeCloseTo(p[i], 6));
      }
    }
    for (const p of [[0.1, 0.7, 0], [0.29, 0.7, 0.24], [0.29, 1.1, 0]] as [number, number, number][]) {
      const to = [...p] as typeof p;
      pressIn(hangs, to, 1);
      expect(to).toEqual(p);
    }
    const other: [number, number, number] = [0.29, 0.7, 0];
    pressIn(hangs, other, 0);
    expect(other).toEqual([0.29, 0.7, 0]);
  });

  it('is the same in the vertex stage: its profile there is a sum that comes to `bulkAt`', () => {
    const line = HOLLOW_VERT.match(/float reach = (.*);/)![1];
    const reach = new Function('down', 'max', 'clamp', `return ${line}`) as (down: number, max: typeof Math.max, clamp: (x: number, a: number, b: number) => number) => number;
    for (let down = -0.05; down < 0.55; down += 0.007) expect(reach(down, Math.max, (x, a, b) => Math.min(b, Math.max(a, x)))).toBeCloseTo(bulkAt(down), 3);
  });
});

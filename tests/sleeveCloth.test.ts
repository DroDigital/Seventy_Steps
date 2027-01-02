import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import { skinPoint } from '../src/render/figureSkinMath';
import { buildFigure, type Figure } from '../src/render/figures';
import { tallMan } from '../src/render/finaleMan';
import type { PlayerInput } from '../src/render/playerPose';
import { pose } from '../src/render/poses';
import { RINGS, SECTORS, SLEEVE_POINTS } from '../src/render/sleeveCloth';
import { cadence } from '../src/render/stridePhase';
import { clothes } from './clothes';
import { STILL } from './figureSkinPoses';
import { playedMoves } from './heldPoses';

beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
  try {
    await loadFigureModels(['investigator']);
  } finally {
    vi.unstubAllGlobals();
  }
});

type Side = 'R' | 'L';
const SIDES = ['R', 'L'] as const;
const V = () => new THREE.Vector3();
const node = (now: Float32Array, j: number, s: number, to = V()) => to.fromArray(now, 3 * (j * SECTORS + (s % SECTORS)));
const clothOf = (f: Figure, side: Side): Float32Array => f.skin!.sleeves!.cloths[side].now;
const boneOf = (f: Figure, name: string): THREE.Object3D => f.skin!.bones[f.skin!.names.indexOf(name)];
const middle = (now: Float32Array, j: number): THREE.Vector3 => {
  const m = V();
  for (let s = 0; s < SECTORS; s++) m.add(node(now, j, s));
  return m.divideScalar(SECTORS);
};

/** Someone who goes through what he is told to, frame by frame, his clothes with him. */
function actor() {
  const f = buildFigure('player'), step = clothes(f);
  let [time, stride] = [0, 0];
  return {
    f,
    step,
    go(frames: number, how: (i: number) => Partial<PlayerInput>, look?: (i: number) => void, hz = 60) {
      for (let i = 0; i < frames; i++) {
        time += 1 / hz;
        const more = how(i), speed = more.speed ?? 0;
        if (speed) stride += (2 * Math.PI * cadence(speed)) / hz;
        f.root.position.z += speed / hz;
        pose(f, { ...STILL, time, stride, ...more });
        step(time, false, true);
        look?.(i);
      }
    },
  };
}

/** His gloves' points about the wrist and the heel of the hand, each with the place on the bone within it. */
function wrists(f: Figure): (side: Side) => { from: THREE.Vector3; at: THREE.Vector3 }[] {
  const skin = f.skin!, { position, aSkinIndex, aSkinWeight } = skin.mesh.geometry.attributes as Record<string, THREE.BufferAttribute>;
  const four = [0, 1, 2, 3];
  const list = Object.fromEntries(SIDES.map((side, n) => {
    const points: { p: [number, number, number]; index: number[]; weight: number[]; down: number }[] = [];
    for (let v = 0; v < position.count; v += 3) {
      if (skin.own[v] !== 5 + n) continue; // (tools/player/body/build.py `PIECES`)
      const p: [number, number, number] = [position.getX(v), position.getY(v), position.getZ(v)];
      const down = (Math.abs(p[0]) - 0.18) * 0.669 + (1.485 - p[1]) * 0.743; // the way his arms are bound
      if (down > 0.47 && down < 0.68) points.push({ p, down, index: four.map((k) => aSkinIndex.getComponent(v, k)), weight: four.map((k) => aSkinWeight.getComponent(v, k)) });
    }
    expect(points.length).toBeGreaterThan(100);
    return [side, points];
  })) as unknown as Record<Side, { p: [number, number, number]; index: number[]; weight: number[]; down: number }[]>;
  return (side) => {
    const bones = bonesNow(skin), hand = boneOf(f, 'hand' + side).matrixWorld;
    const elbow = V().setFromMatrixPosition(boneOf(f, 'elbow' + side).matrixWorld), wrist = V().setFromMatrixPosition(hand);
    return list[side].map(({ p, index, weight, down }) => ({
      from: down < 0.58 ? V().lerpVectors(elbow, wrist, (down - 0.3) / 0.28) : V().set(0, 0.58 - down, 0).applyMatrix4(hand),
      at: V().fromArray(skinPoint(bones, index, weight, p).at).applyMatrix4(f.root.matrixWorld),
    }));
  };
}

const [a, b, c, hit, ray] = [V(), V(), V(), V(), new THREE.Ray()];
/** How far the furthest of them stands out through the cloth, metres: past where its own line from the bone goes through it. */
function through(now: Float32Array, points: { from: THREE.Vector3; at: THREE.Vector3 }[]): number {
  let most = 0;
  for (const { from, at } of points) {
    const long = ray.set(from, ray.direction.subVectors(at, from)).direction.length();
    ray.direction.divideScalar(long);
    for (let j = 5; j < RINGS - 1; j++) {
      for (let s = 0; s < SECTORS; s++) {
        node(now, j, s, a);
        node(now, j + 1, s + 1, b);
        if (ray.intersectTriangle(a, b, node(now, j, s + 1, c), false, hit) || ray.intersectTriangle(a, node(now, j + 1, s, c), b, false, hit)) most = Math.max(most, long - hit.distanceTo(from));
      }
    }
  }
  return most;
}

describe('the investigator’s sleeves (render/sleeveCloth.ts, sleeveRig.ts)', () => {
  // the author, 2026-12-30: "Also make sure the hands and wrists don't clip through the sleeves"
  it.each(WEAPON_IDS)('keep his hands and wrists within them, whatever he does with the %s', (weapon) => {
    const { f, go } = actor(), skin = wrists(f);
    const look = (what: string, every: number) => (i: number) => {
      if (i % every) return;
      for (const side of SIDES) expect(through(clothOf(f, side), skin(side)), `${what}, ${side}, frame ${i}`).toBeLessThan(0.004);
    };
    go(40, () => ({ weapon }), look('at his ease', 13));
    go(40, () => ({ weapon, fight: 1, draw: 1, guard: true }), look('on guard', 13));
    for (const speed of [1.4, 4.2, 6.4]) go(60, () => ({ weapon, speed }), look(`${speed} m/s`, 5));
    for (const { name, move, def, frames, at } of playedMoves(weapon)) { // (held: in each of the ways he can be)
      if (def.hit || weapon === 'cane') go(frames, (i) => ({ weapon, move, def, frame: i, fight: 1, draw: 1, ...at(i) }), look(name, 3)); // (what is no blow is much the same with any of them)
    }
  });

  it('see a hand that does come through (the measure above)', () => {
    const { f, go } = actor(), skin = wrists(f);
    go(10, () => ({ weapon: 'cane' }));
    for (const side of SIDES) expect(through(clothOf(f, side), skin(side).map(({ from, at }) => ({ from, at: at.addScaledVector(V().subVectors(at, from), 0.6) })))).toBeGreaterThan(0.008);
  });

  it('hold together: no length of them torn, and none thrown up his arm, in a blow or with the arm folded', () => {
    for (const weapon of WEAPON_IDS) {
      const { f, go } = actor();
      const look = (what: string) => () => {
        for (const side of SIDES) {
          const now = clothOf(f, side), { down, round } = f.skin!.sleeves!.cloths[side];
          let [long, wide] = [0, 0];
          for (let i = 0; i < SLEEVE_POINTS; i++) {
            const j = Math.floor(i / SECTORS), s = i % SECTORS;
            if (j + 1 < RINGS) long = Math.max(long, node(now, j, s).distanceTo(node(now, j + 1, s)) / down[i]);
            wide = Math.max(wide, node(now, j, s).distanceTo(node(now, j, s + 1)) / round[i]);
          }
          expect(long, `${weapon} ${what} ${side}: down it`).toBeLessThan(1.75);
          expect(wide, `${weapon} ${what} ${side}: round it`).toBeLessThan(1.8); // (both over the point of an elbow folded 150 and 160 degrees: elsewhere they keep within a fifth)
          expect(middle(now, RINGS - 1).distanceTo(V().setFromMatrixPosition(boneOf(f, 'hand' + side).matrixWorld)), `${weapon} ${what} ${side}: its cuff from his wrist`).toBeLessThan(0.05);
        }
      };
      go(30, () => ({ weapon }), look('at his ease'));
      for (const [move, def] of Object.entries(armedMoves(weapon))) if (def.hit) go(def.frames, (i) => ({ weapon, move, def, frame: i, fight: 1, draw: 1 }), look(move));
    }
  });

  it('swing on his arms as he goes, and come to rest when he does', () => {
    /** Where the cuff is off the arm, along the arm's own axes. */
    const cuff = (f: Figure, side: Side) => middle(f.skin!.sleeves!.cloths[side].off, RINGS - 1);
    for (const speed of [1.4, 4.2, 6.4]) {
      const { f, go } = actor(), seen = { R: new THREE.Box3(), L: new THREE.Box3() };
      go(60, () => ({ weapon: 'razor', speed }));
      go(60, () => ({ weapon: 'razor', speed }), () => SIDES.forEach((s) => seen[s].expandByPoint(cuff(f, s))));
      expect(seen.L.getSize(V()).length(), `${speed} m/s: the free arm’s`).toBeGreaterThan(speed > 2 ? 0.008 : 0.004);
      expect(seen.R.getSize(V()).length(), `${speed} m/s: the armed one’s`).toBeGreaterThan(0.002);
      const still = { R: new THREE.Box3(), L: new THREE.Box3() };
      go(120, () => ({ weapon: 'razor', time: 1 }));
      go(30, () => ({ weapon: 'razor', time: 1 }), () => SIDES.forEach((s) => still[s].expandByPoint(cuff(f, s))));
      for (const s of SIDES) expect(still[s].getSize(V()).length(), `${s}: at rest`).toBeLessThan(0.0005);
    }
  });

  it('come after his arms without shaking when he turns about at once', () => { // 2026-12-31: "an unnatural effect that suggests the entire arm is shaking"
    const { f, go } = actor(), mid = Math.floor(RINGS * 0.6), was = { R: V(), L: V() };
    const off = (s: Side) => middle(f.skin!.sleeves!.cloths[s].off, mid);
    go(60, () => ({ weapon: 'cane' }));
    for (const s of SIDES) was[s].copy(off(s));
    for (const turn of [Math.PI, -Math.PI / 2, Math.PI / 2]) {
      const from = f.root.rotation.y, frames = Math.ceil((Math.abs(turn) / 12) * 60); // (as fast as the game turns him: PLAYER.turnRate)
      go(40, (i) => ((f.root.rotation.y = from + turn * Math.min(1, (i + 1) / frames)), { weapon: 'cane' }), () => {
        for (const s of SIDES) {
          expect(off(s).distanceTo(was[s]), `${s}: from one frame to the next`).toBeLessThan(0.008); // (15 to 20 mm before)
          was[s].copy(off(s));
        }
      });
    }
  });

  it('hang the same whatever the picture’s rate, wait while a blow holds him, and are laid afresh after a jump', () => {
    const hung = [30, 60, 144].map((hz) => {
      const { f, step, go } = actor();
      go(2 * hz, () => ({ weapon: 'razor', time: 1 }), undefined, hz);
      const off = (s: Side) => middle(f.skin!.sleeves!.cloths[s].off, RINGS - 1);
      const at = SIDES.map(off);
      const was = f.skin!.sleeves!.cloths.L.off.slice();
      f.root.position.z += 0.1; // held in a blow, he still goes the rest of that step's way
      step(2 + 2 / hz, true);
      expect(f.skin!.sleeves!.cloths.L.off).toEqual(was);
      bonesNow(f.skin!);
      expect(middle(clothOf(f, 'L'), RINGS - 1).distanceTo(V().setFromMatrixPosition(boneOf(f, 'handL').matrixWorld)), 'they go with him').toBeLessThan(0.05);
      step(2 + 3 / hz, false, true);
      SIDES.forEach((s, i) => expect(off(s).distanceTo(at[i]), 'no jerk of it').toBeLessThan(0.004));
      f.root.position.x += 30;
      step(2 + 4 / hz, false, true);
      SIDES.forEach((s, i) => expect(off(s).distanceTo(at[i]), 'after a jump').toBeLessThan(0.006));
      return at;
    });
    for (const at of hung) SIDES.forEach((_, i) => expect(at[i].distanceTo(hung[1][i])).toBeLessThan(0.002));
  });

  it('go with one who wears his figure and no moving coat, and are laid afresh where he is set down', () => {
    const man = tallMan(), skin = man.skin!, at = V();
    for (let i = 0; i < 90; i++) {
      if (i === 30) man.root.position.set(40, 3, -20);
      man.writhe(i / 60, 1);
      for (const side of SIDES) {
        const lip = middle(skin.sleeves!.cloths[side].now, RINGS - 1);
        const hand = skin.bones[skin.names.indexOf('hand' + side)];
        if (i !== 30) expect(lip.distanceTo(at.setFromMatrixPosition(hand.matrixWorld)), `${side}, ${i}`).toBeLessThan(0.05); // (he is set down after his own frame: finaleLook.ts)
      }
    }
  });

  it('carry every level of his body, each of their points on bones there are, and leave the rest of it as it was', () => {
    const skin = buildFigure('player').skin!;
    const first = skin.names.findIndex((n) => n.startsWith('sleeve'));
    const last = first + 2 * SLEEVE_POINTS; // (what comes after them is his collar's: collarRig.ts)
    expect(skin.names.filter((n) => n.startsWith('sleeve'))).toHaveLength(2 * SLEEVE_POINTS);
    expect(skin.names.slice(first, last).every((n) => n.startsWith('sleeve'))).toBe(true);
    expect(skin.bones.length).toBe(skin.names.length);
    expect(skin.inverseBind.length).toBe(skin.names.length);
    for (const { object } of (skin.mesh.parent as THREE.LOD).levels) {
      const { aSkinIndex, aSkinWeight } = (object as THREE.Mesh).geometry.attributes as Record<string, THREE.BufferAttribute>;
      let sleeved = 0;
      for (let v = 0; v < aSkinIndex.count; v++) {
        const on = [0, 1, 2, 3].filter((k) => aSkinWeight.getComponent(v, k) > 0);
        const cloth = on.filter((k) => aSkinIndex.getComponent(v, k) >= first && aSkinIndex.getComponent(v, k) < last).length;
        expect(cloth === 0 || cloth === on.length).toBe(true);
        if (cloth) sleeved++;
        expect([0, 1, 2, 3].reduce((sum, k) => sum + aSkinWeight.getComponent(v, k), 0)).toBeCloseTo(1, 1);
      }
      expect(sleeved).toBeGreaterThan(200);
    }
  });
});

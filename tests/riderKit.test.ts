/** The investigator aboard, in his own body (docs/MOUNTS.md): his coat in his lap, his lantern clear of what he sits on, a hand with nothing to hold laid on his thigh; and all of it as it was when he is down again. */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NODES, POINTS } from '../src/render/coatCloth';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import { buildFigure, type Figure } from '../src/render/figures';
import { forgetMountModels, loadMountModels } from '../src/render/mountModels';
import { createMountViews } from '../src/render/mountViews';
import { createPlayerCloth } from '../src/render/playerCloth';
import { pose } from '../src/render/poses';
import { createGame } from '../src/systems/game';
import { STILL } from './figureSkinPoses';

beforeAll(async () => {
  vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(`public/${url.replace(/^.*?(mounts|people)\//, '$1/')}`)).buffer));
  try {
    await Promise.all([loadMountModels(), loadFigureModels(['investigator'])]);
  } finally {
    vi.unstubAllGlobals();
  }
});
afterAll(forgetMountModels);

const at = (o: THREE.Object3D): THREE.Vector3 => o.getWorldPosition(new THREE.Vector3());
type Ride = 'grey' | 'automobile';
type Seat = 'driver' | 'companion';

/** He and whoever comes along, stepped picture by picture as actorViews.ts does it: afoot till `ride` is set. */
function outing(seat: Seat) {
  const g = createGame(), view = createMountViews(new THREE.Scene(), g);
  const driver = buildFigure('player'), f = seat === 'driver' ? driver : buildFigure('player');
  const step = createPlayerCloth(f)!;
  let time = 0;
  let cushion: number | undefined;
  const run = (frames: number, ride: Ride | null, each?: () => void): void => {
    g.player.mount.active = ride;
    for (let i = 0; i < frames; i++) {
      time += 1 / 60;
      for (const who of new Set([driver, f])) {
        who.root.position.set(who === driver ? 0 : -1.6, 0, 0);
        who.root.quaternion.identity();
        pose(who, { ...STILL, time });
      }
      cushion = view.place(driver, time, 1 / 60);
      if (f !== driver) cushion = view.mate(f, time, !!cushion);
      f.root.updateMatrixWorld(true);
      step(time, false, true, cushion);
      each?.();
    }
  };
  return { f, run, cushion: () => cushion! };
}
/** The skirts' nodes now, each with the way it faces as he stands (`front`: 1 before him, -1 behind) and how far down its column it is. */
const nodes = (f: Figure) => Array.from({ length: POINTS }, (_, i) => {
  const { rest, now } = f.skin!.coat!;
  const [x, z] = [rest[3 * i], rest[3 * i + 2] - 0.025];
  return { at: new THREE.Vector3().fromArray(now, 3 * i), front: z / Math.hypot(x, z), k: i % NODES };
});
/** Metres: the most any length of the cloth, down its columns, is off what it was cut to. */
function strained(f: Figure): number {
  const { rest, now } = f.skin!.coat!;
  const long = (p: Float32Array, i: number) => Math.hypot(p[i] - p[i + 3], p[i + 1] - p[i + 4], p[i + 2] - p[i + 5]);
  return Math.max(...Array.from({ length: POINTS }, (_, i) => (i % NODES === NODES - 1 ? 0 : Math.abs(long(now, 3 * i) - long(rest, 3 * i)))));
}
/** How far ahead of his hips a point is, the way he faces. */
const ahead = (f: Figure, p: THREE.Vector3): number => p.clone().sub(at(f.body)).dot(new THREE.Vector3(0, 0, 1).applyQuaternion(f.root.quaternion).setY(0).normalize());
const chain = (f: Figure) => f.lantern!.getObjectByName('chain')!;

const RIDES = (['grey', 'automobile'] as const).flatMap((ride) => (['driver', 'companion'] as const).map((seat) => [ride, seat] as const));

describe.each(RIDES)('aboard: %s, the %s', (ride, seat) => {
  let f: Figure, run: ReturnType<typeof outing>['run'], cushion: () => number;
  beforeAll(() => { ({ f, run, cushion } = outing(seat)); }); // (one outing through the tests, in their order: afoot, up, and down again)
  const belt = new THREE.Vector3();
  let [leap, was] = [0, [] as THREE.Vector3[]];
  /** The furthest any node of the coat went about his hips from one picture to the next. */
  const watch = (): void => {
    const inv = f.body.matrixWorld.clone().invert();
    const now = nodes(f).map((n) => n.at.applyMatrix4(inv));
    was.forEach((p, i) => (leap = Math.max(leap, p.distanceTo(now[i]))));
    was = now;
  };

  it('sits down with no leap of his coat, its front over his thighs and before his shins, its tails under him', () => {
    run(40, null);
    belt.copy(f.lantern!.position);
    watch();
    run(150, ride, watch);
    expect(leap, 'a node, from one picture to the next').toBeLessThan(0.25); // (he is up in a third of a second, and the tails go from behind him to under him in half of that)
    expect(strained(f)).toBeLessThan(0.06); // (he sits on its fullness)
    for (const { at: p, front, k } of nodes(f)) {
      if (k < 2) continue;
      const over = p.y - cushion(), far = ahead(f, p);
      if (far < 0.18) expect(over, `${k}: none in the cushion`).toBeGreaterThan(-0.02);
      if (front < -0.3 && k === 2) expect(over, 'he sits on its tails').toBeLessThan(0.06);
      if (front > 0.6 && k === NODES - 1) (expect(far, 'the hem is over his knees').toBeGreaterThan(0.36), expect(over, '...and hangs').toBeLessThan(0.05));
    }
    for (const leg of [f.legR, f.legL]) {
      const inv = leg.matrixWorld.clone().invert();
      const lies = nodes(f).filter((n) => n.front > 0.6).map((n) => n.at.applyMatrix4(inv)).filter((p) => p.y < -0.1 && p.y > -0.4 && Math.hypot(p.x, p.z) < 0.18);
      expect(lies.length, 'on this thigh').toBeGreaterThan(0);
      for (const p of lies) expect(Math.hypot(p.x, p.z - 0.018), 'round it, and not in it').toBeGreaterThan(0.085);
    }
  });

  it('has his lantern on its hook, or stood on the bench, and not in what he sits on', () => {
    if (ride === 'automobile' && seat === 'companion') return expect(f.lantern!.visible).toBe(false); // (the driver's stands between the two)
    expect(f.lantern!.visible).toBe(true);
    const box = new THREE.Box3();
    f.lantern!.traverse((o) => { if (o instanceof THREE.Mesh && o.name !== 'chain') box.expandByObject(o, true); });
    const hung = ride === 'grey' && seat === 'driver';
    expect(chain(f).visible).toBe(hung);
    if (hung) expect(box.min.x, 'outside the arm rail').toBeGreaterThan(0.69);
    else {
      expect(Math.abs(box.min.y - cushion()), 'its foot on the bench').toBeLessThan(ride === 'grey' ? 0.1 : 0.015); // (the wagon's bench is bare past its cushion, and lower)
      const beside = f.root.worldToLocal(box.getCenter(new THREE.Vector3())).x;
      expect(Math.abs(beside), 'beside him').toBeGreaterThan(0.24);
      expect(new THREE.Vector3(0, 1, 0).applyQuaternion(f.lantern!.getWorldQuaternion(new THREE.Quaternion())).y, 'upright').toBeGreaterThan(0.995);
    }
  });

  it('lays a hand that holds nothing on his thigh, open', () => {
    if (seat === 'driver') return expect(f.held?.idle).toBeUndefined();
    bonesNow(f.skin!); // (his gloves take their shape)
    f.root.updateMatrixWorld(true);
    const bone = (name: string) => f.skin!.bones[f.skin!.names.indexOf(name)];
    for (const [side, leg] of [['L', f.legL], ['R', f.legR]] as const) {
      const curl = 2 * Math.acos(Math.min(1, Math.abs(bone(`index${side}1`).quaternion.w)));
      if (!f.held!.idle![side]) { expect(curl, 'closed on the rail').toBeGreaterThan(1); continue; }
      expect(curl, 'open').toBeLessThan(0.7);
      for (const [name, y] of [[`palm${side}`, 0], [`middle${side}0`, 0], [`middle${side}2`, -0.024]] as const) {
        const p = leg.worldToLocal(bone(name).localToWorld(new THREE.Vector3(0, y, 0)));
        expect(p.z, `${name}: on the cloth over his thigh`).toBeGreaterThan(0.095);
        expect(p.z, name).toBeLessThan(0.17);
        expect(p.y, `${name}: short of his knee`).toBeGreaterThan(-0.42);
        expect(Math.abs(p.x), `${name}: on the middle of it`).toBeLessThan(0.06);
      }
    }
  });

  it('gets down with his coat about his legs again and his lantern on its chain at his belt', () => {
    leap = 0;
    run(120, null, watch);
    expect(leap, 'a node, from one picture to the next').toBeLessThan(0.21);
    expect(strained(f)).toBeLessThan(0.02);
    for (const { at: p, k } of nodes(f)) if (k === NODES - 1) expect(p.y, 'its hem').toBeLessThan(at(f.body).y - 0.3);
    expect(f.lantern!.position.distanceTo(belt)).toBeLessThan(0.02);
    expect(f.lantern!.visible && chain(f).visible).toBe(true);
    expect(f.held?.idle).toBeUndefined();
  });
});

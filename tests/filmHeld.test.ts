/**
 * What the hand that is given the lantern does with it (render/film/setDesk.ts `takes`; asked for: "make sure everything is held correctly in their hands"): every point of the glove against the lantern's
 * own outline, from before it touches until the picture is over. The grip was searched for so; whoever builds the lantern or the glove anew, or has either moved, searches again.
 */
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { FILMS } from '../src/data/films';
import { placesNow } from '../src/render/figureBones';
import type { FigureSkin } from '../src/render/figureSkin';
import type { Hand } from '../src/render/film/filmHands';
import type { FilmSet } from '../src/render/film/filmSet';
import { bringAll, goer, pageless } from './filmSets';

const desk = FILMS.intro.scenes.find((s) => s.id === 'desk')!;
const [TALL, SIDES] = [0.08, 48]; // how far up the lantern a hand under its foot can reach, metres; and how many ways round its outline is taken
const STEP = 0.002;
type Outline = readonly Float64Array[];

const sideOf = ({ x, z }: THREE.Vector3): number => Math.floor((Math.atan2(z, x) / (2 * Math.PI) + 1) * SIDES) % SIDES;
/** How far out its foot and its tank go, by the side and by the height over its foot: points all over each of their faces. */
function outlineOf(lamp: THREE.Object3D): Outline {
  const far = Array.from({ length: SIDES }, () => new Float64Array(TALL / STEP + 1));
  const home = lamp.matrixWorld.clone().invert();
  lamp.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !['whole', 'font'].includes(o.name)) return;
    const [at, index, to] = [o.geometry.getAttribute('position'), o.geometry.index!, home.clone().multiply(o.matrixWorld)];
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(at, index.getX(i + k)).applyMatrix4(to));
      if (Math.min(a.y, b.y, c.y) > TALL) continue;
      const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.0015));
      for (let u = 0; u <= n; u++) {
        for (let v = 0; v <= n - u; v++) {
          const p = a.clone().multiplyScalar((n - u - v) / n).addScaledVector(b, u / n).addScaledVector(c, v / n);
          const row = Math.round(p.y / STEP);
          if (row < 0 || row > TALL / STEP) continue;
          const side = far[sideOf(p)];
          side[row] = Math.max(side[row], Math.hypot(p.x, p.z));
        }
      }
    }
  });
  return far;
}

/** How far a place is from that outline, metres: under nought inside it. */
function off(outline: Outline, p: THREE.Vector3): number {
  const [out, side] = [Math.hypot(p.x, p.z), outline[sideOf(p)]];
  if (p.y < 0) return Math.hypot(Math.max(0, out - side[0]), p.y);
  let least = Infinity;
  for (let i = 0; i < side.length - 1; i++) {
    const [x, y] = [side[i + 1] - side[i], STEP];
    const k = Math.min(1, Math.max(0, ((out - side[i]) * x + (p.y - i * STEP) * y) / (x * x + y * y)));
    least = Math.min(least, Math.hypot(out - side[i] - k * x, p.y - (i + k) * STEP));
  }
  const within = out < side[Math.round(p.y / STEP)];
  return within ? -Math.min(least, p.y) : least; // (up through its foot is a way out as well)
}

/** How near each part of a hand comes to it. */
function nearness(hand: Hand & { skin?: FigureSkin }, lamp: THREE.Object3D, outline: Outline): Map<string, number> {
  const skin = hand.skin!;
  hand.wrist.updateWorldMatrix(true, true);
  const g = skin.mesh.geometry;
  const [at, joint, share] = [placesNow(skin, g), g.getAttribute('aSkinIndex'), g.getAttribute('aSkinWeight')];
  const to = lamp.matrixWorld.clone().invert().multiply(skin.root.matrixWorld);
  const near = new Map<string, number>();
  const p = new THREE.Vector3();
  for (const v of new Set(Array.from(g.index!.array))) {
    p.fromArray(at, v * 3).applyMatrix4(to);
    if (p.y > TALL) continue;
    const most = [0, 1, 2, 3].reduce((a, k) => (share.getComponent(v, k) > share.getComponent(v, a) ? k : a), 0);
    const part = skin.names[joint.getComponent(v, most)];
    near.set(part, Math.min(near.get(part) ?? Infinity, off(outline, p)));
  }
  return near;
}

describe('the lantern in the hand it is given to', () => {
  let go: (t: number, dt: number) => FilmSet;
  beforeAll(async () => {
    pageless();
    await bringAll();
    go = await goer(desk, new Map());
  }, 60000);
  afterAll(() => vi.unstubAllGlobals());
  /** How near each part of that hand is to it at a second of the scene. */
  const at = (t: number): Map<string, number> => {
    const set = go(t, 1 / 60);
    const lamp = set.root.getObjectByName('lantern')!;
    return nearness(set.cast!.people.get('me')!.hands.R, lamp, outlineOf(lamp));
  };

  it('goes into none of it as the hand comes under it and closes', () => {
    for (const t of [14, 14.3, 14.5, 14.65, 14.8, 14.95, 15.1]) for (const [part, d] of at(t)) expect(d, `${part} at ${t} s`).toBeGreaterThan(-0.001);
  });
  it('rests on the palm and the mound of the thumb, with all five fingers’ ends against it, until the end', () => {
    for (const t of [15.15, 16, 17.25]) { // (2027-01-02: he who takes it is seen whole now, and takes it a little later)
      const near = at(t);
      for (const [part, d] of near) expect(d, `${part} at ${t} s`).toBeGreaterThan(-0.001);
      for (const part of ['index2R', 'middle2R', 'ring2R', 'little2R', 'thumb1R', 'thumbBaseR']) expect(near.get(part), `${part} at ${t} s`).toBeLessThan(0.0015);
    }
  });
});

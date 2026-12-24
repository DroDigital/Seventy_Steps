/**
 * The Colour's fire at the Gardner place (2026-12-23): the tale has every bough "tipped with a tongue of foul flame", like "the fire of St. Elmo", and "the ridgepoles of house, barn and
 * sheds" burning so. Until then each tongue was a flat magenta lozenge: some nine hundred of them hung about the orchard.
 */
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { LIGHTS } from '../src/data/tuning';
import { getRegion } from '../src/data/regions';
import { HUE_ORDER } from '../src/render/flameRamp';
import { loadModels } from '../src/render/modelKit';
import { movedPoint, type Move } from '../src/render/motion';
import { propJob, propMaterial } from '../src/render/propMeshes';
import { createWorldLights, type LightSpot } from '../src/render/worldLights';
import { worldLayout } from '../src/world/placements';
import type { Prop } from '../src/world/props';

const arena = () => worldLayout().arenas.find((x) => x.bosses[0] === 'colour_out_of_space')!;
const stood = (id: string): Prop[] => arena().decor.filter((p) => p.set?.id === id);

function built(props: readonly Prop[]): { lights: LightSpot[]; meshes: THREE.Mesh[] } {
  const out = { lights: [] as LightSpot[], meshes: [] as THREE.Mesh[] };
  for (const _ of propJob(props, getRegion(arena().region)!, (meshes, lights) => { out.meshes.push(...meshes); out.lights.push(...lights); })) void _;
  return out;
}

/** The flames drawn at `time` for an eye at `eye`. */
function flamesOf(lights: LightSpot[], eye: THREE.Vector3, time: number): { foot: THREE.Vector3; height: number; hue: string }[] {
  const all = createWorldLights();
  all.add(1, lights);
  all.update(eye, time, null);
  const geo = all.flames.geometry as THREE.InstancedBufferGeometry;
  const [at, beat] = [geo.getAttribute('aFlame'), geo.getAttribute('aBeat')];
  return Array.from({ length: geo.instanceCount }, (_, i) => ({ foot: new THREE.Vector3(at.getX(i), at.getY(i), at.getZ(i)), height: at.getW(i), hue: HUE_ORDER[beat.getZ(i)]! }));
}

/** The points of what is drawn in `mat`, each where its own motion has it at `time`. */
function points(meshes: readonly THREE.Mesh[], mat: 'wood' | 'glow', time: number): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (const m of meshes) for (const move of [false, true]) if (m.material === propMaterial(mat, false, move)) {
    const g = m.geometry;
    const [p, piv, axis, how, bob] = ['position', 'aPivot', 'aAxis', 'aMove', 'aBob'].map((n) => g.getAttribute(n));
    for (let i = 0; i < p!.count; i++) {
      const at = [p!.getX(i), p!.getY(i), p!.getZ(i)] as const;
      if (!move) { out.push(new THREE.Vector3(...at)); continue; }
      const mv: Move = { pivot: [piv!.getX(i), piv!.getY(i), piv!.getZ(i)], axis: [axis!.getX(i), axis!.getY(i), axis!.getZ(i)], spin: how!.getX(i), swing: how!.getY(i), rate: how!.getZ(i), phase: how!.getW(i), bob: bob!.getX(i), bobRate: bob!.getY(i) };
      out.push(new THREE.Vector3(...movedPoint(at, mv, time)));
    }
  }
  return out;
}

describe("the Colour's fire", () => {
  beforeAll(async () => void (await loadModels()));

  it('burns on the tip of every twig, in its own hue, and goes with the bough as it twitches', () => {
    for (const tree of [stood('col_tree')[0]!, stood('col_tree')[5]!]) {
      const { lights, meshes } = built([tree]);
      expect(points(meshes, 'glow', 0), 'and no lozenge stands for one').toHaveLength(0);
      const eye = new THREE.Vector3(tree.x + 9, tree.y + 2, tree.z);
      let far = 0;
      const rest = flamesOf(lights, eye, 0).map((f) => f.foot).sort((a, b) => a.y - b.y);
      expect(rest.length).toBeGreaterThan(20);
      for (const t of [0, 0.7, 1.9, 3.3]) {
        const twigs = points(meshes, 'wood', t);
        const flames = flamesOf(lights, eye, t);
        expect(flames).toHaveLength(rest.length);
        for (const f of flames) {
          expect(f.hue).toBe('magenta');
          expect(f.height).toBeGreaterThan(0.12);
          expect(f.height).toBeLessThan(0.13 * tree.h);
          expect(Math.min(...twigs.map((p) => p.distanceTo(f.foot))), `at ${t} s`).toBeLessThan(0.05);
        }
        for (const [i, f] of flames.map((x) => x.foot).sort((a, b) => a.y - b.y).entries()) far = Math.max(far, f.distanceTo(rest[i]!));
      }
      expect(far, 'the boughs do move').toBeGreaterThan(0.05);
    }
  });

  it('runs along the ridges of house and barn, from end to end, with the timber right under every tongue', () => {
    expect(stood('col_ridge')).toHaveLength(2);
    const down = new THREE.Raycaster();
    for (const ridge of stood('col_ridge')) {
      const { lights, meshes } = built([ridge]);
      expect(points(meshes, 'glow', 0)).toHaveLength(0);
      const under = built(arena().decor.filter((p) => p !== ridge && Math.hypot(p.x - ridge.x, p.z - ridge.z) < ridge.w + 6)).meshes;
      for (const m of under) m.updateMatrixWorld(true);
      const [s, c] = [Math.sin(ridge.yaw), Math.cos(ridge.yaw)];
      const flames = flamesOf(lights, new THREE.Vector3(ridge.x + 6, ridge.y, ridge.z + 6), 0);
      const on = flames.map((f) => ({ ...f, along: (f.foot.x - ridge.x) * c - (f.foot.z - ridge.z) * s })).sort((a, b) => a.along - b.along);
      for (const f of on) {
        expect(f.hue).toBe('magenta');
        down.set(f.foot.clone().setY(f.foot.y + 1), new THREE.Vector3(0, -1, 0));
        const wood = down.intersectObjects(under, false)[0]?.point.y ?? -Infinity;
        expect(f.foot.y - wood, `${ridge.set!.id} at ${f.along.toFixed(1)}: over the wood`).toBeLessThan(0.05);
        expect(f.foot.y - wood, `${ridge.set!.id} at ${f.along.toFixed(1)}: in the wood`).toBeGreaterThan(-0.15);
      }
      expect(on[0]!.along).toBeLessThan(-ridge.w + 0.4);
      expect(on.at(-1)!.along).toBeGreaterThan(ridge.w - 0.4);
      for (let i = 1; i < on.length; i++) expect(on[i]!.along - on[i - 1]!.along, 'no gap in it').toBeLessThan(0.6);
      const tall = on.map((f) => f.height);
      expect(Math.max(...tall)).toBeGreaterThan(1.5 * Math.min(...tall)); // (tongues, not a fence)
    }
  });

  it('is drawn whole: every flame of the orchard within reach of the eye', () => {
    const { lights } = built(arena().decor);
    const eye = new THREE.Vector3(arena().x, arena().y + 1.7, arena().z);
    const near = lights.filter((l) => Math.hypot(l.x - eye.x, l.y - eye.y, l.z - eye.z) < LIGHTS.flameReach && l.hue === 'magenta' && l.wicks);
    const due = near.reduce((n, l) => n + l.wicks!.length, 0);
    expect(due).toBeGreaterThan(700);
    expect(flamesOf(lights, eye, 0).filter((f) => f.hue === 'magenta')).toHaveLength(due);
    const all = createWorldLights();
    all.add(1, near);
    expect(near.map((l) => l.power)).toEqual(near.map(() => 0)); // (they would take the shader's few lamps)
    expect(all.lightAt(near[0]!.x, near[0]!.y, near[0]!.z, 0), 'and it is no comfort').toBe(0);
  });
});

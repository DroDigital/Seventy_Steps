/**
 * What somebody left who drew him out, where there is no cat to be found (2027-01-02; docs/OUTSIDENESS.md 8.3, V): the two runners of a sledge in the snow, from the sign off into the dark;
 * the end of a rope, which is not his; a lamp set down beside him, burning. Nobody is seen. Each lies there for as long as he can see it. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import type { Game } from '../../systems/components';
import type { Trace } from '../../systems/midst';
import { kindle, standFire } from '../looseFires';
import { casting } from '../moonShadow';
import { createWorldMaterial } from '../worldMaterial';
import type { Sight } from './footing';

type Rgb = readonly [number, number, number];
const FAR = 30; // metres past which, unseen, it is taken up again

function coloured(geo: THREE.BufferGeometry, rgb: Rgb): THREE.BufferGeometry {
  const n = geo.attributes.position!.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.set(rgb, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

export interface Traces {
  /** `side`: on which side of him the lens stands (1: his left), so that it lies where it is seen. */
  lay(what: Trace, at: V3, yaw: number, side: number): void;
  update(time: number, sight: Sight, seen: boolean): void;
}

export function createTraces(scene: THREE.Scene, g: Game): Traces {
  let now: { what: Trace; group: THREE.Group; at: V3; flame: V3 | null } | null = null;
  const ground = (x: number, z: number): number => g.world.ground(x, z);

  /** A way along the ground from before him, `side` metres off its middle: a slow bend, and no straight line. */
  const way = (o: V3, to: number, s: number, side: number): [number, number] => {
    const bend = 1.6 * Math.sin(s * 0.11) + side;
    return [o.x + Math.sin(to) * (0.7 + s) + Math.cos(to) * bend, o.z + Math.cos(to) * (0.7 + s) - Math.sin(to) * bend];
  };

  /** One runner's track: pressed in, so dark along its one edge and pale along the other. */
  const runner = (o: V3, to: number, side: number): THREE.BufferGeometry => {
    const [pos, col, uv, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
    const wide = [-0.085, -0.035, 0.03, 0.09];
    const shade: readonly Rgb[] = [[0.6, 0.64, 0.72], [0.2, 0.225, 0.29], [0.27, 0.3, 0.37], [0.9, 0.93, 0.98]];
    for (let i = 0; i <= 70; i++) {
      const s = i * 0.34;
      wide.forEach((w, k) => {
        const [x, z] = way(o, to, s, side + w);
        pos.push(x - o.x, ground(x, z) - o.y + (k === 0 || k === 3 ? 0.032 : 0.012), z - o.z);
        col.push(...shade[k]!);
        uv.push(w * 4, s);
        if (i && k) {
          const at = i * 4 + k;
          idx.push(at - 5, at - 1, at - 4, at - 4, at - 1, at);
        }
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };

  /** A rope from under his arm, over the stones, twice about itself and to its cut end. */
  const rope = (o: V3, yaw: number, side: number): THREE.BufferGeometry => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const s = i / 60;
      const coil = s > 0.45 && s < 0.85 ? (s - 0.45) / 0.4 : s >= 0.85 ? 1 : 0;
      const a = coil * Math.PI * 4.2;
      const r = 0.24 - 0.05 * coil;
      const along = -0.3 + Math.min(s, 0.45) * 2.8 + Math.max(0, s - 0.85) * 4;
      const [u, v] = [side * (0.55 + along * 0.8 + Math.sin(a) * r), 0.25 * Math.sin(s * 7) + (1 - Math.cos(a)) * r];
      const [x, z] = [o.x + Math.cos(yaw) * u + Math.sin(yaw) * v, o.z - Math.sin(yaw) * u + Math.cos(yaw) * v];
      pts.push(new THREE.Vector3(x - o.x, ground(x, z) - o.y + 0.018 + 0.02 * Math.floor(coil * 2.1), z - o.z));
    }
    return coloured(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 150, 0.017, 6), [0.62, 0.53, 0.37]);
  };

  /** A barn lantern: its font, four wires about a glass that is not drawn, its hood and its ring. */
  const lamp = (): THREE.BufferGeometry[] => {
    const tin: Rgb = [0.62, 0.58, 0.5];
    const post = (a: number): THREE.BufferGeometry => coloured(new THREE.CylinderGeometry(0.005, 0.005, 0.17, 5).translate(Math.sin(a) * 0.062, 0.145, Math.cos(a) * 0.062), tin);
    return [
      coloured(new THREE.CylinderGeometry(0.066, 0.082, 0.06, 12).translate(0, 0.03, 0), tin), coloured(new THREE.CylinderGeometry(0.03, 0.045, 0.02, 10).translate(0, 0.07, 0), [0.45, 0.36, 0.2]),
      ...[0, 1, 2, 3].map((i) => post((i * Math.PI) / 2 + 0.4)),
      coloured(new THREE.ConeGeometry(0.078, 0.05, 12).translate(0, 0.25, 0), tin), coloured(new THREE.CylinderGeometry(0.024, 0.03, 0.035, 8).translate(0, 0.285, 0), tin), coloured(new THREE.TorusGeometry(0.05, 0.004, 5, 14).translate(0, 0.345, 0), tin),
    ];
  };

  const clear = (): void => {
    if (!now) return;
    scene.remove(now.group);
    kindle('company:trace', null);
    now.group.traverse((m) => void ((m as THREE.Mesh).geometry as THREE.BufferGeometry | undefined)?.dispose());
    now = null;
  };

  return {
    lay(what, at, yaw, side) {
      clear();
      const group = new THREE.Group();
      group.position.set(at.x, at.y, at.z);
      const geos = what === 'sledge' ? [-0.26, 0.26].map((w) => runner(at, yaw + side * 1.15, w)) : what === 'rope' ? [rope(at, yaw, side)] : lamp();
      const material = createWorldMaterial({ texture: what === 'sledge' ? 'snow' : what === 'rope' ? 'cloth' : 'hewn', seed: 3, vertexColors: true, vary: 0.1 });
      if (what === 'sledge') Object.assign(material, { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); // (the snow's own ripples are finer than the ground he stands on)
      let flame: V3 | null = null;
      for (const geo of geos) group.add(what === 'sledge' ? new THREE.Mesh(geo, material) : casting(new THREE.Mesh(geo, material)));
      if (what === 'lamp') {
        const [x, z] = [at.x + side * Math.cos(yaw) * 0.85 - Math.sin(yaw) * 0.6, at.z - side * Math.sin(yaw) * 0.85 - Math.cos(yaw) * 0.6];
        group.position.set(x, ground(x, z), z);
        flame = { x, y: group.position.y + 0.085, z };
      }
      scene.add(group);
      now = { what, group, at: { ...at }, flame };
    },
    update(_time, sight, seen) {
      if (!now) return;
      const { at, flame } = now;
      if (Math.hypot(at.x - sight.eye.x, at.z - sight.eye.z) > FAR && !sight.sees(at.x, at.y, at.z, 0.4)) return clear();
      now.group.visible = seen;
      if (flame && seen) {
        standFire(flame.x, flame.y, flame.z, 0.13, { form: 'wick', full: 0.13, own: 0.5 });
        kindle('company:trace', { x: flame.x, y: flame.y + 0.12, z: flame.z, kind: 'lamp', flame: 0, haloGain: 0.9, power: 1.15, slight: true });
      }
    },
  };
}

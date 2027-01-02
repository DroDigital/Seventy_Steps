/**
 * The small things about those who keep him company (2027-01-02; docs/OUTSIDENESS.md 8.5): the rat it lays before his feet, and once in his life the button of his own coat; the pail, the
 * flower-pot or the pan it has knocked over, which rolls half round on its rim and lies there; and the moths at his lantern. Each lies where it was put as long as he can see it. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { LIFE_MODELS, LIFE_VIVID } from '../../data/lifeModels';
import { mothsNow } from '../../systems/company';
import type { Game } from '../../systems/components';
import { createLentKind, leanPose, loopFrame, type LentBody, type LentKind } from '../models/lentBodies';
import { lifeModel } from '../models/lifeLoad';
import { sampleClip } from '../models/modelPose';
import { casting } from '../moonShadow';
import { createWorldMaterial, worldUniforms } from '../worldMaterial';
import type { Crash } from './companySound';
import type { Brought } from './kitten';

const RAT = 0.52; // of the rats' own size: a young one, for one who is young itself
const MOTHS = 18;
const FAR = 9; // metres from him past which a thing is taken up again, once he does not see it
const ROLLS = 2.1; // seconds the thing that was knocked over goes round on its rim

type Rgb = readonly [number, number, number];

/** A turned thing of `rings` (radius, height), inside and out, coloured by its height. */
function turned(rings: readonly (readonly [r: number, y: number])[], colour: (k: number) => Rgb, sides = 12): THREE.BufferGeometry {
  const geo = new THREE.LatheGeometry(rings.map(([r, y]) => new THREE.Vector2(r, y)), sides).toNonIndexed();
  geo.computeVertexNormals();
  const n = geo.attributes.position!.count;
  const c = new Float32Array(n * 3);
  const top = Math.max(...rings.map(([, y]) => y));
  for (let i = 0; i < n; i++) c.set(colour(geo.attributes.position!.getY(i) / top), i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

/** What is knocked over, standing on its foot: how high, how broad at its brim and at its foot, and of what. */
const SHAPES: Readonly<Record<Crash, { geo: () => THREE.BufferGeometry; brim: number; foot: number; texture: 'hewn' | 'stone' }>> = {
  pail: {
    brim: 0.15, foot: 0.105, texture: 'hewn',
    geo: () => turned([[0, 0.012], [0.1, 0.012], [0.105, 0], [0.128, 0.14], [0.15, 0.27], [0.156, 0.275], [0.15, 0.28], [0.124, 0.14], [0.098, 0.03], [0, 0.03]], (k) => (k > 0.93 ? [0.55, 0.56, 0.57] : Math.abs(k - 0.5) < 0.06 ? [0.3, 0.3, 0.31] : [0.42, 0.43, 0.44])),
  },
  pot: {
    brim: 0.12, foot: 0.075, texture: 'stone',
    geo: () => turned([[0, 0], [0.075, 0], [0.105, 0.16], [0.12, 0.165], [0.12, 0.205], [0.107, 0.205], [0.1, 0.17], [0, 0.165]], (k) => (k > 0.78 ? [0.6, 0.33, 0.22] : [0.52, 0.28, 0.19])),
  },
  pan: {
    brim: 0.19, foot: 0.13, texture: 'hewn',
    geo: () => turned([[0, 0], [0.13, 0], [0.17, 0.05], [0.19, 0.075], [0.196, 0.08], [0.188, 0.084], [0.165, 0.055], [0.128, 0.012], [0, 0.012]], (k) => (k > 0.85 ? [0.78, 0.6, 0.3] : [0.58, 0.4, 0.18])),
  },
};

export interface Things {
  /** Something is knocked over at `at`, and rolls off that way. */
  knocked(what: Crash, at: V3, way: number, time: number): void;
  update(eye: THREE.Vector3, me: V3 | null, brought: Brought | null, time: number, seen: boolean, sees: (p: V3, tall: number) => boolean): void;
}

export function createThings(scene: THREE.Scene, g: Game): Things {
  let rat: { kind: LentKind; body: LentBody } | null = null;
  let button: THREE.Mesh | null = null;
  const over = new Map<Crash, { mesh: THREE.Mesh; at: V3; way: number; from: number }>();
  let moths: { kind: LentKind; bodies: LentBody[]; there: number[] } | null = null;
  let last = -1;

  const ratOf = (): typeof rat => {
    const model = rat ? null : lifeModel('rat');
    if (!model) return rat;
    const kind = createLentKind(scene, model, 1, { tone: { key: 'company:rat', share: LIFE_MODELS.rat!.tone, vivid: LIFE_VIVID } });
    return (rat = { kind, body: kind.raise(0.37) });
  };
  const buttonOf = (): THREE.Mesh => {
    if (!button) {
      const geo = turned([[0, 0], [0.017, 0], [0.019, 0.003], [0.019, 0.006], [0.015, 0.007], [0.013, 0.0045], [0, 0.0045]], (k) => (k > 0.8 ? [0.62, 0.5, 0.3] : [0.3, 0.22, 0.14]), 10);
      button = casting(new THREE.Mesh(geo, createWorldMaterial({ texture: 'hewn', seed: 11, vertexColors: true, vary: 0.1 })));
      button.scale.setScalar(1.5); // (a greatcoat's, and to be made out from where his eyes are)
      scene.add(button);
    }
    return button;
  };

  const drawMoths = (eye: THREE.Vector3, dt: number, time: number, seen: boolean): void => {
    const want = mothsNow(g);
    if (!want && !moths?.there.some((t) => t > 0)) {
      if (moths) moths.kind.begin(eye), moths.kind.finish();
      return;
    }
    const model = moths ? null : lifeModel('moth');
    if (model) {
      const kind = createLentKind(scene, model, MOTHS, { tone: { key: 'company:moth', share: LIFE_MODELS.moth!.tone, vivid: LIFE_VIVID } });
      moths = { kind, bodies: Array.from({ length: MOTHS }, (_, i) => kind.raise((i * 0.618034) % 1)), there: Array<number>(MOTHS).fill(0) };
    }
    if (!moths) return;
    const { kind, bodies, there } = moths;
    const lamp = worldUniforms.uLanternPos.value;
    const clip = kind.model.clips.get('flap')!;
    kind.begin(eye);
    bodies.forEach((b, i) => {
      const comes = want * MOTHS > i;
      const k = (there[i] = Math.max(0, Math.min(1, there[i]! + (comes ? dt / 2.2 : -dt / 1.6))));
      if (k <= 0 || !seen) return;
      const s = b.seed;
      const near = k * k * (3 - 2 * k);
      const t = time * (1.5 + s * 1.3) + s * 40;
      const r = 0.2 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.71 + s * 9)) + (1 - near) * 4.5; // (from out of the dark, in rounds that draw closer, and out into it again)
      const a = t * (s > 0.5 ? 1 : -1) * 1.7 + Math.sin(t * 2.3) * 0.6;
      const at = (q: number): [number, number, number] => [lamp.x + Math.sin(q) * r, lamp.y + 0.08 + 0.26 * Math.sin(t * 1.9 + s * 20) + (1 - near) * 1.6, lamp.z + Math.cos(q) * r];
      const [x, y, z] = at(a);
      const way = s > 0.5 ? a + Math.PI / 2 : a - Math.PI / 2;
      sampleClip(clip, loopFrame(clip, b, time), kind.pose);
      leanPose(kind.pose, 0.35 * Math.cos(t * 1.9 + s * 20), (s > 0.5 ? 1 : -1) * 0.5);
      kind.put(b, { x, y, z, yaw: way, scale: 0.3 + 0.14 * s }, Math.min(1, near * 2), dt, time);
    });
    kind.finish();
  };

  return {
    knocked(what, at, way, time) {
      const shape = SHAPES[what];
      let o = over.get(what);
      if (!o) {
        const mesh = casting(new THREE.Mesh(shape.geo(), createWorldMaterial({ texture: shape.texture, seed: 7, vertexColors: true, vary: 0.25 })));
        scene.add(mesh);
        over.set(what, (o = { mesh, at, way, from: time }));
      }
      Object.assign(o, { at: { ...at }, way, from: time });
      o.mesh.visible = true;
    },
    update(eye, me, brought, time, seen, sees) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      drawMoths(eye, dt, time, seen);
      const r = brought?.thing === 'rat' ? ratOf() : rat;
      if (r) {
        r.kind.begin(eye);
        if (brought?.thing === 'rat' && seen) {
          sampleClip(r.kind.model.clips.get('sit')!, 40, r.kind.pose); // (one moment of it, and no other: it does not breathe)
          const { held, at, yaw } = brought;
          leanPose(r.kind.pose, held ? -0.5 : 0, held ? 0.9 : Math.PI / 2 - 0.08);
          r.kind.put(r.body, { x: at.x, y: at.y + (held ? -0.03 : 0.028), z: at.z, yaw, scale: RAT }, 1, dt, time);
        }
        r.kind.finish();
      }
      if (brought?.thing === 'button' || button) {
        const b = buttonOf();
        b.visible = seen && brought?.thing === 'button';
        if (brought) {
          b.position.set(brought.at.x, brought.at.y + (brought.held ? 0 : 0.004), brought.at.z);
          b.rotation.set(brought.held ? 1.2 : 0.08, brought.yaw, brought.held ? 0.3 : 0.05);
        }
      }
      for (const [what, o] of over) {
        if (!o.mesh.visible) continue;
        if (me && Math.hypot(o.at.x - me.x, o.at.z - me.z) > FAR && !sees(o.at, 0.3)) {
          o.mesh.visible = false;
          continue;
        }
        const { brim, foot } = SHAPES[what];
        const t = Math.min(1, (time - o.from) / ROLLS);
        const falls = Math.min(1, t * 7);
        const ease = 1 - (1 - t) ** 2.2;
        const round = ease * 2.5 + 0.11 * Math.sin(t * 16) * (1 - t) ** 2; // radians it goes about the point its cone would end in
        const lie = Math.PI / 2 - Math.atan2(brim - foot, 0.27);
        const way = o.way + round * 0.5;
        const d = 0.3 * ease;
        const [x, z] = [o.at.x + Math.sin(o.way + round * 0.25) * d, o.at.z + Math.cos(o.way + round * 0.25) * d];
        o.mesh.position.set(x, g.world.ground(x, z) + foot * Math.sin(falls * Math.PI / 2) * 1.02, z);
        o.mesh.rotation.set(lie * falls * falls, way, 0, 'YXZ');
        o.mesh.rotateY(round * 3); // (it rolls, and does not slide)
      }
    },
  };
}

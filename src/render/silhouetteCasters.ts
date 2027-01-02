/**
 * The foes' own shapes in the shadow maps (round 94; render only). Round 83 stood each creature in the moon's, the lantern's and the
 * lamps' shadows as a rounded stand-in body of one shape for all, capped in height, so a shadow was the same wedge for a Deep One
 * and a colossus. Each creature drawn from the sprite batches now casts its own picture instead: one more mesh for each batch,
 * sharing its geometry, instance matrices and texels (a claw raised in a blow is raised in the shadow, a body that crumbles
 * crumbles in it), stood across the light and leaned back from it (render/castPlan.ts, shaders/castSprite.ts), larger than the
 * body for a horror, and drawn into whichever depth map a pass is making, after the solids, from the light's own camera. The
 * meshes live in a scene of their own, so the passes' override materials (which have no texture to cut a shape out of) do not
 * reach them, and no camera of the player's ever draws them.
 */

import * as THREE from 'three';
import { CAST } from '../data/fxTuning';
import { loomOf, reachOf } from './castPlan';
import type { Ball } from './casterMotion';
import { LANTERN_CASTER } from './casterScene';
import { CAST_FRAG, CAST_VERT } from './shaders/castSprite';
import { worldUniforms } from './worldMaterial';

/** The light a map is drawn from: its direction (`point` false: the moon's, toward it) or its place (the lantern, a lamp). */
export interface CastLight {
  x: number;
  y: number;
  z: number;
  point: boolean;
}

export interface SilhouetteCasters {
  /** What the passes draw: empty until the batches are adopted. Compiled ahead with the rest (render/pipeline.ts). */
  readonly scene: THREE.Scene;
  /** Takes the sprite batches' meshes (the procedural fallback first, then each page of the reviewed art), forgetting any taken before. */
  adopt(batches: readonly THREE.InstancedMesh[]): void;
  /** A frame begins: no body casts; `right` is the camera's right, level. */
  begin(right: { x: number; z: number }): void;
  /**
   * Instance `index` of batch `slot` (in the order adopted) casts its picture: it stands at (x, z) and is `height` metres painted tall with its feet
   * `feet` metres above the bottom of its picture, in the last phase `deep` (0..1) of its fight, `keep` (0..1) of it left; `from` is the investigator, whom it is too far from to matter
   * (`reachOf`: as far as the moon's map, and as far again as the longest shadow it could throw).
   */
  put(slot: number, index: number, x: number, z: number, height: number, feet: number, deep: number, keep: number, from: { x: number; z: number }): void;
  /** A body drawn as its model stands in this ball: its picture is one with others', which does not say where any of them is. */
  stand(x: number, y: number, z: number, r: number): void;
  /** The frame's bodies are told. */
  end(): void;
  /** A body with depth of its own (a creature's model: render/models/modelBatch.ts) joins the pictures in every map; `shown` says, as each map is drawn, whether it has anything to cast. */
  join(mesh: THREE.Mesh, shown: () => boolean): void;
  /** As `join`, for a body that comes and goes, and is left out of a map that does not look its way (a person's, a mount's: render/personCast.ts). `carries`: the lantern is theirs, and its map has them not. What it returns takes the body out again. */
  enlist(mesh: THREE.Mesh, shown: () => boolean, carries: boolean): () => void;
  /** Whether any body stands where `touches` says one would matter (the ball about it): one whose place is not known always does. */
  within(touches: (b: Ball) => boolean): boolean;
  /** How many frames have begun. */
  readonly turn: number;
  /** Draws the bodies into the map being made, as `camera` sees it (the light's own), after its solids. */
  draw(renderer: THREE.WebGLRenderer, camera: THREE.Camera, light: CastLight): void;
}

interface Cast {
  source: THREE.InstancedMesh;
  mesh: THREE.InstancedMesh;
  info: THREE.InstancedBufferAttribute;
}

/** What a cast shares with the sprite batch it is drawn from: the batch's own buffers. */
const SHARED = ['position', 'uv', 'aCell', 'aInfo', 'aWound', 'aFx', 'aCut'] as const; // (aWound's w is how far it slips: round 113)

export function createSilhouetteCasters(): SilhouetteCasters {
  const scene = new THREE.Scene();
  const uniforms = { uCastLight: { value: new THREE.Vector4() }, uCastRight: { value: new THREE.Vector3(1, 0, 0) }, uCastBack: { value: 0 }, uTime: worldUniforms.uTime };
  let casts: Cast[] = [];
  const bodies: { mesh: THREE.Mesh; shown: () => boolean; carries?: boolean }[] = [];
  const balls: Ball[] = []; // where the frame's pictures and models stand
  let told = false; // whether any model said where it stands
  const sphere = new THREE.Sphere();
  let any = false;
  let turn = 0;
  const loom = { tall: 1, wide: 1 };

  const forget = (): void => {
    for (const c of casts) {
      scene.remove(c.mesh);
      const geo = c.mesh.geometry;
      for (const name of SHARED) geo.deleteAttribute(name); // (a batch that is still drawn keeps its buffers: only the cast's own are freed)
      geo.setIndex(null);
      geo.dispose();
      (c.mesh.material as THREE.Material).dispose();
    }
    casts = [];
  };

  return {
    scene,
    adopt(batches) {
      forget();
      casts = batches.map((source) => {
        const from = source.geometry;
        const geo = new THREE.BufferGeometry(); // the batch's own buffers, shared, and one more
        geo.setIndex(from.getIndex());
        for (const name of SHARED) geo.setAttribute(name, from.getAttribute(name));
        const capacity = source.instanceMatrix.count;
        const info = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('aCast', info);
        const shared = (source.material as THREE.ShaderMaterial).uniforms;
        const material = new THREE.ShaderMaterial({
          uniforms: { ...uniforms, uAtlas: shared.uAtlas, uCastMin: { value: shared.uReviewed.value > 0.5 ? CAST.alpha.reviewed : CAST.alpha.drawn } },
          vertexShader: CAST_VERT,
          fragmentShader: CAST_FRAG,
          side: THREE.DoubleSide,
          colorWrite: false,
        });
        const mesh = new THREE.InstancedMesh(geo, material, capacity);
        mesh.instanceMatrix = source.instanceMatrix; // the same places, the same sizes
        mesh.frustumCulled = false;
        mesh.count = 0;
        mesh.visible = false;
        scene.add(mesh);
        return { source, mesh, info };
      });
    },
    join(mesh, shown) {
      mesh.frustumCulled = false;
      bodies.push({ mesh, shown });
      scene.add(mesh);
    },
    enlist(mesh, shown, carries) {
      const body = { mesh, shown, carries };
      bodies.push(body);
      scene.add(mesh);
      return () => {
        bodies.splice(bodies.indexOf(body), 1);
        scene.remove(mesh);
      };
    },
    get turn() {
      return turn;
    },
    begin(right) {
      turn++;
      const [x, z] = [right.x, right.z];
      const len = Math.hypot(x, z) || 1;
      uniforms.uCastRight.value.set(x / len, 0, z / len);
      for (const c of casts) c.info.array.fill(0);
      any = told = false;
      balls.length = 0;
    },
    put(slot, index, x, z, height, feet, deep, keep, from) {
      const c = casts[slot];
      if (!c || index < 0 || index >= c.info.count || keep <= CAST.keep) return;
      loomOf(height, deep, loom);
      if (Math.hypot(x - from.x, z - from.z) > reachOf(height, loom)) return;
      c.info.setXYZW(index, 1, loom.tall, loom.wide, feet);
      any = true;
      balls.push({ x, y: c.source.instanceMatrix.array[index * 16 + 13]!, z, r: 1.5 * height * Math.max(loom.tall, loom.wide) + CAST.back }); // (stood across the light, and leaned: no farther than this)
    },
    stand(x, y, z, r) {
      told = true;
      balls.push({ x, y, z, r });
    },
    end() {
      for (const c of casts) c.info.needsUpdate = true;
    },
    within(touches) {
      if (balls.some(touches)) return true;
      return bodies.some((b) => {
        if (!b.shown()) return false;
        if (!b.mesh.frustumCulled) return !told; // (its bones place it: `stand` has said where, or nobody has)
        const geo = b.mesh.geometry;
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        sphere.copy(geo.boundingSphere!).applyMatrix4(b.mesh.matrixWorld);
        return touches({ x: sphere.center.x, y: sphere.center.y, z: sphere.center.z, r: sphere.radius });
      });
    },
    draw(renderer, camera, light) {
      let drawn = false;
      for (const c of casts) {
        c.mesh.count = c.source.count;
        c.mesh.visible = any && c.mesh.count > 0;
        drawn ||= c.mesh.visible;
        c.mesh.layers.mask = camera.layers.mask; // whichever map this is, it looks at them
      }
      for (const b of bodies) {
        b.mesh.visible = b.shown() && !(b.carries && camera.layers.mask === 1 << LANTERN_CASTER);
        drawn ||= b.mesh.visible;
        b.mesh.layers.mask = camera.layers.mask;
      }
      if (!drawn) return;
      uniforms.uCastLight.value.set(light.x, light.y, light.z, light.point ? 1 : 0);
      uniforms.uCastBack.value = light.point ? CAST.back : 0;
      const clears = renderer.autoClear; // the solids are in the map already
      renderer.autoClear = false;
      try {
        renderer.render(scene, camera);
      } finally {
        renderer.autoClear = clears;
      }
    },
  };
}

/** The one the game has: the sprite batches adopt into it, and the moon's, the lantern's and the lamps' passes draw it. */
export const castSilhouettes = createSilhouetteCasters();

/**
 * What the growths are drawn in (2027-01-01): one form, as often as it stands about somebody, each with its own place, size, brightness and chance. Where there is a sculpt of it (sculpts.ts) it is
 * drawn whole near by and thinned out farther off; where there is none, a few forms made in code stand for it (render/growths.ts), or nothing does. Who stands where: glowGrowths.ts (on the
 * ground) and woodShine.ts (the shelves on a trunk). Made with the world, so that their programs are ready before they are seen. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec3 } from '../../data/tuning';
import { troop } from '../growths';
import { GLOW_GROWTH_FRAG, GLOW_GROWTH_VERT } from '../shaders/glowGrowth';
import { FEET, SCULPT_GROWTH_FRAG, SCULPT_GROWTH_VERT } from '../shaders/sculptGrowth';
import { worldUniforms } from '../worldMaterial';
import { sculptGeometry, sculptOf, type SculptId } from './sculpts';

const FORMS = 4; // made in code
const WHOLE = 15; // metres within which a sculpt is drawn whole
const WHITE = [1, 1, 1] as const;

/** What is told of one of them: where it stands, its size, which way it is turned, how bright it is now, a chance of its own, and how far off it is. */
export interface Growing { x: number; y: number; z: number; size: number; yaw: number; shine: number; seed: number; off: number }
/** The trunk a shelf is on, at its foot: its radius there, and for each metre up how much that changes and how far the trunk leans. */
export interface Trunk { r: number; taper: number; leanX: number; leanZ: number }

export interface GrowthBatch {
  begin(): void;
  put(g: Growing, trunk?: Trunk): void;
  end(): void;
}

export interface GrowthLook {
  tone: Vec3;
  skin?: Vec3; // of the forms made in code; with none, nothing stands where the sculpt is missing
  soil?: Vec3;
  shines?: readonly [gills: number, caps: number];
}

/** One form of a growth: its light in `aGlow` (from the vertex colours it was made with), how much of it is its own in `w`. */
export function growthGeometry(seed: number): THREE.BufferGeometry {
  const parts = troop(seed, WHITE, WHITE).map((g) => ({ geo: g.geo, own: g.kind === 'glow' ? 1 : g.kind === 'faint' ? 0.4 : 0 }));
  const made = parts.map(({ geo, own }) => {
    const n = geo.getAttribute('position').count;
    const col = geo.getAttribute('color');
    const glow = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) glow.set([col.getX(i), col.getY(i), col.getZ(i), own], i * 4);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', geo.getAttribute('position'));
    g.setAttribute('normal', geo.getAttribute('normal'));
    g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 4));
    g.setIndex(geo.index);
    return g;
  });
  return mergeGeometries(made)!;
}

/** `wood`: they are shelves, and sit round the bark of the trunk they are put on. */
export function createGrowthBatch(scene: THREE.Object3D, look: GrowthLook, id: SculptId | undefined, { capacity, wood = false }: { capacity: number; wood?: boolean }): GrowthBatch {
  const from = id ? sculptOf(id) : null;
  const vec = (v: Vec3 | undefined): { value: THREE.Vector3 } => ({ value: new THREE.Vector3(...(v ?? WHITE)) });
  const skin = from
    ? new THREE.ShaderMaterial({
      defines: wood ? { ON_WOOD: 1 } : {},
      uniforms: {
        ...worldUniforms, uTone: vec(look.tone), uPicture: { value: from.skin }, uShines: { value: new THREE.Vector2(...(look.shines ?? [1, 0.5])) },
        uFeet: { value: Array.from({ length: FEET }, (_, k) => new THREE.Vector4(...(from.told.feet?.[k] ?? [0, 0, 0]), from.told.tops?.[k] ?? 1)) },
      },
      vertexShader: SCULPT_GROWTH_VERT, fragmentShader: SCULPT_GROWTH_FRAG,
    })
    : new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, uTone: vec(look.tone), uSkin: vec(look.skin), uSoil: vec(look.soil) }, vertexShader: GLOW_GROWTH_VERT, fragmentShader: GLOW_GROWTH_FRAG, side: THREE.DoubleSide });
  const forms = from ? from.lods.map((l) => sculptGeometry(l)) : look.skin ? Array.from({ length: FORMS }, (_, k) => growthGeometry(31 + k * 17)) : [];
  const meshes = forms.map((form) => {
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = form.index;
    for (const [name, a] of Object.entries(form.attributes)) geo.setAttribute(name, a);
    const told = ['aAt', 'aWay', ...(wood ? ['aWood'] : [])].map((name) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(name, a);
      return a;
    });
    geo.instanceCount = 0;
    const mesh = new THREE.Mesh(geo, skin);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, geo, told, count: 0 };
  });
  return {
    begin() {
      for (const m of meshes) m.count = 0;
    },
    put(g, trunk) {
      const m = meshes[from ? Math.min(meshes.length - 1, g.off < WHOLE ? 0 : 1) : Math.floor(g.seed * FORMS) % FORMS];
      if (!m || m.count >= capacity) return;
      m.told[0]!.setXYZW(m.count, g.x, g.y, g.z, g.size);
      m.told[1]!.setXYZW(m.count, Math.sin(g.yaw), Math.cos(g.yaw), g.shine, g.seed);
      if (trunk) m.told[2]?.setXYZW(m.count, trunk.r, trunk.taper, trunk.leanX, trunk.leanZ);
      m.count++;
    },
    end() {
      for (const m of meshes) {
        m.geo.instanceCount = m.count;
        m.mesh.visible = m.count > 0;
        if (m.count) for (const a of m.told) a.needsUpdate = true;
      }
    },
  };
}

/**
 * The shadows of the lamps (round 35: only the lantern and the moon threw any, so a torch lit a pillar's
 * far side as it lit its near): the three nearest torches, braziers, street lamps and windows share a depth
 * map budget, drawn from the flame toward the investigator (from a window outward and down), of the same solids the lantern's is
 * (render/colliderShadow.ts), and take what stands behind one of them out of that lamp's share of the
 * light (shaders/shadow.ts, `lampLit`). A lamp keeps its map while it is among the nearest, and
 * a new one's shadow comes in over a third of a second, so none pops. Each map is drawn every other frame
 * (2026-12-08: they were all drawn every frame, though a lamp and what stands by it rarely move), the lens it was
 * drawn through kept with it, so a map a frame old is still true of the ground. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { LAMP_SHADOWS } from '../data/fxTuning';
import { FAR_SIDE } from './lanternShadow';
import type { Collider } from '../world/colliders';
import { LANTERN_CASTER, reachAlong } from './colliderShadow';
import { castSilhouettes } from './silhouetteCasters';
import { worldUniforms } from './worldMaterial';

/** What the shaders are told instead of how far a lamp's shadow has come in, where the lamp is a beam (shaders/filmLit.ts, filmAir.ts, lampShadow.ts). */
const BEAM = 2;

/** A lamp that may cast: the slot it has among the shader's lamps, where it burns, and a key that is the same from frame to frame. */
export interface Caster {
  slot: number;
  x: number;
  y: number;
  z: number;
  key: string;
  /** A fixed direction relative to the source, for a window's outward projection; other lights follow the investigator. */
  aim?: V3;
  /** How far its map looks, metres, where that is not a lamp's (a stage's great light: keyLights.ts). */
  far?: number;
  /** The solids it burns within, if it does (worldLights.ts `LightSpot`): its map is drawn from beyond them, or it would be sealed in (2026-12-22). */
  held?: readonly Collider[];
  /** Degrees its map takes in, where that is not the lamps' own (a film's lamp that looks at one thing). */
  wide?: number;
  /** There is no light of it beside its map (a film's beam: render/film/filmLight.ts). */
  only?: boolean;
}

export interface LampShadows {
  enabled: boolean;
  /** The lamps that may cast this frame, nearest first (worldLights.ts), and where they are drawn toward. */
  update(casters: readonly Caster[], dt: number): void;
  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, toward: { x: number; y: number; z: number }): void;
  dispose(): void;
}

export type LampShadowTune = { -readonly [K in keyof typeof LAMP_SHADOWS]: number } & { breadth?: number };

/** `tune`: the world's, or a film's own (data/filmStock.ts), whose lamps have a breadth and throw soft shadows (shaders/lampShadow.ts `FILM`). */
export function createLampShadows(tune: LampShadowTune = LAMP_SHADOWS): LampShadows {
  const { count, size, fov, great: GREAT_FOV, near, reach, strength, bias, offset, fade, every } = tune;
  const FAR = 12 + reach; // (a stage's great light looks farther, and less wide: LAMP_SHADOWS.great)
  const ahead = new THREE.Vector3();
  const maps = Array.from({ length: count }, () => {
    const depth = new THREE.DepthTexture(size, size);
    return { target: new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, depthTexture: depth }), depth };
  });
  const lens = Array.from({ length: count }, () => {
    const c = new THREE.PerspectiveCamera(fov, 1, near, FAR);
    c.layers.set(LANTERN_CASTER);
    return c;
  });
  const u = worldUniforms;
  maps.forEach((m, k) => {
    u.uLSMap.value[k] = m.depth;
    u.uLSView.value[k] = lens[k].matrixWorldInverse;
    u.uLSProj.value[k] = lens[k].projectionMatrix;
    u.uLSInfo.value[k].set(near, FAR, 1 / size, 0);
  });
  u.uLSBias.value.set(strength, bias, offset, tune.breadth ?? 0);
  const held: ({ key: string; fade: number; at: THREE.Vector3; aim?: V3; far: number; wide?: number; within?: readonly Collider[]; fresh: boolean } | null)[] = Array.from({ length: count }, () => null);
  let turn = 0; // frames drawn, to take the maps in turns
  const self: LampShadows = {
    enabled: false,
    update(casters, dt) {
      const slots = u.uLampSlot.value as number[];
      slots.fill(-1);
      if (!self.enabled) {
        held.fill(null);
        u.uLSInfo.value.forEach((v: THREE.Vector4) => (v.w = 0));
        return;
      }
      held.forEach((h, k) => {
        if (h && !casters.some((c) => c.key === h.key)) held[k] = null; // it is no longer among the nearest
      });
      for (const c of casters) {
        if (held.some((h) => h?.key === c.key)) continue;
        const free = held.indexOf(null);
        if (free >= 0) held[free] = { key: c.key, fade: 0, at: new THREE.Vector3(c.x, c.y, c.z), far: c.far ?? FAR, fresh: true }; // drawn on its first frame, whatever the turn
      }
      held.forEach((h, k) => {
        const c = h && casters.find((x) => x.key === h.key);
        if (!h || !c) {
          u.uLSInfo.value[k].w = 0;
          return;
        }
        h.fade = Math.min(1, h.fade + dt / fade);
        h.at.set(c.x, c.y, c.z);
        h.aim = c.aim;
        h.far = c.far ?? FAR;
        h.within = c.held;
        h.wide = c.wide;
        slots[c.slot] = k;
        u.uLSInfo.value[k].w = c.only ? BEAM : h.fade;
      });
    },
    render(renderer, scene, toward) {
      if (!self.enabled) return;
      const [was, material] = [renderer.getRenderTarget(), scene.overrideMaterial];
      scene.overrideMaterial = FAR_SIDE;
      const frame = turn++;
      held.forEach((h, k) => {
        if (!h) return;
        if (!h.fresh && (frame + k) % every !== 0) return; // its map was drawn a frame ago and still stands, with the lens it was drawn through
        h.fresh = false;
        lens[k].position.copy(h.at);
        if (h.aim) lens[k].lookAt(h.at.x + h.aim.x, h.at.y + h.aim.y, h.at.z + h.aim.z);
        else lens[k].lookAt(toward.x, toward.y + 0.8, toward.z);
        lens[k].updateMatrixWorld(true);
        const looks = lens[k].getWorldDirection(ahead);
        const from = (h.within ?? []).reduce((r, c) => Math.max(r, reachAlong(c, h.at, looks) + 0.05), near);
        if (from !== lens[k].near || h.far !== lens[k].far || (h.wide && h.wide !== lens[k].fov)) {
          lens[k].near = Math.min(from, h.far - 0.5);
          lens[k].far = h.far;
          lens[k].fov = h.wide ?? (h.far > FAR ? GREAT_FOV : fov);
          lens[k].updateProjectionMatrix();
          u.uLSInfo.value[k].x = lens[k].near;
          u.uLSInfo.value[k].y = h.far;
        }
        renderer.setRenderTarget(maps[k].target);
        if (from > h.far * 0.8) { // (what holds it reaches as far as its light does: nothing beyond it is dark)
          renderer.clear();
          return;
        }
        renderer.render(scene, lens[k]);
        castSilhouettes.draw(renderer, lens[k], { x: h.at.x, y: h.at.y, z: h.at.z, point: true }); // (round 94: the foes' own shapes, across the lamp)
      });
      scene.overrideMaterial = material;
      renderer.setRenderTarget(was);
    },
    dispose() {
      for (const m of maps) m.target.dispose();
    },
  };
  return self;
}

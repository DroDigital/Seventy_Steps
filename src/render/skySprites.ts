/**
 * The great winged things of the sky (render/skyLife.ts) as their sprites: how they are drawn when the creatures' models are switched off
 * (`?models=off`) or one of them could not be read. Since 2026-12-31 they fly in their own bodies (render/models/flownBodies.ts).
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { CELL, spriteKey, type SpriteAtlas } from './sprites/atlas';
import { spriteBatch } from './sprites/batch';
import { flyingClip, loopFrame, spriteDirection, type DirectionalClips, type SpriteDirection } from './sprites/directional';
import { reviewedClips, reviewedSize, type ReviewedEntity, type ReviewedManifest } from './sprites/reviewed';

export interface SkySheet {
  atlas: SpriteAtlas;
  texture: THREE.Texture;
  reviewed?: { manifest: ReviewedManifest; textures: THREE.Texture[] };
}

/** One of them, as it is drawn now. */
export interface SkyFlier extends V3 {
  readonly shape: string; // the roster creature it is
  readonly size: number; // metres across, as its sprite
  readonly phase: number; // its own place in its wing-beat (seconds)
  readonly vx: number;
  readonly vz: number;
  yaw: number;
  direction?: SpriteDirection;
}

export interface SkySprites {
  begin(camera: THREE.Camera): void;
  /** Whether it has a sprite to be drawn as. `seen`: 0..1. */
  draw(f: SkyFlier, time: number, seen: number): boolean;
  finish(): void;
}

/** At most `capacity` of them from any one page. `fog`: the share of the world's fog they take. */
export function createSkySprites(scene: THREE.Scene, sheet: SkySheet, capacity: number, fog: { value: number }): SkySprites {
  const batches = [spriteBatch(scene, sheet.texture, capacity), ...(sheet.reviewed?.textures.map((texture) => spriteBatch(scene, texture, capacity, true)) ?? [])];
  for (const batch of batches) batch.mesh.material.uniforms.uFogAmount = fog;
  const counts = batches.map(() => 0);
  const reviewed = new Map<string, { entity: ReviewedEntity; clips: DirectionalClips<number>; width: number; height: number; groundOffset: number }>();
  for (const [key, entity] of Object.entries(sheet.reviewed?.manifest.entities ?? {})) {
    reviewed.set(key, { entity, clips: reviewedClips(entity, key), ...reviewedSize(entity, sheet.reviewed!.manifest) });
  }
  const m4 = new THREE.Matrix4();
  const right = new THREE.Vector3();
  const eye = new THREE.Vector3();
  return {
    begin(camera) {
      camera.updateMatrixWorld();
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      camera.getWorldPosition(eye);
      counts.fill(0);
    },
    draw(f, time, seen) {
      const key = spriteKey(f.shape);
      const art = reviewed.get(key);
      if (art && sheet.reviewed) {
        f.direction = spriteDirection(f.yaw, f, eye, f.direction);
        const clip = flyingClip(art.clips, f.direction);
        if (!clip) return false;
        const frame = sheet.reviewed.manifest.frames[clip.frames[loopFrame(time + f.phase, clip.frames.length)]];
        const page = sheet.reviewed.manifest.pages[frame.page];
        const batch = batches[frame.page + 1];
        if (counts[frame.page + 1] >= capacity) return false;
        const n = counts[frame.page + 1]++;
        batch.cells.setXYZW(n, frame.x / page.width, frame.y / page.height, (frame.x + frame.width) / page.width, (frame.y + frame.height) / page.height);
        batch.info.setXYZW(n, 0, seen, clip.mirror_horizontal ? 1 : 0, 0);
        const scale = f.size / art.width; // visitor sizes are metres across; preserve its authored canvas aspect
        batch.mesh.setMatrixAt(n, m4.makeScale(f.size, art.height * scale, 1).setPosition(f.x, f.y - art.groundOffset * scale, f.z));
        return true;
      }
      const frames = sheet.atlas.frames.get(key)?.move;
      if (!frames || counts[0] >= capacity) return false;
      const cell = frames[Math.floor((time + f.phase) * 2.5) % frames.length];
      const [cx, cy] = [(cell % (sheet.atlas.width / CELL)) * CELL, Math.floor(cell / (sheet.atlas.width / CELL)) * CELL];
      const n = counts[0]++;
      batches[0].cells.setXYZW(n, cx / sheet.atlas.width, cy / sheet.atlas.height, (cx + CELL) / sheet.atlas.width, (cy + CELL) / sheet.atlas.height);
      batches[0].info.setXYZW(n, 0, seen, f.vx * right.x + f.vz * right.z < 0 ? 1 : 0, 0);
      batches[0].mesh.setMatrixAt(n, m4.makeScale(f.size, f.size, 1).setPosition(f.x, f.y, f.z));
      return true;
    },
    finish() {
      batches.forEach((batch, page) => batch.finish(counts[page]));
    },
  };
}

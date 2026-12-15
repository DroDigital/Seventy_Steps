import * as THREE from 'three';
import { expect, it } from 'vitest';
import { SHORTCUT } from '../src/data/tuning';
import type { GameAudio } from '../src/render/audio/gameAudio';
import { createShortcutViews } from '../src/render/shortcutViews';
import { createWorldGame } from '../src/systems/game';
import { openShortcut } from '../src/systems/shortcuts';
import { worldLayout } from '../src/world/placements';

it('keeps the shortcut bolt against the left grille as it retracts and swings open', () => {
  const g = createWorldGame();
  const s = worldLayout().shortcuts.find((cut) => cut.dungeon === 'curwen_catacombs')!;
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  camera.position.set(s.x, s.y, s.z);
  const views = createShortcutViews(scene, g, { recipe: () => true } as unknown as GameAudio);
  views.update(camera, 0, false);
  const door = scene.children.find((o) => o.position.equals(camera.position))!;
  const left = door.children.find((o) => o.position.x === -s.width / 2)!;
  const grille = left.children.find((o) => o instanceof THREE.Mesh)!;
  const bolt = left.children.find((o) => o instanceof THREE.Group)!;
  const shaft = bolt.children[0] as THREE.Mesh;
  grille.geometry.computeBoundingBox();
  shaft.geometry.computeBoundingBox();
  const leaf = grille.geometry.boundingBox!;

  openShortcut(g, s);
  const { barSeconds, swingSeconds } = SHORTCUT;
  for (const time of [0, barSeconds / 2, barSeconds, barSeconds + swingSeconds / 2, barSeconds + swingSeconds]) {
    views.update(camera, time, false);
    bolt.updateMatrix();
    const bounds = shaft.geometry.boundingBox!.clone().applyMatrix4(bolt.matrix);
    expect(bounds.max.z).toBeCloseTo(leaf.min.z, 5);
    expect(bounds.min.x).toBeLessThan(leaf.max.x);
    expect(bounds.max.x).toBeGreaterThan(leaf.max.x - 0.1); // still touches the inner stile
    if (time >= barSeconds) expect(bounds.max.x).toBeLessThan(s.width / 2);
  }
  expect(Math.abs(left.rotation.y)).toBeGreaterThan(1.5);
});

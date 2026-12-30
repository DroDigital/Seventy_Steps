import * as THREE from 'three';
import { expect, it } from 'vitest';
import { DOOR_LOOKS } from '../src/data/doors';
import { shortcutLook } from '../src/data/shortcutLooks';
import { SHORTCUT } from '../src/data/tuning';
import type { GameAudio } from '../src/render/audio/gameAudio';
import { propMaterial } from '../src/render/propMeshes';
import { doorParts, hingedLeaf } from '../src/render/doorShapes';
import { createTexture } from '../src/render/worldMaterial';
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
  const boltMaterial = shaft.material as THREE.ShaderMaterial;
  expect(boltMaterial.uniforms.uMap.value).toBe(createTexture('hewn', 8)); // (2026-12-23: iron wore the beam's grain)
  expect(boltMaterial.uniforms.uGlossVariation.value[1]).toBe(propMaterial('metal').uniforms.uGlossVariation.value[1]);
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

it('keeps iron brackets distinct from the timber beam they support', () => {
  const s = worldLayout().shortcuts.find(cut => shortcutLook(cut.kit).bar === 'beam')!;
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  camera.position.set(s.x, s.y, s.z);
  createShortcutViews(scene, createWorldGame(), { recipe: () => true } as unknown as GameAudio).update(camera, 0, false);
  const door = scene.children.find(o => o.position.equals(camera.position))!;
  const [fixed, bar] = door.children.slice(-2);
  const beam = (bar.children[0] as THREE.Mesh).material as THREE.ShaderMaterial;
  expect(beam.uniforms.uGlossVariation.value[1]).toBe(propMaterial('wood').uniforms.uGlossVariation.value[1]);
  expect(fixed.children).toHaveLength(2);
  for (const bracket of fixed.children) {
    const iron = (bracket as THREE.Mesh).material as THREE.ShaderMaterial;
    expect(iron.uniforms.uMap.value).toBe(createTexture('hewn', 8));
    expect(beam.uniforms.uMap.value).toBe(createTexture('wood', 8));
    expect(iron.uniforms.uGloss.value).toEqual(propMaterial('dressing').uniforms.uGloss.value); // (its texture's own, as every finish keeps it)
    expect(iron.uniforms.uGlossVariation.value[1]).toBe(propMaterial('metal').uniforms.uGlossVariation.value[1]);
  }
});

it('hangs nothing where a leaf has nothing to hang, so that no program is asked for as a door is met (2026-12-28)', () => {
  for (const look of Object.values(DOOR_LOOKS)) {
    const parts = doorParts(look, 2, 3);
    for (const leaf of [parts.left, parts.right, {}]) {
      const hung = hingedLeaf(parts, leaf, 0.7);
      expect(hung.position.x).toBe(0.7);
      expect(hung.children).toHaveLength(Number('geo' in leaf && !!leaf.geo) + Number('glow' in leaf && !!leaf.glow));
      for (const mesh of hung.children) expect((mesh as THREE.Mesh).geometry.getAttribute('position').count).toBeGreaterThan(0);
    }
  }
});

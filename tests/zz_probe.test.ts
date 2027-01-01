import { appendFileSync } from 'node:fs';
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { createWonders } from '../src/render/wonders';
import { createWorldGame } from '../src/systems/game';
import { surface } from '../src/world/terrain';
it('probe', () => {
  const scene = new THREE.Scene();
  const g = createWorldGame({ demo: false } as never);
  const wonders = createWonders(scene, g, { sampleAt: () => false, recipe: () => false });
  const camera = new THREE.PerspectiveCamera();
  const at = g.ecs.c.transform.get(g.player.id)!.pos;
  for (const [region, x, z] of [['dreamlands', 222, 3750], ['vermont', 81, 987], ['yuggoth', 2163, 2324], ['dunwich', -395, 765], ['arkham', -306, 130], ['innsmouth', 1046, 714]] as const) {
    const before = new Set(scene.children);
    g.overworld!.region = region;
    [at.x, at.y, at.z] = [x, surface(x, z), z];
    camera.position.set(x, at.y + 1.7, z);
    for (let t = 0; t < 3; t += 0.1) wonders.update(camera, 100 + t, false);
    appendFileSync('/tmp/claude-0/s/642189531854/scratchpad/probe.txt', region + ' ' + scene.children.filter((c) => !before.has(c)).map((c) => `${c.name}|${c.type}|${((c as THREE.Mesh).material as THREE.Material)?.name}|${(c as THREE.Mesh).geometry?.type}`).join(' ; ') + '\n');
  }
  expect(1).toBe(1);
}, 200000);

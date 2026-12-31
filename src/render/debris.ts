/** Local, short-lived Rapier worlds for ground bursts. No bodies or impulses enter the
 * simulation. Each shower owns its collision patch, freed on expiry, travel or replacement. */
import * as THREE from 'three';
import { ColliderDesc, RigidBodyDesc, World } from '@dimforge/rapier3d';
import type { V3 } from '../core/geom';
import { THROWN } from '../data/landings';
import type { Game } from '../systems/components';
import { groundAt } from '../world/groundKind';
import type { WorldScene } from './worldScene';
import { debrisMaterial } from './debrisMaterial';
import { createDebrisSparks } from './debrisSparks';
import { debrisSurface } from './debrisSurface';
import { casting } from './moonShadow';

const SHOWERS = 4;
const CHIPS = 12;
const LIFE = 2.4;
const STEP = 1 / 60;

function shower(world: WorldScene, game: Game, at: V3, hot: boolean) {
  const physics = new World({ x: 0, y: -9.81, z: 0 });
  physics.timestep = STEP;
  const patch = debrisSurface(world.debrisSurfaces, at, 5);
  if (patch.indices.length) physics.createCollider(ColliderDesc.trimesh(patch.vertices, patch.indices));
  // Dungeon rooms replace the heightfield with their own floors.
  if (!patch.floor) physics.createCollider(ColliderDesc.cuboid(5, 0.2, 5).setTranslation(0, -0.2, 0));
  const kind = groundAt(game, at.x, at.y, at.z);
  const [r, g, b] = THROWN[kind === 'water' ? 'stone' : kind].clod; // (a chip is of the ground it broke from: they were one pale stone everywhere, on black earth and on boards)
  const chips = Array.from({ length: CHIPS }, (_, i) => {
    const angle = (i + Math.random() * 0.5) * 2 * Math.PI / CHIPS;
    const dx = Math.sin(angle), dz = Math.cos(angle);
    const speed = 0.7 + Math.random() * 2.3;
    const size = 0.035 + Math.random() * 0.055;
    const spin = () => (Math.random() - 0.5) * 20;
    const body = physics.createRigidBody(RigidBodyDesc.dynamic()
      .setTranslation(dx * 0.27, size + 0.11, dz * 0.27)
      .setLinvel(dx * speed, 1.7 + Math.random() * 3.2, dz * speed)
      .setAngvel({ x: spin(), y: spin(), z: spin() })
      .setCcdEnabled(true));
    physics.createCollider(ColliderDesc.cuboid(size, size * 0.55, size * 0.7).setRestitution(0.38).setFriction(0.84), body);
    const tint = new THREE.Color().setRGB(r, g, b).multiplyScalar(0.8 + Math.random() * 0.6); // (paler where it is freshly broken)
    return { body, size, tint };
  });
  return { physics, chips, at, hot, age: 0 };
}

export function createDebris(world: WorldScene, game: Game) {
  const active: ReturnType<typeof shower>[] = [];
  const pending: { at: V3; hot: boolean }[] = [];
  const { scene } = world;
  const sparks = createDebrisSparks(scene, SHOWERS);
  const geometry = new THREE.BoxGeometry(2, 1.1, 1.4);
  const heat = new THREE.InstancedBufferAttribute(new Float32Array(SHOWERS * CHIPS), 1);
  geometry.setAttribute('heat', heat);
  const stones = new THREE.InstancedMesh(geometry, debrisMaterial(), SHOWERS * CHIPS);
  stones.name = 'Shattered stone';
  stones.frustumCulled = false;
  stones.visible = false;
  stones.setColorAt(0, new THREE.Color()); // (makes room for the colours, which go with the chips)
  stones.count = 0;
  scene.add(casting(stones));
  const place = new THREE.Object3D();
  let time = -1;
  let remainder = 0;

  function burst(at: V3, hot: boolean) {
    const eye = game.ecs.c.transform.get(game.player.id)?.pos;
    if (!eye || Math.hypot(eye.x - at.x, eye.y - at.y, eye.z - at.z) > 32) return;
    // Build the collision patch at draw time. A large simultaneous volley can
    // replace an impact before it ever needs a physics world.
    if (pending.length === SHOWERS) pending.shift();
    pending.push({ at: { ...at }, hot });
  }
  function clear() {
    for (const s of active) s.physics.free();
    active.length = pending.length = stones.count = 0;
    stones.visible = false;
    sparks.clear();
    remainder = 0;
  }
  game.events.on('StrikeLanded', ({ at }) => burst(at, true));
  game.events.on('Erupted', ({ at, look }) => {
    if (look === 'flame' || look === 'bolt') burst(at, true);
  });
  game.events.on('Quaked', ({ at, lane }) => { if (!lane) burst(at, false); });
  game.events.on('TrapSprung', ({ at, kind }) => {
    if (kind === 'crusher') burst(at, false);
    if (kind === 'boulder') burst({ ...at, y: game.world.ground(at.x, at.z, at.y) }, false);
  });
  game.events.on('Travelled', clear);
  game.events.on('Respawned', ({ entity }) => { if (entity === game.player.id) clear(); });

  return {
    update(now: number) {
      const dt = time < 0 ? 0 : THREE.MathUtils.clamp(now - time, 0, 0.1);
      time = now;
      for (const { at, hot } of pending) {
        if (active.length === SHOWERS) active.shift()!.physics.free();
        active.push(shower(world, game, at, hot));
        if (hot) sparks.burst(at);
      }
      pending.length = 0;
      sparks.update(dt);
      if (!active.length) return;
      remainder += dt;
      while (remainder >= STEP) {
        for (const s of active) {
          s.physics.step();
          s.age += STEP;
        }
        remainder -= STEP;
      }
      while (active.length && active[0].age >= LIFE) active.shift()!.physics.free();
      let i = 0;
      for (const s of active) {
        const fade = Math.min(1, (LIFE - s.age) / 0.45);
        for (const chip of s.chips) {
          const p = chip.body.translation(), q = chip.body.rotation();
          place.position.set(s.at.x + p.x, s.at.y + p.y, s.at.z + p.z);
          place.quaternion.set(q.x, q.y, q.z, q.w);
          place.scale.setScalar(chip.size * fade);
          place.updateMatrix();
          heat.setX(i, s.hot ? Math.exp(-5 * s.age) : 0);
          stones.setColorAt(i, chip.tint);
          stones.setMatrixAt(i++, place.matrix);
        }
      }
      stones.count = i;
      stones.visible = i > 0;
      stones.instanceMatrix.needsUpdate = stones.instanceColor!.needsUpdate = heat.needsUpdate = true;
    },
  };
}

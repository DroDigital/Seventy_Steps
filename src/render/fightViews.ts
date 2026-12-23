/**
 * Draws what boss fights put into the world (spec §3E): bolts (boltViews.ts), pools
 * as sickly discs on the ground, the arenas' props (a lamp: its post, and while it is lit its flame
 * and a faint circle of light where a light-bound boss burns; a standing stone of Mu, which is
 * yaddithGho/standingStone.ts; the Alert, which is boats/alertView.ts; Shub-Niggurath's spawning roots;
 * Yog-Sothoth's floating spheres), the flood's water, and under hidden_platforms the void over its
 * floor with the platforms the enlightened see.
 * Bolts, pools and props have models starting with `fx:`. Read-only on the simulation.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Entity } from '../core/ecs';
import type { V3, XZ } from '../core/geom';
import { REALITY, YOG } from '../data/tuning';
import { engagedFights } from '../systems/bossFight';
import type { Fight, Game, Prop } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { hooksOf, platformsOf, platformsShown } from '../systems/reality';
import { AOE_SKIN, aoeLook } from './aoeLook';
import { attackLook, isThemed } from './attackLook';
import { createAlertViews } from './boats/alertView';
import { createBoltViews } from './boltViews';
import { box, tint } from './meshKit';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Particles } from './particles';
import type { WorldLights } from './worldLights';
import { createFloodMaterial } from './floodWater';
import { createWorldMaterial } from './worldMaterial';
import { coolLava, lavaPool, leavesLava } from './yaddithGho/lava';
import { standingStone } from './yaddithGho/standingStone';

export const FX_PREFIX = 'fx:';

export interface FightViews {
  update(alpha: number, time: number): void;
}

/** A flat disc in rings about 1.5 m apart, so the vertex-lit lantern pool shows on it. */
const flat = (radius: number, segments = 24): THREE.BufferGeometry =>
  new THREE.RingGeometry(0.05, radius, segments, Math.max(1, Math.ceil(radius / 1.5))).rotateX(-Math.PI / 2);

function pool(radius: number, fire = false, ink?: Rgb, motif = 0): THREE.Mesh {
  if (fire) { // burning lamp oil (round 12): bright, and it crawls
    const geo = tint(flat(radius), [1, 0.52, 0.2]); // flame, not bone: the grade pales a dull colour to grey
    return new THREE.Mesh(geo, createWorldMaterial({ texture: 'cloth', uvScale: [radius * 2, radius * 2], uvScroll: [0.4, 0.7], emissive: 1, vertexColors: true }));
  }
  const skin = AOE_SKIN[motif] ?? AOE_SKIN[0]!;
  const geo = tint(flat(radius), ink ?? scaleRgb(mixRgb(BASE.rust, BASE.seaGrey, 0.5), 0.9));
  return new THREE.Mesh(geo, createWorldMaterial({ texture: skin.texture, uvScale: [radius, radius], uvScroll: skin.scroll, emissive: skin.emissive, vertexColors: true }));
}

/** A lamp on its post: the flame and its circle of light show while it is lit. */
function lamp(): THREE.Group {
  const root = new THREE.Group();
  const iron = scaleRgb(BASE.charcoal, 1.6);
  const post = mergeGeometries([box(0.14, 2.2, 0.14, 0, 1.1, 0, iron), box(0.5, 0.08, 0.5, 0, 2.2, 0, iron), box(0.5, 0.08, 0.5, 0, 2.75, 0, iron)]);
  root.add(new THREE.Mesh(post, createWorldMaterial({ texture: 'stone', vertexColors: true })));
  const flame = new THREE.Mesh(box(0.22, 0.36, 0.22, 0, 2.47, 0, mixRgb(BASE.bone, BASE.rust, 0.25)), createWorldMaterial({ texture: 'cloth', emissive: 1, vertexColors: true }));
  const light = new THREE.Mesh(tint(flat(REALITY.lampRadius, 40), scaleRgb(BASE.bone, 0.5)), createWorldMaterial({ texture: 'slab', uvScale: [6, 6], emissive: 0.22, vertexColors: true }));
  light.position.y = 0.04;
  flame.name = 'lit';
  light.name = 'lit';
  root.add(flame, light);
  return root;
}

/** The void over an arena's floor and its hidden platforms (shown by name 'platforms'). */
function abyss(f: Fight): THREE.Group {
  const root = new THREE.Group();
  const floor = tint(flat(f.arena.radius, 48), scaleRgb(BASE.charcoal, 0.4));
  root.add(new THREE.Mesh(floor, createWorldMaterial({ texture: 'rot', uvScale: [f.arena.radius / 2, f.arena.radius / 2], uvScroll: [0.02, -0.03], emissive: 0.15, vertexColors: true })));
  const stones = platformsOf(f).map((p) => tint(new THREE.CylinderGeometry(REALITY.platformRadius, REALITY.platformRadius, 0.3, 16).translate(p.x - f.arena.x, 0.1, p.z - f.arena.z), scaleRgb(BASE.seaGrey, 1.8)));
  const platforms = new THREE.Mesh(mergeGeometries(stones), createWorldMaterial({ texture: 'stone', seed: 5, emissive: 0.25, vertexColors: true }));
  platforms.name = 'platforms';
  root.add(platforms);
  root.position.set(f.arena.x, 0, f.arena.z);
  return root;
}

/** A spawning root of Shub-Niggurath: a knot of dark, glistening stalks. */
function root(): THREE.Group {
  const flesh = scaleRgb(mixRgb(BASE.charcoal, BASE.rust, 0.45), 1.5);
  const stalks = [0, 1, 2, 3, 4].map((k) => {
    const t = k * 1.3;
    return tint(new THREE.ConeGeometry(0.55 - k * 0.05, 3.4 + (k % 3) * 0.7, 6, 3).rotateZ(0.3 * Math.sin(t)).rotateX(0.3 * Math.cos(t)).translate(Math.sin(t) * 0.5, 1.8, Math.cos(t) * 0.5), flesh);
  });
  const root = new THREE.Group();
  root.add(new THREE.Mesh(mergeGeometries(stalks), createWorldMaterial({ texture: 'flesh', uvScale: [0.5, 0.5], vertexColors: true })));
  return root;
}

/** One of Yog-Sothoth's iridescent spheres, bobbing where it floats. */
function sphere(): THREE.Group {
  const root = new THREE.Group();
  const orb = new THREE.Mesh(tint(new THREE.IcosahedronGeometry(0.9, 1), mixRgb(ANOMALY.green, BASE.bone, 0.35)), createWorldMaterial({ texture: 'water', uvScroll: [0.2, 0.1], emissive: 0.85, vertexColors: true }));
  orb.name = 'orb';
  orb.position.y = YOG.height;
  root.add(orb);
  return root;
}

/** What each kind of prop is drawn as; `at` its place, `heart` the fight's own. */
const PROPS: Record<Exclude<Prop['kind'], 'ship'>, (at: V3, heart: XZ) => THREE.Group> = { lamp, monolith: __DEMO__ ? () => new THREE.Group() : standingStone, root, sphere };

export function createFightViews(scene: THREE.Scene, g: Game, particles: Particles, lights?: Pick<WorldLights, 'add' | 'remove'>): FightViews {
  const alert = __DEMO__ ? null : createAlertViews(scene, g, particles, lights);
  const voids = new Map<Fight, THREE.Group>();
  const bolts = createBoltViews(scene, g);
  const water = new THREE.Mesh(flat(1, 64), createFloodMaterial()); // (see-through: the telegraphs on the ground beneath show in it)
  water.visible = false;
  water.name = 'flood';
  scene.add(water);
  const views = new Map<Entity, THREE.Object3D>();

  function sync(): void {
    const c = g.ecs.c;
    for (const [id, h] of c.hazard) {
      if (views.has(id) || h.cloud) continue; // (a cloud is billows of particles, render/matterFx.ts, not a pool)
      const p = c.transform.get(id)!.pos;
      const who = creatureOf(g, h.owner)?.id;
      const look = aoeLook(who);
      const ink = isThemed(who) ? mixRgb(attackLook(g, h.owner).danger, BASE.bone, 0.2) : undefined; // (the lifted colour: a pool that hurts is a pool that is seen)
      const mesh = !__DEMO__ && h.fire && leavesLava(g, h.owner) ? lavaPool(h.radius) : pool(h.radius, h.fire, ink, look.motif);
      mesh.userData.life0 = Math.max(1, h.life);
      mesh.position.set(p.x, p.y + 0.05, p.z);
      scene.add(mesh);
      views.set(id, mesh);
    }
    for (const [id, h] of c.hazard) { // burning oil dwindles as it is spent (round 29)
      const v = views.get(id);
      if (!__DEMO__ && v?.name === 'lava') coolLava(v, h.life / v.userData.life0);
      else if (h.fire && v) v.scale.setScalar(0.5 + 0.5 * Math.min(1, h.life / (v.userData.life0 * 0.3)));
    }
    for (const [id, prop] of c.prop) {
      if (views.has(id) || prop.kind === 'ship') continue; // (the Alert is boats/alertView.ts)
      const at = c.transform.get(id)!.pos;
      const root = PROPS[prop.kind](at, c.fight.get(prop.owner)?.arena ?? at);
      scene.add(root);
      views.set(id, root);
    }
    for (const [id, v] of views) {
      if (c.hazard.has(id) || c.prop.has(id)) continue;
      scene.remove(v);
      v.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
      views.delete(id);
    }
  }

  return {
    update(alpha, time) {
      sync();
      const c = g.ecs.c;
      for (const [id, p] of c.prop) {
        const v = views.get(id);
        if (!v) continue;
        const tr = c.transform.get(id)!;
        v.position.set(tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.pos.y, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha);
        v.rotation.y = tr.yaw;
        v.visible = !c.dead.has(id); // a root cut down withers away
        v.traverse((o) => o.name === 'lit' && (o.visible = p.lit));
        const orb = v.getObjectByName('orb');
        if (orb) orb.position.y = YOG.height + 0.25 * Math.sin(time * 1.3 + id);
      }
      alert?.update(alpha, time);
      bolts.update(alpha, time);
      const under = new Set(engagedFights(g).filter(([, f]) => hooksOf(f).includes('hidden_platforms')).map(([, f]) => f));
      for (const f of under) {
        if (voids.has(f)) continue;
        const v = abyss(f);
        v.position.y = g.world.ground(f.arena.x, f.arena.z) + 0.03;
        scene.add(v);
        voids.set(f, v);
      }
      for (const [f, v] of voids) {
        if (under.has(f)) {
          v.getObjectByName('platforms')!.visible = platformsShown(g);
          continue;
        }
        scene.remove(v);
        v.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
        voids.delete(f);
      }
      const r = g.reality;
      water.visible = r.flood > 0.01 && r.floodAt !== null;
      if (r.floodAt) {
        water.position.set(r.floodAt.x, r.floodAt.y - 0.1 + REALITY.floodDepth * r.flood, r.floodAt.z);
        if (water.userData.radius !== r.floodAt.radius) {
          water.geometry.dispose();
          water.geometry = flat(r.floodAt.radius + 2, 64); // built to size: scaling would stretch its rings apart
          water.userData.radius = r.floodAt.radius;
        }
      }
    },
  };
}

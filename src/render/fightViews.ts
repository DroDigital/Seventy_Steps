/**
 * Draws what boss fights put into the world (spec §3E): bolts (boltViews.ts), pools
 * as sickly discs on the ground, the arenas' props (a lamp: its post and lantern, and while it is lit its
 * flame, the light that throws (2026-12-22: it was a box of light) and a faint circle where a light-bound
 * boss burns; a standing stone of Mu, which is yaddithGho/standingStone.ts; the Alert, which is
 * boats/alertView.ts; Shub-Niggurath's spawning roots; Yog-Sothoth's floating spheres), the flood's water,
 * and under hidden_platforms the void over its floor with the platforms the enlightened see.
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
import { globeOrb } from './globeOrb';
import { createGroundLie, riseOf } from './groundLie';
import { kindle, standFire } from './looseFires';
import { tileUv, tint } from './meshKit';
import { casting } from './moonShadow';
import { BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Particles } from './particles';
import { cyl, join } from './propKit';
import { IRON, LANTERN_WICK, streetLantern } from './streetLantern';
import { createSheetMaterial, waterDisc } from './waterSheet';
import { laySheets } from './waterSheets';
import type { WorldLights } from './worldLights';
import { createWorldMaterial } from './worldMaterial';
import { coolLava, lavaPool, leavesLava } from './yaddithGho/lava';
import { standingStone } from './yaddithGho/standingStone';
import { keptLampSpots } from '../systems/keptLamps';

export const FX_PREFIX = 'fx:';

export interface FightViews {
  update(alpha: number, time: number): void;
}

/** A flat disc in rings about 1.5 m apart, so the vertex-lit lantern pool shows on it. */
const flat = (radius: number, segments = 24): THREE.BufferGeometry =>
  new THREE.RingGeometry(0.05, radius, segments, Math.max(1, Math.ceil(radius / 1.5))).rotateX(-Math.PI / 2);

const FLOOD: Rgb = [0.13, 0.23, 0.25];

function pool(radius: number, ink?: Rgb, motif = 0): THREE.Mesh {
  const skin = AOE_SKIN[motif] ?? AOE_SKIN[0]!;
  const geo = tint(flat(radius), ink ?? scaleRgb(mixRgb(BASE.rust, BASE.seaGrey, 0.5), 0.9));
  return new THREE.Mesh(geo, createWorldMaterial({ texture: skin.texture, uvScale: [radius, radius], uvScroll: skin.scroll, emissive: skin.emissive, vertexColors: true }));
}

/** A lamp on its post, with a street lantern on it (render/streetLantern.ts): its circle of light shows while it is lit, and `burn` lights its wick. */
function lamp(): THREE.Group {
  const root = new THREE.Group();
  const { iron, glass } = streetLantern(REALITY.lampPost);
  const post = join([
    cyl(0.15, 0.1, 0.4, 14, IRON), cyl(0.07, 0.05, REALITY.lampPost, 12, IRON), // its foot and its shaft
    cyl(0.085, 0.085, 0.06, 12, IRON).translate(0, 1.4, 0), cyl(0.05, 0.075, 0.1, 12, IRON).translate(0, REALITY.lampPost - 0.1, 0), // a collar, and the neck under the lantern
    iron,
  ]);
  root.add(casting(new THREE.Mesh(tileUv(post, 1, 1), createWorldMaterial({ texture: 'cloth', finish: 'metal', seed: 8, vertexColors: true, vary: 0.2, neutralCloth: true }))));
  const panes = new THREE.Mesh(glass, createWorldMaterial({ texture: 'cloth', emissive: 0.1, vertexColors: true, opacity: 0.28, surface: 'glass' }));
  panes.renderOrder = 2; // (over what it holds)
  root.add(panes);
  // its circle of light on the floor (2026-12-14: it flickered against a hall's floor and its inlay as one moved; unsnapped, as the floor is, and drawn nearer than it lies, as an inlay is)
  const pool = createWorldMaterial({ texture: 'slab', uvScale: [6, 6], emissive: 0.22, vertexColors: true, vertexSnap: false });
  Object.assign(pool, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  const light = new THREE.Mesh(tint(flat(REALITY.lampRadius, 40), scaleRgb(BASE.bone, 0.5)), pool);
  light.position.y = 0.06;
  light.name = 'lit';
  root.add(light);
  return root;
}

/** The flame on a lamp's wick, the lamp's foot at (x, y, z), and the light it throws (`key`: whose it is); put out where it is not lit. */
function burn(key: unknown, x: number, y: number, z: number, lit: boolean): void {
  const wick = y + REALITY.lampPost + LANTERN_WICK;
  if (lit) standFire(x, wick, z, 0.27, { form: 'wick', full: 0.27, own: Math.abs(x * 0.317 + z * 0.173) % 1 });
  kindle(key, lit ? { x, y: wick + 0.1, z, kind: 'lamp', flame: 0, power: 1 } : null);
}

/**
 * The one lamp left lit at the middle of a light-bound horror's room once it is slain (2026-12-14, asked: "a single central lantern should
 * remain post-combat"): the fight's ring of lamps goes with the fight (systems/arenaChanges.ts), and this one stands where it was fought.
 */
function keptLamps(scene: THREE.Scene): (g: Game) => void {
  const spots = keptLampSpots(); // (its post's collider: systems/keptLamps.ts)
  const shown = new Map<string, THREE.Group>();
  return (g) => {
    const ow = g.overworld;
    for (const s of spots) {
      const want = !!ow?.slain.has(s.id);
      let v = shown.get(s.id);
      if (want || v) burn(s, s.x, g.world.ground(s.x, s.z), s.z, want);
      if (want && !v) {
        v = lamp();
        v.position.set(s.x, g.world.ground(s.x, s.z), s.z);
        scene.add(v);
        shown.set(s.id, v);
      } else if (!want && v) {
        scene.remove(v);
        v.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          o.geometry.dispose();
          for (const m of [o.material].flat()) m.dispose();
        });
        shown.delete(s.id);
      }
    }
  };
}

/** The void over an arena's floor and its hidden platforms (shown by name 'platforms'). */
function abyss(f: Fight): THREE.Group {
  const root = new THREE.Group();
  const floor = tint(flat(f.arena.radius, 48), scaleRgb(BASE.charcoal, 0.4));
  root.add(new THREE.Mesh(floor, createWorldMaterial({ texture: 'rot', uvScale: [f.arena.radius / 2, f.arena.radius / 2], uvScroll: [0.02, -0.03], emissive: 0.15, vertexColors: true })));
  const stones = platformsOf(f).map((p) => tint(new THREE.CylinderGeometry(REALITY.platformRadius, REALITY.platformRadius, 0.3, 16).translate(p.x - f.arena.x, 0.1, p.z - f.arena.z), scaleRgb(BASE.seaGrey, 1.8)));
  const platforms = new THREE.Mesh(mergeGeometries(stones), createWorldMaterial({ texture: 'hewn', seed: 5, emissive: 0.25, vertexColors: true }));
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
  root.add(casting(new THREE.Mesh(mergeGeometries(stalks), createWorldMaterial({ texture: 'flesh', uvScale: [0.5, 0.5], vertexColors: true }))));
  return root;
}

/** One of Yog-Sothoth's iridescent spheres, bobbing where it floats: no two hold the same moment. */
const sphere = (at: V3): THREE.Group => (__DEMO__ ? new THREE.Group() : globeOrb(Math.abs(Math.sin(at.x * 12.9898 + at.z * 78.233)) % 1));

/** What each kind of prop is drawn as; `at` its place, `heart` the fight's own. */
const PROPS: Record<Exclude<Prop['kind'], 'ship'>, (at: V3, heart: XZ) => THREE.Group> = { lamp, monolith: __DEMO__ ? () => new THREE.Group() : standingStone, root, sphere };

export function createFightViews(scene: THREE.Scene, g: Game, particles: Particles, lights?: Pick<WorldLights, 'add' | 'remove'>): FightViews {
  const alert = __DEMO__ ? null : createAlertViews(scene, g, particles, lights);
  const voids = new Map<Fight, THREE.Group>();
  const bolts = createBoltViews(scene, g);
  const water = new THREE.Mesh(waterDisc(1, 0, 0, 0, FLOOD, REALITY.floodDepth, 64), createSheetMaterial({ cover: REALITY.floodOpacity })); // (see-through: the telegraphs on the ground beneath show in it, where an opaque sheet hid them)
  water.visible = false;
  water.name = 'flood';
  scene.add(water);
  let drained: (() => void) | null = null; // while it stands, the mist lies thin over it (render/waterSheets.ts)
  const views = new Map<Entity, THREE.Object3D>();
  const kept = keptLamps(scene);
  const lie = createGroundLie(g);

  /** Lays a flat shape made about the origin on the land about (x, z) (2026-12-23: a pool spat on a hillside was a level disc, half in the hill). */
  function drape(geo: THREE.BufferGeometry, x: number, z: number): void {
    const [at, y0] = [geo.getAttribute('position'), lie.at(x, z)];
    if (y0 !== null) for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + riseOf(lie, y0, x + at.getX(i), z + at.getZ(i), Math.hypot(at.getX(i), at.getZ(i))));
  }

  function sync(): void {
    const c = g.ecs.c;
    for (const [id, h] of c.hazard) {
      const lava = !__DEMO__ && !!h.fire && leavesLava(g, h.owner);
      if (views.has(id) || h.cloud || (h.fire && !lava)) continue; // (a cloud is billows of particles, render/matterFx.ts, and what burns is fire on burnt ground, render/poolFire.ts: neither is a pool of this; Yaddith-Gho's lava is)
      const p = c.transform.get(id)!.pos;
      const who = creatureOf(g, h.owner)?.id;
      const look = aoeLook(who);
      const ink = isThemed(who) ? mixRgb(attackLook(g, h.owner).danger, BASE.bone, 0.2) : undefined; // (the lifted colour: a pool that hurts is a pool that is seen)
      const mesh = lava ? lavaPool(h.radius) : pool(h.radius, ink, look.motif);
      if (lava) mesh.userData.life0 = Math.max(1, h.life);
      else drape(mesh.geometry, p.x, p.z);
      mesh.position.set(p.x, p.y + 0.05, p.z);
      scene.add(mesh);
      views.set(id, mesh);
    }
    if (!__DEMO__) for (const [id, h] of c.hazard) { // lava cools as it is spent
      const v = views.get(id);
      if (v?.name === 'lava') coolLava(v, h.life / v.userData.life0);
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
      kindle(id, null);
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
        if (p.kind === 'lamp') burn(id, v.position.x, v.position.y, v.position.z, p.lit && v.visible);
        const orb = v.getObjectByName('orb');
        if (orb) orb.position.y = YOG.height + 0.25 * Math.sin(time * 1.3 + id);
      }
      alert?.update(alpha, time);
      kept(g);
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
          water.geometry = waterDisc(r.floodAt.radius + 2, 0, 0, 0, FLOOD, REALITY.floodDepth, 64); // built to size: scaling would stretch its rings apart
          drained = null; // (it went with the old geometry)
          water.userData.radius = r.floodAt.radius;
        }
        if (water.visible && !drained) {
          const { x, y, z, radius } = r.floodAt;
          const R = radius + 2;
          drained = laySheets(water, [{ y, bounds: { x0: x - R, z0: z - R, x1: x + R, z1: z + R }, dist: (px, pz) => Math.hypot(px - x, pz - z) - R, mirrors: false }]);
        }
      }
      if (!water.visible && drained) {
        drained();
        drained = null;
      }
    },
  };
}

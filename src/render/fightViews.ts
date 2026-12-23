/**
 * Draws what boss fights put into the world (spec §3E): bolts (boltViews.ts), pools
 * as sickly discs on the ground, the arenas' props (a lamp: its post and lantern, and while it is lit its
 * flame, the light that throws (2026-12-22: it was a box of light) and a faint circle where a light-bound boss burns; a monolith of Mu; the Alert, riding
 * the flood; Shub-Niggurath's spawning roots; Yog-Sothoth's floating spheres), the flood's water,
 * and under hidden_platforms the void over its floor with the platforms the enlightened see.
 * Bolts, pools and props have models starting with `fx:`. Read-only on the simulation.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Entity } from '../core/ecs';
import { BOSS, REALITY, YOG } from '../data/tuning';
import { engagedFights } from '../systems/bossFight';
import type { Fight, Game, Prop } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { hooksOf, platformsOf, platformsShown } from '../systems/reality';
import { AOE_SKIN, aoeLook } from './aoeLook';
import { attackLook, isThemed } from './attackLook';
import { createBoltViews } from './boltViews';
import { createGroundLie, riseOf } from './groundLie';
import { kindle, standFire } from './looseFires';
import { box, tileUv, tint } from './meshKit';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import { trueUv } from './trueUv';
import { cyl, join } from './propKit';
import { IRON, LANTERN_WICK, streetLantern } from './streetLantern';
import { createSheetMaterial, waterDisc } from './waterSheet';
import { laySheets } from './waterSheets';
import { createWorldMaterial } from './worldMaterial';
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
  root.add(new THREE.Mesh(tileUv(post, 1, 1), createWorldMaterial({ texture: 'cloth', finish: 'metal', seed: 8, vertexColors: true, vary: 0.2, neutralCloth: true })));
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
  if (lit) standFire(x, wick, z, 0.27, { form: 'wick', own: Math.abs(x * 0.317 + z * 0.173) % 1 });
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

/** A standing stone of Mu: dark, banded with faint glyphs. */
function monolith(): THREE.Group {
  const [w, h] = BOSS.monolith;
  const root = new THREE.Group();
  root.add(new THREE.Mesh(tileUv(box(w, h, w, 0, h / 2, 0, scaleRgb(BASE.charcoal, 2.2), 0.5), w, h), createWorldMaterial({ texture: 'stone', seed: 9, vertexColors: true })));
  const bands = [1.2, 2.6, 4.4, 6.1].map((y) => box(w + 0.1, 0.1, w + 0.1, 0, y, 0, ANOMALY.purple)); // 5 cm proud: nearer, the PS1's snapping sank them into the stone (round 19)
  root.add(new THREE.Mesh(mergeGeometries(bands), createWorldMaterial({ texture: 'hewn', emissive: 0.8, vertexColors: true })));
  return root;
}

/** The Alert: a steam yacht's hull, cabin, funnel and mast, bows toward +z. */
function ship(): THREE.Group {
  const wood = scaleRgb(mixRgb(BASE.bone, BASE.rust, 0.45), 1.1); // weathered white paint, pale enough to find in the dark
  const hull = [box(3.4, 1.6, 11, 0, 0.8, 0, wood, 1), box(2.2, 1.2, 2.4, 0, 0.9, 6.4, wood), box(3.5, 0.25, 11.1, 0, 1.2, 0, BASE.rust), box(2.4, 1.4, 3.2, 0, 2.3, -1.5, BASE.bone, 1)];
  const iron = [box(0.6, 2.2, 0.6, 0, 3.1, 0.8, scaleRgb(BASE.charcoal, 1.4)), box(0.18, 8, 0.18, 0, 5.6, 2.8, scaleRgb(BASE.rust, 1.2))];
  const root = new THREE.Group();
  root.add(new THREE.Mesh(trueUv(mergeGeometries(hull), 1), createWorldMaterial({ texture: 'wood', vertexColors: true })));
  root.add(new THREE.Mesh(mergeGeometries(iron), createWorldMaterial({ texture: 'hewn', finish: 'metal', vertexColors: true })));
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

const PROPS: Record<Prop['kind'], () => THREE.Group> = { lamp, monolith, ship, root, sphere };

export function createFightViews(scene: THREE.Scene, g: Game): FightViews {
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
      if (views.has(id) || h.cloud || h.fire) continue; // (a cloud is billows of particles, render/matterFx.ts, and what burns is fire on burnt ground, render/poolFire.ts: neither is a pool of this)
      const p = c.transform.get(id)!.pos;
      const who = creatureOf(g, h.owner)?.id;
      const look = aoeLook(who);
      const ink = isThemed(who) ? mixRgb(attackLook(g, h.owner).danger, BASE.bone, 0.2) : undefined; // (the lifted colour: a pool that hurts is a pool that is seen)
      const mesh = pool(h.radius, ink, look.motif);
      drape(mesh.geometry, p.x, p.z);
      mesh.position.set(p.x, p.y + 0.05, p.z);
      scene.add(mesh);
      views.set(id, mesh);
    }
    for (const [id, prop] of c.prop) {
      if (views.has(id)) continue;
      const root = PROPS[prop.kind]();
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
        const v = views.get(id)!;
        const tr = c.transform.get(id)!;
        const afloat = p.kind === 'ship' && g.reality.floodAt ? REALITY.floodDepth * g.reality.flood - 0.4 : 0;
        v.position.set(tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.pos.y + afloat, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha);
        v.rotation.y = tr.yaw;
        v.visible = !c.dead.has(id); // a root cut down withers away
        v.traverse((o) => o.name === 'lit' && (o.visible = p.lit));
        if (p.kind === 'lamp') burn(id, v.position.x, v.position.y, v.position.z, p.lit && v.visible);
        const orb = v.getObjectByName('orb');
        if (orb) orb.position.y = YOG.height + 0.25 * Math.sin(time * 1.3 + id);
      }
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

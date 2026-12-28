/**
 * The window that is lit once a thing has been put under a door (2026-12-28; data/quests.ts `lights`): it was dark, a moment after the thing
 * is taken in somebody lights a lamp upstairs, and from then on it stands lit whenever one passes, also after a load. It is one of the house's
 * own windows, the nearest to the door of the front's upper row that was dark, with its curtains drawn and nobody to be seen (shutPane.ts);
 * its glass is laid over the dark one and its light is a street window's like any other (worldLights.ts). Nothing is made until it is wanted
 * and one is near. Render only.
 */

import * as THREE from 'three';
import { laidKey } from '../data/outsideKeys';
import { QUESTS } from '../data/quests';
import { REGIONS, type RegionDef } from '../data/regions';
import { SHUT_INS } from '../data/shutIns';
import type { Game } from '../systems/components';
import { layDoor } from '../world/layDoors';
import { propDrop } from '../world/propDrop';
import type { Prop } from '../world/props';
import { toWorld } from '../world/worldMap';
import { glassDepth } from './houseDetail';
import { housePieces } from './houseMesh';
import { houseShape } from './houseShape';
import { box } from './meshKit';
import { propMaterial, regionStone } from './propMeshes';
import { SHUT_PANE, shutSeed } from './shutPane';
import type { LightSpot, WorldLights } from './worldLights';

export interface LaidLights {
  /** Once a drawn frame; `time`: seconds of the drawn world. */
  update(time: number): void;
}

const SHOWN = 190; // metres off at which it is there: where the houses themselves are (tuning.ts WORLD.load)
const LATE = 1.3; // seconds from the thing being taken in to the lamp
const PROUD = 0.018; // metres the lit glass stands before the dark one's face: the sash's bars are 4 cm farther out
/** How a house's windows stand in its walls (houseMesh.ts `windows`): the first from the corner, the step to the next, and what is kept from the door. Held to what is drawn by tests/laidLights.test.ts. */
const ROW = { first: 1.3, last: 1.2, step: 2.3, door: 1.1, sill: 0.4, thick: 0.06, out: 0.04, cast: 0.56 } as const;
const upperRow = (h: number): number => (h > 9.2 ? 0.74 : h > 4.6 ? 0.72 : 0.42);

const landOf = (region: string): RegionDef => REGIONS.find((r) => r.id === region)!;

/** The middle of the window that is to be lit, in the house's own frame, on the face of its glass; null where the front has none that is dark. */
export function darkWindow(p: Prop, region: string): { x: number; y: number; glass: number; face: number } | null {
  const c = regionStone(landOf(region));
  const { h, wx, wd, style } = houseShape(p, c, region);
  const y = ROW.sill + h * upperRow(h);
  const lit = housePieces(p, c, region).flatMap((q) => (q.pane !== undefined && q.glass && Math.abs(q.glass[2] - wd) < 0.1 && Math.abs(q.glass[1] - y) < 0.05 ? [q.glass[0]] : []));
  const row: number[] = [];
  for (let x = -wx + ROW.first; x <= wx - ROW.last; x += ROW.step) if (h > 4.6 || Math.abs(x) >= ROW.door) row.push(x);
  const x = row.filter((at) => !lit.some((l) => Math.abs(l - at) < 0.05)).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
  return x === undefined ? null : { x, y, glass: wd + glassDepth(style) + ROW.thick / 2, face: wd };
}

/** That window lit: its glass, set where the house stands, and the light it throws. `n`: which of these windows it is, so that no two hang alike. */
export function litWindow(p: Prop, region: string, n: number): { geo: THREE.BufferGeometry; spot: LightSpot } | null {
  const w = darkWindow(p, region);
  if (!w) return null;
  const seed = shutSeed(SHUT_INS.length + n, w.x < 0 ? -1 : 1); // (past those who are shut in: nobody's shape is ever behind it)
  const geo = box(SHUT_PANE.w, SHUT_PANE.h, 0.004, w.x, w.y, w.glass + PROUD, [0, 0, 0]);
  geo.setAttribute('aPane', new THREE.Float32BufferAttribute(new Array(geo.getAttribute('position').count).fill(seed), 1));
  geo.setAttribute('aPaneUv', geo.getAttribute('uv').clone());
  const [s, cs, y0] = [Math.sin(p.yaw), Math.cos(p.yaw), p.y - propDrop(p)];
  const at = (z: number): { x: number; y: number; z: number } => ({ x: p.x + w.x * cs + z * s, y: y0 + w.y, z: p.z - w.x * s + z * cs });
  return { geo: geo.rotateY(p.yaw).translate(p.x, y0, p.z), spot: { ...at(w.face + ROW.cast), kind: 'window', glass: at(w.face + ROW.out), pane: seed } };
}

export function createLaidLights(scene: THREE.Scene, g: Game, lights: WorldLights): LaidLights {
  const doors = Object.values(QUESTS)
    .flatMap((q) => q.stages.flatMap(({ goal }) => (goal.kind === 'lay' ? goal.at.flatMap((l) => (l.kind === 'door' && l.lights ? [{ thing: goal.thing, l, at: toWorld(landOf(l.region), l.at) }] : [])) : [])))
    .map((d, n) => ({ ...d, n, key: laidKey(d.thing, d.l.id), own: Symbol(d.l.id), window: undefined as { mesh: THREE.Mesh; spot: LightSpot } | null | undefined, on: false, from: null as number | null }));
  let now = 0;
  g.events.on('Laid', ({ thing, spot }) => {
    for (const d of doors) if (d.thing === thing && d.l.id === spot) d.from = now + LATE;
  });

  /** Its window, made the first time it is wanted. */
  function windowOf(d: (typeof doors)[number]): { mesh: THREE.Mesh; spot: LightSpot } | null {
    if (d.window !== undefined) return d.window;
    const door = layDoor(d.l.region, d.thing, d.l.id);
    const lit = door ? litWindow(door.house, d.l.region, d.n) : null;
    if (!lit) return (d.window = null);
    const mesh = new THREE.Mesh(lit.geo, propMaterial('pane', true));
    mesh.name = `laid-light-${d.l.id}`;
    mesh.visible = false;
    scene.add(mesh);
    return (d.window = { mesh, spot: lit.spot });
  }

  return {
    update(time) {
      now = time;
      if (!doors.length) return;
      const me = g.ecs.c.transform.get(g.player.id)?.pos;
      const told = g.overworld?.told;
      for (const d of doors) {
        const near = !!me && !!told?.has(d.key) && Math.hypot(d.at.x - me.x, d.at.z - me.z) < SHOWN && (d.from === null || time >= d.from);
        if (near === d.on) continue;
        const w = near || d.window ? windowOf(d) : null;
        d.on = near;
        if (!w) continue;
        w.mesh.visible = near;
        if (near) lights.add(d.own, [w.spot]);
        else lights.remove(d.own);
      }
    },
  };
}

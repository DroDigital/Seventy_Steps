/**
 * What is asked for before the menu (render/kindsAhead.ts) covers the world: every kind of surface that stands somewhere in it wears a program that was
 * asked for, with points that lie the same way, so that no first sight of one stops the frame (2026-12-28: a coast's, a snow field's, a lamp's shadow's did).
 */

import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { FOG_THEMES } from '../src/data/fogThemes';
import { GATE_FRAMES } from '../src/data/gateFrames';
import { REGIONS } from '../src/data/regions';
import { fogCurtain } from '../src/render/bossFog';
import { buildFigure } from '../src/render/figures';
import { createFoeLootViews } from '../src/render/foeLootViews';
import { footMesh, footOf } from '../src/render/glassGround';
import { createCoatView } from '../src/render/oils/coatView';
import { createHanging } from '../src/render/oils/hanging';
import { createSmokeFall } from '../src/render/oils/smokeFall';
import { asksOf, kindsAhead, peopleAhead } from '../src/render/kindsAhead';
import { lies, programOf, type Ask } from '../src/render/programsAhead';
import { createWorldScene, type WorldScene } from '../src/render/worldScene';
import { SIGHTS, type SightId } from '../src/data/seaSights';
import { SKYLINES } from '../src/data/skylines';
import { createPostPass } from '../src/render/postPass';
import { createRealmLook } from '../src/render/realmLook';
import { createSeaSights } from '../src/render/seaSights';
import { createSkyline } from '../src/render/skyline';
import { createGame } from '../src/systems/game';
import { keepAllFar } from './farDisk';
import { worldLayout } from '../src/world/placements';
import { regionRect } from '../src/world/worldMap';

/** One program in one place, by how the points it draws lie: only the numbers its shader reads. */
const wanted = ({ like, wears = like.material as THREE.Material, into }: Ask): string[] => {
  const source = (wears as THREE.ShaderMaterial).vertexShader ?? '';
  const numbers = lies(like).split('|').filter((x, i) => i === 0 || new RegExp(`\\b${x.split(' ')[0]}\\b`).test(`position normal uv color ${source}`));
  return into.map((place) => `${place} · ${programOf(wears)} · ${numbers.join(', ')}`);
};
const named = (a: Ask): string => {
  const m = (a.wears ?? a.like.material) as THREE.ShaderMaterial;
  return `${a.like.name || a.like.type} in ${m.name} ${Object.keys(m.defines ?? {}).join(' ')} (${Object.keys(a.like.geometry.attributes).join(' ')}) into ${a.into.join()}`;
};

const middle = (id: string): [number, number] => {
  const r = regionRect(REGIONS.find((x) => x.id === id)!);
  return [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
};
const dungeon = (id: string): [number, number] => {
  const { rect } = worldLayout().dungeons.find((d) => d.layout.def.id === id)!.layout;
  return [(rect.x0 + rect.x1) / 2, (rect.z0 + rect.z1) / 2];
};

describe('every kind of surface that stands in the world', () => {
  const asked = new Set<string>();
  const late = (root: THREE.Object3D): string[] => {
    const missing = new Map<string, string>();
    for (const a of asksOf(root)) for (const w of wanted(a)) if (!asked.has(w)) missing.set(w, named(a));
    return [...new Set(missing.values())];
  };
  /** The same of what has points of a kind of its own (a far body's are packed: no `position`), which `asksOf` passes over: each mesh as it is, before the eye. */
  const unasked = (root: THREE.Object3D): string[] => {
    const missing = new Set<string>();
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const a: Ask = { like: o as Ask['like'], into: ['world'] };
      if (wanted(a).some((w) => !asked.has(w))) missing.add(named(a));
    });
    return [...missing];
  };
  let world: WorldScene;
  beforeAll(() => {
    world = createWorldScene();
    for (const from of [asksOf(world.scene), kindsAhead(), peopleAhead()]) for (const a of from) for (const w of wanted(a)) asked.add(w);
  });

  it.each([
    ['the hub', () => middle('hub')],
    ['Arkham', () => middle('arkham')],
    ['the Dreamlands', () => middle('dreamlands')],
    ['a dungeon of masonry and water', () => dungeon('swamp_tomb')],
    ['a house of timber', () => dungeon('witch_house')],
    ['the crypt under Yaddith-Gho', () => dungeon('risen_rlyeh')],
  ] as const)('is asked for ahead: %s', (_, where) => {
    const [x, z] = where();
    world.ensureNear(x, z);
    expect(late(world.scene)).toEqual([]);
  }, 60_000);

  it('so is the mist before every horror\'s door, whatever its weather, and the dark about the foot of a glass', () => {
    for (const theme of Object.values(FOG_THEMES)) expect(late(fogCurtain({ x: 1, y: 2, z: 3, yaw: 1, width: 5, height: 4 }, theme))).toEqual([]);
    const flask = footOf(new THREE.BoxGeometry(0.2, 0.4, 0.2), -0.2, null)!;
    expect(late(footMesh([flask])!)).toEqual([]);
  });

  it('so is the light over what a foe has left, which is first seen in a fight', () => {
    const scene = new THREE.Scene();
    createFoeLootViews(scene, createGame(), { particles: { spawn: () => undefined } as never, audio: { recipe: () => undefined, sampleAt: () => undefined } as never });
    expect(scene.children.length).toBeGreaterThan(2);
    expect(late(scene)).toEqual([]);
  });

  it('so is all that lies on an oiled blade, and hangs from it, and the blade seen late (render/oils)', () => {
    const weapon = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.9, 0.004), new THREE.ShaderMaterial());
    const view = createCoatView(weapon, [-0.1, -0.4]);
    view.draw({ oil: 'moontree', there: 1, share: 1, dry: 0, from: 0, ran: 1, worn: 0, since: 9, weapon, span: [-0.1, -0.4], cutting: false }, { crept: 0, burns: 0, hangs: 0, leans: 0 }, 1);
    const all = new THREE.Group().add(...weapon.children, createHanging(view.given).mesh, createSmokeFall(view.given).mesh);
    expect(all.children).toHaveLength(5);
    all.traverse((o) => void (o.visible = true));
    expect(late(all)).toEqual([]);
  });

  it('so is the far land, and what goes upon the sea, whose bodies come as a realm is neared', async () => {
    await keepAllFar(new THREE.Texture());
    const look = createRealmLook(createPostPass(new THREE.Texture()));
    const camera = new THREE.PerspectiveCamera(58, 16 / 9);
    for (const id of Object.keys(SKYLINES)) {
      const scene = new THREE.Scene();
      const skyline = createSkyline(scene, look);
      for (let t = 0; t < 4; t += 0.1) skyline.update(camera, t, id, false);
      expect(scene.children.length, id).toBeGreaterThan(SKYLINES[id]!.bodies.length);
      expect(late(scene), id).toEqual([]);
      expect(unasked(scene), id).toEqual([]);
    }
    for (const id of Object.keys(SIGHTS) as SightId[]) {
      const scene = new THREE.Scene();
      const sights = createSeaSights(scene, { ground: () => -9, stands: () => false, spawn: () => undefined, sound: () => undefined });
      sights.call(id, 8);
      for (let t = 0; t < 1; t += 0.05) sights.update(t, { region: 'hub', camera, hidden: false, calm: true, madness: 0, overcast: 0, phase: 0.35 });
      expect(sights.now, id).toEqual([id]);
      expect(unasked(scene), id).toEqual([]);
    }
  }, 60_000);

  it('and so is every gate, those whose carvings move among them', () => {
    for (const frame of GATE_FRAMES) expect(late(buildFigure(`gate:${frame}`).root), frame).toEqual([]);
  }, 60_000);
});

import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { FAR } from '../src/data/farLooks';
import { FOGS } from '../src/data/fogs';
import { REGIONS } from '../src/data/regions';
import { FALSE_CITY, SKYLINES } from '../src/data/skylines';
import { CLOCK, FX, RENDER, SKY, WORLD } from '../src/data/tuning';
import { FAR_ORDER } from '../src/render/far/curtain';
import { farShared } from '../src/render/far/farShared';
import { farEye, farSeen } from '../src/render/far/farSight';
import { createPostPass } from '../src/render/postPass';
import { createRealmLook } from '../src/render/realmLook';
import { closingOf, farAirShare } from '../src/render/shaders/skylineFar';
import { shownElevation } from '../src/render/shaders/farPlace';
import { createSky } from '../src/render/sky';
import { bodyOrder, createSkyline, falseShown, footOf, ringFires, type Skyline } from '../src/render/skyline';
import { regionRect } from '../src/world/worldMap';
import { keepAllFar } from './farDisk';

const realmLook = () => createRealmLook(createPostPass(new THREE.Texture()));
const rectOf = (id: string) => regionRect(REGIONS.find((x) => x.id === id)!);
beforeAll(() => keepAllFar());

/** What the renderer says to each thing it has drawn. */
const draw = (scene: THREE.Scene): void => scene.traverseVisible((o) => void (o instanceof THREE.Mesh && (o.onAfterRender as () => void)()));

/** The far land of `region` as it is drawn after a while of standing at (x, z) and looking toward `yaw`. */
function lookFrom(region: string, x: number, z: number, yaw = 0, wrong = 0): { scene: THREE.Scene; skyline: Skyline; bodies: THREE.Mesh[]; camera: THREE.Camera } {
  const scene = new THREE.Scene();
  const skyline = createSkyline(scene, realmLook());
  const camera = new THREE.PerspectiveCamera(58, 16 / 9);
  camera.position.set(x, 4, z);
  camera.lookAt(x + Math.sin(yaw), 4, z + Math.cos(yaw));
  camera.updateMatrixWorld();
  skyline.wrong(wrong);
  for (let t = 0; t < 12; t += 0.1) {
    skyline.update(camera, t, region, false);
    draw(scene);
  }
  const bodies = scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.renderOrder >= FAR_ORDER.body && o.renderOrder < FAR_ORDER.sea);
  return { scene, skyline, bodies, camera };
}

describe('the far land (round 19; made over 2026-12-31: render/skyline.ts, docs/HORIZON.md)', () => {
  it('is drawn after the sky and before the world, by a depth of its own that a curtain wipes, so the world always stands in front of it', () => {
    const sky = createSky(realmLook()).mesh;
    const { scene, bodies } = lookFrom('dreamlands', 0, 4000);
    expect(bodies.length).toBe(SKYLINES.dreamlands!.bodies.length);
    for (const m of bodies) {
      const mat = m.material as THREE.ShaderMaterial;
      expect(mat.transparent).toBe(false); // a transparent is drawn after the whole world: it was painted over it
      expect(mat.blending).toBe(THREE.CustomBlending); // it still fades in, over the sky
      expect(mat.depthWrite && mat.depthTest).toBe(true); // one hides another behind it
    }
    const orders = Object.values(FAR_ORDER);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(FAR_ORDER.body).toBeGreaterThan(sky.renderOrder);
    expect(FAR_ORDER.curtain).toBeLessThan(0);
    const curtain = scene.children.find((o) => o.renderOrder === FAR_ORDER.curtain)!;
    expect(curtain.visible).toBe(true);
  });

  it('stands where it truly is, at its true size, on its sea or its ground, whole from every place it is looked at', () => {
    for (const [id, { bodies: list }] of Object.entries(SKYLINES)) {
      const r = rectOf(id);
      const biome = REGIONS.find((x) => x.id === id)!.biome;
      const { bodies } = lookFrom(id, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
      expect(bodies.length, id).toBe(list.length);
      for (const def of list) {
        if (def.stark) continue; // (it walks, and is seen by lightning alone)
        const m = bodies.find((b) => Math.abs(b.position.x - r.x0 - def.at[0]) < 1e-6 && Math.abs(b.position.z - r.z0 - def.at[1]) < 1e-6 && Math.abs(b.scale.x - (def.size ?? 1)) < 1e-6)!;
        expect(m, `${id} ${def.id}`).toBeDefined();
        expect(m.position.y).toBeCloseTo(footOf(biome) + (def.lift ?? 0), 6);
        expect(m.scale.y).toBeCloseTo((def.size ?? 1) * (def.upside ? -1 : 1), 6);
      }
    }
    expect(footOf({ sea: true, base: 12 })).toBe(WORLD.seaLevel);
  });

  it("does not vanish as one walks up to it (round 49: a town vanished inside 1.5 of its drawing distance, the Dreamlands' city by the sea among them)", () => {
    for (const id of ['hub', 'dreamlands', 'innsmouth']) {
      const r = rectOf(id);
      for (const def of SKYLINES[id]!.bodies.filter((b) => !b.stark)) for (const d of [60, 400]) {
        const { bodies } = lookFrom(id, r.x0 + def.at[0], r.z0 + def.at[1] - d);
        const m = bodies.find((b) => Math.abs(b.position.x - r.x0 - def.at[0]) < 1e-6 && Math.abs(b.position.z - r.z0 - def.at[1]) < 1e-6)!;
        expect(m.visible, `${id} ${def.id} from ${d} m`).toBe(true);
      }
    }
  });

  it('is drawn no higher than SKY.farAngle however near it is come, and grows all the while (round 117)', () => {
    const deg = (e: number): number => (e * 180) / Math.PI;
    let was = -1;
    for (let e = -0.3; e < Math.PI / 2; e += 0.01) {
      const shown = shownElevation(e);
      expect(deg(shown)).toBeLessThanOrEqual(SKY.farAngle + 1e-9); // never a wall over the sky...
      expect(shown).toBeGreaterThan(was); // ...but it grows as it is neared
      if (deg(e) <= SKY.farKnee) expect(shown).toBeCloseTo(e, 9);
      was = shown;
    }
  });

  it('what is carved turns only while no one looks at it', () => {
    const r = rectOf('dreamlands');
    const def = SKYLINES.dreamlands!.bodies.find((b) => b.id === 'carven')!;
    const [x, z] = [(r.x0 + r.x1) / 2 + 380, r.z1 - 20];
    const toward = Math.atan2(r.x0 + def.at[0] - x, r.z0 + def.at[1] - z);
    const { skyline, bodies, camera } = lookFrom('dreamlands', x, z, toward + Math.PI);
    const m = bodies.find((b) => Math.abs(b.position.x - r.x0 - def.at[0]) < 1e-6)!;
    const pose = (): number[] => [...((m.material as THREE.ShaderMaterial).uniforms.uBones!.value as Float32Array)];
    const away = pose();
    const look = (px: number, yaw: number, t: number): void => {
      camera.position.set(px, 4, z);
      camera.lookAt(px + Math.sin(yaw), 4, z + Math.cos(yaw));
      camera.updateMatrixWorld();
      skyline.update(camera, t, 'dreamlands', false);
    };
    look(x, toward, 12.1);
    expect(pose()).toEqual(away); // seen: as it stood
    for (let k = 1; k <= 20; k++) look(x - k * 30, Math.atan2(r.x0 + def.at[0] - x + k * 30, r.z0 + def.at[1] - z), 12.1 + k * 0.1);
    expect(pose()).toEqual(away); // and it is not seen to follow
    look(x - 600, toward + Math.PI, 15);
    expect(pose()).not.toEqual(away); // until the back is turned
  });

  it('a far town gives way to the real one near, and no other body does (round 117)', () => {
    for (const { bodies } of Object.values(SKYLINES)) for (const b of bodies) if (b.town) expect(b.id).toMatch(/^town_|^hamlet$/);
    for (const id of ['hub', 'arkham', 'innsmouth']) { // (and so each is drawn)
      const r = rectOf(id);
      const { bodies } = lookFrom(id, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
      for (const def of SKYLINES[id]!.bodies.filter((b) => !b.stark)) {
        const m = bodies.find((b) => b.name === def.id && Math.abs(b.position.x - r.x0 - def.at[0]) < 1e-6)!;
        expect((m.material as THREE.ShaderMaterial).uniforms.uHandoff!.value.toArray(), `${id} ${def.id}`).toEqual(def.town ? [...FAR.handoff] : [0, 0]);
      }
    }
    expect(FAR.handoff[1]).toBeLessThan(RENDER.far * 1.2);
  });

  it('a false one rises on the horizon only for a failing mind, slowly, and goes at once (round 26)', () => {
    expect(falseShown(0.3, 8)).toBe(0); // a steady mind sees none
    expect(falseShown(0.9, -1)).toBe(0);
    expect(falseShown(0.9, 3)).toBeCloseTo(0.5);
    expect(falseShown(0.9, 8)).toBe(1);
    expect(falseShown(0.9, 15)).toBe(0);
    expect(falseShown(0.7, 8)).toBeLessThan(falseShown(0.9, 8));
    const n = SKYLINES.hub!.bodies.length;
    expect(lookFrom('hub', 250, 250, 0, 0).bodies.length).toBe(n);
    const mad = lookFrom('hub', 250, 250, Math.PI, 0.95).bodies;
    expect(mad.length).toBe(n + 1);
    // ...and it stands among them by how far off it is, so that none beyond it is drawn over it
    const fake = mad.find((m) => m.name === FALSE_CITY.id && m.scale.x === FALSE_CITY.size)!;
    const others = mad.filter((m) => m !== fake);
    const beyond = others.filter((m) => Math.hypot(m.position.x - 250, m.position.z - 250) > FALSE_CITY.far && m.name !== 'strider'); // (that is drawn while it lightens alone)
    expect(beyond.length).toBeGreaterThan(0);
    for (const m of beyond) expect(m.renderOrder, m.name).toBeLessThan(fake.renderOrder); // (what stands nearer hides it by its depth, whenever it is drawn)
    expect((fake.material as THREE.ShaderMaterial).depthTest).toBe(true);
  });

  it('takes the sky\'s light after all that changes it: what the night\'s end, a storm or the lightning made of it, in the same frame', () => {
    const scene = new THREE.Scene();
    const sky = { ...Object.fromEntries(['uHorizon', 'uZenith', 'uMoonColor', 'uFogColor', 'uHourGlow', 'uHourDawn'].map((k) => [k, { value: new THREE.Vector3(0.1, 0.1, 0.1) }])), uSkyMid: { value: new THREE.Vector4(0.1, 0.1, 0.1, 0.3) }, uSide: { value: new THREE.Vector4() }, uSideShape: { value: new THREE.Vector2(6, 2) }, uMoonDir: { value: new THREE.Vector3(0, 0.6, 0.8) }, uHaze: { value: 1 }, uHour: { value: new THREE.Vector4() }, uFlash: { value: 0 }, uOver: { value: 0 } } as Record<string, THREE.IUniform>;
    const skyline = createSkyline(scene, realmLook(), sky);
    const camera = new THREE.PerspectiveCamera(58, 16 / 9);
    skyline.update(camera, 1, null, false);
    (sky.uHorizon!.value as THREE.Vector3).set(0.7, 0.2, 0.3);
    (sky.uSide!.value as THREE.Vector4).set(3, 1, 0.4, 2);
    sky.uFlash!.value = 0.8;
    skyline.shade({} as THREE.WebGLRenderer);
    expect(farShared.uHorizon.value.x).toBeCloseTo(0.7, 5);
    expect(farShared.uSide.value.toArray(), 'and the light that lies along one side of it').toEqual([3, 1, 0.4, 2]);
    expect(farShared.uFlash.value).toBeCloseTo(0.8, 5);
    const main = readFileSync(new URL('../src/main.ts', import.meta.url).pathname, 'utf8');
    expect(main.indexOf('skyline.shade(')).toBeGreaterThan(main.indexOf('life.update(camera')); // (the overcast, the eclipse and the lightning are laid on the sky there: render/worldLife.ts)
  });

  it('is not drawn behind the eye, and is as soon as the eye turns to it or to the water it stands in', () => {
    const r = rectOf('hub');
    const [x, z] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
    for (const def of SKYLINES.hub!.bodies.filter((b) => !b.stark)) {
      const toward = Math.atan2(r.x0 + def.at[0] - x, r.z0 + def.at[1] - z);
      const at = (bodies: THREE.Mesh[]): THREE.Mesh => bodies.find((b) => b.name === def.id && Math.abs(b.position.x - r.x0 - def.at[0]) < 1e-6)!;
      expect(at(lookFrom('hub', x, z, toward).bodies).visible, def.id).toBe(true);
    }
    const all = lookFrom('hub', x, z, 0.3);
    const seen = (b: readonly THREE.Mesh[]): number => b.filter((m) => m.visible).length;
    expect(seen(all.bodies)).toBeLessThan(all.bodies.length);
    const eye = farEye(all.camera, { at: new THREE.Vector3(), ahead: new THREE.Vector3(), half: 1 });
    const ball = (deg: number, up: number): THREE.Sphere => new THREE.Sphere(new THREE.Vector3(x + Math.sin(0.3 + (deg * Math.PI) / 180) * 900, 4 + up, z + Math.cos(0.3 + (deg * Math.PI) / 180) * 900), 20);
    const still = new THREE.Matrix4();
    expect([0, 40, 90, 180].map((deg) => farSeen(eye, ball(deg, 0), still))).toEqual([true, true, false, false]);
    expect(farSeen(eye, ball(0, 3000), still)).toBe(true); // (so high it would be out of the picture, were it not drawn lower than it stands)
  });

  it('what has come while nothing was drawn (a journey\'s dark) is drawn once wherever it stands, so that the first turn of the head does not stop for it', () => {
    const r = rectOf('hub');
    const scene = new THREE.Scene();
    const skyline = createSkyline(scene, realmLook());
    const camera = new THREE.PerspectiveCamera(58, 16 / 9);
    camera.position.set((r.x0 + r.x1) / 2, 4, (r.z0 + r.z1) / 2);
    camera.updateMatrixWorld();
    const bodies = (): THREE.Mesh[] => scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && SKYLINES.hub!.bodies.some((b) => b.id === o.name));
    for (let k = 0; k < 20; k++) skyline.update(camera, 5, 'hub', false); // (the clock stands still)
    expect(bodies().length).toBe(SKYLINES.hub!.bodies.length);
    expect(bodies().every((m) => m.visible)).toBe(true);
    draw(scene);
    skyline.update(camera, 5, 'hub', false);
    expect(bodies().some((m) => !m.visible)).toBe(true);
  });

  it('stands whole at a journey\'s end, also where the leap is seen a frame before the realm is told', () => {
    const [from, to] = [rectOf('hub'), rectOf('dreamlands')];
    for (const late of [0, 1, 2]) {
      const scene = new THREE.Scene();
      const skyline = createSkyline(scene, realmLook());
      const camera = new THREE.PerspectiveCamera(58, 16 / 9);
      const stand = (r: typeof from): void => {
        camera.position.set((r.x0 + r.x1) / 2, 4, (r.z0 + r.z1) / 2);
        camera.updateMatrixWorld();
      };
      stand(from);
      for (let t = 0; t < 12; t += 0.1) skyline.update(camera, t, 'hub', false);
      stand(to);
      for (let k = 0; k < late; k++) skyline.update(camera, 12, 'hub', false);
      for (let k = 0; k < 30; k++) skyline.update(camera, 12 + 1 / 60, 'dreamlands', false);
      for (const def of SKYLINES.dreamlands!.bodies) {
        const m = scene.children.find((o) => o.name === def.id) as THREE.Mesh;
        expect((m.material as THREE.ShaderMaterial).uniforms.uAlpha!.value, `${def.id}, ${late} frames late`).toBeGreaterThan(0.95 * (1 - (def.veiled ?? 0)));
      }
      for (const def of SKYLINES.hub!.bodies) expect((scene.children.find((o) => o.name === def.id) as THREE.Mesh).visible, def.id).toBe(false);
    }
  });

  it('gives the card its memory back when it is well behind, and stands again as it was when one comes back to it', () => {
    const scene = new THREE.Scene();
    const skyline = createSkyline(scene, realmLook());
    const camera = new THREE.PerspectiveCamera(58, 16 / 9);
    const bodies = (): THREE.Mesh[] => scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh && o.visible && o.renderOrder >= FAR_ORDER.body && o.renderOrder < FAR_ORDER.sea);
    let t = 0;
    const stand = (region: string, seconds: number): void => {
      const r = rectOf(region);
      camera.position.set((r.x0 + r.x1) / 2, 30, (r.z0 + r.z1) / 2);
      camera.updateMatrixWorld();
      for (let i = 0; i < seconds * 10; i++) {
        skyline.update(camera, (t += 0.1), region, false);
        draw(scene);
      }
    };
    const given = new Set<string>();
    stand('rlyeh', 12);
    const were = bodies().length;
    for (const m of scene.children) if (m instanceof THREE.Mesh && m.renderOrder >= FAR_ORDER.body && m.renderOrder < FAR_ORDER.sea) m.geometry.addEventListener('dispose', () => given.add(m.uuid));
    stand('rlyeh', 3);
    expect(given.size, 'nothing of it while one is there').toBe(0);
    stand('dreamlands', 20);
    expect(given.size).toBeGreaterThan(0);
    expect(skyline.stands('rlyeh')).toBe(false);
    stand('rlyeh', 12);
    expect(skyline.stands('rlyeh')).toBe(true);
    expect(bodies().length).toBe(were);
  });

  it('what is seen through, and the ground itself, throw no shadow on it', () => {
    for (const [realm, those] of [['spheres', 0], ['kn_yan', SKYLINES.kn_yan!.bodies.filter((b) => !b.flat && !b.roof).length]] as const) {
      const r = rectOf(realm);
      const { skyline } = lookFrom(realm, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2);
      let cast = 0;
      const renderer = { getRenderTarget: () => null, setRenderTarget: () => undefined, render: (s: THREE.Scene) => void (cast = s.children.length) } as unknown as THREE.WebGLRenderer;
      farShared.uKey.value.set(0.5, 0.6, 0.3);
      skyline.shade(renderer);
      expect(cast, realm).toBe(those);
    }
  });

  it('the nearest is drawn first, so that what it hides costs nothing; but after all those come the ones something shows through, farthest first', () => {
    for (const [region, x, z] of [['hub', 250, -14], ['spheres', 256, 480]] as const) {
      const r = rectOf(region);
      const { bodies, camera } = lookFrom(region, r.x0 + x, r.z0 + z);
      const far = (m: THREE.Mesh): number => Math.hypot(m.position.x - camera.position.x, m.position.z - camera.position.z);
      const defOf = (m: THREE.Mesh) => SKYLINES[region]!.bodies.find((b) => b.id === m.name)!;
      const through = (m: THREE.Mesh): boolean => !!defOf(m).film || !!defOf(m).stark;
      const order = bodies.filter((m) => m.visible && !defOf(m).town).sort((a, b) => a.renderOrder - b.renderOrder); // (a town is one or the other, by how near it is)
      const [whole, clear] = [order.filter((m) => !through(m)), order.filter(through)];
      for (const m of clear) for (const w of whole) expect(m.renderOrder, `${m.name} after ${w.name}`).toBeGreaterThan(w.renderOrder);
      for (let i = 1; i < whole.length; i++) expect(far(whole[i]!)).toBeGreaterThanOrEqual(far(whole[i - 1]!));
      for (let i = 1; i < clear.length; i++) expect(far(clear[i]!)).toBeLessThanOrEqual(far(clear[i - 1]!));
    }
    for (const d of [0, 100, 1000, 9000]) for (const whole of [true, false]) expect(bodyOrder(d, whole)).toBeLessThan(FAR_ORDER.sea);
  });

  it('what only the lightning shows is not drawn without it', () => {
    const stark = Object.entries(SKYLINES).flatMap(([id, s]) => s.bodies.filter((b) => b.stark).map((b) => [id, b] as const));
    expect(stark.length).toBeGreaterThan(0);
    for (const [id, def] of stark) {
      const r = rectOf(id);
      const [x, z] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
      const { bodies } = lookFrom(id, x, z, Math.atan2(r.x0 + def.at[0] - x, r.z0 + def.at[1] - z));
      expect(bodies.find((b) => b.name === def.id)!.visible).toBe(false);
    }
  });

  it('there are fires in the rings on Dunwich\'s hills some nights and not others, from the deep of the night until the grey; and none in Vermont', () => {
    const night = CLOCK.night;
    const high = Array.from({ length: 60 }, (_, k) => ringFires(night * (k + 1 - CLOCK.start + 0.5)));
    const lit = high.filter((h) => h === 1).length;
    expect(high.every((h) => h === 0 || h === 1)).toBe(true);
    expect(lit).toBeGreaterThan(15);
    expect(lit).toBeLessThan(45);
    const k = high.indexOf(1);
    expect(ringFires(night * (k + 1 - CLOCK.start + 0.05))).toBe(0);
    expect(ringFires(night * (k + 1 - CLOCK.start + 0.95))).toBe(0);
    for (let t = 0; t < night * 4; t += 1) expect(Math.abs(ringFires(t + 1) - ringFires(t))).toBeLessThan(0.06);
    const hills = (realm: string) => SKYLINES[realm]!.bodies.find((b) => b.id === 'hills_dunwich')!;
    expect([hills('dunwich').fires, hills('vermont').fires]).toEqual([true, undefined]);
  });

  it('is never clearer than the near haze leaves the land at the world\'s edge, and recedes as the fog closes on a failing mind (2026-11-25)', () => {
    // (asked: "something is wrong with the viewing distances": a range 1 km off was as clear as the land 100 m off, crisper than the fogged land before it)
    const [lucid, mad] = FX.fogFar;
    for (const [id, f] of Object.entries(FOGS)) {
      const edge = 1 - Math.exp(-f.haze * RENDER.far); // the near haze over all the land the world draws
      let was = 0;
      for (const d of [RENDER.far, 400, 800, 1500, 3000]) {
        const k = farAirShare(d, 0, f.haze, lucid);
        expect(k, `${id} ${d} m`).toBeGreaterThanOrEqual(edge);
        expect(k, `${id} ${d} m`).toBeGreaterThanOrEqual(was); // and hazier the farther
        expect(k, `${id} ${d} m: never wholly gone`).toBeLessThanOrEqual(FAR.most);
        was = k;
      }
      expect(farAirShare(800, 200, f.haze, mad), id).toBeGreaterThan(farAirShare(800, 200, f.haze, lucid) + 0.15); // the far land recedes as the near closes in
      expect(farAirShare(800, 200, f.haze, mad, 0), `${id}: no fog, no closing`).toBeCloseTo(farAirShare(800, 200, f.haze, lucid), 9);
    }
    expect(closingOf(lucid, 1)).toBe(1);
  });
});

describe('where it stands (data/skylines.ts)', () => {
  it("every realm of the waking world sees its neighbours' towns on the horizon, with their windows lit", () => {
    for (const id of ['hub', 'arkham', 'dunwich', 'innsmouth', 'providence', 'vermont']) expect(SKYLINES[id]?.bodies.some((b) => (b.town || b.id === 'kingsport_head') && b.glow), id).toBe(true); // (Innsmouth's is Kingsport, under its Head)
  });

  it('puts every body beyond the reach of the streamed chunks from the middle of its realm, so there is always something to walk toward', () => {
    for (const [id, { bodies }] of Object.entries(SKYLINES)) {
      const r = rectOf(id);
      const [cx, cz] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
      for (const b of bodies) if (!b.town && !b.lift) expect(Math.hypot(r.x0 + b.at[0] - cx, r.z0 + b.at[1] - cz), `${id} ${b.id}`).toBeGreaterThan(RENDER.far * 1.05);
    }
  });

  it('and tells what sails where it may not (`blocks`)', () => {
    const r = rectOf('hub');
    const { skyline } = lookFrom('hub', 250, 0);
    const light = SKYLINES.hub!.bodies.find((b) => b.id === 'lighthouse')!;
    expect(skyline.blocks('hub', r.x0 + light.at[0], r.z0 + light.at[1], 0)).toBe(true);
    expect(skyline.blocks('hub', r.x0 + light.at[0] + 400, r.z0 + light.at[1] - 200, 10)).toBe(false);
  });

  it('what shifts in R\'lyeh is never seen to: it stands still while it is looked at, and is not as it was after one has looked away', () => {
    const r = rectOf('rlyeh');
    const scene = new THREE.Scene();
    const skyline = createSkyline(scene, realmLook());
    const camera = new THREE.PerspectiveCamera(58, 16 / 9);
    const look = (yaw: number, from: number, to: number): void => {
      camera.position.set(r.x0 + 330, 4, r.z0 + 500);
      camera.lookAt(camera.position.x + Math.sin(yaw), 4, camera.position.z + Math.cos(yaw));
      camera.updateMatrixWorld();
      for (let t = from; t < to; t += 0.1) skyline.update(camera, t, 'rlyeh', false);
    };
    look(0, 0, 6);
    const city = scene.children.find((o) => o.name === 'rlyeh')!;
    const [was, place] = [city.rotation.toArray().slice(0, 3) as number[], city.position.clone()];
    look(0, 6, 30);
    expect(city.rotation.toArray().slice(0, 3)).toEqual(was);
    look(Math.PI, 30, 34);
    const now = city.rotation.toArray().slice(0, 3) as number[];
    expect(now).not.toEqual(was);
    expect(Math.max(...now.map((a, i) => Math.abs(a - was[i]!)))).toBeLessThan((2 * 7.5 * Math.PI) / 180); // (a hand's breadth, no more)
    look(0, 34, 50);
    expect(city.rotation.toArray().slice(0, 3)).toEqual(now);
    expect(city.position.equals(place)).toBe(true);
  });
});

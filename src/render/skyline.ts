/**
 * The far land (playtest round 12; made over 2026-12-31: docs/HORIZON.md; data/skylines.ts): Kadath's castle and the carven mountains before it, the
 * Mountains of Madness, R'lyeh's citadel, the neighbouring towns of the waking world, the great ones that stand in its seas. Each is a solid
 * body (render/far/farLibrary.ts) where it truly stands, past the world's far plane, lit by its moon (far/farKey.ts) and shadowed by its neighbours
 * (far/farShadow.ts), in the air of its realm (shaders/farBody.ts). They are drawn after the sky and before the world, with a depth of their own
 * that a curtain wipes when they are done (far/curtain.ts), so the real world covers them wherever it stands. Each realm's fade in as it is
 * entered; a dungeon's walls hide them. The great ones move (far/farPose.ts, data/farMotion.ts), and what is carved moves only while no one looks.
 * A failing mind sees a city where there is none (`wrong`). Render only.
 */

import * as THREE from 'three';
import { FAR, farMistOf } from '../data/farLooks';
import { FAR_MOTION, type FarMotion } from '../data/farMotion';
import { FOGS } from '../data/fogs';
import { RING_FIRES, WINK } from '../data/horizonLife';
import { getRegion } from '../data/regions';
import { FALSE_CITY, GLOWS, SKYLINES, type FarBody } from '../data/skylines';
import { LIGHT, SKY, WORLD } from '../data/tuning';
import { nightOf, phaseOf } from '../systems/clock';
import { rectDistance, regionRect, type Rect } from '../world/worldMap';
import { createArrival } from './arrival';
import { FAR_ORDER, createCurtain } from './far/curtain';
import { FAR_NERVES, farBodyMesh, farCaster, type FarLit } from './far/farBodyMesh';
import { domeLight, lampLight, type FarLight } from './far/farLights';
import { farShape, fetchFar, type FarShape } from './far/farLibrary';
import { carried, farPose, type Look } from './far/farPose';
import { farKey } from './far/farKey';
import { createFarShadow } from './far/farShadow';
import { farEye, farSeen, type FarEye } from './far/farSight';
import { FAR_SEA, farShared, takeSky } from './far/farShared';
import { farVeil, type FarVeil } from './far/farVeils';
import { domeStrength, lampsOn } from './horizonGlow';
import type { RealmLook } from './realmLook';
import { worldUniforms } from './worldMaterial';


const STILL: FarMotion = { sways: [] };
const STIR = 1.2; // seconds between two looks of the moon at what moves
const SHIFT = 2.5; // seconds out of the picture before what shifts has shifted
const FRESH = 1.5; // seconds after a journey in which what comes of a realm stands there at once
const AHEAD = 150; // metres from a realm's border at which its far land is sent for...
const BEHIND = 600; // ...and at which the graphics card has its memory of it back
/** A globe is seen through, and the ground has nothing under it: neither is drawn into the map of the moon's shadows. */
const throwsShadow = (f: Far): boolean => !f.def.film && !f.def.flat;
const SHADED = 1.5; // seconds the moon's shadows take to come over a realm's far land

interface Far {
  def: FarBody;
  mesh: THREE.Mesh;
  cast: THREE.Mesh;
  shape: FarShape;
  shown: number; // 0..1: how far it has come into the picture...
  alpha: { value: number }; // ...and how much of it is drawn, at the ends of its walk too
  pose: Float32Array | null;
  stirs: boolean; // whether it ever moves while it is looked at
  asleep: boolean; // it is far behind: the card holds nothing of it (it is woken as it was first stood: one a frame)
  sent: boolean; // truly drawn once, so the card has it (not merely let be seen: under a journey's veil nothing is drawn until the warm-up)
  look: Look;
  motion: FarMotion;
  home: THREE.Vector3;
  yaw: number;
  reach: number; // metres from its middle to its farthest part
  u: Record<string, THREE.IUniform>;
  dome?: FarLight;
  lamps: { light: FarLight; at: readonly [number, number, number]; bone: number }[];
  unseen: number; // seconds it has been out of the picture
  fires: boolean; // the rings on its hills, where fires are some nights
}

interface Realm { id: string; rect: Rect; foot: number; middle: readonly [number, number]; fars: (Far | null)[]; veils: FarVeil[]; alpha: { value: number }; drift: THREE.Vector4; light: FarLit; fresh: number }

export interface Skyline {
  update(camera: THREE.Camera, time: number, region: string | null, enclosed: boolean): void;
  /** Takes the sky's light as it is now, and draws the moon's map of the far land when it must be (after `update` and all that changes the sky, before the frame). */
  shade(renderer: THREE.WebGLRenderer): void;
  /** How wrong the mind is, 0..1 (round 26): past 0.55, now and then, something stands on the horizon where nothing does, and is gone when looked for. */
  wrong(amount: number): void;
  /** What the air does to the far land (round 80): how closed in the sky is, 0..1 (the glow lies on the cloud; round 117: the far air thickens), and how far the mind has gone, 0..1 (the windows flicker). Set before `update`. */
  air(overcast: number, nerves: number): void;
  /** Whether all a realm shows has come. */
  stands(region: string): boolean;
  /** Sends for all of it: kept when it has come, or cannot, or `most` seconds have gone. */
  ready(region: string, most: number): Promise<void>;
  /** Whether anything of a realm's far land stands within `within` metres of a place (what sails keeps clear of it: render/seaSights.ts). */
  blocks(region: string, x: number, z: number, within: number): boolean;
}

/** How much of the false landmark shows at `amount` of madness `since` seconds into its turn (it comes up slowly and goes at once). */
export const falseShown = (amount: number, since: number): number => Math.max(0, Math.min(1, (amount - 0.55) / 0.3)) * (since < 0 ? 0 : since < 6 ? since / 6 : since < 14 ? 1 : 0);

/** How high the fires burn in the rings on the hills at `seconds` of play: some nights, and then from the deep of it until the grey (0: none; docs/HORIZON.md). Pure. */
export function ringFires(seconds: number): number {
  const night = nightOf(seconds);
  const roll = Math.sin(Math.floor(night) * 127.1 + 3.7) * 43758.5453;
  if (roll - Math.floor(roll) > RING_FIRES.nights) return 0;
  const [from, to] = RING_FIRES.hours;
  const phase = night - Math.floor(night);
  return Math.max(0, Math.min(1, (phase - from) / RING_FIRES.catching, (to - phase) / RING_FIRES.catching));
}

/** The colour halfway up a plain sky, which has only the horizon's and the zenith's. */
const midOf = (a: readonly number[], b: readonly number[]): [number, number, number] => [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2, (a[2]! + b[2]!) / 2];

/** The sky's uniforms for a skyline made without a sky (the tests): its own, set from the realm's look each frame. */
function ownSky(look: RealmLook): Record<string, THREE.IUniform> {
  const v3 = (c: readonly number[]): { value: THREE.Vector3 } => ({ value: new THREE.Vector3(c[0], c[1], c[2]) });
  return { uHorizon: v3(look.now.horizon), uZenith: v3(look.now.zenith), uSkyMid: { value: new THREE.Vector4(...midOf(look.now.horizon, look.now.zenith), 0.3) }, uSide: { value: new THREE.Vector4() }, uSideShape: { value: new THREE.Vector2(6, 2) }, uMoonColor: v3(look.now.moonColor), uMoonDir: { value: new THREE.Vector3(...LIGHT.nightMoonDir).normalize() }, uHaze: { value: 1 }, uFogColor: v3(look.now.haze), uHour: { value: new THREE.Vector4() }, uHourGlow: v3([0, 0, 0]), uHourDawn: v3([0, 0, 0]), uFlash: { value: 0 }, uOver: { value: 0 } };
}

/** The height the far land of a region stands at: its sea's, or a little under its own ground. */
export const footOf = (biome: { sea: boolean; base: number }): number => (biome.sea ? WORLD.seaLevel : biome.base - 2);

/** When a far body `d` metres off is drawn among the others: those that hide all that is behind them first, the nearest before the rest, so that what they hide costs nothing; then those that something shows through (part faded, a globe), the farthest first. */
export const bodyOrder = (d: number, whole: boolean): number => FAR_ORDER.body + (whole ? (18 * d) / (d + 1000) : 20 + Math.min(28, 28000 / (d + 1000)));

export function createSkyline(scene: THREE.Scene, look: RealmLook, skyUniforms?: Record<string, THREE.IUniform>): Skyline {
  const own = skyUniforms ? null : ownSky(look);
  const sky = own ?? skyUniforms!;
  const shadow = createFarShadow();
  const { uAir: air, uWink: wink } = farShared;
  const cast = new THREE.Scene();
  cast.matrixAutoUpdate = false;
  const curtain = createCurtain();
  curtain.visible = false;
  scene.add(curtain);

  /** The body `def`, as `region` sees it, standing nowhere yet. */
  function bodyOf(region: string, foot: number, mist: { value: THREE.Vector4 }, def: FarBody, shape: FarShape, light?: FarLit): Omit<Far, 'home' | 'yaw'> {
    const alpha = { value: 0 };
    const { mesh, u, pose, cast: seen } = farBodyMesh(region, foot, mist, def, shape, alpha, light);
    const cast = farCaster(shape, seen);
    const motion = FAR_MOTION[def.id] ?? STILL;
    return { def, mesh, cast, shape, shown: 0, alpha, pose, stirs: motion.sways.length > 0 || (!!motion.gaze && !motion.gaze.unseen), asleep: false, sent: false, look: { yaw: 0, nod: 0 }, motion, reach: shape.geometry.boundingSphere!.radius * (def.size ?? 1), u, lamps: [], unseen: 0, fires: shape.model.marks.some((m) => m.name === 'fire') };
  }

  const realms = new Map<string, Realm>();
  for (const [id, { bodies, clouds }] of Object.entries(SKYLINES)) {
    const region = getRegion(id);
    if (!region) continue;
    const rc = regionRect(region);
    const foot = footOf(region.biome);
    const middle = [(rc.x0 + rc.x1) / 2, (rc.z0 + rc.z1) / 2] as const;
    const alpha = { value: 0 };
    const wind = FOGS[id]?.wind ?? [0, 0];
    const veils = clouds.map((c) => farVeil(c, [rc.x0 + c.at[0], foot + c.lift, rc.z0 + c.at[1]], middle, wind, foot, alpha));
    for (const v of veils) scene.add(v.mesh);
    const { thick, rise } = farMistOf(id);
    const light: FarLit = { uKey: { value: new THREE.Vector3(0, 1, 0) }, uFarShadow: { value: new THREE.Vector2(0, farShared.uFarShadow.value.y) } };
    realms.set(id, { id, rect: rc, foot, middle, fars: bodies.map(() => null), veils, alpha, drift: new THREE.Vector4(thick, rise, 0, 0), light, fresh: 0 });
  }

  /** Stands what has come of a realm's far land where it is: one body of it a frame, for the card has each to take; all of it, where it is come to by a journey. */
  function raise(realm: Realm): void {
    const rc = realm.rect;
    const fresh = realm.fresh > 0;
    SKYLINES[realm.id]!.bodies.some((def, i) => {
      const was = realm.fars[i];
      if (was?.asleep) {
        was.asleep = false;
        if (fresh) was.shown = 1 - (def.veiled ?? 0);
        if (shown === realm) shown = null;
        return !fresh;
      }
      if (was) return false;
      const shape = farShape(def.id);
      if (!shape) return false;
      const b = bodyOf(realm.id, realm.foot, { value: realm.drift }, def, shape, realm.light);
      const home = new THREE.Vector3(rc.x0 + def.at[0], realm.foot + (def.lift ?? 0), rc.z0 + def.at[1]);
      const yaw = Math.atan2(realm.middle[0] - home.x, realm.middle[1] - home.z) + ((def.turn ?? 0) * Math.PI) / 180;
      const size = def.size ?? 1;
      for (const m of [b.mesh, b.cast]) {
        m.position.copy(home);
        m.rotation.y = yaw;
        m.scale.set(size, def.upside ? -size : size, size);
        m.updateMatrixWorld(true);
      }
      const far: Far = { ...b, home, yaw };
      far.mesh.onAfterRender = () => void (far.sent = true);
      const [x0, y0, , x1, y1] = shape.model.box;
      if (def.dome) far.dome = domeLight(GLOWS[def.glow ?? 'amber'], (x1 - x0) * size * (def.spread ?? 1), (y1 - Math.max(y0, 0)) * size, b.alpha);
      const marks = shape.model.marks.filter((k) => k.name === 'lamp');
      far.lamps = lampsOn(realm.id, def.id).flatMap((l, k) => (marks[k] ? [{ light: lampLight(l, b.alpha), at: marks[k]!.at, bone: marks[k]!.bone }] : []));
      scene.add(far.mesh, ...(far.dome ? [far.dome.mesh] : []), ...far.lamps.map((l) => l.light.mesh));
      if (fresh) far.shown = 1 - (def.veiled ?? 0);
      realm.fars[i] = far;
      if (shown === realm) shown = null; // (the moon looks again)
      return !fresh;
    });
  }

  /** Gives the card back what it holds of a realm's far land that is well behind, but for what a nearer one wears too: fifteen great pictures are a third of a gigabyte. They are kept here, and sent again as they are drawn again. */
  function letGo(realm: Realm): void {
    const worn = new Set([...realms.values()].filter((r) => r !== realm).flatMap((r) => r.fars.flatMap((f) => (f && !f.asleep ? [f.shape.geometry, f.shape.page] : []))));
    for (const f of realm.fars) {
      if (!f) continue;
      [f.asleep, f.sent] = [true, false];
      if (!worn.has(f.shape.geometry)) f.shape.geometry.dispose();
      if (f.shape.page && !worn.has(f.shape.page)) f.shape.page.dispose();
    }
    if (shown === realm) shown = null;
  }

  const [cam, was, to, spot] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const eye: FarEye = { at: cam, ahead: new THREE.Vector3(), half: 1 };
  let last = -1;
  let overcast = 0;
  let shown: Realm | null = null; // whose far land the moon's map holds
  let stirred = false;
  let lastStir = -Infinity;
  let lastAhead = -Infinity;
  const arrived = createArrival();
  let lastRegion: string | null = null;
  const [about, box] = [new THREE.Box3(), new THREE.Box3()];
  let mapped: Realm | null = null; // whose the map was when it was last begun
  let [turning, passed, flash] = [1, 0, 0]; // the share of a change this frame makes, its seconds, and how the sky flashed in the last
  // The false landmark: a city where there is none, risen for a while at a bearing of its own.
  let fake: ReturnType<typeof bodyOf> | null = null;
  const fakeMist = { value: new THREE.Vector4(0.8, 60, 0, 0) };
  let [madness, turnAt, bearing] = [0, -Infinity, 0];

  /** Moves it as it moves, and says how much of it is there, at this place of its walk. */
  function move(f: Far, time: number, dt: number, seen: boolean): number {
    const lean = (): number => ((Math.random() * 2 - 1) * f.def.shifts! * Math.PI) / 180;
    const g = f.motion.gaze;
    let turned = false;
    if (g) {
      to.subVectors(cam, f.home);
      let want = ((Math.atan2(to.x, to.z) - f.yaw) * 180) / Math.PI;
      want -= Math.round(want / 360) * 360;
      const yaw = Math.max(-g.most, Math.min(g.most, want));
      if (g.unseen) {
        if (!seen && Math.abs(yaw - f.look.yaw) > 1) {
          [f.look.yaw, f.look.nod] = [yaw, 1];
          turned = true;
          shown = null; // (the moon looks again)
        }
      } else {
        const step = g.pace * dt;
        f.look.yaw += Math.max(-step, Math.min(step, yaw - f.look.yaw));
        f.look.nod += Math.max(-step / 40, Math.min(step / 40, 1 - f.look.nod));
      }
    }
    if (f.def.shifts) { // "a second glance shewed concavity after the first shewed convexity": it is never seen to move, and it is not as it was
      f.unseen = seen ? 0 : f.unseen + dt;
      if (f.unseen > SHIFT && f.unseen - dt <= SHIFT) {
        for (const m of [f.mesh, f.cast]) {
          m.rotation.set(0.25 * lean(), f.yaw + lean(), 0.35 * lean());
          m.updateMatrixWorld(true);
        }
        shown = null; // (the moon looks again)
      }
    }
    if (f.pose && (seen || turned)) farPose(f.shape.model.bones, f.motion, time + f.home.x * 0.037, f.look, f.pose); // (each of them in its own time)
    const w = f.motion.walk;
    if (!w) return 1;
    { // it goes along, to its own left, and is come back to its beginning only where the mist has it
      const along = ((time * w.pace) % w.span) - w.span / 2;
      for (const m of [f.mesh, f.cast]) {
        m.position.set(f.home.x + Math.cos(f.yaw) * along, f.home.y, f.home.z - Math.sin(f.yaw) * along);
        m.updateMatrixWorld(true);
      }
      return Math.max(0, Math.min(1, (w.span / 2 - Math.abs(along)) / 80));
    }
  }

  /** A way to look in which nothing of the realm stands as far to either side as the false city is broad: any, where there is none. */
  function clearWay(region: string | null): number {
    const fars = (region && realms.get(region)?.fars) || [];
    const broad = (farShape(FALSE_CITY.id)?.geometry.boundingSphere!.radius ?? 400) * FALSE_CITY.size;
    let way = 0;
    for (let k = 0; k < 24; k++) {
      way = Math.random() * Math.PI * 2;
      const clear = fars.every((f) => {
        if (!f || f.def.stark) return true;
        const [x, z] = [f.home.x - cam.x, f.home.z - cam.z];
        const off = Math.abs(Math.atan2(Math.sin(Math.atan2(x, z) - way), Math.cos(Math.atan2(x, z) - way)));
        return off > Math.atan(broad / FALSE_CITY.far) + Math.atan(f.reach / Math.max(1, Math.hypot(x, z)));
      });
      if (clear) break;
    }
    return way;
  }

  return {
    stands: (region) => realms.get(region)?.fars.every((f) => f && !f.asleep) ?? true,
    ready(region, most) {
      const bodies = SKYLINES[region]?.bodies;
      return bodies ? Promise.race([fetchFar(bodies.map((b) => b.id)), new Promise<void>((done) => setTimeout(done, most * 1000))]) : Promise.resolve();
    },
    blocks: (region, x, z, within) => realms.get(region)?.fars.some((f) => {
      if (!f || f.def.lift) return false;
      const [x0, , z0, x1, , z1] = f.shape.model.box;
      const size = f.def.size ?? 1;
      const [dx, dz] = [(x - f.home.x) / size, (z - f.home.z) / size];
      const [s, c] = [Math.sin(f.yaw), Math.cos(f.yaw)];
      const [lx, lz] = [dx * c - dz * s, dx * s + dz * c]; // in its own bearings
      const room = within / size;
      return lx > x0 - room && lx < x1 + room && lz > z0 - room && lz < z1 + room;
    }) ?? false,
    wrong(amount) {
      madness = amount;
    },
    air(closed, mind) {
      overcast = closed;
      FAR_NERVES.value = mind * WINK.nerves;
    },
    update(camera, time, region, enclosed) {
      wink.value = time;
      const dt = last < 0 ? 1 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      was.copy(cam);
      farEye(camera, eye);
      const jumped = arrived(time, region, was.distanceToSquared(cam) > SKY.jump * SKY.jump);
      const crossed = region !== lastRegion;
      lastRegion = region;
      const k = jumped ? 1 : Math.min(1, dt / SKY.fade); // (a journey: that land's far hills stand there as it is first seen)
      [turning, passed, flash] = [k, dt, sky.uFlash!.value as number];
      if (own) {
        own.uHorizon!.value.set(...look.now.horizon);
        own.uZenith!.value.set(...look.now.zenith);
        own.uSkyMid!.value.set(...midOf(look.now.horizon, look.now.zenith), 0.3);
        own.uFogColor!.value.set(...look.now.haze);
      }
      const fog = region ? FOGS[region] : undefined;
      air.value.x += ((fog?.haze ?? 0.0035) * FAR.air - air.value.x) * k;
      air.value.w = overcast;
      let any = false;
      if (jumped || crossed || time - lastAhead > 1 || time < lastAhead) { // what stands over the next border is sent for before it is crossed; and at a journey's end at once, while it is dark
        lastAhead = time;
        for (const realm of realms.values()) if (realm.id === region || (!enclosed && rectDistance(realm.rect, cam.x, cam.z) < AHEAD)) void fetchFar(SKYLINES[realm.id]!.bodies.map((b) => b.id));
        for (const realm of realms.values()) if (realm.id !== region && realm.alpha.value < 0.01 && rectDistance(realm.rect, cam.x, cam.z) > BEHIND && realm.fars.some((f) => f && !f.asleep) && realm.fars.every((f) => !f || f.shown < 0.01)) letGo(realm);
      }
      for (const realm of realms.values()) {
        const here = !enclosed && realm.id === region;
        realm.fresh = jumped && realm.id === region ? FRESH : Math.max(0, realm.fresh - dt);
        realm.alpha.value += ((here ? 1 : 0) - realm.alpha.value) * k;
        if (realm.id === region) {
          raise(realm);
          const wind = fog?.wind ?? [0, 0];
          realm.drift.z -= wind[0] * dt * 3;
          realm.drift.w -= wind[1] * dt * 3;
        }
        const veiled = realm.alpha.value > 0.01;
        for (const v of realm.veils) v.mesh.visible = veiled;
        any ||= veiled && realm.veils.length > 0;
        for (const f of realm.fars) {
          if (!f || f.asleep) continue;
          f.shown += ((here ? 1 - (f.def.veiled ?? 0) : 0) - f.shown) * k;
          const d = Math.hypot(f.home.x - cam.x, f.home.z - cam.z);
          const there = f.shown > 0.01;
          const visible = there && (!f.def.stark || !f.sent || flash > 0.0016); // (what only the lightning shows is not drawn without it)
          f.mesh.visible = visible;
          if (f.dome) f.dome.mesh.visible = there;
          for (const l of f.lamps) l.light.mesh.visible = there;
          any ||= there;
          if (!there) continue;
          const seen = farSeen(eye, f.shape.geometry.boundingSphere!, f.mesh.matrixWorld);
          f.alpha.value = f.shown * move(f, time, dt, seen);
          f.mesh.visible = visible && (seen || !f.sent); // (the half of them that is behind the eye is not drawn)
          if (f.fires) f.u.uKindle!.value = f.def.fires ? ringFires(time) : 0;
          f.mesh.renderOrder = bodyOrder(d, !f.def.film && !f.def.stark && f.alpha.value >= FAR.starCover && !(f.def.town && d < FAR.handoff[1] + f.reach));
          if (f.dome) f.dome.set(spot.copy(f.home), d, domeStrength(f.def.dome!, f.def.at[0], d, phaseOf(time), overcast, time));
          for (const l of f.lamps) {
            const at = f.pose ? carried(f.pose, l.bone, l.at) : l.at;
            l.light.set(spot.set(...at).applyMatrix4(f.mesh.matrixWorld), d, time);
          }
        }
      }
      if (madness < 0.55 || enclosed) turnAt = Math.min(turnAt, time - 14);
      else if (time - turnAt > 14 + 10 * Math.random()) [turnAt, bearing] = [time, clearWay(region)]; // a new one, somewhere else
      const share = enclosed ? 0 : falseShown(madness, time - turnAt);
      if (share > 0.01) {
        void fetchFar([FALSE_CITY.id]);
        const shape = farShape(FALSE_CITY.id);
        if (shape && !fake) {
          fake = bodyOf('', 0, fakeMist, { id: FALSE_CITY.id, at: [0, 0], size: FALSE_CITY.size }, shape);
          fake.u.uFogAmount = { value: 0 }; // the fog a failing mind closes in does not hide what that mind sees
          fake.mesh.scale.setScalar(FALSE_CITY.size);
          fake.mesh.renderOrder = bodyOrder(FALSE_CITY.far, false);
          scene.add(fake.mesh);
        }
      }
      if (fake) {
        fake.mesh.visible = share > 0.01;
        fake.alpha.value = share;
        if (fake.mesh.visible) { // far off, vast, and keeping its bearing as the investigator walks: it is not anywhere
          fake.u.uFoot!.value = cam.y - 8;
          fake.mesh.position.set(cam.x + Math.sin(bearing) * FALSE_CITY.far, cam.y - 8, cam.z + Math.cos(bearing) * FALSE_CITY.far);
          fake.mesh.rotation.y = Math.atan2(-Math.sin(bearing), -Math.cos(bearing));
          any = true;
        }
      }
      FAR_SEA.on = !enclosed && !!region && !!getRegion(region)?.biome.sea;
      curtain.visible = any || FAR_SEA.on;
      stirred = time - lastStir > STIR || time < lastStir;
    },
    shade(renderer) {
      takeSky(sky);
      const moon = to.copy(worldUniforms.uLightDir.value).normalize().toArray();
      let [near, most] = [null as Realm | null, 0.02];
      for (const r of realms.values()) {
        if (r.alpha.value <= 0.01) continue;
        r.light.uKey.value.set(...farKey(moon, SKYLINES[r.id]!.key)); // each realm's far land by a light of its own side, and it keeps that while it goes
        if (r.alpha.value > most) [near, most] = [r, r.alpha.value];
      }
      // what lies between two realms, the sea and what goes on it, is turned to slowly
      const key = spot.set(...(near ? near.light.uKey.value.toArray() : farKey(moon, undefined)));
      if (turning >= 1 || farShared.uKey.value.lengthSq() < 0.5) farShared.uKey.value.copy(key);
      else farShared.uKey.value.lerp(key, turning).normalize();
      // the moon's map is of one realm: it is kept for what is going until it has gone, and then drawn of what has come
      const holds = shown && shown.alpha.value > 0.02 ? shown : near && near.fars.some(Boolean) ? near : null;
      for (const r of realms.values()) if (r !== holds) r.light.uFarShadow.value.x = 0;
      if (!holds) return;
      const fars = holds.fars.filter((f): f is Far => !!f && !f.asleep && !f.def.upside && !f.def.stark && !f.def.roof);
      if (holds !== mapped || !shown) {
        if (holds !== mapped) holds.light.uFarShadow.value.x = holds.fresh > 0 ? 1 : 0;
        shown = mapped = holds;
        cast.clear();
        const throwing = fars.filter(throwsShadow);
        if (throwing.length) cast.add(...throwing.map((f) => f.cast));
        shadow.stale();
      }
      holds.light.uFarShadow.value.x = Math.min(1, holds.light.uFarShadow.value.x + passed / SHADED);
      const moves = stirred && fars.some((f) => f.stirs && throwsShadow(f) && f.mesh.visible);
      if (moves) lastStir = wink.value;
      about.makeEmpty();
      for (const f of fars) if (throwsShadow(f)) about.union(box.copy(f.shape.geometry.boundingBox!).applyMatrix4(f.cast.matrixWorld));
      if (!shadow.render(renderer, cast, about, holds.light.uKey.value, moves)) holds.light.uFarShadow.value.x = 0;
    },
  };
}

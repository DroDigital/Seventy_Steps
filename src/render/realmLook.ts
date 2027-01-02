/**
 * The look of the realm the investigator is in (playtest round 32; data/looks.ts), eased as they walk
 * from one to the next (a journey under the veil arrives to it at once): the post pass's grade and its
 * palette, the moon and the ambient light, what the land fades into with distance, and (through `now`)
 * the sky's colours and the far silhouettes'. A dungeon's roofed rooms take the realm's grade in a
 * darker key, and a boss's hall that has a look of its own takes that (data/hallLooks.ts). The mind's
 * failing drains what colour the grade leaves (`apply`).
 */

import * as THREE from 'three';
import { COURT_LOOKS } from '../data/courtLooks';
import { HALL_LOOKS } from '../data/hallLooks';
import { LOOKS, lookOf, type Look } from '../data/looks';
import { DUNGEON_LIGHT, NIGHT_DARK, SKY, type Vec3 } from '../data/tuning';
import { createArrival } from './arrival';
import type { Court } from './courtMist';
import type { FxParams, FxState } from './fx';
import { layPalette, type PostPass } from './postPass';
import { createCoatLayer } from './coat';
import { LAMP_TINT } from './lampTint';
import { applyRealmLens } from './realmLens';
import { buildRealmPalette, gradeTints } from './realmPalette';
import type { CourtSky } from './skyForms';
import { worldUniforms } from './worldMaterial';

export interface RealmLook {
  /** The look now, eased from realm to realm. */
  readonly now: Look;
  /** How deep the night is laid now, 0..1, eased (what `update` was given as `dark`): the mist's own light follows it (render/volumetricFog.ts). */
  readonly dark: number;
  /** The sky of the open horror's court the camera is in, and how far in it is; null where there is none. */
  readonly courtSky: CourtSky | null;
  /** Every realm's own, to be tuned live (the debug panel: `window.look.looks`). */
  readonly looks: typeof LOOKS;
  /** Lays this frame's: eased toward the realm's (or that of the hall of the boss `hall`, or toward that of an open horror's `court` by how far it is entered), or at once when the camera has leapt (a journey) and `snap` says so. */
  update(time: number, region: string | null, enclosed: boolean, camera?: THREE.Vector3, snap?: boolean, dark?: number, hall?: string | null, court?: Court | null): void;
  /** What a failing mind drains from the grade (after computeFx, before the reality hooks). */
  apply(fx: FxParams, state?: Pick<FxState, 'cap' | 'enabled'>): void;
  /** Lays the realm's own look at once, whatever it was easing from (the debug panel and the tests). */
  snap(): void;
}

/** The night's light as this realm lays it, before the darkness hook (render/realityFx.ts) takes some away; and how deep the night is laid under the open sky (0..1; none under a roof: render/nightRead.ts). */
export const night = { ambient: new THREE.Vector3(), moon: new THREE.Vector3(), open: 0, fill: 1, thrown: 1 };

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const lerp3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/** `from` turned toward `to` by share `k`. */
export function easeLook(from: Look, to: Look, k: number): Look {
  return {
    grade: [lerp3(from.grade[0], to.grade[0], k), lerp3(from.grade[1], to.grade[1], k), lerp3(from.grade[2], to.grade[2], k), lerp3(from.grade[3], to.grade[3], k)],
    native: lerp(from.native, to.native, k),
    accents: [lerp3(from.accents[0], to.accents[0], k), lerp3(from.accents[1], to.accents[1], k)],
    mist: lerp3(from.mist, to.mist, k),
    horizon: lerp3(from.horizon, to.horizon, k),
    zenith: lerp3(from.zenith, to.zenith, k),
    ambient: lerp3(from.ambient, to.ambient, k),
    moon: lerp3(from.moon, to.moon, k),
    moonColor: lerp3(from.moonColor, to.moonColor, k),
    haze: lerp3(from.haze, to.haze, k),
    far: lerp3(from.far, to.far, k),
    glow: lerp(from.glow, to.glow, k),
    lamp: lerp3(from.lamp, to.lamp, k),
    pane: lerp3(from.pane, to.pane, k),
    fill: lerp(from.fill, to.fill, k),
    lens: lerp(from.lens, to.lens, k),
    leaf: lerp3(from.leaf, to.leaf, k),
    tones: to.tones, // (there from the first step into the realm: a colour the palette has besides, never one it lacks)
  };
}

/** The realm's look in a roofed room: the same grade, darker, the land's distance the dark of its shade. */
export function indoors(look: Look): Look {
  const dim = (c: Vec3, k: number): Vec3 => [c[0] * k, c[1] * k, c[2] * k];
  return { ...look, mist: dim(look.mist, 0.55), haze: dim(look.grade[1], 0.6), far: dim(look.far, 0.6) };
}

/** The look of where the camera is: its hall's own, or its realm's, in a darker key under a roof, and turned toward an open horror's own by how far its court is entered (2026-12-25: data/courtLooks.ts). */
export function lookAt(region: string | null, enclosed: boolean, hall: string | null = null, court: Court | null = null): Look {
  const own = hall ? HALL_LOOKS[hall]?.look : undefined;
  if (own) return own;
  if (enclosed) return indoors(lookOf(region));
  const there = court && court.share > 0 ? COURT_LOOKS[court.boss]?.look : undefined;
  return there && court ? easeLook(lookOf(region), there, court.share) : lookOf(region);
}

/** The most a night is laid where the camera is (1: however deep it is), of a place that is not to be lost in it. */
export function darkMost(hall: string | null, court: Court | null = null): number {
  const own = hall ? HALL_LOOKS[hall]?.dark : undefined;
  if (own) return own;
  const there = court ? COURT_LOOKS[court.boss]?.dark : undefined;
  return there && court ? lerp(1, there, court.share) : 1;
}

/** A look in the dark of the night (round 35): its sky, mist, far land and both lights turned down by how deep the dark is (0: as the realm gives them). */
export function darkened(look: Look, dark: number): Look {
  if (dark <= 0) return look;
  const by = (c: Vec3, floor: number): Vec3 => {
    const k = 1 - dark * (1 - floor);
    return [c[0] * k, c[1] * k, c[2] * k];
  };
  return { ...look, horizon: by(look.horizon, NIGHT_DARK.sky), zenith: by(look.zenith, NIGHT_DARK.sky), mist: by(look.mist, NIGHT_DARK.mist), haze: by(look.haze, NIGHT_DARK.mist), far: by(look.far, NIGHT_DARK.far), ambient: by(look.ambient, NIGHT_DARK.ambient), moon: by(look.moon, NIGHT_DARK.moon) };
}

/** How far two looks are apart, for whether the palette must be built again. */
function apart(a: Look, b: Look): number {
  let sum = Math.abs(a.native - b.native);
  const add = (p: Vec3, q: Vec3): void => void (sum += Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]));
  for (let i = 0; i < 4; i++) add(a.grade[i], b.grade[i]);
  add(a.accents[0], b.accents[0]);
  add(a.accents[1], b.accents[1]);
  add(a.mist, b.mist);
  return a.tones === b.tones ? sum : 1;
}

export function createRealmLook(post: PostPass): RealmLook {
  let eased = lookOf(null); // the realm's look, eased from realm to realm
  let now = eased; // and as the night leaves it
  let dark = 0; // the night's darkness as laid, eased (a door's threshold is not a step in the light)
  let bare = 1; // how far the sky is open overhead, eased with it
  let built: Look | null = null;
  let want = eased;
  let at: readonly [region: string | null, enclosed: boolean, hall: string | null, court: Court | null] = [null, false, null, null];
  let last = -1;
  const was = new THREE.Vector3(1e9, 0, 0);
  const arrived = createArrival();
  const coat = createCoatLayer(); // round 80: the realm's matter on its stones (data/coats.ts), eased with the rest
  const u = post.uniforms;
  const publish = (): void => {
    now = darkened(eased, dark);
    const tints = gradeTints(eased);
    for (const [v, t] of [[u.uInk, tints[0]], [u.uShade, tints[1]], [u.uMid, tints[2]], [u.uHigh, tints[3]]] as const) v.value.set(t[0], t[1], t[2]);
    tints.forEach((t, i) => worldUniforms.uSpriteTints.value[i].set(t[0], t[1], t[2])); // and the creatures drawn on take it too (round 83)
    if (!built || apart(eased, built) > 0.003) {
      layPalette(u.tPalette.value, buildRealmPalette(eased));
      u.uTones.value = eased.tones.length;
      built = eased;
    }
    worldUniforms.uFogColor.value.set(...now.haze);
    night.ambient.set(...now.ambient);
    night.moon.set(...now.moon);
    night.open = dark * bare;
    night.fill = eased.fill;
    LAMP_TINT.lamp = [...eased.lamp]; // 2026-12-12: the realm's lamplight (render/lampTint.ts)
    LAMP_TINT.window = [...eased.pane];
    const moon = Math.max(...eased.moon, 1e-3);
    LAMP_TINT.moon = [eased.moon[0] / moon, eased.moon[1] / moon, eased.moon[2] / moon]; // its colour alone: how bright it falls on a scene is the light's own
    worldUniforms.uLeafGlow.value.set(...eased.leaf); // and the light its leaves give of themselves
  };
  publish();
  return {
    looks: LOOKS,
    get now() {
      return now;
    },
    get dark() {
      return dark;
    },
    get courtSky() {
      const [, enclosed, hall, court] = at;
      const there = court && court.share > 0 && !enclosed && !(hall && HALL_LOOKS[hall]) ? COURT_LOOKS[court.boss]?.look : undefined;
      return there && court ? { share: court.share, horizon: there.horizon, zenith: there.zenith } : null;
    },
    update(time, region, enclosed, camera, snap = false, deep = 0, hall = null, court = null) {
      const leapt = arrived(time, region, !!camera && was.distanceToSquared(camera) > SKY.jump * SKY.jump);
      if (camera) was.copy(camera);
      const dt = last < 0 || leapt || snap ? 1e9 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      at = [region, enclosed, hall, court];
      want = lookAt(...at);
      eased = dt >= 1e9 ? want : easeLook(eased, want, Math.min(1, dt / SKY.fade));
      const most = Math.min(deep, darkMost(hall, court));
      const over = enclosed ? 0 : 1;
      const step = dt >= 1e9 ? 1 : Math.min(1, dt * DUNGEON_LIGHT.ease);
      dark += (most - dark) * step;
      bare += (over - bare) * step;
      publish();
      coat.update(region, enclosed, dt);
    },
    snap() {
      want = lookAt(...at);
      eased = want;
      publish();
      coat.update(at[0], at[1], 1e9);
    },
    apply(fx, state) {
      if (state) applyRealmLens(fx, at[1] ? 0 : eased.lens, state); // 2026-12-12: the Outer Dark's own wrongness of lens, not under a roof (render/realmLens.ts)
      const share = 1 - eased.native; // the grade's own share, at a lucid mind
      fx.desaturate = share + (1 - share) * fx.desaturate; // FX.desaturate: the further share a failing mind takes
    },
  };
}

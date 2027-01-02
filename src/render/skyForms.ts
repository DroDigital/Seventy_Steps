/**
 * A realm's sky handed to the shader (2026-12-31; data/skies.ts, docs/SKIES.md). The light of it (the colour halfway up, the light along one side) is eased from realm to realm as the horizon and the zenith are; its
 * forms cannot be (a moon with another's face, cloud of another kind): they thin away, are changed where nobody sees it, and come up. A journey arrives to them whole.
 * What stands over a place of the land stands there: it is handed over as metres from the eye, so it is walked up to and under.
 */

import * as THREE from 'three';
import { getRegion } from '../data/regions';
import { skyFormOf, type SkyForm, type SkyPlace } from '../data/skies';
import { NIGHT_DARK } from '../data/tuning';
import { toWorld } from '../world/worldMap';
import { FEEL } from './feel';
import { poiSite } from '../world/poiSites';

/** Seconds for one realm's forms to thin away, and for the next one's to come up. */
const TURN = 1.4;

export interface SkyForms {
  readonly uniforms: ReturnType<typeof formUniforms>;
  /** The form that is shown, and how much of it (0..1). */
  readonly now: SkyForm;
  readonly show: number;
  /** How much of its own colours the sky keeps through the grade (render/atm/sky.ts gives it to the picture). */
  readonly own: number;
  /** How much more of its light the sky overhead keeps than the land does, now (it is multiplied into the zenith). */
  readonly lift: number;
  /** Where the form's place stands from the eye. */
  readonly place: THREE.Vector3;
  /** `dark`: how deep the night is laid (0..1); `k`: the share of the way the realm's light eases this frame (1: a journey); `court`: of an open horror's own sky, how much of it. */
  update(dt: number, eye: THREE.Vector3, region: string | null, dark: number, k: number, court?: CourtSky | null): void;
}

/** The sky of an open horror's court (data/courtLooks.ts), as far as it is entered: between its horizon and its zenith it has no third colour of its own, and no side is lit. */
export interface CourtSky { share: number; horizon: readonly [number, number, number]; zenith: readonly [number, number, number] }

const v3 = (): { value: THREE.Vector3 } => ({ value: new THREE.Vector3() });
const v4 = (): { value: THREE.Vector4 } => ({ value: new THREE.Vector4() });
const num = (value = 0): { value: number } => ({ value });

const formUniforms = () => ({
  uSkyMid: { value: new THREE.Vector4(0, 0, 0, 0.3) },
  uSide: v4(),
  uSideShape: { value: new THREE.Vector2(6, 2) },
  uDeckA: v4(),
  uDeckB: v4(),
  uPlace: { value: new THREE.Vector3(0, 100, 0) },
  uShaft: num(),
  uMoonLook: v4(),
  uMoonMore: v4(),
  uGalM: { value: new THREE.Matrix3() },
  uGalaxy: v4(),
  uZodiac: { value: new THREE.Vector2() },
  uSouth: num(),
  uNebulae: num(),
  uHeapLit: v3(),
  uHeapShade: v3(),
  uHeapUnder: v3(),
  uHeapLook: v4(),
  uHeapTorn: num(),
  uShips: num(),
  uCurtainLow: v3(),
  uCurtainHigh: v3(),
  uCurtainHem: v3(),
  uBands: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  uRays: v3(),
  uBeams: num(),
  uWorldA: v4(),
  uInfall: num(),
});

/** Where on the land a sky's place is, and how high its form stands over the sea. */
function placeOf(region: string | null, place: SkyPlace | null): THREE.Vector3 | null {
  const def = region ? getRegion(region) : undefined;
  if (!place || !def) return null;
  const at = place.poi ? poiSite(place.poi) : place.at ? toWorld(def, place.at) : undefined;
  return at ? new THREE.Vector3(at.x, def.biome.base + place.high, at.z) : null;
}

export function createSkyForms(): SkyForms {
  const u = formUniforms();
  let shownIn: string | null | undefined;
  let now = skyFormOf(null);
  let stands: THREE.Vector3 | null = null;
  let show = 1;
  let own = now.own;
  let keeps = now.keeps;
  let lift = 1;
  const light = { mid: new THREE.Vector4(...now.mid, now.midAt), side: new THREE.Vector4(...now.side, now.sideAt), shape: new THREE.Vector2(...now.sideShape) };
  const moon = new THREE.Vector2(now.moonFace, now.moonPhase); // (her face and her phase are turned to, and do not leap while she is looked at)
  const place = new THREE.Vector3(0, 100, 0);
  const [mid, side, shape, courtMid] = [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector2(), new THREE.Vector4()];
  const lay = (): void => { // the strengths, as far as they are shown
    const f = now;
    u.uDeckA.value.set(f.cirrus, f.rings, f.scales, f.lens).multiplyScalar(show);
    u.uDeckB.value.set(f.lid, f.bars, f.vortex, f.heaps).multiplyScalar(show);
    u.uShaft.value = f.shaft * show;
    u.uMoonLook.value.set(moon.x, moon.y, f.ring * show, f.corona * show);
    u.uMoonMore.value.set(f.dogs * show, f.pillar * show, 0, 0);
    u.uGalaxy.value.set(...f.galaxyTint, f.galaxy * show);
    u.uZodiac.value.set(f.zodiac[0], f.zodiac[1] * show);
    u.uSouth.value = f.stars === 'south' ? 1 : 0;
    u.uNebulae.value = f.nebulae * show;
    u.uHeapLit.value.set(...f.heapLit);
    u.uHeapShade.value.set(...f.heapShade);
    u.uHeapUnder.value.set(...f.heapUnder);
    u.uHeapLook.value.set(f.heapLook[0], f.heapLook[1], f.heapLook[2], f.heapLook[3] * Math.min(1, FEEL.flashes)); // (the lightning in them, as the settings have it)
    u.uHeapTorn.value = f.heapTorn;
    u.uShips.value = f.ships * show;
    u.uCurtainLow.value.set(...f.curtainLow);
    u.uCurtainHigh.value.set(...f.curtainHigh);
    u.uCurtainHem.value.set(...f.curtainHem);
    u.uBands.value.forEach((v, i) => void (f.bands[i] ? v.set(f.bands[i][0], f.bands[i][1], f.bands[i][2], f.bands[i][3] * show) : v.set(0, 0, 0, 0)));
    u.uRays.value.set(...f.rays);
    u.uBeams.value = f.beams * show;
    u.uWorldA.value.set(f.vault, f.globe, f.gate, f.miasma).multiplyScalar(show);
    u.uInfall.value = f.infall * show;
  };
  return {
    uniforms: u,
    place,
    get now() {
      return now;
    },
    get show() {
      return show;
    },
    get lift() {
      return lift;
    },
    get own() {
      return own;
    },
    update(dt, eye, region, dark, k, court = null) {
      const want = skyFormOf(region);
      const its = court?.share ?? 0;
      if (region !== shownIn) {
        const fresh = shownIn === undefined || k >= 1;
        show = fresh ? 0 : Math.max(0, show - dt / TURN);
        if (show <= 0) {
          [now, shownIn, stands] = [want, region, placeOf(region, want.place)];
          if (fresh) show = 1;
        }
      } else show = Math.min(1, show + dt / TURN);
      own += (want.own - own) * k;
      moon.set(moon.x + (want.moonFace - moon.x) * k, moon.y + (want.moonPhase - moon.y) * k);
      mid.set(...want.mid, want.midAt);
      if (court && its > 0) mid.lerp(courtMid.set((court.horizon[0] + court.zenith[0]) / 2, (court.horizon[1] + court.zenith[1]) / 2, (court.horizon[2] + court.zenith[2]) / 2, want.midAt), its);
      light.mid.lerp(mid, k);
      light.side.lerp(side.set(want.side[0] * (1 - its), want.side[1] * (1 - its), want.side[2] * (1 - its), want.sideAt), k);
      light.shape.lerp(shape.set(...want.sideShape), k);
      keeps += (want.keeps - keeps) * k;
      const night = 1 - dark * (1 - keeps); // the sky's own colours go down with the night, as the horizon's and the zenith's do (realmLook.ts `darkened`)
      lift = night / (1 - dark * (1 - NIGHT_DARK.sky));
      const glow = 1 - dark * (1 - NIGHT_DARK.side);
      u.uSkyMid.value.set(light.mid.x * night, light.mid.y * night, light.mid.z * night, light.mid.w);
      u.uSide.value.set(light.side.x * glow, light.side.y * glow, light.side.z * glow, light.side.w);
      u.uSideShape.value.copy(light.shape);
      if (stands) place.set(stands.x - eye.x, Math.max(stands.y - eye.y, now.place!.high * 0.4), stands.z - eye.z);
      else place.set(0, 100, 0);
      u.uPlace.value.copy(place);
      lay();
    },
  };
}

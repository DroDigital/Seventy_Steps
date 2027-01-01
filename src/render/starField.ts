/**
 * The true stars (2026-12-31; docs/SKIES.md): the eleven hundred one sees with the naked eye, each where it stands (data/starCatalogue.ts), turned to the hour and the hemisphere of the realm; the new star near
 * Algol; and the figures that hang over a place (data/skies.ts). They are points, drawn after the dome and before the far land, so that every hill and roof covers them.
 * In a sky that is not the earth's the same stars are thrown about, each by its own chance: as many bright and as many faint as in any sky, and no constellation anyone knows.
 */

import * as THREE from 'three';
import { HOURS } from '../data/hours';
import { FIGURES, NOVA, type SkyForm } from '../data/skies';
import { starCatalogue } from '../data/starCatalogue';
import { ADDED } from './blend';
import { shownElevation as farElevation } from './shaders/farPlace';
import { STAR_FRAG, STAR_VERT } from './shaders/starPoints';

const RAD = Math.PI / 180;

/** From the equator's frame of 2000 to the galaxy's (x toward its heart, z its north). */
const TO_GALAXY = new THREE.Matrix3().set(-0.0548755604, -0.8734370902, -0.4838350155, 0.4941094279, -0.44482963, 0.7469822445, -0.867666149, -0.1980763734, 0.4559837762);

/** The heavens' frame (x toward the first of Aries, z the north pole) laid over a land where the pole the stars wheel about stands at `HOURS.pole`: the north's, or in the south the south's. */
export function skyFrame(south: boolean, hour: number, out = new THREE.Matrix3()): THREE.Matrix3 {
  const K = new THREE.Vector3(...HOURS.pole).normalize();
  const U = new THREE.Vector3(0, 1, 0).addScaledVector(K, -K.y).normalize(); // where the equator crosses the middle of the sky
  const W = south ? new THREE.Vector3().crossVectors(K, U) : new THREE.Vector3().crossVectors(U, K); // and where it goes down
  const h = (hour / 12) * Math.PI;
  const [c, s] = [Math.cos(h), Math.sin(h)];
  const x = U.clone().multiplyScalar(c).addScaledVector(W, s);
  const y = U.clone().multiplyScalar(s).addScaledVector(W, -c);
  const z = K.multiplyScalar(south ? -1 : 1);
  return out.set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z);
}

export interface StarField {
  readonly points: THREE.Points;
  /** The realm's heavens, how much of its form is shown (0..1), the night's phase, and where its place stands from the eye (metres). */
  update(form: SkyForm, show: number, phase: number, place: THREE.Vector3, turn: number): void;
}

const chance = (n: number): number => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

function geometry(): THREE.BufferGeometry {
  const at: number[] = [];
  const odd: number[] = [];
  const star: number[] = [];
  const put = (v: readonly [number, number, number], w: readonly [number, number, number], ...s: [number, number, number, number]): void => void (at.push(...v), odd.push(...w), star.push(...s));
  const way = (ra: number, dec: number): [number, number, number] => [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
  starCatalogue().forEach((s, i) => {
    const v = way(s.ra, s.dec);
    const [a, b] = [chance(i) * Math.PI * 2, 0.16 + 0.34 * chance(i + 0.5)]; // thrown nine to thirty degrees from its place
    const w = new THREE.Vector3(-v[0], v[1], v[2]).applyAxisAngle(new THREE.Vector3(Math.cos(a), Math.sin(a), 0.3).normalize(), b);
    put(v, [w.x, w.y, w.z], s.mag, s.bv, chance(i + 0.25), 0);
  });
  const nova = way(NOVA.ra, NOVA.dec);
  put(nova, nova, 9, 0.2, 0.37, 3);
  for (const k of [1, 2] as const) FIGURES[k].stars.forEach(([right, up, mag], i) => put([right * RAD, up * RAD, 0], [0, 1, 0], mag, 0, chance(i + 700 * k), k));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('odd', new THREE.Float32BufferAttribute(odd, 3));
  g.setAttribute('star', new THREE.Float32BufferAttribute(star, 4));
  return g;
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The new star's magnitude through the night: nothing, then brighter than Capella, then fading (six: not to be seen). */
export const novaMag = (phase: number): number => 6.5 - (6.5 - NOVA.mag) * smooth(NOVA.from, NOVA.whole, phase) * (1 - 0.62 * smooth(NOVA.whole, NOVA.gone, phase));

/** `sky`: the dome's uniforms, which the stars read too. */
export function createStarField(sky: Record<string, THREE.IUniform>): StarField {
  const u = {
    uSkyFrame: { value: skyFrame(false, 0) },
    uOdd: { value: 0 },
    uStarLook: { value: new THREE.Vector4(1, 1, 0, 9) },
    uFigure: { value: new THREE.Vector4() },
    uFigureTint: { value: new THREE.Vector3(1, 1, 1) },
    uTall: { value: 360 },
  };
  const material = new THREE.ShaderMaterial({ uniforms: { ...sky, ...u }, vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, depthTest: false, depthWrite: false, ...ADDED });
  const points = new THREE.Points(geometry(), material);
  points.frustumCulled = false;
  points.renderOrder = -999.9; // over the dome (-1000), under the far land (-999)
  const size = new THREE.Vector2();
  points.onBeforeRender = (renderer) => {
    const target = renderer.getRenderTarget();
    u.uTall.value = target ? target.height : renderer.getDrawingBufferSize(size).y;
  };
  const [frame, turned, toEquator] = [new THREE.Matrix3(), new THREE.Matrix3(), new THREE.Matrix3()];
  const [wheel, axis] = [new THREE.Matrix4(), new THREE.Vector3(...HOURS.pole).normalize()];
  return {
    points,
    update(form, show, phase, place, turn) {
      points.visible = show > 0.001 && (form.stars !== 'none' || form.figure > 0);
      skyFrame(form.stars === 'south', form.hour, frame);
      u.uSkyFrame.value.copy(frame);
      u.uOdd.value = form.stars === 'strange' ? 1 : 0;
      u.uStarLook.value.set(form.bright, form.large, form.stars === 'none' ? 0 : show, form.nova > 0 ? novaMag(phase) : 9);
      if (form.figure) {
        const { tint, flare } = FIGURES[form.figure];
        u.uFigureTint.value.set(...tint);
        const away = Math.max(1, Math.hypot(place.x, place.z));
        u.uFigure.value.set(form.figure, flare, Math.atan2(place.x, place.z), shownOver(form.figure, away, place.y));
      } else u.uFigure.value.x = 0;
      // what turns a direction of the sky into the galaxy's frame, now
      wheel.makeRotationAxis(axis, turn);
      turned.setFromMatrix4(wheel);
      toEquator.copy(frame).transpose();
      (sky.uGalM!.value as THREE.Matrix3).copy(TO_GALAXY).multiply(toEquator).multiply(turned);
    },
  };
}

/** How high over the horizon (radians) a figure's place is seen: the hole's as the lid is drawn (shaders/skyDecks.ts), a far peak's as the far land is (shaders/farPlace.ts). */
function shownOver(figure: 1 | 2, away: number, high: number): number {
  if (figure === 1) { // cos(e) / (sin(e) + 0.055) = away / high
    const r = away / Math.max(high, 1);
    let e = Math.atan2(1, r);
    for (let i = 0; i < 6; i++) e = Math.atan2(Math.cos(e) / r - 0.055, Math.cos(e));
    return Math.max(0.05, e);
  }
  return farElevation(Math.atan2(high, away));
}

/** WebGL fixture for skiesWebGL.test.ts: each realm's sky as the game's dome and its stars draw it (render/sky.ts), before the picture's grade: in the clear, under a storm's ceiling, by lightning, and with a bank before the moon. */
import * as THREE from 'three';
import { createPostPass } from '../src/render/postPass';
import { createRealmLook } from '../src/render/realmLook';
import { createSky } from '../src/render/sky';
import { cloudThrough } from '../src/render/moonOut';
import { moonDir } from '../src/render/nightFx';
import { rgbToHsv, ANOMALY_HUES } from '../src/render/palette';

const [W, H] = [96, 54];

export interface SkySight {
  region: string;
  /** Radians: which way, and how high, it looks; or at the moon. */
  yaw: number;
  pitch: number;
  atMoon?: boolean;
  time: number;
  over?: number;
  veil?: number;
  flash?: number;
  /** None of the realm's own forms: the plain sky that is under them. */
  plain?: boolean;
  noStars?: boolean;
  /** How deep the night is laid (1: the deep of it). */
  dark?: number;
}

/** The mean light of it, its brightest point (and that of her face, where it looks at her), how much of it is no number, the share of it an anomaly's hue has where it is strong, its light in sixteen by nine squares and in its middle, and how much of the moon comes through the bank from there. */
export interface SkySeen { mean: number; top: number; face: number; bad: number; odd: number; squares: number[]; middle: number; through: number }

const FORMS = ['uDeckA', 'uDeckB', 'uShaft', 'uGalaxy', 'uZodiac', 'uNebulae', 'uWorldA', 'uInfall', 'uAurora', 'uNebula', 'uMoonMore'];

export function renderSkies(sights: readonly SkySight[]): SkySeen[] {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
  const look = createRealmLook(createPostPass(new THREE.Texture()));
  const sky = createSky(look);
  const scene = new THREE.Scene().add(sky.mesh);
  const camera = new THREE.PerspectiveCamera(66, W / H, 0.1, 4000);
  const u = (sky.mesh.material as THREE.ShaderMaterial).uniforms;
  const stars = sky.mesh.children[0]!;
  const moon = moonDir(0.35);
  let clock = 0;
  return sights.map((s) => {
    const at = new THREE.Vector3((clock % 2) * 9000, 20, 0); // (a journey: it arrives to the sky whole)
    camera.position.copy(at);
    const to = s.atMoon ? new THREE.Vector3(moon.x, moon.y, moon.z) : new THREE.Vector3(Math.sin(s.yaw) * Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(s.yaw) * Math.cos(s.pitch));
    camera.lookAt(at.clone().add(to));
    camera.updateMatrixWorld(true);
    clock += 1;
    look.update(clock, s.region, false, at, true, s.dark ?? 1);
    sky.update(camera, clock, s.region, false);
    u.uMoonDir!.value.set(moon.x, moon.y, moon.z).normalize();
    u.uTime!.value = s.time;
    u.uOver!.value = s.over ?? 0;
    u.uVeil!.value = s.veil ?? 0;
    u.uFlash!.value = s.flash ?? 0;
    u.uMeteors!.value = 0;
    if (s.plain) for (const k of FORMS) typeof u[k]!.value === 'number' ? (u[k]!.value = 0) : u[k]!.value.multiplyScalar(0);
    const shown = stars.visible;
    if (s.noStars) [stars.visible, u.uStars!.value] = [false, 0];
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 1);
    renderer.clear();
    renderer.render(scene, camera);
    stars.visible = shown;
    const px = new Float32Array(W * H * 4);
    renderer.readRenderTargetPixels(target, 0, 0, W, H, px);
    const squares = new Array<number>(16 * 9).fill(0);
    let [mean, top, bad, odd, face] = [0, 0, 0, 0, 0];
    const disc = (Math.tan(u.uMoon!.value as number) / Math.tan((33 * Math.PI) / 180)) * (H / 2); // pixels from her middle to her edge, where the picture looks at her
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = 4 * (y * W + x);
        const c = [px[i]!, px[i + 1]!, px[i + 2]!] as const;
        if (!c.every((n) => Number.isFinite(n) && n >= -1e-4)) bad++;
        const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
        mean += l / (W * H);
        top = Math.max(top, l);
        if (Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2) < disc) face = Math.max(face, l);
        squares[Math.floor(y / 6) * 16 + Math.floor(x / 6)]! += l / 36;
        const [hue, sat, val] = rgbToHsv([Math.min(1, c[0]), Math.min(1, c[1]), Math.min(1, c[2])]);
        if (val > 0.16 && sat > 0.42 && ANOMALY_HUES.some((a) => Math.min(Math.abs(hue - a), 1 - Math.abs(hue - a)) < 0.07)) odd += 1 / (W * H);
      }
    }
    const m = 4 * ((H / 2) * W + W / 2);
    const through = cloudThrough(at.x, at.z, moon, s.veil ?? 0, 0, s.time);
    return { mean, top, face, bad, odd, squares, middle: 0.2126 * px[m]! + 0.7152 * px[m + 1]! + 0.0722 * px[m + 2]!, through };
  });
}

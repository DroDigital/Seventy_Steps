/** The night of the arena and the open world: a dim low moon, a faint cold ambient, and the investigator's lantern. */

import * as THREE from 'three';
import { wrapAngle } from '../core/geom';
import { LANTERN, LIGHT, LIGHTING, WATER } from '../data/tuning';
import type { Game, WaterFall } from '../systems/components';
import { castLantern, castNothing } from './lanternCast';
import { lanternGain } from './lanternLife';
import { PLAIN_POOL, POOL, type PoolLight } from './lanternPool';
import type { LanternState } from './lanternView';
import { standFire } from './looseFires';
import type { Rgb } from './palette';
import { worldUniforms } from './worldMaterial';

/** Switches the shared world light from the look test's moonlight to night: a dim low moon, and the lantern. */
export function lightNight(): void {
  const u = worldUniforms;
  u.uLightDir.value.set(...LIGHT.nightMoonDir).normalize();
  u.uLightColor.value.set(...LIGHT.nightMoon);
  u.uAmbient.value.set(...LIGHT.nightAmbient);
  u.uLanternColor.value.set(...LANTERN.color).multiplyScalar(LANTERN.intensity);
  layPool(PLAIN_POOL);
  castNothing();
}

/** How strong the flame drawn is now (its own strength, about 1 as it burns at rest), for the ear (render/audio/lanternVoice.ts). */
export const LANTERN_NOW = { light: 1 };

/** Says what light the lantern lays now, by its flame and at the rim of its pool: to the world's shader (shaders/lanternPool.ts), and to the picture's palette (render/realmLook.ts). */
function layPool(light: PoolLight): void {
  Object.assign(POOL, light);
  worldUniforms.uLanternFar.value.set(...light.far);
}

/** The light of the lantern from where its flame is, as strong as that burns (2026-12-28: it hung at a place of its own by his hip till then, and flickered by three waves that knew nothing of the flame), past what stands in it: its own brass, and his legs where he goes on foot (`walks`). */
export function throwLight(lamp: LanternState, walks = true): void {
  worldUniforms.uLanternPos.value.copy(lamp.flame);
  worldUniforms.uLanternColor.value.set(...lamp.light.near).multiplyScalar(LANTERN.intensity * lamp.fire.cast * (1 - lamp.hood));
  layPool(lamp.light);
  castLantern(lamp, walks);
  LANTERN_NOW.light = lamp.fire.light;
}

/** The haze of light about it: of its light's own colour, and as strong as its flame is at this moment (it is the flame's, so it dances with it; the ground's does not: `cast`). */
export function haloOf(lamp: LanternState): { color: Rgb; gain: number } {
  const [r, g, b] = lamp.light.near, most = Math.max(r, g, b);
  return { color: [r / most, g / most, b / most], gain: lamp.fire.light * (1 - lamp.hood) };
}

/** The share of its light that the sea leaves the lantern of a body that falls into it, the flame `y` metres up: it dims as it comes down to the face of it, and by the metre under that (systems/waterFall.ts). */
export function drownedGain(water: WaterFall | null | undefined, y: number): number {
  if (!water) return 1;
  const over = y - water.surface;
  const [from, to] = WATER.lamp;
  const k = Math.min(1, Math.max(0, (over - from) / (to - from)));
  return (1 - (1 - WATER.soaked) * k * k * (3 - 2 * k)) * Math.exp(0.5 * Math.min(0, over));
}

/** Where there is no lantern to throw it (no figure is drawn): a light at the player's left hip, at this frame's interpolated pose. */
export function placeLantern(g: Game, alpha: number): void {
  const tr = g.ecs.c.transform.get(g.player.id);
  if (!tr) return;
  const t = g.frame / 60 + alpha / 60; // the flame breathes: three slow waves of its own
  const breath = LIGHTING.flicker.speed;
  const f = LIGHTING.flicker.lantern * (0.5 * Math.sin(t * breath) + 0.3 * Math.sin(t * breath * 2.37 + 1.7) + 0.2 * Math.sin(t * breath * 0.43));
  const drowned = drownedGain(g.player.falling?.water, tr.prev.y + (tr.pos.y - tr.prev.y) * alpha + LANTERN.height);
  worldUniforms.uLanternColor.value.set(...LANTERN.color).multiplyScalar(LANTERN.intensity * (1 + f) * drowned * lanternGain(g, alpha)); // (it gutters out when the mind comes Unmoored: lanternLife.ts)
  layPool(PLAIN_POOL);
  castNothing();
  const yaw = tr.prevYaw + wrapAngle(tr.yaw - tr.prevYaw) * alpha;
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)]; // forward (s, c), left (c, -s)
  const lerp = (p: number, q: number): number => p + (q - p) * alpha;
  worldUniforms.uLanternPos.value.set(
    lerp(tr.prev.x, tr.pos.x) + s * LANTERN.forward + c * LANTERN.side,
    lerp(tr.prev.y, tr.pos.y) + LANTERN.height,
    lerp(tr.prev.z, tr.pos.z) + c * LANTERN.forward - s * LANTERN.side,
  );
}

/** The flame drawn at the investigator's belt at `gain` of its light: smaller and dimmer as it gutters, gone when it is out (lanternLife.ts). */
export function lightFlame(mesh: THREE.Mesh, gain: number): void {
  mesh.visible = gain > 0.02;
  mesh.scale.setScalar(0.45 + 0.55 * gain);
  (mesh.material as THREE.ShaderMaterial).uniforms.uEmissive.value = gain;
}

const WICK = { under: 0.062, tall: 0.2 } as const; // metres the wick is under the middle of the light; and the flame's height on it, burning whole
const wick = new THREE.Vector3();

/** The flame on the lantern's wick at `gain` of its light (2026-12-23): a lamp's, as every lamp's of the game (render/looseFires.ts), said anew for each picture, in place of the still teardrop the lantern was baked with. */
export function wickFlame(mesh: THREE.Mesh, gain: number, own: number): void {
  lightFlame(mesh, gain);
  if (!mesh.visible) return;
  mesh.visible = false;
  mesh.getWorldPosition(wick);
  standFire(wick.x, wick.y - WICK.under, wick.z, WICK.tall * (0.4 + 0.6 * gain), { form: 'wick', full: WICK.tall, own, gain: 0.5 + 0.5 * gain });
}

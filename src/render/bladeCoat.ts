/**
 * What is on a blade (2026-12-29, docs/AFFLICTIONS.md §4 "On the blade"; 2027-01-02, docs/AFFLICTION_LOOKS.md "The oils"): which oil, how far along the steel the cloth has laid it, how much of it is left, how far it has dried, and
 * how far blows have worn it off the edge. `layOil` says so of the weapon in a figure's hand once it is posed, and stains the steel itself with it (shaders/bladeOil.ts `BLADE_OIL`); what lies on that steel, hangs from it and comes
 * off it is render/oils. Nothing of it ever jumps: one that is cut short, wiped off or run out goes softly. Render only.
 */

import * as THREE from 'three';
import { BLADE_SPAN } from '../data/ailLook';
import { BLADE_OIL_IDS, COATING, type BladeOilId } from '../data/bladeOils';
import { COAT_FX } from '../data/oilLook';
import type { Pilot } from '../systems/components';
import type { Figure } from './figures';

type Coat = NonNullable<Pilot['coats'][keyof Pilot['coats']]>;

/** An oil on the weapon in a figure's hand, as it is drawn now. */
export interface WornOil {
  oil: BladeOilId;
  there: number; // how much of it is there at all, 0..1: one that is wiped off or cut short goes softly
  share: number; // how much of it is left, 0..1
  dry: number; // how far it has dried, 0 until its last seconds, 1 as they end
  from: number; // from where...
  ran: number; // ...to where along the steel it lies, 0 the hand's end, 1 the point
  worn: number; // how far the blows that landed have worn it from the edge, 0..1
  since: number; // seconds since the cloth came off it (as it is laid, 0)
  weapon: THREE.Mesh;
  span: readonly [number, number];
  cutting: boolean;
}

/** Lets a weapon's material take an oil. */
export function takesOil(m: THREE.ShaderMaterial, weapon: string): void {
  if (!BLADE_SPAN[weapon]) return;
  m.defines.BLADE_OIL = '';
  m.uniforms.uOil = { value: new THREE.Vector4() };
  m.uniforms.uOilOn = { value: new THREE.Vector4() };
  m.uniforms.uOilSpan = { value: new THREE.Vector2(...BLADE_SPAN[weapon]) };
}

/** How much of an oil is left on the steel with `left` frames of it to go: it thins over its minute, and its last seconds take most of the rest. */
export function oilShare(left: number): number {
  const { thins, spent } = COAT_FX;
  if (left > COATING.dry) return thins + (1 - thins) * ((left - COATING.dry) / (COATING.frames - COATING.dry));
  return spent + (thins - spent) * (left / COATING.dry);
}

/** How far it has dried. */
export const oilDry = (left: number): number => Math.min(1, Math.max(0, 1 - left / COATING.dry));

/** How far along the steel the cloth has laid it at frame `f` of the move `coat` (tools/player/clips/coat.py `share`; its short rub back at the guard lays nothing new). */
export function clothAt(f: number): number {
  const { cloth } = COAT_FX;
  if (f <= cloth[0][0]) return 0;
  for (let i = 1; i < cloth.length; i++) {
    const [[f0, u0], [f1, u1]] = [cloth[i - 1], cloth[i]];
    if (f < f1) return u0 + ((u1 - u0) * (f - f0)) / (f1 - f0);
  }
  return 1;
}

/** How many blows have landed with each coat: counted as they do (render/oils/oilBurst.ts), and gone with it. */
const landed = new WeakMap<object, number>();
export const wearOil = (coat: object): void => void landed.set(coat, (landed.get(coat) ?? 0) + 1);
/** How far `blows` of them have worn it off the edge. */
export const wornBy = (blows: number): number => 1 - (1 - COAT_FX.worn) ** blows;

interface Kept extends WornOil { coat: Coat | null }
/** What is on each weapon, the newest first, and when it was last said. */
const kept = new WeakMap<THREE.Mesh, { oils: Kept[]; time: number }>();

const toward = (now: number, want: number, rate: number, dt: number): number => now + (want - now) * (1 - Math.exp(-rate * dt));

/** Lays what is on the weapon shown (`name`, one of the figure's `arms`) on its material, and says so on the figure. */
export function layOil(f: Figure, name: string, pilot: Pilot, move: string | null, frame: number, cutting: boolean, time: number): void {
  const weapon = f.arms?.[name] as THREE.Mesh | undefined;
  const m = weapon?.material as THREE.ShaderMaterial | undefined;
  f.oiled = undefined;
  if (!weapon || !m?.uniforms.uOil) return;
  const on = kept.get(weapon) ?? kept.set(weapon, { oils: [], time }).get(weapon)!;
  const dt = Math.min(0.1, Math.max(0, time - on.time));
  on.time = time;
  const coat = pilot.coats[pilot.weapon] ?? null;
  const item = COAT_FX.cloth[COAT_FX.cloth.length - 1][0];
  const coming = move === 'coat' && frame < item ? pilot.cloth : null; // (the cloth is on its way with a new one)
  const fresh = (oil: BladeOilId, its: Coat | null, there: number): Kept => ({ oil, coat: its, there, share: 1, dry: 0, from: 0, ran: 0, worn: 0, since: 0, weapon, span: BLADE_SPAN[name], cutting });
  const find = (its: Coat | null, oil: BladeOilId): Kept | undefined => on.oils.find((o) => o.coat === its && o.oil === oil);

  let laid = coming ? find(null, coming) : undefined;
  if (coming && (!laid || clothAt(frame) < laid.ran - 0.3)) on.oils.unshift((laid = fresh(coming, null, 1)));
  let whole = coat ? on.oils.find((o) => o.coat === coat) : undefined;
  if (coat && !whole) {
    whole = find(null, coat.oil);
    if (whole && whole !== laid && whole.ran > 0.8) whole.coat = coat; // (the cloth has come off it: it is the same that was laid)
    else on.oils.unshift((whole = fresh(coat.oil, coat, 1)));
  }
  if (laid) Object.assign(laid, { ran: clothAt(frame), since: 0 });
  if (whole?.coat) {
    Object.assign(whole, { share: oilShare(whole.coat.left), dry: oilDry(whole.coat.left), ran: 1, since: (COATING.frames - whole.coat.left) / 60 });
    whole.from = laid ? laid.ran : toward(whole.from, 0, COAT_FX.eases.comes, dt); // (what was there before is wiped off as the new one comes)
    whole.worn = toward(whole.worn, wornBy(landed.get(whole.coat) ?? 0), COAT_FX.wears, dt);
  }
  for (const o of on.oils) {
    const stays = o === laid || o === whole;
    o.there = toward(o.there, stays ? 1 : 0, stays ? COAT_FX.eases.comes : COAT_FX.eases.goes, dt);
    if (!stays) o.since += dt;
    o.cutting = cutting;
  }
  on.oils = on.oils.filter((o) => o === laid || o === whole || o.there > 0.02);
  const first = on.oils[0];
  const [oil, more] = [m.uniforms.uOil.value, m.uniforms.uOilOn.value] as THREE.Vector4[];
  if (!first || !weapon.visible) return void oil.set(0, 0, 0, 0);
  oil.set(BLADE_OIL_IDS.indexOf(first.oil), first.share * first.there, first.ran, first.dry);
  more.set(first.worn, (time * 0.19) % 1, 0, 0);
  f.oiled = on.oils;
}

/** How its fire stands on the steel under it (render/oils/bladeFx.ts, which knows how it burns). */
export function lightSteel(weapon: THREE.Mesh, burns: number): void {
  ((weapon.material as THREE.ShaderMaterial).uniforms.uOilOn.value as THREE.Vector4).z = burns;
}

/** The oil that the track of a blow carries (render/swingTrails.ts), and how much of it is left, or undefined. */
export function oilOfTrail(f: Figure | undefined): { oil: BladeOilId; share: number } | undefined {
  const o = f?.oiled?.[0];
  return o && o.share * o.there > 0.05 ? { oil: o.oil, share: Math.min(1, 0.45 + 0.6 * o.share) * o.there * (1 - 0.6 * o.dry) } : undefined;
}

/**
 * The volumetric fog's frame (playtest round 16; the march is shaders/fog.ts, in the post pass): the
 * lens matrices are set at draw time in pipeline.ts. This tracks where the investigator's ground
 * lies (the low mist pools there, eased as they climb or descend); and the mist of the place, the
 * region's or a dungeon room's (data/fogs.ts), turning from one to the next over a few seconds (after a journey: at once). A
 * failing mind thickens it, as it closes the far fog in; the Fog setting scales it (0: none). Round 80: it lives: it rises from ground
 * the rain has soaked and settles as the ground dries, a gale drives it past, and its banks swell and thin as they roll (shaders/fog.ts).
 * 2026-12-30: the land's mist and a room's are both kept, all the time, and the march lays each where it is (render/roofMap.ts): the lens
 * going through a dungeon's door changes neither.
 */

import * as THREE from 'three';
import { along, GULF } from '../data/gulf';
import { getRegion } from '../data/regions';
import { LIVING } from '../data/mistLight';
import { strewn } from '../world/planFill';
import { ARENA_MISTS } from '../data/arenaMists';
import { dungeonFogOf, FOGS, THRESHOLD, type FogDef } from '../data/fogs';
import { COURT_LOOKS } from '../data/courtLooks';
import { HALL_LOOKS } from '../data/hallLooks';
import { BANKS, FORMATION, NO_BANKS, type BankDef } from '../data/fogBanks';
import { createArrival } from './arrival';
import { coverLevel, formationAt, type BankField } from './fogBankField';
import { lookOf } from '../data/looks';
import { FOG, SKY, SLUMBER } from '../data/tuning';
import { descentGain, descentRise, flameCavern } from '../world/descent';
import { NIGHT_DARK } from '../data/lifeTuning';
import type { Court } from './courtMist';
import type { PostPass } from './postPass';
import { wetness } from './wetness';
import { worldUniforms } from './worldMaterial';

export interface FogFrame {
  region: string | null; // the overworld's region (null: the arena)
  enclosed: boolean; // under a dungeon's roof
  ground: number; // the investigator's feet
  stress: number; // 0–1: the sanity effects' stress (capped by the FX setting)
  setting: number; // the Fog setting, 0–1
  wood?: number; // 0–1: how wooded the land underfoot is (world/planFill.ts `strewn`): the mist gathers among the trees (round 35)
  wet?: number; // 0–1: how soaked the ground is (render/wetness.ts, the weather's: read from there when it is not given; round 80)
  gust?: number; // how hard the wind blows (worldUniforms.uWind, 1 on a calm night; read from there when it is not given; round 80)
  court?: Court | null; // round 78: the open arena's court the camera is in, and how far: its mist is the realm's thickened (data/arenaMists.ts)
  hall?: string | null; // the boss whose hall the camera is in, if that hall has a mist of its own (data/hallLooks.ts; 2026-12-22)
  descent?: number | null; // how far down the Stairs of Slumber the investigator is, 0 at their head and 1 on their deepest floor, null off them (world/descent.ts; round 105)
  at?: { x: number; z: number }; // where the investigator stands: the banks are held still about them as their span eases (2026-12-15; the camera when not given)
  dark?: number; // 0–1: how deep the night is laid where the camera is (render/realmLook.ts): under a roof, the mist has no light of its own to speak of in the deep of it (round 58)
  night?: number; // 0–1: how deep it is laid out of doors, for the land's mist seen from under a roof (2026-12-30)
}

export interface VolumetricFog {
  update(camera: THREE.Camera, time: number, f: FogFrame): void;
  /** The next frame takes the place's own mist at once (the debug panel). */
  snap(): void;
}

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

/** How much faster than on a calm night the wind carries the mist when it blows with `gust` (1 calm; LIVING.gust more in a full gale): a full gale drives it LIVING.gale times as hard again. */
export const mistDrive = (gust: number): number => 1 + (LIVING.gale * Math.max(0, gust - 1)) / LIVING.gust;

/** The mist's thickness (a multiple of its place's own) with the rain just fallen: `thick` is what it was, `wet` how soaked the ground is; never past LIVING.thickMax, nor below what it was. */
export const thickAfterRain = (thick: number, wet: number): number => Math.min(thick * (1 + LIVING.afterRain * Math.min(1, Math.max(0, wet))), Math.max(thick, LIVING.thickMax));

/** The mist wanted where the investigator stands, in its realm's colour as it is now (data/looks.ts); in an open arena's court, the realm's thickened toward the court's own and in its colour; in a hall with a look of its own, that hall's. */
export function fogOf(region: string | null, enclosed: boolean, court?: Court | null, hall?: string | null): FogDef {
  const own = hall ? HALL_LOOKS[hall] : undefined;
  if (own) return { ...(FOGS[region ?? ''] ?? FOGS.hub), ...own.mist, color: own.look.mist };
  if (enclosed) return dungeonFogOf(region);
  const base: FogDef = { ...(FOGS[region ?? ''] ?? FOGS.hub), color: lookOf(region).mist };
  if (!court || court.share <= 0) return base;
  const [m, c] = [ARENA_MISTS[court.boss], COURT_LOOKS[court.boss]]; // (how thick it lies, and its colour: 2026-12-25)
  const lies = m ? { density: base.density * m.density, height: base.height * m.height, haze: base.haze * (m.haze ?? 1), patchy: m.patchy ?? base.patchy } : {};
  return easeFog(base, { ...base, ...lies, ...(c && { color: c.look.mist, moon: c.moon ?? base.moon }) }, court.share);
}

/** `from` turned toward `to` by share `k` (0–1). */
export function easeFog(from: FogDef, to: FogDef, k: number): FogDef {
  return {
    density: mix(from.density, to.density, k),
    height: mix(from.height, to.height, k),
    haze: mix(from.haze, to.haze, k),
    moon: mix(from.moon, to.moon, k),
    color: [mix(from.color[0], to.color[0], k), mix(from.color[1], to.color[1], k), mix(from.color[2], to.color[2], k)],
    patchy: mix(from.patchy, to.patchy, k),
    wind: [mix(from.wind[0], to.wind[0], k), mix(from.wind[1], to.wind[1], k)],
  };
}

/** The banks and the ceiling wanted where the investigator stands (data/fogBanks.ts): none under a roof or on the arena's test ground, thinned to
 * FORMATION.court where a horror is fought under the open sky: in its court, or in a boss's hall that has no roof (2026-12-28: the hilltop hall had
 * the valley's banks whole, and so had the two courts whose own mist is the realm's; they stood before the light that falls there and hid its foot). */
export function banksOf(region: string | null, enclosed: boolean, court?: Court | null, hall?: string | null): BankDef {
  if (enclosed || region === null) return NO_BANKS;
  const base = BANKS[region] ?? BANKS.hub;
  const share = hall ? 1 : court?.share ?? 0;
  if (share <= 0) return base;
  const k = 1 + (FORMATION.court - 1) * share;
  return { ...base, density: base.density * k, deck: base.deck * k };
}

/** `from` turned toward `to` by share `k` (0–1), every term of it: a realm's border is walked over (systems/population.ts regionAt), so
 * nothing may be taken at once (2026-12-15: a size and heights taken at once swapped the banks and dropped the ceiling in one frame). The
 * span's easing does not sweep the banks across the land: the frame keeps the noise under the camera still as it changes (`holdSpan`). */
export function easeBanks(from: BankDef, to: BankDef, k: number): BankDef {
  const out = { ...from };
  for (const key of Object.keys(to) as (keyof BankDef)[]) out[key] = mix(from[key], to[key], k);
  return out;
}

/** The drift (x or z) that keeps the noise at `at` (the investigator) where it was when the banks' scale goes from `was` to `now` (1 / span): the shader reads
 * (p - drift) * scale, about the world's origin, so a scale eased far from it slid the banks by hundreds of metres; this scales them about
 * the investigator, where a change of span is only a slow swelling or shrinking of the banks about them. */
export const holdSpan = (drift: number, at: number, was: number, now: number): number => (was === now ? drift : at - ((at - drift) * was) / now);

/** Metres the feet may move in one frame before it is taken for a journey (fast travel, a gate, a rising) and the ceiling is hung again at once. */
const LEAP = 3;

export function createVolumetricFog(post: PostPass): VolumetricFog {
  let now: FogDef | null = null; // the open air's
  let room: FogDef | null = null; // and a roofed room's
  let banks: BankDef | null = null;
  let ceiling = 0; // the ground the ceiling hangs over: the investigator's, followed slowly, so a climb takes them up into it
  let [bx, bz, bt] = [0, 0, 0]; // how far the wind has carried the banks, and their own time
  const field: { bank: number[]; deck: number[]; drift: number[]; ground: number; clock: number; rolls: number[] } = { bank: [0, 1, 1, 1], deck: [0, 0, 1, 1], drift: [0, 0, 0], ground: 0, clock: 0, rolls: [0, 0] };
  let ground = 0;
  let feet = 0; // the feet as the last frame had them
  const stood = { x: 0, z: 0 }; // ...and where they stood
  const arrived = createArrival();
  let roof = 0; // how far the lens has come in under a roof, eased: the wind that carries the mist dies down there
  const depth = { open: 0, room: 0 }; // how deep the night lies on each mist: eased, and held while the lens is with the other
  let veil = 1; // the share of its own light it keeps: less where a horror is fought (FOG.stage), eased the same way
  let wood = 0; // woodOf can switch from zero to a full thicket when the region changes under the player
  let last = -1;
  let [dx, dz] = [0, 0]; // how far the wind has carried the mist
  return {
    snap() {
      now = room = null;
      banks = null;
      last = -1; // (and the ground and the ceiling are taken again as they are)
    },
    update(_camera, time, f) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      if (arrived(time, f.region, !!f.at && Math.hypot(f.at.x - stood.x, f.at.z - stood.z) > SKY.jump)) now = room = banks = null; // (a journey, 2026-12-30: that land's own mist hangs there as it is first seen, as its sky does; it was the last land's for seconds, and no land came as its gate had shown it)
      if (f.at) [stood.x, stood.z] = [f.at.x, f.at.z];
      const [under, bare] = f.enclosed ? [f.hall, null] : [null, f.hall]; // (a boss's hall has a roof or has none)
      const want = fogOf(f.region, false, f.court, bare);
      const wantRoom = fogOf(f.region, true, null, under);
      const fade = Math.min(1, dt * FOG.ease);
      roof = now ? mix(roof, f.enclosed ? 1 : 0, fade) : f.enclosed ? 1 : 0;
      wood = now ? mix(wood, f.enclosed ? wood : f.wood ?? 0, fade) : f.wood ?? 0; // (the wood about a cellar's door stands, whoever has gone down)
      const kept = mix(1, FOG.stage, f.hall ? 1 : f.court?.share ?? 0);
      veil = now ? mix(veil, kept, fade) : kept;
      const deep = { open: f.enclosed ? f.night ?? depth.open : f.dark ?? 0, room: f.enclosed || !room ? f.dark ?? 0 : depth.room };
      for (const k of ['open', 'room'] as const) depth[k] = now ? mix(depth[k], deep[k], fade) : deep[k];
      now = now ? easeFog(now, want, fade) : want; // the first frame takes the place's own at once
      room = room ? easeFog(room, wantRoom, fade) : wantRoom;
      const leapt = Math.abs(f.ground - feet) > LEAP; // a journey: the low mist and the ceiling hang over the new ground at once, not a slow climb from the old
      feet = f.ground;
      ground = dt === 0 || leapt ? f.ground : mix(ground, f.ground, Math.min(1, dt * 2));
      const [wet, drive] = [f.wet ?? wetness.land, mistDrive(f.gust ?? worldUniforms.uWind.value)];
      const wind = [0, 1].map((i) => mix(now!.wind[i]! * drive, room!.wind[i]!, roof)); // (a roof has no wind)
      [dx, dz] = [dx + wind[0]! * dt, dz + wind[1]! * dt];
      const u = post.uniforms;
      const cavern = f.descent != null && f.at ? flameCavern(f.at.x, f.at.z) : undefined;
      u.uFlameCavern?.value.set(cavern?.x ?? 0, cavern?.z ?? 0, cavern?.half ?? 0);
      const gain = descentGain(f.descent);
      const nerves = f.setting * (1 + FOG.madness * f.stress);
      const thick = thickAfterRain(nerves * (1 + 1.1 * wood), wet) * gain; // a failing mind thickens it, and a wood, and rain (round 80), and the Stairs of Slumber (round 105; 120: from their head)
      const close = nerves * (1 + 1.1 * wood) * gain; // (and a room's: no rain falls there, but what stands under a wood is as close as it always was: a marsh's tomb had half its mist without)
      u.uFogLantern.value = FOG.lantern / gain ** SLUMBER.mist.lantern; // (round 123: the stairs' thick mist is dark, not lit over the whole picture by the lantern)
      u.uFogGlow.value = FOG.glow / gain ** SLUMBER.mist.lamps;
      const rise = descentRise(f.descent); // (round 120: the stairs' mist rises and evens out as it thickens, most of it in the first third)
      const [higher, evener] = [SLUMBER.mist.height * rise, 1 - SLUMBER.mist.patchy * rise];
      const hung = f.descent == null ? 0 : THREE.MathUtils.smoothstep(f.descent, ...SLUMBER.gulf.opens); // (how far it has sunk to the steps: where the stair is open to the gulf one looks out over it)
      const open = f.descent == null ? 1 : SLUMBER.gulf.open; // (the stair hangs in an emptiness: there is next to no mist where nothing is for it to lie on)
      u.uFog.value.set(now.density * thick * open, now.height + higher, ground - 0.3, now.patchy * evener);
      u.uCrypt?.value.set(room.density * close, mix(room.height + higher, SLUMBER.gulf.lies, hung), room.haze * close, room.patchy * evener);
      u.uCryptFloor?.value.set(1, Math.max(...room.color)); // (2027-01-02: on the stairs too, where it lay about the investigator and hid all that was under them: it lies on the steps; and its colour at full, as the land's below)
      u.uGulf?.value.set(f.descent == null ? 0 : 1, SLUMBER.gulf.falls);
      MIST.open = now.density * thick;
      MIST.thickness = f.enclosed ? 0 : MIST.open;
      u.uFogAir.value.set(now.haze * thick * open, mix(FOG.hazeHeight, SLUMBER.gulf.air, hung), now.moon, LIVING.swell * now.patchy); // (w: its banks swell and thin; a crypt's mist is still)
      u.uFogColor.value.set(...now.color).multiplyScalar(mistTone(depth.open, 0) * veil);
      if (u.uShaft) u.uShaft.value.w = Math.max(...now.color); // (the mist's colour at full, whatever the hour takes from it: what `FOG.bright` is a share of)
      const tone = mistTone(depth.room, 1) * veil;
      const shine = __DEMO__ || f.descent == null ? 0 : along(GULF.cosmos.seen, f.descent) * hung;
      const lit = (i: 0 | 1 | 2): number => room!.color[i] * tone + SLUMBER.gulf.shine[i] * shine * veil;
      u.uCryptColor?.value.set(lit(0), lit(1), lit(2), THRESHOLD.tide);
      if (shine > 0) u.uCryptFloor?.value.setY(Math.max(...room.color, ...SLUMBER.gulf.shine.map((c, i) => room!.color[i]! + c * shine)));
      u.uFogDrift.value.set(dx, dz, time);
      // 2026-12-15: the banks and the ceiling (data/fogBanks.ts): slower than the low mist, they swell, part and close of themselves, faster in a gale
      const wantBanks = banksOf(f.region, false, f.court, bare); // (they stand over the land all the while: the march lets them into no room)
      const scaleWas = banks ? 1 / banks.span : 0;
      banks = banks ? easeBanks(banks, wantBanks, fade) : wantBanks;
      const pivot = f.at ?? _camera.position; // (about the investigator, whom the low mist and the ceiling follow too: a cutscene's lens may stand far off)
      if (scaleWas > 0) [bx, bz] = [holdSpan(bx, pivot.x, scaleWas, 1 / banks.span), holdSpan(bz, pivot.z, scaleWas, 1 / banks.span)];
      if (dt === 0 || leapt) ceiling = f.ground;
      else if (!f.enclosed) ceiling = mix(ceiling, f.ground, Math.min(1, dt * FORMATION.ceilingEase)); // (a crypt is gone down into, and not the sky)
      [bx, bz, bt] = [bx + now.wind[0] * dt * drive * FORMATION.drift, bz + now.wind[1] * dt * drive * FORMATION.drift, bt + dt * drive * FORMATION.morph];
      const bthick = Math.min(thickAfterRain(f.setting * (1 + FOG.madness * f.stress) * (1 + 0.5 * wood), wet), f.setting * FORMATION.thickMax);
      field.bank = [banks.density * bthick, banks.top, coverLevel(banks.cover), 1 / banks.span];
      field.deck = [banks.deck * bthick, ceiling + banks.deckBase, banks.deckDepth, coverLevel(banks.deckCover)];
      field.drift = [bx, bz, bt];
      field.rolls = [dx * FORMATION.drift, dz * FORMATION.drift];
      field.ground = ground - 0.3;
      field.clock = time;
      u.uBank?.value.set(...(field.bank as [number, number, number, number]));
      u.uDeck?.value.set(...(field.deck as [number, number, number, number]));
      const [o0, o1] = FORMATION.skyOpen;
      const k = Math.min(1, Math.max(0, (f.stress - o0) / (o1 - o0)));
      u.uBankDrift?.value.set(bx, bz, bt, k * k * (3 - 2 * k));
      MIST.bank = f.enclosed ? 0 : formationAt(field as unknown as BankField, _camera.position.x, ground + 1.3, _camera.position.z);
    },
  };
}

/** The share of the mist's own light that survives a night laid `dark` deep (0: all of it): down to NIGHT_DARK.fog of it in the deepest, under a roof, and NIGHT_DARK.openFog in the open air; `roof`, how far under a roof the mist is (a share, eased as the mist is, so a threshold is crossed over a moment, not a frame). */
export const mistTone = (dark: number, roof: number | boolean = 0): number => 1 - Math.min(1, Math.max(0, dark)) * (1 - mix(NIGHT_DARK.openFog, NIGHT_DARK.fog, Math.min(1, Math.max(0, Number(roof)))));

/** How thick the mist is about the investigator now (the density at the ground, as drawn: round 35, for what looks out of it). */
export const MIST = { thickness: 0, bank: 0, open: 0 }; // bank: the density of the banks and the ceiling about the investigator (2026-12-15); open: the open air's, wherever the lens is (2026-12-30)

/** How wooded the land is where the camera stands (0 in a clearing, and on any ground but grass and leaves), for the mist that gathers among trees (round 35). */
export function woodOf(region: string | null, x: number, z: number): number {
  const t = getRegion(region ?? '')?.biome.texture;
  return t === 'grass' || t === 'leaves' ? strewn(x, z) : 0;
}

/**
 * The realms' living wonders (2026-12-31; docs/SKIES.md, Part II; data/wonders.ts): made and moved in one place, so the open world's life (render/worldLife.ts) holds a line for them.
 * What they share is here: whose land the investigator is in, how long he has stood still, and how far a fight has sent them off. Render only: they read the game and write none of it.
 */

import type * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { GROWTHS, MEDUSAE, PEACE } from '../../data/wonders';
import type { Weather } from '../../systems/weather';
import { darkOf, phaseOf } from '../../systems/clock';
import { hunterBy } from '../hunters';
import type { Game } from '../../systems/components';
import { companionStanding } from '../../systems/coop';
import { madnessOf } from '../../systems/sanity';
import { regionAt } from '../../world/worldMap';
import type { GameAudio } from '../audio/gameAudio';
import type { SplashFx } from '../splashFx';
import { createCityMemory } from './cityMemory';
import { createCloaks, createWhites } from './butterflies';
import { createDispersed } from './dispersed';
import { createElmo } from './elmo';
import { createFlecks, type Flecks } from './flecks';
import { createFlock } from './flock';
import { createGlowGrowths } from './glowGrowths';
import { createGlowLights, type GlowLights } from './glowLights';
import { createHighBirds } from './highBirds';
import { createInkThings } from './inkThings';
import { createLampFlowers } from './lampFlowers';
import { createMagah } from './magah';
import { createMedusaRing } from './medusaRing';
import { createLakeFish } from './lakeFish';
import { createLotos } from './lotos';
import { createMarsh } from './marsh';
import { createMedusae } from './medusae';
import type { Seen } from './medusaLife';
import { createPack } from './pack';
import { createPenguins } from './penguins';
import { createPigeons } from './pigeons';
import { createSeaGlow } from './seaGlow';
import { createSeaLice } from './seaLice';
import { createShapes4 } from './shapes4';
import { createShoal } from './shoal';
import { createSnowDevils } from './snowDevils';
import { createSwarms } from './swarms';
import { createThrong } from './throng';
import { createUpWater } from './upWater';
import type { Wonder } from './wonder';
import { createWoodShine } from './woodShine';

export interface Wonders {
  update(camera: THREE.Camera, time: number, hidden: boolean): void;
  /** Where each kind of them is now, nearest first (tools/wonder_shots.mjs). */
  readonly places: () => Readonly<Record<string, readonly V3[]>>;
  /** Whose recordings are wanted where he stands (data/creatureSets.ts). */
  voices(): readonly string[];
  /** Has one that comes but now and then come now (the same). */
  call(name: string): void;
}

/** Whether a foe within `PEACE.reach` metres of `me` is after somebody. */
export const fought = (g: Game, me: V3): boolean => !!hunterBy(g, me, PEACE.reach);

/** How much of each of the weather's ways there is. */
export function skyOf(w: Pick<Weather, 'kind' | 'amount'> | undefined): { rain: number; storm: number; gale: number } {
  const of = (...kinds: string[]): number => (w && kinds.includes(w.kind) ? w.amount : 0);
  return { rain: of('rain', 'storm'), storm: of('storm'), gale: of('gale', 'storm') };
}

const middle = (all: readonly V3[]): V3 => ({ x: all.reduce((s, m) => s + m.x, 0) / all.length, y: all.reduce((s, m) => s + m.y, 0) / all.length, z: all.reduce((s, m) => s + m.z, 0) / all.length });

/** The Dreamlands' company: the medusae, the rings they leave in the air as they pull and answer, and the lamp-flowers that open under them. */
function drifting(scene: THREE.Object3D, g: Game, lights: GlowLights, audio: Pick<GameAudio, 'sampleAt' | 'recipe'>, now: () => number): readonly Wonder[] {
  const rings = createMedusaRing(audio);
  const medusae = createMedusae(scene, lights, (m, what) => (what === 'pulls' ? rings.breath(m) : rings.ring(m, now(), what === 'answers')));
  const flowers = createLampFlowers(scene, lights);
  g.events.on('Shot', ({ from }) => medusae.start(from));
  g.events.on('Hit', ({ target, outcome }) => {
    const at = outcome === 'dodged' ? undefined : g.ecs.c.transform.get(target)?.pos;
    if (at) medusae.start(at);
  });
  g.events.on('Broke', ({ at }) => medusae.start(at));
  return [
    {
      names: ['medusae', 'great'], regions: [MEDUSAE.region],
      update: (f, here) => medusae.update(f.eye, f.dt, f.time, f.seen, !here),
      places: (name) => medusae.companies().filter((c) => c.great === (name === 'great')).map((c) => middle(c.members)),
    },
    {
      names: ['flowers'], regions: [MEDUSAE.region],
      update: (f, here) => flowers.update(f.eye, f.dt, f.seen, medusae.companies().flatMap((c) => (c.great ? [] : c.members)), !here),
      places: flowers.beds,
    },
  ];
}

/** What glows where it grows, each kind in its own realm. */
const growing = (scene: THREE.Object3D, lights: GlowLights, flecks: Flecks): readonly Wonder[] => (Object.keys(GROWTHS) as (keyof typeof GROWTHS)[]).map((kind) => {
  const view = createGlowGrowths(scene, lights, kind, kind === 'gardens' ? flecks : undefined);
  return { names: [kind], regions: [GROWTHS[kind].region], update: (f, here) => view.update(f.eye, f.dt, f.time, f.seen, !here), places: view.places };
});

export function createWonders(scene: THREE.Scene, g: Game, audio: Pick<GameAudio, 'sampleAt' | 'recipe' | 'beast'>, water: Pick<SplashFx, 'plop' | 'seethe'>, cap: () => number = () => 1): Wonders {
  let last = -1;
  const lights = createGlowLights(200);
  scene.add(lights.mesh);
  const flecks = createFlecks(4000);
  scene.add(flecks.mesh);
  const all: Wonder[] = [
    createElmo(flecks, lights),
    createCloaks(scene),
    // what lives in a realm the demo has not stands in here: nobody makes it there, and so its code, its shaders and its numbers are left out of it whole (docs/DEMO_BUILD.md)
    ...(__DEMO__ ? [] : [
      ...drifting(scene, g, lights, audio, () => last),
      ...growing(scene, lights, flecks),
      createWoodShine(scene, lights, 'foxfire', 'foxfire'),
      createWoodShine(scene, lights, 'oaks', 'oaks'),
      createLotos(scene, lights, flecks),
      createSwarms(flecks, lights),
      createMarsh(scene),
      createSeaGlow(g, flecks),
      createThrong(scene, flecks, lights),
      createUpWater(scene, g),
      createSeaLice(scene, g),
      createShoal(scene, water, flecks, audio),
      createLakeFish(scene, lights),
      createPack(scene, flecks),
      createShapes4(scene, lights),
      createSnowDevils(scene, g, audio),
      createCityMemory(scene, g, lights, audio),
      createDispersed(scene, g, lights, flecks),
      createPigeons(scene, g, audio),
      createMagah(scene, audio),
      createWhites(scene),
      createPenguins(scene, g, audio),
      createHighBirds(scene),
    ]),
    createFlock(scene, g, audio),
    createInkThings(),
  ];

  const seen: Seen & { region: string | null } = { me: { x: 0, y: 0, z: 0 }, still: 0, peace: 1, region: null };
  const eye = { x: 0, z: 0 };
  const beside = new Map<number, { x: number; z: number; of: ReadonlySet<string> }>();
  /** Whether one of these realms is to be seen from where the picture is taken, no farther off than `reach`. */
  const over = (regions: readonly string[], reach: number): boolean => {
    const { x, z } = eye;
    let b = beside.get(reach);
    if (!b || Math.hypot(b.x - x, b.z - z) > 2) {
      const of = new Set<string>();
      for (let k = 0; k < 8; k++) {
        const r = regionAt(x + Math.cos((k * Math.PI) / 4) * reach, z + Math.sin((k * Math.PI) / 4) * reach);
        if (r) of.add(r.id);
      }
      beside.set(reach, (b = { x, z, of }));
    }
    return regions.some((id) => b.of.has(id));
  };
  return {
    places: () => {
      const off = (p: V3): number => Math.hypot(p.x - seen.me.x, p.z - seen.me.z);
      return Object.fromEntries(all.flatMap((w) => w.names.map((name) => [name, [...w.places(name)].sort((p, q) => off(p) - off(q))])));
    },
    voices: () => all.flatMap((w) => (w.heard && seen.region !== null && w.regions.includes(seen.region) ? w.heard : [])),
    call: (name) => all.find((w) => w.names.includes(name))?.call?.(name),
    update(camera, time, hidden) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const at = g.ecs.c.transform.get(g.player.id)?.pos;
      if (at) {
        const went = dt > 0 ? Math.hypot(at.x - seen.me.x, at.z - seen.me.z) / dt : 0;
        seen.still = went > 0.25 ? 0 : seen.still + dt;
        seen.me = { x: at.x, y: at.y, z: at.z };
      }
      const mate = companionStanding(g) ? g.ecs.c.transform.get(g.coop!.seat.id)?.pos : undefined;
      seen.other = mate && { x: mate.x, y: mate.y, z: mate.z };
      const quiet = !fought(g, seen.me);
      seen.peace = Math.min(1, Math.max(0, seen.peace + (quiet ? dt / PEACE.back : -dt / PEACE.off)));
      const region = hidden ? null : g.overworld?.region ?? null;
      seen.region = region;
      const m = camera.matrixWorld.elements;
      [eye.x, eye.z] = [camera.position.x, camera.position.z];
      const f = { eye: camera.position, ahead: Math.atan2(-m[8]!, -m[10]!), dt, time, seen, dark: darkOf(phaseOf(time)), ...skyOf(g.overworld?.weather), mind: madnessOf(Math.max(g.mind.sanity, 100 * (1 - cap()))), region };
      lights.begin();
      flecks.begin();
      for (const w of all) w.update(f, region !== null && (w.regions.includes(region) || (w.reach !== undefined && over(w.regions, w.reach))));
      flecks.end();
      lights.end();
    },
  };
}

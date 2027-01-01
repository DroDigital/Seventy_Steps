/**
 * The realms' living wonders (2026-12-31; docs/SKIES.md, Part II; data/wonders.ts): made and moved in one place, so the open world's life (render/worldLife.ts) holds a line for them.
 * What they share is here: whose land the investigator is in, how long he has stood still, and how far a fight has sent them off. Render only: they read the game and write none of it.
 */

import type * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { GROWTHS, MEDUSAE, PEACE } from '../../data/wonders';
import { darkOf, phaseOf } from '../../systems/clock';
import type { Game } from '../../systems/components';
import { madnessOf } from '../../systems/sanity';
import type { GameAudio } from '../audio/gameAudio';
import { createElmo } from './elmo';
import { createFlecks, type Flecks } from './flecks';
import { createGlowGrowths } from './glowGrowths';
import { createGlowLights, type GlowLights } from './glowLights';
import { createLampFlowers } from './lampFlowers';
import { createMedusae } from './medusae';
import { createSeaGlow } from './seaGlow';
import { createSwarms } from './swarms';
import type { Wonder } from './wonder';

export interface Wonders {
  update(camera: THREE.Camera, time: number, hidden: boolean): void;
  /** Where each kind of them is now, nearest first (tools/wonder_shots.mjs). */
  readonly places: () => Readonly<Record<string, readonly V3[]>>;
}

/** Whether a foe within `PEACE.reach` metres of `me` is after somebody. */
export function fought(g: Game, me: V3): boolean {
  for (const [id, brain] of g.ecs.c.brain) {
    if (brain.state !== 'engage' || g.ecs.c.dead.has(id)) continue;
    const p = g.ecs.c.transform.get(id)?.pos;
    if (p && Math.hypot(p.x - me.x, p.z - me.z) < PEACE.reach) return true;
  }
  return false;
}

const middle = (all: readonly V3[]): V3 => ({ x: all.reduce((s, m) => s + m.x, 0) / all.length, y: all.reduce((s, m) => s + m.y, 0) / all.length, z: all.reduce((s, m) => s + m.z, 0) / all.length });

/** What a wonder is made with: where it is hung, the game it reads, and the sparks and the small lights they all share. */
interface Made {
  scene: THREE.Object3D;
  g: Game;
  audio: Pick<GameAudio, 'sampleAt' | 'recipe'>;
  lights: GlowLights;
  flecks: Flecks;
}

/** The Dreamlands' company: the medusae, and the lamp-flowers that open under them. */
function drifting({ scene, g, lights }: Made): readonly Wonder[] {
  const medusae = createMedusae(scene, lights, () => undefined);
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

/** What grows and shines of itself in a realm. */
function growing({ scene, lights }: Made, kind: keyof typeof GROWTHS): Wonder {
  const view = createGlowGrowths(scene, lights, kind);
  return { names: [kind], regions: [GROWTHS[kind].region], update: (f, here) => view.update(f.eye, f.dt, f.time, f.seen, !here), places: view.places };
}

/**
 * The wonders by the realm whose they are, each made when the world is. A new one goes to its realm here (one of several realms: under a word that is no realm's), for the demo's build cuts this
 * table by its keys, and with a wonder that nobody makes go its code, its shader and its numbers (tools/demo/rules/world.ts, docs/DEMO_BUILD.md).
 */
const REALM_WONDERS: Readonly<Record<string, (m: Made) => readonly Wonder[]>> = {
  arkham: (m) => [createElmo(m.flecks, m.lights)],
  dunwich: (m) => [createSwarms(m.flecks, m.lights)],
  innsmouth: (m) => [createSeaGlow(m.g, m.flecks)],
  vermont: (m) => [growing(m, 'foxfire')],
  dreamlands: (m) => [...drifting(m), growing(m, 'dream')],
  yuggoth: (m) => [growing(m, 'gardens')],
};

export function createWonders(scene: THREE.Object3D, g: Game, audio: Pick<GameAudio, 'sampleAt' | 'recipe'>): Wonders {
  const lights = createGlowLights(200);
  scene.add(lights.mesh);
  const flecks = createFlecks(2600);
  scene.add(flecks.mesh);
  const all: readonly Wonder[] = Object.values(REALM_WONDERS).flatMap((make) => make({ scene, g, audio, lights, flecks }));

  let last = -1;
  const seen = { me: { x: 0, y: 0, z: 0 }, still: 0, peace: 1 };
  return {
    places: () => {
      const off = (p: V3): number => Math.hypot(p.x - seen.me.x, p.z - seen.me.z);
      return Object.fromEntries(all.flatMap((w) => w.names.map((name) => [name, [...w.places(name)].sort((p, q) => off(p) - off(q))])));
    },
    update(camera, time, hidden) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const at = g.ecs.c.transform.get(g.player.id)?.pos;
      if (at) {
        const went = dt > 0 ? Math.hypot(at.x - seen.me.x, at.z - seen.me.z) / dt : 0;
        seen.still = went > 0.25 ? 0 : seen.still + dt;
        seen.me = { x: at.x, y: at.y, z: at.z };
      }
      const quiet = !fought(g, seen.me);
      seen.peace = Math.min(1, Math.max(0, seen.peace + (quiet ? dt / PEACE.back : -dt / PEACE.off)));
      const region = hidden ? null : g.overworld?.region ?? null;
      const f = { eye: camera.position, dt, time, seen, dark: darkOf(phaseOf(time)), mind: madnessOf(g.mind.sanity), region };
      lights.begin();
      flecks.begin();
      for (const w of all) w.update(f, region !== null && w.regions.includes(region));
      flecks.end();
      lights.end();
    },
  };
}

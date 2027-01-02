/**
 * The open world's own life (playtest round 18: nothing in it moved of itself), drawn over the
 * simulation: its small creatures (fauna.ts), what crosses its sky (skyLife.ts), the lightning where
 * storms roll (lightning.ts), and the glimmer of things worth finding (glints.ts). Made and updated
 * in one place, so the frame loop (main.ts) holds a line for it. Read-only on the simulation.
 */

import type { Entity } from '../core/ecs';
import type * as THREE from 'three';
import type { Game } from '../systems/components';
import { engagedFights } from '../systems/bossFight';
import { phaseOf } from '../systems/clock';
import { madnessOf } from '../systems/sanity';
import { seaChopNow } from '../systems/seaChop';
import { openPlace } from '../world/gloom';
import { seesOut } from '../world/openings';
import type { GameAudio } from './audio/gameAudio';
import { createArenaAir } from './arenaAir';
import { createAtmosphere } from './atmosphere';
import { createBeacons } from './beacons';
import { createPoiFx } from './poiFx';
import { createCourtLife } from './courtLife';
import { createDarkDancers } from './darkDancers';
import { createCreatureAir } from './creatureAir';
import { createCreatureTracks } from './creatureTracks';
import { createRodFx } from './rodFx';
import { createSignalFx } from './signalFx';
import type { Beams } from './beams';
import type { GroundFx } from './groundFx';
import { createSkyStrikeFx, type SkyStrikeFx } from './skyStrikeFx';
import { SEA } from './sea';
import { createBossFog } from './bossFog';
import { createDemoMist } from './demoMist';
import { createChimneys } from './chimneys';
import { createFireLife } from './fireLife';
import { createDoors } from './doorViews';
import { createShortcutViews } from './shortcutViews';
import { createLurkFx } from './lurkFx';
import { createFauna, type Fauna } from './fauna';
import { createCandleViews } from './candleViews';
import { createFoeLootViews, type FoeLootViews } from './foeLootViews';
import type { Figure } from './figures';
import { createGlints } from './glints';
import { LIGHT_NERVES } from './worldLights';
import { createLandings } from './landings';
import { createLightning, type Lightning } from './lightning';
import type { Particles } from './particles';
import { createNightFx } from './nightFx';
import { createOmenFx } from './omenFx';
import { createBossFootfalls } from './bossFootfalls';
import { createCreatureAura } from './creatureAura';
import { createBossAuras } from './bossAuras';
import type { BossPresence } from './bossPresence';
import { createPresence } from './presence';
import type { PostPass } from './postPass';
import { createSkyLife } from './skyLife';
import { createLaidLights } from './laidLights';
import { createShutInLife } from './shutInLife';
import { createWatchers } from './watchers';
import { createCompany, type Company } from './company/company';
import { createRoadSights } from './roadSights';
import { createWakingView, type WakingView } from './wakingView';
import { createWrongWindow, type WrongWindow } from './wrongWindow';
import { createDragTentacle } from './dragTentacle';
import { createSplashFx } from './splashFx';
import { createWading } from './wading';
import { worldUniforms } from './worldMaterial';
import { createSeaSights } from './seaSights';
import { overcastOf } from './horizonGlow';
import { createWayFx } from './wayFx';
import { createVigilMarks } from './vigilMarks';
import { createWayViews } from './wayViews';
import { createTrapViews } from './trapViews';
import { createVialViews } from './vialViews';
import { createWeatherFx } from './weather';
import type { Skyline } from './skyline';
import type { WorldLights } from './worldLights';
import type { SpriteAtlas } from './sprites/atlas';
import { createCryptFx } from './yaddithGho/cryptFx';

export interface WorldLife {
  /** Each drawn frame, once the night's light is set; `enclosed`: under a dungeon's roof; `alpha`: how far the picture is from the last step to the next, as the bodies are drawn at it. */
  update(camera: THREE.Camera, time: number, enclosed: boolean, alpha: number, gloom?: number): void;
  readonly fauna: Fauna;
  readonly company: Company;
  readonly wrong: WrongWindow; // (the tools)
  readonly waking: WakingView;
  readonly foeLoot: FoeLootViews;
  /** The sky's flash and its thunder (a horror's death may call it down: render/bossDeathFx.ts). */
  readonly lightning: Lightning;
}

export interface LifeParts {
  bodies: () => Iterable<readonly [Entity, Figure]>; // the people and the finds as they are drawn and posed this frame (actorViews.ts)
  sky: THREE.Mesh; // the sky dome, whose haze the lightning brightens
  post: PostPass; // the post pass, whose mist it lights
  sheet: { atlas: SpriteAtlas; texture: THREE.Texture }; // the creatures' sprites, for the great winged things
  skyline: Skyline; // the far silhouettes, given a false one by a failing mind (round 26)
  particles: Particles; // dust and grit (round 26: what a colossus throws up)
  lights: WorldLights; // the fires that give off smoke and embers (round 79)
  ground: GroundFx; // the marks on the ground, where a bolt of lightning leaves its scar and a ring of light warns of it (round 52)
  beams: Beams; // whose ribbons draw a bolt of lightning
  creatures: { presence: BossPresence; painted: ReadonlyMap<Entity, number>; figure(id: Entity): { bottom: number; top: number } | undefined }; // a horror's phase and voice, and where its painted body stands (round 83: its aura and footfalls)
}

export function createWorldLife(scene: THREE.Scene, g: Game, audio: GameAudio, parts: LifeParts): WorldLife {
  const fauna = createFauna(scene, g, (voice, at, who) => audio.cry(voice, at, 1, who));
  const company = createCompany(scene, g, audio); // 2027-01-02: what comes to the investigator of itself on the road of those he stood by (docs/OUTSIDENESS.md 8.5)
  const given = createRoadSights(g, parts.particles); // 2027-01-02: what whoever goes the tall man's road sees that others do not (docs/OUTSIDENESS.md 7.2)
  const wrong = createWrongWindow(scene, g); // 2027-01-02: one window lit that is dark (docs/OUTSIDENESS.md 6.2)...
  const waking = createWakingView(g); // ...and how the picture comes back when he has walked in his sleep (6.3)
  const sky = createSkyLife(scene, g, fauna, parts.sheet, (voice, at, who) => audio.cry(voice, at, 1.4, who));
  let eye: THREE.Camera | null = null; // the camera of the last frame, for the bolts drawn on the far ground
  let strikes: SkyStrikeFx | null = null;
  const lightning = createLightning(parts.sky, parts.post, (gain) => audio.thunder(gain), (far) => void (eye && strikes?.distant(far, eye)));
  strikes = createSkyStrikeFx(g, parts.particles, parts.ground, parts.beams, lightning); // round 52: a thunderstorm's bolts on the ground, a ring of light before them
  const glints = createGlints(scene, g);
  const foeLoot = createFoeLootViews(scene, g, { particles: parts.particles, audio }); // 2026-12-28: what the ordinary foes leave
  const vials = createVialViews(scene, g, { particles: parts.particles, audio, figures: parts.bodies }); // 2026-12-28: a Silver Vial's coming, its light and its sound
  const candles = createCandleViews(scene, g); // the candles before the horrors' fog (round 45)
  const watchers = createWatchers(scene, g);
  const shutIns = createShutInLife(g); // 2026-12-28: what a lit window's curtains show of whoever is behind them, which is next to nothing
  const laidLights = createLaidLights(scene, g, parts.lights); // 2026-12-28: the window that is lit once a thing was put under its door
  const omens = createOmenFx(g, parts.sky, parts.post, audio);
  const presence = createPresence(g, parts.particles, audio); // round 26: what a colossus does to the ground and the air
  const beacons = createBeacons(scene, g); // round 26: pale columns over the Elder Signs not yet found
  const poiFx = createPoiFx(scene, g); // round 61: a place's wrongness, drawn where it stands
  const night = createNightFx(g, parts.sky, parts.post); // round 26: the moon's course, and the grey of the last hour
  const weather = createWeatherFx(scene, g, parts.particles); // round 26: rain, gale and motes
  const sights = createSeaSights(scene, { // round 30, 2026-12-31: what is seen now and then on the sea and in it
    ground: (x, z) => g.world.ground(x, z),
    stands: (x, z, within) => !!g.overworld?.region && parts.skyline.blocks(g.overworld.region, x, z, within),
    spawn: (p) => parts.particles.spawn(p),
    sound: (set, gain, pitch) => audio.far(set, gain, pitch),
  });
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug')) Object.assign(window, { seaSights: sights });
  const drag = createDragTentacle(scene, g, parts.particles); // round 55: the one that takes hold of the investigator in the water...
  const splash = createSplashFx(g, parts.particles); // ...and what the water throws up as they go in
  const wading = createWading(g); // 2026-12-23: and the rings of a body that wades, in any water
  const doors = createDoors(scene, g, audio); // round 27: a door in each doorway that has one
  const shortcuts = createShortcutViews(scene, g, audio); // round 127: the barred doors of the shortcuts
  createLurkFx(g, parts.particles, audio); // round 127: an ambush sprung, a body landing off a ledge
  const fog = createBossFog(scene, g, parts.particles, audio); // round 27: a wall of mist before each horror
  const demoMist = g.demo ? createDemoMist(scene) : null; // round 56: the demo's edge, a bank of mist
  const chimneys = createChimneys(parts.particles); // round 34: smoke from the chimneys of the houses that stand
  const fires = createFireLife(parts.particles, parts.lights); // round 79: the smoke and embers of the fires
  const air = createArenaAir(g, parts.particles); // round 61: what drifts in an arena's air
  const crypt = __DEMO__ ? null : createCryptFx(g, parts.particles); // 2026-12-22: the fire under Ghatanothoa's hall
  const ways = createWayViews(scene, g); // round 62: the plates, tablets and lights of the trails to the open arenas
  const wayFx = createWayFx(g, parts.particles, parts.ground); // ...and their rings, bursts and blight
  const traps = createTrapViews(scene, g, parts.particles); // 2026-11-27: the dungeons' traps: spikes, darts, blades, jets, slabs, boulders, vents, eyes
  createVigilMarks(g, parts.ground); // round 64: a vigil's ring, and how far it is kept
  const rods = createRodFx(g, parts.particles, parts.beams, lightning); // round 67: the bolts that leap to a walled court's lightning rods
  const court = createCourtLife(scene, g, parts.particles); // round 68: a court's river and its mists, a dam's spillway and its dust (round 75: and its pools)
  const signals = createSignalFx(g, parts.particles, parts.beams); // round 75: what a court does now and then: a pulse run from point to point, an arc between pylons
  const atmosphere = createAtmosphere({ scene, g, audio, parts }); // round 80: the sky, the mist, the air, the ground and the horizon deepened (render/atm/)
  const tracks = createCreatureTracks(scene, g); // round 83: the prints of the people and creatures that walk soft ground (the investigator's are round 80's, render/atm/steps.ts)...
  const bodyAir = createCreatureAir(g, parts.particles); // ...and a creature's cold breath and the dust of its running
  const landings = createLandings(g, parts.particles, presence.felt); // 2026-12-24: a great body's weight coming down
  const footfalls = createBossFootfalls(g, parts.particles, presence.felt); // a colossus's stride: dust, and the ground answering
  const aura = createCreatureAura(g, parts.particles, parts.creatures.figure, parts.creatures.presence); // what the great ones give off
  const bossAuras = createBossAuras(scene, g, parts.creatures.figure, parts.creatures.painted, parts.creatures.presence);
  const dancers = __DEMO__ ? null : createDarkDancers(scene, g, parts.sky); // 2026-12-24: others like it, seen all round a horror's place (data/darkDancers.ts)
  return {
    fauna,
    company,
    wrong,
    waking,
    foeLoot,
    lightning,
    update(camera, time, enclosed, alpha, gloom) {
      eye = camera;
      waking.update(camera, time); // (before all that is drawn for where it stands)
      SEA.chop.value = seaChopNow(g); // the wind raises the sea, slowly (round 30; the simulation eases it, round 55: a body in the water floats on what is drawn). Before anything is set on the water: the tentacles are placed on the surface the sea is drawn at
      strikes?.update(time);
      const outside = !enclosed && !!g.overworld;
      const seen = !!g.overworld && seesOut(camera.position.x, camera.position.z); // (2026-12-30: what lives out of doors is there still, seen out of a doorway from within)
      fauna.update(camera, time, !seen);
      company.update(camera, time, seen);
      given.update(time);
      wrong.update(camera, time, seen);
      sky.update(camera, time, !seen);
      lightning.update(time, g.overworld?.region ?? null, !outside, g.overworld?.weather);
      beacons.update(camera, time, !seen);
      poiFx.update(camera, time, !seen);
      night.update(time, enclosed, gloom, enclosed ? 'land' : openPlace(camera.position.x, camera.position.z));
      LIGHT_NERVES.madness = madnessOf(g.mind.sanity); // the flames waver harder in a failing mind's world
      weather.update(camera, time, !seen, !outside);
      chimneys.update(camera, time, !seen);
      fires.update(camera.position, time);
      air.update(camera, time, !outside);
      crypt?.update(camera.position, time);
      ways.update(camera.position, time, !seen);
      wayFx.update(time, camera.position);
      traps.update(camera.position, time, !g.overworld);
      rods.update(camera.position, time, !seen);
      court.update(camera.position, time, !seen);
      signals.update(camera.position, time, !seen);
      tracks.update(camera.position, time, alpha, !outside);
      bodyAir.update(camera.position, time, alpha, !outside);
      footfalls.update(camera.position, alpha, !outside, time);
      aura.update(camera.position, time, alpha);
      bossAuras.update(camera, time, alpha);
      dancers?.update(time, alpha, enclosed);
      sights.update(time, {
        region: g.overworld?.region ?? null, camera, hidden: !seen, madness: madnessOf(g.mind.sanity), overcast: overcastOf(g.overworld?.weather), phase: phaseOf(time),
        calm: outside && engagedFights(g).length === 0 && g.player.listening === null,
      });
      drag.update(time, alpha);
      splash.update(time);
      wading.update(camera.position, time, worldUniforms.uTime.value as number);
      fog.update(camera, time, !g.overworld);
      demoMist?.update(camera, time, !seen);
      doors.update(camera, time, !g.overworld);
      shortcuts.update(camera, time, !g.overworld);
      glints.update(camera.position, time, !g.overworld);
      foeLoot.update(camera.position, time, alpha);
      vials.update(camera.position, time, alpha);
      candles.update(camera.position, time, !g.overworld);
      shutIns.update(time);
      laidLights.update(time);
      landings.update(camera.position, time);
      presence.update(camera, time);
      omens.update(time);
      parts.skyline.wrong(Math.min(1, Math.max(0, 1 - g.mind.sanity / 100)));
      watchers.update(camera, time, !outside, () => audio.sample('whisper', { gain: 0.5, pitch: 0.8 })); // round 26: what a failing mind makes of the dark
      atmosphere.update(camera, time, enclosed, alpha, gloom); // round 80: last, over what the rest has set
    },
  };
}

/**
 * Entry: the title screen, then the open world (saved to localStorage; `?fresh` skips the title and
 * starts anew), the combat arena (`?arena`, or `?spawn=<id>[&variant=eldritch|boss]` to add a roster
 * creature), `?bestiary`, or the `?look` test. `?debug` shows the debug panel (as the arena does)
 * and exposes the game on `window`; `?outside=<stage>` puts the investigator that far along the Tall
 * Man's path (0 to 5: systems/outsideLever.ts), `?stands=<step>` along the other road (systems/standingLever.ts). Settings, the audio engine and the veil outlive the title
 * screen (shell.ts); the world is made under the veil in steps, a frame drawn between them so its
 * sign breathes and its line fills (loading.ts), and every long jump after passes under it (journeys.ts).
 */

import { t } from './core/i18n';
import { PerspectiveCamera, type ShaderMaterial, Vector3 } from 'three';
import { createInput, emptyInput } from './core/input';
import { startLoop } from './core/loop';
import { darkOf, phaseOf } from './systems/clock';
import { waterAbout } from './render/reflection';
import { brightnessGamma, CLOCK, LIGHT, RENDER, SIM, type DifficultyId } from './data/tuning';
import type { Variant } from './data/registry';
import type { Stage } from './data/asks/types';
import type { Standing } from './data/standing';
import { EDITION } from './data/edition';
import { cameraModeOf } from './data/cameraModes';
import { setCameraMode } from './systems/camera';
import { createActorViews } from './render/actorViews';
import { everyAsset } from './render/assets';
import { createGameAudio } from './render/audio/gameAudio';
import { playMenuMusic } from './render/audio/music';
import { createBossFx } from './render/bossFx';
import { createBossDeathFx } from './render/bossDeathFx';
import { createCinema } from './render/cinema';
import { createDirector, wakeKneeling } from './render/cinemaDirector';
import { createCombatFx } from './render/combatFx';
import { createHoofFx } from './render/hoofFx';
import { createEchoFx } from './render/echoFx';
import { createLootTake } from './render/lootTake';
import { createImpactFx } from './render/impactFx';
import { createStruckView } from './render/struckView';
import { bloodOfHim } from './render/struckWounds';
import { createShadows } from './render/shadows';
import { createFinaleLook } from './render/finaleLook';
import { endingSanity } from './render/finaleMind';
import { createSignViews } from './render/signViews';
import { createSignCallViews } from './render/signCallViews';
import { createPortalViews } from './render/portalViews';
import { createStepThrough } from './render/stepThrough';
import { createRealmLook } from './render/realmLook';
import { createSky } from './render/sky';
import { createMistWakes } from './render/mistWakes';
import { createIndoors } from './render/indoors';
import { createMistCurrent } from './render/mistCurrent';
import { createSwingTrails } from './render/swingTrails';
import { courtHere } from './render/courtMist';
import { vaultView } from './render/vaults/vaultView';
import { createVolumetricFog, woodOf } from './render/volumetricFog';
import { descentAt } from './world/descent';
import { createWorldLife } from './render/worldLife';
import { weatherHaze } from './render/weather';
import { createGroundFx } from './render/groundFx';
import { createLooseFires } from './render/looseFires';
import { createLightShafts } from './render/lightShafts';
import { createPaneShafts } from './render/paneShafts';
import { createWorldLights } from './render/worldLights';
import { keysAbout } from './render/keyLights';
import { createHurtFx } from './render/hurtFx';
import { createStoneGaze } from './render/stoneGaze';
import { createRumbleFx } from './render/rumbleFx';
import { createParticles } from './render/particles';
import { createBlood, GORE_SETTING } from './render/blood';
import { createBloodPools } from './render/bloodPools';
import { createBloodSteps } from './render/bloodSteps';
import { createGore } from './render/gore';
import { createBodyWeather } from './render/bodyWeather';
import { createWetSheen } from './render/wetSheen';
import { createPipeSmoke } from './render/pipeSmoke';
import { createLanternSmoke } from './render/lanternSmoke';
import { createBaredDust } from './render/baredDust';
import { createSearFx } from './render/searFx';
import { createCreatureViews } from './render/creatureViews';
import { MODEL_LOAD } from './render/models/modelLoad';
import { MODELS, readModelSwitch } from './render/models/modelSwitch';
import { lampQuality, modelQuality } from './render/autoQuality';
import { createFallenDust } from './render/fallenDust';
import { createFightViews } from './render/fightViews';
import { createPharaohLights } from './render/pharaohLights';
import { fovOf, nearLens, placeCamera } from './render/followCamera';
import { createTalkTilt } from './render/talkTilt';
import { allEffectsOn, computeFx, lensAt, type FxParams, type FxState } from './render/fx';
import { createHeldPicture } from './render/heldPicture';
import { createFxController } from './render/fxController';
import { createHiddenViews } from './render/hiddenViews';
import { createPaperViews } from './render/paperViews';
import { createTomeViews } from './render/tomeViews';
import { createWorldScene } from './render/worldScene';
import { createDungeonLantern } from './render/dungeonLantern';
import { haloOf, lightNight, placeLantern, throwLight } from './render/lantern';
import { lanternGain } from './render/lanternLife';
import { applyLens } from './render/lens';
import { ANOMALY } from './render/palette';
import { createPipeline, type Pipeline } from './render/pipeline';
import { updatePostUniforms } from './render/postPass';
import { createStains } from './render/stains';
import { createGobbets } from './render/physics/gobbets';
import { createPhysicsHost } from './render/physics/host';
import { createBreakView } from './render/breaks/breakView';
import { applyReality, lightReality } from './render/realityFx';
import { updateWorldUniforms, worldUniforms } from './render/worldMaterial';
import { FEEL, HEART } from './render/feel';
import { createGame, createWorldGame, stepGame } from './systems/game';
import { RUN } from './systems/runSetting';
import { clearSave, loadSave, takeRecovery } from './systems/save';
import { JOURNEY_BALANCE_VERSION } from './data/ngPlusTuning';
import { haltAutosave, saveNow, startAutosave } from './ui/autosave';
import { createExtras } from './ui/runExtras';
import { showCrash } from './ui/crashScreen';
import { startBestiary } from './ui/bestiary';
import { HINTS, panelOptions, playerStats, spawnHint, worldStats } from './ui/debugHooks';
import { createCinemaUi } from './ui/cinemaUi';
import { createDebugPanel } from './ui/debugPanel';
import { snowClear, snowSend, snowTick } from './render/snow';
import { snowField } from './render/snowField';
import { createSnowPrints } from './render/snowPrints';
import { holdRelief, reliefFinish, reliefHeld, reliefIsOn, reliefStats, reliefTick, setRelief, setReliefView } from './render/reliefAtlas';
import { createNearField, nearStats } from './render/displaceField';
import { makeAhead } from './render/madeAhead';
import { createEndingCard } from './ui/endingCard';
import { entryOf, flagged, NEW_GAME_FLAG } from './ui/entry';
import { createDemoEnd } from './ui/demoEnd';
import { createHud } from './ui/hud';
import { createPhoto } from './ui/photo';
import { startLookTest } from './ui/lookTest';
import { warmArt } from './ui/leafArt';
import { nextFrame, spriteAtlas } from './ui/loading';
import { installGameEvidence } from './ui/gameEvidence';
import { installFxLab } from './ui/fxLab';
import { createMapPainter } from './ui/mapPainter';
import { createMapScreen } from './ui/mapScreen';
import { noteLockAsked, noteLockRefused } from './core/mouseLock';
import { menuOpen, menuVeils, onMenusClear } from './ui/menuKit';
import { createPauseMenu } from './ui/pauseMenu';
import { keepWarm, pauseDossier, pauseFacts } from './ui/pauseLedger';
import { createDialogue } from './ui/dialogue';
import { ACTS, CLASS_GAIN } from './data/foleySounds';
import { noise } from './data/sounds';
import { showIntro, type Intro } from './ui/intro';
import { journalPage } from './ui/journal';
import { armsPage } from './ui/armsPage';
import { createJourneys } from './ui/journeys';
import { createShell, type Shell } from './ui/shell';
import { createReadFirst } from './ui/readEntry';
import { createSignMenu, type SignMenu } from './ui/signMenu';
import { createSkyline } from './render/skyline';
import { createSight } from './render/sight';
import { createWalkSheet } from './render/walkSheet';
import { deepMade, theDeep } from './ui/deep';
import { reducedMotion } from './ui/menuFx';
import { achievementsPage, watchAchievements } from './ui/achievements';
import { createShopMenu } from './ui/shopMenu';
import { createFindCard } from './ui/findCard';
import { burning, carriedBy } from './systems/lanternLight';
import { createRiseMenu } from './ui/riseMenu';
import { graphicsBegan, graphicsLost, graphicsStage, lostWhen, worldDrawn } from './ui/graphicsWatch';
import { takeCarry } from './systems/records';
import { prepare } from './ui/ready';
import { anew, title } from './ui/titleFlow';
import { createArenaScene } from './world/arenaScene';
import { adapted, darkShare, gloomAt } from './world/gloom';
import { interactable, signPlace } from './systems/checkpoints';
import { seesOut } from './world/openings';
import { hallAt, roofedAt } from './world/terrain';
import { worldLayout } from './world/placements';
import { realmAt } from './world/worldMap';
import { refreshMountEntitlement } from './ui/mounts';
import { startMountGallery } from './ui/mountGallery';
import { createFreeCamera } from './ui/freeCamera';
import { createDeveloperConsole } from './ui/developerConsole';
import { devConsoleOn } from './ui/devReveal';
import { createDeveloperCommands } from './systems/developerCommands';
import { setStage, stageOf } from './systems/outsideLever';
import { setStanding, standsIn } from './systems/standingLever';
import { createCoopSession } from './ui/coopSession';
import { coopPage } from './ui/coopPage';
import { createCareHud } from './ui/careHud';
import { createCareSea } from './render/careSea';
import { createClaimNight } from './render/claimNight';
import { createClaimQuiet } from './render/claimQuiet';
import { createClaimRing } from './render/claimRing';
import { createClaimScene } from './render/claimScene';
import { createClaimSongs } from './render/claimSongs';
import { createCourtPiping } from './render/courtPiping';
import { createCareViews } from './render/careViews';
import { createCoopHud } from './ui/coopHud';

const SOFTEN_MS = 260; // how long the picture takes to soften behind a menu, and to come sharp again
const SOFTENED = 0.0065; // the radius of it, as a share of the picture's height
const INTERACT_GRACE_MS = 350; // after a talk or a menu closes, E is held back this long

interface StartOptions {
  debug: boolean; // exposes the game (and the world scene) on `window` for console poking and scripted checks
  arena: boolean; // the combat arena instead of the open world
  fresh?: boolean; // the open world: forget the save and start anew
  intro?: boolean; // show the new game's opening first (not with ?fresh, which is for testing)
  difficulty?: DifficultyId; // a new game's, chosen at the title (round 38)
  creature?: string;
  variant?: Variant;
  bench?: boolean; // the benchmark (ui/bench.ts): the busiest places, measured
  perf?: boolean; // the frame meter shown from the start (F3 toggles it)
  trailer?: boolean; // the picture alone, turning about the dream's best places (ui/trailer.ts)
  hold?: number; // with the trailer: stay at this place
  edit?: boolean; // the world editor open from the start (a development build only: src/editor, round 110)
  outside?: Stage; // how far along the Tall Man's path to begin (2026-12-28: systems/outsideLever.ts)
  stands?: Standing; // ...or along the other road, that is counted in whom he stood by (2027-01-02: systems/standingLever.ts)
}

async function startGame(opts: StartOptions, shell: Shell): Promise<void> {
  const { debug, creature, variant } = opts;
  const { settings, veil } = shell;
  if (!__DEMO__ && import.meta.env.DEV && !opts.arena) (await import('./editor/editorBoot')).bootEdits(); // the world editor's working set, put in force before the world is laid (round 110; never in a release)
  if (!veil.covered) veil.darken(); // the world is made out of sight
  const made = (share: number): Promise<void> => (veil.progress(share), nextFrame());
  const state: FxState = { sanity: 100, cap: settings.fxCap, anomalyProximity: 0, enabled: allEffectsOn() };
  const stage = opts.arena ? undefined : shell.stage; // set up before the menu, where there was one (render/stage.ts)
  let pipeline: Pipeline;
  try {
    pipeline = stage?.take(() => game.world) ?? createPipeline(document.body);
    graphicsBegan();
  } catch (e) {
    return showCrash('webgl', e instanceof Error ? e.message : String(e)); // no WebGL 2: say so, rather than black
  }
  const canvas = pipeline.renderer.domElement;
  canvas.addEventListener('webglcontextlost', (e) => (e.preventDefault(), graphicsLost(), saveNow(), showCrash('lost', lostWhen()))); // (three.js draws nothing once lost, and throws not: the loop goes on behind the screen)
  const store = opts.arena ? null : shell.store;
  const uncleared = !!store && !!opts.fresh && !clearSave(store); // the store kept some of the old run: a new game never loads it, and says so
  const carry = store && opts.fresh ? takeCarry(store) : null; // a new journey, begun from an ending (NG+)
  const saved = store && !opts.fresh ? loadSave(store) : null;
  const game = !__DEMO__ && opts.arena ? createGame({ creature, variant, bare: true }) : createWorldGame({ save: saved ?? undefined, carry: carry ?? undefined, difficulty: opts.difficulty, demo: EDITION === 'demo' });
  if (opts.outside !== undefined) setStage(game, opts.outside);
  if (opts.stands !== undefined) setStanding(game, opts.stands);
  void refreshMountEntitlement(game);
  addEventListener('focus', () => void refreshMountEntitlement(game));
  if (uncleared) setTimeout(() => game.events.emit('Notice', { text: t('n.slotUncleared'), mark: 'quill', must: true }), 6000);
  if (!opts.arena && takeRecovery()) setTimeout(() => game.events.emit('Notice', { text: t('n.recovered'), mark: 'quill', must: true }), 6000); // (systems/save.ts)
  if (saved?.cycle && (saved.balance ?? 0) < JOURNEY_BALANCE_VERSION) setTimeout(() => game.events.emit('Notice', { text: t('n.journeyBalance'), mark: 'moon', must: true }), 6500);
  if (opts.intro && !opts.arena) wakeKneeling(game); // the wake (render/cinema.ts) begins on one knee
  else if (!opts.arena && !saved) {
    const s = game.overworld && signPlace(game.overworld.sign);
    const tr = game.ecs.c.transform.get(game.player.id);
    if (s && tr) {
      const yaw = Math.atan2(s.x - tr.pos.x, s.z - tr.pos.z);
      tr.yaw = tr.prevYaw = yaw;
      Object.assign(game.camera, { yaw, prevYaw: yaw });
    }
  }
  const capture = (): void => {
    noteLockAsked();
    try {
      const r: unknown = canvas.requestPointerLock();
      if (r instanceof Promise) r.catch(() => undefined);
    } catch {
      // No pointer lock: a click on the canvas captures the mouse, as ever.
      noteLockRefused(); // a throw brings no pointerlockerror: the ask ends here, as input.ts's request ends it
    }
  };
  onMenusClear(capture); // however a menu was left (a key, a click), the game takes the mouse again at once, with no click on the world (round 39)
  let spawned = false; // the world's own sound (ambience, drones, the realm's music) waits for the spawn: until then the theme plays on alone (round 29)
  const reveal = (): void => {
    spawned = true;
    shell.music?.fadeOut(); // the title's theme plays on until the world shows, then sinks away under its ambience
    shell.music = undefined;
    if (opts.intro) director.wake(); // a new game: the investigator wakes in the dream (round 20)
  };
  const journeys = createJourneys(game, veil, () => {
    const p = game.ecs.c.transform.get(game.player.id)!.pos;
    world?.ensureNear(p.x, p.z);
    reliefFinish(); // 2026-12-22: and the forms of what stands there, or its faces would be flat until theirs came
    graphicsStage('the world warming');
    return skyline.ready(realmAt(p.x, p.z)?.id ?? '', 4).then(nextFrame).then(() => pipeline.warm(scene, camera)).then(() => claimNight.ready(pipeline, camera)).then(nextFrame); // (the far land stands there when the veil lifts, and the card has it)
  }); // before the veil lifts, once near chunks stand and the GPU has caught up
  const intro: Intro | null = opts.intro ? showIntro(() => (capture(), journeys.arrive(reveal)), shell.engine, veil.hidden, veil.darken) : null; // the world is made behind it
  if (!intro) journeys.arrive(reveal); // names where the investigator wakes while the world is made
  await made(0.1);
  const lights = stage?.lights ?? createWorldLights(() => game.world, opts.arena ? undefined : keysAbout); // what the eye can see of them stops at a wall (rounds 36 and 37: render/lightSight.ts)
  const world = opts.arena ? null : stage?.world ?? createWorldScene(lights);
  const scene = world?.scene ?? createArenaScene(true);
  let debris: { update(time: number): void } | undefined;
  // Stream the optional physics module alongside the scene. The rest of the effects also work without WASM.
  if (world) void import('./render/debris').then(({ createDebris }) => {
    debris = createDebris(world, game);
  }).catch((err) => console.warn('Debris unavailable', err));
  scene.add(lights.halos);
  const shafts = createLightShafts(); // 2026-12-25: the light in the air of a boss's place
  scene.add(shafts.mesh);
  const panes = createPaneShafts(); // 2026-12-31: and the moon's, at a house's windows
  scene.add(panes.mesh);
  scene.add(lights.flames);
  const menu: SignMenu | null = opts.arena ? null : createSignMenu(game, journeys.go, createReadFirst(game, shell.engine)); // (and what he has written at this rest is read aloud first)
  const ending = createEndingCard(game, store, () => (shell.music = playMenuMusic(shell.engine, settings.volume))); // the title's theme again, under an ending
  let building = true; // until the loop starts
  const pause = createPauseMenu({
    settings,
    change: shell.change,
    saveKeys: shell.saveKeys,
    resume: capture,
    map: opts.arena ? undefined : () => map.show(),
    journal: opts.arena ? undefined : (back, show) => journalPage(game, back, show),
    arms: (back, show) => armsPage(game, back, show),
    achievements: opts.arena ? undefined : (back) => achievementsPage(store, back, game),
    coop: (back) => coopPage(game, coop, back), // local co-op (2026-11-30): a companion on a second controller
    facts: () => pauseFacts(game, store, coop.state === 'here'),
    dossier: (stage) => pauseDossier(stage, game),
    quit: () => journeys.leave(() => void (location.href = location.pathname)), // out of the world, into the title's water
    held: () => building || (cinema.active && !cinema.pauses) || journeys.busy, // check building first: cinema is not made yet while the sprites load; leaving during loading or a cutscene must not pause (but for the one that goes on where it was: the thing in the night sky)
  });
  if (store) startAutosave(game, store);
  if (!opts.arena) watchAchievements(game, store);
  const views = createActorViews(scene, game, (id, move, def) => bossFx.points.limbs(id, move, def), { drop: (at, size, time) => his.drop(at, size, time), burst: (id, s, time) => his.burst(id, s, time) }); // (made below)
  await everyAsset(); // the arenas' models and (round 125) the flora library, read before the world is built about them; the investigator's lantern, and the four eyes of the HUD's dial
  const particles = createParticles(scene, (x, z) => game.world.ground(x, z)); // what falls from a blow rests on the ground under it (round 60)
  pipeline.softParticles(particles.mesh); // round 113: drawn after the world, thinned where they meet it
  const marks = createBloodPools(scene, (x, z) => game.world.ground(x, z)); // round 113: what lies on the ground and the water a moment: blood, spatter, a wader's rings
  const physics = createPhysicsHost(game); // 2026-12-28: the slain, what is cut from them and what is broken fall in one physics (docs/IMPACT.md)
  const breaks = createBreakView(scene, game, physics, particles, marks); // casks, crates, jars and fences come apart (its §5)
  const gobbets = createGobbets(scene, game, physics, marks);
  const blood = createBlood(game, particles, marks, gobbets);
  const his = bloodOfHim(game, blood);
  const creatures = createCreatureViews(scene, game, await spriteAtlas((p) => veil.progress(0.1 + 0.4 * p)), createGore(game, blood), blood, physics); // and a blade's cut
  const stains = createStains(game, blood, views.figures);
  const bloodSteps = createBloodSteps(game, marks);
  const fights = createFightViews(scene, game, particles, lights);
  const fxController = createFxController(game);
  const audio = createGameAudio(shell.engine, shell.drones, game, () => physics.fallen);
  audio.warm(); // the realm's track decoded while the theme plays, to come in as it sinks
  const hidden = createHiddenViews(scene, game, { audio, particles }); // the secret passages open with dust, light and the sound of stone (round 61)
  const notes = createPaperViews(scene, game, { audio, particles }); // a note is a leaf of burning paper; it burns away when its page is put away (round 89)
  const tomes = createTomeViews(scene, game, { audio, particles }); // a tome is a book that hangs open over its lectern, turning its own leaves; it shuts and goes when its page is put away (2026-11-29)
  const pipeSmoke = createPipeSmoke(particles); // a smoker's thread and breath (round 39)
  const lanternSmoke = createLanternSmoke(particles); // and what rises out of the lantern (2026-12-28)
  const baredDust = createBaredDust(game, particles); // the powder of Ibn Ghazi on what it shows (2026-12-28)
  const combatFx = createCombatFx(game, particles, () => views.muzzle);
  const fallenDust = createFallenDust(game, particles); // 2026-12-28: what the fallen raise of the ground they strike
  snowClear(); // (new snow for a new game)
  const snowPrints = createSnowPrints(game, views.figures, particles);
  const hoofFx = createHoofFx(game, particles, scene); // round 50: the dust, spray and sparks of a ride, on the gait's own footfalls
  const impactFx = createImpactFx(game, particles); // round 20: the weight of the investigator's blows
  const bodyWeather = createBodyWeather(game, particles, creatures.figure, creatures.painted, (id) => creatures.models.head(id)); // round 113: rain on the creatures, rings where they wade (a model's: on its head)
  const echoFx = createEchoFx(game, particles, audio); // round 20: a slain foe's Echoes leave the body and are drawn into the investigator
  const lootTake = createLootTake(scene, game, { particles, audio }); // 2026-12-10: a find taken up lifts, turns and is drawn in
  const cinemaUi = createCinemaUi();
  const cinema = createCinema(game, cinemaUi, audio, particles, { enabled: () => true, rise: views.rise, figure: creatures.figure }); // round 20: wake, arrivals, falls, endings
  const director = createDirector(game, cinema, (id) => ending.show(id));
  const demoEnd = game.demo ? createDemoEnd(game, () => cinema.active || journeys.busy) : null; // round 56: the demo's end, once Keziah Mason has fallen
  const signs = createSignViews(scene, game, particles, lights);
  const signCallMarks = createSignCallViews(scene, game); // what a sign is worth resting at for now (systems/signCalls.ts)
  const finale = __DEMO__ ? null : createFinaleLook(scene);
  const step = createStepThrough(game, views.walkers, () => !!game.player.mount.active); // 2026-12-29: whoever walks into a gate is seen in its window
  pipeline.stepThrough(step);
  const portals = createPortalViews(scene, game, particles, step); // round 60: the gates' veils, walked through
  const ground = createGroundFx(); // what blows and bolts leave on the ground and send along it, shared by the horrors' attacks and the storm's (round 51, 52)
  const looseFires = createLooseFires(scene); // the fires that belong to no place: a flask's, a horror's, a trap's (2026-12-22)
  const bossFx = createBossFx(scene, game, particles, ground, (id) => creatures.models.head(id), (id) => creatures.models.eyes(id), (id) => creatures.models.beam(id), (id) => creatures.models.posed(id));
  const searFx = createSearFx(game, particles, bossFx.points); // what the light of petrol does to a foe's skin (2026-12-28)
  const pharaoh = __DEMO__ ? null : createPharaohLights(game, lights, (id) => creatures.models.head(id)); // what his crown throws on the floor, and the lamps he puts out (2026-12-24, Phase 20e)
  const careSea = createCareSea(game, cinema); // one looks at the water, and only hears them
  const careViews = createCareViews(scene, game); // a lamp that goes out, a bottle that is left, a second shadow (2026-12-29, docs/IN_YOUR_CARE.md)
  const shadows = createShadows(scene, game, creatures.painted, creatures.stands);
  const look = createRealmLook(pipeline.post); // round 32: each realm's own colours
  const sky = createSky(look);
  const mist = createVolumetricFog(pipeline.post); // round 16
  const sheen = createWetSheen(game, pipeline.post); // round 113: wet ground mirrors
  const mistWakes = createMistWakes(game); // what moves through it parts it (round 83)
  const mistCurrent = createMistCurrent(pipeline.post, game.world);
  const indoors = createIndoors();
  const swingTrails = createSwingTrails(scene); // the track a blow leaves (round 83)
  const skyline = createSkyline(scene, look, (sky.mesh.material as ShaderMaterial).uniforms); // round 117: the far land melts into the sky's own light
  const life = createWorldLife(scene, game, audio, { bodies: views.figures, sky: sky.mesh, post: pipeline.post, sheet: creatures.sheet, skyline, particles, lights, ground, beams: bossFx.beams, creatures }); // round 18: the world's own life
  life.company.films(cinema); // he is brought home, and the cats stand about him (docs/OUTSIDENESS.md 8.3): shown by whoever shows the other scenes
  const deaths = createBossDeathFx(game, { particles, ground, pools: bossFx.pools, body: bossFx, beams: bossFx.beams, lightning: life.lightning, audio, figure: creatures.figure, painted: creatures.painted }); // each horror's own death, as it goes (data/bossDeaths.ts)
  scene.add(sky.mesh);
  const hurt = createHurtFx(game);
  const struckView = createStruckView(); // 2026-12-28: the lens pushed by where he is struck (docs/IMPACT.md §4)
  const gaze = createStoneGaze(game, particles, (id) => creatures.models.gaze(id)); // 2026-12-22: Ghatanothoa's sight is a light the stones cast shadows in
  const rumble = createRumbleFx(game); // the game felt in the hands: a pad's motors (2026-11-03)
  const camera = new PerspectiveCamera(RENDER.fovDeg, RENDER.width / RENDER.height, RENDER.near, RENDER.far);
  const claimQuiet = createClaimQuiet(game); // 2027-01-02, the thing in the night sky (docs/OUTSIDENESS.md 4): the crickets stop...
  const claimNight = createClaimNight(game, sky.claim); // ...what stays of it in every later night...
  const claimScene = createClaimScene(game, { cinema, ui: cinemaUi, sky: sky.claim, night: claimNight, voice: audio.claim, lights, warm: () => void sky.claim.warm(pipeline, camera), calm: () => settings.reducedMotion > 0.5 }); // ...the scene itself...
  const courtPiping = __DEMO__ ? null : createCourtPiping(game, audio.claim); // ...and comes from somewhere: there it is only piped...
  const claimSongs = createClaimSongs(game, { night: claimNight, voice: audio.claim, piped: courtPiping?.from }); // ...and is sung in some of them...
  const claimRing = createClaimRing(scene, game); // ...and the ring that is left where he stood
  const nearField = createNearField(scene, { compile: (o) => pipeline.prepare(o, camera), rows: () => worldUniforms.uRes.value.y }); // 2026-12-21: the faces near the eye displaced by their forms (render/displaceField.ts)
  pipeline.nearField(nearField);
  pipeline.rain.roofs(() => worldLayout().dungeons); // 2026-12-31: they keep the rain off (render/rainShelter.ts)
  const walkers = createWalkSheet(game, pipeline.renderer, camera, step, views, () => (deepMade() ? theDeep() : null), pipeline.post.uniforms.uGamma, reducedMotion); // 2026-12-30: pictures of whoever walks into a gate, for the water between to have them walk on in its window
  void pipeline.prepare(walkers.tones, camera);
  veil.sees(createSight(pipeline.passage, camera, { // what a journey takes apart, and puts together (2026-12-28: ui/veil.ts)
    flame: () => worldUniforms.uFlamePos.value,
    stands: () => {
      const { pos, yaw } = game.ecs.c.transform.get(game.player.id)!;
      return { at: pos, yaw, rides: !!game.player.mount.active, falls: !!game.player.falling };
    },
    stress: () => Math.min(1 - game.mind.sanity / 100, settings.fxCap),
    pane: portals.pane,
    walks: walkers.walks,
    gamma: () => pipeline.post.uniforms.uGamma.value,
  }));
  veil.hears(audio.journey); // ...and what is heard of it (2026-12-30: render/audio/journeyAudio.ts)
  const nearEye = new Vector3(); // (where the picture is drawn from: the photo tools put their own eye there, camera.getWorldPosition)
  const input = createInput(canvas, () => !menuOpen());
  const nib = [0, 0.16, 0.3, 0.56, 0.7].flatMap((at) => ACTS.scratch.map((n) => ({ ...n, at: (n.at ?? 0) + at }))); // a few words written: five strokes of the pen
  const under = [0, 0.14, 0.4, 0.54, 0.7].flatMap((at) => [noise('bandpass', 820, 0.11, 0.42, { at, attack: 0.08, q: 0.8 }), noise('lowpass', 420, 0.07, 0.3, { at: at + 0.05, attack: 0.05 })]); // the same few words from the other side of the sheet: each stroke swells and stops, and nothing of the nib itself comes through
  const paler = (): void => void audio.recipe('act:paler', under, { gain: CLASS_GAIN.acts });
  const dialogue = createDialogue(game, { vibration: () => settings.rumble, pen: () => void audio.recipe('act:written', nib, { gain: CLASS_GAIN.acts }), paler });
  game.events.on('Paling', paler);
  game.events.on('Eased', ({ talk }) => void (talk || paler())); // (in a talk it is heard with what was said: ui/dialogue.ts)
  const shop = createShopMenu(game);
  const finds = opts.arena ? null : createFindCard(game, () => dialogue.open || ending.open || !!intro?.open || !!demoEnd?.open || cinema.active || journeys.busy); // round 60: a weapon or a relic found says so, and what to do with it
  const rise = opts.arena ? null : createRiseMenu(game); // where to rise, when a lit candle reaches a fall (round 45)
  const painter = createMapPainter(game);
  const hud = createHud(game, painter, echoFx.pending, () => true, { held: () => veil.active || cinema.active || journeys.busy, quiet: () => true, northUp: () => settings.minimap > 0.5, tips: () => settings.controlTips > 0.5, said: () => veil.says }); // round 80: the cards wait for the veil; the quiet walk
  const coop = createCoopSession(game, () => pause.pause()); // its Start pauses; the pause menu calls and dismisses it
  const coopHud = createCoopHud(game);
  const careHud = createCareHud(game, () => settings.volume <= 0); // somebody in his care: the hand that is asked for, the mark at the picture's edge, and what is heard, for whoever plays without sound (2026-12-29)
  const photo = createPhoto(game, () => pipeline.shot(), () => audio.sample('clang', { gain: 0.4, pitch: 1.6 })); // round 26: P keeps a picture (the low-res one, before it is spread over the screen)
  const map = createMapScreen(game, painter, journeys.go);
  const panel = debug || opts.arena ? createDebugPanel(state, [...HINTS, ...(!__DEMO__ && opts.arena ? spawnHint(creature, variant) : [])], panelOptions(game, settings, shell.change)) : null;
  const flight = createFreeCamera();
  const editor = !__DEMO__ && import.meta.env.DEV && world ? (await import('./editor/worldEditor')).installWorldEditor({ canvas, world, resetInput: () => input.reset(), held: () => building || menuOpen() || cinema.active || journeys.busy || veil.active || flight.active || developerConsole.open, openNow: !!opts.edit }) : null; // F8: the world editor (round 110; a development build only, so never in a release)
  const developerCommands = createDeveloperCommands(game, {
    setFlight: (on) => on ? flight.enable(camera) : flight.disable(),
    flightEnabled: () => flight.active,
  });
  const developerConsole = createDeveloperConsole({
    commands: developerCommands.commands,
    execute: developerCommands.execute,
    enabled: () => devConsoleOn(settings), // hidden until Ctrl+Alt+Shift+D reveals it in Settings › Play and it is turned on (ui/devReveal.ts)
    available: () => !building && !menuOpen() && !cinema.active && !journeys.busy && !veil.active && !game.player.falling && !game.player.fogPass && !game.player.gatePass,
    onOpen: () => input.reset(),
  });
  if (debug && editor) Object.assign(window, { editor }); // (scripted checks of the world editor)
  lightNight();
  const dungeonLantern = createDungeonLantern();
  worldUniforms.uGlowColor.value.set(...ANOMALY.green).multiplyScalar(LIGHT.echoGlowIntensity); // Echo drops glow
  worldUniforms.uGlowRange.value = LIGHT.echoGlowRange;
  const noGlow = new Vector3(0, -1e4, 0);
  if (debug) Object.assign(window, { coop });
  if (debug) Object.assign(window, { journeys, veil, game, world, audio: shell.engine, life, cinema, pipeline, sky, scene, camera, settings, look, mist, creatures, physics, notes, tomes, models: { switch: MODELS, load: MODEL_LOAD }, relief: { set: holdRelief, on: reliefIsOn, view: setReliefView, stats: reliefStats, finish: reliefFinish }, snow: snowField, near: { stats: nearStats, finish: () => nearField.finish(camera.getWorldPosition(nearEye), camera, performance.now() / 1000), clear: nearField.clear, hold: nearField.hold, group: nearField.group } });
  if (debug) installGameEvidence(game, creatures);
  setCameraMode(game.camera, cameraModeOf(settings.camera)); // the look chosen in Settings › Play (round 77)
  placeCamera(camera, game, 1);
  graphicsStage('the shaders compiling');
  void pipeline.compile(scene, camera); // compiling while the chunks are built (in parallel, where the browser can)
  await made(0.55);
  for (const show of warmArt(game.player.weapon)) (show(), await nextFrame()); // the first pictures of the menus, or the first Esc would wait for them (2026-12-24)
  keepWarm(game);

  let lowRes = state.enabled.pixelate;
  let scale = settings.resolution;
  const resize = (): void => { // (the creatures' models' detail and shadows, and how many lamps throw any, by the same rung: render/autoQuality.ts)
    Object.assign(MODELS, modelQuality(scale));
    Object.assign(pipeline.lamps, lampQuality(scale));
    pipeline.resize(lowRes, scale, true);
  }; // every picture pixel the same size on the screen (2026-11-03: render/evenPixels.ts)
  resize();
  addEventListener('resize', resize);

  const extras = createExtras(game, shell, store, opts, () => input.describe()); // the frame meter (with what the input hears), the first launch's picture, the benchmark, the trailer (round 46)
  let simTime = 0;
  const labHold = { on: false }; // the effects lab (?debug, ui/fxLab.ts) holds the world still and steps it by hand
  installFxLab(game, camera, { hold: labHold, particles, scene, parts: (id) => creatures.models.capsules(id), pass: (n) => void (simTime += n / SIM.hz), step(n) { for (let i = 0; i < n; i++) { simTime += 1 / SIM.hz; stepGame(game, emptyInput()); } } });
  game.lit = (p) => lights.lightAt(p.x, p.y, p.z, simTime); // the mind mends faster in lamplight (round 22: sanity.ts)
  game.seaTime = () => simTime; // a body that falls into the sea meets the wave that is drawn (round 55: waterFall.ts)
  let frames = 0;
  const talkTilt = createTalkTilt();
  let tiltedAt = 0;
  const picture = createHeldPicture(); // behind a menu that holds the world still, the last frame is left as it is (2026-12-25)
  let [softness, softAt] = [0, performance.now()]; // how far the picture is softened behind a menu, 0..1
  let heldFx: FxParams | null = null; // what the mind made of the last frame drawn: its sound goes on while that is held
  let probes = 0; // frames drawn, for the reflection's look about the camera: the panel's `frames` only counts while a panel is shown
  let lampAt = -1; // the render clock when the lamps' shadows were last eased
  let statsAt = performance.now();

  building = false;
  let waterNow = false;
  const probed = { x: Infinity, z: Infinity }; // where that was last asked: a journey asks again at once
  let heldAt = 0; // when a talk or a menu last held the investigator
  let talkedAt = -Infinity; // when somebody last spoke with them
  let wasPaused = false;
  startLoop(
    {
      step(dt) {
        setCameraMode(game.camera, cameraModeOf(settings.camera)); // (a change in the pause menu shows behind it at once)
        const frame = input.poll(); // polled even when unused, so no press is left latched for later
        coop.step(menuOpen() || cinema.active || journeys.busy || veil.active || dialogue.open || shop.open || !!menu?.open || !!rise?.open || ending.open || !!finds?.open); // the companion's controller, likewise (ui/coopSession.ts)
        if (developerConsole.open) return;
        editor?.step(dt); // (it opens itself once the world is in play, under ?edit)
        if (editor?.active) return; // the world stands still while it is edited (round 110)
        if (flight.active) {
          if (!menuOpen() && !cinema.active && !journeys.busy && !veil.active) flight.step(frame, dt);
          return; // the investigator and the world wait while the camera flies
        }
        if (pause.open && !wasPaused) input.reset(); // pausing lets go of every key and button and sets a drifted stick right: the way out of an input that has stuck (round 49)
        wasPaused = pause.open;
        finds?.update();
        if (menu?.open || shop.open || dialogue.open || pause.open || map.open || finds?.open) heldAt = performance.now();
        else if (performance.now() - heldAt < INTERACT_GRACE_MS) frame.pressed.interact = false; // E mashed through a talk does not rest at the sign behind it (round 17)
        if (dialogue.talking) talkedAt = performance.now();
        else if (!dialogue.struck && performance.now() - talkedAt < INTERACT_GRACE_MS) for (const b of ['dodge', 'light', 'heavy'] as const) frame.pressed[b] = false; // (2026-12-28: nor do Space and the left button, which go on in a talk too, roll or strike after its last line; whom a blow has torn out of it may roll at once)
        const through = pause.open || map.open || finds?.open || dialogue.reading || intro?.open || demoEnd?.open ? null : journeys.before(frame); // (the demo's end card holds the world still, as the pause does)
        if (!through || labHold.on) return; // the world stands still
        simTime += dt;
        if (!cinema.step(dt)) return; // a cutscene: the world stands still, or takes only some of its steps
        const shut = menu?.open || shop.open || rise?.open || ending.open;
        const held = shut || cinema.active;
        game.sheltered = dialogue.open || shop.open || !!menu?.open; // a dialogue, a trade or a sign's rest is open: nothing reaches the investigator, and the foes let go of them (targets.ts, brain.ts)
        if (through.pressed.interact && !held) dialogue.meets(interactable(game));
        stepGame(game, shut || (held && !cinema.pauses) ? emptyInput() : dialogue.talking ? { ...emptyInput(), lookX: through.lookX, lookY: through.lookY } : through); // talking, the world goes on while the investigator listens, and the camera is theirs to turn (round 68)
      },
      render(blend) {
        const free = flight.active || !!editor?.active; // a camera of its own: the free flight's, or the world editor's
        const still = developerConsole.open || free || pause.open || map.open || !!finds?.open || dialogue.reading || !!intro?.open || !!demoEnd?.open || journeys.still || labHold.on;
        const alpha = still || cinema.frozen ? 1 : cinema.alpha(blend);
        const time = simTime + (cinema.frozen && !still ? blend : alpha) / SIM.hz; // (a cutscene that stands the world still still runs its clocks smoothly: the rise and the sway)
        extras.tick();
        input.sensitivity = settings.sensitivity;
        input.invertY = settings.invertY > 0.5;
        const calm = settings.reducedMotion > 0.5; // the one switch (Settings › Accessibility): no camera jolt, lightning at its softest, the dream's effects at their gentlest
        [FEEL.shake, FEEL.flashes] = [calm ? 0 : settings.shake, calm ? Math.min(settings.flashes, 0.25) : settings.flashes];
        RUN.latch = settings.runLatch > 0.5;
        pipeline.post.uniforms.uGamma.value = brightnessGamma(settings.brightness);
        state.cap = calm ? Math.min(settings.fxCap, 0.25) : settings.fxCap;
        if (lowRes !== state.enabled.pixelate || scale !== settings.resolution || pipeline.dpr !== (devicePixelRatio || 1)) {
          [lowRes, scale] = [state.enabled.pixelate, settings.resolution];
          resize(); // (and when the window has moved to a screen of another pixel ratio, which need not fire a resize)
        }
        const wall = performance.now();
        const softer = Math.min(1, Math.max(0, softness + ((menuVeils() && !veil.active ? 1 : -1) * (wall - softAt)) / SOFTEN_MS));
        const softened = softer !== softness;
        [softness, softAt] = [softer, wall];
        pipeline.soften(SOFTENED * softness * (2 - softness));
        const making = (world?.pending ?? 0) > 0 || (reliefIsOn() && reliefStats.pending > 0);
        const behind = (pause.open || map.open || !!finds?.open || dialogue.reading) && !free && !labHold.on && !veil.active && !journeys.busy && (!cinema.active || cinema.pauses);
        cinemaUi.rest?.(behind);
        claimScene.hear();
        claimSongs.hear();
        courtPiping?.hear();
        if (picture.holds(behind && !!heldFx, JSON.stringify([settings, state, making, innerWidth, innerHeight, devicePixelRatio, document.visibilityState]), wall) && heldFx) {
          if (making) { // the land and its relief go on being made, and are drawn when they are done
            const p = game.ecs.c.transform.get(game.player.id)!.pos;
            world?.update(p.x, p.z, journeys.budget);
            reliefTick();
          }
          coop.feel(settings.rumble, true);
          rumble.update(settings.rumble, true);
          if (spawned) audio.update(heldFx, time, camera, true, false, nearLens(camera, game));
          if (softened) pipeline.again();
          photo.after();
          hud.update(camera);
          coopHud.update(camera, extras.hidesHud);
          careHud.update(camera, extras.hidesHud);
          return;
        }
        placeCamera(camera, game, alpha, still || extras.hidesHud ? 0 : hud.calm); // (round 80: the quiet walk draws the camera back a little)
        talkTilt.apply(camera, game, dialogue.wordsFrom, (wall - tiltedAt) / 1000); // (a long list of questions leaves the speaker's face free)
        tiltedAt = wall;
        cinema.update(camera, still ? 0 : blend); // over the follow camera's pose
        flight.apply(camera);
        editor?.apply(camera);
        hud.hide(cinema.active || extras.hidesHud || !!editor?.active, veil.bare);
        const enclosed = !!world && roofedAt(camera.position.x, camera.position.z); // open ruins keep the sky (round 13)
        const outward = !world || seesOut(camera.position.x, camera.position.z); // whether the open air is to be seen from here: it is there still, through a door gone in at (2026-12-30)
        const under = indoors(time, enclosed); // how far the lens has come in from it
        const lantern = lanternGain(game, alpha); // (the eye widens where it has gone out: world/gloom.ts)
        const gloom = enclosed ? gloomAt(camera.position.x, camera.position.z) : 0; // how dark the room under a roof is kept: the lantern is what is walked by (round 58)
        const hall = world ? hallAt(camera.position.x, camera.position.z) : null; // a boss's hall may have a look of its own (data/hallLooks.ts)
        const court = world && !enclosed ? courtHere(camera.position.x, camera.position.z) : null; // and an open horror's court (data/courtLooks.ts)
        vaultView(camera.position); // (a boss hall's raised roof, or the hill over it: render/vaults/)
        claimQuiet.update(time);
        claimScene.update(time); // (before the land's look, which takes its own from what is in the sky)
        claimSongs.update(time);
        claimNight.update(time, enclosed, claimScene.plays, calm);
        claimRing.update(camera.position, claimScene.ring);
        look.update(time, game.overworld?.region ?? null, enclosed, camera.position, false, game.overworld ? adapted(enclosed ? darkOf(CLOCK.start) * darkShare(gloom) : darkOf(phaseOf(time)), lantern) : 0, hall, court);
        sky.update(camera, time, game.overworld?.region ?? null, enclosed, outward);
        const playerAt = game.ecs.c.transform.get(game.player.id)!.pos;
        const feet = playerAt.y;
        const fallen = endingSanity(cinema.sceneId, cinema.time, game.mind.sanity); // an ending: the picture goes, and stays gone through the last fade
        const mind = fallen ?? game.mind.sanity;
        mist.update(camera, time, { region: game.overworld?.region ?? null, enclosed, hall, ground: feet, at: playerAt, descent: descentAt(playerAt.x, feet, playerAt.z), stress: Math.min(1 - mind / 100, settings.fxCap), setting: 1, wood: world ? woodOf(game.overworld?.region ?? null, camera.position.x, camera.position.z) : 0, court, dark: look.dark, night: game.overworld ? adapted(darkOf(phaseOf(time)), lantern) : 0 });
        mistWakes.update(pipeline.post, camera.position, alpha);
        mistCurrent(time, playerAt, !!game.overworld && (__DEMO__ || game.overworld.region !== 'slumber_stairs'));
        skyline.update(camera, time, game.overworld?.region ?? null, !outward);
        const health = game.ecs.c.health.get(game.player.id);
        HEART.update(time, health ? health.hp / health.max : 1); // near death: the sound, the picture's edge and the health bar keep to it (round 23)
        hurt.update(pipeline.post, camera, time);
        struckView.update(camera, time);
        state.daze = struckView.daze;
        gaze.update(pipeline.post, alpha, time); // a petrifying gaze: its light, and the investigator going to stone (before they are drawn)
        impactFx.update(camera, time);
        coop.feel(settings.rumble, still || dialogue.open || shop.open || !!menu?.open || !!rise?.open || ending.open);
        rumble.update(settings.rumble, still || dialogue.open || shop.open || !!menu?.open || !!rise?.open || ending.open, claimScene.beats); // (a talk, a trade, a sign's rest, the rise and an ending leave the world running, but the hands are at rest)
        const at = game.ecs.c.transform.get(game.player.id)!.pos;
        world?.update(free ? camera.position.x : at.x, free ? camera.position.z : at.z, journeys.budget);
        journeys.update(world?.pending ?? 0, world?.farther(at.x, at.z));
        views.update(alpha, time, enclosed, journeys.budget);
        finale?.update(time, game);
        notes.update(time, dialogue.reading, at);
        tomes.update(time, dialogue.reading, at);
        const lamp = views.lamp;
        if (lamp) { // (2026-12-28: from its flame, as strong as that burns)
          throwLight(lamp, !game.player.mount.active);
        } else placeLantern(game, alpha);
        worldUniforms.uFlamePos.value = views.flame ?? worldUniforms.uLanternPos.value; // and on himself it falls from where it swings (shaders/playerShade.ts)
        step.update(camera.position, views.flame, lantern);
        pharaoh?.update(alpha);
        careSea?.update();
        careViews.update(alpha, time);
        const covered = views.flameCover(camera.position); // (a flame gone dark has no halo)
        lights.update(camera.position, time, views.flame, { x: at.x, y: at.y + 1.25, z: at.z }, lamp ? covered : 1 - (1 - covered) * lantern, enclosed && !hall, lamp ? haloOf(lamp) : undefined);
        shafts.update(camera.position, time, camera);
        pipeline.reflection.enabled = !!world && (probes++ % 30 === 0 || Math.hypot(camera.position.x - probed.x, camera.position.z - probed.z) > 8 ? (Object.assign(probed, { x: camera.position.x, z: camera.position.z }), (waterNow = waterAbout(game.world.ground, camera.position.x, camera.position.z))) : waterNow); // mirrored only where the sea is about (round 35)
        pipeline.lamps.enabled = !!world;
        worldUniforms.uRelight.value = 1; // the horrors' bodies lit over their folds (shaders/sprite.ts)
        const lampsDt = lampAt < 0 ? 1 / SIM.hz : Math.min(0.1, Math.max(0, time - lampAt)); // eased on the render clock, as the moon's shafts are (moonShafts.ts), not at a fixed 1/60
        lampAt = time;
        pipeline.lamps.update(lights.casters, lampsDt); // which lamps cast this frame, before they are drawn (round 35)
        panes.update(time, camera);
        GORE_SETTING.on = settings.gore > 0.5; // round 113: the cut and the blood (Settings › Accessibility)
        physics.update(time); // (before what it moves is drawn)
        breaks.update(time, camera);
        creatures.update(alpha, time, camera);
        blood.update(time);
        gobbets.update(time);
        stains.update(time);
        bloodSteps.update(time);
        bodyWeather.update(time, camera.position, !outward);
        sheen.update(time);
        hidden.update(time);
        fights.update(alpha, time);
        combatFx.update();
        fallenDust.update(time, worldUniforms.uTime.value as number);
        hoofFx.update(time);
        echoFx.update(time);
        lootTake.update(time);
        signs.update(time, camera.position);
        signCallMarks.update(time, camera.position);
        portals.update(time, camera.position, veil.bare);
        bossFx.update(alpha, time, camera);
        deaths.update(time, camera);
        shadows.update(alpha);
        pipeSmoke.update(camera, time, views.smokers);
        lanternSmoke.update(camera.position, time, views.lamps, enclosed);
        baredDust.update(camera.position, time);
        searFx.update(camera.position, time);
        swingTrails.update(views.swingEdge, time);
        debris?.update(time);
        particles.update(time, camera);
        fxController.update(state, camera.position, time);
        if (fallen !== null) state.sanity = fallen; // drawn, not saved; the cap is applied in computeFx
        const fx = computeFx(state);
        heldFx = fx;
        sky.strange(fx.strange, fx.spin);
        look.apply(fx, state);
        applyReality(fx, game.reality);
        weatherHaze(fx, game.overworld?.weather, under); // round 52: rain and storm close the world in
        lightReality(game.reality, carriedBy(game));
        if (world) dungeonLantern(time, at, !!burning(game));
        life.update(camera, time, enclosed, alpha, gloom); // after the night's light: the lightning adds to it
        skyline.shade(pipeline.renderer); // after all that changes the sky, whose light the far land takes; and the moon's look at it, when it must be
        looseFires.update(camera.position, time); // (after all that lays a fire of its own this frame)
        if (spawned) audio.update(fx, time, camera, still, cinema.active, cinema.active ? undefined : free ? camera.position : nearLens(camera, game));
        const lens = lensAt(fx, time, fovOf(game, alpha));
        applyLens(camera, cinema.lensFov(lens.fovDeg), lens.skew);
        const reliefWanted = reliefHeld() ?? settings.relief > 0.5; // 2026-12-20: Settings › Display › Surface relief, unless the session holds it (render/reliefAtlas.ts `holdRelief`)
        if (reliefWanted !== reliefIsOn()) setRelief(reliefWanted);
        reliefTick(veil.covered ? journeys.budget : undefined); // the surface relief's sets, made a little each frame while it is on, and under the veil as much as the chunks are (render/reliefAtlas.ts)
        snowPrints.update(time, alpha); // 2026-12-23: what comes down on the snow presses it (render/snowPrints.ts)
        snowTick(veil.covered ? Infinity : 1); // the wind's drifts, made once where there is snow (render/snow.ts)
        nearField.tick(camera.getWorldPosition(nearEye), camera, performance.now() / 1000); // and the faces near the eye displaced by them (render/displaceField.ts)
        updateWorldUniforms(fx, time, cinema.active || free ? camera.position : nearLens(camera, game), views.glow ?? noGlow, pipeline.size);
        updatePostUniforms(pipeline.post, fx, time, pipeline.size);
        snowSend(pipeline.renderer); // what has been pressed into the snow, given to the GPU
        veil.frame(wall, menuOpen() || dialogue.open); // what of it stands, where a journey is on
        if (!veil.covered) (pipeline.render(scene, camera, world ? at : null, outward ? 1 - under : null), photo.after(), worldDrawn()); // nothing shows under the veil: its frames go to the making
        walkers.take(time); // (after the world, whose shadows lie on them; and while nothing of it shows as well)
        if (!veil.covered) editor?.draw(pipeline.renderer, camera); // over the finished picture
        hud.update(camera);
        coopHud.update(camera, cinema.active || extras.hidesHud || !!editor?.active || veil.bare);
        careHud.update(camera, cinema.active || extras.hidesHud || !!editor?.active || veil.bare);
        extras.update(pipeline.renderer.info.render.calls, pipeline.renderer.info.render.triangles);
        if (!panel) return;
        panel.refresh();
        frames++;
        const now = performance.now();
        if (now - statsAt >= 500) {
          const fps = Math.round((frames * 1000) / (now - statsAt));
          panel.setStats(`${fps} fps · ${pipeline.renderer.info.render.calls} draws\n${playerStats(game)}${world ? worldStats(game, world) : ''}`);
          [frames, statsAt] = [0, now];
        }
      },
    },
    SIM.hz,
    SIM.maxFrameSeconds,
    (e) => (console.error(e), haltAutosave(), showCrash('error', e instanceof Error ? e.message : String(e))), // a frame threw: stop, and say so
  );
}

const failedStart = (error: unknown): void => {
  console.error(error);
  haltAutosave();
  showCrash('error', error instanceof Error ? error.message : String(error));
};
const launch = (opts: StartOptions, shell: Shell): void => void startGame(opts, shell).catch(failedStart);

const params = new URLSearchParams(location.search);
const variant = params.get('variant');
readModelSwitch(params, params.has('spawn') || params.has('bestiary')); // the one switch: every creature as its model since 2026-12-24, their sprites with `?models=off` (docs/CREATURE_MODELS.md §7)
if (params.has('relief')) holdRelief(params.get('relief') !== '0'); // 2026-12-20: the surface relief held one way for the session, over Settings › Display (render/reliefAtlas.ts; docs/SURFACE_MAPS.md)
const entry = entryOf(params, flagged(NEW_GAME_FLAG, true));
if (entry === 'mounts') void startMountGallery().catch(failedStart);
else if (entry === 'look') startLookTest();
else if (entry === 'bestiary') void startBestiary().catch(failedStart);
else {
  const opts: StartOptions = {
    debug: params.has('debug'),
    arena: !__DEMO__ && (params.has('arena') || params.has('spawn')), // (the developers' combat arena: not in the demo)
    fresh: params.has('fresh'),
    creature: params.get('spawn') ?? undefined,
    variant: variant === 'eldritch' || variant === 'boss' ? variant : undefined,
    bench: params.has('bench'),
    perf: params.has('perf'),
    trailer: params.has('trailer'),
    hold: params.has('hold') ? Number(params.get('hold')) : undefined,
    edit: params.has('edit'),
    outside: stageOf(params.get('outside')) ?? undefined,
    stands: standsIn(params.get('stands')) ?? undefined,
  };
  const shell = createShell();
  if (entry === 'world') { // (a developer's flag; the world editor's reload goes straight back to the world)
    makeAhead(); // 2026-12-23, 2026-12-25: what is painted and sculpted, off the frame
    launch(opts, shell);
  } else {
    const ready = prepare(shell); // 2026-12-28: in the dark before the menu, in silence (docs/TITLE.md)
    if (entry === 'anew') anew(shell, ready, () => launch({ ...opts, fresh: true, intro: true }, shell)); // begun anew from an ending
    else title(shell, ready, (fresh, difficulty) => launch({ ...opts, fresh, intro: fresh, difficulty }, shell));
  }
}

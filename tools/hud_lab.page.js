// Dev only (tools/hud_lab.mjs): the game's HUD as main.ts makes it, over a still of the world, with a game under it whose numbers are set by
// hand and whose systems do not run. No 3D renderer: a state costs a second, where the game itself costs a minute.
import { PerspectiveCamera } from 'three';
import { loadFonts } from '/src/ui/fonts.ts';
import { story, t } from '/src/core/i18n.ts';
import { useDevice } from '/src/core/device.ts';
import { createShell } from '/src/ui/shell.ts';
import { loadEyeModels } from '/src/render/instrument/eyeModels.ts';
import { createHud } from '/src/ui/hud.ts';
import { createCoopHud } from '/src/ui/coopHud.ts';
import { createMapPainter } from '/src/ui/mapPainter.ts';
import { workArt } from '/src/ui/mapArt.ts';
import { pictureBox } from '/src/ui/uiScale.ts';
import { createWorldGame } from '/src/systems/game.ts';
import { signPlace, teleport } from '/src/systems/checkpoints.ts';
import { spawnCreature } from '/src/systems/creatures.ts';
import { joinCompanion } from '/src/systems/coop.ts';
import { REGIONS } from '/src/data/regions.ts';
import { explore, revealRegion } from '/src/systems/exploration.ts';
import { CLOCK } from '/src/data/lifeTuning.ts';
import { RENDER, SANITY, SIM } from '/src/data/tuning.ts';
import { fovOf, placeCamera } from '/src/render/followCamera.ts';
import { advance, startMove } from '/src/systems/actions.ts';
import { loseSanity } from '/src/systems/sanity.ts';
import { burnsFor, nextLanternOil, pourLantern } from '/src/systems/lanternOil.ts';
import { LANTERN_OIL_KNOWN } from '/src/data/lanternOils.ts';
import { nextBladeOil } from '/src/systems/bladeOils.ts';
import { fullOf, load as loadAil } from '/src/systems/afflictions.ts';
import { attacksOf, defOf } from '/src/systems/creatures.ts';
import { speakerPlace } from '/src/systems/npcs.ts';
import { SHUT_INS } from '/src/data/shutIns.ts';
import { shutInSpot } from '/src/world/shutInAt.ts';
import { gatePlan } from '/src/world/gatePlan.ts';
import { worldLayout } from '/src/world/placements.ts';
import { yawOfDir } from '/src/world/worldMap.ts';

const q = new URLSearchParams(location.search);
const clock = window.labClock;
/** Where the investigator stands in a still that says nothing of it itself: an Elder Sign, and how many paces from it (tools/hud_lab.mjs `PLACES`). */
const SIGNS = { night: ['hub_quad', 0], street: ['arkham_streets', 6], snow: ['mountains_camp', 6], dream: ['dream_sarnath', 6], lattice: ['lattice_vertex', 6], desert: ['pnakotus_camp', 6] };
const BANDS = [['lucid', SANITY.bands[0]], ['uneasy', SANITY.bands[1]], ['fractured', SANITY.bands[2]], ['unmoored', -1]];

export async function startLab() {
  await Promise.all([loadFonts(), q.has('plain') ? null : loadEyeModels()]);
  localStorage.clear();
  const [still, view] = [document.getElementById('world'), document.getElementById('view')];
  const shell = createShell();
  shell.veil.lift?.(0);
  const kept = new Set(document.body.children); // what is not the HUD's: the still, the picture's box, the shell's own
  if (q.has('lang')) shell.change('language', ['en', 'de', 'fr', 'es'].indexOf(q.get('lang')));
  if (q.has('font')) shell.change('font', Number(q.get('font')));
  if (q.has('ui')) shell.change('uiScale', Number(q.get('ui')));
  if (q.has('still')) shell.change('reducedMotion', 1);
  const l = { t, story, clock, wait: clock.wait, shell };
  let raf = 0;
  let running = true;
  let each = null;

  /** A HUD newly made over a game newly made, the investigator at an Elder Sign: `place`, the still to stand behind it. */
  l.fresh = async (place = 'night') => {
    running = false;
    clock.pace(1);
    each = null;
    for (const d of [...document.body.children]) if (!kept.has(d)) d.remove();
    useDevice(q.get('pad') ? 'pad' : 'keys');
    still.style.visibility = 'visible';
    still.onerror = () => (still.style.visibility = 'hidden');
    still.src = `/__world/${place}.png`;
    const box = pictureBox(innerWidth, innerHeight);
    Object.assign(view.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
    const g = (l.g = createWorldGame({ difficulty: 'dream' }));
    const camera = (l.camera = new PerspectiveCamera(RENDER.fovDeg, RENDER.width / RENDER.height, RENDER.near, RENDER.far));
    l.painter = createMapPainter(g);
    l.lit = 0;
    g.lit = () => l.lit;
    l.acting = new Set(); // whose moves go on
    l.tips = false;
    l.stood = await fetch(`/__world/${place}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null); // where everyone in the still stands
    l.hour(0.3);
    if (SIGNS[place]) l.at(...SIGNS[place]);
    else if (l.stood) {
      teleport(g, l.stood.me);
      l.turn(l.stood.yaw, l.stood.pitch);
    }
    l.chart(2);
    l.held = 0;
    l.hud = createHud(g, l.painter, () => l.held, () => true, { held: () => false, quiet: () => true, northUp: () => q.has('north'), tips: () => !!l.tips });
    l.coop = createCoopHud(g);
    l.looking();
    running = true;
    cancelAnimationFrame(raf);
    let last = performance.now();
    let owed = 0;
    const frame = () => {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      const now = performance.now();
      owed += Math.min(200, now - last) * SIM.hz / 1000;
      last = now;
      for (; owed >= 1; owed--) {
        g.frame++;
        for (const k of ['steady', 'mended']) if (g.player[k] > 0) g.player[k]--;
        for (const e of l.acting) advance(g.ecs.c.actor.get(e));
        each?.(g);
      }
      if (clock.rate !== 1) for (const a of document.getAnimations()) if (a.playbackRate !== clock.rate) a.updatePlaybackRate(clock.rate);
      l.looking();
      l.hud.update(camera);
      l.coop.update(camera, false);
    };
    raf = requestAnimationFrame(frame);
    await clock.wait(60);
    return g;
  };
  l.each = (fn) => (each = fn); // called for every step of the sixtieth of a second
  l.looking = () => { placeCamera(l.camera, l.g, 1); l.camera.fov = fovOf(l.g, 1); l.camera.updateProjectionMatrix(); l.camera.updateMatrixWorld(true); };
  /** Draws the map's sheets about the investigator whole (in the game they come a little each frame). */
  l.chart = async (n = 6) => { for (let i = 0; i < n; i++) { await clock.wait(60); workArt(30000); } };
  l.hour = (phase) => { const secs = l.g.frame / SIM.hz; l.g.frame += Math.round(((((phase - CLOCK.start) * CLOCK.night - secs) % CLOCK.night + CLOCK.night) % CLOCK.night) * SIM.hz); };
  l.me = () => l.g.ecs.c.transform.get(l.g.player.id);
  /** Stands the investigator by an Elder Sign, `dist` paces from it, the ground about it walked. */
  l.at = (id, dist = 0, turn = Math.PI) => {
    const s = signPlace(id);
    const dir = Math.atan2(s.x - s.rest.x, s.z - s.rest.z) + turn;
    teleport(l.g, { x: s.rest.x + Math.sin(dir) * dist, z: s.rest.z + Math.cos(dir) * dist, yaw: dir });
    l.turn(dir);
    l.g.overworld.region = REGIONS.find((r) => s.region ? r.id === s.region : id.startsWith(r.id))?.id ?? l.g.overworld.region;
    l.g.overworld.discovered.add(id);
    for (let a = 0; a < 6; a++) explore(l.g.overworld.explored, { x: s.x + Math.cos(a) * 45, z: s.z + Math.sin(a) * 45 });
  };
  l.turn = (yaw, pitch = 0.14) => Object.assign(l.g.camera, { yaw, prevYaw: yaw, pitch, prevPitch: pitch });
  l.reveal = (...ids) => { for (const id of ids) revealRegion(l.g.overworld.explored, REGIONS.find((r) => r.id === id)); };
  /** What is in the lantern and what is carried for it: `share` of a flask left of `oil`; `burnt`: those known by their names. */
  l.lantern = ({ oil = null, share = 1, hooded = false, next = null, flasks = {}, burnt = [] }) => {
    const it = l.g.player.lantern;
    for (const id of burnt) l.g.overworld.told.add(LANTERN_OIL_KNOWN + id);
    Object.assign(it, { oil, left: oil ? Math.round(burnsFor(oil) * share) : 0, hooded, next });
    Object.assign(it.flasks, flasks);
  };
  /** The oil is chosen so many times over, as by its button; a flask of `id` is poured in. */
  l.choose = (times) => { for (let i = 0; i < times; i++) nextLanternOil(l.g); };
  l.pour = (id) => { l.g.player.lantern.pouring = id; pourLantern(l.g); };
  /** Stands the afflictions on `id` (docs/AFFLICTIONS.md): `load`, how full each gauge is; `held`, how much is left of each that has taken hold. They neither drain nor burn down until asked to. */
  l.ail = (id, { load = {}, held = {} }) => {
    const of = (shares, make) => Object.fromEntries(Object.entries(shares).map(([kind, share]) => [kind, make(kind, share)]));
    l.g.ecs.c.ail.set(id, {
      load: of(load, (kind, share) => share * fullOf(l.g, id, kind)),
      touched: of(load, () => l.g.frame),
      times: {},
      held: of(held, (_, share) => ({ left: Math.round(share * 1000), total: 1000, by: l.g.player.id, beat: 30, due: 0, strength: 0 })),
    });
  };
  /** One of them takes hold of `id`, as by a blow that fills its gauge. */
  l.afflict = (id, kind) => loadAil(l.g, id, l.g.player.id, { kind, load: 1000 });
  /** The weapon oils carried, and the button that turns to the next one pressed so many times. */
  l.coat = (bottles, times) => { Object.assign(l.g.player.bladeOils, bottles); for (let i = 0; i < times; i++) nextBladeOil(l.g); };
  /** Something has the investigator, and they have wrenched at it `made` times. */
  l.seized = (by, made = 0, rank = 'lesser') => { l.g.player.held = { pose: { style: 'clasp', t: 40, wrench: 0.4, hurt: 30, lift: 0 }, by, move: 'corpse_seize', rank, made, pressed: 0, kept: 0, hurts: 0, worry: 0, from: { ...l.me().pos } }; };
  l.mind = (sanity) => Object.assign(l.g.mind, { sanity, band: BANDS.find(([, floor]) => sanity > floor)[0] });
  l.body = (hp, stamina) => { const c = l.g.ecs.c; const [h, s] = [c.health.get(l.g.player.id), c.stamina.get(l.g.player.id)]; h.hp = hp * h.max; if (stamina !== undefined) s.value = stamina * s.max; };
  l.grown = (vigour, endurance) => { const c = l.g.ecs.c; const [h, s] = [c.health.get(l.g.player.id), c.stamina.get(l.g.player.id)]; Object.assign(l.g.player.levels, { vigour, endurance }); h.max = h.hp = 160 + 16 * vigour; s.max = s.value = 100 + 8 * endurance; };
  /** A blow taken or dealt, told as combat.ts tells it. */
  l.hit = (attacker, target, damage, outcome = 'hit', more = {}) => { const h = l.g.ecs.c.health.get(target); if (h) h.hp = Math.max(0, h.hp - damage); l.g.events.emit('Hit', { attacker, target, damage, outcome, move: 'light1', at: { ...l.g.ecs.c.transform.get(target).pos }, ...more }); };
  /** A creature `ahead` paces before the investigator and `right` of them, hunting them (or not). */
  l.foe = (id, ahead = 5, right = 0, { state = 'engage', variant } = {}) => {
    const [p, y] = [l.me().pos, l.g.camera.yaw];
    const at = { x: p.x + Math.sin(y) * ahead - Math.cos(y) * right, z: p.z + Math.cos(y) * ahead + Math.sin(y) * right, yaw: y + Math.PI };
    const e = spawnCreature(l.g, id, at, variant);
    const br = l.g.ecs.c.brain.get(e);
    if (br && state) Object.assign(br, { state, target: l.g.player.id });
    return e;
  };
  /** A horror whose fight with the investigator is under way. */
  l.fight = (id, ahead = 9, right = 0, more = {}) => {
    const e = l.foe(id, ahead, right);
    const f = l.g.ecs.c.fight.get(e);
    Object.assign(f, { engaged: true, frames: 0, sig: {}, veiled: false }, more);
    l.g.events.emit('BossEngaged', { entity: e, name: l.g.ecs.c.combatant.get(e).name });
    l.g.events.emit('BossPhase', { entity: e, phase: 0 });
    return e;
  };
  /** The creatures of the still, where they stand in it. */
  l.standing = () => (l.stood?.foes ?? []).map((f) => {
    const e = spawnCreature(l.g, f.id, f);
    Object.assign(l.g.ecs.c.brain.get(e), { state: 'engage', target: l.g.player.id });
    return e;
  });
  /** The still's horror, its fight begun. */
  l.horror = (id = l.stood?.foes?.[0]?.id ?? 'hastur') => {
    const e = l.fight(id);
    const at = l.stood?.foes?.[0];
    if (at) Object.assign(l.g.ecs.c.transform.get(e).pos, { x: at.x, z: at.z });
    return e;
  };
  l.phase = (e, i) => {
    const [f, h] = [l.g.ecs.c.fight.get(e), l.g.ecs.c.health.get(e)];
    Object.assign(f, { phase: i, phasedAt: f.frames });
    h.hp = Math.min(h.hp, h.max * (f.script.phases[i].hpBelow - 0.01));
    l.emit('BossPhase', { entity: e, phase: i });
  };
  /** A horror's stance, or a foe's poise, worn to a share of itself; broken, with the opening that follows. */
  l.worn = (e, share) => { const po = l.g.ecs.c.poise.get(e); Object.assign(po, { value: po.max * share, calm: 0 }); };
  l.broken = (e) => { const po = l.g.ecs.c.poise.get(e); Object.assign(po, { value: po.max, broken: true, calm: 0 }); l.parried(e); l.hit(l.g.player.id, e, 60, 'interrupted'); };
  l.parried = (e) => { startMove(l.g.ecs.c.actor.get(e), 'parried'); l.acting.add(e); };
  /** A blow begun at the investigator, which goes on. */
  l.windUp = (e) => {
    const [a, def] = [l.g.ecs.c.actor.get(e), defOf(l.g, e)];
    const id = attacksOf(def).find((m) => a.moves[m]?.hit) ?? attacksOf(def)[0];
    startMove(a, id);
    l.acting.add(e);
  };
  l.lose = (n) => loseSanity(l.g, n);
  l.say = (key, params, more = {}) => l.emit('Notice', { text: t(key, params), ...more });
  l.looted = (item, n, worth = 0, refused = false) => l.emit(refused ? 'LootRefused' : 'Looted', refused ? { item } : { item, n, worth, into: l.g.player.id });
  /** Stands the investigator `dist` paces before a place, facing it. */
  l.before = (at, dist, from = 0) => {
    const [x, z] = [at.x + Math.sin(from) * dist, at.z + Math.cos(from) * dist];
    const yaw = Math.atan2(at.x - x, at.z - z);
    teleport(l.g, { x, z, yaw });
    l.turn(yaw);
  };
  l.by = (npc, dist) => l.before(speakerPlace(npc), dist);
  l.byDoor = (id = SHUT_INS[0].id) => l.before(shutInSpot(id).step, 0.3);
  l.byFog = () => { const w = gatePlan(worldLayout()).fogs.find((f) => !f.gate) ?? gatePlan(worldLayout()).fogs[0]; l.before(w, 1.6, w.yaw); };
  l.byGate = () => { const w = worldLayout().gates[0]; l.before(w, 3, yawOfDir(w.face)); };
  l.beside = (ahead = 3, right = 2) => {
    const [p, y] = [l.me().pos, l.g.camera.yaw];
    const it = l.g.ecs.c.transform.get(l.g.coop.seat.id).pos;
    Object.assign(it, { x: p.x + Math.sin(y) * ahead - Math.cos(y) * right, z: p.z + Math.cos(y) * ahead + Math.sin(y) * right });
  };
  l.lock = (e) => { l.g.lock.target = e; };
  l.companion = () => { joinCompanion(l.g); return l.g.coop; };
  l.emit = (name, payload = {}) => l.g.events.emit(name, payload);
  l.go = (rate) => clock.pace(rate);
  /** Lets `s` seconds of the game pass, quickly. */
  l.pass = async (s) => { const till = performance.now() + s * 1000; clock.pace(6); while (performance.now() < till) await clock.wait(20); clock.pace(1); };
  /** Holds everything as it is, for two pictures of the same moment. */
  l.freeze = () => { running = false; for (const a of document.getAnimations()) a.pause(); };
  await l.fresh();
  return l;
}

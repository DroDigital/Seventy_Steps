// Dev only (tools/menu_shots.mjs): the game's menus opened one at a time over a still of the world, as main.ts makes them, for an
// investigator halfway through the dream. No 3D renderer: a menu costs a second, where the game itself costs a minute.
import { loadFonts } from '/src/ui/fonts.ts';
import { setLocale, story, t } from '/src/core/i18n.ts';
import { deviceInUse, useDevice } from '/src/core/device.ts';
import { createShell } from '/src/ui/shell.ts';
import { createWorldGame } from '/src/systems/game.ts';
import { SHEETS } from '/src/render/models/modelSheet.ts';
import { waitingInSight } from '/src/ui/inSight.ts';
import { saveGame, snapshot, slotKey } from '/src/systems/save.ts';
import { signPlace } from '/src/systems/checkpoints.ts';
import { grant } from '/src/systems/relics.ts';
import { keepKey } from '/src/data/keepsakes.ts';
import { OTHER_BODY } from '/src/systems/insight.ts';
import { DOCUMENTS } from '/src/data/documents.ts';
import { HINT_IDS, HINT_KEPT } from '/src/data/fieldGuide.ts';
import { REGIONS } from '/src/data/regions.ts';
import { ACHIEVEMENTS } from '/src/data/achievements.ts';
import { noteAchievements, noteEnding } from '/src/systems/records.ts';
import { explore, revealRegion } from '/src/systems/exploration.ts';
import { workArt } from '/src/ui/mapArt.ts';
import { worldLayout } from '/src/world/placements.ts';
import { gatePlan } from '/src/world/gatePlan.ts';
import { createSignMenu } from '/src/ui/signMenu.ts';
import { createPauseMenu } from '/src/ui/pauseMenu.ts';
import { journalPage } from '/src/ui/journal.ts';
import { armsPage } from '/src/ui/armsPage.ts';
import { achievementsPage } from '/src/ui/achievements.ts';
import { coopPage } from '/src/ui/coopPage.ts';
import { createCoopSession } from '/src/ui/coopSession.ts';
import { pauseDossier, pauseFacts } from '/src/ui/pauseLedger.ts';
import { createShopMenu } from '/src/ui/shopMenu.ts';
import { createFindCard } from '/src/ui/findCard.ts';
import { createRiseMenu } from '/src/ui/riseMenu.ts';
import { createDialogue } from '/src/ui/dialogue.ts';
import { createDemoEnd } from '/src/ui/demoEnd.ts';
import { createEndingCard } from '/src/ui/endingCard.ts';
import { createMapPainter } from '/src/ui/mapPainter.ts';
import { createMinimap } from '/src/ui/minimap.ts';
import { hudCss } from '/src/ui/hudCss.ts';
import { createMapScreen } from '/src/ui/mapScreen.ts';
import { showCrash } from '/src/ui/crashScreen.ts';
import { tipOf } from '/src/systems/deathNotes.ts';
import { VEIL } from '/src/data/uiMood.ts';
import { epigraphKey } from '/src/data/regionEpigraphs.ts';
import { createDeveloperConsole } from '/src/ui/developerConsole.ts';
import { createDeveloperCommands } from '/src/systems/developerCommands.ts';
import { runCard } from '/src/ui/keepsake.ts';
import { showIntro } from '/src/ui/intro.ts';
import { showTitle } from '/src/ui/titleScreen.ts';
import { theDeep } from '/src/ui/deep.ts';
import { reducedMotion } from '/src/ui/menuFx.ts';
import { slotLines } from '/src/ui/titleSlots.ts';
import { NPCS } from '/src/data/npcs.ts';
import { SHUT_INS } from '/src/data/shutIns.ts';
import { BODIES, menuOpen } from '/src/ui/menuKit.ts';
import { dressed, paint } from '/src/render/showcase.ts';
import { person, showpiece, standing } from '/src/render/showpieces.ts';
import { CURIO_IDS } from '/src/render/curios.ts';
import { ERRAND_IDS } from '/src/render/errandCurios.ts';
import { LANTERN_OIL_IDS } from '/src/data/lanternOils.ts';
import { loadFigureModels } from '/src/render/figureModels.ts';
import { loadLanternModel } from '/src/render/lanternModel.ts';

const q = new URLSearchParams(location.search);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** The dream as it stands some eleven hours in: Innsmouth, half the arms, three relics, thirty creatures met. */
function halfway() {
  const kept = sessionStorage.getItem('lab-save'); // (made once for a run of pictures: making the world twice is a second)
  const h = createWorldGame({ save: kept ? JSON.parse(kept) : seed() });
  if (!kept) {
    for (const id of ['starHook', 'yellowSeal', 'paleLamp']) grant(h, id);
    const o = h.overworld;
    for (const id of ['hub', 'arkham', 'providence']) revealRegion(o.explored, REGIONS.find((r) => r.id === id));
    for (const id of o.discovered) { const p = signPlace(id); for (let a = 0; a < 6; a++) explore(o.explored, { x: p.x + Math.cos(a) * 60, z: p.z + Math.sin(a) * 60 }); }
    sessionStorage.setItem('lab-save', JSON.stringify(snapshot(h)));
  }
  h.overworld.region = 'innsmouth';
  h.mind.sanity = 72;
  return h;
}

const READ = new Set(['door', 'keen', 'silver', 'lantern', 'hood', 'shy']); // the hints that a state of menu_shots.mjs turns to, given whatever their place in the guide

/** That dream as a save. */
function seed() {
  const g = createWorldGame({ difficulty: 'deep' });
  const s = snapshot(g);
  const at = signPlace('innsmouth_square').rest;
  const slain = worldLayout().spawns.filter((p) => /^boss:/.test(p.id) && /keziah|joseph_curwen|colour_out|wilbur/.test(`${p.id}${p.creature ?? ''}${p.entity ?? ''}`)).map((p) => p.id);
  const docs = Object.keys(DOCUMENTS);
  Object.assign(s, {
    at: { x: at.x, z: at.z, yaw: at.yaw }, sign: 'innsmouth_square', slain,
    discovered: ['hub_quad', 'hub_dream', 'arkham_streets', 'arkham_heath', 'arkham_witch', 'prov_benefit', 'prov_kingsport', 'innsmouth_square', 'vermont_road', 'dream_wood', 'dream_cavern'].filter((id) => signPlace(id)),
    read: docs.filter((_, i) => i % 3 === 0), echoes: 8450, hp: 9999, sanity: 72, insight: 9,
    upgrades: {}, levels: { vigour: 7, endurance: 6, might: 8 }, arms: ['axe', 'razor'], weapon: 'axe', stones: 4, shards: 1,
    reinforced: { cane: 3, axe: 2 }, laudanum: 2, reagent: 4, reagentMax: 6, oil: 2, ammo: 5, rounds: 11, gun: 1,
    seen: ['deep_one', 'innsmouth_hybrid', 'dagon_priest', 'cthulhu_cultist', 'ghoul', 'zoog', 'night_gaunt', 'reanimated_corpse', 'rat_swarm', 'mi_go', 'elder_thing', 'shoggoth', 'dhole', 'colour_out_of_space', 'wilbur_whateley', 'keziah_mason', 'brown_jenkin', 'joseph_curwen', 'the_hound', 'zann_window_thing', 'father_dagon', 'mother_hydra', 'cthulhu', 'nyarlathotep', 'pickman', 'cats_of_ulthar', 'serpent_man', 'zkauba'],
    quests: { borrowed_reins: 2, sleepers: 1, witch_house: 5, descent: 1, kadath: 0, zadok: 0, akeley: 0, curwen: 1, cold_room: 1, light_on_the_board: 2, ward_two: 1 }, tracked: 'zadok',
    met: ['peaslee', 'gilman', 'morgan', 'kuranes', 'zadok', 'wilmarth', 'willett', 'curtis'],
    places: [], sold: { star_stone: 1 }, tally: { frames: 60 * 60 * 60 * 11.4, kills: 214, deaths: 23, echoes: 48210 },
    told: [...(s.told ?? []), ...HINT_IDS.filter((id, i) => i % 3 !== 2 || READ.has(id)).map((id) => HINT_KEPT + id), ...['olibanum', 'petrol', 'ghazi'].map((o) => `lantern:${o}`), ...['hub', 'arkham', 'providence', 'innsmouth', 'vermont', 'dreamlands'].map((r) => `seen:${r}`), keepKey('sextonBelt'), keepKey('campBoots'), 'new:weapon:razor', 'new:keepsake:campBoots', ...['deep_one', 'serpent_man', 'zkauba'].map((id) => OTHER_BODY + id)],
  });
  return s;
}

/** A computer that gives the menus no 3D (`flat=1`): their drawn signs stand in for everything in the round (ui/leafArt.ts). */
function flatten() {
  for (const kind of [HTMLCanvasElement, window.OffscreenCanvas].filter(Boolean)) {
    const real = kind.prototype.getContext;
    kind.prototype.getContext = function (type, ...rest) { return /^webgl/.test(type) ? null : real.call(this, type, ...rest); };
  }
}

export async function startLab() {
  if (q.get('flat')) flatten();
  await Promise.all([loadFonts(), loadFigureModels(), loadLanternModel()]);
  const still = document.getElementById('world');
  still.onerror = () => (still.style.visibility = 'hidden'); // (no still was given: black, and no broken picture's mark in the corner)
  still.src = '/__world.png';
  localStorage.clear();
  const shell = createShell();
  shell.veil.lift?.(0);
  if (q.has('lang')) shell.change('language', ['en', 'de', 'fr', 'es'].indexOf(q.get('lang')));
  if (q.has('font')) shell.change('font', Number(q.get('font')));
  if (q.has('ui')) shell.change('uiScale', Number(q.get('ui')));
  const g = q.get('new') ? createWorldGame() : halfway(); // (`new=1`: a journey just begun, its pages all but empty)
  if (q.get('state') !== 'new') {
    saveGame(g, shell.store, 1, Date.now());
    const older = JSON.parse(shell.store.getItem(slotKey(1)));
    Object.assign(older, { at: { ...signPlace('dream_wood').rest }, cycle: 1, difficulty: 'mad', levels: { vigour: 14, endurance: 11, might: 15 }, tally: { ...older.tally, frames: 60 * 60 * 60 * 31.2 } });
    delete older.sum;
    shell.store.setItem(slotKey(2), JSON.stringify(older));
    noteAchievements(shell.store, Object.keys(ACHIEVEMENTS).filter((_, i) => i % 3 !== 1).slice(0, 13));
    noteEnding(shell.store, 'seal');
  }
  if (q.get('pad')) useDevice('pad');
  const go = () => undefined;
  const sign = createSignMenu(g, go);
  const coop = createCoopSession(g, () => undefined);
  const pause = createPauseMenu({
    settings: shell.settings, change: shell.change, saveKeys: shell.saveKeys, resume: go, map: () => map.show(),
    journal: (back, show) => journalPage(g, back, show), arms: (back, show) => armsPage(g, back, show),
    achievements: (back) => achievementsPage(shell.store, back, g), coop: (back) => coopPage(g, coop, back),
    facts: () => pauseFacts(g, shell.store, false), dossier: q.get('arena') ? undefined : (stage) => pauseDossier(stage, g), quit: go, held: () => false,
  });
  const dialogue = createDialogue(g);
  createShopMenu(g);
  const finds = createFindCard(g);
  createRiseMenu(g);
  createDemoEnd(g, () => false);
  const ending = createEndingCard(g, shell.store);
  const painter = createMapPainter(g);
  const map = createMapScreen(g, painter, go);
  /** The minimap alone, drawn on until its ground is whole (photograph it with --size 260x220 --scale 3). */
  const minimap = async () => {
    const box = Object.assign(document.createElement('div'), { style: `position:fixed;inset:0;background:#23262b;z-index:99` });
    box.dataset.hud = '';
    document.body.append(box);
    hudCss();
    const mini = createMinimap(g, box, painter, () => false);
    for (let i = 0; i < 24; i++) { mini.update(); workArt(30000); await wait(30); }
  };
  const panel = () => [...document.querySelectorAll('[data-menu]:not([data-ghost])')].filter((p) => p.offsetParent !== null || getComputedStyle(p.closest('div[style*="z-index"]') ?? p).display !== 'none').filter((p) => p.childElementCount && p.getClientRects().length).at(-1);
  /** The choices of the open page, by the words on them. */
  const choices = () => [...(panel()?.querySelectorAll('button, input') ?? [])];
  const find = (want) => (typeof want === 'number' ? choices()[want] : choices().find((b) => (b.textContent ?? '').toLowerCase().includes(want.toLowerCase())));
  const click = async (want, ms = 420) => { const b = find(want); if (!b) throw new Error(`no choice "${want}" among: ${choices().map((c) => c.textContent).join(' | ').slice(0, 600)}`); b.click(); await wait(ms); };
  const focus = async (want, ms = 260) => { const b = find(want); if (!b) throw new Error(`no choice "${want}" to focus among: ${choices().map((c) => c.textContent).join(' | ').slice(0, 600)}`); b.focus(); await wait(ms); };
  const blank = (c) => !c.width || !c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v);
  /** Waits (20 s at most) until every picture in sight on the open page is painted: a creature's model is read as its line first comes into view, which took longer here than a state waits, so its place was photographed empty. */
  const painted = async () => {
    const inSight = (c) => { const [r, l] = [c.getBoundingClientRect(), c.closest('.art')?.getBoundingClientRect() ?? c.parentElement.parentElement.parentElement.getBoundingClientRect()]; return r.width > 0 && r.top >= Math.max(0, l.top) && r.bottom <= Math.min(innerHeight, l.bottom); };
    const from = performance.now();
    while (performance.now() - from < 20000 && [...(panel()?.querySelectorAll('canvas.icon, .art canvas') ?? [])].some((c) => inSight(c) && blank(c))) await wait(100);
    await wait(300); // (it comes in softly)
    return Math.round(performance.now() - from);
  };
  const chart = async () => { for (let i = 0; i < 10; i++) { await wait(120); workArt(30000); } }; // the map's sheets, drawn whole (each is asked for as a frame of the map is first drawn)
  const tab = async (n, ms = 420) => { [...panel().querySelectorAll('.tab')][n].click(); await wait(ms); };
  /** A key pressed by the lab, which leaves the device in hand what it was: a page asked for with `pad=1` keeps the pad's buttons. */
  const press = (code, key = code) => { const held = deviceInUse(); dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true })); useDevice(held); };
  const esc = () => press('Escape');
  const title = (ms = 1900) => {
    const deep = theDeep();
    deep.calm(reducedMotion()); // (as ui/titleFlow.ts has it)
    showTitle({ deep, slots: () => slotLines(shell.store), active: 1, useSlot: go, settings: shell.settings, change: shell.change, saveKeys: shell.saveKeys, stands: Promise.resolve(), byItself: Promise.resolve(), open: () => { document.getElementById('world').style.display = 'none'; }, start: go });
    return wait(ms);
  };
  const [arms, told, world] = [[...g.player.arms], [...g.overworld.told], document.getElementById('world')];
  /** Leaves whatever is open, for the next picture on this same page (planning the world again is three seconds): false where a screen cannot be left. */
  const reset = async () => {
    for (let i = 0; i < 9 && menuOpen(); i++) { esc(); await wait(50); }
    if (menuOpen() || document.querySelector('[data-lab-stays]')) return false;
    g.player.arms.splice(0, 9, ...arms);
    g.overworld.told.clear();
    for (const k of told) g.overworld.told.add(k);
    if (document.getElementById('deep')) theDeep().end(); // (the title's water: another title has its own)
    world.style.display = '';
    await wait(640); // (the mist rolls off behind the one just left)
    return true;
  };
  const talk = (npc) => { const n = NPCS.find((x) => x.id === npc); const topic = n.topics.at(-1); g.events.emit('Talked', { npc, name: n.name, title: n.title, lines: topic.lines }); };
  /** The dead of a fight chooses where to rise, before the fog of `boss`. */
  const risen = (boss) => { document.getElementById('world').style.display = 'none'; const fog = gatePlan(worldLayout()).fogs.find((f) => f.bosses.includes(boss)); g.events.emit('RiseChoice', { candle: { x: 0, z: 0, yaw: 0 }, wall: fog?.id ?? '' }); return wait(900); };
  /** The dark after a death at `move`, once the line of it is wholly there. */
  const fallen = async (move) => { await shell.veil.cover(story(signPlace('arkham_streets')?.name ?? 'Arkham').toUpperCase(), 0.1, story(tipOf(move)), { way: 'death' }); shell.veil.progress(0.6); return wait(VEIL.loreDelay + VEIL.loreRise + 2400); };
  /** The dark of a first journey to `region`, half its ground made. */
  const journey = async (region) => { await shell.veil.cover(story(REGIONS.find((r) => r.id === region).name).toUpperCase(), 0.1, t(epigraphKey(region))); shell.veil.progress(0.6); return wait(VEIL.loreDelay + VEIL.loreRise + 1400); };
  /** Every thing the menus can show in the round, each on its own canvas (`turns`: how far round each is seen; `only`: these alone, larger). */
  const curios = async (turns = [0, 0.9], only) => {
    const sheet = document.createElement('div');
    sheet.dataset.labStays = '';
    sheet.style.cssText = 'position:fixed;inset:0;z-index:99;background:#0b0a0f;display:flex;flex-wrap:wrap;gap:2px;align-content:flex-start;font:11px sans-serif;color:#cfc7b8;overflow:auto';
    document.body.append(sheet);
    const one = async (label, draw, w, h) => {
      const cell = document.createElement('div');
      cell.textContent = label;
      const c = document.createElement('canvas');
      Object.assign(c, { width: w, height: h });
      c.style.cssText = `width:${w * 2}px;height:${h * 2}px;background:radial-gradient(#23202c,#0b0a0f 70%)`;
      cell.append(c);
      sheet.append(cell);
      draw(c.getContext('2d'));
      const whole = dressed(); // (a person whose own picture is not in yet is drawn again in it: models/modelSheet.ts)
      if (!whole) return;
      await whole;
      draw(c.getContext('2d'));
    };
    if (only === 'doors') { for (const s of SHUT_INS) { const [f, b] = [person(s.id, 'face'), person(s.id)]; for (const t of [1, 2]) paint(document.createElement('canvas').getContext('2d'), f, 60, 60, 0, t), paint(document.createElement('canvas').getContext('2d'), b, 60, 60, 0, t); await one(`${s.id} (their door)`, (c) => paint(c, f, 60, 60, 0, 1), 60, 60); await one('', (c) => paint(c, b, 260, 190, 0, 1), 260, 190); } return void (await wait(300)); } // (nobody shut in is ever seen: render/doorShown.ts)
    if (only) {
      for (const id of only) for (const t of turns) await one(id, (c) => paint(c, showpiece(id), 150, 150, t, 1), 150, 150);
      return void (await wait(300));
    }
    for (const who of ['investigator', 'companion']) { const p = standing(who, 'axe'); await one(who, (c) => paint(c, p.x, 80, 160, 0, 1, p.lit), 80, 160); const b = standing(who, 'cane', 'bust'); await one(who, (c) => paint(c, b.x, 100, 160, 0.2, 1, b.lit), 100, 160); }
    for (const n of NPCS) { const [f, b] = [person(n.id, 'face'), person(n.id)]; await one(n.id, (c) => paint(c, f, 60, 60, 0, 1), 60, 60); await one(`${n.id} bust`, (c) => paint(c, b, 60, 90, 0, 1), 60, 90); }
    if (!turns.length) return;
    for (const id of ['cane', 'axe', 'razor', 'rapier', 'cutlass', 'gun', 'laudanum', 'reagent', 'vial', 'rounds', 'silver', 'oil', ...CURIO_IDS, ...ERRAND_IDS.map((x) => `errand:${x}`)]) for (const t of turns) await one(id, (c) => paint(c, showpiece(id), 78, 78, t, 1), 78, 78);
    await wait(300);
  };
  const rested = (sign = 'innsmouth_square') => { g.events.emit('Rested', { sign, name: signPlace(sign).name }); return wait(700); };
  const paused = () => { esc(); return wait(700); };
  const developer = () => {
    const made = createDeveloperCommands(g, { setFlight: () => undefined, flightEnabled: () => false });
    createDeveloperConsole({ commands: made.commands, execute: made.execute });
    dispatchEvent(new KeyboardEvent('keydown', { key: '<' }));
  };
  const plate = () => {
    const card = runCard('The Gate Is Sealed', [['Journey', '1'], ['Time in the dream', '11:24'], ['Level', '22'], ['Horrors put down', '4 of 51'], ['Foes killed', '214'], ['Deaths', '23'], ['Echoes earned', '48,210'], ['Places found', '212 of 577'], ['Endings reached', '1 of 3']]);
    card.style.cssText = 'position:fixed;inset:0;margin:auto;height:100%;width:auto;z-index:60;image-rendering:auto';
    document.body.append(card);
  };
  return { undressed: () => SHEETS.making > 0 || waitingInSight(), ERRAND_IDS, LANTERN_OIL_IDS, bodies: BODIES, story, t, developer, plate, curios, chart, painted, press, g, shell, tipOf, sign, pause, dialogue, finds, ending, map, minimap, coop, choices, click, focus, tab, esc, title, talk, risen, fallen, journey, rested, reset, paused, wait, panel, showCrash, showIntro, NPCS, DOCUMENTS };
}

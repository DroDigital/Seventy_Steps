// Dev only (tools/menu_shots.mjs): the game's menus opened one at a time over a still of the world, as main.ts makes them, for an
// investigator halfway through the dream. No 3D renderer: a menu costs a second, where the game itself costs a minute.
import { loadFonts } from '/src/ui/fonts.ts';
import { setLocale, story, t } from '/src/core/i18n.ts';
import { deviceInUse, useDevice } from '/src/core/device.ts';
import { createShell } from '/src/ui/shell.ts';
import { createWorldGame } from '/src/systems/game.ts';
import { saveGame, snapshot, slotKey, keepNight } from '/src/systems/save.ts';
import { signPlace } from '/src/systems/checkpoints.ts';
import { grant } from '/src/systems/relics.ts';
import { keepKey } from '/src/data/keepsakes.ts';
import { OTHER_BODY } from '/src/systems/insight.ts';
import { DOCUMENTS } from '/src/data/documents.ts';
import { ASKS } from '/src/data/asks/index.ts';
import { HANDED } from '/src/data/asks/pages.ts';
import { seen, sheet } from '/src/data/speech.ts';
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
import { nightOffered } from '/src/ui/nightOffer.ts';
import { fatesSave } from '/tools/menu_shots.fates.js';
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
import { createReadFirst } from '/src/ui/readEntry.ts';
import { showTitle } from '/src/ui/titleScreen.ts';
import { theDeep } from '/src/ui/deep.ts';
import { reducedMotion } from '/src/ui/menuFx.ts';
import { slotLines } from '/src/ui/titleSlots.ts';
import { NPCS } from '/src/data/npcs.ts';
import { SHUT_INS } from '/src/data/shutIns.ts';
import { BODIES, menuOpen } from '/src/ui/menuKit.ts';
import { paint } from '/src/render/showcase.ts';
import { person, showpiece, standing } from '/src/render/showpieces.ts';
import { CURIO_IDS } from '/src/render/curios.ts';
import { ERRAND_IDS } from '/src/render/errandCurios.ts';
import { PLACE_FORMS } from '/src/render/placeCurios.ts';
import { LANTERN_OIL_IDS } from '/src/data/lanternOils.ts';
import { loadFigureModels } from '/src/render/figureModels.ts';
import { loadLanternModel } from '/src/render/lanternModel.ts';
import { questSystem } from '/src/systems/quests.ts';
import { COURT_SIGN } from '/src/systems/endings.ts';
import { waysSave } from './menu_shots.ways.js';
import { bookTitle } from '/src/systems/bookWords.ts';
import { PALED, replyKey } from '/src/data/outsideKeys.ts';
import { keepGood, letGo } from '/src/systems/outsideness.ts';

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

/**
 * Somebody who can be asked things and asks some (ui/replies.ts), made up for the photographs and never in the game: their words in each language, as
 * long as such words get (tests/asks.test.ts: 76 letters of the investigator's in English, and a third more in German and French).
 */
const LAMP = {
  en: {
    name: 'A Lamplighter', title: 'Of no street in particular',
    lines: ['They put them out at two, and I light them again. Nobody has asked me to.', 'There was a man under the last one. I took my hat off to him. He had no use for it.'],
    ask: 'Has anybody asked you what you are doing out at such an hour, with no coat on?',
    long: "I have walked this street for thirty-one winters, and I'll tell you what I have never told the company: there is one lamp more on the way home than there was on the way out. I don't count them any more. I only light them. Would you stand by it, while I go and see who's there?",
    says: ['What do you know of the horror here?', 'Who was the man under the lamp?', 'Which of them went out first?'],
    replies: ['I will stand by it.', 'There is nobody there.', 'You go home. I will light the rest.'],
    longest: ['There was nobody under the lamp when I came by, and I would have seen a man.', 'I saw him too, and he took his own hat off, and there was nothing beneath it.', 'Go home, and do not look back at them. I will see to the rest of the street.'],
    then: 'Then I will not be long. It is only to the corner.', trade: 'What have you for sale?', seen: 'He holds the pole out in front of him with both hands, as one holds a candle to look down a well. The flame at the end of it leans toward me, and there is no wind.', sheet: 'It was not lit when I LEFT it. Please go round by the other street.',
  },
  de: {
    name: 'Ein Laternenanzünder', title: 'Aus keiner bestimmten Straße',
    lines: ['Um zwei löschen sie sie, und ich zünde sie wieder an. Keiner hat mich darum gebeten.', 'Unter der letzten stand ein Mann. Ich habe den Hut vor ihm gezogen. Er konnte nichts damit anfangen.'],
    ask: 'Hat Sie schon jemand gefragt, was Sie zu solcher Stunde ohne Mantel hier draußen treiben?',
    long: 'Einunddreißig Winter lang gehe ich diese Straße, und ich sage Ihnen, was ich der Gesellschaft nie gesagt habe: Auf dem Heimweg steht eine Laterne mehr da als auf dem Hinweg. Ich zähle sie nicht mehr. Ich zünde sie nur noch an. Würden Sie bei ihr stehen bleiben, während ich nachsehe, wer da ist?',
    says: ['Was wissen Sie von dem Grauen in dieser Gegend?', 'Wer war der Mann unter der Laterne?', 'Welche von ihnen ist zuerst ausgegangen?'],
    replies: ['Ich bleibe bei ihr stehen.', 'Da ist niemand.', 'Gehen Sie nach Hause. Ich zünde die übrigen an.'],
    longest: ['Unter der Laterne stand niemand, als ich vorbeikam, und einen Mann hätte ich ganz gewiss gesehen.', 'Ich habe ihn auch gesehen, und er zog selbst den Hut, und es war nicht das Geringste darunter.', 'Gehen Sie nach Hause und sehen Sie sich nicht nach ihnen um. Um den Rest der Straße kümmere ich mich.'],
    then: 'Dann bleibe ich nicht lange. Es ist nur bis zur Ecke.', seen: 'Er hält die Stange mit beiden Händen vor sich hin, wie man eine Kerze hält, um in einen Brunnen hinabzusehen. Die Flamme an ihrem Ende neigt sich zu mir, und es geht kein Wind.', sheet: 'Sie hat nicht gebrannt, als ich sie VERLASSEN habe. Bitte gehen Sie durch die andere Straße.',
  },
  fr: {
    name: 'Un allumeur de réverbères', title: 'D’aucune rue en particulier',
    lines: ['À deux heures on les éteint, et je les rallume. Personne ne me l’a demandé.', 'Il y avait un homme sous le dernier. Je lui ai tiré mon chapeau. Il n’en avait que faire.'],
    ask: 'Est-ce que quelqu’un vous a demandé ce que vous faites dehors à cette heure-ci, sans manteau ?',
    long: 'Voilà trente et un hivers que je fais cette rue, et je vais vous dire ce que je n’ai jamais dit à la compagnie : il y a un réverbère de plus au retour qu’à l’aller. Je ne les compte plus. Je les allume, voilà tout. Voudriez-vous rester auprès de lui, le temps que j’aille voir qui est là ?',
    says: ['Que savez-vous de l’horreur qui hante ces lieux ?', 'Qui était l’homme sous le réverbère ?', 'Lequel s’est éteint le premier ?'],
    replies: ['Je resterai auprès de lui.', 'Il n’y a personne.', 'Rentrez chez vous. J’allumerai les autres.'],
    longest: ['Il n’y avait personne sous le réverbère quand je suis passé, et un homme, je l’aurais bien vu.', 'Je l’ai vu aussi, et il a lui-même ôté son chapeau, et il n’y avait rien du tout en dessous.', 'Rentrez chez vous sans vous retourner vers eux. Je m’occuperai moi-même du reste de la rue.'],
    then: 'Alors je ne serai pas long. C’est seulement jusqu’au coin.', seen: 'Il tient sa perche devant lui à deux mains, comme on tient une chandelle pour regarder au fond d’un puits. La flamme, au bout, se penche vers moi, et il n’y a pas de vent.', sheet: 'Il n’était pas allumé quand je l’ai QUITTÉ. Faites le tour par l’autre rue, je vous prie.',
  },
  es: {
    name: 'Un farolero', title: 'De ninguna calle en particular',
    lines: ['A las dos los apagan, y yo los vuelvo a encender. Nadie me lo ha pedido.', 'Había un hombre bajo el último. Me quité el sombrero ante él. No le sirvió de nada.'],
    ask: '¿Le ha preguntado alguien qué hace aquí fuera a estas horas y sin abrigo?',
    long: 'Hace treinta y un inviernos que recorro esta calle, y le diré lo que nunca le he dicho a la compañía: a la vuelta hay un farol más que a la ida. Ya no los cuento. Solo los enciendo. ¿Querría usted quedarse junto a él mientras voy a ver quién está ahí?',
    says: ['¿Qué sabe usted del horror de este lugar?', '¿Quién era el hombre bajo el farol?', '¿Cuál de ellos se apagó primero?'],
    replies: ['Me quedaré junto a él.', 'Ahí no hay nadie.', 'Váyase a casa. Yo encenderé los demás.'],
    longest: ['No había nadie bajo el farol cuando pasé por aquí, y a un hombre lo habría visto sin duda.', 'Yo también lo vi, y él mismo se quitó el sombrero, y debajo no había absolutamente nada.', 'Váyase a casa y no se vuelva a mirarlos. Del resto de la calle me encargo yo mismo.'],
    then: 'Entonces no tardaré. Es solo hasta la esquina.', seen: 'Sostiene la pértiga ante sí con las dos manos, como se sostiene una vela para mirar al fondo de un pozo. La llama, en la punta, se inclina hacia mí, y no hay viento.', sheet: 'No estaba encendido cuando lo DEJÉ. Dé la vuelta por la otra calle, por favor.',
  },
};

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
  if (q.has('captions')) shell.change('captions', Number(q.get('captions')));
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
  const first = createReadFirst(g);
  /** What he writes at the first rest after the thing in the night sky, as it is read to him before the stone's own menu opens. */
  const readEntry = () => { g.events.emit('WroteOfIt', {}); first(go); };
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
  const plainly = (words) => words.replaceAll('\u2019', "'").toLowerCase(); // (what is shown has its apostrophes set: ui/typeset.ts)
  const find = (want) => (typeof want === 'number' ? choices()[want] : choices().find((b) => plainly(b.textContent ?? '').includes(plainly(want))));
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
    showTitle({ deep, slots: () => slotLines(shell.store), active: 1, useSlot: go, settings: shell.settings, change: shell.change, saveKeys: shell.saveKeys, night: { offered: (slot) => nightOffered(shell.store, slot), back: () => false }, stands: Promise.resolve(), byItself: Promise.resolve(), open: () => { document.getElementById('world').style.display = 'none'; }, start: go });
    return wait(ms);
  };
  const [arms, told, world] = [[...g.player.arms], [...g.overworld.told], document.getElementById('world')];
  /** Leaves whatever is open, for the next picture on this same page (planning the world again is three seconds): false where a screen cannot be left. */
  const reset = async () => {
    for (let i = 0; i < 9 && menuOpen(); i++) { esc(); await wait(50); }
    if (spoilt || menuOpen() || document.querySelector('[data-lab-stays]')) return false;
    g.player.arms.splice(0, 9, ...arms);
    g.overworld.told.clear();
    for (const k of told) g.overworld.told.add(k);
    if (document.getElementById('deep')) theDeep().end(); // (the title's water: another title has its own)
    world.style.display = '';
    await wait(640); // (the mist rolls off behind the one just left)
    return true;
  };
  const talk = (npc) => { const n = NPCS.find((x) => x.id === npc); const topic = n.topics.at(-1); g.events.emit('Talked', { npc, name: n.name, title: n.title, lines: topic.lines }); };
  /** The lamplighter speaks (LAMP): `asks` is what they can be asked and ask, `more` what comes with it. */
  const lamp = LAMP[q.get('lang') ?? 'en'];
  const lampSays = (asks = {}, more = {}, who = 'lab_lamplighter') => { // (`who`: whose list it is, where that matters: only a trader's has the wares in it)
    ASKS[who] = { inquiries: [], questions: [], ...asks };
    g.events.emit('Talked', { npc: who, name: lamp.name, title: lamp.title, lines: [lamp.lines[1]], ...more });
  };
  const inquiry = (k, more) => ({ id: `i${k}`, say: lamp.says[k], then: [lamp.then], ...more });
  const question = (replies, more) => ({ id: 'q', asks: [lamp.lines[0]], replies: replies.map((say, k) => ({ id: `r${k}`, say, then: [lamp.then] })), ...more });
  /** On to the list: E as often as it needs, and then the time in which a new one takes nothing. */
  const toList = async () => {
    for (let k = 0; k < 12 && !panel()?.querySelector('.sayings'); k++) { press('KeyE', 'e'); release('KeyE'); await wait(140); }
    if (!panel()?.querySelector('.sayings')) throw new Error('no list came');
    await wait(1300);
  };
  const release = (code) => void dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
  const tap = async (code, ms = 60) => { press(code); await wait(ms); release(code); await wait(240); };
  /** Holds `code` until the line under the light is taken, however few frames a busy machine draws meanwhile. */
  const answer = async (code) => {
    press(code);
    for (let k = 0; k < 250 && panel()?.querySelector('.sayings'); k++) await wait(100);
    release(code);
    await wait(240);
  };
  /** Holds `code` until the ink of the line has run by `share` (0..1), and stops the page there: no frame comes after it (the next picture starts from a page of its own). */
  const hold = async (code, share) => {
    const ink = () => Number(panel()?.querySelector('.say.runs')?.style.getPropertyValue('--ink') ?? 0);
    const raf = window.requestAnimationFrame;
    window.requestAnimationFrame = (f) => (ink() >= share ? 0 : raf(f));
    press(code);
    for (let k = 0; k < 250 && ink() < share; k++) await wait(100); // (the ink runs by frames: a busy machine draws few of them)
    if (ink() < share) throw new Error('no ink ran');
    await wait(500);
  };
  /** Until every word of the line has come out of the dark (half a minute at the most). */
  const allSaid = async () => {
    for (let k = 0; k < 150 && [...(panel()?.querySelectorAll('.talk-line span') ?? [])].some((w) => Number(getComputedStyle(w).opacity) < 1); k++) await wait(200);
    await wait(500);
  };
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
    const one = (label, draw, w, h) => {
      const cell = document.createElement('div');
      cell.textContent = label;
      const c = document.createElement('canvas');
      Object.assign(c, { width: w, height: h });
      c.style.cssText = `width:${w * 2}px;height:${h * 2}px;background:radial-gradient(#23202c,#0b0a0f 70%)`;
      cell.append(c);
      sheet.append(cell);
      draw(c.getContext('2d'));
    };
    if (only === 'doors') { for (const s of SHUT_INS) { const [f, b] = [person(s.id, 'face'), person(s.id)]; for (const t of [1, 2]) paint(document.createElement('canvas').getContext('2d'), f, 60, 60, 0, t), paint(document.createElement('canvas').getContext('2d'), b, 60, 60, 0, t); one(`${s.id} (their door)`, (c) => paint(c, f, 60, 60, 0, 1), 60, 60); one('', (c) => paint(c, b, 260, 190, 0, 1), 260, 190); } return void (await wait(300)); } // (nobody shut in is ever seen: render/doorShown.ts)
    if (only) {
      for (const id of only) for (const t of turns) one(id, (c) => paint(c, showpiece(id), 150, 150, t, 1), 150, 150);
      return void (await wait(300));
    }
    for (const who of ['investigator', 'companion']) { const p = standing(who, 'axe'); one(who, (c) => paint(c, p.x, 80, 160, 0, 1, p.lit), 80, 160); const b = standing(who, 'cane', 'bust'); one(who, (c) => paint(c, b.x, 100, 160, 0.2, 1, b.lit), 100, 160); }
    for (const n of NPCS) { const [f, b] = [person(n.id, 'face'), person(n.id)]; one(n.id, (c) => paint(c, f, 60, 60, 0, 1), 60, 60); one(`${n.id} bust`, (c) => paint(c, b, 60, 90, 0, 1), 60, 90); }
    if (!turns.length) return;
    for (const id of ['cane', 'axe', 'razor', 'rapier', 'cutlass', 'gun', 'laudanum', 'reagent', 'vial', 'rounds', 'silver', 'oil', ...CURIO_IDS, ...ERRAND_IDS.map((x) => `errand:${x}`)]) for (const t of turns) one(id, (c) => paint(c, showpiece(id), 78, 78, t, 1), 78, 78);
    await wait(300);
  };
  const rested = (sign = 'innsmouth_square') => { g.events.emit('Rested', { sign, name: signPlace(sign).name }); return wait(700); };
  const paused = () => { esc(); return wait(700); };
  const developer = () => {
    const made = createDeveloperCommands(g, { setFlight: () => undefined, flightEnabled: () => false });
    createDeveloperConsole({ commands: made.commands, execute: made.execute });
    dispatchEvent(new KeyboardEvent('keydown', { key: '<' }));
  };
  /** The journal's page Ways Out, for one of the saves of menu_shots.ways.js. */
  let spoilt = false; // (the journey is another one after it: the next picture starts from a page of its own)
  const ways = async (which, open = true) => {
    spoilt = true;
    waysSave(g, which);
    for (let i = 0; i < 61; i++) { g.frame++; questSystem(g); }
    await paused();
    await click(2, 900);
    if (open) await click(t('ways.title'), 900);
    else await focus(t('ways.title').toLowerCase());
    await wait(500);
    await painted();
  };
  /** The page he does not remember writing (src/ui/bookPage.ts), for one of the same saves; or as it lies in the journal; or the foot of it on an Elder Sign's page. */
  const book = async (which, how = 'open', then = () => undefined, late = 500) => {
    spoilt = true;
    waysSave(g, which);
    then();
    if (how === 'sign') return rested('innsmouth_square');
    await paused();
    await click(2, 700);
    await tab(2, 600);
    if (how === 'open') await click(bookTitle(g), late);
    else if (how !== 'none') await focus(bookTitle(g).toLowerCase());
    if (late >= 500) await wait(500);
    await painted();
  };
  /** One of the other leaves of his notebook (src/systems/notebook.ts), for one of the same saves: held open, or as it lies in the journal. */
  const leaf = async (which, name, how = 'open') => {
    spoilt = true;
    waysSave(g, which);
    await paused();
    await click(2, 700);
    await tab(2, 600);
    if (how === 'open') await click(t(name), 500);
    else await focus(t(name).toLowerCase());
    await wait(500);
    await painted();
  };
  /** Two people are answered well; and a night is slept. */
  const eased = () => { keepGood(g, replyKey('herrero', 'bottle', 'pour_away')); keepGood(g, replyKey('gilman', 'sleep', 'sit_up')); };
  const slept = () => void letGo(g);
  /** Everything that moves by itself on the page stands as it is so many milliseconds after it was opened. */
  const stopAt = (ms) => document.getAnimations().forEach((a) => { if (a.effect?.target?.closest?.('.ways')) { a.pause(); a.currentTime = ms; } });
  /** One of those saves, with nothing open. */
  const saved = (which) => { spoilt = true; waysSave(g, which); g.overworld.told.delete(PALED); };
  /** The menu of the Court's own Elder Sign, for one of them. */
  const waysSign = async (which) => {
    spoilt = true;
    waysSave(g, which);
    for (let i = 0; i < 61; i++) { g.frame++; questSystem(g); }
    g.overworld.sign = COURT_SIGN;
    await rested(COURT_SIGN);
  };
  /** What became of eight of them (tools/menu_shots.fates.js), on an ending's last page. */
  const fates = async (which, id = 'seal', late = 9500) => {
    spoilt = true;
    fatesSave(g, which);
    ending.show(id);
    await wait(800);
    await click(0, late);
  };
  /** The night before the Court is kept, for one of the saves of Ways Out; `ended`: and the slot has an ending in it. */
  const night = (which, ended) => {
    spoilt = true;
    waysSave(g, which);
    keepNight(g, shell.store, 1);
    if (ended) g.overworld.ending = ended;
    saveGame(g, shell.store, 1, Date.now());
  };
  const plate = () => {
    const card = runCard('The Gate Is Sealed', [['Journey', '1'], ['Time in the dream', '11:24'], ['Level', '22'], ['Horrors put down', '4 of 51'], ['Foes killed', '214'], ['Deaths', '23'], ['Echoes earned', '48,210'], ['Places found', '212 of 577'], ['Endings reached', '1 of 3']]);
    card.style.cssText = 'position:fixed;inset:0;margin:auto;height:100%;width:auto;z-index:60;image-rendering:auto';
    document.body.append(card);
  };
  /** The end of the page that is open. */
  const foot = () => panel()?.querySelectorAll('.scroll').forEach((b) => (b.scrollTop = b.scrollHeight));
  return { LANTERN_OIL_IDS, ways, book, leaf, eased, slept, stopAt, saved, waysSign, fates, night, foot, lamp, lampSays, inquiry, question, toList, tap, hold, answer, allSaid, seen, sheet, HANDED, ERRAND_IDS, PLACE_IDS: Object.keys(PLACE_FORMS), bodies: BODIES, story, t, developer, plate, curios, chart, painted, press, g, shell, tipOf, sign, pause, dialogue, finds, ending, map, minimap, coop, choices, click, focus, tab, esc, title, talk, risen, fallen, journey, rested, reset, paused, wait, panel, showCrash, showIntro, readEntry, NPCS, DOCUMENTS };
}

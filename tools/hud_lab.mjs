/**
 * Photographs the game's whole HUD in every state it is read in (2026-12-29), over a still of the world, with a game under it and no 3D renderer
 * (tools/hud_lab.html), so a state costs a second or two where the running game costs a minute (tools/hud_shots.mjs, for the last look).
 *
 *   node tools/hud_lab.mjs <out dir> [--stills dir] [--place snow] [--size 1280x720] [--scale 1] [--query "lang=de&ui=1.5&font=1&pad=1&still=1&north=1"] [--check] [--jobs 3] [--keep | --url u] [state ...]
 *   node tools/hud_lab.mjs <out dir> --strip [state ...]              what moves, as rows of frames
 *   node tools/hud_lab.mjs --photograph <dir> [--url http://127.0.0.1:5173] [place ...]   the stills themselves, from the running game (`npm run dev`)
 *
 * No states: every one (STATES below); a name's beginning takes all that begin so. `--place` lays every state over that still instead of its own. `--query`: the language, the size of the
 * interface, the typeface (0 to 2), a controller in hand, reduced motion, north kept up on the compass. The stills are kept in build/hud_stills; without them the HUD stands over a plain dark.
 * `--check` says of each state what words are under 13 px, stand out too little from what is behind them (measured on the picture: under 4.5:1, or 3:1 from 24 px), leave the picture, or lie over another part's.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const VALUED = ['--stills', '--place', '--size', '--scale', '--query', '--jobs', '--url', '--photograph'];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const root = fileURLToPath(new URL('..', import.meta.url));
const stills = flag('--photograph', flag('--stills', join(root, 'build/hud_stills')));
const out = args.includes('--photograph') ? stills : args[0];
if (!out || out.startsWith('--')) throw new Error('usage: hud_lab.mjs <out dir> [--stills dir] [--place name] [--size WxH] [--scale n] [--query q] [--check] [--strip] [--jobs n] [--keep | --url u] [state ...]');
const [width, height] = flag('--size', '1280x720').split('x').map(Number);
const taken = new Set(VALUED.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const asked = args.filter((a, i) => !a.startsWith('--') && !taken.has(i) && a !== out);
mkdirSync(out, { recursive: true });

/** The places the stills show: the Elder Sign they are taken by and how far from it, the hour, and who stands there. */
const PLACES = {
  night: { sign: 'hub_quad', dist: 0, phase: 0.35 },
  street: { sign: 'arkham_streets', dist: 6, phase: 0.2 },
  snow: { sign: 'mountains_camp', dist: 6, phase: 0.88 },
  dream: { sign: 'dream_sarnath', dist: 6, phase: 0.9 },
  lattice: { sign: 'lattice_vertex', dist: 6, phase: 0.4 },
  desert: { sign: 'pnakotus_camp', dist: 6, phase: 0.88 },
  foe: { sign: 'arkham_heath', dist: 9, phase: 0.3, foes: [['deep_one', 5.2, 0.7], ['ghoul', 7.4, -1.9], ['reanimated_corpse', 6.2, 2.6]] },
  boss: { boss: 'hastur', phase: 0.3 },
};

/** Each state: the still it stands over, how it is come to (run in the page with the lab, `l`), and for `--strip` what is set going, when it is photographed (milliseconds) and what of the picture (x, y, width, height of 1280×720). */
const TOP_LEFT = [0, 0, 480, 210];
const MIDDLE = [320, 420, 640, 300];
const RIGHT = [900, 0, 380, 360];
const GAUGES = [470, 530, 340, 190];
const FIVE = ['bleed', 'poison', 'burn', 'frost', 'delirium'];
/** All five at one level (more of them than ever stand at once), and a strip of one as it takes hold of him. */
const all = (place, set) => ({ place, run: `async (l) => { const of = (n) => Object.fromEntries(${JSON.stringify(FIVE)}.map((k) => [k, n])); l.body(0.7, 0.8); l.ail(l.g.player.id, ${set}); await l.wait(1400); }` });
const taking = (kind) => ({ at: [0, 60, 130, 220, 340, 520, 900, 1500], clip: GAUGES, before: `async (l) => { l.body(0.6, 0.8); l.ail(l.g.player.id, { load: { ${kind}: 0.9 } }); await l.wait(900); }`, go: `(l) => l.afflict(l.g.player.id, '${kind}')` });
const STATES = {
  // the mind, the body and the belt
  rest: { place: 'night', run: (l) => l.wait(300) },
  quiet: { place: 'street', run: async (l) => { l.clock.skip(12000); await l.pass(4); }, strip: { at: [0, 200, 500, 900, 1500, 2500, 3500], clip: TOP_LEFT, go: (l) => l.clock.skip(12000), rate: 0.6 } },
  waking: { place: 'street', run: async (l) => { l.clock.skip(12000); await l.pass(5); l.hit(l.foe('ghoul', 4), l.g.player.id, 22); await l.wait(250); }, strip: { at: [0, 60, 130, 220, 340, 500, 800], clip: TOP_LEFT, before: async (l) => { l.clock.skip(12000); await l.pass(5); }, go: (l) => l.hit(l.foe('ghoul', 4), l.g.player.id, 22) } },
  hurt: { place: 'street', run: async (l) => { l.body(0.9); await l.wait(200); l.hit(l.foe('ghoul', 3, 2), l.g.player.id, 38); await l.wait(160); }, strip: { at: [0, 40, 90, 160, 300, 600, 900, 1300], clip: TOP_LEFT, before: async (l) => { l.body(0.9); await l.wait(200); }, go: (l) => l.hit(l.foe('ghoul', 3, 2), l.g.player.id, 38) } },
  wounded: { place: 'night', run: async (l) => { l.body(0.5, 0.35); l.g.player.reagent = 2; l.g.player.ammo = 3; await l.wait(700); } },
  critical: { place: 'street', run: async (l) => { l.body(0.16, 0.3); l.g.player.reagent = 2; await l.wait(700); }, strip: { at: [0, 120, 240, 360, 480, 600, 720, 840], clip: TOP_LEFT, before: async (l) => { l.body(0.14, 0.3); await l.wait(600); }, go: () => undefined } },
  critical_none: { place: 'street', run: async (l) => { l.body(0.12, 0.6); l.g.player.reagent = 0; await l.wait(700); } },
  winded: { place: 'street', run: async (l) => { l.body(1, 0.12); l.g.player.winded = true; await l.wait(500); } },
  overdrawn: { place: 'street', run: async (l) => { l.body(0.8, -0.18); l.g.player.winded = true; await l.wait(500); } },
  grown: { place: 'night', run: async (l) => { l.grown(30, 30); l.body(0.78, 0.7); Object.assign(l.g.player, { reagent: 10, reagentMax: 10, laudanum: 5, oil: 5, rounds: 24, echoes: 128450 }); l.g.mind.insight = 27; await l.wait(600); } },
  uneasy: { place: 'dream', run: async (l) => { l.mind(58); await l.pass(6); } },
  fractured: { place: 'dream', run: async (l) => { l.mind(33); await l.pass(7); } },
  fractured_deep: { place: 'dream', run: async (l) => { l.mind(18); l.g.player.laudanum = 0; await l.pass(7); } },
  unmoored: { place: 'lattice', run: async (l) => { l.mind(9); l.body(0.7, 0.8); await l.pass(9); }, strip: { at: [0, 150, 300, 450, 600, 750, 900, 1050, 1400, 1800, 2400, 3000], clip: TOP_LEFT, rate: 0.5, before: async (l) => { l.mind(9); await l.pass(9); }, go: () => undefined } },
  jolt: { place: 'dream', run: async (l) => { l.mind(76); await l.pass(3); await l.lose(24); await l.wait(220); }, strip: { at: [0, 100, 250, 400, 550, 700, 850, 1000, 1150, 1300, 1600, 2000], clip: TOP_LEFT, before: async (l) => { l.mind(76); await l.pass(3); }, go: (l) => l.lose(24) } },
  breaking: { place: 'dream', run: async (l) => { l.mind(44); await l.pass(6); await l.lose(8); await l.wait(700); }, strip: { at: [0, 100, 250, 400, 550, 700, 850, 1000, 1150, 1300, 1600, 2000], clip: TOP_LEFT, before: async (l) => { l.mind(44); await l.pass(6); }, go: (l) => l.lose(8) } },
  coming_apart: { place: 'dream', run: async (l) => { l.mind(18); await l.pass(7); await l.lose(6); await l.wait(900); }, strip: { at: [0, 100, 250, 400, 550, 700, 850, 1000, 1150, 1300, 1600, 2000], clip: TOP_LEFT, before: async (l) => { l.mind(18); await l.pass(7); }, go: (l) => l.lose(6) } },
  mending: { place: 'night', run: async (l) => { l.at('hub_quad', 6); l.mind(64); l.lit = 1; await l.wait(900); } },
  laudanum: { place: 'dream', run: async (l) => { l.mind(66); l.g.player.laudanum = 2; l.g.player.steady = 6.5 * 60; await l.wait(500); } },
  reagent: { place: 'dream', run: async (l) => { l.body(0.7); l.g.player.reagent = 3; l.g.player.mended = 5 * 60; await l.wait(500); } },
  refused_breath: { place: 'street', run: async (l) => { l.body(1, 0.02); await l.wait(300); l.emit('Refused', { entity: l.g.player.id, want: 'stamina' }); await l.wait(90); }, strip: { at: [0, 40, 90, 150, 240, 360, 520], clip: TOP_LEFT, before: async (l) => { l.body(1, 0.02); await l.wait(300); }, go: (l) => l.emit('Refused', { entity: l.g.player.id, want: 'stamina' }) } },
  refused_all: { place: 'street', run: async (l) => { Object.assign(l.g.player, { reagent: 0, laudanum: 0, oil: 0, ammo: 0, rounds: 0 }); await l.wait(300); for (const want of ['reagent', 'laudanum', 'oil']) l.emit('Refused', { entity: l.g.player.id, want }); l.emit('DryFire', { entity: l.g.player.id }); await l.wait(120); } },
  shots: { place: 'street', run: async (l) => { l.g.player.ammo = 4; await l.wait(400); l.g.player.ammo = 3; await l.wait(120); }, strip: { at: [0, 50, 110, 180, 260, 400, 700], clip: [0, 90, 480, 90], before: async (l) => { l.g.player.ammo = 5; await l.wait(500); }, go: (l) => { l.g.player.ammo = 4; } } },
  reloaded: { place: 'street', run: async (l) => { l.g.player.ammo = 1; await l.wait(400); Object.assign(l.g.player, { ammo: 6, rounds: 7 }); await l.wait(500); }, strip: { at: [0, 80, 180, 300, 420, 560, 800], clip: [0, 90, 480, 90], before: async (l) => { l.g.player.ammo = 1; await l.wait(400); }, go: (l) => Object.assign(l.g.player, { ammo: 6, rounds: 7 }) } },
  empty: { place: 'street', run: async (l) => { l.g.player.ammo = 0; await l.wait(700); } },
  silver: { place: 'lattice', run: async (l) => { Object.assign(l.g.player, { silvered: true, silver: 7, ammo: 5 }); await l.wait(700); } },
  oil: { place: 'snow', run: async (l) => { Object.assign(l.g.player, { oil: 4 }); await l.wait(700); } },
  salts: { place: 'street', run: async (l) => { Object.assign(l.g.player, { oil: 4, salts: { copper: 3, verdigris: 1, potash: 0 }, salt: 'copper' }); await l.wait(500); l.emit('SaltChosen', { salt: 'copper' }); await l.wait(500); } },
  // the lantern: said as it is worked, and nothing of it stands
  lantern_burns: { place: 'street', run: async (l) => { l.body(0.6); l.lantern({ oil: 'olibanum', share: 0.62, flasks: { olibanum: 1, petrol: 1 }, next: 'petrol', burnt: ['olibanum'] }); await l.wait(900); } },
  lantern_chosen: { place: 'street', run: async (l) => { l.lantern({ flasks: { sanctuary: 2, petrol: 1 }, burnt: ['sanctuary'] }); l.choose(2); await l.wait(420); }, strip: { at: [0, 60, 130, 220, 400, 900, 1500, 1800, 2100], clip: [320, 620, 640, 90], rate: 0.6, before: async (l) => { l.lantern({ flasks: { sanctuary: 2, petrol: 1 }, burnt: ['sanctuary'] }); l.choose(1); await l.wait(240); }, go: (l) => l.choose(1) } },
  lantern_dark: { place: 'snow', run: async (l) => { l.lantern({ flasks: { dothur: 2 } }); l.choose(1); await l.wait(420); } },
  lantern_violet: { place: 'dream', run: async (l) => { l.lantern({ flasks: { ghazi: 3 }, burnt: ['ghazi'] }); l.choose(1); await l.wait(420); } },
  lantern_hood: { place: 'snow', run: async (l) => { l.lantern({ flasks: { ghazi: 3 }, next: 'ghazi' }); l.choose(1); await l.wait(420); } },
  lantern_next: { place: 'dream', run: async (l) => { l.lantern({ flasks: { petrol: 1, river: 2 }, next: 'petrol', burnt: ['petrol', 'river'] }); l.pour('petrol'); await l.wait(420); } },
  lantern_none: { place: 'street', run: async (l) => { await l.wait(200); l.choose(1); await l.wait(420); } },
  lantern_already: { place: 'snow', run: async (l) => { l.lantern({ oil: 'petrol', share: 0.95, flasks: { petrol: 2 }, next: 'petrol', burnt: ['petrol'] }); l.emit('Refused', { entity: l.g.player.id, want: 'lantern' }); await l.wait(420); } },
  bright: { place: 'snow', run: async (l) => { l.body(0.62, 0.5); l.mind(55); Object.assign(l.g.player, { oil: 3, reagent: 1, echoes: 4210 }); l.g.mind.insight = 7; await l.wait(700); } },
  // the middle
  prompt_rest: { place: 'night', run: (l) => l.wait(500) },
  prompt_call: { place: 'night', run: async (l) => { l.g.player.echoes = 9000; await l.wait(900); } },
  prompt_talk: { place: 'night', run: async (l) => { l.by('peaslee', 1.4); await l.wait(700); } },
  prompt_door: { place: 'street', run: async (l) => { l.byDoor(); await l.wait(700); } },
  prompt_fog: { place: 'street', run: async (l) => { l.byFog(); await l.wait(700); } },
  prompt_gate: { place: 'night', run: async (l) => { l.byGate(); await l.wait(700); } },
  notice_short: { place: 'street', run: async (l) => { l.say('n.noRounds', {}, { mark: 'rounds' }); await l.wait(700); } },
  notice_found: { place: 'street', run: async (l) => { l.say('n.vial', { n: 5 }, { mark: 'reagent' }); await l.wait(700); }, strip: { at: [0, 60, 130, 220, 400, 1200], clip: MIDDLE, go: (l) => l.say('n.vial', { n: 5 }, { mark: 'reagent' }) } },
  notice_sealed: { place: 'snow', run: async (l) => { l.say('n.doorSealed', { n: 3, need: 8 }, { mark: 'door' }); await l.wait(700); } },
  notice_long: { place: 'desert', run: async (l) => { l.say('n.journeyBalance', {}, { mark: 'chart' }); await l.wait(700); } },
  notice_arm: { place: 'dream', run: async (l) => { l.say('n.newWeapon', { name: l.story('Cutlass') }, { mark: 'blade', must: true }); await l.wait(700); } },
  notice_sign: { place: 'night', run: async (l) => { l.at('hub_quad', 6); l.emit('Discovered', { id: 'hub_quad', name: 'Miskatonic Quad' }); await l.wait(700); } },
  notice_quest: { place: 'street', run: async (l) => { l.emit('QuestChanged', { id: 'witch_house', title: 'Dreams in the Witch House', stage: 1, done: false }); await l.wait(700); } },
  notice_done: { place: 'street', run: async (l) => { l.emit('QuestChanged', { id: 'cold_room', title: 'The Cold Room', stage: 9, done: true }); await l.wait(700); } },
  notice_mind: { place: 'dream', run: async (l) => { l.mind(42); await l.wait(200); await l.lose(6); await l.wait(900); } },
  notice_phantom: { place: 'dream', run: async (l) => { l.say('mind.phantomWhat', {}, { mark: 'skull' }); await l.wait(700); } },
  notice_echoes: { place: 'street', run: async (l) => { l.g.player.echoes = 1840; l.emit('Echoes', { change: 'recovered', amount: 1840, total: 1840 }); await l.wait(700); } },
  notice_prompt: { place: 'night', run: async (l) => { l.say('n.candle', {}, { mark: 'light' }); l.emit('Overheard', { name: 'Nathaniel Peaslee', text: 'They let me keep the watch. It runs, you know, on the wrong nights.' }); await l.wait(700); } },
  notice_tale: { place: 'desert', run: async (l) => { l.emit('WayOmen', { id: 'yig', words: 'The rocks are shed skins, and each one is longer than a man.' }); await l.wait(700); } },
  overheard: { place: 'street', run: async (l) => { l.emit('Overheard', { name: 'Zadok Allen', text: 'Never was nobody like Cap’n Obed, old limb o’ Satan. Heh, heh! I kin mind him a-tellin’ abaout furren parts.' }); await l.wait(900); } },
  words_place: { place: 'street', run: async (l) => { l.emit('PlaceFound', { id: 'arkham_streets', name: 'The Streets of Arkham', region: 'arkham', found: 3, of: 11 }); await l.wait(1500); } },
  words_house: { place: 'night', run: async (l) => { l.emit('HouseSeen', { boss: 'keziah', name: 'THE WITCH HOUSE', line: 'Keziah Mason lodges here, and pays no rent' }); await l.wait(1500); } },
  words_fall: { place: 'boss', run: async (l) => { l.emit('Vanquished', { entity: l.horror(), name: 'Hastur' }); l.looted('gold', 1, 400); l.say('n.vial', { n: 5 }, { mark: 'reagent' }); await l.wait(1500); } },
  words_part: { place: 'street', run: async (l) => { l.g.overworld.quests.set('sleepers', 0); l.emit('PartBegun', { id: 'sleepers', n: 1 }); await l.wait(2200); } },
  words_unmade: { place: 'street', run: async (l) => { l.emit('Died', { entity: l.g.player.id, killer: null, at: { x: 0, y: 0, z: 0 } }); await l.wait(1700); } },
  // the afflictions (docs/AFFLICTIONS.md): one filling; several at once; one as it takes hold, and what answers it; a foe's, a horror's and the companion's; and a hold
  ails: { place: 'foe', run: async (l) => { l.body(0.7, 0.8); l.ail(l.g.player.id, { load: { bleed: 0.62, frost: 0.24 } }); await l.wait(700); } },
  ails_many: { place: 'dream', run: async (l) => { l.body(0.4, 0.5); l.mind(45); l.g.reality.gaze = 0.5; l.ail(l.g.player.id, { load: { bleed: 0.45, delirium: 0.7 }, held: { bleed: 0.8, poison: 0.66, burn: 0.35 } }); await l.wait(900); } },
  ails_grown: { place: 'snow', run: async (l) => { l.grown(40, 40); l.body(0.7, 0.8); l.ail(l.g.player.id, { load: { bleed: 0.5, poison: 0.5, frost: 0.9 }, held: { delirium: 0.5 } }); await l.wait(700); } },
  ails_bleed: { place: 'foe', run: async (l) => { l.body(0.6, 0.8); l.ail(l.g.player.id, { load: { bleed: 0.9 } }); await l.wait(500); l.afflict(l.g.player.id, 'bleed'); await l.wait(420); }, strip: { at: [0, 60, 140, 260, 450, 800, 1500, 2600], clip: MIDDLE, before: async (l) => { l.body(0.6, 0.8); l.ail(l.g.player.id, { load: { bleed: 0.9 } }); await l.wait(500); }, go: (l) => l.afflict(l.g.player.id, 'bleed') } },
  ails_poison: { place: 'street', run: async (l) => { l.afflict(l.g.player.id, 'poison'); await l.wait(420); }, strip: taking('poison') },
  ails_burn: { place: 'night', run: async (l) => { l.afflict(l.g.player.id, 'burn'); await l.wait(420); }, strip: taking('burn') },
  ails_frost: { place: 'snow', run: async (l) => { l.afflict(l.g.player.id, 'frost'); await l.wait(420); }, strip: taking('frost') },
  ails_delirium: { place: 'dream', run: async (l) => { l.afflict(l.g.player.id, 'delirium'); await l.wait(420); }, strip: taking('delirium') },
  ails_dose: { place: 'dream', run: async (l) => { const me = l.g.player.id; l.body(0.5, 0.6); l.ail(me, { load: { bleed: 0.7 }, held: { burn: 0.8, poison: 0.6 } }); await l.wait(600); l.g.ecs.c.ail.delete(me); await l.wait(300); }, strip: { at: [0, 120, 300, 500, 700, 900, 1150, 1400], clip: MIDDLE, before: async (l) => { l.body(0.5, 0.6); l.ail(l.g.player.id, { load: { bleed: 0.7, delirium: 0.5 }, held: { burn: 0.8, poison: 0.6 } }); await l.wait(700); }, go: (l) => { const a = l.g.ecs.c.ail.get(l.g.player.id); a.held = {}; a.load = { delirium: a.load.delirium }; } } },
  ails_come: { place: 'street', run: async (l) => { l.ail(l.g.player.id, { load: { frost: 0.06, bleed: 0.15, burn: 0.3 } }); await l.wait(600); }, strip: { at: [0, 120, 300, 500, 700, 900, 1150, 1400], clip: MIDDLE, go: (l) => { l.ail(l.g.player.id, { load: { frost: 0.01 } }); let n = 0.01; l.grows = setInterval(() => { n = Math.min(0.95, n + 0.012); l.ail(l.g.player.id, { load: { frost: n } }); if (n >= 0.95) clearInterval(l.grows); }, 60); } } },
  ails_low: all('street', '{ load: of(0.12) }'),
  ails_half: all('foe', '{ load: of(0.5) }'),
  ails_full: all('street', '{ load: of(0.94) }'),
  ails_hold: all('foe', '{ held: of(0.72) }'),
  ails_hold_snow: all('snow', '{ held: of(0.72) }'),
  ails_hold_dream: all('dream', '{ held: of(0.45) }'),
  ails_beats: { place: 'foe', run: async (l) => { l.ail(l.g.player.id, { held: { bleed: 0.8, poison: 0.8, burn: 0.8, delirium: 0.8 } }); await l.wait(900); }, strip: { at: [0, 90, 180, 270, 360, 450, 600, 800, 1000], clip: GAUGES, before: async (l) => { l.ail(l.g.player.id, { held: { bleed: 0.8, poison: 0.8, burn: 0.8, delirium: 0.8 } }); await l.wait(900); }, go: () => undefined } },
  ails_wears: { place: 'foe', run: async (l) => { l.ail(l.g.player.id, { load: { bleed: 0.5, frost: 0.5 } }); await l.wait(900); }, strip: { at: [0, 400, 900, 1500, 2200, 3000, 3800, 4600], clip: GAUGES, rate: 0.5, before: async (l) => { l.ail(l.g.player.id, { load: { bleed: 0.8, burn: 0.8, frost: 0.8, delirium: 0.8 } }); await l.wait(900); }, go: (l) => { let n = 0.8; l.each((g) => { n = Math.max(0, n - 0.003); const a = g.ecs.c.ail.get(g.player.id); for (const k of Object.keys(a.load)) a.load[k] *= n / (n + 0.003); if (n < 0.01) a.load = {}; }); } } },
  ails_cold: { place: 'snow', run: async (l) => { l.ail(l.g.player.id, { load: { frost: 0.42 } }); await l.wait(200); l.emit('Chilled', { entity: l.g.player.id }); await l.wait(420); } },
  ails_rain: { place: 'street', run: async (l) => { Object.assign(l.g.overworld.weather, { kind: 'rain', want: 'rain', amount: 1 }); l.emit('Doused', { entity: l.g.player.id, by: l.g.player.id }); await l.wait(420); } },
  ails_foes: { place: 'foe', run: async (l) => { const [a, b, c] = l.standing(); l.lock(a); for (const e of [a, b, c]) l.hit(l.g.player.id, e, 60); l.ail(a, { load: { bleed: 0.55 } }); l.ail(b, { load: { frost: 0.3 }, held: { poison: 0.7 } }); l.ail(c, { load: { bleed: 0.8, delirium: 0.4 }, held: { burn: 0.5 } }); await l.wait(500); } },
  ails_boss: { place: 'boss', run: async (l) => { const e = l.horror(); await l.pass(3); l.hit(l.g.player.id, e, 420); l.ail(e, { load: { bleed: 0.55, frost: 0.3 }, held: { burn: 0.6 } }); l.body(0.6, 0.5); l.ail(l.g.player.id, { load: { bleed: 0.5 } }); await l.wait(900); } },
  ails_companion: { place: 'street', run: async (l) => { l.companion(); l.beside(); l.ail(l.g.coop.seat.id, { load: { frost: 0.6 }, held: { bleed: 0.7 } }); await l.wait(700); } },
  seized: { place: 'foe', run: async (l) => { const [, , c] = l.standing(); l.body(0.5, 0.6); l.ail(l.g.player.id, { load: { bleed: 0.4 } }); l.seized(c, 3); await l.wait(600); }, strip: { at: [0, 100, 230, 460, 700, 950, 1200, 1500], clip: MIDDLE, before: async (l) => { [, , l.e] = l.standing(); await l.wait(200); }, go: (l) => { l.seized(l.e, 0); let n = 0; l.each((g) => { if (++n % 12 === 0) { g.player.held.made++; l.emit('Wrenched', { entity: g.player.id }); } }); } } },
  coat_chosen: { place: 'street', run: async (l) => { l.coat({ leech: 2, rime: 1 }, 2); await l.wait(420); } },
  coat_turns: { place: 'snow', run: async (l) => { l.coat({ phosphorus: 3 }, 1); await l.wait(200); l.emit('OilLaid', { entity: l.g.player.id, oil: 'aconite' }); await l.wait(420); } },
  coat_none: { place: 'night', run: async (l) => { await l.wait(200); l.coat({}, 1); await l.wait(420); } },
  buildup: { place: 'boss', run: async (l) => { l.fight('ghatanothoa'); Object.assign(l.g.reality, { gaze: 0.62, petrify: 0.35 }); await l.wait(900); } },
  // a horror
  boss: { place: 'boss', run: async (l) => { l.horror(); await l.pass(3); } , strip: { at: [0, 120, 260, 420, 620, 900, 1300, 1800], clip: MIDDLE, go: (l) => l.horror() } },
  boss_hit: { place: 'boss', run: async (l) => { const e = l.horror(); await l.pass(3); l.hit(l.g.player.id, e, 420); await l.wait(90); l.hit(l.g.player.id, e, 160, 'hit', { keen: true }); await l.wait(160); }, strip: { at: [0, 60, 140, 260, 450, 800, 1300], clip: MIDDLE, before: async (l) => { l.e = l.horror(); await l.pass(3); }, go: (l) => l.hit(l.g.player.id, l.e, 520) } },
  boss_phase: { place: 'boss', run: async (l) => { const e = l.horror(); await l.pass(3); l.phase(e, 1); await l.wait(500); }, strip: { at: [0, 80, 180, 320, 500, 800, 1300], clip: MIDDLE, before: async (l) => { l.e = l.horror(); await l.pass(3); }, go: (l) => l.phase(l.e, 1) } },
  boss_stance: { place: 'boss', run: async (l) => { const e = l.horror(); await l.pass(2); l.worn(e, 0.42); l.body(0.6, 0.5); l.mind(55); await l.wait(500); } },
  boss_open: { place: 'boss', run: async (l) => { const e = l.horror(); await l.pass(2); l.worn(e, 0.1); await l.wait(300); l.broken(e); l.lock(e); await l.wait(350); }, strip: { at: [0, 100, 250, 500, 900, 1400, 1900], clip: [320, 60, 640, 660], before: async (l) => { l.e = l.horror(); await l.pass(2); l.lock(l.e); l.worn(l.e, 0.1); await l.wait(300); }, go: (l) => l.broken(l.e) } },
  boss_two: { place: 'boss', run: async (l) => { l.horror(); l.fight('mother_hydra', 11, 4); await l.pass(3); } },
  boss_death: { place: 'boss', run: async (l) => { const e = l.horror(); await l.pass(2); l.hit(l.g.player.id, e, 1e6); await l.wait(500); }, strip: { at: [0, 120, 300, 550, 850, 1200, 1700], clip: MIDDLE, before: async (l) => { l.e = l.horror(); await l.pass(2); }, go: (l) => l.hit(l.g.player.id, l.e, 1e6) } },
  // on the world
  plates: { place: 'foe', run: async (l) => { const [a, b, c] = l.standing(); l.hit(l.g.player.id, a, 40); l.hit(l.g.player.id, b, 90); await l.wait(400); void c; } },
  plate_locked: { place: 'foe', run: async (l) => { const [a] = l.standing(); l.lock(a); l.hit(l.g.player.id, a, 30); const po = l.g.ecs.c.poise.get(a); po.value = po.max * 0.45; po.calm = 0; await l.wait(400); } },
  plate_open: { place: 'foe', run: async (l) => { const [a] = l.standing(); l.lock(a); await l.wait(200); l.parried(a); l.hit(l.g.player.id, a, 0, 'parried'); await l.wait(250); }, strip: { at: [0, 80, 200, 400, 700, 1000, 1300], clip: [420, 60, 520, 360], before: async (l) => { [l.e] = l.standing(); l.lock(l.e); await l.wait(300); }, go: (l) => { l.parried(l.e); l.hit(l.g.player.id, l.e, 0, 'parried'); } } },
  plate_ally: { place: 'foe', run: async (l) => { const e = l.foe('ghoul', 4, 1.5); Object.assign(l.g.ecs.c.combatant.get(e), { faction: 'ally' }); const br = l.g.ecs.c.brain.get(e); br.def = { ...br.def, archetype: 'ally' }; br.state = 'follow'; await l.wait(400); } },
  lock_far: { place: 'desert', run: async (l) => { l.lock(l.foe('ghoul', 17)); await l.wait(500); } },
  lock_empty: { place: 'desert', run: async (l) => { l.lock(l.foe('ghoul', 5)); l.g.player.ammo = 0; await l.wait(500); } },
  locking: { place: 'foe', run: async (l) => { const [a] = l.standing(); l.lock(a); await l.wait(90); }, strip: { at: [0, 40, 90, 150, 240, 400], clip: [420, 60, 520, 360], before: async (l) => { [l.e] = l.standing(); await l.wait(300); }, go: (l) => l.lock(l.e) } },
  callouts: { place: 'foe', run: async (l) => { const [a, b] = l.standing(); l.hit(l.g.player.id, a, 60, 'riposte'); l.hit(l.g.player.id, b, 20, 'interrupted'); l.hit(b, l.g.player.id, 12, 'guardBreak'); await l.wait(160); }, strip: { at: [0, 40, 90, 160, 300, 550, 800, 1000], clip: [420, 60, 520, 360], before: (l) => { [l.e] = l.standing(); }, go: (l) => l.hit(l.e, l.g.player.id, 0, 'parried') } },
  threat: { place: 'foe', run: async (l) => { l.windUp(l.foe('deep_one', -3, 1)); l.windUp(l.foe('ghoul', 1, 5)); await l.wait(200); }, strip: { at: [0, 100, 200, 300, 400, 500, 650], clip: [320, 100, 640, 520], before: (l) => { l.e = l.foe('deep_one', -3, 1); }, go: (l) => l.windUp(l.e) } },
  // the right side
  compass: { place: 'night', run: async (l) => { l.at('hub_quad', 14, 0.9); await l.chart(); await l.wait(500); } },
  compass_quest: { place: 'street', run: async (l) => { l.g.overworld.quests.set('sleepers', 9); l.g.overworld.quests.set('witch_house', 1); await l.chart(); l.clock.skip(9500); await l.wait(500); } },
  quest_new: { place: 'street', run: async (l) => { l.g.overworld.quests.set('sleepers', 9); l.g.overworld.quests.set('witch_house', 1); await l.chart(); await l.wait(900); }, strip: { at: [0, 200, 450, 800, 1300], clip: RIGHT, before: (l) => l.chart(), go: (l) => { l.g.overworld.quests.set('sleepers', 9); l.g.overworld.quests.set('witch_house', 1); } } },
  nearer: { place: 'street', run: async (l) => { l.g.overworld.quests.set('sleepers', 9); l.g.overworld.quests.set('witch_house', 4); await l.chart(); await l.wait(900); } },
  loot: { place: 'street', run: async (l) => { Object.assign(l.g.player, { oil: 5, reagent: 3, rounds: 15, echoes: 1240 }); l.g.mind.insight = 6; await l.wait(300); l.looted('oil', 0, 0, true); l.looted('reagent', 1); l.looted('rounds', 3); l.looted('gold', 1, 400); l.looted('leaf', 2); await l.wait(700); } },
  gains: { place: 'street', run: async (l) => { l.g.player.echoes = 212; await l.wait(300); l.g.player.echoes = 276; l.emit('Echoes', { change: 'earned', amount: 64, total: 276, on: 'foe' }); await l.wait(400); }, strip: { at: [0, 100, 250, 450, 700, 1100, 1700], clip: [900, 560, 380, 160], before: async (l) => { l.g.player.echoes = 212; await l.wait(300); }, go: (l) => { l.g.player.echoes = 276; l.emit('Echoes', { change: 'earned', amount: 64, total: 276, on: 'foe' }); } } },
  level: { place: 'snow', run: async (l) => { l.g.player.echoes = 5200; l.g.mind.insight = 12; await l.wait(700); } },
  companion: { place: 'street', run: async (l) => { l.companion(); l.beside(); await l.wait(700); } },
  companion_down: { place: 'street', run: async (l) => { const c = l.companion(); l.beside(-3, 2); c.downed = 14 * 60; await l.wait(700); } },
  tips: { place: 'night', run: async (l) => { l.tips = true; await l.wait(400); l.turn(l.g.camera.yaw + 0.9); await l.wait(900); } },
  tips_wound: { place: 'street', run: async (l) => { l.tips = true; l.body(0.45, 0.8); await l.wait(900); } }, // (with a prompt up beside it)
  tips_strike: { place: 'night', run: async (l) => { l.tips = true; l.foe('ghoul', 12, 3); await l.wait(900); } },
};
const names = asked.length ? asked.flatMap((n) => (STATES[n] ? [n] : Object.keys(STATES).filter((s) => s.startsWith(n)))) : Object.keys(STATES);
if (!names.length && !args.includes('--photograph')) throw new Error(`no such state; there are: ${Object.keys(STATES).join(', ')}`);

const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const { chromium } = pw.chromium ? pw : pw.default;
if (args.includes('--photograph')) await photograph(asked.length ? asked : Object.keys(PLACES));
else await takeAll();

/** Every state asked for, by as many pages at once as `--jobs` says. */
async function takeAll() {
  const lab = join(root, 'build/hud_lab');
  let base = flag('--url', '');
  let server = null;
  if (!base) {
    if (!args.includes('--keep') || !existsSync(join(lab, 'tools/hud_lab.html'))) {
      const { build } = await import('vite'); // bundled as the game is, unminified
      await build({ root, logLevel: 'error', publicDir: false, build: { outDir: lab, emptyOutDir: true, minify: false, sourcemap: false, reportCompressedSize: false, rollupOptions: { input: join(root, 'tools/hud_lab.html') } } });
    }
    server = await serve(lab);
    base = `http://127.0.0.1:${server.address().port}`;
  }
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])] }); // (the instrument has a context of its own: render/instrument)
  const strips = args.includes('--strip');
  const left = names.filter((n) => !strips || STATES[n].strip);
  const all = left.length;
  let bad = 0;
  const worker = async () => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(flag('--scale', '1')) });
    const page = await context.newPage();
    await page.route('**/__world/*', (r) => {
      const file = join(stills, new URL(r.request().url()).pathname.split('/').at(-1));
      return existsSync(file) ? r.fulfill({ path: file }) : r.fulfill({ status: 404, body: '' });
    });
    await page.route((url) => /^\/(audio|music|voice)\//.test(url.pathname), (r) => r.abort()); // (nothing is heard)
    page.on('pageerror', (e) => console.log('pageerror', String(e?.stack ?? e).slice(0, 600)));    await page.goto(`${base}/tools/hud_lab.html?${flag('--query', '')}`);
    await page.waitForFunction(() => window.labReady || window.labError, null, { timeout: 90000 });
    const failed = await page.evaluate(() => window.labError);
    if (failed) throw new Error(failed);
    for (let name = left.shift(); name; name = left.shift()) {
      const s = STATES[name];
      try {
        await page.evaluate((place) => window.lab.fresh(place), flag('--place', s.place));
        if (strips) await strip(page, name, s.strip);
        else {
          await page.evaluate(`(${s.run.toString()})(window.lab)`);
          await page.evaluate(() => window.lab.freeze());
          const shot = await page.screenshot({ path: `${out}/${name}.png` });
          if (args.includes('--check')) for (const line of await check(page, shot)) console.log(`${name}: ${line}`);
        }
        console.log(name);
      } catch (e) {
        bad++;
        console.log(`${name}: ${String(e).split('\n').slice(0, 3).join(' | ').slice(0, 900)}`);
      }
    }
    await context.close();
  };
  await Promise.all(Array.from({ length: Math.min(Number(flag('--jobs', '3')), all) }, worker));
  await browser.close();
  server?.close();
  console.log(`${all - bad} of ${all} photographed into ${out}`);
  if (bad) process.exitCode = 1;
}

/** Serves the bundle, and what it asks for of `public/`. */
function serve(lab) {
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\]|\.\.)+/, '');
    const file = [join(lab, path), join(root, 'public', path)].find((f) => existsSync(f));
    if (!file) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

/** What a state sets going, frame by frame at a fifth of its pace, laid out in one picture with the milliseconds over each. */
async function strip(page, name, s) {
  const k = [width / 1280, height / 720];
  const [x, y, w, h] = s.clip.map((v, i) => Math.round(v * k[i % 2]));
  if (s.before) await page.evaluate(`(${s.before.toString()})(window.lab)`);
  const began = await page.evaluate(`(async (l) => { l.go(${s.rate ?? 0.2}); await l.wait(60); const at = performance.now(); await (${s.go.toString()})(l); return at; })(window.lab)`);
  const frames = [];
  for (const at of s.at) {
    const now = await page.evaluate(async ({ till }) => { while (performance.now() < till) await window.lab.wait(4); return performance.now(); }, { till: began + at });
    frames.push([Math.round(now - began), (await page.screenshot({ clip: { x, y, width: w, height: h } })).toString('base64')]);
  }
  await page.evaluate(() => window.lab.go(1));
  const sheet = await page.context().newPage();
  const across = Math.max(1, Math.floor(1920 / w));
  await sheet.setViewportSize({ width: across * w + (across - 1) * 6, height: Math.ceil(frames.length / across) * (h + 20) });
  await sheet.setContent(`<body style="margin:0;background:#222;display:flex;flex-wrap:wrap;gap:0 6px;align-content:flex-start">${frames.map(([ms, png]) => `<div style="font:12px/20px monospace;color:#ff9">${ms} ms<br><img src="data:image/png;base64,${png}" style="display:block"></div>`).join('')}`);
  await sheet.waitForTimeout(150);
  await sheet.screenshot({ path: `${out}/strip_${name}.png` });
  await sheet.close();
}

/** What of the words on the screen is too small, hard to read on the picture as it is, off the picture, or over another part's. */
async function check(page, shot) {
  await page.addStyleTag({ content: '.lab-blank *, .lab-blank { color: transparent !important; -webkit-text-stroke-color: transparent !important; -webkit-text-fill-color: transparent !important; }' });
  await page.evaluate(() => document.body.classList.add('lab-blank'));
  const ground = await page.screenshot();
  await page.evaluate(() => document.body.classList.remove('lab-blank'));
  return page.evaluate(async ({ a, b }) => {
    const load = async (src) => {
      const im = new Image();
      im.src = `data:image/png;base64,${src}`;
      await im.decode();
      const c = document.createElement('canvas');
      [c.width, c.height] = [im.width, im.height];
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0);
      return x.getImageData(0, 0, im.width, im.height);
    };
    const [words, bare] = [await load(a), await load(b)];
    const k = words.width / innerWidth;
    const lin = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    const light = (d, i) => 0.2126 * lin(d.data[i]) + 0.7152 * lin(d.data[i + 1]) + 0.0722 * lin(d.data[i + 2]);
    /** How far the words in a box stand out from what is behind them, as the picture has it: the ink's light (its brighter tenth, as its thin edges are half ground) against that of the ground within two pixels of it. */
    const contrast = (box) => {
      const [x0, y0, x1, y1] = [box.left, box.top, box.right, box.bottom].map((v) => Math.round(v * k));
      const [w, h] = [x1 - x0, y1 - y0];
      if (w < 2 || h < 2 || x0 < 0 || y0 < 0 || x1 > words.width || y1 > words.height) return null;
      const ink = [];
      const mask = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = ((y + y0) * words.width + x + x0) * 4;
        const far = Math.abs(words.data[i] - bare.data[i]) + Math.abs(words.data[i + 1] - bare.data[i + 1]) + Math.abs(words.data[i + 2] - bare.data[i + 2]);
        if (far < 24) continue;
        mask[y * w + x] = 1;
        ink.push([far, light(words, i)]);
      }
      if (ink.length < 6) return null;
      ink.sort((p, q) => q[0] - p[0]);
      const best = ink.slice(0, Math.max(3, Math.round(ink.length * 0.12))).reduce((s, p) => s + p[1], 0) / Math.max(3, Math.round(ink.length * 0.12));
      const grounds = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let near = false;
        for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2 && !near; dx++) near = !!mask[(y + dy) * w + x + dx] && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h;
        if (near) grounds.push(light(bare, ((y + y0) * words.width + x + x0) * 4));
      }
      grounds.sort((p, q) => p - q);
      const behind = grounds[Math.floor(grounds.length * 0.75)]; // the lighter of what is behind them: a word is as readable as its worst part
      const [hi, lo] = [Math.max(best, behind), Math.min(best, behind)];
      return (hi + 0.05) / (lo + 0.05);
    };
    const said = [];
    const seen = [];
    const view = document.getElementById('view').getBoundingClientRect();
    for (const n of document.querySelectorAll('body *')) {
      if (n.closest('script,style,#world,canvas') || !n.getClientRects().length) continue;
      const own = [...n.childNodes].filter((c) => c.nodeType === 3 && c.textContent.trim());
      if (!own.length) continue;
      let share = 1;
      let hidden = false;
      for (let e = n; e && e !== document.body; e = e.parentElement) {
        const cs = getComputedStyle(e);
        share *= Number(cs.opacity);
        hidden ||= cs.visibility === 'hidden' || cs.display === 'none';
      }
      if (hidden || share < 0.08) continue;
      const style = getComputedStyle(n);
      const range = document.createRange();
      range.setStartBefore(own[0]);
      range.setEndAfter(own.at(-1));
      const box = range.getBoundingClientRect();
      if (box.width < 1) continue;
      const grown = n.offsetHeight ? n.getBoundingClientRect().height / n.offsetHeight : 1;
      const zoom = Number(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
      const size = parseFloat(style.fontSize);
      const text = own.map((c) => c.textContent.trim()).join(' ').slice(0, 44);
      const what = `"${text}"`;
      const sign = !/[\p{L}\p{N}]/u.test(text) || /Signs/.test(style.fontFamily);
      if (size * grown / (grown > 1.02 || grown < 0.98 ? grown : 1) < 12.99 && !sign) said.push(`${size}px: ${what}`);
      if (box.left < view.left - 1 || box.right > view.right + 1 || box.top < view.top - 1 || box.bottom > view.bottom + 1) said.push(`off the picture (${[box.left, box.top, box.right, box.bottom].map(Math.round)}): ${what}`);
      const c = contrast(box);
      if (c !== null && c < (size * zoom >= 24 ? 3 : 4.5) && !sign) said.push(`hard to read, ${c.toFixed(1)}:1 (${size}px): ${what}`);
      seen.push({ box, what });
    }
    for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) {
      const [p, r] = [seen[i], seen[j]];
      const [w, h] = [Math.min(p.box.right, r.box.right) - Math.max(p.box.left, r.box.left), Math.min(p.box.bottom, r.box.bottom) - Math.max(p.box.top, r.box.top)];
      if (w > 2 && h > 4) said.push(`lie over one another: ${p.what} and ${r.what}`);
    }
    return [...new Set(said)].slice(0, 20);
  }, { a: shot.toString('base64'), b: ground.toString('base64') });
}

/** The stills: each place photographed from the running game without its HUD, and where everyone in it stands. */
async function photograph(want) {
  const { blind, made, openGame, settle } = await import('./shot_page.mjs');
  const { browser, page } = await openGame(flag('--url', 'http://127.0.0.1:5173'), { near: 1 });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.addStyleTag({ content: 'body > div { opacity: 0 !important; }' }); // (the HUD goes on writing its own visibility)
  await page.evaluate(() => {
    window.settings.fxCap = 0;
    setInterval(() => { const g = window.game; const h = g.ecs.c.health.get(g.player.id); h.immortal = true; h.hp = h.max; g.mind.sanity = 100; }, 16);
  });
  for (const name of want) {
    await blind(page, true);
    await page.evaluate(async (s) => {
      const g = window.game;
      const { CLOCK } = await import('/src/data/lifeTuning.ts');
      const { SIM } = await import('/src/data/tuning.ts');
      const { teleport, signPlace, discover } = await import('/src/systems/checkpoints.ts');
      let [x, z, dir] = [0, 0, 0];
      if (s.boss) {
        const { worldLayout } = await import('/src/world/placements.ts');
        const a = worldLayout().arenas.find((p) => p.bosses.includes(s.boss));
        dir = Math.atan2(-a.front.x, -a.front.z);
        [x, z] = [a.x + a.front.x * a.radius * 0.5, a.z + a.front.z * a.radius * 0.5];
      } else {
        const sign = signPlace(s.sign);
        discover(g, s.sign);
        dir = Math.atan2(sign.x - sign.rest.x, sign.z - sign.rest.z) + Math.PI;
        [x, z] = [sign.rest.x + Math.sin(dir) * s.dist, sign.rest.z + Math.cos(dir) * s.dist];
      }
      teleport(g, { x, z, yaw: dir });
      Object.assign(g.camera, { yaw: dir, prevYaw: dir, pitch: 0.14, prevPitch: 0.14 });
      const secs = g.frame / SIM.hz;
      g.overworld.hurried = (((s.phase - CLOCK.start) * CLOCK.night - secs) % CLOCK.night + CLOCK.night) % CLOCK.night;
      Object.assign(g.overworld.weather, { kind: 'clear', want: 'clear', amount: 0, until: g.frame + 216000 });
    }, PLACES[name]);
    await page.waitForTimeout(1500);
    await made(page);
    if (PLACES[name].foes) await page.evaluate(async (list) => {
      const g = window.game;
      const { spawnCreature } = await import('/src/systems/creatures.ts');
      const [p, y] = [g.ecs.c.transform.get(g.player.id).pos, g.camera.yaw];
      window.__foes = list.map(([id, ahead, right]) => [id, spawnCreature(g, id, { x: p.x + Math.sin(y) * ahead - Math.cos(y) * right, z: p.z + Math.cos(y) * ahead + Math.sin(y) * right, yaw: y + Math.PI })]);
      for (const [, e] of window.__foes) Object.assign(g.ecs.c.brain.get(e), { state: 'engage', target: g.player.id, cooldown: 1e6, speed: 0 });
    }, PLACES[name].foes);
    for (let i = 0; i < 24; i++) { // the scenes are passed over, and a horror is held where it stands, before the investigator
      await page.evaluate(() => {
        const g = window.game;
        if (window.cinema.active) window.cinema.skip();
        for (const [e, f] of g.ecs.c.fight) if (f.engaged) {
          window.__foes = [[f.id, e]];
          const [me, it] = [g.ecs.c.transform.get(g.player.id), g.ecs.c.transform.get(e)];
          Object.assign(g.ecs.c.brain.get(e), { cooldown: 1e6, speed: 0 });
          const y = Math.atan2(it.pos.x - me.pos.x, it.pos.z - me.pos.z);
          Object.assign(g.camera, { yaw: y, prevYaw: y, pitch: 0.1, prevPitch: 0.1 });
          me.yaw = me.prevYaw = y;
          it.yaw = it.prevYaw = y + Math.PI;
        }
      });
      await page.waitForTimeout(250);
    }
    await settle(page, 2500);
    await page.screenshot({ path: `${stills}/${name}.png` });
    writeFileSync(`${stills}/${name}.json`, JSON.stringify(await page.evaluate(() => {
      const g = window.game;
      const at = (e) => { const t = g.ecs.c.transform.get(e); return { x: t.pos.x, z: t.pos.z, yaw: t.yaw }; };
      const list = (window.__foes ?? []).map(([id, e]) => ({ id, ...at(e) }));
      window.__foes = null;
      return { me: at(g.player.id), yaw: g.camera.yaw, pitch: g.camera.pitch, foes: list };
    }), null, 1));
    await page.evaluate(() => document.querySelectorAll('body > div').forEach((d) => (d.style.visibility = '')));
    console.log(name);
  }
  await browser.close();
}

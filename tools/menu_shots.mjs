/**
 * Photographs every menu of the game (2026-12-23): each opened by itself over a still of the world, for an investigator halfway through
 * the dream, with no 3D renderer (tools/menu_shots.html), so a menu costs a second or two.
 *
 *   node tools/menu_shots.mjs <out dir> [--url u] [--keep] [--size 1280x720] [--scale 1] [--world still.png] [--query "lang=de&ui=1.5&font=1&pad=1&new=1&flat=1"] [--reduced] [--check] [--jobs 4] [state ...]
 *
 * No states: every one (STATES below). `--world`: the picture behind the menus (a still of tools/scene_shots.mjs); black without one.
 * `--query`: the language, the size of the interface, of the captions (`captions=1.6`), the typeface (0 to 2), a controller in hand, `new=1` a journey just begun, its pages all but empty, and `flat=1` a computer that gives the menus no 3D.
 * The page is bundled once (a few seconds; `--url` uses a running dev server instead, `--keep` the last bundle) and served from here.
 * `--check` says of each page what runs over its box or is cut off by what holds it, what only a mouse can scroll to, what is under 13 px and what is hard to read (under 4.5:1, or 3:1 for large words); `--jobs` how many are taken side by side. Needs Playwright with a Chromium (PLAYWRIGHT_MODULE names another path to it).
 */

import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith('--')) throw new Error('usage: menu_shots.mjs <out dir> [--url u] [--size WxH] [--scale n] [--world png] [--query q] [--reduced] [--check] [--jobs n] [state ...]');
const VALUED = ['--url', '--size', '--scale', '--world', '--query', '--jobs'];
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const [width, height] = flag('--size', '1280x720').split('x').map(Number);
const deviceScaleFactor = Number(flag('--scale', '1'));
const world = flag('--world', '');
const query = flag('--query', '');
const jobs = Number(flag('--jobs', '4'));
const taken = new Set(VALUED.flatMap((f) => (args.includes(f) ? [args.indexOf(f) + 1] : [])));
const asked = args.slice(1).filter((a, i) => !a.startsWith('--') && !taken.has(i + 1));

/** Each state: how it is come to (run in the page with the lab, `l`). */
const STATES = {
  title: async (l) => { await l.title(); await l.wait(3500); }, // (its letters form one after another)
  title_new: async (l) => { await l.title(); await l.click(1, 700); },
  title_load: async (l) => { await l.title(); await l.click(2, 700); },
  title_confirm: async (l) => { await l.title(); await l.click(1, 700); await l.click(0, 700); },
  title_difficulty: async (l) => { await l.title(); await l.click(1, 700); await l.click(2, 900); },
  title_credits: async (l) => { await l.title(); await l.click(4, 700); await l.wait(6000); },
  settings_display: async (l) => { await l.paused(); await l.click(6, 900); },
  settings_sharp: async (l) => { await l.paused(); await l.click(6, 700); await l.click(l.t('set.resolutionHigher'), 700); await l.focus(9); },
  settings_sound: async (l) => { await l.paused(); await l.click(6, 700); await l.tab(1, 500); await l.focus(6); },
  settings_play: async (l) => { await l.paused(); await l.click(6, 700); await l.tab(2, 500); await l.focus(6); },
  settings_run: async (l) => { await l.paused(); await l.click(6, 700); await l.tab(2, 500); await l.focus(l.t('set.runLatch')); await l.painted(); }, // held or pressed twice: running, and an answer in a talk
  settings_minimap: async (l) => { await l.paused(); await l.click(6, 700); await l.tab(2, 500); await l.focus(l.t('set.minimap').toLowerCase()); await l.wait(500); await l.painted(); },
  settings_tips: async (l) => { await l.paused(); await l.click(6, 700); await l.tab(2, 500); await l.focus(l.t('set.controlTips').toLowerCase()); await l.wait(500); await l.painted(); },
  settings_access: async (l) => { await l.paused(); await l.click(6, 700); await l.tab(3, 500); await l.focus(6); },
  settings_controls: async (l) => { await l.paused(); await l.click(6, 700); await l.tab(4, 500); await l.focus(7); },
  pause: (l) => l.paused(),
  pause_arena: (l) => l.paused(),
  pause_arms: async (l) => { await l.paused(); await l.focus(3); },
  journal_quests: async (l) => { await l.paused(); await l.click(2, 900); await l.painted(); },
  journal_favour: async (l) => { await l.paused(); await l.click(2, 900); await l.focus('zadok'); await l.wait(500); await l.painted(); },
  journal_door: async (l) => { await l.paused(); await l.click(2, 900); await l.focus(l.story("A Light on the Board").toLowerCase()); await l.wait(600); await l.painted(); },
  journal_fetch: async (l) => { await l.paused(); await l.click(2, 900); await l.focus(l.story('The Cold Room').toLowerCase()); await l.wait(600); await l.painted(); },
  journal_hunt: async (l) => { await l.paused(); await l.click(2, 900); await l.focus(l.story('Ward Two').toLowerCase()); await l.wait(600); await l.painted(); },
  // the page Ways Out: just after Kuranes; with half of everything; with all of two roads; the key's at length; at the Court with nothing ready; with a hand that is his; a name on it followed; and as it lies in the journal
  ways_first: (l) => l.ways('first'),
  ways_half: (l) => l.ways('half'),
  ways_half_foot: async (l) => { await l.ways('half'); l.foot(); await l.wait(300); },
  ways_all: (l) => l.ways('all'),
  ways_key: (l) => l.ways('key'),
  ways_key_foot: async (l) => { await l.ways('key'); l.foot(); await l.wait(300); },
  ways_court: (l) => l.ways('court'),
  ways_hand: (l) => l.ways('hand'),
  ways_followed: async (l) => { await l.ways('half'); await l.focus(1); await l.click(1, 700); await l.painted(); },
  ways_journal: (l) => l.ways('half', false),
  // the page he does not remember writing: three lines; pale and struck lines with a step among them; a name the page does not hold any more; his copy, with all three steps; as it lies in the journal; and its foot at an Elder Sign (another name, with the row to say one's own; that said; what let go in the dark of this rest; what is held)
  book_first: (l) => l.book('book_first'),
  book_pale: (l) => l.book('book_pale'),
  book_loose: (l) => l.book('book_loose'),
  book_copy: async (l) => { await l.book('book_copy'); l.foot(); await l.wait(300); },
  book_goes: async (l) => { await l.book('book_signed', 'open', l.eased); await l.wait(3600); }, // what has changed since it was last held open changes before his eyes: here it has
  book_goes_0: async (l) => { await l.book('book_signed', 'open', l.eased, 60); l.stopAt(600); }, // ...and here it has not yet; and a row of it
  book_goes_1: async (l) => { await l.book('book_signed', 'open', l.eased, 60); l.stopAt(1900); },
  book_goes_2: async (l) => { await l.book('book_signed', 'open', l.eased, 60); l.stopAt(2700); },
  book_goes_3: async (l) => { await l.book('book_signed', 'open', l.eased, 60); l.stopAt(3500); },
  book_slipped: async (l) => { await l.book('book_loose', 'open', l.slept); await l.wait(2600); }, // a step that let go in the night
  book_none: async (l) => { await l.book('book_none', 'none'); }, // and the journal before there is anything in it
  book_lines: async (l) => { await l.book('book_pale'); l.panel().querySelectorAll('.scroll').forEach((b) => (b.scrollTop = 0)); await l.wait(300); }, // (it opens at its end)
  book_full: async (l) => { await l.book('book_full'); const old = l.panel().querySelector('.until'); old?.scrollIntoView({ block: 'center' }); await l.wait(500); }, // a full page: the oldest lines have gone pale by themselves
  book_full_top: async (l) => { await l.book('book_full'); l.panel().querySelectorAll('.scroll').forEach((b) => (b.scrollTop = 0)); await l.wait(500); }, // ...and its first lines
  book_journal: (l) => l.book('book_pale', 'journal'),
  book_sign: (l) => l.book('book_name', 'sign'),
  book_sign_said: async (l) => { await l.book('book_name', 'sign'); await l.click(l.t('book.sayName').toLowerCase(), 700); },
  book_sign_slip: (l) => l.book('book_loose', 'sign'),
  book_sign_held: (l) => l.book('book_pale', 'sign'),
  // those he stood by (src/ui/stoodPage.ts): one, and told nobody; six on the second step; everybody; held down by the other road, with two he has wronged since; and as it lies in the journal
  stood_one: (l) => l.leaf('stood_one', 'stood.title'),
  stood_one_led: async (l) => { await l.leaf('stood_one', 'stood.title'); await l.focus(0); await l.click(0, 700); await l.painted(); },
  stood_six: (l) => l.leaf('stood_six', 'stood.title'),
  stood_six_top: async (l) => { await l.leaf('stood_six', 'stood.title'); l.panel().querySelectorAll('.scroll').forEach((b) => (b.scrollTop = 0)); await l.wait(300); },
  stood_all: (l) => l.leaf('stood_all', 'stood.title'),
  stood_all_top: async (l) => { await l.leaf('stood_all', 'stood.title'); l.panel().querySelectorAll('.scroll').forEach((b) => (b.scrollTop = 0)); await l.wait(300); },
  stood_held_top: async (l) => { await l.leaf('stood_held', 'stood.title'); l.panel().querySelectorAll('.scroll').forEach((b) => (b.scrollTop = 0)); await l.wait(300); },
  stood_all_mid: async (l) => { await l.leaf('stood_all', 'stood.title'); l.panel().querySelectorAll('.scroll').forEach((b) => (b.scrollTop = b.scrollHeight * 0.4)); await l.wait(300); },
  stood_held: (l) => l.leaf('stood_held', 'stood.title'),
  stood_journal: (l) => l.leaf('stood_six', 'stood.title', 'journal'),
  stood_journal_one: (l) => l.leaf('stood_one', 'stood.title', 'journal'),
  // what is sung (src/ui/sungPage.ts): one couplet; half of it, one line drowned; and all ten; the pages that were read aloud; and the lead, with nothing heard yet and with half
  sung_one: (l) => l.leaf('sung_one', 'sung.title'),
  sung_half: (l) => l.leaf('sung_half', 'sung.title'),
  sung_all: (l) => l.leaf('sung_all', 'sung.title'),
  sung_journal: (l) => l.leaf('sung_half', 'sung.title', 'journal'),
  diary: (l) => l.leaf('sung_none', 'diary.title'),
  diary_top: async (l) => { await l.leaf('sung_none', 'diary.title'); l.panel().querySelectorAll('.scroll').forEach((b) => (b.scrollTop = 0)); await l.wait(300); },
  diary_journal: (l) => l.leaf('sung_none', 'diary.title', 'journal'),
  lead_sky: async (l) => { l.saved('sung_none'); await l.paused(); await l.click(2, 900); await l.focus(l.story('Between Hydra and Argo Navis').toLowerCase()); await l.wait(500); await l.painted(); },
  lead_sky_half: async (l) => { l.saved('sung_half'); await l.paused(); await l.click(2, 900); await l.focus(l.story('Between Hydra and Argo Navis').toLowerCase()); await l.wait(500); await l.painted(); },
  ways_sign: (l) => l.waysSign('all'), // the Court's own sign: with one of its two endings to be had, and with neither
  ways_sign_none: (l) => l.waysSign('court'),
  journal_journey: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(1, 600); await l.painted(); },
  journal_docs: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(2, 600); await l.focus(8); await l.painted(); },
  journal_guide: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(3, 600); await l.focus(8); await l.painted(); },
  guide_door: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(3, 600); await l.focus(l.t('guide.title.door').toLowerCase()); await l.wait(500); await l.painted(); },
  guide_keen: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(3, 600); await l.focus(l.t('guide.title.keen').toLowerCase()); await l.wait(500); await l.painted(); },
  guide_lantern: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(3, 600); await l.focus(l.t('guide.title.lantern').toLowerCase()); await l.wait(900); await l.painted(); },
  guide_hood: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(3, 600); await l.focus(l.t('guide.title.hood').toLowerCase()); await l.wait(900); await l.painted(); },
  guide_shy: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(3, 600); await l.focus(l.t('guide.title.shy').toLowerCase()); await l.wait(700); await l.painted(); },
  guide_silver: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(3, 600); await l.focus(l.t('guide.title.silver').toLowerCase()); await l.wait(500); await l.painted(); },
  journal_beasts: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(4, 600); await l.focus(l.story('Ghoul').toLowerCase()); await l.wait(500); await l.painted(); },
  journal_shy: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(4, 600); await l.focus(l.story('Mi-Go').toLowerCase()); await l.wait(700); await l.painted(); },
  journal_horror: async (l) => { await l.paused(); await l.click(2, 700); await l.tab(4, 600); await l.focus(l.story('Wilbur Whateley').toLowerCase()); await l.wait(700); await l.painted(); },
  arms: async (l) => { await l.paused(); await l.click(3, 900); await l.focus(1); },
  arms_relic: async (l) => { await l.paused(); await l.click(3, 900); await l.tab(1); await l.focus(2); },
  arms_keep: async (l) => { await l.paused(); await l.click(3, 900); await l.tab(2); await l.focus(1); },
  achievements: async (l) => { await l.paused(); await l.click(4, 900); await l.painted(); },
  coop: async (l) => { await l.paused(); await l.click(5, 900); },
  // what has come of it (src/ui/signRoadPage.ts): on the one road, on the other, and a little of both; and all of it held open
  sign_come_good: async (l) => { await l.book('stood_six', 'sign'); await l.focus(l.t('stood.step3').toLowerCase()); await l.wait(500); await l.painted(); },
  sign_come_his: async (l) => { await l.book('book_signed', 'sign'); await l.focus(l.t('road.mark').toLowerCase()); await l.wait(500); await l.painted(); },
  sign_come_all: async (l) => { await l.book('stood_all', 'sign'); await l.click(l.t('stood.step5').toLowerCase(), 900); await l.painted(); },
  sign_come_his_all: async (l) => { await l.book('book_name', 'sign'); await l.click(l.t('road.name').toLowerCase(), 900); await l.painted(); },
  sign_come_both: async (l) => { await l.book('stood_held', 'sign'); await l.click(l.t('stood.step1').toLowerCase(), 900); await l.painted(); },
  sign_level: (l) => l.rested(),
  sign_level_might: async (l) => { await l.rested(); await l.focus(7); },
  sign_full: async (l) => { Object.assign(l.g.player, { cycle: 1, difficulty: 'nightmare' }); l.g.overworld.sign = 'hub_dream'; l.g.mind.insight = 31; Object.assign(l.g.mind.upgrades, { resolve: 4, draught: 2 }); await l.rested('hub_dream'); },
  sign_weapons: async (l) => { await l.rested(); await l.tab(1, 600); await l.focus(6); },
  sign_relics: async (l) => { await l.rested(); await l.tab(2, 600); await l.focus(5); },
  sign_travel: async (l) => { await l.rested(); await l.tab(3, 600); await l.focus(6); },
  sign_mounts: async (l) => { await l.rested(); await l.tab(4, 600); await l.focus(5); },
  sign_slot: async (l) => { await l.rested(); await l.tab(2, 600); await l.click(5, 900); await l.focus(1); },
  sign_region: async (l) => { await l.rested(); await l.tab(3, 600); await l.click(5, 900); },
  sign_move: async (l) => { await l.rested(); await l.tab(1, 600); await l.click('›', 900); },
  shop: async (l) => { l.g.events.emit('Trade', { shop: 'morgan', name: 'Dr. Francis Morgan' }); await l.wait(900); await l.focus(2); },
  shop_vial: async (l) => { l.g.events.emit('Trade', { shop: 'morgan', name: 'Dr. Francis Morgan' }); await l.wait(900); await l.focus(7); await l.wait(500); },
  find_weapon: async (l) => { l.g.player.arms.push('cutlass'); l.g.events.emit('Found', { kind: 'weapon', id: 'cutlass', from: 'Innsmouth' }); await l.wait(2600); l.finds.update(); await l.wait(900); },
  find_relic: async (l) => { l.g.events.emit('Found', { kind: 'relic', id: 'yellowSeal', from: 'Hastur', worn: true }); await l.wait(7000); l.finds.update(); await l.wait(900); },
  find_keepsake: async (l) => { l.g.events.emit('Found', { kind: 'keepsake', id: 'campBoots', from: "Lake's Camp" }); await l.wait(2600); l.finds.update(); await l.wait(900); },
  talk: async (l) => { l.talk('peaslee'); await l.wait(5200); },
  // what the investigator can say (ui/replies.ts), to somebody made up for it: three questions, one asked before; what they have asked, with two answers and with three; the longest words there may be
  says_three_asks: async (l) => { l.lampSays({ inquiries: [0, 1, 2].map((k) => l.inquiry(k)) }); await l.toList(); },
  says_asked: async (l) => { l.lampSays({ inquiries: [0, 1, 2].map((k) => l.inquiry(k)) }); await l.toList(); await l.tap('ArrowUp'); await l.tap('KeyE'); await l.toList(); await l.tap('ArrowUp'); },
  says_two_answers: async (l) => { l.lampSays({ questions: [l.question(l.lamp.replies.slice(0, 2))] }); await l.toList(); await l.tap('ArrowUp'); },
  says_three_answers: async (l) => { l.lampSays({ questions: [l.question(l.lamp.replies)] }); await l.toList(); await l.tap('Digit1'); },
  says_longest: async (l) => { l.lampSays({ questions: [l.question(l.lamp.longest, { asks: [l.lamp.long], leave: l.lamp.ask })] }); await l.toList(); await l.tap('Digit2'); },
  says_held: async (l) => { l.lampSays({ questions: [l.question(l.lamp.longest)] }); await l.toList(); await l.tap('Digit2'); await l.hold('KeyE', 0.35); }, // the ink half way
  says_tapped: async (l) => { l.lampSays({ questions: [l.question(l.lamp.replies)] }); await l.toList(); await l.tap('Digit3'); await l.tap('KeyE'); }, // only tapped: "hold"
  says_trader: async (l) => { l.lampSays({ inquiries: [l.inquiry(1)] }, { shop: 'morgan' }, 'morgan'); await l.toList(); }, // a trader's, with the wares in it
  says_written: async (l) => { for (const k of l.g.overworld.told) if (k.startsWith('reply:')) l.g.overworld.told.delete(k); l.lampSays({ questions: [l.question(l.lamp.replies)] }); await l.toList(); await l.tap('Digit1'); await l.answer('KeyE'); await l.allSaid(); }, // the first answer that is remembered
  says_paled: async (l) => { l.saved('book_pale'); l.g.overworld.told.delete('reply:herrero.bottle.pour_away'); l.lampSays({ questions: [{ ...l.question(l.lamp.replies), id: 'bottle', replies: l.question(l.lamp.replies).replies.map((r, k) => (k ? r : { ...r, id: 'pour_away', good: 3 })) }] }, {}, 'herrero'); await l.toList(); await l.tap('Digit1'); await l.answer('KeyE'); await l.allSaid(); }, // the first line that goes pale, for something well done
  says_paled_again: async (l) => { l.saved('book_pale'); l.g.overworld.told.add('book.paled'); l.g.overworld.told.delete('reply:herrero.bottle.pour_away'); l.lampSays({ inquiries: [l.inquiry(0), l.inquiry(1)], questions: [{ ...l.question(l.lamp.replies), id: 'bottle', replies: l.question(l.lamp.replies).replies.map((r, k) => (k ? r : { ...r, id: 'pour_away', good: 3 })) }] }, {}, 'herrero'); await l.toList(); await l.tap('Digit1'); await l.answer('KeyE'); await l.allSaid(); await l.wait(2500); }, // ...and another time, with what can be said after it below
  says_put_right: async (l) => { for (const k of ['deed:at_rest', 'deed:chalk_operator']) l.g.overworld.told.add(k); l.lampSays({}, { name: l.story('The Night Operator'), title: l.story('Arkham Telephone Exchange') }, 'operator'); await l.toList(); }, // what is taken back at a lit door (data/asks/waysBack.ts)
  says_line: async (l) => { l.lampSays({ inquiries: [l.inquiry(0)] }, { lines: [l.lamp.long, l.lamp.lines[0]] }); await l.allSaid(); }, // the longest line, with its key
  seen: async (l) => { l.lampSays({}, { lines: [l.seen(l.lamp.seen), l.lamp.lines[0]] }); await l.allSaid(); }, // what the investigator sees
  sheet: async (l) => { l.lampSays({}, { lines: [l.sheet(l.lamp.sheet), l.lamp.lines[0]] }); await l.wait(1600); }, // a sheet held up
  sheet_says: async (l) => { l.lampSays({ inquiries: [0, 1, 2].map((k) => l.inquiry(k)) }, { lines: [l.sheet(l.lamp.sheet)] }); await l.toList(); },
  handed: async (l) => { const h = l.HANDED.find((x) => x.who === 'ed'); l.lampSays({}, { npc: 'ed', name: 'Ed', title: l.story('Who Left in January'), lines: [l.sheet(l.lamp.sheet)], page: h.page }); await l.wait(300); await l.tap('KeyE'); await l.wait(1900); }, // a page handed over
  journal_handed: async (l) => { l.g.overworld.told.add(l.HANDED.find((x) => x.who === 'ed').key); await l.paused(); await l.click(2, 700); await l.tab(2, 700); await l.painted(); }, // and among the papers read
  rumour: async (l) => { l.g.events.emit('Talked', { npc: 'zadok', name: 'Zadok Allen', title: 'Of Innsmouth, ninety-six years old', lines: ['Never was nobody like Cap’n Obed.'], rumor: { boss: 'father_dagon', text: 'They come up at the dark o’ the moon, out by the reef. Two of them, and they never both strike at once. Watch the one that is still.' } }); await l.wait(500); await l.click(0, 1600); },
  note: async (l) => { l.g.events.emit('Read', { name: Object.keys(l.DOCUMENTS).find((n) => l.DOCUMENTS[n].kind === 'note') }); await l.wait(1900); },
  tome: async (l) => { l.g.events.emit('Read', { name: 'Necronomicon' }); await l.wait(2600); },
  rise: (l) => l.risen('father_dagon'),
  fallen: (l) => l.fallen('colour_shaft'), // (the dark after a death, with what the last blow teaches: the longest of those lines)
  fallen_short: (l) => l.fallen('slam'),
  journey: (l) => l.journey('dreamlands'), // (the dark of a first journey to a realm, with its epigraph)
  ending: async (l) => { l.g.events.emit('Ending', { id: 'seal' }); l.ending.show('seal'); await l.wait(9500); },
  ending_after: async (l) => { l.ending.show('seal'); await l.wait(800); await l.click(0, 9500); },
  ...Object.fromEntries(['mixed', 'new_done', 'new_left', 'new_by', 'new_by2', 'new_wronged', 'longest'].map((which) => [`ending_fates_${which}`, `async (l) => l.fates('${which}')`])), // what became of eight of them: of every kind, and the eight longest lines there are in the language chosen
  ending_fates_longest_foot: async (l) => { await l.fates('longest'); l.foot(); await l.wait(300); },
  title_night: async (l) => { l.night('all', 'seal'); await l.title(); await l.click(2, 900); await l.focus(3); },
  title_night_asked: async (l) => { l.night('all', 'seal'); await l.title(); await l.click(2, 900); await l.click(3, 900); },
  ending_night: async (l) => { l.night('half'); l.ending.show('seal'); await l.wait(500); await l.click(0, 500); if (l.choices().length) await l.click(0, 700); l.esc(); await l.wait(1500); await l.focus(2); },
  ending_night_asked: async (l) => { l.night('half'); l.ending.show('seal'); await l.wait(500); await l.click(0, 500); if (l.choices().length) await l.click(0, 700); l.esc(); await l.wait(900); await l.click(2, 700); },
  ending_choices: async (l) => { l.ending.show('seal'); await l.wait(500); await l.click(0, 500); if (l.choices().length) await l.click(0, 700); l.esc(); await l.wait(1500); }, // (a journey just begun has met nobody to tell of: its credits come at once)
  ending_confirm: async (l) => { l.ending.show('seal'); await l.wait(500); await l.click(0, 500); if (l.choices().length) await l.click(0, 700); l.esc(); await l.wait(900); await l.click(0, 1200); },
  demo_end: async (l) => { l.g.events.emit('DemoEnded', {}); await l.wait(1700); },
  crash: async (l) => { l.showCrash('lost', 'WebGL context lost while the world was being drawn'); await l.wait(500); },
  map: async (l) => { l.map.show(); await l.chart(); await l.wait(900); },
  minimap: async (l) => { await l.minimap(); },
  map_near: async (l) => { l.map.show(); await l.chart(); l.press('KeyC'); for (let i = 0; i < 4; i++) l.press('Equal'); await l.wait(900); },
  map_word: async (l) => { l.map.show(); await l.chart(); for (const code of ['KeyF', 'ArrowLeft', 'KeyF', 'Backspace']) { l.press(code); await l.wait(200); dispatchEvent(new KeyboardEvent('keyup', { code })); } await l.wait(500); },
  map_word_key: async (l) => { l.map.show(); await l.chart(); l.press('KeyL'); await l.wait(500); for (const code of ['KeyF', 'ArrowLeft', 'KeyF', 'Backspace']) { l.press(code); await l.wait(200); dispatchEvent(new KeyboardEvent('keyup', { code })); } await l.wait(500); },
  map_dream: async (l) => { l.map.show(); await l.chart(); l.press('KeyE'); await l.chart(); await l.wait(900); },
  map_sign: async (l) => { l.map.show(); await l.chart(); await l.wait(600); l.press('Tab'); await l.wait(700); },
  map_key: async (l) => { localStorage.setItem('lovecraft-souls-like/map-key', '1'); l.map.show(); await l.chart(); await l.wait(600); l.press('KeyL'); await l.wait(500); l.press('Tab'); await l.wait(700); },
  console: async (l) => { l.developer(); await l.wait(900); },
  run_card: async (l) => { l.plate(); await l.wait(500); },
  curios: (l) => l.curios(),
  people: (l) => l.curios([]),
  people_doors: (l) => l.curios([], 'doors'),
  curios_errands: (l) => l.curios([0, 1.2], l.ERRAND_IDS.map((x) => `errand:${x}`)),
  // a thing somebody has given one to carry, on the leaf of the quest it is carried for (2027-01-02)
  carried_case: async (l) => { l.g.overworld.quests.set('the_second_column', 1); l.g.overworld.tracked = 'the_second_column'; await l.paused(); await l.click(2, 900); await l.painted(); await l.wait(400); },
  carried_feathers: async (l) => { l.g.overworld.quests.set('one_more_campaign', 1); l.g.overworld.tracked = 'one_more_campaign'; await l.paused(); await l.click(2, 900); await l.painted(); await l.wait(400); },
  carried_sandal: async (l) => { l.g.overworld.quests.set('neither_up_nor_down', 1); l.g.overworld.tracked = 'neither_up_nor_down'; await l.paused(); await l.click(2, 900); await l.painted(); await l.wait(400); },
  carried_cord: async (l) => { l.g.overworld.quests.set('by_no_gate', 1); l.g.overworld.tracked = 'by_no_gate'; await l.paused(); await l.click(2, 900); await l.painted(); await l.wait(400); },
  carried_paper: async (l) => { l.g.overworld.quests.set('boots_on', 1); l.g.overworld.tracked = 'boots_on'; await l.paused(); await l.click(2, 900); await l.painted(); await l.wait(400); },
  carried_bundle: async (l) => { l.g.overworld.quests.set('the_sixth', 1); l.g.overworld.tracked = 'the_sixth'; await l.paused(); await l.click(2, 900); await l.painted(); await l.wait(400); },
  curios_places: (l) => l.curios([0, 0.9], l.PLACE_IDS.map((x) => `errand:${x}`)),
  curios_oils: (l) => l.curios([0, 1.2], l.LANTERN_OIL_IDS),
  intro: async (l) => { l.showIntro(() => undefined); await l.wait(5200); },
  entry: async (l) => { l.readEntry(); await l.wait(5200); }, // (the page that is read to him at the first rest after the night of the song)
};
const names = asked.length ? asked.flatMap((n) => (STATES[n] ? [n] : Object.keys(STATES).filter((s) => s.startsWith(n)))) : Object.keys(STATES);
if (!names.length) throw new Error(`no such state; there are: ${Object.keys(STATES).join(', ')}`);

mkdirSync(out, { recursive: true });
const root = fileURLToPath(new URL('..', import.meta.url));
const lab = join(root, 'build/menu_lab');
/** The lab bundled (as the game is, unminified) into build/menu_lab. */
async function bundle() {
  const { build } = await import('vite');
  await build({ root, logLevel: 'error', publicDir: false, build: { outDir: lab, emptyOutDir: true, minify: false, sourcemap: false, reportCompressedSize: false, rollupOptions: { input: join(root, 'tools/menu_shots.html') } } });
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.svg': 'image/svg+xml' };
/** Serves the bundle, and what it asks for of `public/`. */
function serve() {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\]|\.\.)+/, '');
    const file = [join(lab, path), join(root, 'public', path)].find((f) => existsSync(f));
    if (!file) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}
let base = flag('--url', '');
let server = null;
if (!base) {
  if (!args.includes('--keep') || !existsSync(join(lab, 'tools/menu_shots.html'))) await bundle();
  server = await serve();
  base = `http://127.0.0.1:${server.address().port}`;
}
const pw = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const { chromium } = pw.chromium ? pw : pw.default;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: process.getuid?.() === 0 ? ['--no-sandbox'] : [] });
/** The screens that cannot be left by a key, and what is another journey's: each is taken on a page of its own. */
const ALONE = /^(says_held|find_|fallen|journey$|title|settings_title|sign_full|ending|demo_end|crash|intro|entry|pause_arena|console|run_card|curios|people)/;
const left = [...names].sort((a, b) => Number(ALONE.test(b)) - Number(ALONE.test(a)));
let bad = 0;
/** One page of the lab, taking the states that are left one after another. */
async function worker() {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor, reducedMotion: args.includes('--reduced') ? 'reduce' : 'no-preference' }); // (in a browser of its own: each page lays its own saves)
  await page.route('**/__world.png', (r) => (world && existsSync(world) ? r.fulfill({ path: world }) : r.fulfill({ status: 204, body: '' })));
  await page.route((url) => /^\/(audio|music|voice)\//.test(url.pathname), (r) => r.abort()); // (nothing is heard: the recordings are hundreds of megabytes)
  page.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 300)));
  let fresh = false; // the page stands ready for another menu
  for (let name = left.shift(); name; name = left.shift()) {
    if (!fresh || ALONE.test(name) || !(await page.evaluate(() => window.lab.reset()))) {
      await page.goto(`${base}/tools/menu_shots.html?${query}${name === 'pause_arena' ? '&arena=1' : ''}`);
      await page.waitForFunction(() => window.labReady || window.labError, null, { timeout: 60000 });
      const failed = await page.evaluate(() => window.labError);
      if (failed) throw new Error(failed);
    }
    fresh = !ALONE.test(name);
    try {
      await page.evaluate(`(${STATES[name].toString()})(window.lab)`);
    } catch (e) {
      bad++;
      fresh = false;
      console.log(`${name}: ${String(e).split('\n')[0].slice(0, 700)}`);
    }
    await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime)), null, { timeout: 2500 }).catch(() => {}); // (the page has come in, and the light under the chosen line has come to rest)
    await page.screenshot({ path: `${out}/${name}.png` });
    if (args.includes('--check')) for (const line of await page.evaluate(overruns)) console.log(`${name}: ${line}`);
  }
  await page.close();
}
await Promise.all(Array.from({ length: Math.min(jobs, names.length) }, worker));
await browser.close();
server?.close();
console.log(`${names.length - bad} of ${names.length} photographed into ${out}`);
if (bad) process.exitCode = 1;

/** What of the open page runs over the box it is in or off the screen, is too small, or stands out too little from the ground. */
function overruns() {
  const said = [];
  const panel = window.lab.panel();
  if (!panel) return ['no page is open'];
  const at = panel.getBoundingClientRect();
  if (at.left < -1 || at.right > innerWidth + 1 || at.top < -1 || at.bottom > innerHeight + 1) said.push(`the panel is off the screen: ${[at.left, at.top, at.right, at.bottom].map(Math.round)}`);
  for (const n of panel.querySelectorAll('.sanctuary-astrolabe')) n.style.display = 'none'; // (what is drawn behind the words may go past the page)
  if (getComputedStyle(panel).overflowY !== 'visible' && panel.scrollHeight > panel.clientHeight + 2) said.push(`the page is taller than its panel by ${panel.scrollHeight - panel.clientHeight}`); // (what may be long scrolls in a body of its own)
  const dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const light = (rgb) => rgb.reduce((sum, v, i) => sum + [0.2126, 0.7152, 0.0722][i] * (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4), 0);
  const ground = [10, 9, 16]; // what the pages' words stand on: near enough black
  /** How far a colour stands out from the ground, by WCAG's measure, with all that thins it above. */
  const contrast = (n, colour) => {
    dot.clearRect(0, 0, 1, 1);
    dot.fillStyle = colour;
    dot.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = dot.getImageData(0, 0, 1, 1).data;
    let share = a / 255;
    for (let e = n; e; e = e.parentElement) share *= Number(getComputedStyle(e).opacity);
    const under = n.closest('.talk-sheet, .ways') ? [171, 156, 123] : ground; // (but for a sheet held up, and a leaf of the notebook: dark on their paper)
    const [lit, dark] = [light([r, g, b].map((v, i) => v * share + under[i] * (1 - share))), light(under)];
    return (Math.max(lit, dark) + 0.05) / (Math.min(lit, dark) + 0.05);
  };
  /** What of an element's own words lies past the edge of what holds them, where no scrolling brings it back. */
  const cutOff = (n) => {
    const own = [...n.childNodes].filter((c) => c.nodeType === 3 && c.textContent.trim());
    let holder = n;
    while (holder && getComputedStyle(holder).overflowY === 'visible') holder = holder === panel ? null : holder.parentElement;
    if (!own.length || !holder || getComputedStyle(n).visibility !== 'visible') return '';
    const range = document.createRange();
    range.setStartBefore(own[0]);
    range.setEndAfter(own.at(-1));
    const [words, edge] = [range.getBoundingClientRect(), holder.getBoundingClientRect()];
    const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(n); // (`font` whole is empty where the figures are set to line up)
    dot.font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
    const ink = dot.measureText(own.map((c) => c.textContent.trim()).join(' ')); // (a line's box is taller than what is drawn in it)
    const grown = n.getBoundingClientRect().height / (n.offsetHeight || 1);
    const over = edge.top - words.top - (ink.fontBoundingBoxAscent - ink.actualBoundingBoxAscent) * grown;
    const under = words.bottom - edge.bottom - (ink.fontBoundingBoxDescent - ink.actualBoundingBoxDescent) * grown;
    if (over > 3 && holder.scrollTop < 1) return `at its top by ${Math.round(over)}`;
    return under > 3 && !['auto', 'scroll'].includes(getComputedStyle(holder).overflowY) ? `at its foot by ${Math.round(under)}` : '';
  };
  /** Whether a key or a pad brings what a part hides into sight: the page's own bodies and its leaf are scrolled by them, and a choice in it by being gone to. */
  const reached = (n) => n.matches(window.lab.bodies) || n === panel.querySelector('[data-reads]') || Boolean(n.querySelector('button:not(:disabled), input'));
  for (const n of panel.querySelectorAll('*')) {
    if (n.closest('svg, canvas') || !n.getClientRects().length) continue;
    const style = getComputedStyle(n);
    if (style.visibility === 'hidden') continue; // (there, and not to be seen)
    const what = `${n.tagName.toLowerCase()}${n.className ? `.${String(n.className).replace(/\s+/g, '.')}` : ''} "${(n.textContent ?? '').trim().slice(0, 40)}"`;
    if (n.scrollWidth > n.clientWidth + 1 && n.clientWidth > 0 && style.display !== 'inline' && !['auto', 'scroll'].includes(style.overflowX) && [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) said.push(`words wider than their box by ${n.scrollWidth - n.clientWidth}: ${what}`);
    if (['auto', 'scroll'].includes(style.overflowY) && n.scrollHeight > n.clientHeight + 4 && !reached(n)) said.push(`${n.scrollHeight - n.clientHeight} px of it are out of sight, and no key brings them back: ${what}`);
    const [held, mine] = [n.closest('button, label')?.getBoundingClientRect(), n.getBoundingClientRect()];
    if (held && n.textContent.trim() && (mine.left < held.left - 2 || mine.right > held.right + 2) && [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) said.push(`words past the choice they name, by ${Math.round(Math.max(held.left - mine.left, mine.right - held.right))}: ${what}`);
    const cut = cutOff(n);
    if (cut) said.push(`cut off ${cut}: ${what}`);
    const size = parseFloat(style.fontSize);
    const words = [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
    if (size < 12.99 && words) said.push(`${size}px: ${what}`);
    if (!words || !/[\p{L}\p{N}]/u.test(n.textContent) || n.closest(':disabled, .off, [aria-disabled=true]')) continue; // (marks, and what cannot be chosen, may stand back)
    const stands = contrast(n, style.color);
    if (stands < (size >= 24 || n.closest('.entry.pale') ? 3 : 4.5)) // (a line of the book that has gone pale is meant to be: it is read on the paper held close)
      said.push(`hard to read, ${stands.toFixed(1)}:1 (${size}px): ${what}`);
  }
  return [...new Set(said)].slice(0, 14);
}

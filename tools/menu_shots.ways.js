// Dev only (tools/menu_shots.page.js): the saves behind the photographs of the journal's page Ways Out (src/ui/waysOut.ts). Each is what play could have come to.
import { SHUT_INS } from '/src/data/shutIns.ts';
import { QUESTS } from '/src/data/quests.ts';
import { CLAIM, CLAIM_PAGE, CONFIDED, declinedKey, deedKey, drownedKey, HE_SPOKE, HIS_COPY, keptKey, replyKey, standingKey, stepTaken, STOOD_TOLD, stoodKey, sungAtKey, sungKey, turnedKey, turningKey } from '/src/data/outsideKeys.ts';
import { remeasure } from '/src/systems/outsideness.ts';
import { STOOD_WORDS } from '/src/data/stoodWords.ts';

const DONE = (id) => QUESTS[id].stages.length;
const ASKED = replyKey('kuranes', 'wake', 'somebody');
const MAIN = { sleepers: DONE('sleepers'), witch_house: DONE('witch_house'), descent: DONE('descent') };
const doors = (n) => Object.fromEntries(SHUT_INS.slice(0, n).map((s) => [s.quest, DONE(s.quest)]));
const told = (...who) => who.map(turningKey);
const BEYOND = { kadath: DONE('kadath'), silver_key: 3 };

/** Somebody stood by, in the way that weighs most of those there are for them; and one who was wronged and had it put right. */
const by = (...who) => who.flatMap((id) => [STOOD_WORDS[id].did?.[0][0], stoodKey(id)].filter(Boolean));
const righted = (id, deed) => [deedKey(deed), turnedKey(deed)];
const upTo = (n) => [CLAIM, CONFIDED, STOOD_TOLD, ...Array.from({ length: n }, (_, i) => standingKey(i + 1))];
const EVERYBODY = ['gilman', 'morgan', 'peaslee', 'comte', 'herrero', 'assistant', 'operator', 'mazurewicz', 'ammi', 'robber', 'manton', 'elwood', 'zadok', 'curtis', 'derby', 'willett', 'merluzzo', 'wilmarth', 'dyer', 'zamacona', 'kuranes', 'johansen'];

const SAVES = {
  // just after Kuranes: Keziah is down, and nothing else was done for anybody
  first: { quests: { ...MAIN, kadath: 0 }, slain: ['keziah_mason'], met: ['peaslee', 'gilman', 'kuranes'], told: [ASKED] },
  // half of everything: four voices, five turnings, three lines in his book, Curwen still up, and what several people wait for
  half: {
    quests: { ...MAIN, ...doors(2), kadath: 1, zadok: DONE('zadok'), akeley: 0, curwen: 0 }, slain: ['keziah_mason', 'father_dagon', 'wilbur_whateley'], met: ['peaslee', 'gilman', 'kuranes', 'zadok', 'wilmarth', 'curtis', 'willett', 'nasht', 'carter', ...SHUT_INS.slice(0, 2).map((s) => s.id)],
    told: [ASKED, ...told('kuranes', 'gilman', 'nasht', 'necronomicon', 'atal'), CLAIM, HE_SPOKE, deedKey('a_rat'), deedKey('kept_leaf'), deedKey('amulet_kept')], read: ['Necronomicon'],
  },
  // all of two roads: the words, more than seven, and ten turnings with the last
  all: {
    quests: { ...MAIN, ...BEYOND, ...doors(8), zadok: DONE('zadok'), akeley: DONE('akeley'), curwen: DONE('curwen') }, slain: ['keziah_mason', 'joseph_curwen', 'azathoth', 'umr_at_tawil', 'yog_sothoth'], met: ['peaslee', 'gilman', 'kuranes', 'zadok', 'wilmarth', 'curtis', 'willett', 'nasht', 'carter'],
    told: [ASKED, ...told('kuranes', 'gilman', 'nasht', 'necronomicon', 'atal', 'ward', 'zamacona', 'danforth', 'akeley', 'de_marigny', 'carter'), CLAIM, HE_SPOKE],
  },
  // the key's road alone but for two, read at length: seven of the nine
  key: {
    quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason'], met: ['peaslee', 'gilman', 'kuranes', 'nasht', 'carter'],
    told: [ASKED, ...told('kuranes', 'gilman', 'nasht', 'necronomicon', 'atal', 'ward', 'zamacona')],
  },
  // Azathoth asleep, and nothing ready
  court: { quests: { ...MAIN, ...BEYOND }, slain: ['keziah_mason', 'umr_at_tawil', 'yog_sothoth', 'azathoth'], met: ['peaslee', 'gilman', 'kuranes', 'carter'], told: [ASKED, HE_SPOKE, 'key.tried', 'guide.yielded'] },
  // a hand that is his: the first step stands
  hand: { quests: { ...MAIN, kadath: 1, zadok: DONE('zadok') }, slain: ['keziah_mason', 'father_dagon', 'wilbur_whateley'], met: ['peaslee', 'gilman', 'kuranes', 'zadok', 'carter'], told: [ASKED, ...told('kuranes'), CLAIM, HE_SPOKE, deedKey('at_rest'), deedKey('kept_leaf'), stepTaken(1)] },
  // the page he does not remember writing (src/ui/bookPage.ts): its first three lines
  book_first: { quests: { ...MAIN }, slain: ['keziah_mason'], met: ['peaslee', 'gilman', 'elwood'], told: [CLAIM, HE_SPOKE, ...['a_rat', 'at_rest', 'kept_leaf'].map(deedKey)] },
  // signed once, and since then two good things and one put right: pale lines, one struck through, and three lines hold his name
  book_pale: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason', 'father_dagon'], met: ['peaslee', 'gilman', 'elwood', 'zadok'], told: [CLAIM, HE_SPOKE, ...['a_rat', 'at_rest', 'kept_leaf', 'chalk_operator', 'left_gilman'].map(deedKey), stepTaken(1), keptKey('zadok'), ...['quiet_now', 'candle_kept'].map(deedKey), turnedKey('at_rest'), keptKey('casey'), declinedKey('innsmouth')] },
  // the second name, and the page does not hold it any more
  book_loose: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason', 'father_dagon'], met: ['peaslee', 'gilman', 'elwood', 'zadok'], told: [CLAIM, HE_SPOKE, ...['a_rat', 'at_rest', 'kept_leaf', 'left_gilman'].map(deedKey), stepTaken(1), deedKey('quiet_now'), stepTaken(2), ...['zadok', 'casey', 'surveyor', 'zann'].map(keptKey)] },
  // signed once, and nothing done well yet; and nothing done at all
  book_signed: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason', 'father_dagon'], met: ['peaslee', 'gilman', 'elwood', 'zadok'], told: [CLAIM, HE_SPOKE, ...['a_rat', 'at_rest', 'kept_leaf'].map(deedKey), stepTaken(1), ...['quiet_now', 'candle_kept'].map(deedKey)] },
  book_none: { quests: { ...MAIN }, slain: ['keziah_mason'], met: ['peaslee', 'gilman', 'elwood'], told: [CLAIM, HE_SPOKE] },
  // the second name, which still holds
  book_name: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason', 'father_dagon'], met: ['peaslee', 'gilman', 'elwood', 'zadok'], told: [CLAIM, HE_SPOKE, ...['a_rat', 'at_rest', 'kept_leaf', 'left_gilman', 'cold_doctor'].map(deedKey), stepTaken(1), stepTaken(2), keptKey('zadok')] },
  // a full page, all three steps, one thing done well since: the oldest lines have gone pale by themselves
  book_full: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason', 'father_dagon'], met: ['peaslee', 'gilman', 'elwood', 'zadok'], told: [CLAIM, HE_SPOKE, ...['a_rat', 'at_rest', 'kept_leaf', 'left_gilman'].map(deedKey), stepTaken(1), ...['cold_doctor', 'quiet_now', 'candle_kept'].map(deedKey), stepTaken(2), ...['amulet_kept', 'instrument', 'chalk_operator', 'chalk_gilman', 'bottled', 'her_mail', 'proofs_returned', 'chalk_elwood'].map(deedKey), stepTaken(3), keptKey('zadok')] },
  // those he stood by (src/ui/stoodPage.ts): one, and he said to another that it was nothing
  stood_one: { quests: { ...MAIN }, slain: ['keziah_mason'], met: ['peaslee', 'gilman', 'morgan'], told: [CLAIM, STOOD_TOLD, deedKey('nothing_seen'), replyKey('morgan', 'pale', 'nothing'), ...by('gilman')] },
  // six of them, one wronged and put right again, on the second step
  stood_six: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason'], met: ['peaslee', 'gilman', 'morgan', 'elwood', 'zadok'], told: [...upTo(2), ...by('gilman', 'morgan', 'elwood'), ...righted('comte', 'chalk_comte'), ...by('zadok', 'johansen')] },
  // two and twenty, on the last
  stood_all: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason', 'father_dagon', 'wilbur_whateley', 'joseph_curwen', 'nyogtha'], met: EVERYBODY, told: [...upTo(5), ...by(...EVERYBODY)] },
  // six, of whom two were wronged since, and the Oath is taken
  stood_held: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason', 'father_dagon'], met: ['peaslee', 'gilman', 'morgan', 'elwood'], told: [...upTo(1), HE_SPOKE, ...by('gilman', 'morgan', 'elwood', 'comte', 'herrero', 'zadok'), ...['chalk_comte', 'chalk_elwood', 'at_rest', 'quiet_now', 'candle_kept', 'kept_back'].map(deedKey), stepTaken(1)] },
  // what is sung (src/ui/sungPage.ts): nothing yet but the night itself; one couplet; three, the third with somebody's noise over it; all
  sung_none: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason'], met: ['peaslee', 'gilman'], told: [CLAIM, CLAIM_PAGE] },
  sung_one: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason'], met: ['peaslee', 'gilman'], told: [CLAIM, CLAIM_PAGE, sungKey(1), sungAtKey(1, 'arkham')] },
  sung_half: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason', 'father_dagon', 'wilbur_whateley'], met: ['peaslee', 'gilman'], told: [CLAIM, CLAIM_PAGE, sungKey(1), sungAtKey(1, 'arkham'), sungKey(2), sungAtKey(2, 'innsmouth'), drownedKey(3, 'prayer'), sungAtKey(3, 'dunwich')] },
  sung_all: { quests: { ...MAIN, ...BEYOND }, slain: ['keziah_mason', 'father_dagon', 'wilbur_whateley', 'joseph_curwen'], met: ['peaslee', 'gilman'], told: [CLAIM, CLAIM_PAGE, ...[1, 2, 3, 4, 5].map(sungKey), ...['arkham', 'innsmouth', 'dunwich', 'providence'].map((r, i) => sungAtKey(i + 1, r))] },
  // all three steps, by his copy
  book_copy: { quests: { ...MAIN, kadath: 1 }, slain: ['keziah_mason', 'father_dagon'], met: ['peaslee', 'gilman', 'elwood', 'zadok'], told: [CLAIM, HE_SPOKE, ...['a_rat', 'at_rest', 'kept_leaf', 'left_gilman', 'cold_doctor', 'quiet_now', 'candle_kept', 'amulet_kept', 'instrument'].map(deedKey), ...[1, 2, 3].map(stepTaken), turnedKey('at_rest'), HIS_COPY] },
};

/** Puts the journey in hand at one of them. */
export function waysSave(g, which) {
  const [s, o] = [SAVES[which], g.overworld];
  const kept = [...o.told].filter((k) => !/^(reply|asked|deed|turned|step|struck|turning|road|picked|led|claim|he\.|kept|declined|slipped|undid|copy|book|stood|standing|confided|sung|drowned|claim)/.test(k));
  o.quests.clear();
  for (const [id, n] of Object.entries(s.quests)) o.quests.set(id, n);
  o.slain.clear();
  for (const id of s.slain) o.slain.add(`boss:${id}`);
  o.met.clear();
  for (const id of s.met) o.met.add(id);
  if (s.read) for (const id of s.read) o.read.add(id);
  else for (const id of ['Necronomicon', "The Silver Key's Inscription"]) o.read.delete(id);
  o.told.clear();
  for (const k of [...kept, ...s.told]) o.told.add(k);
  if (s.quests.silver_key) for (const id of ['dream_wood', 'beyond_threshold', 'beyond_court']) o.discovered.add(id);
  o.tracked = null;
  remeasure(g);
}

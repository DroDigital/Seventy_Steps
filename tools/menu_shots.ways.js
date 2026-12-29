// Dev only (tools/menu_shots.page.js): the saves behind the photographs of the journal's page Ways Out (src/ui/waysOut.ts). Each is what play could have come to.
import { SHUT_INS } from '/src/data/shutIns.ts';
import { QUESTS } from '/src/data/quests.ts';
import { CLAIM, deedKey, HE_SPOKE, replyKey, stepTaken, turningKey } from '/src/data/outsideKeys.ts';
import { remeasure } from '/src/systems/outsideness.ts';

const DONE = (id) => QUESTS[id].stages.length;
const ASKED = replyKey('kuranes', 'wake', 'somebody');
const MAIN = { sleepers: DONE('sleepers'), witch_house: DONE('witch_house'), descent: DONE('descent') };
const doors = (n) => Object.fromEntries(SHUT_INS.slice(0, n).map((s) => [s.quest, DONE(s.quest)]));
const told = (...who) => who.map(turningKey);
const BEYOND = { kadath: DONE('kadath'), silver_key: 3 };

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
};

/** Puts the journey in hand at one of them. */
export function waysSave(g, which) {
  const [s, o] = [SAVES[which], g.overworld];
  const kept = [...o.told].filter((k) => !/^(reply|asked|deed|turned|step|struck|turning|road|picked|led|claim|he\.)/.test(k));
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

// Dev only (tools/menu_shots.page.js): who is told of on an ending's last page (src/systems/fates.ts), for the photographs of it. Each is a journey play could have come to.
import { story } from '/src/core/i18n.ts';
import { DEEDS } from '/src/data/deeds.ts';
import { fatesOf } from '/src/data/epilogues.ts';
import { NPCS } from '/src/data/npcs.ts';
import { deedKey } from '/src/data/outsideKeys.ts';
import { PLACE_PEOPLE } from '/src/data/placePeople/index.ts';
import { QUESTS } from '/src/data/quests.ts';
import { SHUT_INS } from '/src/data/shutIns.ts';
import { remeasure } from '/src/systems/outsideness.ts';
import { favoursOf } from '/src/systems/roads.ts';

/** Who, and how they fared: 'done', 'undone', 'wronged', or the number of the line that goes by what was done in their favour. */
const SETS = {
  mixed: [['peaslee', 'done'], ['zadok', 'wronged'], ['willett', 'done'], ['gilman', 'undone'], ['herrero', 'done'], ['elwood', 'wronged'], ['danforth', 0], ['old_one', 'done']],
  new_done: [['b67', 'done'], ['de_marigny', 'done'], ['zebulon', 'done'], ['old_one', 'done'], ['danforth', 'done'], ['khephnes', 'done'], ['tla_yub', 'done']],
  new_left: [['b67', 'undone'], ['de_marigny', 'undone'], ['zebulon', 'undone'], ['old_one', 'undone'], ['danforth', 'undone'], ['khephnes', 'undone'], ['tla_yub', 'undone']],
  new_by: [['b67', 0], ['de_marigny', 0], ['zebulon', 0], ['old_one', 0], ['danforth', 0], ['khephnes', 0], ['tla_yub', 0]],
  new_by2: [['b67', 1], ['de_marigny', 1], ['khephnes', 1]],
  new_wronged: [['b67', 'wronged'], ['zebulon', 'wronged'], ['khephnes', 'wronged']],
};

/** The eight whose lines are the longest in the language chosen, whatever happened to them. */
function longest() {
  const all = [...NPCS, ...SHUT_INS, ...PLACE_PEOPLE].flatMap(({ id }) => {
    const f = fatesOf(id);
    const lines = f ? [['done', f.done], ['undone', f.undone], ['wronged', f.wronged], ...(f.by ?? []).map(([, line], i) => [i, line])].filter(([how, line]) => line && (how !== 'wronged' || deedsTo(id).length)) : [];
    const [best] = lines.sort((a, b) => story(b[1]).length - story(a[1]).length);
    return best ? [[id, best[0], story(best[1]).length]] : [];
  });
  return all.sort((a, b) => b[2] - a[2]).slice(0, 8);
}

const deedsTo = (who) => Object.keys(DEEDS).filter((id) => DEEDS[id].about === who);

/** Puts the journey in hand where the last page tells of these, and of nobody else. */
export function fatesSave(g, which) {
  const o = g.overworld;
  o.met.clear();
  o.quests.clear();
  for (const k of [...o.told]) if (/^(reply|asked|deed|turned|step|laid|kept|care)/.test(k)) o.told.delete(k);
  for (const [who, how] of which === 'longest' ? longest() : SETS[which]) {
    o.met.add(who);
    const line = fatesOf(who);
    if (how === 'wronged') o.told.add(deedKey(deedsTo(who)[0]));
    if (how === 'undone') continue;
    for (const quest of new Set([...favoursOf(who), ...(line.quest ? [line.quest] : [])])) o.quests.set(quest, QUESTS[quest].stages.length);
    if (typeof how === 'number') o.told.add(line.by[how][0]);
  }
  remeasure(g);
}

/**
 * What the side quests pay (2026-12-27, asked for: "faster progression and reduce mindless grinding"; data/questsShutIns.ts): each, its gifts and
 * its reward together, is the price of the next level or somewhat more for whoever is where it is asked (at the deeper of its land's and its
 * horror's standing), so a favour is worth the walk at any time of the journey, and never worth a whole realm's levels at once.
 */
import { describe, expect, it } from 'vitest';
import { PLACE_QUESTS, placePerson } from '../src/data/placePeople';
import { QUESTS } from '../src/data/quests';
import { SHUT_IN_QUESTS } from '../src/data/questsShutIns';
import { SPEAKERS } from '../src/data/speakers';
import { shutIn } from '../src/data/shutIns';
import { GUN } from '../src/data/tuning';
import { signPlace } from '../src/systems/checkpoints';
import { levelCost } from '../src/systems/levels';
import { horrorStanding, realmDepth } from '../src/systems/threat';
import { npcDef } from '../src/data/npcs';

/** The realm a quest is asked in. */
function asked(id: string): string {
  const who = SPEAKERS.find((n) => n.topics.some((t) => t.starts === id))!;
  return shutIn(who.id)?.region ?? placePerson(who.id)?.region ?? signPlace(npcDef(who.id)!.sign)!.region;
}

describe('what the side quests pay', () => {
  it('each is a level or somewhat more, where it is asked', () => {
    for (const [id, q] of Object.entries(SHUT_IN_QUESTS)) {
      const gifts = [q.reward, ...q.stages.map((s) => s.gift ?? {})];
      const worth = gifts.reduce((n, r) => n + (r.echoes ?? 0) + (r.silver ?? 0) * GUN.silver.worth, 0);
      const horrors = q.stages.flatMap((s) => (s.goal.kind === 'slay' ? [horrorStanding(s.goal.boss) ?? 0] : []));
      const at = Math.max(realmDepth(asked(id)) ?? 0, ...horrors); // Vigour and Might together: half of it each
      const level = levelCost(Math.round(at / 2));
      expect(worth / level, `${id}: ${worth} against ${level}`).toBeGreaterThanOrEqual(1);
      expect(worth / level, `${id}: ${worth} against ${level}`).toBeLessThanOrEqual(2.5);
    }
  });

  it('the older side quests that end in a horror pay most of a level too, besides what they always gave (2026-12-28)', () => {
    const older = Object.entries(QUESTS).filter(([id, q]) => !q.main && !(id in SHUT_IN_QUESTS) && !(id in PLACE_QUESTS) && !id.startsWith('discover_') && q.stages.some((s) => s.goal.kind === 'slay'));
    expect(older.length).toBeGreaterThanOrEqual(8);
    for (const [id, q] of older) {
      const horrors = q.stages.flatMap((s) => (s.goal.kind === 'slay' ? [horrorStanding(s.goal.boss) ?? 0] : []));
      const level = levelCost(Math.round(Math.max(realmDepth(asked(id)) ?? 0, ...horrors) / 2));
      expect((q.reward.echoes ?? 0) / level, `${id}: ${q.reward.echoes} against ${level}`).toBeGreaterThanOrEqual(0.7);
      expect((q.reward.echoes ?? 0) / level, `${id}: ${q.reward.echoes} against ${level}`).toBeLessThanOrEqual(1.5);
    }
  });

  it('those before a chain ends pay more the farther along they are, realm by realm', () => {
    const total = (id: string): number => [QUESTS[id].reward, ...QUESTS[id].stages.map((s) => s.gift ?? {})].reduce((n, r) => n + (r.echoes ?? 0), 0);
    const by = new Map<string, number[]>();
    for (let id: string | undefined = 'cold_room'; id; id = QUESTS[id].next) by.set(asked(id), [...(by.get(asked(id)) ?? []), total(id)]);
    const means = [...by.values()].map((v) => v.reduce((a, b) => a + b, 0) / v.length);
    for (let i = 1; i < means.length; i++) expect(means[i], [...by.keys()][i]).toBeGreaterThan(means[i - 1] * 0.95);
  });
});

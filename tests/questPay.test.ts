/**
 * What the side quests pay (2026-12-27, asked for: "faster progression and reduce mindless grinding"; data/questsShutIns.ts): each, its gifts and
 * its reward together, is the price of the next level or somewhat more for whoever is where it is asked (at the deeper of its land's and its
 * horror's standing), so a favour is worth the walk at any time of the journey, and never worth a whole realm's levels at once.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLACE_QUESTS, placePerson } from '../src/data/placePeople';
import { QUESTS, type QuestDef } from '../src/data/quests';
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

/** All it gives, in Echoes: its reward and its gifts, silver at what a round is worth. */
const worthOf = (q: QuestDef): number => [q.reward, ...q.stages.map((s) => s.gift ?? {})].reduce((n, r) => n + (r.echoes ?? 0) + (r.silver ?? 0) * GUN.silver.worth, 0);
const horrorsOf = (q: QuestDef): string[] => q.stages.flatMap((s) => (s.goal.kind === 'slay' ? [s.goal.boss] : []));

/** The price of the next level for whoever is where `id` is asked, at the deeper of its land's and its horrors' standing. */
function levelFor(id: string): number {
  const at = Math.max(realmDepth(asked(id)) ?? 0, ...horrorsOf(QUESTS[id]).map((b) => horrorStanding(b) ?? 0)); // Vigour and Might together: half of it each
  return levelCost(Math.round(at / 2));
}

describe('what the side quests pay', () => {
  it('each is a level or somewhat more, where it is asked', () => {
    for (const [id, q] of Object.entries(SHUT_IN_QUESTS)) {
      const [worth, level] = [worthOf(q), levelFor(id)];
      expect(worth / level, `${id}: ${worth} against ${level}`).toBeGreaterThanOrEqual(1);
      expect(worth / level, `${id}: ${worth} against ${level}`).toBeLessThanOrEqual(2.5);
    }
  });

  it('the older side quests that end in a horror pay most of a level too, besides what they always gave (2026-12-28)', () => {
    const older = Object.entries(QUESTS).filter(([id, q]) => !q.main && !(id in SHUT_IN_QUESTS) && !(id in PLACE_QUESTS) && !id.startsWith('discover_') && horrorsOf(q).length > 0);
    expect(older.length).toBeGreaterThanOrEqual(8);
    for (const [id, q] of older) {
      const level = levelFor(id);
      expect((q.reward.echoes ?? 0) / level, `${id}: ${q.reward.echoes} against ${level}`).toBeGreaterThanOrEqual(0.7);
      expect((q.reward.echoes ?? 0) / level, `${id}: ${q.reward.echoes} against ${level}`).toBeLessThanOrEqual(1.5);
    }
  });

  it('is what the table in docs/SIDE_QUESTS.md says, beside the standings by which the chain is put in order', () => {
    const rows = readFileSync('docs/SIDE_QUESTS.md', 'utf8').split('\n').filter((l) => l.startsWith('| ')).map((l) => l.split('|').map((c) => c.trim()));
    const silver = GUN.silver.worth;
    for (const [id, q] of Object.entries(SHUT_IN_QUESTS)) {
      const row = rows.find((r) => r[2]?.endsWith(`(\`${id}\`)`));
      expect(row, id).toBeDefined();
      const [leads, pays, level] = row!.slice(6);
      expect([...leads.matchAll(/\((\d+)\)/g)].map((m) => Number(m[1])), `${id}: the standing`).toEqual(horrorsOf(q).map((b) => horrorStanding(b)));
      const said = [...pays.matchAll(/(\d[\d,]*)( silver| insight| star-stones)?/g)].reduce((n, [, sum, of]) => n + Number(sum.replace(',', '')) * (of === ' silver' ? silver : of ? 0 : 1), 0);
      expect(said, `${id}: what it pays`).toBe(worthOf(q));
      expect(level, `${id}: in levels`).toBe((worthOf(q) / levelFor(id)).toFixed(1));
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

/**
 * How the words of someone with more than one thing to ask are put together (2026-12-27; data/npcs.ts, npcsFar.ts, shutIns.ts): the first
 * of a person's topics whose conditions hold is said, so each state of their errands needs a topic of its own, and these write those out.
 * Data only: pure helpers.
 */

import type { Cond, Inquiry } from './asks/types';
import type { Topic, When } from './npcs';

export const at = (quest: string, stage: When['at']): When => ({ quest, at: stage });

/** They ask `quest`: of whoever comes by, and of one who was sent to them for it by the quest before it (its first stage is then this very word). */
export const asks = (quest: string, lines: readonly string[]): Topic[] => [
  { when: [at(quest, 'unstarted')], starts: quest, lines },
  { when: [at(quest, 0)], lines },
];

/** What they say of another errand of theirs while it is open. */
export interface Beside {
  when: When;
  lines: readonly string[];
}

/** Each of `topics`, with what is still open of another errand said after it. */
export const beside = (others: readonly Beside[], ...topics: readonly Topic[]): Topic[] =>
  topics.flatMap((t) => [...others.map((o) => ({ ...t, when: [...(t.when ?? []), o.when], lines: [...t.lines, ...o.lines] })), t]);

/** `topic` for as long as the quest it points on to has not been taken up from whoever asks it. */
export const until = (next: string, topic: Topic): Topic[] => (['unstarted', 0] as const).map((stage) => ({ ...topic, when: [...(topic.when ?? []), at(next, stage)] }));

/** Each of these (topics, inquiries, whatever hangs on a condition) for as long as `quest` stands so (2026-12-28). */
export const during = <T extends Cond>(quest: string, stage: When['at'], ...these: readonly T[]): T[] => these.map((x) => ({ ...x, when: [...(x.when ?? []), at(quest, stage)] }));

/** Something one can ask, and what is said to it. */
export const ask = (id: string, say: string, ...then: readonly string[]): Inquiry => ({ id, say, then });

/**
 * What the last blow teaches (round 26; data/deathLines.ts): the attack that took the investigator's
 * life is remembered as it lands, and when they fall, the line read under UNMADE says how it is met, if
 * it was a known blow, or how what it left in them is ended (a wound, a venom, a fire: 2026-12-29); else a fragment of the
 * place, never the same one twice running. A petrifying gaze has its own. 2026-12-29: a bolt, a marked spot, a wave or a
 * pool speaks of the blow it came of, and not of what its maker had gone on to by the time it landed; and where a cry or a
 * gaze had broken the mind first (they take no life, so they were never the last blow), it is spoken of too: once what took
 * the life has been read already, or is not known. Pure: no Three.js.
 */

import { story } from '../core/i18n';
import { ownTip } from '../data/bossMoves';
import { AFFLICTION_IDS, type AfflictionId } from '../data/afflictions';
import { AILINGS, EDGES, ENDS, FRAGMENTS, GENERIC, SEAS, TIPS } from '../data/deathLines';
import type { Game } from './components';
import { atOrBelow, worstCry } from './sanity';
import { hostId } from './seats';

const last = new WeakMap<Game, string | null>(); // the blow that last took life in this one, or the affliction it had left in them
const said = new WeakMap<Game, string>(); // the line last read
const under = new WeakMap<Game, string>(); // the line of the fall they lie under: whoever asks again until they rise (a page drawn anew) reads the same
const before = new WeakMap<Game, string>(); // ...and the one that was read under the fall before this

const isAiling = (blow: string): blow is AfflictionId => (AFFLICTION_IDS as readonly string[]).includes(blow);

/** Remembers the blows the investigator takes (the last of them, at a fall). */
export function registerDeathNotes(g: Game): void {
  g.events.on('Hit', (e) => {
    if (e.target !== hostId(g) || e.damage <= 0) return; // (whoever plays beside them falls and gets up again with no word said)
    last.set(g, e.move ?? g.ecs.c.actor.get(e.attacker)?.move ?? null);
  });
  g.events.on('Ailed', (e) => void (e.entity === hostId(g) && e.damage > 0 && last.set(g, e.kind))); // (what a blow left, and not the blow)
  g.events.on('Fell', (e) => void (e.entity === hostId(g) && last.set(g, e.sea ? 'drowned' : 'fell')));
  g.events.on('Petrified', () => void last.set(g, 'petrified'));
  g.events.on('Respawned', () => {
    last.delete(g);
    under.delete(g);
    g.mind.cries.clear();
    const line = said.get(g);
    if (line) before.set(g, line);
  });
}

/** How a blow is met: the library's line for its blows, a horror's own line for its own (2026-11-24, data/bossMoves.ts). */
export const tipOf = (move: string): string | undefined => (move in TIPS ? TIPS[move as keyof typeof TIPS] : ownTip(move));

/** The line to read under a fall, in the language chosen (1.5.0): how the last blow is met, or else a fragment of the place. */
export function deathLine(g: Game): string {
  const line = under.get(g) ?? lineOf(g);
  under.set(g, line);
  said.set(g, line);
  return story(line);
}

function lineOf(g: Game): string {
  const blow = last.get(g);
  if (blow === 'fell') return EDGES[Math.floor(g.rng() * EDGES.length)];
  if (blow === 'drowned') return SEAS[Math.floor(g.rng() * SEAS.length)];
  const life = !blow ? undefined : isAiling(blow) ? AILINGS[blow] : ENDS[blow] ?? tipOf(blow);
  const mind = brokenBy(g);
  if (mind && (!life || life === before.get(g))) return mind;
  if (life) return life;
  const pool = [...(FRAGMENTS[g.overworld?.region ?? ''] ?? []), ...GENERIC].filter((x) => x !== said.get(g));
  return pool[Math.floor(g.rng() * pool.length)];
}

/** How the cry or the gaze is met that did the most to break the mind, where it stood broken at the end (every blow falls harder on such a one). */
function brokenBy(g: Game): string | undefined {
  const cry = atOrBelow(g.mind, 'fractured') ? worstCry(g) : undefined;
  return cry && tipOf(cry);
}

/**
 * The seals on Kadath's door and the Beyond's order (playtest round 12): the Great Ones' door opens
 * only to one who has put down the great horrors of the waking world (sealCount.ts), and beyond the
 * Gate each horror wakes only once the one before it has fallen. The door, a hidden-layer piece with
 * `minSeals`, stands until enough seals are broken; each boss's fall makes it look again. Coming up
 * to it while it stands, or into an arena whose horror still sleeps, says what it waits for.
 * Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import { FOUND } from '../data/discoveries';
import { DISCOVERIES } from '../data/discoveriesAll';
import { npcDef } from '../data/npcs';
import { getEntity } from '../data/registry';
import { SEALS, VEIL } from '../data/tuning';
import { worldLayout } from '../world/placements';
import { planGap } from '../world/storeys';
import type { Game } from './components';
import { applyLayer } from './hiddenLayer';
import { bossAwake, priorOf, sealsBroken } from './sealCount';
import { inRing } from './bossArena';

/** The sealed doors look again at the seals broken (a boss's fall, a save loaded), and a door someone keeps at whether they have been spoken with (round 123). */
export function refreshSeals(g: Game): void {
  for (const [id, l] of g.ecs.c.layer) if (l.minSeals !== undefined || l.minFound !== undefined || l.met !== undefined) applyLayer(g, id);
}

/** A boss's fall may break a seal; a word with the one who keeps a door opens it (round 123: Nasht and Kaman-Thah, the way down from the Cavern of Flame). */
export function registerSeals(g: Game): void {
  g.events.on('Vanquished', () => refreshSeals(g));
  g.events.on('Talked', (e) => {
    for (const [id, l] of g.ecs.c.layer) {
      if (l.met !== e.npc || l.shown) continue;
      applyLayer(g, id);
      if (l.shown) g.events.emit('Notice', { text: t('n.wayOpened', { name: story(e.name) }), mark: 'door' });
    }
  });
}

/** What the investigator standing here is kept from, in a line, or null. */
export function sealedHere(g: Game): string | null {
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  for (const [id, p] of g.ecs.c.piece) {
    const need = p.def.minSeals;
    if (need !== undefined && !g.ecs.c.layer.get(id)?.shown && planGap(g.world, g.ecs.c.transform.get(id)?.pos ?? p.def, me) <= SEALS.warn) {
      return t('n.doorSealed', { n: sealsBroken(g), need });
    }
  }
  for (const [id, p] of g.ecs.c.piece) {
    const keeper = p.def.met; // a door someone keeps (round 123): said by name, and that a word with them opens it
    if (keeper !== undefined && !g.ecs.c.layer.get(id)?.shown && planGap(g.world, g.ecs.c.transform.get(id)?.pos ?? p.def, me) <= SEALS.warn) return t('n.wayKept', { name: story(npcDef(keeper)?.name ?? keeper) });
  }
  for (const [id, p] of g.ecs.c.piece) { // a passage the mind cannot see yet is felt from close by, and what it wants is said (2026-11-29): the deep ones want much, and would else never be known of
    const need = p.def.minInsight;
    if (need === undefined || !p.def.seal || g.mind.insight >= need || g.ecs.c.layer.get(id)?.shown || planGap(g.world, g.ecs.c.transform.get(id)?.pos ?? p.def, me) > VEIL.sense) continue;
    if (p.def.maxSanity === undefined) return t('n.veiled', { n: g.mind.insight, need });
  }
  for (const [id, p] of g.ecs.c.piece) {
    const boss = p.def.minFound;
    if (boss !== undefined && !g.ecs.c.layer.get(id)?.shown && planGap(g.world, g.ecs.c.transform.get(id)?.pos ?? p.def, me) <= FOUND.gate) return DISCOVERIES[boss]?.shut ?? null; // a house's gate, shut until its horror is found (round 63; no gate has asked for one since round 69)
  }
  for (const s of worldLayout().spawns) {
    if (!s.arena || bossAwake(g, s.entity) || !inRing(g, s.arena, me)) continue;
    return t('n.sleepsHere', { name: story(getEntity(priorOf(s.entity)!)?.name ?? '') || t('n.another') });
  }
  return null;
}

/** What the investigator was last told here: the words, the frame, and the frame since which they have been out of reach (a door walked away from is forgotten, so the next approach is told again). */
interface Warned { text: string; at: number; away?: number }
const warned = new WeakMap<Game, Warned>();

/** Every half second: at a sealed door or a sleeping horror's arena, the investigator is told what it waits for, and again on coming back to it. */
export function sealSystem(g: Game): void {
  if (!g.overworld || g.frame % 30 !== 0) return;
  const text = sealedHere(g);
  const last = warned.get(g);
  if (!text) { // out of reach
    if (!last) return;
    last.away ??= g.frame;
    if (g.frame - last.away >= SEALS.away * 60) warned.delete(g);
    return;
  }
  if (last) last.away = undefined;
  if (last && last.text === text && g.frame - last.at < SEALS.again * 60) return;
  warned.set(g, { text, at: g.frame });
  g.events.emit('Notice', { text, mark: 'door' });
}

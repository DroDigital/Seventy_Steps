/**
 * Whether anything of what the night of the thing in the sky has left may come now (2027-01-02; docs/OUTSIDENESS.md 6.1 and 6.4). Not while he has
 * his hands full, nor near a light that is stronger: in a fight or with something hunting him, in a horror's hall, beside an Elder Sign, with less than
 * half of his life, for two minutes after a death, in a talk or over a page, while anybody speaks, and never while somebody in his care is with him.
 * And never two in ten minutes, nor within a minute of what stirs in his sleeve, of the kitten, or of what is sung (stirClock.ts, claimSung.ts). The
 * two settings are here as well. Pure: no Three.js.
 */

import { STILL, WRONG } from '../data/influenceTuning';
import { SIM } from '../data/tuning';
import { hallAt } from '../world/terrain';
import { engagedFights } from './bossFight';
import { hunted } from './checkpoints';
import { sungSince } from './claimSung';
import { speechless } from './claimStill';
import { visitNow } from './company';
import type { Game } from './components';
import { ended } from './endings';
import { influenceOf, now, seconds } from './influenceState';
import { stirNow } from './limbs';
import { fromSign } from './moments';
import { claimed } from './outsideness';
import { placeSpoke } from './pois';
import { hostId } from './seats';
import { awake, fighting } from './stirClock';

/** Settings › Accessibility: how often he speaks, and what things that mislead do. The same numbers as the settings' own (ui/settings.ts). */
export const SPEAKS = { written: 0, seldom: 1, must: 2 } as const;
export const MISLEADS = { come: 0, marked: 1, never: 2 } as const;
export const chosen = { speaks: 0, misleads: 0 }; // (one player's, whichever journey it is: not in the save)

interface Memory { died: number; said: number }
const memories = new WeakMap<Game, Memory>();
const memoryOf = (g: Game): Memory => memories.get(g) ?? (memories.set(g, { died: -Infinity, said: -Infinity }), memories.get(g)!);

/** A little while ago, by the game's own steps. */
const within = (g: Game, frame: number, s: number): boolean => g.frame - frame < s * SIM.hz;

/** He is his own master, unhurt, unhunted, and nobody is speaking: what every one of them asks for. `beside`: an Elder Sign may be near (he rises from one in his sleep). */
export function atPeace(g: Game, beside = false): boolean {
  const ow = g.overworld;
  const me = g.ecs.c.transform.get(hostId(g));
  const life = g.ecs.c.health.get(hostId(g));
  if (!ow || !me || !life || !claimed(g) || ended(g) || g.sheltered || g.care || speechless(g) || !awake(g)) return false;
  if (life.hp < life.max * STILL.life || within(g, g.mind.fought, STILL.fight) || within(g, memoryOf(g).died, STILL.death)) return false;
  if (within(g, Math.max(ow.heardAt, placeSpoke(g), memoryOf(g).said), STILL.said)) return false;
  if (hallAt(me.pos.x, me.pos.z) || (!beside && fromSign(g) < STILL.sign)) return false;
  return !fighting(g, me.pos) && !engagedFights(g).length && !hunted(g);
}

/** Nothing of its kind, and nothing of any other, has come for long enough. */
export function longSince(g: Game): boolean {
  const i = influenceOf(g);
  const t = now(g);
  if (t < i.quiet || seconds(t - i.came) < STILL.apart) return false;
  return (g.overworld!.stirring?.since ?? Infinity) >= STILL.stir && sungSince(g) >= STILL.stir && !visitNow(g) && !stirNow(g);
}

/** Whether everything is what it is: beside an Elder Sign, for some minutes after Laudanum, with somebody in his care or at his side, or with the setting "Never". */
export const clearSight = (g: Game): boolean => chosen.misleads === MISLEADS.never || !!g.coop || !!g.care || g.player.steady > 0 || within(g, steadied(g), WRONG.steady) || fromSign(g) < WRONG.sign;

const held = new WeakMap<Game, number>(); // the last frame a swallow of Laudanum held his mind
const steadied = (g: Game): number => held.get(g) ?? -Infinity;
export const watchPeace = (g: Game): void => void (g.player.steady > 0 && held.set(g, g.frame));

export function registerPeace(g: Game): void {
  const m = memoryOf(g);
  const says = (): void => void (m.said = g.frame);
  g.events.on('Died', ({ entity }) => {
    if (entity === hostId(g)) m.died = g.frame;
  });
  g.events.on('Respawned', ({ entity }) => {
    if (entity === hostId(g)) m.died = g.frame;
  });
  g.events.on('CareSeen', says);
  g.events.on('SaidAloud', says);
  g.events.on('Visited', says);
  g.events.on('Laid', says);
  g.events.on('WayOmen', says);
  g.events.on('Foreboding', says);
  g.events.on('Wandered', says);
  g.events.on('Title', says);
  g.events.on('RegionEntered', says);
  g.events.on('HouseSeen', says);
  g.events.on('PlaceFound', says);
}

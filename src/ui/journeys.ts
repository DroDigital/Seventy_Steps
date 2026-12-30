/**
 * Journeys (playtest round 2): every long jump happens under the veil (veil.ts), so the world is
 * built out of sight — arriving in a game begun or continued, fast travel, the descent into dream,
 * a gate, waking after death. The world comes apart while it stands still; the jump is made; it
 * takes one step without the investigator's hand (the creatures about the arrival rise), then
 * waits in the dark while the chunks about it are built at a larger budget, the veil told as they
 * stand (playtest round 10); the shaders the world needs are made ready out of sight (`ready`:
 * nothing is drawn while the veil covers all), and the veil lifts, the world moving again as it does.
 * Dying, the veil falls as the investigator does, and the death throes wait for it before the respawn.
 * Round 60: a gate walked into (systems/gateWalk.ts) is a journey whose veil falls over the walk on through it, the
 * world still stepping, in the light of the realm beyond; the gate's own `Travelled` then holds it while the far side is
 * made. 2026-12-28: each journey says which way it goes (veil.ts), for the world comes apart in a way of its own for each, and the
 * last step into a gate waits until nothing of this side is seen, as the last of a death does. 2026-12-30: whoever goes over an edge, or is drawn
 * under by the sea, falls out of the world: it comes apart over the last of the fall and is gone at the foot of it, and UNMADE stands over the water.
 * So it does for one who dies on the walk into a gate: this side of it is going already, and goes on, but into death. A horror that takes hold of them there
 * draws them back out of the gate, and the world comes back as it went.
 * 2026-12-29: what the last blow teaches was in the dark for nine tenths of a second. It is held until it can be read, as a realm's epigraph is, and once it is wholly there any button goes on.
 */

import { story, t } from '../core/i18n';
import { candleFor } from '../systems/candles';
import { emptyInput, type InputFrame } from '../core/input';
import { CLOSES, gateLight, LAST_FLIGHT, NAME_AFTER } from '../data/passage';
import { epigraphHold, LINE_THERE } from '../data/uiMood';
import { WORLD } from '../data/tuning';
import { gatePlace, signPlace } from '../systems/checkpoints';
import type { Game } from '../systems/components';
import { deathLine } from '../systems/deathNotes';
import { fallLeaves } from '../systems/falls';
import { heldInScene } from '../systems/gateWalk';
import { realmAt } from '../world/worldMap';
import { firstEpigraph } from './loreLine';
import type { Veil } from './veil';

export interface Journeys {
  /** Covers, makes the jump, and lifts once the world about the investigator stands; a journey with its own `line` (the descent into dream) goes its own way, slower, and holds until it can be read. `region` (round 80): where it goes, whose epigraph the first journey there says. */
  go(words: string, jump: () => void, line?: string, region?: string): void;
  /** The veil already covers (a game begun, even before its making is done): names the region the investigator stands in, lifts once the world stands, then calls `then`. */
  arrive(then?: () => void): void;
  /** Out of the world altogether (quit to the title): it stands still and comes apart, and `then` is called with nothing of it left. */
  leave(then: () => void): void;
  /** Before a step: the input the world steps with, or null while it stands still. */
  before(frame: InputFrame): InputFrame | null;
  /** Each drawn frame, with the land's jobs still pending, and how many of them are of buildings too far off to be waited for as long. */
  update(pending: number, farther?: number): void;
  readonly still: boolean; // the world waits (no step this frame)
  readonly busy: boolean; // a journey, an arrival or a fall is under way (the pause menu keeps out of it)
  readonly budget: number; // ms of chunk building this frame (and, under the veil, as many for the surface relief's sets: main.ts)
}

const HOLD_MS = [850, 4000] as const; // under the veil after a jump, from its first frame: at least (the place's name is read, and the seventy lights stand by then or soon after: `settled`), and at most while chunks build
const FARTHER_MS = 1800; // ...and at most while nothing is left but a building far off, which goes on being raised in sight (2026-12-28: one dungeon held a full sign its whole four seconds)
const READ_MS = 3400; // under the veil at least, when it says a journey's own line (round 17: the descent's)
const BUILD_MS = 24; // chunk building a frame while nothing shows (nothing is drawn under the veil, so it has the frame)
export const DYING_MS = 1900; // the fall shows this long before the world begins to go (round 14: UNMADE had a second, then was gone under the dark; 2026-12-28: it stands on over the world as that is unmade behind it, `UNMADE_MS`)
export const UNMADE_MS = 2300; // ...and UNMADE this long, before it begins to fade: it goes with the last of the world
export const FALLEN_MS = 1500; // under the veil after a fall, at least, for its name alone: that comes only once UNMADE has gone (data/passage.ts `LULL`), and is to be read as long as another death's; the line under it is held for by so much longer too
const ALONE_MS = UNMADE_MS + 300; // who dies as the world is going already has UNMADE over the water: neither the sign nor a name comes before it is going too
const WALK = 0.85; // the share of a walk into a gate in which this side of it goes, to the last pixel
const GATE_CALLED: Readonly<Record<string, string>> = { dream_wood_gate: 'Gate of Deeper Slumber' }; // the one that is named on the map for the wood it stands in: it is the same gate from either side
/** What a gate is called, without the note on where it leads that the map needs ("The Alert (to R'lyeh)"): in the dark it is the gate itself that stands over its name, and the card of the realm beyond says that one (ui/realmCards.ts). */
export const gateCalled = (id: string): string => story(GATE_CALLED[id] ?? gatePlace(id)?.name ?? '').replace(/\s*\([^()]*\)$/, '');

/** `ready` makes the world ready to be seen before the veil lifts (the shaders it needs, main.ts). */
export function createJourneys(g: Game, veil: Veil, ready?: () => Promise<void>): Journeys {
  let phase: 'idle' | 'covering' | 'entering' | 'dying' | 'holding' | 'readying' = 'idle'; // entering: a gate walked into, the walk still going on under the falling veil
  let since = 0;
  let then: (() => void) | undefined;
  let fallen = false; // the veil has begun to fall on a death
  let walked = false; // ...and had already, for it came on the walk into a gate
  let rise = 0; // steps the world takes on arrival, before it waits
  let [from, peak] = [0, 0]; // the share made before this hold, and the most jobs it has seen pending of what it waits for
  let least: number = HOLD_MS[0]; // this hold's shortest
  let late = 0; // ms into it that the words begin to come

  const hold = (after?: () => void): void => {
    [phase, since, then, rise] = ['holding', -1, after, 1];
  };
  const lift = (): void => {
    phase = 'idle';
    void veil.lift();
    const after = then;
    then = undefined;
    after?.();
  };
  const dyingWaits = (): boolean => {
    const a = g.ecs.c.actor.get(g.player.id)!;
    return phase === 'dying' && !veil.covered && a.move === 'death' && a.frame >= a.moves.death.frames - 2;
  };
  /** The last step into a gate is not taken before this side of it is gone. */
  const gateWaits = (): boolean => phase === 'entering' && !veil.covered && !!g.player.gatePass && g.player.gatePass.frame >= g.player.gatePass.frames - 1;
  const met = (region: string | undefined): boolean => !!region && !!g.overworld?.told.has(`seen:${region}`); // a realm this save has been in has said its epigraph (ui/realmCards.ts)
  const restPlace = (): string => {
    const name = g.overworld ? signPlace(g.overworld.sign)?.name : undefined;
    return name ? story(name).toUpperCase() : t('journey.theSign');
  };

  /** The world goes for one who has died, or who falls to it (in `seconds`; `lull`: with nothing but the water for so many): where they wake is named in the dark, and what the last blow teaches is said there. */
  const unmake = (way: 'death' | 'fall', seconds?: number, lull?: number): void => {
    fallen = true;
    const asked = g.player.ask && candleFor(g, g.ecs.c.transform.get(g.player.id)!.pos) !== null; // a lit candle reaches the fall: the rise menu stands on the veil, with no place's name on it (riseMenu.ts)
    const taught = asked ? undefined : deathLine(g); // (UNMADE is alone on the screen while it stands; what the last blow teaches is read here, in the dark, round 54)
    late = asked ? 0 : NAME_AFTER.death * 1000 + (way === 'fall' || lull ? FALLEN_MS - HOLD_MS[0] : 0);
    least = taught ? late + epigraphHold(taught) : HOLD_MS[0];
    void veil.cover(asked ? '' : restPlace(), seconds, taught, { way, lull, taught: !!taught });
  };
  /** Whoever has read the line goes on: a button pressed in the dark once the line is there ends a hold that was for reading it. */
  const goesOn = (frame: InputFrame): void => {
    if (since >= 0 && performance.now() - since >= late + LINE_THERE && Object.values(frame.pressed).some(Boolean)) least = HOLD_MS[0];
  };

  g.events.on('Died', ({ entity }) => {
    if (entity !== g.player.id || (phase !== 'idle' && phase !== 'entering')) return; // (one that bleeds may fall on the last steps into a gate: that is a death, and no way through)
    [phase, since, fallen, walked, least] = ['dying', performance.now(), false, phase === 'entering', HOLD_MS[0]];
  });
  g.events.on('Respawned', () => void (phase === 'dying' && hold()));
  g.events.on('GateEntering', ({ gate, frames }) => {
    if (phase !== 'idle') return;
    const twin = gatePlace(gatePlace(gate)?.to ?? '');
    const epigraph = firstEpigraph(twin?.region, met(twin?.region)); // a realm come to for the first time says its epigraph under the veil (round 80)
    [phase, least] = ['entering', epigraph ? epigraphHold(epigraph) : HOLD_MS[0]];
    void veil.cover(gateCalled(gate).toUpperCase(), (frames / 60) * WALK - LAST_FLIGHT * CLOSES.gate.life, epigraph, { way: 'gate', gate, light: gateLight(twin?.region) }); // made to close as the walk ends
  });
  g.events.on('Travelled', ({ via }) => void (via === 'gate' && phase === 'entering' && hold()));

  const self: Journeys = {
    go(words, jump, line, region) {
      if (phase !== 'idle') return;
      const said = line ?? firstEpigraph(region, met(region)); // (round 80: else a realm's epigraph, once; the pool of lines as before)
      [phase, least] = ['covering', line ? READ_MS : said ? epigraphHold(said) : HOLD_MS[0]];
      void veil.cover(words, undefined, said, { way: line ? 'dream' : 'travel' }).then(() => {
        jump();
        hold();
      });
    },
    arrive(after) {
      const at = g.ecs.c.transform.get(g.player.id)!.pos;
      if (g.overworld) {
        const realm = realmAt(at.x, at.z);
        veil.darken(realm && met(realm.id) ? story(realm.name).toUpperCase() : ''); // (one come to for the first time is named by its own card, as it is seen: ui/realmCards.ts)
      }
      hold(after);
    },
    leave(after) {
      phase = 'covering';
      void veil.cover('', undefined, undefined, { way: 'title' }).then(after);
    },
    before(frame) {
      if (phase === 'entering') heldInScene(g); // (this is asked at every pass of the loop, also while a scene stands the simulation still)
      if (phase === 'holding') {
        goesOn(frame);
        return rise-- > 0 ? emptyInput() : null;
      }
      if (self.still) return null;
      return frame;
    },
    update(pending, farther = 0) {
      const now = performance.now();
      if (phase === 'entering' && (!g.player.gatePass || g.player.gatePass.back)) { // no journey comes of the walk (a fight took hold on the way): the veil draws back, as they do
        phase = 'idle';
        void veil.back();
      }
      if (phase === 'dying' && !fallen && walked) unmake('death', undefined, ALONE_MS / 1000); // (it goes already, and is not to go on as the gate's)
      else if (phase === 'dying' && !fallen && now - since > DYING_MS) unmake('death');
      const leaves = phase === 'idle' ? fallLeaves(g.player.falling) : null;
      if (leaves !== null) { // over an edge, and past saving: there is no lying at the foot of it
        phase = 'dying';
        unmake('fall', leaves - LAST_FLIGHT * CLOSES.fall.life);
      }
      if (phase !== 'holding') return;
      if (since < 0) [since, from, peak] = [now, veil.fill, 0];
      const near = pending - farther;
      peak = Math.max(peak, near);
      veil.progress(from + (1 - from) * (peak > 0 ? 1 - near / peak : 1));
      if (now - since < Math.max(least, near > 0 ? HOLD_MS[1] : farther > 0 ? FARTHER_MS : 0)) return;
      [phase, least, late] = ['readying', HOLD_MS[0], 0];
      void Promise.all([ready?.(), veil.settled()]).then(lift, lift); // (what is seen in the dark comes to its end meanwhile: the last of the seventy)
    },
    get still() {
      return phase === 'covering' || (phase === 'holding' && rise <= 0) || phase === 'readying' || veil.landing || dyingWaits() || gateWaits(); // (landing: who walked through a gate is seen to come to the very place the world has them at: it waits for that)
    },
    get busy() {
      return phase !== 'idle';
    },
    get budget() {
      return phase === 'holding' || veil.covered ? BUILD_MS : WORLD.sliceMs;
    },
  };
  return self;
}

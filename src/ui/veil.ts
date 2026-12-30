/**
 * The veil: what lies between two places while a journey is made (ui/journeys.ts), so that the world is built out of sight. Since 2026-12-28
 * (asked for: "significantly rework/overhaul and dramatically improve the current animated purple pixel haunt transition"; docs/VEIL.md) it is no
 * dark laid over the screen. The world itself comes apart, from what is far off to the lantern in the investigator's hand (render/passage.ts), and
 * under it is the water that lies under the title (ui/deep.ts), where the seventy lights draw the Elder Sign, the gate or the stair as the other
 * place is made; and that comes together again about the lantern's flame. This is the clock of it: what stands of the world at any instant, what the
 * water is told, and when the words come (ui/veilWords.ts).
 */

import { CLOSES, CLOSES_IN, LAST_FLIGHT, LIGHTS_BEFORE, LULL, NAME_AFTER, OPENS, OPENS_AFTER, OPENS_BEYOND, OPENS_IN, TURNS_BACK, underRoof, type PassageLook, type WayId } from '../data/passage';
import type { JourneyEar } from '../render/audio/journeyAudio';
import type { Pane } from '../render/deep/gate';
import { LANDS } from '../render/deep/walker';
import type { Stand } from '../render/passage';
import type { GateSeen, Sight, Spot } from '../render/sight';
import { theDeep, type Deep } from './deep';
import { reducedMotion } from './menuFx';
import { createVeilWords, type VeilWords } from './veilWords';

/** The light a gate's journey falls in (0..1 a channel): the realm beyond's. */
export type Light = readonly [number, number, number];

export interface How {
  /** Which way (across the land, if nothing is said); 'title': out of the world altogether, into the title's water. */
  readonly way?: WayId | 'title';
  /** The gate that is walked into (its id), and the light of the realm beyond it. */
  readonly gate?: string;
  readonly light?: Light;
}

export interface Veil {
  /** The world comes apart; resolves once nothing of it stands and that has been shown. `words`: where we are bound; `seconds`: how long it takes (else its way's own); `line`: said under the words (else the next lore line: loreLine.ts). */
  cover(words?: string, seconds?: number, line?: string, how?: How): Promise<void>;
  /** The other place comes together about the lantern; resolves once it is whole. */
  lift(): Promise<void>;
  /** Nothing stands from now on (a world that is only being made), or it is said where that is. */
  darken(words?: string): void;
  /** Something else hides it by now, and will until it is asked for again (a new game's opening): nothing of it is drawn. */
  hidden(): void;
  /** Every one of the seventy stands, once the other place is made: what the water shows has come to its end (waited for, but not for ever). */
  settled(): Promise<unknown>;
  /** So much of the other place is made (0..1): it never draws back until the next cover. */
  progress(share: number): void;
  readonly fill: number;
  /** Nothing of the world is to be seen: its frames need not be drawn. */
  readonly covered: boolean;
  /** Any of it is going on. */
  readonly active: boolean;
  /** The world is alone on the screen: the HUD keeps out of it from the moment it begins to come apart until most of it stands again. */
  readonly bare: boolean;
  /** Whoever walked into a gate is still on their way to where they will stand on its far side, seen in the water: the world has them, and their player with it, once they are there. */
  readonly landing: boolean;
  /** A line said in the dark is still to be read, and stands low over the world: what the HUD would say there waits (ui/veilWords.ts). */
  readonly says: boolean;
  /** What it is drawn over, once there is a world (main.ts). */
  sees(sight: Sight): void;
  /** What is heard of it, once there is a world to be heard (main.ts). */
  hears(ear: JourneyEar): void;
  /** Before each frame of the world is drawn. `aside`: a menu or a talk stands over the world, and a line still to be read is not to be read through it. */
  frame(now: number, aside?: boolean): void;
}

/** The longest step (s) a frame may take it on, so that one that came late does not skip what is to be seen; and the ms of a phase after which it goes by the clock, however slow the machine. */
const STEP = 1 / 12;
const MOST = 4000;
/** A journey begun while the world is still coming together hurries that, so many times as fast. */
const HURRY = 3;
/** Seconds after whoever walked in is there that all of them is seen in the world (shaders/passage.ts `uLands`), and the water lets go of them. */
const GIVEN = 0.06;
/** The share of its coming together after which the HUD comes back. */
const BARE = 0.62;
/** ms that the last of the seventy may take, once the other place is made. */
const PATIENCE = 1200;
/** Where the sky opens: a share of the picture from its bottom left, and how far it may lie from there. */
const EYE = [0.5, 0.74] as const;
const STRAYS = [0.13, 0.04] as const;
/** A gate's window that has not been drawn yet. */
const ASLEEP: Pane = { time: 0, turn: 0, wake: 0, flare: 0, touch: 0, seen: 0, body: [0, 1, 0] };
/** Nothing of the world stands. */
const NOTHING: Stand = { look: CLOSES.travel, go: 1, at: 99, long: 1, heart: { x: 0, y: 0, z: 0 }, eye: EYE, seed: 1 };

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** `deep`: the water under the world, made when it is first needed; `words`: what is said over it. */
export function createVeil(deep: () => Deep = theDeep, words: VeilWords = createVeilWords((name, line) => deep().place(name, line))): Veil {
  let state: 'whole' | 'closing' | 'back' | 'shut' | 'opening' = 'whole';
  let sight: Sight | null = null;
  let ear: JourneyEar | null = null;
  let how: How = {};
  let [at, long, began, last] = [0, 1, 0, 0]; // seconds into what is going on, how long it takes, and when it began and was last drawn (performance.now())
  let look: PassageLook = CLOSES.travel;
  let gate: GateSeen | null = null;
  let walks: 'nobody' | 'there' | 'given' = 'nobody'; // who walked into it is seen to walk on in the water; and the world has them again
  let heart: Spot = NOTHING.heart;
  let eye: readonly [number, number] = EYE;
  let seed = 1;
  let gone = false; // nothing of the world stood in the last frame
  let frames = 0; // drawn since the other place was asked for
  let next: (() => void) | null = null; // a journey begun while the world was still coming together
  let settle = (): void => undefined;
  let fill = 0;

  const go = (to: typeof state): void => {
    [state, at, gone, frames] = [to, 0, false, 0];
    began = last = performance.now();
  };
  const show = (stand: Stand | null): void => {
    if (sight) sight.passage.stand = stand;
  };
  const done = (): void => {
    const was = settle;
    settle = () => undefined;
    was();
  };
  const asked = (): Promise<void> => {
    done(); // (whoever waited for what was going on before)
    return new Promise((resolve) => (settle = resolve));
  };
  const way = (): WayId | 'title' => how.way ?? 'travel';
  const under = (p: PassageLook): PassageLook => (sight?.roofed() ? underRoof(p) : p);
  /** Seconds from its beginning until nothing of the world is seen to stand. */
  const goes = (): number => long + (reducedMotion() ? 0 : LAST_FLIGHT * look.life);

  function close(seconds: number | undefined, by: How): void {
    how = by;
    const w = way();
    gate = by.gate ? (sight?.gate(by.gate) ?? null) : null;
    walks = 'nobody';
    look = under(CLOSES[w === 'title' ? 'travel' : w]);
    long = Math.max(0.1, seconds ?? CLOSES_IN[w]);
    heart = gate?.heart ?? sight?.flame() ?? NOTHING.heart;
    seed = 1 + Math.floor(Math.random() * 1e6);
    eye = [EYE[0] + (Math.random() * 2 - 1) * STRAYS[0], EYE[1] + (Math.random() * 2 - 1) * STRAYS[1]];
    const p = sight?.seen(heart) ?? { x: 0.5, y: 0.6 };
    deep().begin({
      way: w === 'gate' && !gate ? 'travel' : w,
      eye: [eye[0] - 0.5, eye[1] - 0.5],
      flame: [p.x, p.y],
      gate: gate ? { corners: gate.opening.corners, eye: gate.eye(), pane: gate.pane() ?? ASLEEP } : undefined,
      light: by.light,
      stress: sight?.stress() ?? 0,
      lull: LULL[w],
    });
    if (gate) {
      deep().gate(gate.opening, gate.lit, gate.land);
      deep().treads((foot, far) => ear?.steps(foot, far));
    }
    fill = 0;
    go('closing');
    ear?.closes(w, goes());
  }

  /** What stands `t` seconds into the coming apart. */
  const apart = (t: number): Stand => {
    if (gate) { // (it is walked into: how it is seen changes from frame to frame, and the water has it as the world does)
      const middle = sight?.seen(heart);
      if (middle) eye = [middle.x, 1 - middle.y];
      const who = gate.walks();
      if (who) walks = 'there';
      deep().mouth(gate.eye(), gate.pane(), who);
    }
    if (way() === 'fall') { // (it closes on one who falls, and the water has the lantern where the world has it)
      heart = sight?.flame() ?? heart;
      const p = sight?.seen(heart);
      if (p) deep().burns([p.x, p.y]);
    }
    return { look, go: 1, at: t, long, heart, eye, light: how.light, pane: gate?.faces, who: way() === 'death' ? null : sight?.who(), seed, calm: reducedMotion() }; // (who has fallen goes as the ground does they lie on)
  };

  function closing(dt: number): void {
    const w = way();
    const named = w === 'title' ? 0 : long + LULL[w] + NAME_AFTER[w];
    if (gone) { // that has been shown
      state = 'shut';
      if (at < named) words.come(named - at); // (the last flight was over sooner than that)
      return done();
    }
    const before = at;
    at += dt;
    if (w !== 'title') {
      const past = (t: number): boolean => before < t && at >= t;
      if (past(long - LIGHTS_BEFORE)) deep().stir();
      if (past(long)) {
        deep().shut();
        deep().kindle(fill);
      }
      if (past(named)) words.come();
    }
    gone = at >= goes();
    show(gone ? NOTHING : apart(at));
    ear?.sinks(Math.min(1, at / goes()));
    if (gone) ear?.shuts(); // (now, and not once it has been shown: the making of the other place may hold the page then)
  }

  function back(dt: number): void {
    at -= dt * TURNS_BACK;
    ear?.sinks(Math.max(0, at / goes()));
    if (at > 0) return show(apart(at));
    whole();
  }

  function opening(dt: number): void {
    if (++frames === 1) return show(NOTHING); // (the first frame of the other place may be long in coming: nothing is seen to wait for it; and a scene that begins with it has the camera from the next one on)
    if (frames === 2) {
      heart = { ...(sight?.flame() ?? NOTHING.heart) };
      look = under(gate ? OPENS_BEYOND : OPENS);
      const p = sight?.seen(heart);
      deep().lift([p?.x ?? 0.5, p?.y ?? 0.6]);
      ear?.opens(way());
    } else at += dt * (next ? HURRY : 1);
    if (gate) deep().mouth(gate.beyond()); // (we go through it, and come to rest where the world is seen from: that may be walking on already)
    const t = at - OPENS_AFTER[way()];
    const lands = walks === 'nobody' ? undefined : LANDS - OPENS_AFTER[way()];
    if (walks === 'there' && at > LANDS + GIVEN) { // (the frame before this one showed them in the world)
      walks = 'given';
      deep().given();
    }
    if (way() !== 'title') ear?.sinks(1 - Math.min(1, Math.max(0, t / OPENS_IN))); // (out of the title's water the world is heard from its first moment: it was never under)
    if (t <= 0) return show(NOTHING);
    if (t < OPENS_IN + look.heat) return show({ look, go: -1, at: t, long: OPENS_IN, heart, eye, light: how.light, who: sight?.who(), lands, seed, calm: reducedMotion() });
    whole();
  }

  function whole(): void {
    state = 'whole';
    show(null);
    deep().rest();
    ear?.sinks(0);
    ear?.whole();
    const then = next;
    next = null;
    if (then) return then();
    done();
  }

  return {
    cover(name = '', seconds, line, by = {}) {
      words.say(name, line);
      const covered = asked();
      if (state === 'shut') done();
      else if (state === 'opening') next = () => close(seconds, by);
      else if (state === 'closing' || state === 'back') { // (it goes on, with what is said now)
        if (state === 'back') ear?.closes(way(), Math.max(0, goes() - at));
        state = 'closing';
      } else close(seconds, by);
      return covered;
    },
    lift() {
      if (state === 'whole') return Promise.resolve();
      const lifted = asked();
      words.go();
      if (state === 'closing' && !gone) {
        state = 'back';
        ear?.turns();
      } else if (state === 'shut' || state === 'closing') go('opening');
      return lifted;
    },
    darken(name = '') {
      if (state !== 'shut') fill = 0;
      done();
      next = null;
      state = 'shut';
      show(NOTHING);
      [how, gate] = [{ way: 'title' }, null];
      if (!deep().awake) {
        deep().begin({ way: 'title', eye: [0, 0], flame: [0.5, 0.5], stress: 0, down: true }, true);
        deep().shut();
        deep().kindle(fill);
      }
      words.say(name);
      words.come();
    },
    hidden: () => deep().rest(),
    settled: () => Promise.race([deep().again(), wait(PATIENCE)]),
    progress(share) {
      fill = Math.max(fill, Math.min(1, share));
      if (deep().awake) deep().kindle(fill);
    },
    get fill() {
      return fill;
    },
    get covered() {
      return state === 'shut';
    },
    get active() {
      return state !== 'whole';
    },
    get landing() {
      return state === 'opening' && walks !== 'nobody' && at < LANDS;
    },
    get says() {
      return words.stays;
    },
    get bare() {
      return state === 'closing' || state === 'shut' || (state === 'opening' && at - OPENS_AFTER[way()] < OPENS_IN * BARE);
    },
    sees(to) {
      sight = to;
      if (state === 'shut') show(NOTHING);
    },
    hears: (it) => void (ear = it),
    frame(now, aside = false) {
      words.hide(aside);
      const real = Math.max(0, now - last) / 1000;
      last = now;
      const dt = now - began > MOST ? real : Math.min(STEP, real);
      if (state === 'closing') closing(dt);
      else if (state === 'back') back(dt);
      else if (state === 'opening') opening(dt);
    },
  };
}

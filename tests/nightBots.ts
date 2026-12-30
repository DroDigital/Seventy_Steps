/**
 * Players on the North Wharf in Zadok Allen's night (docs/IN_YOUR_CARE.md 4.3 and 5, numbers 2, 4, 8 and 9): they go to him, speak with whoever stands at the
 * shore end and send him away, and then watch as well as they can. Four manners, as everywhere (careBots.ts): one who stares, one who only
 * strikes, one who has just learnt it, one who can. They bring what one has at that point of the journey (bandRuns.ts), and the second at the
 * screen, if there is one, plays by the same rules.
 */

import type { Entity } from '../src/core/ecs';
import { clamp, distXZ, wrapAngle, yawOf, type XZ } from '../src/core/geom';
import { emptyInput, type InputFrame } from '../src/core/input';
import { createRng } from '../src/core/rng';
import { CARE } from '../src/data/care';
import { answer, openAsks } from '../src/systems/answers';
import { beginCare, careAction } from '../src/systems/care';
import { comers } from '../src/systems/careFoes';
import { nightNow, type Hour } from '../src/systems/careNight';
import { teleport } from '../src/systems/checkpoints';
import { talk } from '../src/systems/npcs';
import type { Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { createWorldGame, stepGame } from '../src/systems/game';
import { applyLevels } from '../src/systems/levels';
import { toward, type Manner } from './careBots';
import { handOf, PERSONAS, type Kit } from './personas';
import { ringKit } from './foeRuns';

const HAND = { strikes: PERSONAS.masher, learns: PERSONAS.learner, masters: PERSONAS.adept } as const;
const POST: XZ = { x: 1040.6, z: 857.6 }; // where he watches: between the planks and the sleeper

export interface NightRun {
  manner: Manner;
  seed: number;
  mate?: boolean; // with a second at the screen
  kit?: Kit;
  limit?: number; // seconds
  reply?: 'drunk' | 'asleep' | 'the_water';
  each?: (g: Game, frame: number) => void;
}

export interface NightWent {
  end: 'kept' | 'lost' | 'gave' | 'died' | 'open';
  hour: Hour | undefined;
  seconds: number;
  minutes: number; // how often it came to that
  hands: number; // times they had their hands on him
  woken: number;
  struck: number; // blows he took
  doses: number;
  left: number; // the share of his health at the end
  trail: string[];
}

function equip(g: Game, kit: Kit): void {
  Object.assign(g.player.levels, kit.levels);
  applyLevels(g);
  g.player.reinforced[g.player.weapon] = kit.reinforced;
  g.player.reagent = g.player.reagentMax = kit.doses;
  g.player.rounds = 24;
  const h = g.ecs.c.health.get(g.player.id)!;
  h.hp = h.max;
}

/** The wharf by night with him in one's care, and the investigator coming along the planks. */
export function wharf(seed = 1, kit: Kit = ringKit(1)): Game {
  const g = createWorldGame();
  g.rng = createRng(seed * 104729 + 5);
  g.luck = createRng(seed * 15485863 + 11);
  g.overworld!.met.add('zadok');
  equip(g, kit);
  if (!beginCare(g, 'zadok')) throw new Error('he is in nobody\'s care');
  for (let i = 0; i < 40; i++) stepGame(g, emptyInput()); // (he goes there by himself)
  teleport(g, { x: 1030, z: 858, yaw: Math.PI / 2 });
  g.camera.yaw = g.camera.prevYaw = Math.PI / 2;
  g.player.peace = null;
  for (let i = 0; i < 40; i++) stepGame(g, emptyInput());
  return g;
}

export function playNight(run: NightRun): NightWent {
  const g = wharf(run.seed, run.kit);
  if (run.mate) joinCompanion(g);
  return playOn(g, run);
}

/** The night played on from where it is, to its end. */
export function playOn(g: Game, run: NightRun): NightWent {
  const hand = nightPlayer(g, run);
  while (hand.step());
  return hand.went();
}

/** Whoever plays it, a step of the world at a time (tools/care_shots.mjs photographs them in between): `step` is false when it is over. */
export function nightPlayer(g: Game, run: NightRun): { step(): boolean; went(): NightWent } {
  const c = g.ecs.c;
  const out: NightWent = { end: 'open', hour: undefined, seconds: 0, minutes: 0, hands: 0, woken: 0, struck: 0, doses: 0, left: 0, trail: [] };
  const said = (what: string): void => void out.trail.push(`${(frame / 60).toFixed(0)} ${what}`);
  const fights = run.manner === 'stares' ? null : handOf(HAND[run.manner], createRng(run.seed * 7919 + 31));
  const second = run.manner === 'stares' ? null : handOf(HAND[run.manner], createRng(run.seed * 7919 + 77));
  let frame = 0;
  let held = false;
  let hour: Hour | undefined;
  g.events.on('Hit', (e) => void (e.target === g.player.id && e.damage > 0 && out.struck++));
  g.events.on('Care', ({ change }) => {
    if (change === 'minute') out.minutes++;
    if (change === 'trouble') out.hands++;
    if (['minute', 'held', 'half', 'late', 'kept', 'lost', 'gave', 'wakes', 'fell', 'sleeps'].includes(change)) said(change);
  });
  g.events.on('Died', ({ entity }) => void (entity === g.player.id && ((out.end = 'died'), said(`he falls${JSON.stringify(c.transform.get(g.player.id)!.pos)}`))));

  const near = (who: Entity): Entity[] => {
    const at = c.transform.get(who)!.pos;
    return [...c.brain].filter(([id, br]) => br.state === 'engage' && !c.dead.has(id) && c.combatant.get(id)?.faction === 'enemy' && distXZ(c.transform.get(id)!.pos, at) < 12 && c.transform.get(id)!.pos.y > -0.5).map(([id]) => id);
  };
  const look = (want: number): number => clamp(-wrapAngle(want - g.camera.yaw), -2.6 / 60, 2.6 / 60);
  const goTo = (who: Entity, to: XZ, reach: number): InputFrame => {
    const me = c.transform.get(who)!.pos;
    if (distXZ(me, to) <= reach) return emptyInput();
    return { ...emptyInput(), ...toward(g, to.x - me.x, to.z - me.z), ...(who === g.player.id && { lookX: look(yawOf(to.x - me.x, to.z - me.z)) }) };
  };
  const press = (f: InputFrame): InputFrame => {
    [f.pressed.interact, f.held.interact] = [!held, true];
    held = true;
    return f;
  };

  const hostStep = (): InputFrame => {
    const care = g.care!;
    const n = nightNow(g)!;
    const him = c.transform.get(care.e)!.pos;
    const me = c.transform.get(g.player.id)!.pos;
    if (care.asleep) {
      if (distXZ(me, him) > 1.6) return goTo(g.player.id, him, 1.5);
      const f = { ...emptyInput(), lookX: look(yawOf(him.x - me.x, him.z - me.z)) };
      return careAction(g) && frame % 20 === 0 ? press(f) : ((held = false), Object.assign(f, frame % 3 ? {} : toward(g, him.x - me.x, him.z - me.z, 0.2)));
    }
    const foes = fights ? near(g.player.id) : [];
    if (foes.length) {
      const f = fights!(g, foes, frame);
      [f.pressed.interact, f.held.interact] = [false, false];
      return f;
    }
    if (fights && (care.trouble > 0 || care.minute !== null)) {
      if (distXZ(me, him) > CARE.handReach * 0.8) return goTo(g.player.id, him, 0.5);
      return press(emptyInput());
    }
    held = false;
    const man = n.civil?.does === 'stands' ? c.transform.get(n.civil.e)!.pos : undefined;
    if (man) {
      if (distXZ(me, man) > 1.8) return goTo(g.player.id, man, 1.5);
      if (c.npc.has(n.civil!.e)) speak(g, run.reply ?? 'asleep');
      return emptyInput();
    }
    return goTo(g.player.id, POST, 0.6);
  };

  const mateStep = (): InputFrame => {
    const id = g.coop!.seat.id;
    const foes = second ? near(id) : [];
    if (!foes.length) return goTo(id, { x: POST.x + 1, z: POST.z + 1 }, 0.8);
    const yaw = g.camera.yaw;
    const [me, foe] = [c.transform.get(id)!.pos, foes.map((e) => c.transform.get(e)!.pos).reduce((a, b) => (distXZ(a, c.transform.get(id)!.pos) < distXZ(b, c.transform.get(id)!.pos) ? a : b))];
    const f = { ...emptyInput(), ...toward(g, foe.x - me.x, foe.z - me.z, distXZ(me, foe) > 1.6 ? 1 : 0.1) };
    f.pressed.light = distXZ(me, foe) < 2.4 && frame % 14 === 0; // (the second only strikes)
    g.camera.yaw = yaw;
    return f;
  };

  const last = Math.round((run.limit ?? 600) * 60);
  return {
    step() {
      if (frame >= last) return false;
      run.each?.(g, frame);
      const care = g.care;
      if (!care || care.over || out.end === 'died') return false;
      const n = nightNow(g)!;
      if (n.hour !== hour) {
        hour = n.hour;
        said(`${hour}${out.left ? '' : ` (${[...comers(g).values()].length})`}`);
      }
      out.woken = n.woken;
      if (g.coop) g.coop.input = mateStep();
      stepGame(g, hostStep());
      frame++;
      return true;
    },
    went() {
      const care = g.care;
      if (out.end !== 'died' && care?.over) out.end = care.over;
      const h = c.health.get(g.player.id)!;
      return Object.assign(out, { hour, seconds: frame / 60, doses: g.player.reagentMax - g.player.reagent, left: Math.max(0, h.hp / h.max) });
    },
  };
}

/** The word with the man at the shore end of the planks. */
export function speak(g: Game, reply: 'drunk' | 'asleep' | 'the_water'): void {
  talk(g, 'civil_man');
  const row = openAsks(g, 'civil_man').rows.find((r) => r.id === reply);
  if (!row) throw new Error(`he cannot be told: ${reply}`);
  answer(g, 'civil_man', row);
  g.player.listening = null;
}

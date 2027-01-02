/**
 * How solid a great adversary is to the investigator (docs/BOSS_SOLID.md), measured: a walker who presses into it from sixteen sides while it goes
 * through every one of its blows, one who stands still at its skin, one who walks away from it, and a bot that fights it. The measure is its own:
 * how deep he stands in a part is found by trying every place along the part, not asked of the code that keeps him out (systems/solid.ts).
 * tools/solid.mjs prints it; tests/bossSolid.test.ts holds some of it.
 */

import type { Entity } from '../src/core/ecs';
import { emptyInput, type InputFrame } from '../src/core/input';
import { PLAYER } from '../src/data/tuning';
import { SOLID } from '../src/data/solidTuning';
import { ENTITIES, type Variant } from '../src/data/registry';
import { moveDef, startMove } from '../src/systems/actions';
import type { Game } from '../src/systems/components';
import { resolveCreature } from '../src/systems/creatures';
import { stepGame } from '../src/systems/game';
import { hurtShape, shapeOf } from '../src/systems/hurtParts';
import { holdAsDrawn } from '../src/systems/drawnPose';
import { solidParts } from '../src/systems/solidPose';
import { asDrawn, picturesOf } from './asDrawn';
import { bossGame, engage } from './bossHelpers';
import { driveBot } from './botHelpers';
import { drawnBody, type Drawn } from './drawnBody';

export const SIDES = 16;
const STEP = PLAYER.walkSpeed / 60;
const DEEP = 0.1; // metres within a part that is seen as within it: his capsule is that much broader than he is drawn

/** Every fight there is: each horror, in the form it is met in, and in the one it takes on under way. */
export const FIGHTS: readonly { key: string; id: string; variant?: Variant }[] = ENTITIES.flatMap((d) => [
  ...(d.bossScript ? [{ key: d.id, id: d.id }] : d.bossVariant ? [{ key: `${d.id}#boss`, id: d.id, variant: 'boss' as const }] : []),
  ...(d.eldritchVariant && resolveCreature(d.id, 'eldritch')?.bossScript ? [{ key: `${d.id}#eldritch`, id: d.id, variant: 'eldritch' as const }] : []),
]);

/** How deep one standing at (x, y, z) is in the capsule at `o`: metres his own upright one overlaps it, the shortest way; none if he is clear. */
export function depthIn(c: Float32Array, o: number, x: number, y: number, z: number, r: number = PLAYER.radius, h: number = PLAYER.height): number {
  const near = c[o + 6] + r;
  const [lo, hi] = [y + r, y + h - r];
  const [ay, by] = [c[o + 1], c[o + 4]];
  if (Math.max(ay, by) < lo - near || Math.min(ay, by) > hi + near) return 0;
  const [cx, cz] = [Math.max(Math.min(c[o], c[o + 3]) - x, x - Math.max(c[o], c[o + 3]), 0), Math.max(Math.min(c[o + 2], c[o + 5]) - z, z - Math.max(c[o + 2], c[o + 5]), 0)];
  if (cx * cx + cz * cz >= near * near) return 0;
  let best = 0;
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const py = ay + (by - ay) * t;
    const off = py < lo ? lo - py : py > hi ? py - hi : 0;
    best = Math.max(best, near - Math.hypot(c[o] + (c[o + 3] - c[o]) * t - x, off, c[o + 2] + (c[o + 5] - c[o + 2]) * t - z));
  }
  return best;
}

/** How deep he stands in the deepest of `n` capsules, and which. */
export function deepest(caps: Float32Array, n: number, at: { x: number; y: number; z: number }): { deep: number; which: number } {
  let [deep, which] = [0, -1];
  for (let i = 0; i < n; i++) {
    const d = depthIn(caps, i * 7, at.x, at.y, at.z);
    if (d > deep) [deep, which] = [d, i];
  }
  return { deep, which };
}

/** Where a row of measures lies: how often past `DEEP`, how deep at the most, and in what. */
export interface Within { frames: number; within: number; deep: number; mean: number; part: string }
const within = (): Within => ({ frames: 0, within: 0, deep: 0, mean: 0, part: '' });
function note(w: Within, deep: number, part: string): void {
  w.frames++;
  if (deep > DEEP) w.within++;
  w.mean += deep;
  if (deep > w.deep) [w.deep, w.part] = [deep, part];
}

export interface Solid {
  key: string;
  press: Within; // one who presses into it, against the parts its blows are judged by
  drawn: Within; // the same against the body as it is drawn, from three of the sides
  walks: Within; // one who stands while it walks up to him and round him, against the body as it is drawn
  pushed: number; // metres: the most he was moved in one frame by it, as he stood still
  jerk: number; // and the most that changed from one frame to the next
  stuck: number; // frames: the longest he pressed to be gone and got nowhere
  inside: number; // the share of the places among its parts from which he could not walk out within four seconds
  blows: Record<string, string>; // of each blow, how many it struck of eight that stood about its front, at its skin or as near as it makes that blow at
  bot: Within & { dealt: number; taken: number; most: number }; // a bot's fight of forty seconds: against the parts, and the most it was moved in one frame past its own step
}

/** The horror alone in the clear, still but for what it is told, the investigator past harm. Its parts are where they are drawn, as in the game with its models (`bare`: by its clips alone, as in the bots' fights). */
export function set(id: string, variant?: Variant, bare = false): { g: Game; boss: Entity } {
  const b = bossGame(id, variant, 40);
  const { g, boss } = b;
  if (!bare) asDrawn(g);
  g.world.colliders = [];
  for (const [e, m] of [...g.ecs.c.model]) if (m === 'dummy') g.ecs.despawn(e);
  const arena = g.ecs.c.fight.get(boss)?.arena;
  if (arena) arena.radius = Math.max(arena.radius, 120);
  g.world.contain = () => undefined;
  engage(b);
  return { g, boss };
}

/** Nothing of its fight but the body: no harm, no stagger, no gaze, no dark, none of its servants, and it stands where it is put. */
export function hush(g: Game, boss: Entity, still = true): void {
  const c = g.ecs.c;
  const [hp, po] = [c.health.get(g.player.id)!, c.poise.get(g.player.id)!];
  hp.hp = hp.max = 1e9;
  po.value = po.max = 1e9;
  g.mind.sanity = 100;
  g.reality.gaze = g.reality.petrify = g.reality.stolen = g.reality.flood = 0;
  const br = c.brain.get(boss);
  if (br) br.cooldown = 1e6;
  if (br && still) br.speed = 0;
  for (const m of [...c.minion.keys(), ...c.hazard.keys(), ...c.phantom.keys()]) if (m !== boss) g.ecs.despawn(m);
}

/** From now on its body is drawn no further: every part of it stays where it stands at this moment, so that whoever is then found in one has walked into it. */
export function freeze(g: Game, boss: Entity): void {
  const pose = picturesOf(g).step(boss)?.slice() ?? null;
  holdAsDrawn(g, { step: (e) => (e === boss ? pose : null) });
  g.ecs.c.body.get(boss)!.post = g.ecs.c.transform.get(boss)!.yaw; // (nor does it turn)
}

/** Turns the lens so that forward goes along (x, z). */
export function ahead(g: Game, x: number, z: number): InputFrame {
  g.camera.yaw = g.camera.prevYaw = Math.atan2(x, z);
  const f = emptyInput();
  f.moveY = 1;
  return f;
}

/** Puts him down at `d` metres and `a` radians off its front, his moves done. */
export function put(g: Game, boss: Entity, a: number, d: number): void {
  const [tr, me] = [g.ecs.c.transform.get(boss)!, g.ecs.c.transform.get(g.player.id)!];
  const yaw = tr.yaw + a;
  me.pos = { x: tr.pos.x + Math.sin(yaw) * d, y: 0, z: tr.pos.z + Math.cos(yaw) * d };
  me.pos.y = g.world.ground(me.pos.x, me.pos.z);
  me.prev = { ...me.pos };
  g.ecs.c.shove.delete(g.player.id);
  Object.assign(g.ecs.c.actor.get(g.player.id)!, { move: null, frame: 0, hitstop: 0, frozen: false });
}

/** Metres from its middle at which one who comes in along `a` first meets it as it stands now: its skin there, or its circle. */
export function skinAt(g: Game, boss: Entity, a: number, circle = false): number {
  const c = g.ecs.c;
  const [tr, b] = [c.transform.get(boss)!, c.body.get(boss)!];
  const s = shapeOf(b);
  const p = solidParts(g, boss);
  if (!s || !p || circle) return b.radius + PLAYER.radius;
  const [sin, cos] = [Math.sin(tr.yaw + a), Math.cos(tr.yaw + a)];
  for (let d = s.reach * (b.height / s.height) + 1; d > 0; d -= 0.05) {
    if (deepest(p.caps, p.n, { x: tr.pos.x + sin * d, y: tr.pos.y, z: tr.pos.z + cos * d }).deep > 0) return d + 0.05;
  }
  return 0;
}

/** The blows it has of its own in every phase of its fight (2027-01-02: 133 of the later ones were in no measure), and what holds it: a stagger, its stance broken. */
export const actsOf = (g: Game, boss: Entity): string[] => {
  const moves = g.ecs.c.actor.get(boss)!.moves;
  const first = g.ecs.c.brain.get(boss)!.def.attacks.map((a) => a.move as string);
  const later = g.ecs.c.fight.get(boss)?.script.phases.flatMap((p) => p.attacks.map((a) => a.id as string)) ?? [];
  return [...new Set([...first, ...later, 'stagger'])].filter((m) => moves[m]);
};

const nameOf = (g: Game, boss: Entity, which: number): string => {
  const s = shapeOf(g.ecs.c.body.get(boss));
  return s && which >= 0 ? s.parts[s.part[which]] : '';
};

/** Runs `each` for as long as `move` and all it runs into last (or `least` frames), and `after` frames more. */
export function through(g: Game, boss: Entity, move: string | null, least: number, after: number, each: (f: number) => void): void {
  const a = g.ecs.c.actor.get(boss)!;
  if (move) startMove(a, move);
  else Object.assign(a, { move: null, frame: 0 });
  for (let f = 0, left = after; left > 0 && f < 900; f++) {
    if (f >= least && a.move === null) left--;
    each(f);
  }
}

export function measureSolid(key: string, quick = false): Solid {
  const { id, variant } = FIGHTS.find((f) => f.key === key)!;
  const out: Solid = { key, press: within(), drawn: within(), walks: within(), pushed: 0, jerk: 0, stuck: 0, inside: 0, blows: {}, bot: { ...within(), dealt: 0, taken: 0, most: 0 } };
  const { g, boss } = set(id, variant);
  const c = g.ecs.c;
  const me = c.transform.get(g.player.id)!;
  const him = c.transform.get(boss)!;
  const acts = [null, ...actsOf(g, boss)];
  const watch: Drawn = drawnBody(g, boss, id, variant);
  const from = { ...him.pos };
  const home = (): void => { // (not each time: what hangs from a body that is set down elsewhere flies after it)
    if (Math.hypot(him.pos.x - from.x, him.pos.z - from.z) < 25) return;
    him.pos = { ...from };
    him.prev = { ...from };
    c.shove.delete(boss);
    for (let f = 0; f < 60; f++) {
      hush(g, boss);
      stepGame(g, emptyInput());
      watch.step();
    }
  };
  const strikes = (): boolean => { // (what strikes him goes into him: that is its blow, not its body in his way)
    const a = c.actor.get(boss)!;
    const hit = moveDef(a)?.hit;
    return !!hit && a.frame >= hit.window[0] - SOLID.lead && a.frame < hit.window[1];
  };
  const sees = (w: Within): void => {
    const caps = watch.step();
    if (!caps || strikes()) return;
    const { deep, which } = deepest(caps, caps.length / 7, me.pos);
    note(w, deep, nameOf(g, boss, which));
  };

  // pressing in from every side, through every blow
  for (let side = 0; side < SIDES; side += quick ? 4 : 1) {
    const a = (side / SIDES) * Math.PI * 2;
    for (const act of acts) {
      hush(g, boss);
      home();
      Object.assign(c.actor.get(boss)!, { move: null, frame: 0 });
      put(g, boss, a, skinAt(g, boss, a) + 0.5);
      for (let f = 0; f < 12; f++) {
        stepGame(g, ahead(g, him.pos.x - me.pos.x, him.pos.z - me.pos.z));
        if (side % 5 === 0) watch.step();
      }
      through(g, boss, act, 40, 12, () => {
        hush(g, boss);
        stepGame(g, ahead(g, him.pos.x - me.pos.x, him.pos.z - me.pos.z));
        const p = solidParts(g, boss);
        const { deep, which } = p ? deepest(p.caps, p.n, me.pos) : { deep: 0, which: -1 };
        if (!strikes()) note(out.press, deep, nameOf(g, boss, which));
        if (side % 5 === 0) sees(out.drawn);
      });
    }
  }

  // standing at its skin: how he is moved, and whether he is struck
  for (const act of acts) {
    let struck = 0;
    for (let k = 0; k < 8; k++) {
      const a = ((k - 3.5) / 8) * Math.PI * (k % 2 ? 0.4 : 0.8);
      hush(g, boss);
      home();
      Object.assign(c.actor.get(boss)!, { move: null, frame: 0 });
      const skin = skinAt(g, boss, a);
      const from0 = c.brain.get(boss)!.def.attacks.find((x) => x.move === act)?.range[0] ?? 0;
      put(g, boss, a, Math.max(skin + 0.05, from0 > 0 ? from0 + 0.3 + Math.max(0, skin - c.body.get(boss)!.radius - PLAYER.radius) : 0)); // (a blow it makes only at one further off, at the nearest it makes it)
      let hit = false;
      const off = g.events.on('Hit', (e) => void (e.target === g.player.id && e.attacker === boss && (hit = true)));
      let was = 0;
      through(g, boss, act, 40, 12, () => {
        hush(g, boss);
        const shoved = c.shove.has(g.player.id);
        const [x, z] = [me.pos.x, me.pos.z];
        stepGame(g, emptyInput());
        const went = Math.hypot(me.pos.x - x, me.pos.z - z);
        const his = !shoved && !c.shove.has(g.player.id) && went < 3; // (a blow's throw is not the body's push)
        if (his) out.pushed = Math.max(out.pushed, went);
        if (his) out.jerk = Math.max(out.jerk, Math.abs(went - was));
        was = his ? went : 0;
      });
      if (typeof off === 'function') (off as () => void)();
      if (hit) struck++;
    }
    if (act && act !== 'stagger') out.blows[act] = `${struck}`;
  }

  // walking away: from wherever he may stand among its parts, as it stands and as it strikes
  const s = shapeOf(c.body.get(boss));
  const reach = s ? s.reach * (c.body.get(boss)!.height / s.height) : c.body.get(boss)!.radius;
  const spots = quick ? 6 : 16;
  let [held, tried] = [0, 0];
  for (let k = 0; k < spots; k++) {
    const act = acts[k % acts.length];
    hush(g, boss);
    home();
    Object.assign(c.actor.get(boss)!, { move: null, frame: 0 });
    const a = k * 2.399963;
    put(g, boss, a, Math.min(reach, 12) * Math.sqrt((k + 0.5) / spots));
    let [got, stuck, won] = [0, 0, false];
    let [x0, z0] = [me.pos.x, me.pos.z];
    through(g, boss, act, 240, 1, (f) => {
      hush(g, boss);
      if (won) return void stepGame(g, emptyInput());
      const turn = (Math.floor(f / 80) % 3) * 0.9 * (k % 2 ? 1 : -1); // he tries straight out first, then to one side, then further round
      const yaw = him.yaw + a + turn;
      const [x, z] = [me.pos.x, me.pos.z];
      stepGame(g, ahead(g, Math.sin(yaw), Math.cos(yaw)));
      const went = (me.pos.x - x) * Math.sin(yaw) + (me.pos.z - z) * Math.cos(yaw);
      stuck = went < STEP * 0.25 && f % 80 > 4 ? stuck + 1 : 0;
      if (!c.shove.has(g.player.id)) out.stuck = Math.max(out.stuck, stuck);
      got = Math.max(got, Math.hypot(me.pos.x - x0, me.pos.z - z0));
      if (Math.hypot(me.pos.x - him.pos.x, me.pos.z - him.pos.z) > reach + 0.5) won = true;
    });
    tried++;
    if (!won) held++;
  }
  out.inside = held / tried;

  // it walks up to him and about him, and he stands
  {
    const w = set(id, variant);
    const see = drawnBody(w.g, w.boss, id, variant);
    const mine = w.g.ecs.c.transform.get(w.g.player.id)!;
    for (let k = 0; k < 4; k++) {
      put(w.g, w.boss, k * 1.7, Math.min(reach, 12) + 3);
      const br = w.g.ecs.c.brain.get(w.boss);
      if (br && k === 1) br.def = { ...br.def, params: { ...br.def.params, range: [0, 0] } }; // (from now on it comes on, and does not stop at its own distance)
      for (let f = 0; f < 240; f++) {
        hush(w.g, w.boss, false);
        stepGame(w.g, emptyInput());
        const caps = see.step();
        if (!caps) continue;
        const { deep, which } = deepest(caps, caps.length / 7, mine.pos);
        note(out.walks, deep, nameOf(w.g, w.boss, which));
      }
    }
  }

  // and a bot's fight
  {
    const b = bossGame(id, variant, 7);
    asDrawn(b.g);
    b.g.world.colliders = [];
    for (const [e, m] of [...b.g.ecs.c.model]) if (m === 'dummy') b.g.ecs.despawn(e);
    const mine = b.g.ecs.c.transform.get(b.g.player.id)!;
    let frame = b.g.frame;
    let last = { ...mine.pos };
    Object.defineProperty(b.g, 'frame', { // (looked at as each step begins: what the last one left)
      get: () => frame,
      set: (v: number) => {
        frame = v;
        const p = solidParts(b.g, b.boss);
        const { deep, which } = p && !b.g.ecs.c.dead.has(b.boss) ? deepest(p.caps, p.n, mine.pos) : { deep: 0, which: -1 };
        if (b.g.ecs.c.actor.get(b.g.player.id)!.move !== 'death') note(out.bot, deep, nameOf(b.g, b.boss, which)); // (what stands over him as he lies dead does not go through him)
        const own = b.g.ecs.c.actor.get(b.g.player.id)!.move !== null || b.g.ecs.c.shove.has(b.g.player.id);
        const went = Math.hypot(mine.pos.x - last.x, mine.pos.z - last.z);
        if (!own && went < 3) out.bot.most = Math.max(out.bot.most, went - PLAYER.sprintSpeed / 60);
        last = { ...mine.pos };
      },
    });
    const r = driveBot(b.g, b.boss, quick ? 900 : 2400, false, { skill: 0.6, levels: { vigour: 10, endurance: 10, might: 10 }, floor: true });
    [out.bot.dealt, out.bot.taken] = [r.dealt, r.taken];
  }
  return out;
}

/** Whether a horror has parts to be met at (one with none is met at its circle). */
export const hasParts = (asset: string | undefined): boolean => hurtShape(asset) !== null;

/**
 * Walks through the running game, by seed, for the weighing of both roads (docs/OUTSIDENESS.md 8.8; docs/REBALANCE.md): along a road in the open, along a street, and through a cave, by the
 * learner of the bands (personas.ts), who fights what comes at him, drinks as he does, and gets up again at the Elder Sign when he falls. What is counted is what a walk costs and what
 * it brings: doses, falls, Echoes. He goes to points along the way; where he is held up for some seconds he is set on at the next, for it is not his way-finding that is measured.
 */

import { distXZ, yawOf, type XZ } from '../src/core/geom';
import { emptyInput, type InputFrame } from '../src/core/input';
import { createRng } from '../src/core/rng';
import type { Stage } from '../src/data/asks/types';
import type { Standing } from '../src/data/standing';
import { restMends } from '../src/systems/bothRoads';
import { caseHolds } from '../src/systems/coatDose';
import { teleport } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { createWorldGame, stepGame } from '../src/systems/game';
import { applyLevels } from '../src/systems/levels';
import { setStage } from '../src/systems/outsideLever';
import { setSanity } from '../src/systems/sanity';
import { setStanding } from '../src/systems/standingLever';
import { worldLayout } from '../src/world/placements';
import { regionPlan } from '../src/world/regionPlan';
import { realmAt } from '../src/world/worldMap';
import { bosses, kitAt } from './bandRuns';
import { handOf, PERSONAS, type PersonaId, type Road } from './personas';

export type WalkId = 'road' | 'street' | 'cave';
export interface Walked {
  doses: number;
  falls: number;
  echoes: number; // in the purse at the end, of those he set out with and those he earned
  seconds: number;
  met: number; // foes that had begun on him
}

const LONG = 200; // metres of a way in the open
const MOST = 150; // seconds of a walk
const BOUT = 30; // seconds of one fight, after which he leaves it and goes on (one that cannot get at him, or he at it)
const HELD = 7; // seconds without getting nearer, and he is set on
const PURSE = 400; // Echoes he sets out with

/** Points every few metres along a line. */
function along(pts: readonly XZ[], each = 5, most = LONG): XZ[] {
  const out: XZ[] = [];
  let gone = 0;
  for (let i = 1; i < pts.length && gone < most; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const long = distXZ(a, b);
    for (let t = 0; t < long && gone + t < most; t += each) out.push({ x: a.x + ((b.x - a.x) * t) / long, z: a.z + ((b.z - a.z) * t) / long });
    gone += long;
  }
  return out;
}

/** The ways that are walked: a country road, a town's street, and a cave from its door to its farthest room before any horror's. */
export function wayOf(id: WalkId): { sign: string; region: string; pts: XZ[] } {
  const w = worldLayout();
  if (id === 'cave') {
    const d = w.dungeons.find((x) => x.layout.region === 'arkham' && x.layout.rooms.length > 6) ?? w.dungeons[0]!;
    const pts: XZ[] = [d.layout.rooms[0]!];
    const seen = new Set([d.layout.rooms[0]!]);
    for (const door of d.layout.doors) {
      if (!door.b || door.hidden || door.link || !seen.has(door.a) || (door.b as { boss?: string }).boss) continue;
      seen.add(door.b);
      pts.push(door.a, door, door.b);
    }
    return { sign: nearest(pts[0]!), region: d.layout.region, pts };
  }
  const region = id === 'road' ? 'dunwich' : 'innsmouth';
  const sign = w.signs.find((s) => s.region === region)!;
  const roads = regionPlan(realmAt(sign.x, sign.z)!).roads.filter((r) => r.street === (id === 'street'));
  const long = (r: { pts: XZ[] }): number => r.pts.slice(1).reduce((n, p, i) => n + distXZ(p, r.pts[i]!), 0);
  const road = [...roads].sort((a, b) => long(b) - long(a))[0]!;
  return { sign: nearest(road.pts[0]!), region, pts: along(road.pts) };
}
const nearest = (p: XZ): string => [...worldLayout().signs].sort((a, b) => distXZ(a, p) - distXZ(b, p))[0]!.id;

/** Puts him on a road of the two, all else the same: as many lands are behind him on either, or on none. */
export function onRoad(g: Game, { way, step }: Road): void {
  setStanding(g, 5);
  if (way === 'midst') setStanding(g, step as Standing);
  else setStanding(g, 0), setStage(g, (way === 'limbs' ? step : 0) as Stage);
}

export function walk(id: WalkId, seed: number, road: Road, who: PersonaId = 'learner'): Walked {
  const { sign, region, pts } = wayOf(id);
  const g = createWorldGame({ seed: 7 + seed });
  const c = g.ecs.c;
  const met = new Set<number>();
  const out: Walked = { doses: 0, falls: 0, echoes: 0, seconds: 0, met: 0 };
  onRoad(g, road);
  const kit = kitAt(bosses().find((b) => b.id === (region === 'arkham' ? 'keziah_mason' : region === 'dunwich' ? 'wilbur_whateley' : 'father_dagon'))!, 'short'); // (with half of what the land's first horror is met with: whoever has all of it loses nothing on a road)
  Object.assign(g.player.levels, kit.levels);
  applyLevels(g);
  g.player.reinforced[g.player.weapon] = kit.reinforced;
  g.player.reagentMax = kit.doses;
  g.player.reagent = caseHolds(g);
  setSanity(g, restMends(g));
  const body = c.health.get(g.player.id)!;
  body.hp = body.max;
  g.player.echoes = PURSE;
  const s = worldLayout().signs.find((x) => x.id === sign)!;
  g.overworld!.sign = s.id;
  g.player.checkpoint = { ...s.rest };
  teleport(g, { x: pts[0]!.x, z: pts[0]!.z, yaw: yawOf(pts[1]!.x - pts[0]!.x, pts[1]!.z - pts[0]!.z) });
  g.player.peace = null;
  g.rng = createRng(seed * 104729 + 5);
  g.luck = createRng(seed * 15485863 + 11);
  const hand = handOf(PERSONAS[who], createRng(seed * 7919 + 77));
  g.events.on('Healed', ({ entity }) => void (entity === g.player.id && out.doses++));
  g.events.on('Respawned', () => {
    out.falls++;
    at = 0;
    teleport(g, { x: pts[0]!.x, z: pts[0]!.z, yaw: 0 });
  });
  let at = 1;
  let [near, since] = [Infinity, 0];
  let frame = 0;
  let bout = 0;
  for (; frame < MOST * 60 && at < pts.length; frame++) {
    const me = c.transform.get(g.player.id)!.pos;
    const foes = [...c.brain].filter(([e, br]) => br.state === 'engage' && br.target === g.player.id && br.def.archetype !== 'ally' && !c.dead.has(e) && (c.health.get(e)?.hp ?? 0) > 0)
      .map(([e]) => [e, distXZ(c.transform.get(e)!.pos, me)] as const).filter(([, d]) => d < 16).sort((a, b) => a[1] - b[1]);
    for (const [e] of foes) met.add(e);
    if (!foes.length) bout = 0;
    if (++bout > BOUT * 60 && at < pts.length - 1 && body.hp > 0) {
      bout = 0;
      at = Math.min(pts.length - 1, at + 3);
      teleport(g, { x: pts[at]!.x, z: pts[at]!.z, yaw: 0 });
      continue;
    }
    if (foes.length && body.hp > 0) {
      since = frame;
      stepGame(g, hand(g, foes.slice(0, 3).map(([e]) => e), frame));
      continue;
    }
    const to = pts[at]!;
    const d = distXZ(me, to);
    if (d < 1.4) {
      at++;
      [near, since] = [Infinity, frame];
    } else if (d < near - 0.3) [near, since] = [d, frame];
    else if (frame - since > HELD * 60 && body.hp > 0 && !c.dead.has(g.player.id)) {
      teleport(g, { x: to.x, z: to.z, yaw: 0 });
      [near, since] = [Infinity, frame];
    }
    const a = yawOf(to.x - me.x, to.z - me.z) - g.camera.yaw;
    stepGame(g, { ...emptyInput(), moveX: -Math.sin(a), moveY: Math.cos(a) } as InputFrame);
  }
  out.seconds = frame / 60;
  out.echoes = g.player.echoes;
  out.met = met.size;
  return out;
}

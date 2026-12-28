/**
 * What keeps out of the light (2026-12-28, asked: "deterrence of specific foes that only approach when the light is extinguished"; docs/LANTERN.md): the
 * creatures of whom the tales say that light is hateful to them (`shunsLight`, data/entities), while sanctuary oil burns in the lantern. Caught in its light
 * they give ground; at its edge they go round it, stopping now and then to stare, and neither strike nor shoot into it. Struck from inside it they draw off
 * farther, so that it is a shelter and no hide to shoot from; and one that has nowhere to go turns and fights. As the oil fails its light draws in, and they
 * come in with it; when it is out (burnt up, hooded, or put out by an Unmoored mind) they come at once. Those that lie in wait lie still while the light
 * is on them or on whom they wait for. A horror in its fight is held to its own law (reality.ts). Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, yawOf } from '../core/geom';
import { LIGHT_SHY } from '../data/lanternOils';
import type { Brain, Game, Mover, Transform } from './components';
import { defOf } from './creatures';
import { burning, flameAt, inLight, reachOf } from './lanternLight';
import { isPilot } from './seats';
import { circle, keepApart, unstick, walk } from './tactics';

/** What a creature that shuns the light remembers of it. */
export interface LightShyness {
  lit: boolean; // the light was on it last step
  from: number; // how far from the flame it was when it was last looked whether it gets away...
  held: number; // ...and the frames it has not
  bold: number; // frames it goes on fighting, having been cornered
  struck: number; // frames it keeps farther off, having been struck
}

const LOOK = 30; // frames between two looks at whether it gets away
const PACES = [260, 90] as const; // it goes round the light in turns this long, and stands staring for so much of each

/** Whether `id` is of those who shun the light. */
export const isLightShy = (g: Game, id: Entity): boolean => !!defOf(g, id)?.shunsLight && !g.ecs.c.fight.has(id);

/**
 * One step of a creature that shuns the light: true when the light has decided what it does (`m` holds its movement), false when it goes about its hunt
 * as any other. `home`: it is within its leash.
 */
export function shunsLight(g: Game, id: Entity, br: Brain, m: Mover, tr: Transform, home: boolean): boolean {
  if (!burning(g)?.ward || !isLightShy(g, id)) {
    if (br.shy) br.shy = undefined;
    return false;
  }
  const lit = inLight(g, id);
  const sheltered = br.target !== null && inLight(g, br.target);
  if (br.state === 'hidden') return lit || sheltered;
  const light = flameAt(g);
  const d = distXZ(tr.pos, light);
  const shy = (br.shy ??= { lit: false, from: d, held: 0, bold: 0, struck: 0 });
  if (shy.struck > 0) shy.struck--;
  if (shy.bold > 0) {
    shy.bold--;
    return false;
  }
  if (lit && !shy.lit) g.events.emit('BodyAct', { entity: id, act: 'flinch' });
  shy.lit = lit;
  const edge = reachOf(g) + (g.ecs.c.body.get(id)?.radius ?? 0.5) + LIGHT_SHY.gap;
  const face = yawOf(light.x - tr.pos.x, light.z - tr.pos.z);
  if (lit) {
    if (g.frame % LOOK === 0) {
      shy.held = d - shy.from < LIGHT_SHY.still ? shy.held + LOOK : 0;
      shy.from = d;
    }
    if (!br.def.params.mobile || shy.held >= LIGHT_SHY.corner) {
      [shy.held, shy.bold] = [0, LIGHT_SHY.bold];
      return false;
    }
    m.face = face;
    walk(m, tr.pos, light, br.speed * LIGHT_SHY.back, true);
    unstick(g, br, tr, m);
    return true;
  }
  shy.held = 0;
  if (br.state !== 'engage') {
    if (d >= edge) return false;
    m.face = face; // on its rounds, or looking for them: it stops short of the light, and watches it
    return true;
  }
  if (!sheltered || !home) return false; // its quarry is out in the dark with it; or it has come as far as it goes
  const near = edge + (shy.struck > 0 ? LIGHT_SHY.farther : 0);
  if (d > near + LIGHT_SHY.ring) walk(m, tr.pos, light, br.speed * (d > near + 3 * LIGHT_SHY.ring ? 1 : 0.6));
  else if (d < near) walk(m, tr.pos, light, br.speed * (shy.struck > 0 ? 1 : 0.6), true);
  else if ((g.frame + id * 97) % PACES[0] > PACES[1]) {
    if (g.rng() < 0.006) br.strafe = br.strafe === 1 ? -1 : 1;
    circle(m, tr.pos, light, br.speed * LIGHT_SHY.pace, br.strafe);
  }
  keepApart(g, id, tr.pos, m, br.speed);
  unstick(g, br, tr, m);
  return true;
}

/** One struck by a hand that stands in the light draws off farther from it. */
export function registerLightShy(g: Game): void {
  g.events.on('Hit', ({ attacker, target, lingering }) => {
    if (lingering || !burning(g)?.ward || !isPilot(g, attacker) || !isLightShy(g, target) || !inLight(g, attacker)) return;
    const br = g.ecs.c.brain.get(target);
    if (br?.shy) br.shy.struck = LIGHT_SHY.struck;
  });
}

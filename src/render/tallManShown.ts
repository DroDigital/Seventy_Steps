/**
 * What is seen of the tall man as he is spoken with (2027-01-02; docs/THE_TALL_MAN.md, docs/OUTSIDENESS.md 3.1, 5.4): the line that is up says what he does with it (data/tallManActs.ts), and his
 * act does it (personActs/tallMan.ts). What he is asked with his hand out stays asked until it is answered, and his arm stays where it points until one has written. Between two talks he looks
 * at his sleeve in the wet, at the chain where there is no watch, or, at a corner, up at somebody's window. His body is made ready here too, a little to a frame, long before he is wanted.
 * One clear event each for the three steps (`Signed`), for whoever hangs a scene on them: while one is played he does nothing of this. Render only, read-only on the simulation.
 */

import * as THREE from 'three';
import type { Game } from '../systems/components';
import { hillBook } from '../world/tallManAt';
import { tallMan } from '../systems/tallMan';
import { claimed } from '../systems/outsideness';
import { justStruck } from '../systems/tallManSays';
import { hisActOf, WAITS } from '../data/tallManActs';
import { HIM, isHim } from '../data/strangers';
import { bodyReady } from './figureModels';
import { bodyOf } from './npcFigures';
import { HIS } from './personActs/hisCue';
import { tallManReady } from './tallManFigure';
import { worldUniforms } from './worldMaterial';

const MAKES = 3; // milliseconds of a frame, while his body is being made
const PAGE = 0.8; // how high the open book lies on the stone
const WET = 0.15; // how hard it rains when he looks at his sleeve

/** Called once a drawn frame, before the figures are posed. */
export function createTallManShown(g: Game): () => void {
  let made = false;
  let wasStruck = false;
  let post = '';
  const asks = (is: typeof HIS.is, at: THREE.Vector3 | null = null): void => {
    [HIS.is, HIS.at] = [is, at];
    HIS.n++;
  };
  asks(null);
  g.events.on('LineUp', ({ npc, text }) => {
    if (!isHim(npc)) return;
    const is = hisActOf(text);
    if (!is) return void (HIS.is && !WAITS.includes(HIS.is) && asks(null)); // (who he is, he says with his hand still out)
    const book = is === 'points' ? hillBook() : null;
    asks(is, book && new THREE.Vector3(book.x, g.world.ground(book.x, book.z) + PAGE, book.z));
  });
  return () => {
    if (!made && claimed(g)) made = bodyReady(bodyOf(HIM[0])) && tallManReady(MAKES);
    const him = tallMan(g);
    if (!him) {
      if (HIS.is) asks(null);
      post = '';
      return;
    }
    const at = g.ecs.c.transform.get(him.e)!;
    if (him.who !== post) { // (a house front over the way, as high as somebody's bedroom)
      post = him.who;
      const way = at.yaw + 0.7;
      HIS.window = new THREE.Vector3(at.pos.x + 9 * Math.sin(way), at.pos.y + 5.2, at.pos.z + 9 * Math.cos(way));
    }
    HIS.by = post === 'tall_man_court' ? null : worldUniforms.uRain.value > WET ? 'sleeve' : post === 'tall_man_corner' ? 'window' : 'chain';
    const hit = justStruck(g);
    if (hit && !wasStruck) asks('struck', new THREE.Vector3(at.pos.x + 0.35 * Math.sin(at.yaw + 0.5), at.pos.y + 0.1, at.pos.z + 0.35 * Math.cos(at.yaw + 0.5)));
    wasStruck = hit;
    if (!hit && HIS.is && g.player.listening !== him.e && (WAITS.includes(HIS.is) || HIS.is === 'struck')) asks(null); // (one has gone on)
  };
}

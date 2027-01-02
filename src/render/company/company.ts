/**
 * All that is seen and heard of those he stood by as he goes about (2027-01-02; docs/OUTSIDENESS.md 8.3 to 8.5; the rules: systems/company.ts, companySigns.ts, againstSong.ts): one place
 * to hang it, for worldLife.ts. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { COMPANY_DEFS } from '../../data/companyStirs';
import { noiseNow } from '../../systems/againstSong';
import { birdsHold, carriedOf, visitNow } from '../../systems/company';
import type { Game } from '../../systems/components';
import { hostId } from '../../systems/seats';
import type { GameAudio } from '../audio/gameAudio';
import { soundsOfRoads } from '../audio/roadSounds';
import { HORSE_HALT, MOUNT_MIX } from '../../data/mountSounds';
import { CLAIM_QUIET } from '../claimQuiet';
import { createCompanySound, type Crash } from './companySound';
import { Sight } from './footing';
import { createSameWay } from './goesTheSameWay';
import { BIRDS } from './birds';
import { createKitten, type KittenView } from './kitten';
import { createMidst, type MidstView } from './midst';
import { createParcelView } from './parcel';
import { createThings } from './things';
import { createWindowSigns, type WindowSigns } from './windowSigns';

/** What stands about in a land to be knocked over. */
const KNOCKS: Readonly<Record<string, Crash>> = __DEMO__ ? {} : { hub: 'pail', arkham: 'pail', dunwich: 'pail', vermont: 'pail', providence: 'pot', dreamlands: 'pan', slumber_stairs: 'pan' };

export interface Company {
  /** Once a drawn frame, `seen`: whether the lens sees out of doors. */
  update(camera: THREE.Camera, time: number, seen: boolean): void;
  readonly kitten: KittenView;
  readonly windows: WindowSigns;
  readonly midst: MidstView;
  /** Who shows a scene (main.ts says it once): without it there is none of them in their midst. */
  films: MidstView['films'];
  /** What else than the small one there is to look at (tools/company_shots.mjs). */
  at(): { x: number; y: number; z: number } | null;
}

export function createCompany(scene: THREE.Scene, g: Game, audio: GameAudio): Company {
  const sound = createCompanySound(audio);
  const kitten = createKitten(scene, g, (what, at, size) => sound.cat(what, at, size));
  const windows = createWindowSigns(scene, g);
  const sameWay = __DEMO__ ? null : createSameWay(scene, g); // (the demo has no Mountains)
  const things = createThings(scene, g);
  const midst = createMidst(scene, g, (seconds) => sound.purrs(seconds));
  const parcel = createParcelView(scene, g);
  const sight = new Sight(g);
  const eye = new THREE.Vector3();
  let falls = false; // something is about to be knocked over, as soon as it is somewhere...
  let since: number | null = null; // ...and from when on: where it finds nowhere to come out from, it is heard all the same, behind his back, for the song has stopped for it
  let barks = 0;
  let heard = { n: -1, purred: 0, mewed: false, stirred: false };
  const me = (): V3 | null => g.ecs.c.transform.get(hostId(g))?.pos ?? null;

  g.events.on('SungCut', ({ by }) => {
    const noise = noiseNow(g);
    if (by === 'kitten') falls = true;
    else if ((by === 'prayer' || by === 'hymn') && noise?.spot) sound.behindDoor(by, noise.spot, noise.who);
  });

  let roads = 0;
  let shies = Infinity; // when the horse that has shied throws up its head
  g.events.on('RoadSound', (e) => soundsOfRoads(e, roads++, { // what is heard of the gifts and the prices of both roads (systems/bothRoads.ts)
    recipe: (key, sound, o) => audio.recipe(key, sound, o),
    dog: (at, n) => sound.dog(at, n),
    horse() {
      audio.recipe('mount:grey:halt', HORSE_HALT, { gain: MOUNT_MIX.halt, vary: 0.4 });
    },
  }));

  const listen = (time: number, at: V3): void => {
    const v = visitNow(g);
    if (!v || v.over) return;
    if (v.n !== heard.n) {
      heard = { n: v.n, purred: time, mewed: false, stirred: false };
      sound.ready(at);
    }
    if (CLAIM_QUIET.calls < 1) return; // (nothing purrs, barks or rings while the thing in the night sky comes, is there or sings: claimQuiet.ts)
    const s = v.at / 60;
    const it = kitten.now();
    if (it && v.kind !== 'leap') {
      const near = Math.hypot(it.x - at.x, it.z - at.z);
      const still = it.doing === 'sit' || it.doing === 'lie' || it.doing === 'lick';
      if (still && near < 2.6 && time - heard.purred > 5.2) {
        heard.purred = time;
        sound.cat('purr', it, kitten.grown());
      }
      if (!heard.mewed && v.kind === 'walk' && s > 2.5 && near < 9) { // it says that it is there, once
        heard.mewed = true;
        kitten.says();
      }
    }
    if (v.kind === 'dog' && v.spot) {
      const { does, lasts } = COMPANY_DEFS.dog;
      const beat = Math.floor(v.at / 40);
      if (s >= does && s < does + lasts && v.at % 40 < 4 && beat !== barks) {
        barks = beat;
        const run = Math.sin(s * 0.9 + v.seed) * 5; // (to and fro along the fence)
        const a = Math.atan2(at.x - v.spot.x, at.z - v.spot.z);
        if ((beat * 7 + v.seed) % 5) sound.dog({ x: v.spot.x + Math.sin(a) * 5 + Math.cos(a) * run, y: v.spot.y + 0.5, z: v.spot.z + Math.cos(a) * 5 - Math.sin(a) * run }, beat + v.seed);
      }
    }
    if (v.kind === 'strap' && !heard.stirred && s > COMPANY_DEFS.strap.does && carriedOf(g).length) {
      heard.stirred = true;
      sound.stirs(carriedOf(g), { x: at.x, y: at.y + 1.1, z: at.z });
    }
  };

  return {
    kitten,
    windows,
    midst,
    films: midst.films,
    at: () => windows.at() ?? sameWay?.at() ?? null,
    update(camera, time, seen) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      if (g.player.mount.shied) { // its head goes up, as soon as he has the reins (render/horsePose.ts)
        g.player.mount.shied = false;
        shies = time + 0.3;
      } else if (time >= shies) {
        shies = Infinity;
        g.player.mount.idleToss = { start: time, peak: time + 0.26 };
      }
      parcel(seen);
      BIRDS.hold = birdsHold(g);
      midst.update(camera, time, seen);
      kitten.update(camera, time, seen && !midst.on());
      windows.update(eye, time, seen);
      sameWay?.update(camera, time, seen);
      sight.look(camera);
      const at = me();
      if (at && g.overworld) listen(time, at);
      const it = kitten.now();
      if (falls && at) since ??= time;
      const a = at ? Math.atan2(at.x - eye.x, at.z - eye.z) : 0;
      const by = falls && at ? (it && it.mind !== 'leaves' ? it : time - since! > 2.5 ? { x: eye.x - Math.sin(a) * 5, y: at.y, z: eye.z - Math.cos(a) * 5 } : null) : null;
      if (at && by) {
        [falls, since] = [false, null];
        const what = KNOCKS[g.overworld?.region ?? ''] ?? 'pail';
        const way = Math.atan2(at.x - by.x, at.z - by.z);
        const spot = { x: by.x + Math.sin(way + 0.8) * 0.45, y: by.y, z: by.z + Math.cos(way + 0.8) * 0.45 };
        things.knocked(what, spot, way + 0.5, time);
        sound.crash(what, spot);
      }
      things.update(eye, at, it?.brought ?? kitten.left(), time, seen, (p, tall) => sight.sees(p.x, p.y, p.z, tall));
    },
  };
}

/**
 * The world set up before the menu opens, while only black water is seen (2026-12-28; docs/TITLE.md; ui/ready.ts has the order it is done in). The
 * renderer; the land about the place where the investigator will wake; a body of every creature; the programs of all there is; and a look each way that
 * nobody sees, which sends the graphics card what stands there. The game then takes the stage as it stands (main.ts). Whatever is not ready by then
 * the game makes for itself, as it always has: nothing here is needed, it is only out of the way. Render only.
 */

import * as THREE from 'three';
import { turn, type Hearing } from '../core/jobs';
import type { Place } from '../data/arena';
import { RENDER } from '../data/tuning';
import type { CollisionWorld } from '../world/colliders';
import { ground } from '../world/terrain';
import { keysAbout } from './keyLights';
import { asksOf, kindsAhead, peopleAhead, silhouettes } from './kindsAhead';
import { batchesIn, everyBatch } from './models/modelBatches';
import { createPipeline, type Pipeline } from './pipeline';
import { programMaker, settled, type Ask, type ProgramMaker } from './programsAhead';
import { createRealmLook } from './realmLook';
import { reliefIsOn, reliefStats, reliefTick } from './reliefAtlas';
import { castSilhouettes } from './silhouetteCasters';
import { createSky } from './sky';
import { createWorldLights, type WorldLights } from './worldLights';
import { createWorldScene, type WorldScene } from './worldScene';

type Say = Hearing['say'];

export interface Stage {
  /** The renderer, drawing where nobody sees it; none before it is made, nor once the graphics card has dropped it. */
  readonly pipeline: Pipeline | null;
  readonly lights: WorldLights;
  /** The land, once it is begun. */
  readonly world: WorldScene | null;
  /** The pieces of the work. Each ends where it is once the game has taken the stage, or where what it needs is not there. `say` hears how much of it is done (0..1). */
  readonly work: {
    /** The renderer. It throws where there is no WebGL 2. */
    renderer(): void;
    /** The programs of the picture's own passes, and the sky's: they wait for nothing. */
    passes(say: Say): Promise<void>;
    /** A body of every creature whose model has been read, in every skin, and their programs: the longest of all. */
    bodies(say: Say): Promise<void>;
    /** The programs of every kind of surface in the world. */
    kinds(say: Say): Promise<void>;
    /** And the people's, once their models have been read. */
    people(say: Say): Promise<void>;
    /** The land about a place: what stands there and in the squares next to it. */
    land(at: Place, say: Say): Promise<void>;
    /** The programs of all that stands on the stage. */
    scene(say: Say): Promise<void>;
    /** The surfaces' forms (render/reliefAtlas.ts). */
    forms(say: Say): Promise<void>;
    /** A look each way from where the investigator will stand. */
    looks(at: Place, say: Say): Promise<void>;
    /** The land farther off, as far as it is ever seen from there. */
    farther(at: Place): Promise<void>;
  };
  /** The game takes it: what is still being made for it is left where it is, its lamps' light stops at what is `solid`, and its picture goes on the page. */
  take(solid: () => CollisionWorld | null): Pipeline | null;
}

const EYE = 1.7; // metres
const AT_ONCE = Math.max(2, (navigator.hardwareConcurrency || 4) - 2); // programs made at a time before the menu: the browser has a thread fewer than the processor (three at the least) to make them on, and one of those is left for what is seen
const LOOKS = 4;
const TINY = 0.1; // the share of the game's own picture that a look nobody sees is drawn at
const HALF = 0.3; // the share of the bodies' work that building them is, before their programs
const SLICE = 12; // ms of the land, or of the surfaces' forms, between two rests (more than WORLD.sliceMs, at which a whole neighbourhood is raised at once)
const BODIES = 330; // about how many programs, in all their ways, there are to ask for: of the bodies...
const KINDS = 330; // ...of the kinds of surface...
const PEOPLE = 60; // ...of the people...
const SCENE = 900; // ...and of what stands on the stage, most of them asked for already

/**
 * Whether pictures are drawn by the processor, there being no graphics card. Nothing is drawn ahead there, and no program made: each takes it a second or
 * more, on the threads that everything seen is drawn by too, and with 170 of them to make, the menu was seen 14 seconds after it opened here, and on a
 * Windows machine not in three minutes (2026-12-30).
 */
function drawnByProcessor(renderer: THREE.WebGLRenderer): boolean {
  const gl = renderer.getContext();
  const names = gl.getExtension('WEBGL_debug_renderer_info');
  return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(String(gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

/** An empty stage. `rest`: lets the thread go between two steps of the work, when enough of it has been spent. `behind`: whether the menu is open, and all of this goes on behind it. */
export function createStage(rest: Hearing['rest'], behind: () => boolean): Stage {
  let pipeline: Pipeline | null = null;
  let programs: ProgramMaker | null = null;
  let draws = true; // whether what has been made is drawn with as well, out of sight
  let world: WorldScene | null = null;
  let solid: () => CollisionWorld | null = () => null;
  let taken = false;
  const lights = createWorldLights(() => solid(), keysAbout);
  const scene = new THREE.Scene(); // what stands on it: the creatures first, then the land
  scene.add(lights.halos, lights.flames);
  const on = (): boolean => !taken;
  const breathe = async (): Promise<boolean> => { // false: the stage has been taken
    const pause = rest();
    if (pause) await pause;
    return on();
  };
  const make = async (asks: Iterable<Ask>, say: Say, about: number): Promise<void> => programs?.make(asks, { rest, say, on }, about);

  function* passes(): Generator<Ask> {
    if (!pipeline) return;
    for (const pass of pipeline.passes) for (const { like } of asksOf(pass)) yield { like, into: [] };
    yield { like: createSky(createRealmLook(pipeline.post)).mesh, into: ['world'] };
  }
  function* standing(): Generator<Ask> {
    yield* asksOf(scene);
    yield* silhouettes(castSilhouettes.scene);
  }

  return {
    get pipeline() {
      return pipeline;
    },
    lights,
    get world() {
      return world;
    },
    work: {
      renderer() {
        const made = createPipeline(document.createElement('div'));
        made.resize(true, TINY, false);
        made.renderer.domElement.addEventListener('webglcontextlost', () => {
          if (taken) return;
          console.warn('the picture was lost before the menu: the game asks for another');
          pipeline = programs = null;
        });
        pipeline = made;
        draws = !drawnByProcessor(made.renderer);
        programs = draws ? programMaker(made.renderer, () => (behind() ? 1 : AT_ONCE)) : null; // (behind the menu one at a time: what is on the screen comes first)
      },
      passes: (say) => make(passes(), say, 20),
      async bodies(say) {
        let made = 0;
        for (const one of everyBatch(scene)) {
          void one;
          say(HALF * (1 - 1 / (1 + ++made / 40))); // (how many there will be is not known until they are made)
          if (!await breathe()) return;
        }
        for (const batch of batchesIn(scene).all()) { // (nobody stands in them yet: they are out of sight, and send nothing)
          batch.begin();
          batch.finish();
        }
        await make(standing(), (share) => say(HALF + (1 - HALF) * share), BODIES);
      },
      kinds: (say) => make(kindsAhead(), say, KINDS),
      people: (say) => make(peopleAhead(), say, PEOPLE),
      async land(at, say) {
        world = createWorldScene(lights, scene);
        let most = 1;
        do {
          world.update(at.x, at.z, behind() ? undefined : SLICE);
          const left = world.waiting(at.x, at.z);
          most = Math.max(most, left);
          say(1 - left / most);
          if (left === 0) return;
          await (behind() ? breathe() : turn());
        } while (on());
      },
      scene: (say) => make(standing(), say, SCENE),
      async forms(say) {
        const most = Math.max(1, reliefStats.pending);
        while (reliefIsOn() && reliefStats.pending > 0) {
          reliefTick(behind() ? undefined : SLICE);
          say(1 - reliefStats.pending / most);
          if (!await breathe()) return;
        }
      },
      async looks({ x, z, yaw }, say) {
        const camera = new THREE.PerspectiveCamera(RENDER.fovDeg, RENDER.width / RENDER.height, RENDER.near, RENDER.far);
        const foot = { x, y: ground(x, z), z };
        for (let k = 0; k < LOOKS && draws; k++) {
          if (!on() || !pipeline || !world) return;
          camera.position.set(x, foot.y + EYE, z);
          camera.rotation.set(0, yaw + (k * 2 * Math.PI) / LOOKS, 0);
          pipeline.render(scene, camera, foot);
          await settled(pipeline.renderer, on);
          say((k + 1) / LOOKS);
        }
        programs?.end();
      },
      async farther(at) {
        while (on() && world && (world.pending > 0 || (reliefIsOn() && reliefStats.pending > 0))) {
          world.update(at.x, at.z);
          reliefTick();
          if (!await breathe()) return;
        }
      },
    },
    take(shut) {
      taken = true;
      solid = shut;
      programs?.end();
      if (pipeline) document.body.append(pipeline.renderer.domElement);
      return pipeline;
    },
  };
}

import sys
ROOT='/home/user/Seventy_Steps/'
def edit(path, pairs):
    p=ROOT+path; s=open(p).read()
    for old,new in pairs:
        n=s.count(old)
        if n!=1: sys.exit(f'{path}: {n} times: {old[:90]!r}')
        s=s.replace(old,new)
    open(p,'w').write(s)

edit('src/data/portalTuning.ts',[
("""/** How the picture of the land beyond is taken:""",
"""/** Whoever goes through, seen in the window (render/stepThrough.ts): metres before the pane from which what reaches past it is seen there; metres at which their lantern begins to light the land beyond; how far about their soles the ground there is dark, on foot and riding (m); and how many frames their picture is kept once nobody is in a gate. */
export const STEP_THROUGH = { reach: 3, light: 9, dark: { walks: 0.42, rides: 1.3 }, keeps: 600 } as const;

/** How the picture of the land beyond is taken:"""),
])

edit('src/render/actorViews.ts',[
("""  figures(): Iterable<readonly [Entity, Figure]>;
""",
"""  figures(): Iterable<readonly [Entity, Figure]>;
  /** What is drawn of the investigator: themselves, what carries them, and whoever rides along (stepThrough.ts: all of them go through a gate together). */
  walkers(): readonly THREE.Object3D[];
"""),
("""    flameCover(eye) {
      return flame ? mounts.cover(eye, flame) : 0;
    },
""",
"""    flameCover(eye) {
      return !flame ? 0 : goneThrough(flame) ? 1 : mounts.cover(eye, flame); // (past a gate's pane it is that window's to show)
    },
    walkers() {
      const mate = g.coop?.aboard && g.player.mount.active ? views.get(g.coop.seat.id)?.figure.root : undefined;
      return [views.get(g.player.id)?.figure.root, mounts.root, mate].filter((o) => !!o);
    },
"""),
("""    if (f.flameMesh && pilot) wickFlame(f.flameMesh, lanternGain(g, alpha), id === g.player.id ? 0.37 : 0.71); // (a companion's flame burns as the investigator's does)
""",
"""    if (f.flameMesh && pilot) wickFlame(f.flameMesh, flame && id === g.player.id && goneThrough(flame) ? 0 : lanternGain(g, alpha), id === g.player.id ? 0.37 : 0.71); // (a companion's flame burns as the investigator's does)
"""),
("""import { wickFlame } from './lantern';
""",
"""import { wickFlame } from './lantern';
import { goneThrough } from './stepThrough';
"""),
])

edit('src/render/mountViews.ts',[
("""    /** How much of a light at `lamp` the seat back takes from `eye`, 0 to 1 (the lantern's halo is drawn by what it leaves). */
""",
"""    /** What carries them, as it stands in the world (null: nothing does). */
    get root() {
      return current?.root.visible ? current.root : null;
    },
    /** How much of a light at `lamp` the seat back takes from `eye`, 0 to 1 (the lantern's halo is drawn by what it leaves). */
"""),
])

edit('src/render/rigLamps.ts',[
("""    if (shown <= 0) {
      kindle(f, null);
      continue;
    }
    f.at.getWorldPosition(p);
""",
"""    f.at.getWorldPosition(p);
    if (shown <= 0 || goneThrough(p)) { // (or it is in a gate, and lights another land)
      kindle(f, null);
      continue;
    }
"""),
("""import { kindle, standFire } from './looseFires';
""",
"""import { kindle, standFire } from './looseFires';
import { goneThrough } from './stepThrough';
"""),
])

edit('src/render/portalViews.ts',[
("""import { PORTAL_FRAG, PORTAL_VERT } from './shaders/portal';
""",
"""import { PORTAL_FRAG, PORTAL_VERT } from './shaders/portal';
import type { StepThrough } from './stepThrough';
"""),
("""export function createPortalViews(scene: THREE.Scene, g: Game, particles: Particles): PortalViews {
""",
"""/** `step`: who goes through, for the windows to show (stepThrough.ts). */
export function createPortalViews(scene: THREE.Scene, g: Game, particles: Particles, step: Pick<StepThrough, 'through'>): PortalViews {
"""),
("""        uBody: { value: new THREE.Vector3() }, uOutline: { value: pane.box }, tOutline: { value: pane.tex }, tView: { value: nothing },
      },
""",
"""        uBody: { value: new THREE.Vector3() }, uOutline: { value: pane.box }, tOutline: { value: pane.tex }, tView: { value: nothing }, ...step.through(gate),
      },
"""),
])

edit('src/render/pipeline.ts',[
("""import { createSoftDepth, drawSoft, softenedIn } from './softParticles';
""",
"""import { createSoftDepth, drawSoft, softenedIn } from './softParticles';
import type { StepThrough } from './stepThrough';
"""),
("""  /** Starts compiling every shader the scene and the post pass need; resolves once they can be drawn without a stall. */
""",
"""  /** Who walks into a gate (2026-12-29: render/stepThrough.ts): what of them is past its pane is pictured before the world is drawn, for the gate's window to show. */
  stepThrough(step: StepThrough): void;
  /** Starts compiling every shader the scene and the post pass need; resolves once they can be drawn without a stall. */
"""),
("""  let near: NearField | null = null;
""",
"""  let near: NearField | null = null;
  let step: StepThrough | null = null;
"""),
("""      near?.draw(renderer, camera, target.width, target.height);
""",
"""      near?.draw(renderer, camera, target.width, target.height);
      step?.draw(renderer, camera, target.width, target.height);
"""),
("""    nearField(field) {
      near = field;
    },
""",
"""    nearField(field) {
      near = field;
    },
    stepThrough(who) {
      step = who;
    },
"""),
])

edit('src/main.ts',[
("""  const portals = createPortalViews(scene, game, particles); // round 60: the gates' veils, walked through
""",
"""  const step = createStepThrough(game, views.walkers, () => !!game.player.mount.active); // 2026-12-29: whoever walks into a gate is seen in its window
  pipeline.stepThrough(step);
  const portals = createPortalViews(scene, game, particles, step); // round 60: the gates' veils, walked through
"""),
("""        portals.update(time, camera.position, veil.bare);
""",
"""        step.update(camera.position, views.flame, lantern);
        portals.update(time, camera.position, veil.bare);
"""),
("""import { createPortalViews } from './render/portalViews';
""",
"""import { createPortalViews } from './render/portalViews';
import { createStepThrough } from './render/stepThrough';
"""),
])

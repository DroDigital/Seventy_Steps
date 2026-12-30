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
("""metres before the pane from which what reaches past it is seen there; metres at which""",
"""metres before the pane from which what reaches past it is seen there, on foot and riding (a horse goes four before its driver); metres at which"""),
("""export const STEP_THROUGH = { reach: 3, light: 9,""",
"""export const STEP_THROUGH = { reach: { walks: 1.6, rides: 4.6 }, light: 9,"""),
])
edit('src/render/stepThrough.ts',[
("""/** The gate that stands before `at` (or that they walk into: `pass`), and the side of it they are on: null where none is within the lantern's reach. `cut`: they are in its opening, so that what is past the pane is seen through it. */
export function gateBefore(at: { x: number; z: number }, pass: { gate: string; from: { x: number; z: number } } | null, reach: number): { gate: GatePlace; side: Side; cut: boolean } | null {""",
"""/** The gate that stands before `at` (or that they walk into: `pass`), and the side of it they are on: null where none is within the lantern's reach. `cut`: they are in its opening, and so near that something of them (it reaches so many metres before them) may be past its pane. */
export function gateBefore(at: { x: number; z: number }, pass: { gate: string; from: { x: number; z: number } } | null, reach: number): { gate: GatePlace; side: Side; cut: boolean } | null {"""),
("""  let near = reach;
  for (const gate of worldLayout().gates) {""",
"""  let near: number = STEP_THROUGH.light;
  for (const gate of worldLayout().gates) {"""),
("""cut: Math.abs(across) <= GATE_WALK.opening && Math.abs(ahead) <= STEP_THROUGH.reach }];""",
"""cut: Math.abs(across) <= GATE_WALK.opening && Math.abs(ahead) <= reach }];"""),
("""      const by = at && g.overworld ? gateBefore(at, g.player.gatePass ?? null, STEP_THROUGH.light) : null;
      if (!at || !by) return;
      const { gate, side } = by;
      if (Math.sign(aboutGate(gate, eye).ahead || side) !== side) return; // (seen from the gate's other side, whose window looks out into the same land: they are not before it)
      const t = through(gate.id);
""",
"""      const by = at && g.overworld ? gateBefore(at, g.player.gatePass ?? null, STEP_THROUGH.reach[rides() ? 'rides' : 'walks']) : null;
      if (!at || !by) return;
      const { gate, side } = by;
      if (by.cut) {
        const [x, z, w] = paneOf(gate, side);
        gone.value.set(x, 0, z, w);
      }
      if (Math.sign(aboutGate(gate, eye).ahead || side) !== side) return; // (seen from behind it: they come up at the back of a window that looks another way, and are gone where they meet it)
      const t = through(gate.id);
"""),
("""      if (!by.cut) return;
      now = { gate, side };
      const [x, z, w] = paneOf(gate, side);
      gone.value.set(x, 0, z, w);
    },
""",
"""      if (by.cut) now = { gate, side };
    },
"""),
])

for f in ['tests/portalViews.test.ts']:
    edit(f,[
("""  const views = createPortalViews(scene, g, fx);
""","""  const views = createPortalViews(scene, g, fx, createStepThrough(g, () => [], () => false));
"""),
("""import { createPortalViews, PORTAL } from '../src/render/portalViews';
""","""import { createPortalViews, PORTAL } from '../src/render/portalViews';
import { createStepThrough } from '../src/render/stepThrough';
"""),
])
s=open(ROOT+'tests/renderPace.ts').read()
assert s.count("createPortalViews(scene, g, { spawn: () => undefined, update: () => undefined });")==1
s=s.replace("createPortalViews(scene, g, { spawn: () => undefined, update: () => undefined });","createPortalViews(scene, g, { spawn: () => undefined, update: () => undefined }, createStepThrough(g, () => [], () => false));")
import re
m=re.search(r"import \{ createPortalViews[^\n]*\n",s); assert m
s=s.replace(m.group(0), m.group(0)+"import { createStepThrough } from '../src/render/stepThrough';\n")
open(ROOT+'tests/renderPace.ts','w').write(s)

# the deep's window: who walks on in it comes with the next step (walkSheet)
edit('src/render/deep/pane.ts',[
("""${WINDOW_GLSL}
${TONE_GLSL}
void main() {
""",
"""${WINDOW_GLSL}
${TONE_GLSL}
vec4 themAt(vec3 from, vec3 way, float side) { return vec4(0.0); }
void main() {
"""),
])

# the studio: somebody who walks in
edit('tools/gates/studio.ts',[
("""import { createPipeline } from '../../src/render/pipeline';
""",
"""import { createActorViews } from '../../src/render/actorViews';
import { lanternGain } from '../../src/render/lanternLife';
import { createPipeline } from '../../src/render/pipeline';
"""),
("""import { createPortalViews } from '../../src/render/portalViews';
""",
"""import { createPortalViews } from '../../src/render/portalViews';
import { createStepThrough } from '../../src/render/stepThrough';
"""),
("""import { teleport } from '../../src/systems/checkpoints';
import { createWorldGame } from '../../src/systems/game';
""",
"""import { emptyInput } from '../../src/core/input';
import { gatePlace, teleport } from '../../src/systems/checkpoints';
import { createWorldGame, stepGame } from '../../src/systems/game';
import { enterGate } from '../../src/systems/gateWalk';
import { toggleMount } from '../../src/systems/mounts';
"""),
("""const portals = createPortalViews(scene, g, particles);
""",
"""const actors = createActorViews(scene, g);
const step = createStepThrough(g, actors.walkers, () => !!g.player.mount.active);
pipeline.stepThrough(step);
const portals = createPortalViews(scene, g, particles, step);
let walks = false; // whether the investigator is in the picture
"""),
])

import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:160])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)
R='/home/user/Seventy_Steps/'
# ---- the views
sub(R+'src/render/portalViews.ts', [
(""" * the land beyond, and that land's own air blows out over the threshold (render/portalAir.ts). Stepping in (`GateEntering`), it blazes and
 * the motes are torn in after them; coming through (a gate's `Travelled`), once the veil over the journey lifts, the
 * twin's veil bursts outward and motes blow out of it. Read-only on the simulation.
""",""" * the land beyond, and that land's own air blows out over the threshold (render/portalAir.ts). Stepping in (`GateEntering`), its rim blazes, the land beyond it
 * comes clear to the stone, and the motes are torn in after them; coming through (a gate's `Travelled`), once the veil over the journey lifts, the
 * twin's veil bursts outward and motes blow out of it. Between the two the water draws the same window on (`pane`, `seenBeyond`: render/deep). Read-only on the simulation.
"""),
("""export { PORTAL };
""","""export { PORTAL };

/** A gate's window at a moment (render/shaders/gateWindow.ts's uniforms of these names). */
export interface Pane {
  readonly time: number;
  readonly turn: number;
  readonly wake: number;
  readonly flare: number;
  readonly touch: number;
  readonly body: readonly [across: number, up: number, near: number];
}
/** The light of the realm beyond it, and of its own edge. */
export interface PaneLight {
  readonly sky: Rgb;
  readonly lamp: Rgb;
  readonly mist: Rgb;
  readonly edge: Rgb;
}
"""),
("""  update(time: number, eye: THREE.Vector3, veiled: boolean): void;
}
""","""  update(time: number, eye: THREE.Vector3, veiled: boolean): void;
  /** How the window of gate `id` is by now (null: it is not there). */
  pane(id: string): Pane | null;
}
"""),
("""export function createPortalViews(""","""/** What the window of gate `id` is lit by. */
export function seenBeyond(id: string): PaneLight {
  const { sky, lamp, mist } = beyond(id);
  return { sky, lamp, mist, edge: ANOMALY.purple };
}

export function createPortalViews("""),
("""uFlare: { value: 0 }, uBurst: { value: 0 },""","""uFlare: { value: 0 }, uTouch: { value: 0 }, uBurst: { value: 0 },"""),
("""        let [flare, burst] = [0, 0];
""","""        let [flare, touch, burst] = [0, 0, 0];
"""),
("""          flare = Math.min(1.4, ((time - v.pull.at) / v.pull.seconds) * 1.4);
""","""          flare = Math.min(1.4, ((time - v.pull.at) / v.pull.seconds) * 1.4);
          touch = (time - v.pull.at) * PORTAL.touch;
"""),
("""        [u.uTime.value, u.uWake.value, u.uFlare.value, u.uBurst.value, u.uSeen.value] = [time, v.wake, flare, burst, v.seen];
""","""        [u.uTime.value, u.uWake.value, u.uFlare.value, u.uTouch.value, u.uBurst.value, u.uSeen.value] = [time, v.wake, flare, touch, burst, v.seen];
"""),
("""        for (; v.motes >= 1; v.motes--) mote(v, 1);
      }
    },
""","""        for (; v.motes >= 1; v.motes--) mote(v, 1);
      }
    },
    pane(id) {
      const u = byGate.get(id)?.mat.uniforms;
      if (!u) return null;
      const { x, y, z } = u.uBody.value as THREE.Vector3;
      return { time: u.uTime.value, turn: u.uTurn.value, wake: u.uWake.value, flare: u.uFlare.value, touch: u.uTouch.value, body: [x, y, z] };
    },
"""),
])

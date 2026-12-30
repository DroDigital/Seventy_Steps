import sys
ROOT='/home/user/Seventy_Steps/'
def edit(path, pairs):
    p=ROOT+path; s=open(p).read()
    for old,new in pairs:
        n=s.count(old)
        if n!=1: sys.exit(f'{path}: {n} times: {old[:90]!r}')
        s=s.replace(old,new)
    open(p,'w').write(s)
edit('src/render/mountViews.ts',[
("""/** `place` and `mate` say how high the cushion they sit on is, in the world, while there is one: what the skirts of a coat lie on. */
export function createMountViews(scene: THREE.Scene, g: Game): { place(f: Figure, time: number, dt: number, alpha?: number): number | undefined; cover(eye: THREE.Vector3, lamp: THREE.Vector3): number; mate(f: Figure, time: number, rides: boolean): number | undefined } {
""",
"""export interface MountViews {
  /** `place` and `mate` say how high the cushion they sit on is, in the world, while there is one: what the skirts of a coat lie on. */
  place(f: Figure, time: number, dt: number, alpha?: number): number | undefined;
  mate(f: Figure, time: number, rides: boolean): number | undefined;
  /** What carries them, as it stands in the world (null: nothing does). */
  readonly root: THREE.Object3D | null;
  /** How much of a light at `lamp` the seat back takes from `eye`, 0 to 1 (the lantern's halo is drawn by what it leaves). */
  cover(eye: THREE.Vector3, lamp: THREE.Vector3): number;
}

export function createMountViews(scene: THREE.Scene, g: Game): MountViews {
"""),
])
s=open(ROOT+'src/render/mountViews.ts').read()
i=s.index("    /** What carries them, as it stands in the world (null: nothing does). */\n    get root()")
print(s[i-200:i+700])

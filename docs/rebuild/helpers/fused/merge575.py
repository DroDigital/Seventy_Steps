import re
def sub(path, fn):
    t=open(path,encoding='utf8').read()
    parts=re.split(r'(<<<<<<< HEAD\n.*?\n>>>>>>> [^\n]*\n)', t, flags=re.S); n=0
    for i,p in enumerate(parts):
        m=re.match(r'<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n\Z', p, flags=re.S)
        if m: parts[i]=fn(n,m.group(1),m.group(2)); n+=1
    assert n, path
    open(path,'w',encoding='utf8').write(''.join(parts)); print(path,n)
def one(s,a,b):
    assert s.count(a)==1,(a,s.count(a)); return s.replace(a,b)
L=lambda s: s.splitlines(True)
sub('src/render/actorViews.ts', lambda n,o,t: L(o)[0]+''.join(L(t)[1:]))
sub('src/render/audio/gameAudio.ts', lambda n,o,t: L(t)[0]+o)
sub('src/render/bodyFx.ts', lambda n,o,t: L(t)[0]+''.join(L(o)[1:]))
sub('src/render/wading.ts', lambda n,o,t: '')
def brain(n,o,t):
    if n==0: return t+L(o)[1]
    return L(o)[0]+L(t)[1]
sub('src/systems/brain.ts', brain)
def cam(n,o,t):
    o=one(o,'''/**
 * Lens position for a boom hanging from `base`, kept above the ground: above the floor''','''/** How high the water stands over a place, asked from a height, or null where there is none (wet.ts). */
export type WaterAt = (x: number, z: number, y: number) => number | null;

/**
 * Lens position for a boom hanging from `base`, kept out of the water and above the ground: above the floor''')
    o=one(o,'pitch: number, dist: number): V3 {','pitch: number, dist: number, water?: WaterAt): V3 {')
    o=one(o,"  const floor = floorUnder(w, p.x, p.z, Math.max(p.y, base.y));\n  p.y = Math.max(p.y, floor + CAMERA.clearance);","  const from = Math.max(p.y, base.y);\n  const floor = floorUnder(w, p.x, p.z, from);\n  p.y = Math.max(p.y, floor + CAMERA.clearance, (water?.(p.x, p.z, from) ?? -Infinity) + CAMERA.overWater);")
    return o
sub('src/systems/camera.ts', cam)
sub('src/systems/death.ts', lambda n,o,t: t+L(o)[1])
def traps(n,o,t):
    return one(L(o)[0], 'damage);\n' if 0 else ');\n', ', { carries: carriedBy(p) });\n')+L(o)[1]
sub('src/systems/dungeonTraps.ts', traps)
sub('src/systems/realityTricks.ts', lambda n,o,t: t+o)
sub('src/systems/strikes.ts', lambda n,o,t: one(o,'leaves: m.leaves, ','leaves: m.leaves, carries: m.carries, '))
sub('src/systems/tactics.ts', lambda n,o,t: ''.join(L(t)[:3])+L(o)[1])
sub('docs/MAP.md', lambda n,o,t: o+t)
sub('docs/DECISIONS.md', lambda n,o,t: t+'\n'+o)
sub('CHANGELOG.md', lambda n,o,t: o+t)
p='src/systems/wet.ts'; t=open(p,encoding='utf8').read()
t=one(t,"/** The height of the water a body at (x, z) stands in, or null:","/** The height of the water a body at (x, z), its feet at `y`, stands in, or null:")
t=one(t,"export function waterOver(g: Game, x: number, z: number): number | null {","export function waterOver(g: Game, x: number, z: number, y?: number): number | null {")
t=one(t,"if (!g.overworld || inDungeon(x, z)) return null;","if (!g.overworld || inDungeon(x, z, y)) return null;")
t=one(t,"waterOver(g, p.x, p.z) : null","waterOver(g, p.x, p.z, p.y) : null")
t=one(t,"!inDungeon(p.x, p.z) && !roofedAt(p.x, p.z)","!inDungeon(p.x, p.z, p.y) && !roofedAt(p.x, p.z, p.y)")
open(p,'w',encoding='utf8').write(t)
p='src/systems/game.ts'; t=open(p,encoding='utf8').read()
open(p,'w',encoding='utf8').write(one(t,"water: (x, z) => waterOver(g, x, z)","water: (x, z, y) => waterOver(g, x, z, y)"))
p='src/render/followCamera.ts'; t=open(p,encoding='utf8').read()
open(p,'w',encoding='utf8').write(one(t,"(x, z) => waterOver(g, x, z)","(x, z, y) => waterOver(g, x, z, y)"))

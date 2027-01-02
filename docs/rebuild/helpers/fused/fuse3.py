import re
def sub(path, fn):
    t=open(path,encoding='utf8').read()
    parts=re.split(r'(<<<<<<< [^\n]*\n.*?\n>>>>>>> [^\n]*\n)', t, flags=re.S); n=0
    for i,p in enumerate(parts):
        m=re.match(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n\Z', p, flags=re.S)
        if m: parts[i]=fn(n,m.group(1),m.group(2)); n+=1
    if n: open(path,'w',encoding='utf8').write(''.join(parts)); print(path,n)
def one(s,a,b):
    assert s.count(a)==1,(a,s.count(a)); return s.replace(a,b)
L=lambda s: s.splitlines(True)
sub('CHANGELOG.md', lambda n,o,t: o+t if n==0 else t)
sub('docs/MAP.md', lambda n,o,t: L(t)[0]+''.join(L(o)[1:])+''.join(L(t)[1:]))
sub('src/render/bodyPush.ts', lambda n,o,t: o+''.join(L(t)[1:]))
def world(n,o,t):
    if n==0: return one(o,'  vWorld = wp.xyz;\n','')+t
    if n==1: return '${SCULPTED_FRAG}'+o
    g=one(o,'(glossOwn.x * (1.0 - 0.8 * coated) + 0.3','(glossOwn.x * (1.0 - 0.8 * coated) + glossSnow + 0.3')
    lines=L(g); i=[k for k,l in enumerate(lines) if 'float glossy' in l][0]
    snow=L(t); j=[k for k,l in enumerate(snow) if 'float glossy' in l][0]
    return ''.join(lines[:i]+snow[:j]+lines[i:])
sub('src/render/shaders/world.ts', world)
def kind(n,o,t):
    if n==0: return L(o)[0]+t
    if n==1: return one(t,'dungeonRoomAt(x, z); //','dungeonRoomAt(x, z, y); //')
    return one(t,'.dungeons.some(({ rect: r }) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1))','.dungeons.some((d) => (storeysOf(d) ? storeysOf(d)!.cut(x, z) : x >= d.rect.x0 && x <= d.rect.x1 && z >= d.rect.z0 && z <= d.rect.z1)))')
sub('src/world/groundKind.ts', kind)

import sys, os, types, itertools, time
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[R, R+'/creatures']
import numpy as np
import gnoph_keh as mod, keykit, selfhit, hitsay
src=open(R+'/creatures/gnoph_keh_blows.py').read()
sk=mod.skeleton(); d=np.load(os.path.join(R,'build','gnoph_keh','mesh.npz'))
lod={n:d[f'{n}0'] for n in ('pos','tris','bi','bw','part')}
a='handR=(-1.04, 0.98, 0.42), elbowR=(-0.95, 0.0, -0.30),'; assert a in src
clips=[]; t=time.time()
for y,z,e in itertools.product((1.08,1.18),(0.20,0.45,0.60),(-0.1,0.15)):
    s=src.replace(a,f'handR=(-1.04, {y}, {z}), elbowR=(-0.95, {e}, -0.30),')
    m=types.ModuleType('b'); exec(compile(s,'b','exec'),m.__dict__)
    c=m.gnoph_maul_2(sk,mod); rot,pos,notes=keykit.solve_clip(mod,sk,c); q=sorted(notes)+keykit.qa(mod,sk,c,rot,pos)
    clips.append((f'y{y} z{z} e{e}',rot,pos))
    if q: print(clips[-1][0],q[:2])
res=selfhit.measure(sk,lod,list(mod.PARTS),clips,jobs=3)
for n,p in res.items():
    print(n, 'FAIL' if hitsay.fails(n,p) else 'ok', ', '.join(f"{'/'.join(k)} {r[0]*100:.1f}@{r[1]} {r[2]}f" for k,r in p.items() if r[0]>0.03))
print(round(time.time()-t),'s')

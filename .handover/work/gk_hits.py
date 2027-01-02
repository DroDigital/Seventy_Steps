"""gk_hits.py <clip> [...]: the exact self-hit pairs of these clips of the Gnoph-keh as keyed now (env FRAMES=a-b only those)."""
import sys, os, time
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[R, R+'/creatures']
import numpy as np
import gnoph_keh as mod, keykit, selfhit, hitsay
sk=mod.skeleton()
d=np.load(os.path.join(R,'build','gnoph_keh','mesh.npz'))
k=0
lod={n:d[f'{n}{k}'] for n in ('pos','tris','bi','bw','part')}
want=sys.argv[1:]
t=time.time(); clips=[]
rng=os.environ.get('FRAMES')
for c in mod.clips(sk):
    if c.name in want or want==['all']:
        rot,pos,notes=keykit.solve_clip(mod,sk,c)
        for line in sorted(notes)+keykit.qa(mod,sk,c,rot,pos): print('WARN',c.name,line)
        a=0
        if rng: a,b=(int(v) for v in rng.split('-')); rot,pos=rot[a:b+1],pos[a:b+1]
        clips.append((c.name,rot,pos)); 
res=selfhit.measure(sk,lod,list(mod.PARTS),clips,jobs=int(os.environ.get('JOBS','2')))
for n,p in res.items():
    print('\n'.join(('FAIL ' if hitsay.fails(n,p) else 'ok   ')+l for l in hitsay.say(n,p)))
print(round(time.time()-t),'s')

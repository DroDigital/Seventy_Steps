import os,sys; S='/tmp/claude-0/s/094454384426/scratchpad'; os.environ['SELFHIT_JOBS']='1'; os.environ['OPENBLAS_NUM_THREADS']='1'
T='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[T,T+'/creatures',S+'/work/fast']
import numpy as np, fasthit, rehit, s7m, selfhit
name,clip,frame,rawp,*paths=sys.argv[1:]; f=int(frame); pair=('foreR','legR')
def pose(path):
    g=rehit.Gate(name,open(path,'rb').read(),only={clip}); b=selfhit.Body(g.sk,g.lod,list(g.mod.PARTS)); _,rot,pos,*more=g.clips[0]
    m=[more[k][f] if len(more)>k else None for k in (0,1)]; b.gone=selfhit.hidden(b,m[0]); p=selfhit.skin(b,*selfhit.dual_quats(g.sk,rot[f],pos[f]),*m); d,into=selfhit.depths(b,p); return g,b,p,d,into
g0,b0,p0,d0,i0=pose(rawp)
print('verts',len(p0),'attrs',[k for k in vars(b0)])
for q in paths:
    g,b,p,d,i=pose(q); par=[b.parts[k] for k in b.part]
    th=[v for v in np.flatnonzero(d>.03) if tuple(sorted((b.parts[b.part[v]],b.parts[i[v]])))==pair]
    print(q[-22:],g.hit[clip].get(pair))
    for v in th[:12]: print('  v',v,par[v],'rest',b.rest[v].round(2),'deep',round(100*d[v],1),'was',round(100*d0[v],1),'moved by',(100*(p[v]-p0[v])).round(1),'into vert',i[v],par[i[v]],'rest',b.rest[i[v]].round(2),'moved',(100*(p[i[v]]-p0[i[v]])).round(1))

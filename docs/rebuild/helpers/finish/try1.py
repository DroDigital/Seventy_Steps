import sys,time,subprocess,json,struct,os
sys.path.insert(0,sys.argv[1]+'/tools/props')
import numpy as np, glb, raster
S='$S'
for id in sys.argv[2:]:
    t0=time.time()
    g=glb.Glb(f'{S}/raw/{id}/whole_plain.glb'); m=g.meshes(); assert len(m)==1; m=m[0]
    p,n,uv,t=glb.welded(m['pos'],m['nrm'],m['uv'],m['tris'])
    # islands: components by shared index
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]]]); k,lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(p),)*2),directed=False)
    q=np.unique(np.round(p,5),axis=0,return_inverse=True)[1].reshape(-1); tw=q[t]; e=np.concatenate([tw[:,[0,1]],tw[:,[1,2]],tw[:,[2,0]]]); 
    k2,_=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(q.max()+1,)*2),directed=False)
    es=np.sort(e,1); u,c=np.unique(es[:,0]*10**7+es[:,1],return_counts=True)
    print(id,len(m['tris']),'tris',len(p),'pts','islands',k,'bodies',k2,'open edges',(c==1).sum(),'edges of >2',(c>2).sum(), 'size',np.ptp(p,axis=0).round(3), f'{time.time()-t0:.1f}s')
    a=np.concatenate([p,n,uv],1).astype('<f4')
    open(f'{S}/finish/in.bin','wb').write(struct.pack('<II',len(p),len(t))+a.tobytes()+t.astype('<u4').tobytes())
    for loose in (False,True):
        lv=[dict(off=o,most=mo,loose=loose) for o,mo in ((.0015,2**30),(.004,2**30),(.012,2**30),(.03,2**30),(.06,2**30))]
        t1=time.time()
        subprocess.run(['node',sys.argv[1]+'/tools/props/levels.mjs',f'{S}/finish/in.bin',f'{S}/finish/out.bin',json.dumps(dict(levels=lv))],check=True)
        b=open(f'{S}/finish/out.bin','rb').read()
        print('  loose' if loose else '  seams',[struct.unpack('<If',b[i*8:i*8+8]) for i in range(5)], f'{time.time()-t1:.1f}s')

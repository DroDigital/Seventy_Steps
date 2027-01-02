"""python3 -I ease_try.py <asset> [out.s7m] [--rounds N]: the skin over a joint gives over more of its length: weights spread along the edges that a pose draws out. First try (level 0 and the others by it)."""
import sys, os, json, subprocess, tempfile, time
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R,S+'/work']
os.environ['OPENBLAS_NUM_THREADS']='2'
import numpy as np, s7m, wear
from scipy.spatial import cKDTree
name=sys.argv[1]; rounds=int(sys.argv[sys.argv.index('--rounds')+1]) if '--rounds' in sys.argv else 200
path=f'{S}/worn/{name}.s7m'; meta,blob=s7m.unpack(open(path,'rb').read()); t=tempfile.mktemp(dir=S+'/work')
poses=json.loads(subprocess.run(['node',S+'/work/mats.mjs',path,t,'20'],capture_output=True,text=True,cwd='/home/user/Seventy_Steps').stdout); nb=len(meta['bones']); M=np.fromfile(t,np.float32).reshape(len(poses),nb,3,4); os.remove(t)
lv=wear.level(meta,blob,0,0.0); P,T,bi,bw=np.asarray(lv['pos'],np.float32),np.asarray(lv['tris'],int),np.asarray(lv['bi'],int),np.asarray(lv['bw'],np.float32); bw=bw/bw.sum(1,keepdims=True)
key=np.round(P/ (1e-5*meta['height'])).astype(np.int64); _,first,of=np.unique(np.concatenate([key],1),axis=0,return_index=True,return_inverse=True); of=of.reshape(-1); p=P[first]
W=np.zeros((len(p),nb),np.float32); np.add.at(W,(np.repeat(np.arange(len(p)),4),bi[first].reshape(-1)),bw[first].reshape(-1)); F=of[T]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,2]!=F[:,0])]
E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0); L=np.linalg.norm(p[E[:,0]]-p[E[:,1]],axis=1); ok=L>1e-4*meta['height']; E,L=E[ok],L[ok]
print(name,len(p),'places',len(E),'edges',len(poses),'poses',nb,'bones')
H=np.concatenate([p,np.ones((len(p),1),np.float32)],1); M=M.astype(np.float32)
def posed(W):
    out=np.empty((len(poses),len(p),3),np.float32)
    B=(W@M.transpose(1,0,2,3).reshape(nb,-1)).reshape(len(p),len(poses),3,4); out=np.einsum('vkrc,vc->kvr',B,H)
    return out
def strain(Q): return np.linalg.norm(Q[:,E[:,0]]-Q[:,E[:,1]],axis=2)/L
t0=time.time(); W0=W.copy()
def say(tag,s): m=s.max(0); print(tag,'edges over 1.5/2/3/5:',[int((m>v).sum()) for v in(1.5,2,3,5)],'length-weighted 99%:',round(float(np.quantile(np.repeat(m,np.maximum((L/L.mean()*4).astype(int),1)),.99)),2),'max',round(float(m.max()),2),round(time.time()-t0,1),'s',flush=True)
s=strain(posed(W)); say('before',s)
deg=np.zeros(len(p)); 
for r in range(rounds):
    if r%5==0: s=strain(posed(W)).max(0); a=np.clip((s-1.25)/1.0,0,1)*1.0
    c=a/np.maximum(L,0.25*np.median(L)); d=np.zeros(len(p)); np.add.at(d,E[:,0],c); np.add.at(d,E[:,1],c); dm=max(float(np.quantile(d[d>0],.99)),1e-9) if (d>0).any() else 1
    c=np.minimum(c/dm,0.5); D=(W[E[:,1]]-W[E[:,0]])*c[:,None]*0.9; n=np.zeros(len(p)); np.add.at(n,E[:,0],c); np.add.at(n,E[:,1],c); k=1/np.maximum(n,1.0)
    G=np.zeros_like(W); np.add.at(G,E[:,0],D); np.add.at(G,E[:,1],-D); W=W+G*k[:,None]
    if r%40==39: say(f'round {r+1}',strain(posed(W)))
top=np.argsort(-W,1)[:,:4]; w4=np.take_along_axis(W,top,1); w4[w4<0.01]=0; w4/=w4.sum(1,keepdims=True); W4=np.zeros_like(W); np.put_along_axis(W4,top,w4,1); say('four bones',strain(posed(W4)))
mv=np.linalg.norm(posed(W4)-posed(W0),axis=2).max(0); print('moved: median',round(float(np.median(mv)),3),'90%',round(float(np.quantile(mv,.9)),3),'most',round(float(mv.max()),3),'m; touched',int((np.abs(W4-W0).max(1)>.02).sum()),'of',len(p))
out=[a for a in sys.argv[2:] if a.endswith('.s7m')]
if out:
    b=bytearray(blob)
    import s7m as fmt
    np.savez(out[0]+'.npz',p=p,W4=W4,W0=W0)
    tree=cKDTree(p)
    for k,lod in enumerate(meta['lods']):
        l=wear.level(meta,blob,k,0.0); q=np.asarray(l['pos'],np.float32); dist,i=tree.query(q,k=3); g=1/np.maximum(dist,1e-5)**2; g/=g.sum(1,keepdims=True); w0=np.zeros((len(q),nb),np.float32); np.add.at(w0,(np.repeat(np.arange(len(q)),4),np.asarray(l['bi'],int).reshape(-1)),np.asarray(l['bw'],np.float32).reshape(-1)); w0/=w0.sum(1,keepdims=True)
        d=np.einsum('vk,vkb->vb',g,(W4-W0)[i]); w=np.clip(w0+d,0,None); top=np.argsort(-w,1)[:,:4]; x=np.take_along_axis(w,top,1); x[x<.01]=0; x/=x.sum(1,keepdims=True); q8=np.floor(x*255).astype(int); q8[:,0]+=255-q8.sum(1)
        n=len(q)*4; b[lod['bi']:lod['bi']+n]=top.astype(np.uint8).tobytes(); b[lod['bw']:lod['bw']+n]=q8.astype(np.uint8).tobytes()
    import struct; raw=open(path,'rb').read(); n=struct.unpack('<I',raw[8:12])[0]; assert len(raw)==12+n+len(b); open(out[0],'wb').write(raw[:12+n]+bytes(b))

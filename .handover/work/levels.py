"""levels.py [id or file ...]: do the farther levels of a model show what the nearest shows at the same place? Points spread over each level, their colour (and how far lit) from the sheet,
each against the mean of the nearest level's about it: how much of the farther surface is far off in every skin"""
import sys,os; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import s7m, numpy as np, wear
from PIL import Image
from scipy.spatial import cKDTree
from concurrent.futures import ProcessPoolExecutor
R='/home/user/Seventy_Steps/public/'; W='/tmp/claude-0/s/094454384426/scratchpad/worn/'
def sheet(m,b,s,skin,T):
    w,h=s['size']; sh=np.zeros((h,w,4),np.uint8)
    for q in s['pieces']:
        if 'skins' in q and skin not in q['skins']: continue
        im=np.asarray(Image.open(T+q['texture']+'.jpg').convert('RGB')); x,y=q['at']; sh[y:y+im.shape[0],x:x+im.shape[1],:3]=im; sh[y:y+im.shape[0],x:x+im.shape[1],3]=0
    for q in s.get('patches',[]):
        if 'skins' in q and skin not in q['skins']: continue
        (x,y),(a,c)=q['at'],q['size']; pal=np.frombuffer(b,np.uint8,q['colours']*4,q['palette']).reshape(-1,4); i=np.frombuffer(b,np.uint8,a*c,q['texels']).reshape(c,a); sh[y:y+c,x:x+a]=pal[i]
    return sh
def pts(L,n,rng):
    T=np.asarray(L['tris']); P=np.asarray(L['pos'])[T].astype(float); uv=np.asarray(L['uv'])[T].astype(float); N=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); A=np.linalg.norm(N,axis=1); N/=np.maximum(A,1e-12)[:,None]
    i=rng.choice(len(T),n,p=A/A.sum()); r=rng.random((n,2)); f=r.sum(1)>1; r[f]=1-r[f]; c=np.column_stack([1-r.sum(1),r])
    return np.einsum('nk,nkd->nd',c,P[i]),np.einsum('nk,nkd->nd',c,uv[i]),N[i],i
def one(f):
    if f.startswith('/'): p,T,name=f,os.path.dirname(f)+'/textures/',os.path.basename(f)[:-4]
    elif f.startswith('people:'): p,T,name=R+'people/'+f[7:]+'.s7m',R+'people/textures/',f
    else: p,T,name=W+f+'.s7m',R+'creatures/textures/',f
    m,b=s7m.unpack(open(p,'rb').read()); s=m.get('sheet')
    if not s: return []
    w,h=s['size']; rng=np.random.default_rng(1); near=pts(wear.level(m,b,0,0.0),150000,rng); H=np.ptp(near[0][:,1]); key=lambda q:np.column_stack([q[0],0.02*H*q[2]]); tree=cKDTree(key(near)); out=[]
    far=[]
    for k in range(1,len(m['lods'])):
        q=pts(wear.level(m,b,k,0.0),30000,rng); d,i=tree.query(key(q),k=10); own=cKDTree(key(q)).query(key(q),k=3)[1]; far.append((q,d,i,own))
    for skin in [q['name'] for q in m['pages']]:
        sh=sheet(m,b,s,skin,T); at=lambda q: sh[np.clip(((1-q[1][:,1])*h).astype(int),0,h-1),np.clip((q[1][:,0]*w).astype(int),0,w-1)].astype(float)
        a=at(near); r=[]
        for q,d,i,own in far:
            c=at(q); lo,hi=a[i].min(1),a[i].max(1); off=np.maximum(np.maximum(lo-c,c-hi),0); col=off[:,:3].max(1); lit=off[:,3]; ok=d[:,0]<0.03*H
            r.append((100*float((col[ok]>70).mean()),100*float((lit[ok]>90).mean()),100*float((c[:,3]>128).mean()),100*float((a[:,3]>128).mean())))
        out.append((name,skin,r))
    return out
if __name__=='__main__':
    ids=sys.argv[1:] or sorted(x[:-4] for x in os.listdir(W) if x.endswith('.s7m'))+['people:'+x[:-4] for x in sorted(os.listdir(R+'people')) if x.endswith('.s7m')]
    with ProcessPoolExecutor(2) as pool:
        for rows in pool.map(one,ids):
            for n,s,r in rows: print(n.ljust(24),s.ljust(9),'  '.join(f'off {c:5.2f} %  lit off {l:5.2f} % (lit {x:5.2f}, near {y:5.2f})' for c,l,x,y in r),flush=True)

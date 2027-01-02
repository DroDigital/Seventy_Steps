"""blackread.py [id ...]: how many triangles of each level read black (under 5 of 255 at all of seven places) from each skin's sheet, where the nearest level's share is the measure"""
import sys,os; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import s7m, numpy as np, wear
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
R='/home/user/Seventy_Steps/public/'; W='/tmp/claude-0/s/094454384426/scratchpad/worn/'
AT=np.array([[1,1,1],[4,1,1],[1,4,1],[1,1,4],[2,2,.5],[.5,2,2],[2,.5,2]],float); AT/=AT.sum(1,keepdims=True)
def one(f):
    if f.startswith('/'): return two(f)
    p,T=(R+'people/'+f,R+'people/textures/') if f.startswith('people:') else (W+f,R+'creatures/textures/')
    if f.startswith('people:'): p=R+'people/'+f[7:]
    return look(f,p,T)
def two(f):
    return look(os.path.basename(f),f,os.path.dirname(f)+'/textures/')
def look(f,p,T):
    m,b=s7m.unpack(open(p,'rb').read()); s=m.get('sheet')
    if not s: return []
    w,h=s['size']; out=[]
    for skin in [q['name'] for q in m['pages']]:
        sh=np.zeros((h,w,3),np.uint8)
        for q in s['pieces']:
            if 'skins' in q and skin not in q['skins']: continue
            im=np.asarray(Image.open(T+q['texture']+'.jpg').convert('RGB')); x,y=q['at']; sh[y:y+im.shape[0],x:x+im.shape[1]]=im
        for q in s.get('patches',[]):
            if 'skins' in q and skin not in q['skins']: continue
            (x,y),(a,c)=q['at'],q['size']; pal=np.frombuffer(b,np.uint8,q['colours']*4,q['palette']).reshape(-1,4); i=np.frombuffer(b,np.uint8,a*c,q['texels']).reshape(c,a); sh[y:y+c,x:x+a]=pal[i][...,:3]
        r=[]
        for k in range(len(m['lods'])):
            L=wear.level(m,b,k,0.0); uv=np.asarray(L['uv'])[np.asarray(L['tris'])]; P=np.asarray(L['pos'])[np.asarray(L['tris'])]
            c=np.einsum('sk,tkd->tsd',AT,uv); x=np.clip((c[...,0]*w).astype(int),0,w-1); y=np.clip(((1-c[...,1])*h).astype(int),0,h-1)
            bad=(sh[y,x].max(-1)<5).all(1); A=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1); r.append((int(bad.sum()),100*float(A[bad].sum()/A.sum())))
        out.append((f[:-4],skin,r))
    return out
if __name__=='__main__':
    ids=[a if a.startswith('/') else a+'.s7m' for a in sys.argv[1:]] or sorted(os.listdir(W))+['people:'+q for q in sorted(os.listdir(R+'people')) if q.endswith('.s7m')]
    ids=[i for i in ids if i.endswith('.s7m')]
    with ProcessPoolExecutor(2) as pool:
        for rows in pool.map(one,ids):
            for n,s,r in rows:
                if max(x[1] for x in r)>0.02: print(n.ljust(26),s.ljust(9),'  '.join(f'{c:5d} ({a:5.2f} %)' for c,a in r),'  <-- farther levels' if max(x[1] for x in r[1:])>2*r[0][1]+0.05 else '',flush=True)

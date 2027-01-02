# the light on her ropes, old page against new sheet, weighted by surface
import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, wear_source, wear_sheet, wear, wear_retouch as w
S='/tmp/claude-0/s/094454384426/scratchpad/'
B=np.array([[a/8,b/8,1-a/8-b/8] for a in range(9) for b in range(9-a)])
def rope(name):
    m,b=s7m.unpack(open(S+name+'/shub_niggurath.s7m','rb').read()); L=wear.level(m,b,0,0.0); P,T,U=L['pos'],L['tris'],L['uv']
    names=[q['name'] for q in m['bones']]; own=np.array([n.startswith(('rope','root')) for n in names]); wt=(own[L['bi']]*L['bw']).sum(1)/L['bw'].sum(1); s=(wt[T].min(1)>.9)
    if name=='worn': img=wear_sheet.Sheet.read(m,b).composed(None)
    else:
        p=m['pages'][0]; n=p['size']; raw=b.bytes if hasattr(b,'bytes') else bytes(b.data) if hasattr(b,'data') else bytes(b)
        pal=np.frombuffer(raw,'u1',p['colours']*4,p['palette']).reshape(-1,4); img=pal[np.frombuffer(raw,'u1',n*n,p['texels']).reshape(n,n)]
    H,W=img.shape[:2]; c=np.einsum('bk,tkd->tbd',B,U[T[s]]); x=(c[...,0]*W).astype(int).clip(0,W-1); y=((1-c[...,1])*H).astype(int).clip(0,H-1)
    area=np.linalg.norm(np.cross(P[T[s][:,1]]-P[T[s][:,0]],P[T[s][:,2]]-P[T[s][:,0]]),axis=1)/2
    lab=w.lab(img[y,x,:3].astype(float)); l=lab[...,0].ravel(); g=np.repeat(area,len(B)); o=np.argsort(l); cs=np.cumsum(g[o])/g.sum()
    ao=np.repeat((L['ao'][T[s]].astype(float)@B.T)/255 if L['ao'].max()>1 else L['ao'][T[s]]@B.T,1).ravel()
    return [round(float(l[o][np.searchsorted(cs,q)]),3) for q in (.1,.25,.5,.75,.9,.95,.98)], round(float((g*(l>.7)).sum()/g.sum()),3), round(float((g*ao).sum()/g.sum()),3), s.sum()
for n in ('bare','worn'): print(n, rope(n))

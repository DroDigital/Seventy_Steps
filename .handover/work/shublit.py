# which parts of the old and the new body are lit of themselves, by place
import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, wear_source, wear_sheet, wear
S='/tmp/claude-0/s/094454384426/scratchpad/'
for name in ('bare','worn'):
    m,b=s7m.unpack(open(S+name+'/shub_niggurath.s7m','rb').read()); L=wear.level(m,b,0,0.0); P,T,U,part=L['pos'],L['tris'],L['uv'],L['part']
    if name=='worn': img=wear_sheet.Sheet.read(m,b).composed(None)
    else:
        p=m['pages'][0]; n=p['size']; raw=b.bytes if hasattr(b,'bytes') else bytes(b.data) if hasattr(b,'data') else bytes(b)
        pal=np.frombuffer(raw,'u1',p['colours']*4,p['palette']).reshape(-1,4); img=pal[np.frombuffer(raw,'u1',n*n,p['texels']).reshape(n,n)]
    H,W=img.shape[:2]; c=U[T].mean(1); x=(c[:,0]*W).astype(int).clip(0,W-1); y=((1-c[:,1])*H).astype(int).clip(0,H-1); a=img[y,x,3]
    print(name, img.shape, 'alpha histogram', np.histogram(a,[0,1,32,64,128,192,256])[0], 'by part', {int(k):int(((a>60)&(part[T[:,0]]==k)).sum()) for k in np.unique(part[T[(a>60)]][:,0])} if (a>60).any() else {})
    area=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1)/2
    for k in np.unique(part): 
        s=(part[T[:,0]]==k)
        if s.any() and (a[s]>60).any(): q=P[T[s&(a>60)]].mean(1); print('  part',int(k),'lit',int((s&(a>60)).sum()),'of',int(s.sum()),'area',area[s&(a>60)].sum().round(3),'y',q[:,1].min().round(2),q[:,1].max().round(2), img[y,x][s&(a>60)].mean(0).round())

# where on the generator's Nathaniel the stray pale bits on the game's body come from
import sys, json, io
sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from PIL import Image
import s7m, wear, mend
from source import BUILD, Source
S='/tmp/claude-0/s/094454384426/scratchpad'
meta,blob=s7m.unpack(open(sys.argv[1],'rb').read())
sh=meta['sheet']; print(sh['size'],[(q['texture'],q['at'],q['size']) for q in sh['pieces']])
L=wear.level(meta,blob,0,0)
P=np.asarray(L['pos'],float); T=np.asarray(L['tris']).reshape(-1,3); UV=np.asarray(L['uv'],float); N=np.asarray(L['nrm'],float)
h=P[:,1].max(); Q=P/h
C=Q[T].mean(1); n=N[T].mean(1)
W,H=sh['size']; uv=UV[T].mean(1)
print('uv',UV.min(0),UV.max(0))
q=sh['pieces'][0]
px=uv[:,0]*W-q['at'][0]; py=uv[:,1]*H-q['at'][1]
cast=json.loads(open('/home/user/Seventy_Steps/tools/people/sources.json').read())['cast']
cast={c['id']:c for c in cast} if isinstance(cast,list) else cast
b=Source(BUILD/f"{cast['nathaniel']['selected']}.glb")
p=mend.Page(b.P,b.T,b.UV,b.tex)
box=[float(a) for a in sys.argv[2].split(',')]
s=(C[:,0]>box[0])&(C[:,0]<box[1])&(C[:,1]>box[2])&(C[:,1]<box[3])&(n[:,2]<-0.3)
k=p.rgb.shape[1]/q['size'][0]
for flip in (0,1):
    yy=(py if not flip else H-py)*k; xx=px*k
    ok=(xx>=0)&(xx<p.rgb.shape[1]-1)&(yy>=0)&(yy<p.rgb.shape[0]-1)
    d=np.full(len(C),np.nan)
    a=np.full((len(C),3),np.nan); a[ok]=p.at[yy[ok].astype(int),xx[ok].astype(int)]
    d=np.linalg.norm(a-C,axis=1)
    print('flip',flip,'median distance',np.nanmedian(d))
    if np.nanmedian(d)<0.05:
        now=np.asarray(Image.open(S+'/work/people_fit/textures/nathaniel.jpg').convert('RGB'))
        kk=now.shape[1]/q['size'][0]
        for i in np.flatnonzero(s&ok):
            if d[i]>0.012 or 1:
                c=now[int(yy[i]/k*kk),int(xx[i]/k*kk)]
                area=np.linalg.norm(np.cross(Q[T[i,1]]-Q[T[i,0]],Q[T[i,2]]-Q[T[i,0]]))/2
                if np.ptp(c)<10 and c.mean()>80: print(i,np.round(C[i],3),'from',np.round(a[i],3),'d',round(d[i],3),'way',np.round(p.way[int(yy[i]),int(xx[i])],2),'was',p.rgb[int(yy[i]),int(xx[i])],'now',c,'area',round(area*1e6,1))

"""python3 -I sat.py: how much colour of its own each part of the investigator's picture has, as the companion's tint measures it, by the area of the faces"""
import sys, json; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, s7m
from PIL import Image
meta,blob=s7m.unpack(open('/home/user/Seventy_Steps/public/people/investigator.s7m','rb').read()); b=bytes(blob); l=meta['lods'][0]
box=np.array(meta['box']); q=np.frombuffer(b,'<i2',l['verts']*3,l['pos']).reshape(-1,3); P=box[:3]+(q+32768.0)/65535*(box[3:]-box[:3])
uv=np.frombuffer(b,'<u2',l['verts']*2,l['uv']).reshape(-1,2)/65535.0
T=np.frombuffer(b,s7m.named(l['verts']),l['tris']*3,l['idx']).reshape(-1,3).astype(int)
sh=meta['sheet']; W,H=sh['size']; sheet=np.zeros((H,W,3),np.uint8)
for p in sh['pieces']:
    im=Image.open(f"/home/user/Seventy_Steps/public/people/textures/{p['texture']}.jpg").convert('RGB'); x,y=p['at']; w,h=p['size'] if isinstance(p['size'],list) else (p['size'],)*2
    if im.size!=(w,h): im=im.resize((w,h))
    sheet[y:y+h,x:x+w]=np.asarray(im)
for p in sh['patches']:
    x,y=p['at']; w,h=p['size']; pal=np.frombuffer(b,np.uint8,p['colours']*4,p['palette']).reshape(-1,4); tx=np.frombuffer(b,np.uint8,w*h,p['texels']).reshape(h,w); sheet[y:y+h,x:x+w]=pal[tx][...,:3]
m=uv[T].mean(1); c=sheet[np.clip(((1-m[:,1])*H).astype(int),0,H-1),np.clip((m[:,0]*W).astype(int),0,W-1)]/255.0
a=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1); mid=P[T].mean(1); h=P[:,1].max(); y=mid[:,1]/h; r=np.hypot(mid[:,0],mid[:,2])
most=c.max(1); own=(most-c.min(1))/(most+0.12); lum=c@[.299,.587,.114]; warm=c[:,0]-c[:,2]
patch=np.zeros(len(T),bool); px=np.stack([m[:,0]*W,(1-m[:,1])*H],1)
for p in sh['patches']:
    x,yy=p['at']; w,hh=p['size']; patch|=(px[:,0]>=x)&(px[:,0]<x+w)&(px[:,1]>=yy)&(px[:,1]<yy+hh)
arm=np.abs(mid[:,0])>0.24
def say(n,k):
    o=np.argsort(own[k]); w=np.cumsum(a[k][o])/a[k].sum(); f=lambda t: own[k][o][min(len(w)-1,np.searchsorted(w,t))]
    print(n.ljust(22),'faces',int(k.sum()),'own p5 %.2f p25 %.2f p50 %.2f p75 %.2f p95 %.2f'%tuple(f(t) for t in (.05,.25,.5,.75,.95)),'light %.2f'%((lum[k]*a[k]).sum()/a[k].sum()))
say('hat',(y>0.93)&~patch); say('face and hair',(y>0.86)&(y<0.92)&~patch); say('coat, body',(y>0.62)&(y<0.80)&~patch&~arm); say('sleeves',(y>0.55)&(y<0.80)&~patch&arm); say('skirt',(y>0.32)&(y<0.52)&~patch&~arm); say('trousers',(y>0.145)&(y<0.24)&~patch); say('boots',(y<0.11)&~patch); say("the code's own",patch)

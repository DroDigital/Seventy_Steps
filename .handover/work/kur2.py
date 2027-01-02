import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, s7m
from PIL import Image
meta,blob=s7m.unpack(open('/home/user/Seventy_Steps/public/people/kuranes.s7m','rb').read()); b=bytes(blob); l=meta['lods'][0]
box=np.array(meta['box']); q=np.frombuffer(b,'<i2',l['verts']*3,l['pos']).reshape(-1,3); P=box[:3]+(q+32768.0)/65535*(box[3:]-box[:3])
uv=np.frombuffer(b,'<u2',l['verts']*2,l['uv']).reshape(-1,2)/65535.0; T=np.frombuffer(b,s7m.named(l['verts']),l['tris']*3,l['idx']).reshape(-1,3).astype(int)
tex=np.asarray(Image.open('/home/user/Seventy_Steps/public/people/textures/kuranes.jpg').convert('RGB')).astype(float)
S=tex.shape[0]; H=meta['height']
mid=P[T].mean(1); n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); n/=np.linalg.norm(n,axis=1,keepdims=True)
# sample each triangle densely, darkest place relative to the median about
g=[(a,c,20-a-c) for a in range(21) for c in range(21-a)]; w=np.array(g)/20
on=np.flatnonzero((n[:,2]<-0.3)&(mid[:,1]>0.1*H)&(mid[:,1]<0.62*H))
at=np.einsum('kc,tcd->tkd',w,uv[T[on]]); c=tex[np.clip(((1-at[...,1])*S).astype(int),0,S-1),np.clip((at[...,0]*S).astype(int),0,S-1)]@[.299,.587,.114]
low=c.min(1); bad=on[low<70]; print(len(on),len(bad))
for t in bad[:12]:
    print(t,np.round(mid[t],3),'y/H',round(mid[t,1]/H,3),'uv px',np.round(uv[T[t]]*S).astype(int).tolist(),'metres',np.round(np.linalg.norm(P[T[t]]-P[T[t][[1,2,0]]],axis=1),3))
t=bad[np.argmax(np.linalg.norm(P[T[bad]]-P[T[bad][:,[1,2,0]]],axis=2).max(1))]; c0=(uv[T[t]].mean(0)*S); x,y=int(c0[0]),int(S-c0[1]); r=90
crop=tex[max(0,y-r):y+r,max(0,x-r):x+r].astype(np.uint8); im=Image.fromarray(crop).resize((crop.shape[1]*5,crop.shape[0]*5),Image.NEAREST)
from PIL import ImageDraw
d=ImageDraw.Draw(im); ox,oy=max(0,x-r),max(0,y-r)
near=[k for k in range(len(T)) if np.all(np.abs(uv[T[k]].mean(0)*S-c0)<r)]
for k in near: d.polygon([((u*S-ox)*5,((1-v)*S-oy)*5) for u,v in uv[T[k]]],outline=(255,0,0) if k in set(bad.tolist()) else (0,160,255))
im.save('/tmp/claude-0/s/094454384426/scratchpad/shots/kur_uv.png'); print(im.size)
print('----')
here=[t for t in bad if 0.36<mid[t,1]/H<0.50 and n[t,2]<-0.5]
for t in here[:20]:
    e=np.linalg.norm(P[T[t]]-P[T[t][[1,2,0]]],axis=1); a=0.5*np.linalg.norm(np.cross(P[T[t][1]]-P[T[t][0]],P[T[t][2]]-P[T[t][0]]))
    print(t,'x',round(mid[t,0]/H,3),'y',round(mid[t,1]/H,3),'uv',np.round(uv[T[t]]*S).astype(int).tolist(),'edges',np.round(e,3),'wide mm',round(2000*a/e.max(),1))
if here:
    t=here[0]; c0=(uv[T[t]].mean(0)*S); x,y=int(c0[0]),int(S-c0[1]); r=70
    crop=tex[max(0,y-r):y+r,max(0,x-r):x+r].astype(np.uint8); im=Image.fromarray(crop).resize((crop.shape[1]*6,crop.shape[0]*6),Image.NEAREST); d=ImageDraw.Draw(im); ox,oy=max(0,x-r),max(0,y-r)
    for k in range(len(T)):
        if np.all(np.abs(uv[T[k]].mean(0)*S-c0)<r): d.polygon([((u*S-ox)*6,((1-v)*S-oy)*6) for u,v in uv[T[k]]],outline=(255,0,0) if k in here else (0,160,255))
    im.save('/tmp/claude-0/s/094454384426/scratchpad/shots/kur_uv2.png')

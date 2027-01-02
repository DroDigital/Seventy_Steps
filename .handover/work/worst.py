"""python3 -I worst.py <out.png> <asset> [--n 4] [--poses clip:f,...] [--new dir] [--old dir] [--h 420] [--drawn]: the places a body is drawn out the most as it moves (work/moving/<asset>.json), old above, new below,
each seen from where it was found, from about twice its size away (at the nearest 1.6 m)."""
import sys, os, json
S='/tmp/claude-0/s/094454384426/scratchpad'; A=sys.argv[1:]
def take(f,d):
    if f in A: i=A.index(f); v=A[i+1]; del A[i:i+2]; return v
    return d
n,h,new,old,asked=int(take('--n','4')),int(take('--h','420')),take('--new',S+'/eased'),take('--old',S+'/worn'),take('--poses',''); src=take('--src',S+'/work/moving'); ntex=take('--newtex',''); at_px=take('--pick',''); drawn='--drawn' in A; A=[a for a in A if a!='--drawn']
out,name=A; sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear
from PIL import Image, ImageDraw
from posesee import posed, paint, grain, piece_of
from view import pages_of
d=json.load(open(f'{src}/{name}.json')); H=d['height']; rows=sorted([r for r in d['rows'][1:] if r['at']],key=lambda r:-r['side']); pick=[]; seen=set()
if asked:
    for a in asked.split(';'): p,y,at,sd=a.split('@'); pick.append(dict(pose=p,yaw=float(y),at=[float(v) for v in at.split(',')],side=float(sd)))
else:
    for r in rows:
        c=r['pose'].split(':')[0].split('@')[0]
        if c in seen: continue
        seen.add(c); pick.append(r)
        if len(pick)==n: break
def body(path):
    meta,blob=s7m.unpack(open(path,'rb').read()); lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); uv[:,1]=1-uv[:,1]; T=np.asarray(lv['tris'],int); img=pages_of(meta,blob,'base')[...,:3].astype(np.float32) if meta.get('sheet') else None
    return path,uv,T,img,np.asarray(lv['pos'],float),meta
def shot(b,Q,r):
    path,uv,T,img,P0,meta=b; at=np.array(r['at']); far=max(min(1.6,1.1*H+.3),2.1*r['side'],.35*H if H<3 else 0); y=np.radians(r['yaw']); eye=at+far*np.array([np.sin(-y)*-1*-1,0.22,np.cos(y)]) if False else at+far*np.array([-np.sin(y),0.2,np.cos(y)])
    f=at-eye; f/=np.linalg.norm(f); rt=np.cross(f,[0,1,0]); rt/=np.linalg.norm(rt); up=np.cross(rt,f); k=h/2/np.tan(np.radians(56)/2); dd=Q-eye; z=dd@f; iz=np.where(z>0.1,1/np.maximum(z,0.1),-1); sx,sy=h/2+dd@rt*k*np.maximum(iz,0),h/2-dd@up*k*np.maximum(iz,0)
    o=np.full((h,h,3),58,np.float32); zb=np.zeros((h,h)); ids=np.full((h,h),-1,np.int32); N=np.cross(Q[T[:,1]]-Q[T[:,0]],Q[T[:,2]]-Q[T[:,0]]); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9); sh=(0.62+0.38*np.clip(-(N@f),0,1))[:,None]
    paint(sx,sy,iz,T,uv[T],img,np.repeat(sh,3,1),0,o,zb,ids); on=ids>=0; o[on]*=np.repeat(sh,3,1)[ids[on]]*1.35
    if at_px: u,v=map(int,at_px.split(',')); i=int(ids[v,u]); print(path,'tri',i,'colour',o[v,u].round(),'rest',P0[T[i]].mean(0).round(3),'posed',Q[T[i]].mean(0).round(3),'edges',np.linalg.norm(Q[T[i]]-Q[np.roll(T[i],1)],axis=1).round(3),np.linalg.norm(P0[T[i]]-P0[np.roll(T[i],1)],axis=1).round(3),'uv',(uv[T[i]]*img.shape[1::-1]).round().tolist())
    return o
bs=[]
for v,tex in ((old,''),(new,ntex)):
    if tex: os.environ['TEX']=tex; import wear_sheet; wear_sheet._pictures.clear()
    bs.append(body(f'{v}/{name}.s7m'))
poses=[r['pose'] for r in pick]; cols=[]
Q=[posed(b[0],poses) for b in bs]
for i,r in enumerate(pick): cols.append(np.concatenate([shot(b,q[i],r) for b,q in zip(bs,Q)],0))
im=Image.fromarray(np.clip(np.concatenate(cols,1),0,255).astype(np.uint8)); dr=ImageDraw.Draw(im)
for i,r in enumerate(pick): dr.text((i*h+5,4),f"{name} {r['pose']} from {r['yaw']:.0f}",fill=(255,230,90)); dr.text((i*h+5,h+4),'new',fill=(255,230,90))
im.save(out); print(out,im.size)

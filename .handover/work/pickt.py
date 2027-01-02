"""pickt.py <s7m> <eye> <at> <fov> <h> u,v [u,v ...]: what a dot of a posesee.py picture (rest pose) lies on."""
import sys,os; S='/tmp/claude-0/s/094454384426/scratchpad'; path,eye,at,fov,hh,*pts=sys.argv[1:]; sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear, posesee as V
from view import pages_of
meta,blob=s7m.unpack(open(path,'rb').read()); lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); uv[:,1]=1-uv[:,1]; T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float); sheet=meta['sheet']; size=np.array(sheet['size'],float); of=V.piece_of(sheet,uv,T); lo,hi,area=V.grain(P,T,uv,size); img=pages_of(meta,blob,'base')[...,:3].astype(np.float32)
eye,at=[np.array([float(v) for v in s.split(',')]) for s in (eye,at)]; h=int(hh); f=at-eye; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); up=np.cross(r,f); k=h/2/np.tan(np.radians(float(fov))/2); d=P-eye; z=d@f; iz=np.where(z>.05,1/np.maximum(z,.05),-1); sx,sy=h/2+d@r*k*np.maximum(iz,0),h/2-d@up*k*np.maximum(iz,0)
o=np.zeros((h,h,3),np.float32); ids=np.full((h,h),-1,np.int32); V.paint(sx,sy,iz,T,uv[T],img,np.zeros((len(T),3)),1,o,np.zeros((h,h)),ids)
for p in pts:
    u,v=map(int,p.split(',')); t=ids[v,u]; x=uv[T[t]]*size; q=sheet['pieces'][of[t]]; print(p,'tri',t,q['texture'],'at',P[T[t]].mean(0).round(2).tolist(),'edges cm',(100*np.linalg.norm(P[T[t]]-P[np.roll(T[t],1)],axis=1)).round(1).tolist(),'texels/m worst',round(lo[t]),'best',round(hi[t]),'on the piece',((x-np.array(q['at']))).round(1).tolist())

"""seenfine.py <out.png> <s7m> <texdir> [clip:frame ...]: looks round a body at 5 mm a dot (or its height/900): its picture (brightened), and how fine the picture is as SEEN there, over 2 % of its height, against the 70th percentile of what is seen of it (grey as fine, red half, white a quarter)."""
import sys,os; S='/tmp/claude-0/s/094454384426/scratchpad'
out,path,tex,*poses=(sys.argv[1:]+['']*3)[:max(3,len(sys.argv)-1)]; poses=[p for p in poses if p] or ['rest:0']; tex=tex or os.environ.get('TEX',''); sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; os.environ['POSETEX']=tex; os.environ['TEX']=tex
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear; from PIL import Image; from scipy.ndimage import gaussian_filter as G; import posesee as V; from view import pages_of
YAWS=[int(v) for v in os.environ.get('YAWS','0,60,120,180,240,300').split(',')]
def looks(path,poses,yaws=YAWS,hh=900):
    meta,blob=s7m.unpack(open(path,'rb').read()); lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); T=np.asarray(lv['tris'],int); img=pages_of(meta,blob,'base')[...,:3].astype(np.float32); uv[:,1]=1-uv[:,1]
    for n,P in zip(poses,V.posed(path,poses)):
        mid=(P.min(0)+P.max(0))/2; rad=np.linalg.norm(P-mid,axis=1).max()
        for yaw in yaws:
            y,p=np.radians(yaw),.09; e=mid+np.array([np.sin(y)*np.cos(p),np.sin(p),np.cos(y)*np.cos(p)])*rad*6; f=(mid-e)/np.linalg.norm(mid-e); rr=np.cross(f,[0,1,0]); rr/=np.linalg.norm(rr); up=np.cross(rr,f); k=hh/2/(rad/6)*.98/rad*rad/1; k=hh/2*6*.98; d=P-e; z=d@f; sx,sy=hh/2+d@rr*k/z,hh/2-d@up*k/z
            o=np.zeros((hh,hh,3),np.float32); ids=np.full((hh,hh),-1,np.int32); V.paint(sx,sy,1/z,T,uv[T],img,img[0,:1].repeat(len(T),0),0,o,np.zeros((hh,hh)),ids); on=ids>=0
            L=(o.mean(2)/255)**.6; w=on.astype(np.float32); blur=lambda v,s:G(v*w,s)/np.maximum(G(w,s),1e-3)
            edge=G(w,2.5)>.97; fine=np.abs(L-blur(L,2.0))/np.maximum(blur(L,10),.08); w2=(edge&on).astype(np.float32); s=.011*meta['height']*k/(rad*6); fine=G(fine*w2,s)/np.maximum(G(w2,s),1e-3)
            yield n,yaw,o,on,fine,ids
if __name__=='__main__':
    R=list(looks(path,poses)); top=np.percentile(np.concatenate([f[on] for _,_,_,on,f,_ in R]),70); cells=[]; tot=[]
    for n,yaw,o,on,f,_ in R:
        g=f/top; tot.append(g[on]); h=np.stack([np.interp(g,[.2,.45,.75],[255,220,120]),np.interp(g,[.2,.45,.75],[255,40,120]),np.interp(g,[.2,.45,.75],[255,40,120])],2); h[~on]=58; b=np.clip(o*1.8,0,255); b[~on]=58; ys,xs=np.nonzero(on); cells.append((n,yaw,np.concatenate([b,h],0)))
    t=np.concatenate(tot); print('seen under .8 .65 .5 .35:',[round(float((t<v).mean()),3) for v in(.8,.65,.5,.35)])
    Image.fromarray(np.concatenate([c for _,_,c in cells],1).astype(np.uint8)).save(out)

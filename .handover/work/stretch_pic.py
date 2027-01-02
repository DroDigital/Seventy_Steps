"""python3 -I stretch_pic.py <out.png> [--h 520] [--cols 4] asset@yaw@pitch[@x0,x1,y0,y1 shares of the height, seen] ... : each as worn, and beside it with what is drawn out over it in magenta."""
import sys, os
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
os.environ.setdefault('NUMBA_CACHE_DIR', S+'/work/numba')
sys.path[:0]=[S+'/work',R,R+'/creatures']
import numpy as np
from PIL import Image, ImageDraw
import see
sys_argv,sys.argv=sys.argv,['x','__none__']
import importlib.util
src=open(S+'/work/stretch_seen.py').read().split('rows=[]')[0].replace('@njit(cache=True)','@njit')
ns={'__name__':'ss'}; exec(compile(src,'ss','exec'),ns)
args=sys_argv[1:]; out=args.pop(0); H=520; cols=4
if '--h' in args: i=args.index('--h'); H=int(args[i+1]); del args[i:i+2]
if '--cols' in args: i=args.index('--cols'); cols=int(args[i+1]); del args[i:i+2]
cells=[]
for a in args:
    q=a.split('@'); name,yaw,pitch=q[0],float(q[1]),float(q[2]); box=[float(v) for v in q[3].split(',')] if len(q)>3 else None
    old=name.startswith('old:')
    P,T,UV,img,_,h=see.thing(name)[:6]
    P=np.asarray(P,float); T=np.asarray(T)
    X,Y,Z=ns['turned'](P,yaw,pitch)
    x0,x1,y0,y1=(X.min(),X.max(),Y.min(),Y.max()) if box is None else (box[0]*h,box[1]*h,box[2]*h,box[3]*h)
    k=H/(y1-y0); w=int((x1-x0)*k)
    o=ns['ids']((X-x0)*k,(y1-Y)*k,Z*k,T.astype(np.int64),w,H,False)
    pic=np.full((H,w,3),58,np.uint8); on=o>=0; yy,xx=np.nonzero(on); t=o[on]
    A=np.stack([(X-x0)*k,(y1-Y)*k],1); a_,b_,c_=A[T[t,0]],A[T[t,1]],A[T[t,2]]; px,py=xx+.5,yy+.5
    ar=(b_[:,0]-a_[:,0])*(c_[:,1]-a_[:,1])-(c_[:,0]-a_[:,0])*(b_[:,1]-a_[:,1])
    p=((b_[:,0]-px)*(c_[:,1]-py)-(c_[:,0]-px)*(b_[:,1]-py))/ar; q_=((c_[:,0]-px)*(a_[:,1]-py)-(a_[:,0]-px)*(c_[:,1]-py))/ar; r=1-p-q_
    uv=UV[t,0]*p[:,None]+UV[t,1]*q_[:,None]+UV[t,2]*r[:,None]; ih,iw=img.shape[:2]
    col=img[np.clip(((1-uv[:,1])*ih).astype(int),0,ih-1),np.clip((uv[:,0]*iw).astype(int),0,iw-1),:3]
    col=np.asarray(col,float); col=col*255 if col.max()<=1.01 else col
    pic[yy,xx]=np.clip(col,0,255); two=pic.copy()
    if not old and ':' not in name:
        bad=ns['stretch'](name)[3]; m=bad[t]; two[yy[m],xx[m]]=(two[yy[m],xx[m]]*0.45+np.array([255,0,255])*0.55).astype(np.uint8)
        pic=np.concatenate([pic,np.zeros((H,3,3),np.uint8),two],1)
    im=Image.fromarray(np.concatenate([np.zeros((16,pic.shape[1],3),np.uint8),pic])); ImageDraw.Draw(im).text((3,2),a,fill=(255,255,0)); cells.append(im)
rows=[cells[i:i+cols] for i in range(0,len(cells),cols)]
W=max(sum(c.width+6 for c in r) for r in rows); full=Image.new('RGB',(W,sum(max(c.height for c in r)+6 for r in rows))); y=0
for r in rows:
    x=0
    for c in r: full.paste(c,(x,y)); x+=c.width+6
    y+=max(c.height for c in r)+6
full.save(out); print(out,full.size)

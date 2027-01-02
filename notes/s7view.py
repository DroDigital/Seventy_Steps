"""s7view: draws a sculpt's file with a plain z-buffer, so that it can be looked at without a browser: s7view.py <file> <out.png> [level] [yaw:pitch ...]"""
import sys, io
sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures')
import numpy as np, s7m
from PIL import Image
f,out=sys.argv[1:3]; lvl=int(sys.argv[3]) if len(sys.argv)>3 else 0; views=sys.argv[4:] or ['20:15','200:15','20:-25','20:70']
meta,blob=s7m.unpack(open(f,'rb').read()); b=bytes(blob); L=meta['lods'][lvl]; n,t=L['verts'],L['tris']
d=s7m.lod(meta,blob,lvl); P=d['pos']; T=d['tris']
nr=np.frombuffer(b,np.int8,n*4,L['nrm']).reshape(n,4)[:,:3]/127.; uv=np.frombuffer(b,'<u2',n*2,L['uv']).reshape(n,2)/65535.
own=d['bi'][:,0]/255.
pic=meta['sculpt']['picture']; im=np.asarray(Image.open(io.BytesIO(b[pic['at']:pic['at']+pic['bytes']])).convert('RGB')).astype(float)/255; S=len(im)
W=420; cols=[]
for v in views:
    y,p=[np.radians(float(x)) for x in v.split(':')]
    R=np.array([[np.cos(y),0,-np.sin(y)],[0,1,0],[np.sin(y),0,np.cos(y)]]); X=np.array([[1,0,0],[0,np.cos(p),-np.sin(p)],[0,np.sin(p),np.cos(p)]])
    M=X@R; q=P@M.T; m=nr@M.T; c=(q.min(0)+q.max(0))/2; s=.92*W/max((q.max(0)-q.min(0))[:2]); sx=(q[:,0]-c[0])*s+W/2; sy=W/2-(q[:,1]-c[1])*s
    img=np.zeros((W,W,3))+.13; zb=np.full((W,W),-1e9)
    for tri in T:
        x0,x1=int(max(0,sx[tri].min())),int(min(W-1,sx[tri].max()+1)); y0,y1=int(max(0,sy[tri].min())),int(min(W-1,sy[tri].max()+1))
        if x1<x0 or y1<y0: continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1)); ax,bx,cx=sx[tri]; ay,by,cy=sy[tri]; D=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(D)<1e-9: continue
        u=((by-cy)*(gx-cx)+(cx-bx)*(gy-cy))/D; w=((cy-ay)*(gx-cx)+(ax-cx)*(gy-cy))/D; r=1-u-w; k=(u>=-.01)&(w>=-.01)&(r>=-.01)
        if not k.any(): continue
        z=u*q[tri[0],2]+w*q[tri[1],2]+r*q[tri[2],2]; k&=z>zb[gy,gx]
        if not k.any(): continue
        B=np.stack([u,w,r],-1)[k]; U=B@uv[tri]; N=B@m[tri]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
        col=im[np.clip(((1-U[:,1])*S).astype(int),0,S-1),np.clip((U[:,0]*S).astype(int),0,S-1)]
        l=.35+.65*np.abs(N@np.array([.3,.5,.81])); g=(B@own[tri])[:,None]
        yy,xx=gy[k],gx[k]; img[yy,xx]=np.clip(col*l[:,None]+g*.0,0,1); zb[yy,xx]=z[k]
    cols.append(img)
Image.fromarray((np.hstack(cols)*255).astype(np.uint8)).save(out)

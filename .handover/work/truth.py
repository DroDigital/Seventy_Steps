"""truth.py <out.png> <h px> <id> <shell>...: each shell as the original itself has it pixel by pixel | cut once | twice | thrice (or by rules given in RULES)"""
import sys, time, os
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, importlib, s7m, wear, wear_bodies, wear_fit, wear_laid
from PIL import Image, ImageDraw
from wear_fit import Worn, seen_as
from wear_source import Laid
from wear_sheet import original
S='/tmp/claude-0/s/094454384426/scratchpad/'
def grid(pos, h, yaw, frame):
    """per pixel: which triangle and its shares"""
    c,s=np.cos(yaw),np.sin(yaw)
    x=-(pos[...,0]*c-pos[...,2]*s); z=pos[...,0]*s+pos[...,2]*c; y=pos[...,1]
    x0,x1,y0,y1=frame; k=h/(y1-y0); w=int((x1-x0)*k)+1
    sx,sy=(x-x0)*k,(y1-y)*k
    tri=np.full((h,w),-1); zb=np.full((h,w),-1e9); sh=np.zeros((h,w,3))
    for t in range(len(pos)):
        a,b,d=range(3); X,Y=sx[t],sy[t]
        ar=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0])
        if abs(ar)<1e-9: continue
        ax,bx=max(int(X.min()),0),min(int(X.max())+1,w-1); ay,by=max(int(Y.min()),0),min(int(Y.max())+1,h-1)
        if bx<ax or by<ay: continue
        px,py=np.meshgrid(np.arange(ax,bx+1)+.5,np.arange(ay,by+1)+.5)
        w0=((X[1]-px)*(Y[2]-py)-(X[2]-px)*(Y[1]-py))/ar; w1=((X[2]-px)*(Y[0]-py)-(X[0]-px)*(Y[2]-py))/ar; w2=1-w0-w1
        zz=w0*z[t,0]+w1*z[t,1]+w2*z[t,2]; box=(slice(ay,by+1),slice(ax,bx+1))
        ok=(w0>=0)&(w1>=0)&(w2>=0)&(zz>zb[box])
        tri[box][ok]=t; zb[box][ok]=zz[ok]; sh[box][ok]=np.stack([w0,w1,w2],-1)[ok]
    return tri,sh
def frame_of(pos,yaw,pad=.03):
    c,s=np.cos(yaw),np.sin(yaw); x=-(pos[...,0]*c-pos[...,2]*s); y=pos[...,1]
    d=pad*np.ptp(y); return x.min()-d,x.max()+d,y.min()-d,y.max()+d
def picture(w,laid,tex,h,yaw,frame,true=False):
    tri,sh=grid(w.pos,h,yaw,frame); out=np.full((*tri.shape,3),0.2); on=tri>=0; t,b=tri[on],sh[on]
    if true:
        q=np.einsum('nk,nkd->nd',b,w.pos[t]); n=np.einsum('nk,nkd->nd',b,w.nrm[t]); n/=np.linalg.norm(n,axis=1,keepdims=True)
        l=laid.look(q,n,np.maximum(w.source[t],0)*0+w.source[t]); uv,src=l.uv,l.source
    else: uv,src=np.einsum('nk,nkd->nd',b,w.uv[t]),w.source[t]
    c=np.zeros((len(t),3))
    for k in np.unique(src[src>=0]): c[src==k]=wear_fit.colour(tex[k],uv[src==k])
    out[on]=c; return (np.clip(out,0,1)*255).astype(np.uint8)
def lines(w,h,yaw,frame):
    from PIL import ImageDraw
    x0,x1,y0,y1=frame;k=h/(y1-y0);W=int((x1-x0)*k)+1
    im=Image.new('RGB',(W,h),(50,50,50));d=ImageDraw.Draw(im);c,s=np.cos(yaw),np.sin(yaw)
    p=w.pos; n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]); face=n[:,0]*s+n[:,2]*c>0
    for t in p[face]:
        q=[((-(a[0]*c-a[2]*s)-x0)*k,(y1-a[1])*k) for a in t]; d.line(q+[q[0]],fill=(200,200,200))
    return np.array(im)
def setup(name):
    mod=importlib.import_module(name); sk=mod.skeleton()
    m,b=s7m.unpack(open(f'{S}bare/{name}.s7m','rb').read())
    whole=sk.whole() if hasattr(sk,'whole') else mod.whole()
    lod=wear.level(m,b,0,np.zeros(3))
    near=whole.of[whole.tree.query(lod['pos'])[1]][lod['tris']]; of=np.where(near[:,1]==near[:,2],near[:,1],near[:,0])
    return mod,whole,lod,of
def one(whole,lod,of,n,pieces,height):
    k=whole.names.index(n)
    class One: shells=[whole.shells[k]]
    laid=Laid(wear_laid.of_whole(One,list(pieces)),height,0.018,True)
    used,idx=np.unique(lod['tris'][of==k],return_inverse=True)
    sub={**{q:lod[q][used] for q in ('pos','nrm','uv','ao','bi','bw','part')},'tris':idx.reshape(-1,3)}
    return laid,sub,[seen_as(original(s.sheet)) for s in laid.sources]
if __name__=='__main__':
    out,h,name,*names=sys.argv[1:]; h=int(h)
    mod,whole,lod,of=setup(name); rows=[]
    pieces=wear_bodies.TABLE[name].__closure__[0].cell_contents
    for n in names:
        laid,sub,tex=one(whole,lod,of,n,pieces,mod.HEIGHT); yaw=0.5; row=[]
        for passes in (1,2,3):
            w=Worn(sub,laid,tex,0.0024,passes)
            f=frame_of(w.pos,yaw)
            if passes==1: row.append(picture(w,laid,tex,h,yaw,f,True))
            row.append(picture(w,laid,tex,h,yaw,f))
            print(n,passes,len(w.tri),round(w.off,4),flush=True)
        rows.append(np.concatenate(row,1))
    W=max(r.shape[1] for r in rows)
    Image.fromarray(np.concatenate([np.pad(r,((0,0),(0,W-r.shape[1]),(0,0))) for r in rows],0)).save(S+'shots/'+out)

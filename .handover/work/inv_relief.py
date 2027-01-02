import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, mend; from PIL import Image; from scipy.ndimage import gaussian_filter
S='/tmp/claude-0/s/094454384426/scratchpad'
z=np.load(S+'/work/inv_src.npz'); P,T,UV,tex=z['P'],z['T'],z['UV'],z['tex']; P=P/P[:,1].max()
def look(f,lo,hi,a0,a1,H,W,coords):
    # picture and depth over (a, y): coords gives a and depth of points
    a,d=coords(P); tri=np.stack([(a-a0)/(a1-a0)*W,(hi-P[:,1])/(hi-lo)*H],-1)[T]
    ok=np.ptp(a[T],1)<0.5*(a1-a0); dd=d[T].mean(1); o=np.flatnonzero(ok&(tri[...,0].max(1)>0)&(tri[...,0].min(1)<W)&(tri[...,1].max(1)>0)&(tri[...,1].min(1)<H)); o=o[np.argsort(dd[o])]
    who,sh=mend.raster(tri[o],(W,H)); on=who>=0; uv=np.einsum('nk,nkd->nd',sh[on],UV[o[who[on]]]); h,w=tex.shape[:2]
    im=np.zeros((H,W,3),np.uint8); im[on]=tex[np.clip(((1-uv[:,1])*h).astype(int),0,h-1),np.clip((uv[:,0]*w).astype(int),0,w-1)]
    dep=np.zeros((H,W)); dep[on]=(sh[on]*d[T[o[who[on]]]]).sum(1); return im,dep
# belt
im,dep=look(None,0.585,0.64,0.5,2.0,440,1200,lambda P:(np.arctan2(P[:,0],P[:,2]-0.0236),np.hypot(P[:,0],P[:,2]-0.0236)))
g=np.clip((dep-0.075)/0.04*255,0,255).astype(np.uint8); pic=np.concatenate([im,np.repeat(g[...,None],3,2)])
for x in range(0,1200,80): pic[:,x]=[90,0,0]
for y in range(0,440,80): pic[y]=pic[440+y]=[0,90,0]
Image.fromarray(pic).save(S+'/shots/inv_rel.png')
# buttons: depth relief about each
F=lambda P:(P[:,0],P[:,2]); mend.BUTTONS=mend.BUTTONS[[0,1,9,6]][:,:2]
tiles=[]
for x,y in mend.BUTTONS:
    im,dep=look(None,y-0.014,y+0.014,x-0.014,x+0.014,280,280,F)
    r=dep-gaussian_filter(dep,40); r[dep==0]=0
    im=im.copy(); im[140,120:160]=[255,0,0]; im[120:160,140]=[255,0,0]
    tiles.append(np.concatenate([im,np.repeat(np.clip(128+r*3e4,0,255).astype(np.uint8)[...,None],3,2)]))
Image.fromarray(np.concatenate(tiles,1)).save(S+'/shots/inv_btn.png')

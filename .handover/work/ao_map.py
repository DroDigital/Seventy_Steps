"""The Ancient One's robe unrolled (bearing across, height up), as generated and cut: what cloth there is to lay over the hollow."""
import sys; S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[S+'/work',R,R+'/creatures']
import numpy as np, wear_laid, wear_sheet, ancient_ones_rig as rig, time
from PIL import Image, ImageDraw
t=time.time()
src,(on,ways)=wear_laid._cut(rig.PIECES,'robe'); img=np.asarray(wear_sheet.original(src.sheet))[...,:3]
tri=src.tri.astype(float); uv=src.UV
W,H=1440,520; lo,hi=0.17,0.50
rng=np.random.default_rng(0); n=6
b=rng.dirichlet(np.ones(3),(len(tri),n)); p=np.einsum('tnk,tkd->tnd',b,tri).reshape(-1,3); q=np.einsum('tnk,tkd->tnd',b,uv).reshape(-1,2)
a=np.degrees(np.arctan2(p[:,0],p[:,2])); r=np.hypot(p[:,0],p[:,2])
x=((a+180)/360*W).astype(int)%W; y=((hi-p[:,1])/(hi-lo)*H).astype(int); ok=(y>=0)&(y<H)
o=np.argsort(r[ok]); out=np.zeros((H,W,3),np.uint8); i=np.clip(((1-q[ok,1])*img.shape[0]).astype(int),0,img.shape[0]-1); j=np.clip((q[ok,0]*img.shape[1]).astype(int),0,img.shape[1]-1)
out[y[ok][o],x[ok][o]]=img[i[o],j[o]]
im=Image.fromarray(out); d=ImageDraw.Draw(im)
for g in range(-180,180,30): d.text(((g+180)/360*W,2),str(g),fill=(255,255,0)); d.line([(g+180)/360*W,0,(g+180)/360*W,8],fill=(255,255,0))
for v in np.arange(0.2,0.5,0.05): d.text((2,(hi-v)/(hi-lo)*H),f'{v:.2f}',fill=(255,255,0))
# the made surface: where nothing generated is within 0.012
from scipy.spatial import cKDTree
far=cKDTree(src.mid).query(on)[0]; m=(far>0.010)
print('made points',m.sum(),'of',len(on)); 
if m.any():
    pm=on[m]; am=np.degrees(np.arctan2(pm[:,0],pm[:,2])); print('bearing',np.percentile(am,[1,50,99]).round(),'y',np.percentile(pm[:,1],[1,50,99]).round(3),'x',np.percentile(pm[:,0],[1,50,99]).round(3),'z',np.percentile(pm[:,2],[1,50,99]).round(3))
    for u,v in zip((am+180)/360*W,(hi-pm[:,1])/(hi-lo)*H): d.point((u,v),fill=(255,0,255))
im.save(S+'/shots/ao_map.png'); print(round(time.time()-t,1),'s')

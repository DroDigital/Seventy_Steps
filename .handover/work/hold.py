# where the front arm's tendrils run, and how the device could lie among them (bind pose)
import sys, numpy as np
R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R,R+'/creatures']
import bpy
import elder_thing_whole as whole, elder_thing_parts as parts
from scipy.spatial import cKDTree
L=whole.LAID
P,T=[],[]; n=0
for s in whole.SHELLS:
    if s.name=='arm0' or s.name.startswith('sprig0'):
        p,t=L.pieces.mesh(s.kind,0)[:2]
        q=np.asarray(s.place(np.asarray(p,float))); P.append(q); T.append(np.asarray(t)+n); n+=len(q)
P,T=np.concatenate(P),np.concatenate(T)
print('arm0', len(P), P.min(0).round(3), P.max(0).round(3), 'names', [s.name for s in whole.SHELLS if 'sprig0' in s.name or s.name=='arm0'])
np.savez('/tmp/claude-0/s/094454384426/scratchpad/work/arm0.npz',P=P,T=T)
D=np.concatenate([np.asarray(d['points']) for d in parts.pieces()]); 
from PIL import Image, ImageDraw
Z=620; im=Image.new('RGB',(Z*3,Z),(18,20,24)); d=ImageDraw.Draw(im)
def view(col,i,j,name,lo,hi,depth,flip=False):
    s=Z/max(hi[0]-lo[0],hi[1]-lo[1])
    xy=lambda q:(col*Z+(q[:,i]-lo[0])*s, Z-(q[:,j]-lo[1])*s)
    tr=P[T]; order=np.argsort(tr[:,:,depth].mean(1)*(1 if not flip else -1))
    N=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    for k in order:
        x,y=xy(tr[k]); c=int(70+170*abs(N[k,depth])); d.polygon(list(zip(x,y)),fill=(c,c,c))
    for q in parts.pieces():
        pts=np.asarray(q['points'])
        for t3 in q['tris']:
            x,y=xy(pts[list(t3)]); d.line([*zip(x,y)]+[(x[0],y[0])],fill=(230,70,60))
    for g in np.arange(np.ceil(lo[0]*10)/10,hi[0],0.1): X=col*Z+(g-lo[0])*s; d.line([(X,0),(X,Z)],fill=(40,46,60)); d.text((X+2,2),f'{g:.1f}',fill=(150,170,200))
    for g in np.arange(np.ceil(lo[1]*10)/10,hi[1],0.1): Y=Z-(g-lo[1])*s; d.line([(col*Z,Y),(col*Z+Z,Y)],fill=(40,46,60)); d.text((col*Z+2,Y+2),f'{g:.1f}',fill=(150,170,200))
    d.text((col*Z+40,Z-16),name,fill=(255,255,255))
view(0,0,2,'from above: x right, z up',(-0.45,0.36),(0.35,1.16),1)
view(1,2,1,'from its left: z right, y up',(0.36,0.98),(1.16,1.78),0)
view(2,0,1,'from the front: x right, y up',(-0.45,0.98),(0.35,1.78),2)
im.save('/tmp/claude-0/s/094454384426/scratchpad/shots/elder/arm0.png')

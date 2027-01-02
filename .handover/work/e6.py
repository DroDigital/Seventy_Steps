import numpy as np, sys
sys.path.insert(0,'.')
import near, splat
from PIL import Image
S='../shots/'
def save(name,*ims): Image.fromarray(splat.row(*ims)).save(S+name)
# --- a2: the back panel of the barrel: circle fits by height
f=lambda m:(m[:,1]>0.20)&(m[:,1]<1.66)&(m[:,2]<0.05)&(np.abs(m[:,0])<0.34)
p,c=near.of('elder_thing',f,900000)
print('y   cx cz r | keel z')
for y in np.arange(0.25,1.66,0.1):
    on=np.abs(p[:,1]-y)<0.02
    q=p[on]
    a=np.degrees(np.arctan2(q[:,0],-q[:,2]+0.0))
    # outer points by angle, off the keel
    s=(np.abs(q[:,0])>0.03)&(np.abs(q[:,0])<0.12)&(q[:,2]<-0.08)
    x,z=q[s][:,0],q[s][:,2]
    if len(x)<50: continue
    # outermost by x bin
    xs,zs=[],[]
    for b in np.arange(-0.12,0.12,0.01):
        k=(x>=b)&(x<b+0.01)
        if k.sum()>3: xs.append(b+.005); zs.append(np.percentile(z[k],20))
    xs,zs=np.array(xs),np.array(zs)
    A=np.stack([xs,zs,np.ones(len(xs))],1); sol=np.linalg.lstsq(A,-(xs**2+zs**2),rcond=None)[0]
    cx,cz=-sol[0]/2,-sol[1]/2; r=np.sqrt(max(cx*cx+cz*cz-sol[2],0))
    keel=np.percentile(q[np.abs(q[:,0])<0.012][:,2],1)
    print(f'{y:.2f} {cx:+.3f} {cz:+.3f} {r:.3f} | {keel:+.3f} | '+' '.join(f'{v:+.3f}' for v in zs[::2]))
f=lambda m:(m[:,1]>0.20)&(m[:,1]<1.66)&(m[:,2]<-0.05)&(np.abs(m[:,0])<0.20)
p,c=near.of('elder_thing',f,900000)
save('e6_panel.png',splat.draw(p,c,'back',1100,w=460,mid=(0,0.93),k=1.5,dot=2))
# --- a1: its eye
f=lambda m:(np.abs(m[:,0])>0.02)&(np.abs(m[:,0])<0.12)&(m[:,1]>1.97)&(m[:,1]<2.11)&(m[:,2]>0.1)
p,c=near.of('elder_thing_a1',f,400000)
red=(c[:,0].astype(int)>1.8*c[:,1])&(c[:,0]>50)
for s in (1,-1):
    q=p[red&(p[:,0]*s>0)]
    A=np.concatenate([q,np.ones((len(q),1))],1); sol=np.linalg.lstsq(A,-(q**2).sum(1),rcond=None)[0]
    o=-sol[:3]/2; print('eye',s,o.round(4),np.sqrt((o**2).sum()-sol[3]).round(4),len(q))

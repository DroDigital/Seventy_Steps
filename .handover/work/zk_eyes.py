import sys; R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R,R+'/creatures']
import numpy as np, inspect
import zkauba_flesh as f
print(inspect.getsource(f.ahead)); print(inspect.getsource(f.straight))
m,off=f.straight(); print(m.round(3),off)
e=f.eyes(); print(e)
P=np.load(R+'/build/zkauba_head/body.npz')['P']; print('made height',P[:,1].max())
g=np.stack(np.meshgrid(np.linspace(-.3,.3,61),np.linspace(.5,.7,41),np.linspace(-.1,.45,56),indexing='ij'),-1).reshape(-1,3)
h=f.ahead(g)
for s,at in e.items():
    i=np.argmin(np.linalg.norm(h-at,axis=1)); print(s,'in the generated frame',g[i].round(3),'off',np.linalg.norm(h[i]-at).round(4))

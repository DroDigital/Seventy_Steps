import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, s7m
m,b=s7m.unpack(open(sys.argv[1],'rb').read())
pg=m['pages'][0]; n=pg['size']; pal=np.frombuffer(b,np.uint8,pg['colours']*4,pg['palette']).reshape(-1,4); tx=np.frombuffer(b,np.uint8,n*n,pg['texels'])
L=s7m.lod(m,b,0); P=np.asarray(L['pos'],float); uv=np.asarray(L['uv'],float)
if uv.max()>2: uv=uv/65535
c=pal[tx[(np.clip((1-uv[:,1])*n,0,n-1).astype(int)*n+np.clip(uv[:,0]*n,0,n-1).astype(int))]][:,:3].astype(int)
bones=m['bones'] if 'bones' in m else m['skeleton']; names=[x['name'] if isinstance(x,dict) else x for x in bones]
bi=np.asarray(L['bi'])[:,0]
for pre in sys.argv[2:]:
    k=np.array([names[i].startswith(pre) for i in bi]); print(pre,k.sum(), np.percentile(c[k],[10,50,90],axis=0).round().tolist() if k.any() else '')
print(sorted(set(n[:4] for n in names)))
